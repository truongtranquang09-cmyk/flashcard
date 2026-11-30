# flashcard-web

Web flashcard học từ vựng tiếng Nhật, tập trung vào kính ngữ và từ vựng công sở, dành cho nhiều người dùng có tài khoản riêng. Ứng dụng chạy công khai trên Vercel với cơ sở dữ liệu Neon.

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

![Trang chủ](screenshots/home.png)

![Trang học](screenshots/study.png)

Ảnh trang đăng nhập sẽ được bổ sung sau.

## Chạy local

```bash
npm install
cp .env.example .env
openssl rand -base64 32
docker compose up -d
npm run db:migrate
npm run dev
```

Dán kết quả lệnh `openssl` vào `AUTH_SECRET` trong `.env`, sau đó mở http://localhost:3000 và đăng ký tài khoản. Local dùng PostgreSQL trong Docker, không cần đặt `DATABASE_URL_UNPOOLED` vì `DATABASE_URL` đã là kết nối trực tiếp.

## Biến môi trường

| Biến | Ý nghĩa |
|---|---|
| `DATABASE_URL` | Chuỗi kết nối PostgreSQL cho ứng dụng. Trên Neon dùng chuỗi pooled (có `-pooler` trong hostname) |
| `DATABASE_URL_UNPOOLED` | Chuỗi kết nối trực tiếp, chỉ dùng cho migration trên Neon. Để trống ở local |
| `AUTH_SECRET` | Khóa ký phiên đăng nhập, tạo bằng `openssl rand -base64 32` |
| `GEMINI_API_KEY` | Key lấy tại https://aistudio.google.com/apikey, chỉ dùng ở server |
| `GEMINI_MODEL` | Tên model Gemini, mặc định `gemini-3.8-flash`. Xem danh sách và giá tại https://ai.google.dev/gemini-api/docs/pricing |

Không biến nào trong số này được đọc ở phía client. `GEMINI_API_KEY`, `AUTH_SECRET` và `DATABASE_URL` chỉ tồn tại trong mã chạy trên server.

## Triển khai lên Vercel + Neon

### 1. Tạo project Neon

1. Đăng ký tại https://neon.com và tạo một project, chọn region gần người dùng (ví dụ Singapore, `aws-ap-southeast-1`).
2. Trong mục Connection Details, lấy hai chuỗi kết nối:
   - Chuỗi **pooled** (hostname có `-pooler`) dùng cho ứng dụng trên Vercel.
   - Chuỗi **direct** (không có `-pooler`) dùng để chạy migration.
3. Cả hai chuỗi đều chứa mật khẩu, không dán vào mã nguồn, không commit.

### 2. Chạy migration lên Neon từ máy local

Mở terminal tại thư mục dự án và truyền biến môi trường cho đúng một lệnh, không ghi vào file `.env`:

macOS, Linux hoặc Git Bash:

```bash
DATABASE_URL_UNPOOLED="<chuỗi direct của Neon>" npm run db:migrate
```

Windows PowerShell:

```powershell
$env:DATABASE_URL_UNPOOLED="<chuỗi direct của Neon>"; npm run db:migrate
```

Lệnh này chỉ chạy migration, không khởi động app. `drizzle.config.ts` ưu tiên `DATABASE_URL_UNPOOLED` nếu có, nếu không thì dùng `DATABASE_URL`.

### 3. Import repo vào Vercel

1. Đăng nhập https://vercel.com, chọn Add New → Project, import repository GitHub của dự án.
2. Giữ nguyên cấu hình build mặc định của Next.js.
3. Chọn region của Vercel gần region Neon vừa tạo (Neon Singapore tương ứng Vercel `sin1`) để giảm độ trễ truy vấn.
4. Thêm biến môi trường trong Project Settings → Environment Variables cho cả Production và Preview:
   - `DATABASE_URL`: chuỗi pooled của Neon
   - `AUTH_SECRET`: chuỗi ngẫu nhiên mới, tạo bằng `openssl rand -base64 32`
   - `GEMINI_API_KEY`: key Gemini
   - `GEMINI_MODEL`: tên model, ví dụ `gemini-3.8-flash`
   Không cần đặt `DATABASE_URL_UNPOOLED` trên Vercel vì app không chạy migration khi khởi động.

### 4. Deploy và kiểm tra

1. Bấm Deploy và chờ build xong.
2. Mở domain của Vercel, đăng ký một tài khoản, tạo deck và thẻ, học thử một lượt.
3. Thử tạo thẻ bằng AI, export và import lại, đăng xuất rồi đăng nhập lại.
4. Mở tab ẩn danh, đăng ký tài khoản thứ hai và xác nhận không thấy dữ liệu của tài khoản đầu.

Sau khi deploy, mọi thay đổi trong `.env` cục bộ không ảnh hưởng production; biến môi trường trên Vercel phải được cập nhật riêng.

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
