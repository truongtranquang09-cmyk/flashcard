import Link from "next/link";
import { buttonClass } from "@/components/Button";

export default function NotFound() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
      <h1 className="text-lg font-semibold text-slate-800">
        Không tìm thấy trang
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Trang bạn mở không tồn tại hoặc đã bị xóa.
      </p>
      <Link href="/" className={`mt-4 ${buttonClass()}`}>
        Về trang chủ
      </Link>
    </div>
  );
}
