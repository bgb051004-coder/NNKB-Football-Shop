# NNKB Football Shop

Website quản lý và kinh doanh áo bóng đá tích hợp AI Visual Product Search.

## 1. Giới thiệu

NNKB Football Shop hỗ trợ một cửa hàng quản lý sản phẩm, danh mục, đội bóng, mùa giải, kích thước, tồn kho, khách hàng, giỏ hàng, đơn hàng và hoạt động kinh doanh. Khách hàng có thể tìm kiếm sản phẩm và sử dụng AI Visual Search để tìm các sản phẩm có hình ảnh tương đồng.

## 2. Công nghệ

| Thành phần | Công nghệ |
|---|---|
| Frontend | React, Vite, JavaScript, Tailwind CSS 4, shadcn/ui |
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

Root `.env` chỉ được dùng bởi PostgreSQL/Docker Compose. Backend demo local phải dùng riêng `backend/.env.development`, được tạo từ `backend/.env.development.example`, và chỉ kết nối Development Database `localhost:5433/nnkb_football_shop_dev` bằng role `nnkb_dev_user`. Không sao chép `DATABASE_URL` từ root `.env`, `backend/.env` hoặc bất kỳ cấu hình database chính thức nào vào `.env.development`. File `backend/.env.example` là template placeholder cho triển khai production trong tương lai; URL và secrets trong đó cố ý không hợp lệ cho đến khi được cấp cấu hình thật. Không dùng file này cho demo local. Các file env thực tế không được commit.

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

Mở terminal mới tại thư mục gốc dự án và tạo môi trường cấu hình riêng cho AI Service:

```powershell
Copy-Item .\\ai-service\\.env.example .\\ai-service\\.env
```

Mở `ai-service/.env` và đặt `INTERNAL_SERVICE_KEY` bằng **cùng một giá trị bí mật local** với `AI_SERVICE_INTERNAL_KEY` trong `backend/.env.development`. Hai biến có tên khác nhau nhưng phải có cùng giá trị để Backend xác thực với AI Service. Không commit hai file env thực tế.

Cài đặt và khởi chạy:

```powershell
py -3.11 -m venv ai-service/.venv
.\\ai-service\\.venv\\Scripts\\Activate.ps1
pip install -r ai-service/requirements.txt
uvicorn app.main:app --reload --app-dir .\\ai-service --host 0.0.0.0 --port 8000
```

AI Service tự nạp `ai-service/.env` theo vị trí file mã nguồn, không phụ thuộc terminal đang mở ở thư mục gốc hay thư mục con. Nếu thiếu `INTERNAL_SERVICE_KEY`, endpoint embedding trả HTTP 503 với thông báo cấu hình xác thực AI Service chưa được thiết lập; nếu khóa không khớp, trả HTTP 401.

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

**Giai đoạn 4 – Phát triển Backend:** Đã triển khai phần lớn API và nghiệp vụ Backend; đang thực hiện rà soát nghiệm thu cuối theo `docs/acceptance-criteria.md`.

Các phân hệ Backend hiện có:
- Auth và Session: đăng ký/đăng nhập/đăng xuất Customer, Admin login, CSRF, đổi mật khẩu, thu hồi Session và Admin profile.
- Catalog và Product: dữ liệu danh mục, đội bóng, mùa giải; API sản phẩm Admin, biến thể/kích thước, hình ảnh và vòng đời embedding.
- Product management nâng cao: điều chỉnh trạng thái/tồn kho, xóa/sao chép hàng loạt, Import/Export XLSX/JSON/XML.
- Customer: hồ sơ, địa chỉ giao hàng, Cart, Checkout, Order và tự hủy đơn theo quy tắc nghiệp vụ.
- Admin operations: quản lý Customer, Order, Inventory, Dashboard, Coupon và Store Settings.
- AuditLog và In-app Notification: phân quyền dữ liệu Admin/Customer, idempotency, retry, các producer cho Order, Inventory, AI, System và Security.
- AI Visual Search: Backend gọi AI Service tạo embedding và tìm kiếm vector qua PostgreSQL/pgvector; AI Service không truy cập Database trực tiếp.

