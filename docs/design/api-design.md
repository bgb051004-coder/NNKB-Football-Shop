# API Design – NNKB Football Shop (Step 2.6)

> Trạng thái: Đặc tả thiết kế, chưa phải mã triển khai. Đồng bộ với Use Case, Functional Requirements, Logical ERD và Physical ERD.
> Base path: `/api/v1`. Frontend React → Node.js/Express Backend → PostgreSQL qua Prisma. Chỉ Node Backend truy cập Database; Python/FastAPI AI Service không truy cập Database.

## 1. Quy ước chung
- REST/JSON; field camelCase, Database snake_case; thời gian ISO 8601 UTC; tiền VND là số nguyên.
- Upload dùng multipart/form-data; ảnh JPG/JPEG/PNG tối đa 10 MB.
- Session dùng express-session, không dùng JWT. Backend suy ra Account/role từ Session; không tin accountId/customerId/adminId/role do Frontend gửi.
- Success: `{ success: true, data: {}, message: "..." }`; Error: `{ success: false, error: { code, message, details: [] } }`. Không trả stack trace, SQL, secret/token hoặc lỗi kỹ thuật nội bộ.
- Status: 200, 201, 204, 400, 401, 403, 404, 409, 422, 429, 500, 503.
- Pagination: page, limit, sortBy, sortOrder; response gồm items và pagination. Danh sách Admin mặc định 10/trang; Product Admin chọn 10/15.

## 2. Auth và Session
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| POST | `/auth/register` | Guest | Đăng ký Customer, tự đăng nhập |
| POST | `/auth/login` | Guest/Admin | Đăng nhập chung |
| POST | `/auth/logout` | Customer/Admin | Hủy Session |
| GET | `/auth/me` | Customer/Admin | Account hiện tại |
| PATCH | `/auth/password` | Customer/Admin | Đổi mật khẩu |
| GET | `/admin/profile` | Admin | Xem hồ sơ Admin hiện tại |
| PATCH | `/admin/profile` | Admin | Cập nhật fullName của Admin hiện tại |
Admin tạo thủ công; không đăng ký Admin hoặc reset password MVP. Customer password tối thiểu 8 ký tự, có chữ và số, bcrypt. Login Admin mới vô hiệu hóa Session Admin trước. Đổi password xác minh mật khẩu hiện tại, thu hồi Session khác và giữ Session hiện tại. Customer LOCKED không đăng nhập được, Session hiện có bị thu hồi.

## 3. Public Catalog và Customer
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| GET | `/categories`, `/teams`, `/seasons` | Guest/Customer | Catalog ACTIVE |
| GET | `/products` | Guest/Customer | Danh sách/tìm kiếm/lọc/sắp xếp |
| GET | `/products/:productId` | Guest/Customer | Chi tiết Product ACTIVE |
| GET/PATCH | `/customers/me` | Customer | Xem/cập nhật hồ sơ |
| GET/POST | `/customers/me/addresses` | Customer | Liệt kê/tạo Address |
| PATCH/DELETE | `/customers/me/addresses/:addressId` | Customer | Sửa/xóa Address |
| DELETE | `/customers/me` | Customer | Xóa tài khoản, yêu cầu currentPassword |
Public catalog chỉ trả Category/Team/Season ACTIVE và Product ACTIVE; hàng hết vẫn hiển thị. Product INACTIVE ẩn và không thể thêm Cart/Checkout; relation catalog INACTIVE ẩn/null. Public Product chỉ trả Variant ACTIVE, không trả stock quantity hoặc embedding. Tìm kiếm không phân biệt hoa/thường/dấu. Phone hồ sơ Customer tùy chọn; nếu có đúng 10 chữ số bắt đầu 0; recipientPhone của Address bắt buộc. Customer tối đa 5 Address; Address đầu tiên mặc định; xóa default thì chọn Address còn lại tạo sớm nhất. Không xóa Address đang được Order chưa kết thúc tham chiếu. Xóa Customer chỉ khi không có Order PENDING_CONFIRMATION/CONFIRMED/SHIPPING; xóa dữ liệu Customer phụ thuộc nhưng giữ Admin Notification, AuditLog, BusinessStatistic.

