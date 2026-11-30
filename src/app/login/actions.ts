"use server";

import { sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import type { ActionResult } from "@/lib/action-result";
import { verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { isValidEmail, isValidPassword } from "@/lib/auth/validation";
import { normalizeEmail } from "@/lib/email";
import { LOGIN_MAX_ATTEMPTS, LOGIN_WINDOW_SECONDS } from "@/lib/limits";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const LOGIN_ERROR = "Email hoặc mật khẩu không đúng";
const LOGIN_RATE_LIMIT_ERROR =
  "Thử sai quá nhiều lần, hãy thử lại sau ít phút";
const DUMMY_PASSWORD_HASH =
  "$2b$10$VHtCJb5xw5OWiQFrXGBQ9OYbByWLdKfj0JwLcEayMPnmMKJWJeEVC";

export async function login(formData: FormData): Promise<ActionResult> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");
  const emailValid = isValidEmail(email);
  const passwordValid = isValidPassword(password);

  let userId: string;

  try {
    const ip = (await getClientIp()).slice(0, 100);
    const rateLimitKey = `login:${email.slice(0, 254)}:${ip}`;
    const rateLimit = await checkRateLimit(
      rateLimitKey,
      LOGIN_MAX_ATTEMPTS,
      LOGIN_WINDOW_SECONDS,
    );
    if (!rateLimit.allowed) {
      return { ok: false, error: LOGIN_RATE_LIMIT_ERROR };
    }

    const [user] = await db
      .select({ id: users.id, passwordHash: users.passwordHash })
      .from(users)
      .where(sql`lower(btrim(${users.email})) = ${email}`);

    const passwordHash =
      emailValid && passwordValid && user ? user.passwordHash : DUMMY_PASSWORD_HASH;
    const passwordMatches = await verifyPassword(password, passwordHash);

    if (!emailValid || !passwordValid || !user || !passwordMatches) {
      return { ok: false, error: LOGIN_ERROR };
    }

    userId = user.id;
  } catch {
    return { ok: false, error: "Không đăng nhập được. Hãy thử lại." };
  }

  await createSession(userId);
  revalidatePath("/", "layout");
  redirect("/");
}
