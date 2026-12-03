# flashcard-web

Web flashcard học từ vựng tiếng Nhật, tập trung vào kính ngữ và từ vựng công sở, dành cho nhiều người dùng có tài khoản riêng. Ứng dụng chạy công khai trên Vercel với cơ sở dữ liệu Neon.

**Demo:** https://flashcard-swart-omega.vercel.app

Demo chạy trên gói miễn phí nên lần mở đầu có thể chậm vài giây. Hãy đăng ký bằng một email bất kỳ để dùng thử. Hiện chưa có chức năng quên mật khẩu, và không nên dùng mật khẩu bạn đang dùng ở nơi khác.

## Tính năng

- Đăng ký, đăng nhập bằng email và mật khẩu; dữ liệu của mỗi người được tách riêng
- Quản lý deck và thẻ (từ, furigana, nghĩa tiếng Việt, câu ví dụ), có tìm kiếm và phân trang
- Ôn tập theo lịch giãn cách bằng thuật toán SM-2, lật thẻ 3D, phím tắt
- Học hai chiều Nhật → Việt và Việt → Nhật, có gợi ý cách đọc
- Tạo nội dung thẻ bằng AI (Google Gemini, gói miễn phí)
- Thống kê cơ bản, import/export dữ liệu (JSON và Excel)

## Công nghệ

Next.js (App Router), TypeScript, Tailwind CSS, PostgreSQL, Drizzle ORM, Server Actions, Vitest. Đăng nhập dùng `bcryptjs` để băm mật khẩu và `jose` để ký JWT phiên. AI dùng Google Gemini API gọi bằng `fetch` từ server.

Dự án được xây dựng với sự hỗ trợ của Claude Code (Anthropic).

## Ảnh chụp màn hình

![Đăng nhập](screenshots/login.png)

![Trang chủ](screenshots/home.png)

![Trang học](screenshots/study.png)

## Chạy local

```bash
npm install
cp .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
docker compose up -d
npm run db:migrate
npm run dev
```

Dán kết quả lệnh `node` vào `AUTH_SECRET` trong `.env`, sau đó mở http://localhost:3000 và đăng ký tài khoản. Local dùng PostgreSQL trong Docker, không cần đặt `DATABASE_URL_UNPOOLED` vì `DATABASE_URL` đã là kết nối trực tiếp.

## Biến môi trường

| Biến | Ý nghĩa |
|---|---|
| `DATABASE_URL` | Chuỗi kết nối PostgreSQL cho ứng dụng. Trên Neon dùng chuỗi pooled (có `-pooler` trong hostname) |
| `DATABASE_URL_UNPOOLED` | Chuỗi kết nối trực tiếp, chỉ dùng cho migration trên Neon. Để trống ở local |
| `AUTH_SECRET` | Khóa ký phiên đăng nhập, tạo bằng lệnh `node` ở mục Chạy local |
| `GEMINI_API_KEY` | Key lấy tại https://aistudio.google.com/apikey, chỉ dùng ở server |
| `GEMINI_MODELS` | Chuỗi model dự phòng dạng `id:rpm:rpd` cách nhau bằng dấu phẩy, tối đa 6 model. Thứ tự trong chuỗi là thứ tự ưu tiên. Danh sách và giá model xem tại https://ai.google.dev/gemini-api/docs/pricing |

Không biến nào trong số này được đọc ở phía client. `GEMINI_API_KEY`, `AUTH_SECRET` và `DATABASE_URL` chỉ tồn tại trong mã chạy trên server.

## Cấu hình model AI

`GEMINI_MODELS` khai báo các model Gemini theo thứ tự ưu tiên, mỗi model ghi dạng `id:rpm:rpd` và cách nhau bằng dấu phẩy:

```
GEMINI_MODELS=model-1:4:18,model-2:4:18,model-3:13:450
```

- `id` là mã model lấy từ bảng model và giá tại https://ai.google.dev/gemini-api/docs/pricing.
- `rpm` và `rpd` là hạn mức request mỗi phút và mỗi ngày của model trong project Google của bạn, dùng cho phần giới hạn lượt gọi AI.
- Khi một model lỗi, ứng dụng chuyển sang model kế tiếp; lỗi xác thực key (401/403) thì dừng ngay và báo lỗi cấu hình.
- Một lần tạo thẻ bằng AI có tổng thời gian tối đa 25 giây, mỗi lượt gọi một model tối đa 12 giây.

Ứng dụng đang chạy trên Vercel + Neon. Khi dùng Neon, đặt `DATABASE_URL` là chuỗi pooled cho ứng dụng, và chạy `npm run db:migrate` với chuỗi direct trong `DATABASE_URL_UNPOOLED` (truyền cho đúng một lệnh, không ghi vào `.env`).

## Bảo mật

- Mật khẩu chỉ lưu dạng băm bcrypt, không bao giờ lưu hay ghi log mật khẩu gốc.
- Phiên đăng nhập là JWT ký HS256, lưu trong cookie `httpOnly`, `sameSite=lax`, và `secure` khi chạy production.
- Mọi truy vấn và thao tác ghi đều lấy `userId` từ phiên phía server và lọc theo người dùng. Truy cập dữ liệu của người khác trả về như không tồn tại.
- Có giới hạn lượt đăng nhập, đăng ký, tạo thẻ bằng AI và import bằng bảng `rate_limits` trong PostgreSQL.
- Có giới hạn dung lượng dữ liệu mỗi tài khoản (50 deck, 5000 thẻ) và độ dài từng trường.
- Ứng dụng gửi các header bảo mật cơ bản: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`.
- Khi dùng chức năng tạo thẻ bằng AI, từ hoặc cụm từ bạn nhập được gửi tới Google Gemini. Với gói miễn phí, Google có thể dùng dữ liệu này để cải thiện sản phẩm; không nhập thông tin riêng tư hoặc bí mật vào ô tạo thẻ bằng AI.

## Giới hạn đã biết

- Chưa có chức năng quên mật khẩu qua email; quên mật khẩu phải nhờ người quản trị xử lý dữ liệu.
- Chưa xác minh email khi đăng ký.
- Rate limit ở mức cơ bản, dùng cửa sổ cố định trong PostgreSQL, đủ cho quy mô cá nhân và nhóm nhỏ.
- Chưa có vai trò quản trị, OAuth, dark mode hay đa ngôn ngữ.
- AI phụ thuộc hạn mức miễn phí của Gemini dùng chung cho cả ứng dụng; hết lượt thì chức năng tạo thẻ bằng AI tạm ngưng.

## Lệnh hữu ích

```bash
npm test
npm run build
npm run db:generate
npm run db:migrate
npm run db:studio
```

## Định hướng phát triển

1. Hoàn thiện trải nghiệm học và tăng cường kiểm thử
2. Bổ sung sao lưu và khôi phục dữ liệu cho người dùng
3. Phát triển phiên bản mobile để học từ vựng ở bất kỳ đâu