import {
  extractBrazilianNationalDigits,
  phonesMatchE164,
} from "@/lib/utils/phone";
import type { KommoContact, KommoCustomFieldValuePayload } from "@/types/kommo";
import type { KommoClient } from "./client";

function extractContactPhones(contact: KommoContact): string[] {
  const phones: string[] = [];
  for (const field of contact.custom_fields_values ?? []) {
    if (field.field_code === "PHONE") {
      for (const entry of field.values ?? []) {
        if (typeof entry.value === "string" && entry.value.trim()) {
          phones.push(entry.value);
        }
      }
    }
  }
  return phones;
}

function extractContactEmails(contact: KommoContact): string[] {
  const emails: string[] = [];
  for (const field of contact.custom_fields_values ?? []) {
    if (field.field_code === "EMAIL") {
      for (const entry of field.values ?? []) {
        if (typeof entry.value === "string" && entry.value.trim()) {
          emails.push(entry.value.trim().toLowerCase());
        }
      }
    }
  }
  return emails;
}

function extractContactPosition(contact: KommoContact): string {
  for (const field of contact.custom_fields_values ?? []) {
    if (field.field_code === "POSITION") {
      const val = field.values?.[0]?.value;
      if (typeof val === "string" && val.trim()) {
        return val.trim();
      }
    }
  }
  return "";
}

/**
 * Safely finds an existing contact matching the submitted WhatsApp E.164 phone.
 * Only falls back to e-mail matching when the matched contact has NO conflicting phone number,
 * preventing attaching a lead to an old contact with a different WhatsApp number.
 */
export async function findMatchingContact(
  client: KommoClient,
  options: { phoneE164: string; email?: string },
): Promise<KommoContact | null> {
  const nationalDigits = extractBrazilianNationalDigits(options.phoneE164);
  const queryTail = nationalDigits.slice(-8) || options.phoneE164;
  const candidates = await client.getContacts({
    query: queryTail,
    limit: 50,
    with: "companies",
  });

  // 1. Exact phone match takes strict priority
  for (const contact of candidates) {
    const phones = extractContactPhones(contact);
    if (phones.some((p) => phonesMatchE164(p, options.phoneE164))) {
      return contact;
    }
  }

  // 2. E-mail fallback ONLY when the matched contact has no conflicting phone number
  const normalizedEmail = options.email?.trim().toLowerCase() || "";
  if (normalizedEmail) {
    const emailCandidates = await client.getContacts({
      query: normalizedEmail,
      limit: 25,
      with: "companies",
    });

    for (const contact of emailCandidates) {
      const emails = extractContactEmails(contact);
      if (!emails.includes(normalizedEmail)) continue;

      const existingPhones = extractContactPhones(contact);
      const hasConflictingPhone =
        existingPhones.length > 0 &&
        !existingPhones.some((p) => phonesMatchE164(p, options.phoneE164));

      if (!hasConflictingPhone) {
        return contact;
      }
    }
  }

  return null;
}

/**
 * Finds a safe matching contact or creates a new one using native PHONE, EMAIL, and POSITION codes.
 * Never overwrites or deletes existing phone numbers or third-party contact data.
 */
export async function findOrCreateContact(
  client: KommoClient,
  input: {
    name: string;
    phoneE164: string;
    email?: string;
    role?: string;
    responsibleUserId?: number;
  },
): Promise<{ contact: KommoContact; reused: boolean }> {
  const existing = await findMatchingContact(client, {
    phoneE164: input.phoneE164,
    email: input.email,
  });

  if (existing) {
    const patchCustomFields: KommoCustomFieldValuePayload[] = [];
    const existingPhones = extractContactPhones(existing);
    if (existingPhones.length === 0) {
      patchCustomFields.push({
        field_code: "PHONE",
        values: [{ value: input.phoneE164, enum_code: "WORK" }],
      });
    }

    const existingEmails = extractContactEmails(existing);
    if (
      input.email &&
      !existingEmails.includes(input.email.trim().toLowerCase()) &&
      existingEmails.length === 0
    ) {
      patchCustomFields.push({
        field_code: "EMAIL",
        values: [{ value: input.email, enum_code: "WORK" }],
      });
    }

    if (input.role?.trim() && !extractContactPosition(existing)) {
      patchCustomFields.push({
        field_code: "POSITION",
        values: [{ value: input.role.trim() }],
      });
    }

    if (patchCustomFields.length > 0) {
      try {
        await client.updateContact(existing.id, {
          custom_fields_values: patchCustomFields,
        });
      } catch {
        // Non-fatal: never block lead creation if enriching empty metadata fails
      }
    }

    return { contact: existing, reused: true };
  }

  const customFields: KommoCustomFieldValuePayload[] = [
    {
      field_code: "PHONE",
      values: [{ value: input.phoneE164, enum_code: "WORK" }],
    },
  ];

  if (input.email) {
    customFields.push({
      field_code: "EMAIL",
      values: [{ value: input.email, enum_code: "WORK" }],
    });
  }

  if (input.role?.trim()) {
    customFields.push({
      field_code: "POSITION",
      values: [{ value: input.role.trim() }],
    });
  }

  const created = await client.createContacts([
    {
      name: input.name,
      ...(input.responsibleUserId
        ? { responsible_user_id: input.responsibleUserId }
        : {}),
      custom_fields_values: customFields,
    },
  ]);

  if (!created[0]) {
    throw new Error("Kommo não retornou o contato criado.");
  }

  return { contact: created[0], reused: false };
}
