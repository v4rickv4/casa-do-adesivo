import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const FORBIDDEN_CLIENT_ENV_PATTERNS = [
  "KOMMO_ACCESS_TOKEN",
  "KOMMO_SUBDOMAIN",
  "KOMMO_PIPELINE_ID",
  "KOMMO_STATUS_ID",
  "KOMMO_RESPONSIBLE_USER_ID",
  "KOMMO_SUBMISSION_FIELD_ID",
  "RECOVERY_TOKEN_SECRET",
  "TURNSTILE_SECRET_KEY",
];

function collectFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFiles(fullPath));
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      files.push(fullPath);
    }
  }
  return files;
}

describe("Frontend Security & Credential Isolation", () => {
  it("never references private server credentials inside client components or hooks", () => {
    const clientDirs = [
      path.resolve(process.cwd(), "components"),
      path.resolve(process.cwd(), "hooks"),
    ];
    const files = clientDirs.flatMap(collectFiles);

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      for (const forbidden of FORBIDDEN_CLIENT_ENV_PATTERNS) {
        expect(
          content.includes(forbidden),
          `Found private credential key ${forbidden} in client file ${file}`,
        ).toBe(false);
      }
    }
  });
});
