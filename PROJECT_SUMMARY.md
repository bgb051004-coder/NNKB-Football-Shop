# PROJECT SUMMARY – NNKB Football Shop (12SPORT)

> Tóm tắt từ việc đọc nhanh code ngày 24/12/2026, gồm cả thay đổi chưa commit: module Product (`unit`, xem chi tiết, phím tắt), tách `App.jsx`, sửa đăng xuất và giao diện sáng.

Website bán và quản lý áo bóng đá, có tìm kiếm sản phẩm bằng hình ảnh. Luồng: Frontend → Backend → PostgreSQL; Backend → AI Service qua HTTP. AI Service không truy cập database.

## 1. Cây thư mục (3 cấp)

```text
.
├── ai-service/
│   ├── app/            (api, core, services)
│   └── test/           (fixtures)
├── backend/
│   ├── prisma/         (migrations, schema.prisma)
│   ├── scripts/        (fixtures; seed, provision, chạy dev/test)
│   ├── src/            (config, middlewares, modules, routes, services, utils)
│   ├── storage/        (ảnh upload, không commit)
│   └── test/           (HTTP E2E, integration)
├── docs/
│   └── design/         (architecture, api-design, data-model, erd-logic)
├── frontend/
│   ├── public/
│   └── src/            (assets, components, context, pages, services, styles, utils)
├── reference/          (saleor-dashboard, dawn để tham khảo giao diện, không commit)
├── docker-compose.yml
└── README.md, SETUP_GUIDE.md, PROJECT_PROGRESS.md
```

## 2. Stack thực tế

| Phần | Dependency chính |
|---|---|
| Frontend | React 19, React Router 7, Tailwind CSS 4, shadcn/ui, Vite 8, ESLint 10 (JavaScript) |
| Backend | Express 5, Prisma 7 + adapter-pg, pg, express-session + connect-pg-simple, bcrypt, zod 4, multer, sharp, file-type, axios, cors, express-rate-limit, nodemon |
| AI Service | FastAPI, uvicorn, torch 2.14.1, torchvision 0.29.1, transformers 5.27.1, Pillow 13; model `openai/clip-vit-base-patch32` |
| Database | Docker `pgvector/pgvector:pg17`, container `nnkb_postgres`, cổng host 5433 |

**Scripts frontend:** `dev`, `build`, `lint`, `preview`.

**Scripts backend:**
- Chạy: `dev`, `start` (production)
- Prisma: `prisma:dev:generate | validate | migrate | status | reset` (`reset` xóa toàn bộ dữ liệu)
- Dữ liệu: `provision:admin`, `provision:customer-test`, `seed:admin-demo`, `seed:customer-test-notifications`, `backfill:catalog-names`, `config:visual-search:ensure`
- Test: `test:backend` (toàn bộ), `test:environment`, `test:nfr-load` và `test:<nhóm>` cho từng module
- AI: `diagnose:visual-search`, `evaluate:visual-search`, `evaluate:visual-search:fixtures`

## 3. Backend

**Module (`backend/src/modules`):** admin, ai, audit-logs, auth, cart, catalog, checkout, coupons, customers, inventory, notifications, orders, products, system-config.

**Hệ thống:** `GET /api/health`, `GET /api/ai/health`. Các endpoint dưới đây có tiền tố `/api/v1`.

**Công khai và Auth**
- `GET /categories`, `/teams`, `/seasons`, `/products`, `/products/:productId`, `/coupons`, `/checkout/config`
- `POST /ai/visual-search`
- `GET /auth/csrf`, `/auth/me`; `POST /auth/register`, `/auth/login`, `/auth/logout`; `PATCH /auth/password`

**Customer**
- Cart: `GET, DELETE /cart`; `POST /cart/sync`, `/cart/items`; `PATCH, DELETE /cart/items/:cartItemId`
- Order: `GET, POST /orders`; `GET /orders/:orderId`, `/orders/:orderId/status-history`; `POST /orders/:orderId/cancel`
- Hồ sơ: `GET, PATCH, DELETE /customers/me`; `GET, POST /customers/me/addresses`; `PATCH, DELETE /customers/me/addresses/:addressId`
- Coupon: `POST /coupons/validate`
- Thông báo: `/customers/me/notifications` (xem mẫu chung bên dưới)

