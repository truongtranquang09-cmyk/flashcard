# flashcard-web

Web flashcard học từ vựng tiếng Nhật, tập trung vào kính ngữ và từ vựng công sở, dành cho nhiều người dùng có tài khoản riêng. Ứng dụng chạy công khai trên Vercel với cơ sở dữ liệu Neon.

**Demo:** https://flashcard-swart-omega.vercel.app

Demo chạy trên gói miễn phí nên lần mở đầu có thể chậm vài giây. Nếu bạn được cấp tài khoản demo, hãy đăng nhập bằng thông tin đã nhận. Nếu không, bạn có thể đăng ký bằng một email bất kỳ để dùng thử. Hiện chưa có chức năng quên mật khẩu, và không nên dùng mật khẩu bạn đang dùng ở nơi khác.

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
| `DEMO_USER_EMAIL` | Email của tài khoản demo. Ứng dụng dùng biến này để nhận diện tài khoản demo khi áp dụng hạn mức AI; script `seed:demo` dùng để tạo tài khoản |
| `DEMO_USER_PASSWORD` | Mật khẩu của tài khoản demo, chỉ dùng cho script `seed:demo`. Không cần đặt biến này ở môi trường chạy ứng dụng |

Không biến nào trong số này được đọc ở phía client. `GEMINI_API_KEY`, `AUTH_SECRET`, `DATABASE_URL` và `DEMO_USER_PASSWORD` chỉ tồn tại trong mã chạy trên server.

## Tài khoản demo

Tài khoản demo dùng để giới thiệu ứng dụng và được dùng 100% hạn mức AI của từng model, trong khi tài khoản thường chỉ dùng tối đa 70%. Tài khoản này có hai deck mẫu, mỗi deck 12 thẻ, trong đó một phần thẻ đến hạn để học ngay.

Đặt `DEMO_USER_EMAIL` và `DEMO_USER_PASSWORD` trong `.env` ở local, sau đó chạy:

```bash
npm run seed:demo
```

Script sẽ tạo tài khoản demo nếu email chưa tồn tại, giữ nguyên mật khẩu nếu tài khoản đã có, sau đó xóa toàn bộ deck của riêng tài khoản demo và tạo lại hai deck mẫu. Dữ liệu của những người dùng khác không bị đụng tới. Có thể chạy lại lệnh này nhiều lần, ví dụ để đưa dữ liệu demo về trạng thái ban đầu.

Khi chạy với cơ sở dữ liệu Neon, truyền biến cho đúng một lệnh thay vì ghi mật khẩu vào file:

```bash
DATABASE_URL='<chuỗi kết nối Neon>' DEMO_USER_EMAIL='<email demo>' DEMO_USER_PASSWORD='<mật khẩu demo>' npm run seed:demo
```

Không ghi mật khẩu demo vào README, mã nguồn hay lịch sử Git. Trên Vercel, chỉ cần đặt `DEMO_USER_EMAIL` cho môi trường chạy ứng dụng; `DEMO_USER_PASSWORD` chỉ dùng khi chạy script seed.

Thứ tự triển khai an toàn là chạy migration, chạy seed demo, rồi mới công bố URL công khai. Nếu công bố trước, người khác có thể đăng ký đúng email demo và chiếm tài khoản.

## Cấu hình model AI

`GEMINI_MODELS` khai báo các model Gemini theo thứ tự ưu tiên, mỗi model ghi dạng `id:rpm:rpd` và cách nhau bằng dấu phẩy:

```
GEMINI_MODELS=model-1:4:18,model-2:4:18,model-3:13:450
```

- `id` là mã model lấy từ bảng model và giá tại https://ai.google.dev/gemini-api/docs/pricing.
- `rpm` và `rpd` là hạn mức request mỗi phút và mỗi ngày của model trong project Google của bạn, dùng cho phần giới hạn lượt gọi AI.
- Chuỗi có tối thiểu 1 và tối đa 6 model. Đổi model chỉ cần sửa biến môi trường, không cần sửa mã nguồn.
- Khi một model lỗi, ứng dụng chuyển sang model kế tiếp; lỗi xác thực key (401/403) thì dừng ngay và báo lỗi cấu hình.
- Một lần tạo thẻ bằng AI có tổng thời gian tối đa 25 giây, mỗi lượt gọi một model tối đa 12 giây.

### Chia hạn mức 70/30

Với mỗi model trong `GEMINI_MODELS`, ứng dụng chia hạn mức như sau:

- Tài khoản thường chỉ được dùng tối đa 70% cả `rpm` lẫn `rpd`, làm tròn xuống.
- Tài khoản demo được dùng 100% hạn mức.
- 30% còn lại luôn được giữ cho tài khoản demo, nên lưu lượng của người dùng thường không làm cạn phần dành cho demo.

Ứng dụng tự đếm mọi request thật gửi tới Gemini, kể cả request chuyển sang model dự phòng, theo từng model, theo phút và theo ngày Pacific. Ngày được tính theo giờ Pacific vì Google đặt lại hạn mức ngày vào nửa đêm giờ này. Số liệu trong ứng dụng chỉ là ước lượng, không phải số liệu chính thức từ Google. Muốn xem hạn mức thật, vào AI Studio của project đang dùng.

Ngoài hạn mức theo model, mỗi người dùng còn có giới hạn riêng: tài khoản thường 30 lượt/giờ và 100 lượt/ngày, tài khoản demo 40 lượt/giờ và 150 lượt/ngày.

Nên dùng API key và project Google riêng cho production, để hạn mức tính theo project và không bị các lần thử nghiệm ở local dùng mất. Giữ project ở gói miễn phí, không bật billing.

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
npm run seed:demo
```

## Định hướng phát triển

1. Hoàn thiện trải nghiệm học và tăng cường kiểm thử
2. Bổ sung sao lưu và khôi phục dữ liệu cho người dùng
3. Phát triển phiên bản mobile để học từ vựng ở bất kỳ đâu