## 4. Cart và Cart Sync
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| POST | `/cart/sync` | Customer | Đồng bộ Guest Cart |
| GET | `/cart` | Customer | Xem Cart |
| POST | `/cart/items` | Customer | Thêm Variant/tăng quantity |
| PATCH | `/cart/items/:cartItemId` | Customer | Thay quantity |
| DELETE | `/cart/items/:cartItemId` | Customer | Xóa dòng |
| DELETE | `/cart` | Customer | Xóa CartItem, giữ Cart |
POST /cart/sync yêu cầu header Idempotency-Key; body `{ items: [{ variantId, quantity }] }`. Backend chuẩn hóa payload và tính SHA-256 requestHash. UNIQUE `(customerId, idempotencyKey)`: cùng key/hash trả responseSnapshot cũ, không merge lần hai; cùng key khác hash trả 409. Cập nhật Cart, tạo CartSyncRequest và responseSnapshot trong cùng transaction. Transaction lỗi không tạo bản ghi thành công. Guest Cart trùng Variant được cộng quantity rồi merge với Cart Customer; Variant không hợp lệ trả warning. Cart giữ dòng vượt stock; mỗi dòng trả canCheckout, warningCode, warningMessage; code PRODUCT_INACTIVE, VARIANT_INACTIVE, INSUFFICIENT_STOCK. Frontend chỉ xóa Guest Cart khi Backend xác nhận thành công. Cart thường lấy Customer từ Session; thêm/sửa quantity không yêu cầu quantity ≤ stock.

## 5. Coupon
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| POST | `/coupons/validate` | Customer | Validate Coupon trên Cart |
| GET | `/coupons` | Guest/Customer | Coupon ACTIVE còn hiệu lực |
| GET/POST | `/admin/coupons` | Admin | Danh sách/tạo |
| GET/PATCH | `/admin/coupons/:couponId` | Admin | Chi tiết/cập nhật |
| PATCH | `/admin/coupons/:couponId/status` | Admin | ACTIVE/INACTIVE |
Mỗi Order tối đa một Coupon; giảm subtotal, không giảm shippingFee. Chỉ có giới hạn tổng lượt dùng usageLimit/usedCount; không perCustomerLimit/CouponUsage. Validate không reserve/không tăng usedCount; Checkout revalidate. usedCount tăng khi Order tạo thành công và hoàn đúng một lần khi Order bị hủy/từ chối. MVP không có giá sale/khuyến mại trực tiếp trên Product.

## 6. Customer Order và Checkout
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| POST | `/orders` | Customer | Tạo Order |
| GET | `/orders` | Customer | Danh sách Order của mình |
| GET | `/orders/:orderId` | Customer | Chi tiết Order của mình |
| GET | `/orders/:orderId/status-history` | Customer | Lịch sử trạng thái |
| POST | `/orders/:orderId/cancel` | Customer | Hủy PENDING_CONFIRMATION |
POST /orders yêu cầu Idempotency-Key; lưu requestHash. UNIQUE `(customerId, idempotencyKey)`: cùng key/hash trả Order hiện có; cùng key khác hash trả 409; request đồng thời chỉ tạo một Order. Request gồm addressId, các dòng variantId/quantity/cartItemId/cartItemUpdatedAt và couponCode nullable; không tin tổng tiền Frontend. Backend kiểm tra giá/phí ship hiện hành, Address ownership, Product/Variant, stock, Coupon. Nếu sai lệch/không hợp lệ, từ chối toàn bộ và giữ Cart. Tạo Order snapshot, OrderItem, trừ stock + InventoryAdjustment, tăng Coupon.usedCount, OrderStatusHistory đầu tiên và DAILY_ORDER_COUNT trong cùng transaction. Chỉ xóa CartItem khớp cartItemId + cartItemUpdatedAt; dòng thêm/sửa sau đó giữ nguyên. Order mới PENDING_CONFIRMATION, COD, UNPAID; snapshot không đổi bởi giá/phí ship sau này. GET detail trả snapshot, OrderItems, DeliveryFailure, canCancel. Status history tăng dần, changedBy chỉ SYSTEM/ADMIN/CUSTOMER, không trả changedByAccountId. Customer chỉ hủy PENDING_CONFIRMATION, reason bắt buộc.

