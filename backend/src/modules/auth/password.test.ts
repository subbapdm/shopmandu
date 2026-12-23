import { describe, expect, it } from "@jest/globals";
import { hashPassword, verifyPassword } from "./password.ts";

describe("password hashing", () => {
   it("produces an argon2id hash that is not the password", async () => {
      const hash = await hashPassword("my-complex-password");

      expect(hash.startsWith("$argon2id$")).toBe(true);
      expect(hash).not.toContain("my-complex-password");
   });

   it("salts every hash, so the same password hashes differently", async () => {
      const [first, second] = await Promise.all([hashPassword("same-password"), hashPassword("same-password")]);

      expect(first).not.toBe(second);
   });

   it("verifies the right password and rejects a wrong one", async () => {
      const hash = await hashPassword("my-complex-password");

      expect(await verifyPassword(hash, "my-complex-password")).toBe(true);
      expect(await verifyPassword(hash, "wrong-password")).toBe(false);
   });
});