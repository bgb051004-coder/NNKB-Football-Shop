# NNKB Football Shop (12SPORT)

Website bán áo bóng đá: khách xem, thử và đặt mua áo; quản trị viên quản lý sản phẩm, kho và đơn hàng. Có tìm áo bằng ảnh dùng AI.

![Trang chủ 12SPORT](docs/screenshots/trang-chu.jpg)

## Giao diện

**Cửa hàng**

| Danh sách áo | Chi tiết áo |
|---|---|
| ![Danh sách áo](docs/screenshots/danh-sach.jpg) | ![Chi tiết áo](docs/screenshots/chi-tiet-ao.jpg) |

| Thanh toán chuyển khoản QR |
|---|
| ![Mã QR sau khi đặt hàng](docs/screenshots/thanh-toan-qr.jpg) |

Mã QR trong ảnh dùng tài khoản mẫu, đừng chuyển tiền vào đó.

**Trang quản trị**

| Tổng quan | Sản phẩm |
|---|---|
| ![Tổng quan kinh doanh](docs/screenshots/admin-tong-quan.jpg) | ![Quản lý sản phẩm](docs/screenshots/admin-san-pham.jpg) |

| Đơn hàng |
|---|
| ![Quản lý đơn hàng](docs/screenshots/admin-don-hang.jpg) |

## Chức năng chính

**Khách hàng**
- Đăng ký, đăng nhập, quản lý hồ sơ và địa chỉ.
- Tìm, lọc áo theo đội, mùa giải, danh mục; tìm áo bằng ảnh.
- Thử áo bằng camera hoặc ảnh. Ảnh được xử lý ngay trên trình duyệt, không gửi lên máy chủ.
- Giỏ hàng, mã giảm giá, đặt hàng, theo dõi và hủy đơn.
- Trả tiền mặt khi nhận hàng hoặc chuyển khoản bằng mã VietQR.

**Quản trị viên**
- Quản lý sản phẩm, ảnh, danh mục, đội bóng, mùa giải và tồn kho.
- Xử lý đơn hàng, xác nhận chuyển khoản, quản lý khách hàng và mã giảm giá.
- Xem tổng quan kinh doanh, thông báo, nhật ký; nhập và xuất dữ liệu XLSX, JSON, XML.

## Công nghệ

| Phần | Công nghệ |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 4, shadcn/ui |
| Backend | Node.js, Express 5, Prisma 7 |
| Database | PostgreSQL 17, pgvector |
| AI | Python 3.11, FastAPI, CLIP ViT-B/32 |
| Thử áo | MediaPipe Pose Landmarker |

```
frontend/     Giao diện cửa hàng và trang quản trị
backend/      API, nghiệp vụ, truy cập database
ai-service/   Tạo vector ảnh cho tìm kiếm bằng ảnh
docs/         Tài liệu yêu cầu và thiết kế
```

## Cài đặt

Cần có: Git, Node.js 22, Python 3.11, Docker Desktop. Các lệnh dưới đây chạy trên PowerShell, bắt đầu từ thư mục gốc của dự án.

### 1. Tải mã nguồn

```powershell
git clone -b v2 https://github.com/bgb051004-coder/NNKB-Football-Shop.git
cd NNKB-Football-Shop
```

### 2. Tạo file cấu hình

```powershell
Copy-Item .env.example .env
Copy-Item backend/.env.development.example backend/.env.development
Copy-Item ai-service/.env.example ai-service/.env
```

Mở từng file và điền:

| File | Biến | Giá trị |
|---|---|---|
| `.env` | `POSTGRES_PASSWORD` | Mật khẩu tự đặt cho PostgreSQL |
| `backend/.env.development` | `DATABASE_URL`, `SHADOW_DATABASE_URL` | Thay phần mật khẩu bằng mật khẩu của `nnkb_dev_user` ở bước 3 |
| `backend/.env.development` | `SESSION_SECRET` | Một chuỗi ngẫu nhiên dài |
| `backend/.env.development` | `AI_SERVICE_INTERNAL_KEY` | Một khóa tự đặt |
| `ai-service/.env` | `INTERNAL_SERVICE_KEY` | Giống hệt `AI_SERVICE_INTERNAL_KEY` |

