import "server-only";

export async function requireUserId(): Promise<string> {
  throw new Error("Chưa đăng nhập");
}