## 7. Admin Order và COD
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| GET | `/admin/orders` | Admin | Danh sách/tìm kiếm/lọc |
| GET | `/admin/orders/:orderId` | Admin | Chi tiết |
| POST | `/admin/orders/:orderId/confirm` | Admin | PENDING_CONFIRMATION → CONFIRMED |
| POST | `/admin/orders/:orderId/reject` | Admin | Từ chối, hoàn stock/Coupon |
| POST | `/admin/orders/:orderId/ship` | Admin | CONFIRMED → SHIPPING |
| POST | `/admin/orders/:orderId/delivery-failures` | Admin | Ghi lần giao thất bại |
| POST | `/admin/orders/:orderId/cancel` | Admin | Hủy SHIPPING sau 3 lần lỗi |
| POST | `/admin/orders/:orderId/confirm-payment` | Admin | Xác nhận thu COD sau DELIVERED |
Admin xác nhận/từ chối trong 24h; quá hạn chỉ nhắc/cảnh báo, không tự đổi trạng thái. Reject/Cancel hợp lệ hoàn stock/Coupon đúng một lần. Chỉ xác nhận COD khi DELIVERED và UNPAID; amount = Order.totalAmount, không nhập thủ công. Chuyển DELIVERED cập nhật DAILY_PRODUCT_SALES và DAILY_REVENUE theo ngày giao, chỉ tính Order DELIVERED; idempotent cùng transaction.

## 8. Admin Product, Catalog và Image
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| GET/POST | `/admin/products` | Admin | Danh sách/tạo |
| GET/PATCH | `/admin/products/:productId` | Admin | Chi tiết/cập nhật |
| PATCH | `/admin/products/:productId/variants/:variantId/stock` | Admin | Điều chỉnh stock |
| PATCH | `/admin/products/:productId/status` | Admin | ACTIVE/INACTIVE |
| PATCH | `/admin/products/:productId/variants/:variantId/status` | Admin | ACTIVE/INACTIVE Variant |
| POST | `/admin/products/bulk-delete` | Admin | Xóa hàng loạt |
| POST | `/admin/products/:productId/copy` | Admin | Sao chép |
| POST | `/admin/products/bulk-copy` | Admin | Sao chép hàng loạt |
| POST | `/admin/products/import` | Admin | Import XLSX/JSON/XML |
| GET | `/admin/products/export` | Admin | Export theo filter |
| GET/POST | `/admin/categories`, `/admin/teams`, `/admin/seasons` | Admin | Danh sách/tạo catalog |
| GET/PATCH | `/admin/categories/:id`, `/admin/teams/:id`, `/admin/seasons/:id` | Admin | Chi tiết/cập nhật |
| PATCH | `/admin/categories/:id/status`, `/admin/teams/:id/status`, `/admin/seasons/:id/status` | Admin | ACTIVE/INACTIVE |
ProductCode Backend tự sinh; giá chung mọi size; Season tùy chọn. Create yêu cầu Category/Team ACTIVE; Season nếu có phải ACTIVE. Product/Variant mặc định ACTIVE. PATCH không sửa id, ProductCode, stock, status hoặc embedding qua endpoint metadata. Thay ảnh dùng images/removeImageIds/primaryImageId; tối thiểu một ảnh và đúng một ảnh chính. Product chỉ hard-delete nếu chưa từng được OrderItem tham chiếu và không có InventoryAdjustment thuộc Variant; nếu không chuyển INACTIVE. Copy tạo ProductCode mới, stock 0, INACTIVE. Import xử lý từng dòng, trả lỗi; không tạo ImportHistory entity. Catalog được Product tham chiếu không hard-delete.

