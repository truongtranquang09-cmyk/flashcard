# flashcard-web

Web flashcard học từ vựng tiếng Nhật

## Tính năng

- Quản lý deck và thẻ (từ, furigana, nghĩa tiếng Việt, câu ví dụ), có tìm kiếm và phân trang
- Ôn tập theo lịch giãn cách bằng thuật toán SM-2, lật thẻ 3D, phím tắt
- Học hai chiều Nhật → Việt và Việt → Nhật, có gợi ý cách đọc
- Tạo nội dung thẻ bằng AI (Google Gemini, gói miễn phí)
- Thống kê cơ bản, import/export dữ liệu

## Công nghệ

Next.js (App Router), TypeScript, Tailwind CSS, PostgreSQL (Docker), Drizzle ORM, Server Actions, Vitest.

Tích hợp AI: Google Gemini API để tạo nội dung thẻ. Dự án được xây dựng với sự hỗ trợ của Claude Code (Anthropic).

## Ảnh chụp màn hình

![Trang chủ](https://raw.githubusercontent.com/truongtranquang09-cmyk/flashcard/main/screenshots/home.png)
![Trang học](https://raw.githubusercontent.com/truongtranquang09-cmyk/flashcard/main/screenshots/study.png)

## Chạy local

```bash
npm install
cp .env.example .env
openssl rand -base64 32
docker compose up -d
npm run db:migrate
npm run dev
```

Dán kết quả lệnh `openssl` vào `AUTH_SECRET` trong `.env`, sau đó mở http://localhost:3000 và đăng ký tài khoản.

## Biến môi trường

| Biến | Ý nghĩa |
|---|---|
| `DATABASE_URL` | Chuỗi kết nối PostgreSQL |
| `AUTH_SECRET` | Khóa ký phiên đăng nhập, tạo bằng `openssl rand -base64 32` |
| `GEMINI_API_KEY` | Key lấy tại https://aistudio.google.com/apikey |
| `GEMINI_MODEL` | Tên model Gemini, đổi tại đây nếu model hết hạn mức miễn phí hoặc bị đổi tên. Xem danh sách tại https://ai.google.dev/gemini-api/docs/pricing |

## Lệnh hữu ích

```bash
npm test
npm run build
npm run db:studio
```

## Hiện trạng

Phiên bản hiện tại có đăng ký, đăng nhập bằng email và mật khẩu. Dữ liệu của mỗi người dùng đang được tách theo tài khoản.

## Định hướng phát triển

1. Hoàn thiện phiên bản web và tăng cường kiểm thử
2. Thêm đăng nhập, quản lý người dùng và triển khai để nhiều người cùng sử dụng
3. Phát triển phiên bản mobile để học từ vựng ở bất kỳ đâu