**Kết quả kiểm tra Backend đã được xác nhận trên máy phát triển:**
- `npm run test:backend`: toàn bộ 16/16 nhóm regression PASS (đã bao gồm `test:ai-visual-search`, kiểm tra quota độc lập theo IP/Customer và giới hạn concurrency).
- `npm run test:nfr-load`: PASS với 20 người dùng mô phỏng và 10 request thông thường đồng thời. Số đo smoke test local: public API tối đa 236,6 ms; nhóm request đồng thời tối đa 81,3 ms; Admin Dashboard tối đa 30,2 ms. Đây không phải chứng nhận tải production.
- `npm run prisma:dev:status`: 6 migrations được tìm thấy và Development Database báo `Database schema is up to date!`.
- Các lệnh trên dùng Development Database `localhost:5433/nnkb_football_shop_dev`; không dùng Official Database.

**Môi trường demo hiện tại:** chạy local trên cùng máy tính:
- Frontend: `http://localhost:5173`.
- Backend: `http://localhost:5000`.
- AI Service: `http://localhost:8000`.
- PostgreSQL/pgvector: Docker, cổng host `5433`.
- Cần khởi động các dịch vụ cần thiết trước khi mở Frontend. Demo localhost không yêu cầu hosting hoặc tên miền công khai.

**Rà soát nghiệm thu Giai đoạn 4 còn tiếp tục:**
- Đối chiếu từng tiêu chí Backend trong `docs/acceptance-criteria.md` với API, kiểm thử và bằng chứng thực thi; phân biệt rõ tiêu chí giao diện thuộc Giai đoạn 5, tích hợp/NFR toàn hệ thống thuộc Giai đoạn 7 và backup/restore vận hành thuộc Giai đoạn 8.
- Xác nhận cấu hình Session cookie, CORS và CSRF đúng với mô hình demo localhost. Cookie hiện dùng `HttpOnly`, `SameSite=Lax`, `Secure=false` khi chạy local HTTP; CORS chỉ cho phép Frontend origin đã cấu hình. Không cần cấu hình `trust proxy` cho demo localhost trực tiếp.
- Chưa tuyên bố Giai đoạn 4 hoàn tất cho đến khi ma trận nghiệm thu Backend được rà soát và các khoảng trống thuộc đúng phạm vi được xử lý.

**Giai đoạn 5 – Frontend:** Đã có một phần nền tảng Admin ban đầu trong nhánh phát triển, nhưng chưa nghiệm thu và không dùng tiến độ Frontend làm điều kiện đánh giá hoàn thành Backend Giai đoạn 4.

Các mốc tích hợp xuyên Frontend/Backend/AI và nghiệm thu NFR toàn hệ thống thuộc Giai đoạn 7. Sao lưu/khôi phục PostgreSQL và producer thông báo Backup thuộc Giai đoạn 8.


## 9. Tài liệu dự án

- `docs/requirements.md` – yêu cầu tổng quan.
- `docs/functional-requirements.md` – yêu cầu chức năng.
- `docs/non-functional-requirements.md` – yêu cầu phi chức năng.
- `docs/use-case.md` – Use Case.
- `docs/acceptance-criteria.md` – tiêu chí nghiệm thu gốc.
- `docs/backend-acceptance-traceability.md` – ma trận truy vết Acceptance Criteria ↔ API/test evidence cho Giai đoạn 4.
- `docs/design/architecture.md` – kiến trúc hệ thống.
- `docs/design/erd-logic.md` – ERD Logic.
- `docs/design/data-model.md` – mô hình dữ liệu vật lý.
- `docs/design/api-design.md` – thiết kế API.
- `SETUP_GUIDE.md` – hướng dẫn cài đặt môi trường Windows/PowerShell cho thành viên mới.
- `PROJECT_PROGRESS.md` – tiến độ, quyết định và lộ trình dự án.

## 10. Nhóm thực hiện

Dự án được thực hiện bởi nhóm 3 thành viên. Chi tiết phân công được quản lý trong `PROJECT_PROGRESS.md`.

## 11. Bản quyền thư viện giao diện

- Các file trong `frontend/src/components/ui/` lấy từ [shadcn/ui](https://github.com/shadcn-ui/ui), Copyright (c) 2023 shadcn, giấy phép MIT. Toàn văn: `frontend/src/components/ui/LICENSE.md`. Nhóm có sửa nhãn tiếng Việt, màu và thêm biến thể.
- `frontend/src/styles/legacy-bootstrap.css` trích một phần từ [Bootstrap](https://github.com/twbs/bootstrap) 5.3.9, Copyright 2011-2025 The Bootstrap Authors, giấy phép MIT. File này sẽ bỏ khi mọi trang chuyển xong sang shadcn/ui.