### Quản lý embedding ảnh
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| GET | `/admin/products/:productId/images` | Admin | Danh sách ảnh, trạng thái, filter, thời điểm xử lý gần nhất |
| GET | `/admin/products/:productId/images/:imageId/embedding-history` | Admin | Lịch sử embedding |
| POST | `/admin/products/:productId/images/:imageId/embedding-retry` | Admin | Retry thủ công |
Status PENDING → PROCESSING → SUCCESS/FAILED. Retry chỉ ảnh hiện hành FAILED; mỗi lần tạo EmbeddingHistory mới; không tự retry. Mỗi ảnh một tác vụ PROCESSING; mỗi Product tối đa một thao tác thay ảnh PROCESSING. Khi restart, tác vụ PROCESSING mất worker chuyển FAILED để Admin retry. Ảnh mới lưu PENDING và chưa searchable đến SUCCESS. Thay ảnh hiện hành lưu URL ứng viên vào pendingImageUrl; imageUrl/embedding cũ vẫn hoạt động, chỉ hoán đổi khi SUCCESS; FAILED xóa pendingImageUrl và giữ ảnh cũ. Xóa ảnh xóa embedding/history và vô hiệu hóa tác vụ muộn.

## 9. Inventory và Settings
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| GET | `/admin/inventory` | Admin | Tồn kho theo mọi Variant |
| GET | `/admin/inventory/adjustments` | Admin | Lịch sử InventoryAdjustment |
| GET/PATCH | `/admin/settings` | Admin | Đọc/cập nhật shippingFee, lowStockThreshold |
Điều chỉnh stock dùng PATCH Variant stock; không endpoint riêng. Body stockQuantity mới; Backend tính delta và ghi InventoryAdjustment MANUAL cùng transaction; không reason; không đổi quantity thì không tạo Adjustment. MANUAL: adminId NOT NULL/orderId NULL. Nguồn Order: adminId NULL/orderId NOT NULL lúc tạo; có thể SET NULL khi Order bị xóa hợp lệ. Lịch sử dùng quantityBefore/quantityAfter. lowStockThreshold toàn cục mặc định 5; shippingFee chỉ áp dụng Order mới.

## 10. Customer Management và Dashboard
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| GET | `/admin/customers` | Admin | Danh sách/tìm kiếm |
| GET | `/admin/customers/:customerId` | Admin | Chi tiết |
| GET | `/admin/customers/:customerId/orders` | Admin | Lịch sử Order |
| PATCH | `/admin/customers/:customerId/status` | Admin | Khóa/mở khóa |
| GET | `/admin/dashboard` | Admin | Dashboard tổng hợp |
Admin chỉ xem/tìm kiếm/lịch sử/khóa/mở khóa; không sửa hồ sơ, reset mật khẩu hoặc xóa Customer thay Customer. Lock yêu cầu reason; unlock reason tùy chọn; revoke sessions; tạo AuditLog và đúng một Customer Account Notification. Admin chỉ nhận Toast, không tạo Admin Notification. Dashboard gồm doanh thu/đơn, ngày/tháng, Top Products chỉ từ Order DELIVERED, tồn kho thấp/hết và Order theo trạng thái; dùng BusinessStatistic và tồn kho hiện tại.

