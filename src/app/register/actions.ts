"use server";

import { sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import type { ActionResult } from "@/lib/action-result";
import { hashPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { isValidEmail, isValidPassword } from "@/lib/auth/validation";
import { isUniqueViolation } from "@/lib/db-errors";
import { normalizeEmail } from "@/lib/email";

const DUPLICATE_EMAIL_ERROR = "Email này đã được đăng ký.";
const REGISTER_ERROR = "Không tạo được tài khoản. Hãy thử lại.";

export async function register(formData: FormData): Promise<ActionResult> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");

  if (!isValidEmail(email)) {
    return { ok: false, error: "Email không hợp lệ." };
  }
  if (!isValidPassword(password)) {
    return { ok: false, error: "Mật khẩu phải có từ 8 đến 72 ký tự." };
  }

  let userId: string;

  try {
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(sql`lower(btrim(${users.email})) = ${email}`);

    if (existing) {
      return { ok: false, error: DUPLICATE_EMAIL_ERROR };
    }

    const passwordHash = await hashPassword(password);
    const [created] = await db
      .insert(users)
      .values({ email, passwordHash })
      .returning({ id: users.id });

    if (!created) {
      return { ok: false, error: REGISTER_ERROR };
    }

    userId = created.id;
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, error: DUPLICATE_EMAIL_ERROR };
    }
    return { ok: false, error: REGISTER_ERROR };
  }

  await createSession(userId);
  revalidatePath("/", "layout");
  redirect("/");
}
