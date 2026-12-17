# NNKB Football Shop

Website quản lý và kinh doanh áo bóng đá tích hợp AI Visual Product Search.

## 1. Giới thiệu

NNKB Football Shop hỗ trợ một cửa hàng quản lý sản phẩm, danh mục, đội bóng, mùa giải, kích thước, tồn kho, khách hàng, giỏ hàng, đơn hàng và hoạt động kinh doanh. Khách hàng có thể tìm kiếm sản phẩm và sử dụng AI Visual Search để tìm các sản phẩm có hình ảnh tương đồng.

## 2. Công nghệ

| Thành phần | Công nghệ |
|---|---|
| Frontend | React, Vite, JavaScript, Bootstrap 5 |
| Backend | Node.js, Express.js, JavaScript, Prisma 7 |
| Database | PostgreSQL 17, pgvector |
| AI Service | Python 3.11, FastAPI, CLIP pretrained ViT-B/32 |

Kiến trúc: Modular Monolith cho Backend kết hợp AI Service riêng. **Chỉ Backend được phép truy cập PostgreSQL**; AI Service giao tiếp với Backend qua HTTP API và không kết nối Database trực tiếp.

## 3. Chức năng mục tiêu

### Admin
- Quản lý tài khoản, khách hàng và phân quyền.
- Quản lý danh mục, đội bóng, mùa giải, sản phẩm, hình ảnh và tồn kho.
- Quản lý đơn hàng, COD, mã giảm giá và cấu hình cửa hàng.
- Theo dõi dashboard, thông báo và nhật ký quản trị.

### Customer
- Đăng ký, đăng nhập và quản lý hồ sơ.
- Xem, tìm kiếm và lọc sản phẩm.
- Tìm kiếm sản phẩm bằng hình ảnh AI.
- Quản lý giỏ hàng, đặt hàng và theo dõi đơn hàng.

## 4. Cấu trúc dự án

```text
NNKB-Football-Shop/
├── frontend/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── layouts/
│       ├── pages/
│       ├── services/
│       ├── hooks/
│       ├── utils/
│       ├── App.jsx
│       └── main.jsx
├── backend/
│   ├── prisma/
│   │   └── migrations/
│   └── src/
│       ├── config/
│       ├── middlewares/
│       ├── modules/
│       ├── routes/
│       ├── services/
│       ├── utils/
│       ├── app.js
│       └── server.js
├── ai-service/
│   └── app/
│       ├── api/
│       ├── core/
│       ├── services/
│       └── main.py
├── docs/
│   └── design/
├── .env.example
├── docker-compose.yml
├── README.md
└── PROJECT_PROGRESS.md
```

## 5. Yêu cầu môi trường

- Git.
- Node.js 22.x và npm.
- Python 3.11.
- Docker Desktop có Docker Compose.

## 6. Cài đặt và chạy dự án

Thực hiện các lệnh từ thư mục gốc `NNKB-Football-Shop`. Mở các terminal riêng cho Database, AI Service, Backend và Frontend để chạy đồng thời.

### 6.1. Cấu hình biến môi trường

Tạo file môi trường từ các file mẫu:

```powershell
Copy-Item .env.example .env
Copy-Item .\backend\.env.development.example .\backend\.env.development
```

Root `.env` được dùng bởi PostgreSQL/Docker Compose. Với Backend development, thay các giá trị mẫu trong `backend/.env.development` bằng credentials local được cấp cho Database `nnkb_football_shop_dev`; không sao chép URL từ `backend/.env`. File `backend/.env` giữ nguyên cấu hình database chính thức. Các file env local không được commit.

Frontend có file `frontend/.env.example` để tham khảo địa chỉ Backend. Hiện tại Frontend chưa cần biến này để khởi chạy.

### 6.2. Khởi động PostgreSQL + pgvector

```powershell
docker compose up -d
docker compose ps
```

Dịch vụ PostgreSQL của dự án sử dụng cổng `5433` trên máy host để tránh xung đột với PostgreSQL khác đang dùng cổng `5432`.

### 6.3. Cài đặt và chạy Backend

```powershell
cd backend
npm install
npm run prisma:dev:validate
npm run prisma:dev:generate
npm run dev
```