Giữ nguyên cổng, tên database và tên người dùng. Không đưa các file này lên Git.

### 3. Tạo database

```powershell
docker compose up -d
docker exec -it nnkb_postgres psql -U nnkb_user -d nnkb_football_shop
```

Trong psql, chạy các lệnh sau với mật khẩu của bạn:

```sql
CREATE ROLE nnkb_dev_user WITH LOGIN PASSWORD 'MAT_KHAU_CUA_BAN';
CREATE DATABASE nnkb_football_shop_dev OWNER nnkb_dev_user;
CREATE DATABASE nnkb_football_shop_dev_shadow OWNER nnkb_dev_user;
\c nnkb_football_shop_dev
CREATE EXTENSION IF NOT EXISTS vector;
\c nnkb_football_shop_dev_shadow
CREATE EXTENSION IF NOT EXISTS vector;
\q
```

### 4. Cài backend

```powershell
cd backend
npm ci
npm run prisma:dev:generate
npm run prisma:dev:migrate
npm run config:visual-search:ensure
```

Khi được hỏi, nhập `localhost:5433/nnkb_football_shop_dev` để xác nhận.

Sau đó chọn một trong hai cách:

- **Có dữ liệu mẫu:** `npm run seed:store`. Tài khoản quản trị và khách mẫu, kèm mật khẩu, được ghi vào `backend/scripts/seed-store/accounts.local.json` trên máy bạn.
- **Shop trống:** `npm run provision:admin -- --confirm-admin-provision` để tạo quản trị viên đầu tiên.

### 5. Cài AI Service và frontend

```powershell
cd ..
py -3.11 -m venv ai-service/.venv
ai-service/.venv/Scripts/python -m pip install -r ai-service/requirements.txt
cd frontend
npm ci
```

## Chạy

Mở Docker, rồi mở ba cửa sổ terminal ở thư mục gốc:

```powershell
# Terminal 1: AI Service (lần đầu sẽ tải mô hình CLIP)
ai-service/.venv/Scripts/python -m uvicorn app.main:app --app-dir ai-service --port 8000
```

```powershell
# Terminal 2: backend
cd backend
npm run dev
```

```powershell
# Terminal 3: frontend
cd frontend
npm run dev
```

Mở http://localhost:5173. Lần đầu, đăng nhập quản trị và nhập **phí giao hàng** trong mục Cài đặt để khách đặt hàng được.

Nếu dùng macOS hoặc Linux, thay `Copy-Item` bằng `cp`, `py -3.11` bằng `python3.11` và `.venv/Scripts/python` bằng `.venv/bin/python`.

## Tùy chọn

- **Chuyển khoản QR:** điền `BANK_BIN`, `BANK_ACCOUNT_NUMBER`, `BANK_ACCOUNT_NAME` trong `backend/.env.development` rồi khởi động lại backend. Để trống thì chỉ nhận tiền mặt. Quản trị viên tự kiểm tra và xác nhận tiền.
- **Thêm nhiều ảnh áo:** đặt ảnh vào `backend/storage/product-photos/<mã sản phẩm>/`, rồi chạy `npm run images:import` trong `backend`.

## Kiểm tra mã nguồn

```powershell
cd backend
npm run test:backend
```

```powershell
cd frontend
npm run lint
npm test
npm run build
```

Test backend dùng database development, nên cần chạy Docker trước.

## Lỗi thường gặp

| Lỗi | Cách xử lý |
|---|---|
| Backend báo sai database | Kiểm tra cổng `5433`, tên database và `nnkb_dev_user` trong `backend/.env.development` |
| `password authentication failed` | Mật khẩu trong hai URL phải giống mật khẩu đã đặt ở bước 3 |
| Không tìm được bằng ảnh | Kiểm tra AI Service đang chạy và hai khóa nội bộ giống nhau |
| Cổng `5433` đã được dùng | Tắt PostgreSQL khác đang dùng cổng này |

Không chạy `npm run prisma:dev:reset` hoặc `docker compose down -v` nếu còn cần dữ liệu, vì cả hai đều xóa database.