## 11. Notifications và AuditLog
| Method | Endpoint | Actor |
|---|---|---|
| GET | `/admin/notifications` | Admin |
| GET | `/admin/notifications/:notificationId` | Admin |
| PATCH | `/admin/notifications/:notificationId/read` | Admin |
| PATCH | `/admin/notifications/read-all` | Admin |
| DELETE | `/admin/notifications/:notificationId` | Admin |
| POST | `/admin/notifications/bulk-delete` | Admin |
| GET | `/customers/me/notifications` | Customer |
| GET | `/customers/me/notifications/:notificationId` | Customer |
| PATCH | `/customers/me/notifications/:notificationId/read` | Customer |
| PATCH | `/customers/me/notifications/read-all` | Customer |
| DELETE | `/customers/me/notifications/:notificationId` | Customer |
| POST | `/customers/me/notifications/bulk-delete` | Customer |
| GET | `/admin/audit-logs` | Admin |
| GET | `/admin/audit-logs/:auditLogId` | Admin |
| GET | `/admin/audit-logs/export` | Admin |
Notification list filter/pagination; list không mark read; mở detail mark read; không mark unread. Delete unread cần xác nhận Frontend; bulk delete partial success. Admin 6 nhóm Order/Inventory/AI/System/Security/Backup; Customer nhóm Order/Account. Admin Notification giữ snapshot khi dữ liệu liên quan bị xóa; Customer Notification xóa theo Customer. Không WebSocket/Email/SMS/Push. AuditLog export Excel theo toàn bộ filter, stream trực tiếp, không file tạm/public URL. Field theo Data Model: actorAccountId, actorNameSnapshot, action, entityType, entityId, entityLabelSnapshot, result, oldData, newData, metadata, reason, createdAt. Immutable; không audit thao tác đọc/lọc/xem Notification. Export tự ghi AuditLog sau khi kết thúc; không xuất chính record đó. Không có Backup API/BackupLog/BackupHistory entity.

## 12. AI Visual Search
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| POST | `/ai/visual-search` | Guest/Customer | Tìm Product bằng ảnh |
Frontend → Node Backend → Python FastAPI tạo query embedding CLIP → Node truy vấn PostgreSQL/pgvector. Python không truy cập DB. JPG/JPEG/PNG tối đa 10 MB; 5 request/phút/Guest IP và 5 request/phút/Customer account, kèm IP limit; timeout 30 giây; tối đa 2 tác vụ đồng thời. Tối đa 10 Product ACTIVE vượt threshold, không trả similarity/score. Không partial result, keyword fallback, automatic retry; không lưu ảnh truy vấn/lịch sử tìm kiếm.

## 13. Use Case traceability
| Use Case | Nhóm API |
|---|---|
| UC-G01–G03 | Public Catalog |
| UC-G04 | AI Visual Search |
| UC-G05 | Guest Cart Frontend; POST /cart/sync sau login |
| UC-G06–G07, UC-C12–C13 | Auth |
| UC-C01–C02 | Customer Profile/Addresses/Delete |
| UC-C03–C04 | Cart |
| UC-C05 | Coupon |
| UC-C06–C11 | Checkout/Customer Order/Admin Order/COD |
| UC-C14, UC-A18 | Customer/Admin Notifications |
| UC-A01–A06 | Admin Product/Catalog/Variants/Images |
| UC-A07–A08 | Inventory/Adjustments |
| UC-A09–A11 | Admin Order/COD |
| UC-A12 | Admin Coupons |
| UC-A13 | Customer Management |
| UC-A14–A15 | Dashboard/Settings |
| UC-A16 | Admin Profile/Auth Password |
| UC-A17 | AuditLog |

## 14. Transaction bắt buộc
- Tạo Order: Order, OrderItem, trừ kho, InventoryAdjustment, Coupon.usedCount, OrderStatusHistory, DAILY_ORDER_COUNT và CartItem xử lý trong cùng transaction.
- Cancel/Reject: đổi trạng thái, history, hoàn kho, InventoryAdjustment, hoàn Coupon cùng transaction; chống hoàn lặp.
- DELIVERED: đổi trạng thái, history, DAILY_PRODUCT_SALES, DAILY_REVENUE cùng transaction; chống cộng lặp.
- Cart Sync: merge Cart, tạo CartSyncRequest và responseSnapshot cùng transaction.
- Stock update: ProductVariant.stockQuantity và InventoryAdjustment cùng transaction.
- COD collection: CODPayment và paymentStatus cùng transaction.
- Notification/AuditLog lỗi không rollback nghiệp vụ đã thành công; retry/log theo FR/NFR.