**Admin (tiền tố thêm `/admin`)**
- `GET, PATCH /profile`; `GET /dashboard`; `GET, PATCH /settings`; `DELETE /settings/shipping-fee`
- `/categories`, `/teams`, `/seasons`: `GET, POST /`; `GET, PATCH /:id`; `PATCH /:id/status`
- `/products`: `GET, POST /`; `GET, PATCH /:productId`; `PATCH /:productId/status`; `POST /:productId/copy`
- `/products`: `POST /import`, `/bulk-delete`, `/bulk-copy`; `GET /export`
- `/products/:productId/variants`: `POST /`; `DELETE /:variantId`; `PATCH /:variantId/stock`, `/:variantId/status`
- `/products/:productId/images`: `GET /`; `GET /:imageId/embedding-history`; `POST /:imageId/embedding-retry`
- `/inventory`: `GET /`, `/adjustments`
- `/orders`: `GET /`, `/:orderId`; `POST /:orderId/{confirm, reject, ship, deliver, delivery-failures, cancel, confirm-payment}`
- `/customers`: `GET /`, `/:customerId`, `/:customerId/orders`; `PATCH /:customerId/status`
- `/coupons`: `GET, POST /`; `GET, PATCH /:couponId`; `PATCH /:couponId/status`
- `/audit-logs`: `GET /`, `/export`, `/:auditLogId`
- `/notifications`: mẫu chung `GET /`, `/:notificationId`; `PATCH /:notificationId/read`, `/read-all`; `DELETE /:notificationId`; `POST /bulk-delete`

**AI Service:** `GET /api/health`, `POST /internal/v1/embeddings/image` (cần header `X-Internal-Service-Key`).

## 4. Database (25 model)

| Model | Field chính |
|---|---|
| Account | fullName, email, passwordHash, phone, role, status |
| Address | customerId, recipientName, recipientPhone, province, ward, detailAddress, isDefault |
| Category, Team | name, normalizedName, description, status |
| Season | name, startYear, endYear, status |
| Product | productCode, name, description, categoryId, teamId, seasonId, shirtType, price, unit, status |
| ProductVariant | productId, size, stockQuantity, status |
| ProductImage | productId, imageUrl, isPrimary, displayOrder, embeddingStatus |
| ProductImageEmbedding | productImageId, embedding, modelName |
| EmbeddingHistory | productImageId, source, status, startedAt, completedAt, errorMessage |
| InventoryAdjustment | variantId, adminId, orderId, sourceType, quantityBefore, quantityAfter |
| Cart, CartItem | customerId; cartId, variantId, quantity |
| CartSyncRequest | customerId, idempotencyKey, requestHash, responseSnapshot |
| Order | orderCode, customerId, status, paymentStatus, subtotal, discountAmount, shippingFee, totalAmount, couponId, idempotencyKey |
| OrderItem | orderId, productId, variantId, các field snapshot, unitPrice, quantity, lineTotal |
| OrderStatusHistory | orderId, oldStatus, newStatus, changedByAccountId, reason |
| DeliveryFailure, CODPayment | orderId, adminId, reason, attemptedAt; orderId, amount, confirmedByAdminId, paidAt |
| Coupon | code, discountType, discountValue, minOrderAmount, maxDiscountAmount, startAt, endAt, usageLimit, usedCount, status |
| Notification | recipientAccountId, recipientRole, type, title, content, isRead, eventKey |
| AuditLog | actorAccountId, action, entityType, entityId, result, oldData, newData |
| SystemConfiguration | configKey, configValue, updatedByAdminId |
| BusinessStatistic | statisticDate, metricType, dimensionType, dimensionKey, metricValue |
| UserSession | sid, sess, expire |

## 5. Frontend

