import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSessionUserId } from "@/lib/auth/session";
import { RegisterForm } from "./RegisterForm";

export default function RegisterPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Đang tải...</p>}>
      <RegisterContent />
    </Suspense>
  );
}

async function RegisterContent() {
  const userId = await getSessionUserId();
  if (userId) redirect("/");

  return (
    <div className="mx-auto flex max-w-sm flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Đăng ký</h1>
        <p className="mt-1 text-sm text-slate-500">
          Tạo tài khoản để bắt đầu học từ vựng.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <RegisterForm />
      </div>

      <p className="text-center text-sm text-slate-500">
        Đã có tài khoản?{" "}
        <Link href="/login" className="text-indigo-600 hover:underline">
          Đăng nhập
        </Link>
      </p>
    </div>
  );
}