Backend development và Prisma CLI nạp tường minh `backend/.env.development`, ghi đè các biến môi trường process và chỉ chấp nhận database chính `localhost:5433/nnkb_football_shop_dev` cùng username `nnkb_dev_user`. Khi `SHADOW_DATABASE_URL` được đặt, URL này cũng phải trỏ đúng `localhost:5433/nnkb_football_shop_dev_shadow`, cùng username; cả hai URL chỉ được có query option `schema=public`. Backend runtime, Provision Admin và tác vụ chỉ dùng database chính không bắt buộc cấu hình shadow URL, nhưng nếu URL được cung cấp thì guard vẫn xác thực nó. Prisma `migrate` và `migrate status` yêu cầu shadow URL; sai hoặc thiếu cấu hình sẽ dừng trước khi Prisma chạy.
Không dùng `npm start` cho development; lệnh này khởi chạy chế độ production và nạp cấu hình `backend/.env`.

Migration và kiểm tra trạng thái development:

```powershell
npm run prisma:dev:migrate
npm run prisma:dev:status
```

Trước khi chạy `npm run prisma:dev:migrate` hoặc `npm run prisma:dev:status`, tạo riêng database `nnkb_football_shop_dev_shadow` và điền `SHADOW_DATABASE_URL` trong `backend/.env.development`. Prisma sẽ soft-reset shadow database khi chạy migration; database này không được chứa dữ liệu cần giữ. Không cấp quyền `CREATEDB` hoặc `SUPERUSER` cho `nnkb_dev_user`; chỉ cấp quyền cần thiết trên hai database development.

`npm run test:catalog` có test tích hợp DB tạo/xóa dữ liệu test; `npm run backfill:catalog-names` ghi dữ liệu. Cả hai nạp cùng cấu hình development và chỉ chấp nhận database development đã xác định.
Các unit test không cần DB có thể chạy bằng `npm run test:environment` và `npm run test:catalog:unit`.

Backend chạy tại `http://localhost:5000`.

### 6.4. Tạo Admin ban đầu trên local/test

Backend không có API đăng ký Admin. Script nạp riêng `backend/.env.development` và chỉ chấp nhận allowlist chính xác `localhost:5433/nnkb_football_shop_dev`. Script mặc định từ chối nếu đã có Account cùng email hoặc đã có Admin. Script không thay đổi Account hiện có và không đăng nhập sau khi tạo.

Chạy từ thư mục `backend` sau khi tạo và điền `backend/.env.development`:

```powershell
npm run provision:admin -- --confirm-admin-provision
```

Script chỉ hiển thị identity development đã duyệt và yêu cầu nhập lại chính xác trước khi tiếp tục. Không thêm database khác vào allowlist.

Sau khi xác nhận Database, script hỏi tên/email và yêu cầu nhập mật khẩu hai lần trong terminal với ký tự bị ẩn. Hai lần nhập phải khớp; mật khẩu rỗng hoặc không đạt chính sách tối thiểu 8 ký tự, có chữ cái và chữ số sẽ bị từ chối trước khi Prisma được nạp. Mật khẩu được băm bằng bcrypt trước khi lưu. Không truyền mật khẩu qua tham số lệnh và không lưu mật khẩu trong source code/Git.

Script chỉ tạo Admin đầu tiên. Nếu đã có Admin, nó sẽ dừng; không dùng script này để nâng role Customer hoặc tạo thêm Admin. Đăng nhập Admin sẽ thu hồi Session của các Admin hiện có theo cơ chế Auth hiện tại, nên hãy chạy kiểm thử khi không có Admin khác đang sử dụng hệ thống.

Sau khi tạo, đăng nhập riêng qua `POST /api/v1/auth/login`; lấy CSRF token mới sau khi đăng nhập trước khi gọi Admin API có thay đổi dữ liệu. Script không reset Database, không sửa Session hiện có và không tự đăng nhập.

### 6.5. Cài đặt và chạy AI Service

Mở terminal mới tại thư mục gốc dự án:

```powershell
py -3.11 -m venv ai-service/.venv
.\ai-service\.venv\Scripts\Activate.ps1
pip install -r ai-service/requirements.txt
uvicorn app.main:app --reload --app-dir .\ai-service --host 0.0.0.0 --port 8000
```

AI Service chạy tại `http://localhost:8000`. Tài liệu API FastAPI: `http://localhost:8000/docs`.

### 6.6. Cài đặt và chạy Frontend

Mở terminal mới tại thư mục gốc dự án:

```powershell
cd frontend
npm install
npm run dev
```

Vite hiển thị địa chỉ truy cập Frontend trong terminal, mặc định là `http://localhost:5173`.

## 7. Kiểm tra hoạt động

Khi Backend và AI Service cùng chạy, có thể kiểm tra:

| Thành phần | URL |
|---|---|
| Frontend | `http://localhost:5173` |
| Backend health | `http://localhost:5000/api/health` |
| Backend kiểm tra kết nối AI Service | `http://localhost:5000/api/ai/health` |
| AI Service health | `http://localhost:8000/api/health` |
| AI Service API docs | `http://localhost:8000/docs` |

Endpoint `/api/ai/health` của Backend yêu cầu AI Service đang hoạt động.

## 8. Trạng thái triển khai

**Giai đoạn 3 – Thiết lập môi trường:** Hoàn thành.

**Giai đoạn 4 – Phát triển Backend:** Đang thực hiện. Các phần đã triển khai và kiểm tra trong môi trường phát triển gồm:

- Prisma Schema và các SQL migration cho mô hình dữ liệu đã thiết kế.
- AI Visual Search: Backend tiếp nhận ảnh, gọi AI Service tạo embedding CLIP và truy vấn độ tương đồng qua pgvector; endpoint đã được chạy thử thành công.
- Session: `express-session` với PostgreSQL store (`connect-pg-simple`); đã kiểm tra lưu trữ, cookie và khôi phục Session sau khi tải lại trang.
- Auth Module: đã triển khai đăng ký Customer, đăng nhập/đăng xuất, lấy Account hiện tại (`/auth/me`), cấp CSRF token và đổi mật khẩu; sử dụng Zod validation, bcrypt, rate limit và API error envelope.
- Bảo mật Session: xác thực Account/role/status từ Database ở mỗi request; CSRF constant-time comparison, kiểm tra Origin/Referer, CORS allowlist và service thu hồi Session theo Account.
- Admin Profile: đã triển khai xem/cập nhật `fullName`; ghi AuditLog cùng transaction khi giá trị thực sự thay đổi.
- Đăng nhập Admin đồng thời: dùng PostgreSQL advisory lock để tuần tự hóa quá trình tạo Session Admin mới.
- Đã chạy 8 unit tests Auth/CSRF, kiểm tra cú pháp/import, health endpoint, smoke test Session và kiểm tra cơ chế advisory lock độc lập.

**Kiểm thử tích hợp Auth đã thực hiện thủ công bằng Thunder Client với tài khoản Customer local chuyên dụng:**
- Lấy CSRF Token thành công; đăng ký Customer trả HTTP 201 và tự động đăng nhập.
- GET `/auth/me` sau đăng ký trả đúng Customer; đối chiếu PostgreSQL xác nhận Session có `accountId` tương ứng và không có `password`/`passwordHash`.
- Đăng nhập Customer thành công; GET `/auth/me` tiếp tục trả đúng tài khoản.
- Logout trả HTTP 204; gọi lại `/auth/me` sau logout trả HTTP 401.
- Đăng nhập với mật khẩu sai và email không tồn tại đều trả HTTP 401 cùng mã `INVALID_CREDENTIALS` và thông báo chung, không tiết lộ sự tồn tại của email.
- Các kết quả trên xác nhận những luồng cơ bản đã kiểm tra trong môi trường local; chưa thay thế kiểm thử tự động/tích hợp toàn diện.

**Kiểm thử còn hoãn:** Customer LOCKED, đổi mật khẩu, Admin Profile/AuditLog, hai request đăng nhập Admin hoàn chỉnh đồng thời, cùng các kiểm thử bảo mật và concurrency toàn hệ thống. Các module nghiệp vụ còn lại và Frontend chức năng vẫn đang chờ triển khai.

Các trạng thái trên phản ánh phần đã triển khai trong môi trường phát triển, không có nghĩa toàn bộ Backend hoặc hệ thống MVP đã hoàn thành. `docs/design/api-design.md` vẫn là đặc tả hợp đồng API; mã nguồn triển khai phải tuân thủ tài liệu này.

## 9. Tài liệu dự án

- `docs/requirements.md` – yêu cầu tổng quan.
- `docs/functional-requirements.md` – yêu cầu chức năng.
- `docs/non-functional-requirements.md` – yêu cầu phi chức năng.
- `docs/use-case.md` – Use Case.
- `docs/acceptance-criteria.md` – tiêu chí nghiệm thu.
- `docs/design/architecture.md` – kiến trúc hệ thống.
- `docs/design/erd-logic.md` – ERD Logic.
- `docs/design/data-model.md` – mô hình dữ liệu vật lý.
- `docs/design/api-design.md` – thiết kế API.
- `PROJECT_PROGRESS.md` – tiến độ, quyết định và lộ trình dự án.

## 10. Nhóm thực hiện

Dự án được thực hiện bởi nhóm 3 thành viên. Chi tiết phân công được quản lý trong `PROJECT_PROGRESS.md`.

