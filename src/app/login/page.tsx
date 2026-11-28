import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSessionUserId } from "@/lib/auth/session";
import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Đang tải...</p>}>
      <LoginContent />
    </Suspense>
  );
}

async function LoginContent() {
  const userId = await getSessionUserId();
  if (userId) redirect("/");

  return (
    <div className="mx-auto flex max-w-sm flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Đăng nhập</h1>
        <p className="mt-1 text-sm text-slate-500">
          Đăng nhập để học và quản lý thẻ của bạn.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <LoginForm />
      </div>

      <p className="text-center text-sm text-slate-500">
        Chưa có tài khoản?{" "}
        <Link href="/register" className="text-indigo-600 hover:underline">
          Đăng ký
        </Link>
      </p>
    </div>
  );
}
