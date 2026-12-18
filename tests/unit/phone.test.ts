import { describe, expect, it } from "vitest";
import {
  formatBrazilianPhone,
  isValidBrazilianPhone,
  normalizeBrazilianPhoneToE164,
  phonesMatchE164,
} from "@/lib/utils/phone";

describe("Brazilian Phone Utilities", () => {
  it("applies Brazilian mask for 11-digit mobile and 10-digit landline", () => {
    expect(formatBrazilianPhone("11999887766")).toBe("(11) 99988-7766");
    expect(formatBrazilianPhone("1133445566")).toBe("(11) 3344-5566");
    expect(formatBrazilianPhone("+55 (21) 98765-4321")).toBe("(21) 98765-4321");
  });

  it("validates valid DDDs and rejects invalid numbers", () => {
    expect(isValidBrazilianPhone("(11) 99988-7766")).toBe(true);
    expect(isValidBrazilianPhone("(41) 3322-4455")).toBe(true);

    // Invalid DDD 10 or 00
    expect(isValidBrazilianPhone("(10) 99988-7766")).toBe(false);
    expect(isValidBrazilianPhone("(00) 99988-7766")).toBe(false);

    // Repeated digits
    expect(isValidBrazilianPhone("(11) 99999-9999")).toBe(false);

    // 11-digit number not starting with 9
    expect(isValidBrazilianPhone("(11) 89988-7766")).toBe(false);
  });

  it("normalizes valid Brazilian phones to E.164 format", () => {
    expect(normalizeBrazilianPhoneToE164("(11) 99988-7766")).toBe(
      "+5511999887766",
    );
    expect(normalizeBrazilianPhoneToE164("5511999887766")).toBe(
      "+5511999887766",
    );
    expect(normalizeBrazilianPhoneToE164("123")).toBeNull();
  });

  it("matches equivalent phones regardless of formatting", () => {
    expect(phonesMatchE164("(11) 99988-7766", "+5511999887766")).toBe(true);
    expect(phonesMatchE164("(11) 99988-7766", "+5511988887766")).toBe(false);
  });
});
