import type { KommoCompany } from "@/types/kommo";
import type { KommoClient } from "./client";

function normalizeCompanyName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export async function findOrCreateCompany(
  client: KommoClient,
  input: {
    name: string;
    responsibleUserId?: number;
  },
): Promise<{ company: KommoCompany; reused: boolean } | null> {
  const cleanName = input.name.trim();
  if (!cleanName) {
    return null;
  }

  const candidates = await client.getCompanies({ query: cleanName, limit: 25 });
  const targetNorm = normalizeCompanyName(cleanName);

  const exactMatch = candidates.find(
    (c) => normalizeCompanyName(c.name) === targetNorm,
  );

  if (exactMatch) {
    return { company: exactMatch, reused: true };
  }

  const created = await client.createCompanies([
    {
      name: cleanName,
      ...(input.responsibleUserId
        ? { responsible_user_id: input.responsibleUserId }
        : {}),
    },
  ]);

  if (!created[0]) {
    return null;
  }

  return { company: created[0], reused: false };
}