## 15. Open Points kỹ thuật
Cookie Secure/SameSite, CSRF, Session store/thu hồi Session; format ProductCode/OrderCode; upload/lưu ảnh và import/export; timeout/circuit breaker/xác thực Backend–AI Service; SQL migration cho partial unique index, pgvector/HNSW và constraint Prisma chưa biểu diễn trực tiếp. Không Open Point nào được thay đổi quy tắc nghiệp vụ đã chốt.


## 16. Chi tiết hợp đồng API – Auth và Admin Profile

Quy ước trong các ví dụ: các response thành công được bọc trong `{ success: true, data, message }`; lỗi theo envelope tại mục 1. Những field không liệt kê không được tự ý trả về.

### 16.1. POST /auth/register

**Request JSON**
```json
{
  "fullName": "Nguyen Van A",
  "email": "customer@example.com",
  "password": "example123",
  "phone": "0912345678"
}
```
- `phone` optional; nếu có phải đúng 10 chữ số và bắt đầu bằng 0.
- Email chuẩn hóa nhất quán trước khi kiểm tra UNIQUE.
- Password tối thiểu 8 ký tự, có ít nhất một chữ cái và một chữ số.
- Backend tạo Account role CUSTOMER, hash bcrypt và tạo Session trong cùng luồng đăng ký.

**Response 201 – data**
```json
{
  "account": {
    "id": "uuid",
    "fullName": "Nguyen Van A",
    "email": "customer@example.com",
    "phone": "0912345678",
    "role": "CUSTOMER"
  }
}
```
Không trả password/passwordHash hoặc session identifier.

**Lỗi chính:** 400 thiếu/sai cấu trúc; 409 email đã tồn tại; 422 password/phone không đạt quy tắc.

### 16.2. POST /auth/login

**Request JSON**
```json
{
  "email": "customer@example.com",
  "password": "example123"
}
```
**Response 200 – data:** `{ account: { id, fullName, email, role } }`; Session được thiết lập bằng cookie HttpOnly do Backend quản lý.

**Lỗi chính:** 401 thông tin đăng nhập không hợp lệ; 403 tài khoản LOCKED; 429 vượt giới hạn đăng nhập. Không tiết lộ email có tồn tại hay không. Với Admin, đăng nhập mới phải vô hiệu hóa Session Admin đang hoạt động trước khi tạo Session mới.

### 16.3. POST /auth/logout

Không yêu cầu body. Hủy Session hiện tại và xóa cookie Session.

**Response:** 204 No Content. Gọi lặp khi Session đã hết hạn vẫn được xử lý an toàn.

### 16.4. GET /auth/me

Không yêu cầu query/body. Actor Customer hoặc Admin có Session hợp lệ.

**Response 200 – data**
```json
{
  "account": {
    "id": "uuid",
    "fullName": "Nguyen Van A",
    "email": "customer@example.com",
    "role": "CUSTOMER"
  }
}
```
Phone có thể trả thêm cho Customer nếu cần hiển thị hồ sơ; không trả passwordHash, session ID hoặc thông tin xác thực.

**Lỗi chính:** 401 Session không hợp lệ/hết hạn/bị thu hồi.

### 16.5. PATCH /auth/password

**Request JSON**
```json
{
  "currentPassword": "oldExample123",
  "newPassword": "newExample456",
  "confirmNewPassword": "newExample456"
}
```
- Áp dụng cho Customer và Admin đang đăng nhập.
- Xác minh currentPassword; newPassword tối thiểu 8 ký tự, có chữ và số, không trùng mật khẩu hiện tại; confirmNewPassword phải khớp.
- Hash bcrypt; thu hồi các Session khác của Account và giữ Session hiện tại.

**Response 200 – data:** `{ passwordChanged: true }`.

**Lỗi chính:** 401 sai mật khẩu hiện tại/Session không hợp lệ; 422 mật khẩu mới không đạt quy tắc hoặc xác nhận không khớp.

### 16.6. GET /admin/profile

Admin hiện tại được xác định từ Session, không nhận adminId.

