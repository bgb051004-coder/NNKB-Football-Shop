# NNKB Football Shop

## 1. Giới thiệu

**NNKB Football Shop** là website quản lý và kinh doanh áo bóng đá tích hợp AI Visual Product Search.

Hệ thống hỗ trợ cửa hàng quản lý sản phẩm, biến thể kích thước, tồn kho, khách hàng, đơn hàng và hoạt động kinh doanh. Khách hàng có thể tìm kiếm, xem sản phẩm, thêm vào giỏ hàng và đặt hàng trực tuyến.

Điểm nổi bật của dự án là tính năng tìm kiếm sản phẩm bằng hình ảnh sử dụng mô hình CLIP và cơ sở dữ liệu vector pgvector.

## 2. Mục tiêu

- Xây dựng website thương mại điện tử chuyên kinh doanh áo bóng đá.
- Quản lý tập trung sản phẩm, danh mục, đội bóng, mùa giải và tồn kho.
- Hỗ trợ quy trình mua hàng và quản lý đơn hàng.
- Cung cấp dashboard hỗ trợ Admin theo dõi hoạt động kinh doanh.
- Tích hợp AI để tìm kiếm các sản phẩm có hình ảnh tương đồng với ảnh người dùng tải lên.

## 3. Công nghệ sử dụng

### Frontend
- React
- Vite
- Bootstrap 5

### Backend
- Node.js
- Express.js
- JavaScript
- Prisma ORM

### Database
- PostgreSQL
- pgvector

### AI Service
- Python
- FastAPI
- Pretrained CLIP

## 4. Kiến trúc tổng quan

Hệ thống gồm ba ứng dụng chính:

1. **Frontend:** Giao diện dành cho Admin và Customer.
2. **Backend:** Xử lý nghiệp vụ, xác thực, quản lý dữ liệu và REST API.
3. **AI Service:** Xử lý hình ảnh, tạo vector embedding bằng CLIP và hỗ trợ tìm kiếm hình ảnh tương đồng.

Backend giao tiếp với AI Service thông qua API.

## 5. Các chức năng chính

### Admin
- Quản lý tài khoản và khách hàng.
- Quản lý danh mục, đội bóng và mùa giải.
- Quản lý sản phẩm và hình ảnh.
- Quản lý kích thước và tồn kho.
- Quản lý đơn hàng và mã giảm giá.
- Theo dõi dashboard kinh doanh.

### Customer
- Đăng ký, đăng nhập và quản lý tài khoản.
- Xem và tìm kiếm sản phẩm.
- Tìm sản phẩm bằng hình ảnh AI.
- Quản lý giỏ hàng.
- Đặt hàng và theo dõi trạng thái đơn hàng.

## 6. Cấu trúc dự án

```text
NNKB-Football-Shop/
├── docs/
│   ├── design/
│   │   ├── architecture.md
│   │   ├── erd-logic.md
│   │   ├── data-model.md
│   │   └── api-design.md
│   ├── requirements.md
│   ├── functional-requirements.md
│   ├── non-functional-requirements.md
│   ├── use-case.md
│   └── acceptance-criteria.md
├── PROJECT_PROGRESS.md
└── README.md
```

Các thư mục triển khai Frontend, Backend và AI Service sẽ được bổ sung ở giai đoạn thiết lập dự án.

## 7. Thành viên

Dự án được thực hiện bởi nhóm 3 thành viên.

Chi tiết phân công được quản lý trong `PROJECT_PROGRESS.md`.

## 8. Tiến độ

Giai đoạn 1 – Requirements Analysis đã hoàn thành. Giai đoạn 2 – System Design đang tiếp tục; Step 2.1, 2.3, 2.4 và 2.6 đã hoàn thành. Công việc thiết kế tiếp theo được theo dõi tại `PROJECT_PROGRESS.md`.

Xem chi tiết tại [`PROJECT_PROGRESS.md`](PROJECT_PROGRESS.md).

