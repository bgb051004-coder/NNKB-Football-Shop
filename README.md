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
Copy-Item .\backend\.env.example .\backend\.env
```

Mở `.env` và `backend/.env`, kiểm tra thông tin Database phải trùng khớp. Thay mật khẩu mẫu bằng mật khẩu local của bạn; không commit các file `.env`.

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
npx prisma validate
npx prisma generate
npm run dev
```

Backend chạy tại `http://localhost:5000`.

### 6.4. Cài đặt và chạy AI Service

Mở terminal mới tại thư mục gốc dự án:

```powershell
py -3.11 -m venv ai-service/.venv
.\ai-service\.venv\Scripts\Activate.ps1
pip install -r ai-service/requirements.txt
uvicorn app.main:app --reload --app-dir .\ai-service --host 0.0.0.0 --port 8000
```

AI Service chạy tại `http://localhost:8000`. Tài liệu API FastAPI: `http://localhost:8000/docs`.

### 6.5. Cài đặt và chạy Frontend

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