**Response 200 – data**
```json
{
  "profile": {
    "id": "uuid",
    "fullName": "Admin",
    "email": "admin@example.com",
    "role": "ADMIN"
  }
}
```
Email không được chỉnh sửa.

### 16.7. PATCH /admin/profile

**Request JSON**
```json
{
  "fullName": "Admin mới"
}
```
Chỉ fullName được phép cập nhật. Nếu không đổi giá trị, trả thành công nhưng không tạo AuditLog.

**Response 200 – data:** `{ profile: { id, fullName, email, role } }`.

**Lỗi chính:** 401 Session không hợp lệ; 403 không phải Admin; 422 fullName rỗng/vượt giới hạn.



## 17. Chi tiết hợp đồng API – Cart và Cart Sync

### 17.1. POST /cart/sync

**Header:** `Idempotency-Key: <opaque-client-key>`.

**Request JSON**
```json
{
  "items": [
    { "variantId": "uuid-1", "quantity": 2 },
    { "variantId": "uuid-2", "quantity": 1 }
  ]
}
```
- Chỉ Customer đã đăng nhập; Guest Cart gốc vẫn do Frontend lưu.
- Backend chuẩn hóa danh sách (gộp Variant trùng, sắp xếp ổn định) trước khi tính SHA-256 requestHash.
- Tạo CartSyncRequest và thay đổi Cart trong cùng transaction; responseSnapshot phải là response sẽ trả cho Client.
- Cùng Customer/key/hash: trả lại responseSnapshot đã lưu, không merge lại. Cùng Customer/key nhưng hash khác: 409 IDEMPOTENCY_KEY_REUSED.
- Nếu transaction thất bại, không để lại CartSyncRequest biểu thị thành công; Client retry bằng cùng key.
- Variant không tồn tại/không còn hợp lệ được bỏ qua và trả warning, không làm hỏng các dòng hợp lệ khác. Tổng quantity vượt tồn kho vẫn được giữ trong Cart.
- Frontend chỉ xóa Guest Cart sau response thành công.

**Response 200 – data**
```json
{
  "items": [
    {
      "cartItemId": "uuid",
      "variantId": "uuid-1",
      "productId": "uuid",
      "productName": "Home Shirt",
      "size": "L",
      "quantity": 2,
      "unitPrice": 450000,
      "canCheckout": true,
      "warningCode": null,
      "warningMessage": null
    }
  ],
  "warnings": []
}
```
Không trả stock quantity. WarningCode hợp lệ: PRODUCT_INACTIVE, VARIANT_INACTIVE, INSUFFICIENT_STOCK.

### 17.2. GET /cart

Không có body. Backend lấy Cart theo Customer trong Session.

**Response 200 – data:** `{ items: [...], subtotal: 900000 }`; từng item có cartItemId, variantId, productId, productName, size, quantity, current unitPrice, lineTotal, canCheckout, warningCode, warningMessage. Không trả tồn kho thực tế. GET không tự xóa hoặc sửa CartItem.

### 17.3. POST /cart/items

**Request JSON:** `{ "variantId": "uuid", "quantity": 1 }`.
- Nếu Variant đã có trong Cart, cộng quantity theo quy tắc add/increment.
- Chấp nhận quantity vượt stock; response trả warning INSUFFICIENT_STOCK.
- Từ chối Product INACTIVE hoặc Variant INACTIVE; không tạo dòng mới.

**Response:** 200 với CartItem sau cập nhật và các trường cảnh báo.

### 17.4. PATCH /cart/items/:cartItemId

**Request JSON:** `{ "quantity": 3 }`. Quantity phải là số nguyên dương. Backend kiểm tra quyền sở hữu CartItem qua Session; cho phép vượt stock và trả warning tương ứng.

**Response:** 200 với CartItem sau cập nhật.

### 17.5. DELETE /cart/items/:cartItemId và DELETE /cart

