import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getSessionUserId } from "@/lib/auth/session";
import { SiteHeaderContent } from "./SiteHeaderContent";

export async function SiteHeader() {
  const userId = await getSessionUserId();

  let email: string | null = null;
  if (userId) {
    const [user] = await db
      .select({ email: users.email })
      .from(users)
      .where(eq(users.id, userId));
    email = user?.email ?? null;
  }

  return <SiteHeaderContent email={email} />;
}
