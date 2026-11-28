import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";

describe("hashPassword và verifyPassword", () => {
  it("băm mật khẩu và xác minh đúng mật khẩu", async () => {
    const passwordHash = await hashPassword("mat-khau-dung");
    expect(passwordHash).not.toBe("mat-khau-dung");
    await expect(verifyPassword("mat-khau-dung", passwordHash)).resolves.toBe(
      true,
    );
  });

  it("trả false khi mật khẩu sai", async () => {
    const passwordHash = await hashPassword("mat-khau-dung");
    await expect(verifyPassword("mat-khau-sai", passwordHash)).resolves.toBe(
      false,
    );
  });
});