- DELETE một dòng chỉ xóa CartItem thuộc Customer hiện tại; không tìm thấy/không thuộc quyền trả 404 theo chính sách không tiết lộ tài nguyên.
- DELETE /cart xóa toàn bộ CartItem nhưng giữ Cart.
- Cả hai thao tác idempotent khi mục tiêu đã không còn tồn tại.

**Response:** 204 No Content.

**Lỗi nghiệp vụ chính:** 401 chưa đăng nhập; 404 CartItem không tồn tại/không thuộc Customer; 409 idempotency key dùng lại với payload khác; 422 quantity/variant không hợp lệ.

## 18. Chi tiết hợp đồng API – Tạo Order

### 18.1. POST /orders

**Header bắt buộc:** `Idempotency-Key`.

**Request JSON**
```json
{
  "addressId": "address-uuid",
  "items": [
    {
      "variantId": "variant-uuid",
      "quantity": 2,
      "expectedUnitPrice": 450000,
      "cartItemId": "cart-item-uuid",
      "cartItemUpdatedAt": "2026-12-14T08:30:00.000Z"
    }
  ],
  "couponCode": "NNKB10",
  "expectedShippingFee": 30000
}
```
`couponCode` có thể null hoặc bỏ qua nếu không dùng Coupon. Không nhận subtotal, discountAmount, shippingFee hoặc totalAmount như dữ liệu đáng tin cậy.

**Xử lý bắt buộc**
1. Xác định Customer từ Session; chuẩn hóa request và tính requestHash.
2. Kiểm tra idempotency theo UNIQUE (customerId, idempotencyKey). Cùng key/hash trả Order đã tạo; cùng key khác hash trả 409; request đồng thời chỉ một request được tạo Order.
3. Kiểm tra Address thuộc Customer; kiểm tra Product/Variant ACTIVE, số lượng, stock, giá hiện tại, shippingFee hiện tại và Coupon.
4. So sánh current unit price và shippingFee với expectedUnitPrice/expectedShippingFee từ snapshot Frontend đã xác nhận. Nếu bất kỳ dòng nào lệch hoặc điều kiện không hợp lệ, từ chối toàn bộ; không tạo Order và giữ Cart.
5. Trong một transaction tạo Order/OrderItem/snapshot, trừ stock và tạo InventoryAdjustment, tăng Coupon.usedCount, tạo OrderStatusHistory đầu tiên, cập nhật DAILY_ORDER_COUNT.
6. Chỉ xóa CartItem nếu cartItemId và cartItemUpdatedAt vẫn khớp phiên bản đã gửi. CartItem mới hoặc đã thay đổi sau lúc Frontend xác nhận phải được giữ.
7. Response thành công mới xác nhận Order đã tạo; mọi lỗi transaction rollback các thay đổi nghiệp vụ.

**Response 201 – data**
```json
{
  "order": {
    "id": "order-uuid",
    "orderCode": "string",
    "status": "PENDING_CONFIRMATION",
    "paymentMethod": "COD",
    "paymentStatus": "UNPAID",
    "subtotal": 900000,
    "discountAmount": 90000,
    "shippingFee": 30000,
    "totalAmount": 840000,
    "createdAt": "2026-12-14T08:35:00.000Z"
  }
}
```
Giá trị minh họa chỉ mô tả kiểu dữ liệu; Backend tính toàn bộ số tiền. Chi tiết Order trả snapshot đầy đủ ở endpoint GET detail.

**Lỗi chính**
- 401 Session không hợp lệ.
- 404 Address/Variant không tồn tại hoặc không thuộc phạm vi Customer.
- 409 IDEMPOTENCY_KEY_REUSED, stock thay đổi đồng thời hoặc trạng thái không còn cho phép.
- 422 PRICE_CHANGED, SHIPPING_FEE_CHANGED, PRODUCT_INACTIVE, VARIANT_INACTIVE, INSUFFICIENT_STOCK, COUPON_INVALID, ADDRESS_INVALID.
- 503 AI Service không liên quan đến bước tạo Order; lỗi phụ thuộc ngoài phạm vi không được làm sai trạng thái transaction.