- **`src/App.jsx` (89 dòng):** khai báo route, kiểm tra quyền (`RequireAuth`) và khung trang công khai.
- **`src/pages`:** `public/` (6 trang), `admin/` (9 trang), `CheckoutPage.jsx`, `CustomerAccountPage.jsx`.
- **`src/components`:** phần dùng chung; `admin/` chứa thanh bên và hộp thoại sản phẩm.
- **`src/context`, `src/utils`, `src/services`:** phiên đăng nhập; sự kiện giỏ hàng và định dạng; gọi API và giỏ hàng khách.
- **Giao diện:** nền sáng cho mọi trang. Biến màu `--t-*` ở `src/styles/store-theme.css`, quy tắc chung ở `src/App.css`; ghi chú trong `frontend/STYLE_NOTES.md`.
- **Công khai:** `/home`, `/shop`, `/products/:productId`, `/cart`, `/login`, `/register`, `/admin/login`. `/` và đường dẫn lạ chuyển về `/home`.
- **Customer:** `/account`, `/checkout`.
- **Admin:** `/admin` (dashboard), `/admin/products`, `/catalog`, `/inventory`, `/orders`, `/customers`, `/coupons`, `/audit-logs`, `/settings` (đều dưới `/admin`).

## 6. Trạng thái

- **Đã có code:** cả 14 module backend. Không thấy module stub; grep `TODO`/`FIXME` trong code không có kết quả. `checkout` chỉ 34 dòng vì logic đặt hàng nằm ở `orders`.
- **Giai đoạn 1, 2, 3:** hoàn thành theo tài liệu.
- **Giai đoạn 4 (Backend):** module chính đã xong, tài liệu ghi 16/16 nhóm test đạt ngày 23/12; còn mục OPEN/PARTIAL trong `docs/backend-acceptance-traceability.md`.
- **Giai đoạn 5 (Frontend):** đã có trang Customer và Admin, chưa nghiệm thu; nhiều mục ghi chưa kiểm tra trên trình duyệt.
- **Giai đoạn 6 (AI):** tạo embedding và tìm kiếm đã chạy; chưa chốt ngưỡng tương đồng.
- **Giai đoạn 7, 8:** chưa hoàn thành test toàn hệ thống, sao lưu/khôi phục và triển khai.

## 7. Cách chạy

Lệnh trong README dành cho PowerShell. Lần đầu cần tạo 3 file env, role và 2 database dev theo `SETUP_GUIDE.md`.

```powershell
docker compose up -d
cd backend; npm install; npm run prisma:dev:generate; npm run dev      # http://localhost:5000
npm run provision:admin -- --confirm-admin-provision                   # trong backend, tạo Admin đầu tiên
uvicorn app.main:app --reload --app-dir .\ai-service --port 8000        # từ thư mục gốc, đã bật venv
cd frontend; npm install; npm run dev                                  # http://localhost:5173
```

## 8. Nghi ngờ / lỗi thấy được

1. `prisma:dev:migrate` lỗi trên máy mới: Prisma reset shadow DB làm mất extension `vector`, role dev không có quyền tạo lại. Đã chạy được bằng `prisma migrate deploy`.
2. Trang thanh toán báo `Shipping fee is not configured correctly` khi chưa có phí vận chuyển; Admin nhập ở `/admin/settings`.
3. Backend chỉ giữ một phiên Admin: đăng nhập Admin mới sẽ đẩy phiên Admin cũ ra.
4. `POST /auth/register` chưa giới hạn số lần gọi, trong khi login có.
5. Tài liệu lệch thực tế: README liệt kê `hooks`, `layouts` của frontend nhưng không tồn tại; PROJECT_PROGRESS ghi cả 145/145 và 147/147 test.

**Đã sửa ngày 24/12/2026 (chưa commit):** test `ai-embedding.service.test.js` thiếu `jerseyMargin` (đã thêm vào `test:ai-visual-search`); `App.jsx` gần 2.900 dòng đã tách file; đăng xuất ngay sau khi đăng ký/đăng nhập bị 403 do mã CSRF cũ.
