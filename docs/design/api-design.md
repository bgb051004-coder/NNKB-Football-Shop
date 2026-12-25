# API Design – NNKB Football Shop (Step 2.6)

> Trạng thái: Đặc tả thiết kế, chưa phải mã triển khai. Đồng bộ với Use Case, Functional Requirements, Logical ERD và Physical ERD.
> Base path: `/api/v1`. Frontend React → Node.js/Express Backend → PostgreSQL qua Prisma. Chỉ Node Backend truy cập Database; Python/FastAPI AI Service không truy cập Database.

## 1. Quy ước chung
- REST/JSON; field camelCase, Database snake_case; thời gian ISO 8601 UTC; tiền VND là số nguyên.
- Upload dùng multipart/form-data; ảnh JPG/JPEG/PNG tối đa 10 MB.
- Session dùng express-session, không dùng JWT. Backend suy ra Account/role từ Session; không tin accountId/customerId/adminId/role do Frontend gửi.
- Success: `{ success: true, data: {}, message: "..." }`; Error: `{ success: false, error: { code, message, details: [] } }`. Không trả stack trace, SQL, secret/token hoặc lỗi kỹ thuật nội bộ.
- Status: 200, 201, 204, 400, 401, 403, 404, 409, 413 (payload/file quá giới hạn), 422, 429, 500, 503.
- Pagination: page, limit, sortBy, sortOrder; response gồm items và pagination. Danh sách Admin mặc định 10/trang; Product Admin chọn 10/15.

## 2. Auth và Session
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| POST | `/auth/register` | Guest | Đăng ký Customer, tự đăng nhập |
| POST | `/auth/login` | Guest/Admin | Đăng nhập chung |
| POST | `/auth/logout` | Customer/Admin | Hủy Session |
| GET | `/auth/me` | Customer/Admin | Account hiện tại |
| GET | `/auth/csrf` | Guest/Customer/Admin | Cấp synchronizer CSRF token cho Session hiện tại |
| PATCH | `/auth/password` | Customer/Admin | Đổi mật khẩu |
| GET | `/admin/profile` | Admin | Xem hồ sơ Admin hiện tại |
| PATCH | `/admin/profile` | Admin | Cập nhật fullName của Admin hiện tại |
Admin tạo thủ công; không đăng ký Admin hoặc reset password MVP. Customer password tối thiểu 8 ký tự, có chữ và số, bcrypt. Login Admin mới vô hiệu hóa Session Admin trước. Đổi password xác minh mật khẩu hiện tại, thu hồi Session khác và giữ Session hiện tại. Customer LOCKED không đăng nhập được, Session hiện có bị thu hồi.

## 3. Public Catalog và Customer
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| GET | `/categories`, `/teams`, `/seasons` | Guest/Customer | Catalog ACTIVE |
| GET | `/announcement` | Guest/Customer | Dải thông báo đang bật: `{ announcement: { text } }`, hoặc `null` khi tắt |
| GET | `/products` | Guest/Customer | Danh sách/tìm kiếm/lọc/sắp xếp |
| GET | `/products/:productId` | Guest/Customer | Chi tiết Product ACTIVE |
| GET/PATCH | `/customers/me` | Customer | Xem/cập nhật hồ sơ |
| GET/POST | `/customers/me/addresses` | Customer | Liệt kê/tạo Address |
| PATCH/DELETE | `/customers/me/addresses/:addressId` | Customer | Sửa/xóa Address |
| DELETE | `/customers/me` | Customer | Xóa tài khoản, yêu cầu currentPassword |
DELETE /customers/me yêu cầu Session CUSTOMER, CSRF và body `{ currentPassword }`. Backend xác minh mật khẩu trong transaction khóa Account, từ chối 409 nếu còn Order PENDING_CONFIRMATION/CONFIRMED/SHIPPING; nếu đủ điều kiện thì xóa Account và dữ liệu phụ thuộc theo FK CASCADE/SET NULL, đồng thời xóa toàn bộ Session của Customer trong cùng transaction. Admin Notification/AuditLog và BusinessStatistic không bị xóa theo Customer.
Customer Profile/Address routes yêu cầu Session CUSTOMER; mutation có CSRF. Profile chỉ cho cập nhật fullName và phone; response không chứa passwordHash. Address tối đa 5/customer; Address đầu tiên mặc định, chuyển default trong transaction; xóa default thì chọn Address còn lại có createdAt sớm nhất. Không xóa Address được Order PENDING_CONFIRMATION/CONFIRMED/SHIPPING tham chiếu.\n\nPublic catalog chỉ trả Category/Team/Season ACTIVE và Product ACTIVE; hàng hết vẫn hiển thị. Product INACTIVE ẩn và không thể thêm Cart/Checkout; relation catalog INACTIVE ẩn/null. Public Product chỉ trả Variant ACTIVE, không trả stock quantity hoặc embedding. Tìm kiếm không phân biệt hoa/thường/dấu. Phone hồ sơ Customer tùy chọn; nếu có đúng 10 chữ số bắt đầu 0; recipientPhone của Address bắt buộc. Customer tối đa 5 Address; Address đầu tiên mặc định; xóa default thì chọn Address còn lại tạo sớm nhất. Không xóa Address đang được Order chưa kết thúc tham chiếu. Xóa Customer chỉ khi không có Order PENDING_CONFIRMATION/CONFIRMED/SHIPPING; xóa dữ liệu Customer phụ thuộc nhưng giữ Admin Notification, AuditLog, BusinessStatistic.

## 4. Cart và Cart Sync
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| POST | `/cart/sync` | Customer | Đồng bộ Guest Cart |
| GET | `/cart` | Customer | Xem Cart |
| POST | `/cart/items` | Customer | Thêm Variant/tăng quantity |
| PATCH | `/cart/items/:cartItemId` | Customer | Thay quantity |
| DELETE | `/cart/items/:cartItemId` | Customer | Xóa dòng |
| DELETE | `/cart` | Customer | Xóa CartItem, giữ Cart |
POST /cart/sync yêu cầu header Idempotency-Key; body `{ items: [{ variantId, quantity }] }`. Backend chuẩn hóa payload và tính SHA-256 requestHash. UNIQUE `(customerId, idempotencyKey)`: cùng key/hash trả responseSnapshot cũ, không merge lần hai; cùng key khác hash trả 409. Cập nhật Cart, tạo CartSyncRequest và responseSnapshot trong cùng transaction. Transaction lỗi không tạo bản ghi thành công. Guest Cart trùng Variant được cộng quantity rồi merge với Cart Customer; Variant không hợp lệ trả warning. Cart giữ dòng vượt stock; mỗi dòng trả canCheckout, warningCode, warningMessage; code PRODUCT_INACTIVE, VARIANT_INACTIVE, INSUFFICIENT_STOCK. Customer Cart response trả thêm cartItemUpdatedAt (ISO 8601 từ CartItem.updatedAt) để Checkout gửi optimistic concurrency token; chỉ xóa CartItem nếu ID/Variant/timestamp vẫn khớp. Frontend chỉ xóa Guest Cart khi Backend xác nhận thành công. Cart thường lấy Customer từ Session; thêm/sửa quantity không yêu cầu quantity ≤ stock.

## 5. Coupon
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| POST | `/coupons/validate` | Customer | Validate Coupon trên Cart |
| GET | `/coupons` | Guest/Customer | Coupon ACTIVE còn hiệu lực |
| GET/POST | `/admin/coupons` | Admin | Danh sách/tạo |
| GET/PATCH | `/admin/coupons/:couponId` | Admin | Chi tiết/cập nhật |
| PATCH | `/admin/coupons/:couponId/status` | Admin | ACTIVE/INACTIVE |
Mỗi Order tối đa một Coupon; giảm subtotal, không giảm shippingFee. Chỉ có giới hạn tổng lượt dùng usageLimit/usedCount; không perCustomerLimit/CouponUsage. Validate không reserve/không tăng usedCount; Checkout revalidate. usedCount tăng khi Order tạo thành công và hoàn đúng một lần khi Order bị hủy/từ chối. MVP không có giá sale/khuyến mại trực tiếp trên Product.

GET /coupons chỉ trả Coupon ACTIVE, đang trong khoảng startAt/endAt và chưa hết usageLimit; sắp xếp endAt tăng dần, phân trang page/limit (mặc định 1/10, tối đa 50). Response công khai chỉ gồm id, code, description, discountType, discountValue, minOrderAmount, maxDiscountAmount, startAt, endAt; BigInt trả chuỗi và không lộ usedCount/usageLimit. POST /coupons/validate yêu cầu Session CUSTOMER + CSRF, body { code }; Backend lấy Customer và Cart từ Session/Database, tự tính subtotal từ giá hiện tại và quantity, kiểm tra trạng thái Product/Variant, stock, Coupon status/thời gian/usageLimit/minOrderAmount rồi trả coupon và discountAmount. Không nhận customerId/subtotal từ Client. Lỗi nghiệp vụ gồm 404 COUPON_NOT_FOUND; 409 COUPON_INACTIVE/COUPON_NOT_STARTED/COUPON_EXPIRED/COUPON_EXHAUSTED; 422 CART_EMPTY/CART_NOT_CHECKOUT_READY/MIN_ORDER_AMOUNT_NOT_MET.

Admin Coupon API yêu cầu ADMIN; POST/PATCH mutation yêu cầu CSRF. Danh sách hỗ trợ page/limit, keyword theo code, status, discountType và sort endingSoon/newest/oldest; Admin response có usageLimit/usedCount. Create chuẩn hóa code uppercase, status ACTIVE, usedCount=0; code trùng trả 409 COUPON_CODE_EXISTS. Update chỉ cho description, discountType, discountValue, minOrderAmount, maxDiscountAmount, startAt, endAt, usageLimit; không cho sửa code/status/usedCount. Update khóa Coupon row và validate dữ liệu sau khi merge; usageLimit không được thấp hơn usedCount. Status ACTIVE từ chối Coupon hết hạn/hết lượt hoặc cấu hình không hợp lệ; Coupon có startAt trong tương lai có thể ACTIVE nhưng chưa xuất hiện ở public list. discountValue/minOrderAmount/maxDiscountAmount được serialize dạng chuỗi số nguyên.

## 6. Customer Order và Checkout
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| GET | `/checkout/config` | Guest/Customer | Lấy phí vận chuyển hiện hành |
| POST | `/orders` | Customer | Tạo Order |
| GET | `/orders` | Customer | Danh sách Order của mình |
| GET | `/orders/:orderId` | Customer | Chi tiết Order của mình |
| GET | `/orders/:orderId/status-history` | Customer | Lịch sử trạng thái |
| POST | `/orders/:orderId/cancel` | Customer | Hủy PENDING_CONFIRMATION |
GET /checkout/config chỉ trả shippingFee đọc từ system_configurations.shipping_fee; nếu cấu hình thiếu hoặc không hợp lệ, trả 503 SHIPPING_FEE_UNAVAILABLE. POST /orders yêu cầu Idempotency-Key; lưu requestHash. UNIQUE `(customerId, idempotencyKey)`: cùng key/hash trả Order hiện có; cùng key khác hash trả 409; request đồng thời chỉ tạo một Order. Request gồm addressId, các dòng variantId/quantity/expectedUnitPrice/cartItemId/cartItemUpdatedAt, một coupon object hoặc null và expectedShippingFee; không tin tổng tiền Frontend. Backend kiểm tra giá/phí ship hiện hành, Address ownership, Product/Variant, stock, Coupon. Nếu sai lệch/không hợp lệ, từ chối toàn bộ và giữ Cart. Tạo Order snapshot, OrderItem, trừ stock + InventoryAdjustment, tăng Coupon.usedCount, OrderStatusHistory đầu tiên và DAILY_ORDER_COUNT trong cùng transaction. Chỉ xóa CartItem khớp cartItemId + cartItemUpdatedAt; dòng thêm/sửa sau đó giữ nguyên. Order mới PENDING_CONFIRMATION, COD, UNPAID; snapshot không đổi bởi giá/phí ship sau này. GET detail trả snapshot, OrderItems, DeliveryFailure (reason, attemptedAt và admin.fullName để Customer biết Admin thực hiện), canCancel. Status history tăng dần, changedBy chỉ SYSTEM/ADMIN/CUSTOMER, không trả changedByAccountId. Customer chỉ hủy PENDING_CONFIRMATION, reason bắt buộc.

## 7. Admin Order và COD
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| GET | `/admin/orders` | Admin | Danh sách/tìm kiếm/lọc/phân trang/sắp xếp |
| GET | `/admin/orders/:orderId` | Admin | Chi tiết snapshot, Customer, OrderItems, CODPayment và lịch sử |
| POST | `/admin/orders/:orderId/confirm` | Admin | PENDING_CONFIRMATION → CONFIRMED |
| POST | `/admin/orders/:orderId/reject` | Admin | Từ chối, hoàn stock/Coupon |
| POST | `/admin/orders/:orderId/ship` | Admin | CONFIRMED → SHIPPING |
| POST | `/admin/orders/:orderId/deliver` | Admin | SHIPPING → DELIVERED |
| POST | `/admin/orders/:orderId/delivery-failures` | Admin | Ghi lần giao thất bại |
| POST | `/admin/orders/:orderId/cancel` | Admin | Hủy SHIPPING sau 3 lần lỗi |
| POST | `/admin/orders/:orderId/confirm-payment` | Admin | Xác nhận thu COD sau DELIVERED |
Danh sách Admin Order hỗ trợ page/limit (mặc định 1/10, limit tối đa 50), keyword theo OrderCode/Customer name/email/phone, status, paymentStatus, dateFrom/dateTo ISO 8601, sortBy createdAt/totalAmount/orderCode và sortOrder asc/desc. Chi tiết trả Customer, các snapshot địa chỉ/giá/Coupon, OrderItems snapshot, CODPayment, OrderStatusHistory và DeliveryFailure; không trả idempotencyKey/requestHash hoặc ID tài khoản nội bộ của Admin. BigInt được serialize thành chuỗi thập phân. Admin xác nhận/từ chối trong 24h; quá hạn chỉ nhắc/cảnh báo, không tự đổi trạng thái. Reject/Cancel hợp lệ hoàn stock/Coupon đúng một lần. Chỉ xác nhận COD khi DELIVERED và UNPAID; amount = Order.totalAmount, không nhập thủ công. Chuyển DELIVERED cập nhật DAILY_PRODUCT_SALES và DAILY_REVENUE theo ngày giao, chỉ tính Order DELIVERED; idempotent cùng transaction.

## 8. Admin Product, Catalog và Image
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| GET/POST | `/admin/products` | Admin | Danh sách/tạo |
| GET/PATCH | `/admin/products/:productId` | Admin | Chi tiết/cập nhật |
| POST | `/admin/products/:productId/variants` | Admin | Thêm size mới, stock khởi tạo 0 |
| DELETE | `/admin/products/:productId/variants/:variantId` | Admin | Xóa Variant chưa có tham chiếu/lịch sử |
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
ProductCode Backend tự sinh; giá chung mọi size; Season tùy chọn. Admin có thể thêm Variant sau khi tạo Product (size chuẩn hóa uppercase, stock khởi tạo 0, tối đa 20 Variant/Product). Chỉ xóa cứng Variant khi stock = 0 và chưa được OrderItem, CartItem hoặc InventoryAdjustment tham chiếu; nếu đã có lịch sử thì chỉ được chuyển INACTIVE để bảo toàn dữ liệu. Create yêu cầu Category/Team ACTIVE; Season nếu có phải ACTIVE. Product/Variant mặc định ACTIVE. PATCH không sửa id, ProductCode, stock, status hoặc embedding qua endpoint metadata. Thay ảnh dùng `images` (metadata của ảnh thay thế có `replaceImageId`), `removeImageIds` và `primaryImageId`; không cần upload lại ảnh giữ nguyên; sau cập nhật phải còn tối thiểu một ảnh và đúng một ảnh chính. Product chỉ hard-delete nếu chưa từng được OrderItem tham chiếu và không có InventoryAdjustment thuộc Variant; nếu không chuyển INACTIVE. Copy tạo ProductCode mới, stock 0, INACTIVE. Import xử lý từng dòng, trả lỗi; không tạo ImportHistory entity. Catalog được Product tham chiếu không hard-delete.

**Thử áo (thêm 25/12/2026).** `POST /admin/products` và `PATCH /admin/products/:productId` nhận thêm các trường multipart không bắt buộc: `tryOnImage` (một file PNG có nền trong suốt, cạnh dài từ 800px), `tryOnAnchors` (JSON `{ leftShoulder, rightShoulder, hem }`, mỗi điểm `{ x, y }` theo phần trăm ảnh, trái phải tính theo người mặc), `tryOnEnabled` (`true`/`false`), `removeTryOnImage` (`true`, chỉ PATCH). Thay ảnh thì các điểm cũ bị xóa và thử áo tắt, trừ khi gửi kèm giá trị mới. Lỗi 422: `TRY_ON_IMAGE_NOT_PNG`, `TRY_ON_IMAGE_TOO_SMALL`, `TRY_ON_IMAGE_NOT_TRANSPARENT`, `TRY_ON_FIELDS_INVALID`, `TRY_ON_INCOMPLETE`.

`GET /products` và `GET /products/:productId` trả thêm `tryOn`: `{ imageUrl, anchors }` khi đang bật, `null` khi tắt. `GET /products` nhận thêm bộ lọc `tryOn=true`. Không có endpoint nào nhận ảnh của khách.

### 8.1. Import/Export Product
- POST `/admin/products/import` nhận multipart/form-data với field `file`, hỗ trợ `.xlsx`, `.json`, `.xml`; tối đa 10 MB và 5.000 bản ghi mỗi lần.
- Dữ liệu mỗi Product gồm `name`, `description`, `categoryId`, `teamId`, `seasonId`, `shirtType`, `price`, `variants[]` (size). Có thể gửi kèm `productCode`, tên catalog, status, stock/status Variant từ file Export; Backend không sử dụng ProductCode/status/stock từ file để ghi đè.
- Mỗi bản ghi được validate độc lập và tạo trong transaction riêng. Category/Team bắt buộc ACTIVE; Season nếu có phải ACTIVE. Product/Variant được tạo ACTIVE, ProductCode do Database sinh, mọi Variant có stockQuantity=0. Không tạo InventoryAdjustment vì tồn kho ban đầu bằng 0.
- Import không tạo/cập nhật ảnh; dữ liệu ảnh không nằm trong bộ cột Export. Sau import, Admin có thể bổ sung ảnh qua API tạo/cập nhật Product.
- Response gồm totalRecords/importedCount/failedCount, danh sách Product tạo thành công và lỗi theo rowNumber. Nếu có lỗi, `failedRecordsDownload` trả JSON content để Frontend tạo tệp lỗi có thể chỉnh sửa và import lại. Không tạo ImportHistory entity.
- GET `/admin/products/export` hỗ trợ filter `keyword`, `status`, `categoryId`, `teamId`, `seasonId`, `shirtType`, sortBy/sortOrder và format=xlsx|json|xml (mặc định xlsx). Giao diện Admin cho phép chọn định dạng XLSX, JSON hoặc XML trước khi xuất. Export tối đa 5.000 Product mỗi file; vượt giới hạn trả 422 để Admin thu hẹp filter.
- XLSX dùng worksheet Products với cột metadata Product và variants dạng JSON trong một cell; JSON dùng object `{ products: [] }`; XML dùng root `<products>` và mỗi Product có nested `<variants><variant><size>…</size></variant></variants>`. ProductCode trong file Export chỉ để tham khảo, không được tái sử dụng khi Import.

### Quản lý embedding ảnh
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| GET | `/admin/products/:productId/images` | Admin | Danh sách ảnh, trạng thái, filter, thời điểm xử lý gần nhất |
| GET | `/admin/products/:productId/images/:imageId/embedding-history` | Admin | Lịch sử embedding |
| POST | `/admin/products/:productId/images/:imageId/embedding-retry` | Admin | Retry thủ công |
Status PENDING → PROCESSING → SUCCESS/FAILED. Retry chỉ áp dụng ảnh mới hiện hành có embeddingStatus=FAILED (chưa có embedding hoạt động). Nếu lần thay ảnh thất bại, ảnh hiện hành vẫn SUCCESS và được giữ nguyên; Admin muốn thử lại ảnh thay thế phải gửi lại file ứng viên qua PATCH Product, không dùng embedding-retry. Mỗi lần retry tạo EmbeddingHistory mới; không tự retry. Mỗi ảnh một tác vụ PROCESSING; mỗi Product tối đa một thao tác thay ảnh PROCESSING. Khi restart, tác vụ PROCESSING mất worker chuyển FAILED để Admin retry. Ảnh mới lưu PENDING và chưa searchable đến SUCCESS. Thay ảnh hiện hành lưu URL ứng viên vào pendingImageUrl; imageUrl/embedding cũ vẫn hoạt động, chỉ hoán đổi khi SUCCESS; FAILED xóa pendingImageUrl và giữ ảnh cũ. Xóa ảnh xóa embedding/history và vô hiệu hóa tác vụ muộn.

## 9. Inventory và Settings
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| GET | `/admin/inventory` | Admin | Tồn kho theo mọi Variant |
| GET | `/admin/inventory/adjustments` | Admin | Lịch sử InventoryAdjustment |
| GET/PATCH | `/admin/settings` | Admin | Đọc/cập nhật shippingFee, lowStockThreshold |
| DELETE | `/admin/settings/shipping-fee` | Admin | Xóa cấu hình phí vận chuyển mặc định |
| GET/PUT | `/admin/settings/announcement` | Admin | Đọc/lưu dải thông báo của cửa hàng: `{ enabled, text }` |
Điều chỉnh stock dùng PATCH Variant stock; không endpoint riêng. Body stockQuantity mới; Backend tính delta và ghi InventoryAdjustment MANUAL cùng transaction; không reason; không đổi quantity thì không tạo Adjustment. MANUAL: adminId NOT NULL/orderId NULL. Nguồn Order: adminId NULL/orderId NOT NULL lúc tạo; có thể SET NULL khi Order bị xóa hợp lệ. Lịch sử dùng quantityBefore/quantityAfter. lowStockThreshold toàn cục mặc định 5; shippingFee chỉ áp dụng Order mới. DELETE /admin/settings/shipping-fee yêu cầu CSRF, xóa riêng SystemConfiguration.shipping_fee, trả shippingFee=null và ghi AuditLog; Order đã tạo không đổi vì phí đã được snapshot. Nếu chưa có cấu hình, thao tác idempotent.

## 10. Customer Management và Dashboard
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| GET | `/admin/customers` | Admin | Danh sách/tìm kiếm/lọc/phân trang |
| GET | `/admin/customers/:customerId` | Admin | Chi tiết hồ sơ, Address và tổng hợp Order |
| GET | `/admin/customers/:customerId/orders` | Admin | Lịch sử Order có lọc/phân trang |
| PATCH | `/admin/customers/:customerId/status` | Admin | Khóa/mở khóa |
| GET | `/admin/dashboard` | Admin | Dashboard tổng hợp |

### 10.1. Danh sách và chi tiết Customer
- GET /admin/customers hỗ trợ page (mặc định 1), limit (10 hoặc 15, mặc định 10), keyword tìm không phân biệt hoa thường trên fullName/email/phone, status ACTIVE/LOCKED và sort newest/oldest theo createdAt. Chỉ trả Account role CUSTOMER.
- Mỗi item gồm id, fullName, email, phone, status, createdAt, updatedAt và orderCount. Không trả passwordHash hoặc Session.
- GET /admin/customers/:customerId trả hồ sơ Customer, danh sách Address (default trước, createdAt tăng dần), tổng orderCount, số Order theo từng status, deliveredOrderCount và deliveredOrderTotal dạng chuỗi số nguyên để tránh mất chính xác BigInt.
- Customer không tồn tại hoặc ID không phải UUID trả 404/422 tương ứng.

### 10.2. Lịch sử Order Customer
- GET /admin/customers/:customerId/orders hỗ trợ page/limit (mặc định 1/10; limit 10 hoặc 15), lọc status và paymentStatus; sắp xếp createdAt DESC.
- Response trả snapshot Order gồm orderCode/status/paymentMethod/paymentStatus, subtotal/discountAmount/shippingFee/totalAmount dạng chuỗi số nguyên, couponCodeSnapshot, snapshot người nhận/địa chỉ, createdAt/updatedAt và itemCount. Không thay snapshot bằng dữ liệu Product/Address hiện tại.
- Không tồn tại Customer trả 404.

### 10.3. Khóa/mở khóa Customer
- PATCH /admin/customers/:customerId/status yêu cầu CSRF và body { "status": "LOCKED", "reason": "..." } hoặc { "status": "ACTIVE" } (reason khi unlock tùy chọn, tối đa 500 ký tự).
- Khi LOCKED, reason bắt buộc. Backend khóa Account row, cập nhật status và thu hồi tất cả Session trong transaction. Sau khi transaction commit, ghi AuditLog và đúng một Customer Notification với retry/idempotency. Khi ACTIVE, thực hiện tương tự với sự kiện mở khóa. Lỗi AuditLog/Notification không rollback thay đổi status hoặc Session; không tạo Admin Notification, Admin nhận kết quả để hiển thị Toast.
- Gửi lại trạng thái hiện tại là thao tác idempotent: không tạo thêm AuditLog/Notification và không thay đổi Session.
- Chỉ Account role CUSTOMER được thao tác. Không cho Admin sửa hồ sơ, reset mật khẩu hoặc xóa Customer thay Customer.
- `GET /admin/dashboard` hỗ trợ `period=day|month` (mặc định day), `from` và `to` theo YYYY-MM-DD; phải truyền cả hai hoặc không truyền. Mặc định lấy 7 ngày gần nhất với period day hoặc 6 tháng gần nhất với period month. Giới hạn khoảng ngày 90 ngày hoặc 24 tháng tương ứng.
- `trends` trả từng bucket liên tục (ngày/tháng), `revenue` là chuỗi số nguyên và `orderCount` là số an toàn hoặc chuỗi nếu vượt Number.MAX_SAFE_INTEGER. Đọc DAILY_REVENUE và DAILY_ORDER_COUNT với dimensionType=ALL, dimensionKey=ALL.
- `topProducts` tối đa 5 Product, cộng DAILY_PRODUCT_SALES theo dimensionType=PRODUCT trong khoảng đã chọn; chỉ lấy dữ liệu được ghi nhận khi Order chuyển DELIVERED, trả productId, snapshot productName và quantitySold.
- `inventory` chỉ đếm Variant ACTIVE thuộc Product ACTIVE; trả activeVariantCount, lowStockThreshold (đọc SystemConfiguration key low_stock_threshold, mặc định 5), lowStockVariantCount (stock > 0 và <= threshold) và outOfStockVariantCount (stock = 0).
- `orderStatusCounts` là số Order hiện tại theo từng trạng thái, không giới hạn theo khoảng ngày.
- BusinessStatistic độc lập với Order/Product; không suy ra doanh thu từ Order chưa DELIVERED. Các luồng tạo Order và chuyển DELIVERED phải cập nhật BusinessStatistic trong cùng transaction và chống cộng trùng theo quy tắc mục 14.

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
Notification list filter/pagination; list không mark read; mở detail mark read; không mark unread. Delete unread cần xác nhận Frontend; bulk delete partial success. Admin 6 nhóm Order/Inventory/AI/System/Security/Backup; Customer nhóm Order/Account. Admin Notification giữ snapshot khi dữ liệu liên quan bị xóa; Customer Notification xóa theo Customer. Không WebSocket/Email/SMS/Push. AuditLog export XLSX/JSON/XML theo toàn bộ filter, stream trực tiếp, không file tạm/public URL. Field theo Data Model: actorAccountId, actorNameSnapshot, action, entityType, entityId, entityLabelSnapshot, result, oldData, newData, metadata, reason, createdAt. Immutable; không audit thao tác đọc/lọc/xem Notification. Export tự ghi AuditLog sau khi kết thúc; không xuất chính record đó. Không có Backup API/BackupLog/BackupHistory entity.

## 12. AI Visual Search
| Method | Endpoint | Actor | Mục đích |
|---|---|---|---|
| POST | `/ai/visual-search` | Guest/Customer | Tìm Product bằng ảnh |
Frontend → Node Backend → Python FastAPI tạo query embedding CLIP → Node truy vấn PostgreSQL/pgvector. Python không truy cập DB. JPG/JPEG/PNG tối đa 10 MB; Backend áp dụng giới hạn IP 5 request/phút cho mọi caller và thêm giới hạn độc lập 5 request/phút theo account cho Customer đã đăng nhập (Guest không cần Session); timeout 30 giây; tối đa 2 tác vụ đồng thời. Tối đa 10 Product ACTIVE vượt threshold, không trả similarity/score. Không partial result, keyword fallback, automatic retry; không lưu ảnh truy vấn/lịch sử tìm kiếm.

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
- DELIVERED: endpoint Admin chuyển SHIPPING → DELIVERED; đổi trạng thái, history, DAILY_PRODUCT_SALES, DAILY_REVENUE cùng transaction; chống cộng lặp.
- Cart Sync: merge Cart, tạo CartSyncRequest và responseSnapshot cùng transaction.
- Stock update: ProductVariant.stockQuantity và InventoryAdjustment cùng transaction.
- COD collection: CODPayment và paymentStatus cùng transaction.
- Notification/AuditLog lỗi không rollback nghiệp vụ đã thành công; retry/log theo FR/NFR.

## 15. Quy ước loại áo và ghi chú triển khai

`shirtType` chỉ phân loại mẫu/mục đích áo với các giá trị: `HOME` (sân nhà), `AWAY` (sân khách), `THIRD` (áo thứ ba), `GOALKEEPER` (thủ môn), `TRAINING` (áo tập). Không dùng `shirtType` để biểu diễn phiên bản Fan/Player; đây là thuộc tính khác và không thuộc phạm vi MVP.

Phiên bản Prisma cụ thể sẽ được khóa khi thiết lập môi trường ở Giai đoạn 3; không ảnh hưởng hợp đồng API.

Các quyết định Session/CSRF, upload/lưu file, ProductCode/OrderCode, hợp đồng Node–AI Service, vector dimension và hướng xử lý PostgreSQL/Prisma được chốt tại Mục 24. Không Open Point nào được thay đổi quy tắc nghiệp vụ đã chốt.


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




### 16.8. GET /auth/csrf

Không yêu cầu body; có thể gọi trước các thao tác đăng nhập/đăng ký hoặc sau khi khôi phục trang. Endpoint tạo/đảm bảo Session tiền xác thực nếu chưa có Session và cấp synchronizer token gắn với Session hiện tại.

**Response 200 – data**
```json
{
  "csrfToken": "opaque-session-bound-token"
}
```

Frontend giữ token trong bộ nhớ ứng dụng và gửi qua header X-CSRF-Token trên các request thay đổi trạng thái. Token không phải Session ID, không đưa vào URL hoặc log. Nếu Session thay đổi sau đăng nhập/đăng xuất, Frontend lấy token mới. Backend vẫn kiểm tra Origin/Referer theo allowlist; token không thay thế xác thực, phân quyền hoặc kiểm tra quyền sở hữu.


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
  "coupon": { "code": "NNKB10" },
  "expectedShippingFee": 30000
}
```
`coupon` là object `{ "code": string }`, hoặc null/bỏ qua nếu không dùng Coupon. Mỗi Order chỉ nhận tối đa một Coupon; không nhận mảng Coupon. Không nhận subtotal, discountAmount, shippingFee hoặc totalAmount như dữ liệu đáng tin cậy.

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



## 19. Chi tiết hợp đồng API – Admin Product và Inventory

### 19.1. GET /admin/products

**Query hỗ trợ**
- `page`, `limit` (chỉ 10 hoặc 15), `sortBy`, `sortOrder`.
- `keyword`: tìm theo ProductCode, tên, Category, Team, Season; không phân biệt hoa/thường và dấu.
- Bộ lọc `status`, `categoryId`, `teamId`, `seasonId`, `shirtType`.
- `shirtType` chỉ nhận `HOME`, `AWAY`, `THIRD`, `GOALKEEPER`, `TRAINING`; giá trị khác trả 422. Các filter còn lại được kiểm tra enum/định dạng; đổi filter hoặc keyword thì Frontend về trang 1.

**Response 200 – mỗi item**
`id, productCode, name, category { id, name, status }, team { id, name, status }, season { id, name, status } | null, shirtType, price, status, primaryImageUrl, createdAt, updatedAt`.
Admin nhìn thấy Product ACTIVE/INACTIVE và trạng thái Category/Team/Season liên quan; không trả vector/embedding.

### 19.2. GET /admin/products/:productId

**Response 200 – data**
- `product`: đầy đủ thông tin Product, cả trạng thái phân loại liên quan.
- `variants[]`: id, size, stockQuantity, status.
- `images[]`: id, imageUrl, isPrimary, displayOrder, embeddingStatus, pendingReplacement boolean và lastProcessedAt nếu có lịch sử.
- Không trả vector embedding hoặc secret AI.
- Product INACTIVE và Variant INACTIVE vẫn xuất hiện trong màn hình Admin.

### 19.3. POST /admin/products

**Request multipart/form-data**
- `name`, `description?`, `categoryId`, `teamId`, `seasonId?`, `shirtType` (một trong `HOME`, `AWAY`, `THIRD`, `GOALKEEPER`, `TRAINING`), `price`.
- `variants`: danh sách size và stock khởi tạo.
- `images`: ít nhất một file ảnh; có thể chỉ định thứ tự và ảnh chính theo metadata request.
- ProductCode do Backend sinh; không nhận ProductCode/status/embedding từ Client.
- Category/Team phải ACTIVE; Season nếu gửi phải ACTIVE. Size không trùng trong cùng Product; stock là số nguyên không âm; giá là số nguyên VND không âm.
- Product/Variant mặc định ACTIVE.
- Nếu có stock ban đầu lớn hơn 0, tạo InventoryAdjustment sourceType MANUAL, adminId là Admin hiện tại, orderId NULL; việc tạo Product/Variant, stock và adjustment phải nhất quán theo transaction nghiệp vụ.

**Response 201 – data:** Product mới cùng variants/images; ảnh mới có embeddingStatus PENDING và được xử lý bất đồng bộ. Lỗi AI không rollback Product đã lưu.

**Lỗi chính:** 401/403; 404 CATEGORY_NOT_FOUND, TEAM_NOT_FOUND hoặc SEASON_NOT_FOUND; 409 tên/mã/size xung đột theo ràng buộc; 422 dữ liệu/file không hợp lệ.

### 19.4. PATCH /admin/products/:productId

Chỉ cập nhật field metadata được gửi: name, description, categoryId, teamId, seasonId, shirtType, price. Không cho sửa productCode/id/timestamps/stock/status/embedding tại endpoint này.

**Request multipart/form-data** khi có thay đổi ảnh; nếu chỉ sửa metadata có thể dùng JSON.
- `images`: field lặp, tối đa 10 file, mỗi file tối đa 10 MiB. Chỉ nhận JPG/JPEG/PNG có MIME và nội dung hợp lệ.
- `imageMetadata`: JSON array cùng thứ tự với `images`; mỗi phần tử có `clientId` duy nhất và `replaceImageId` tùy chọn. Tối đa một phần tử được có `replaceImageId`; nếu không có thì file được thêm như ảnh mới.
- `removeImageIds`: JSON array các ProductImage ID cần xóa; không được trùng ID hoặc trùng với `replaceImageId`.
- `primaryImageId`: UUID của ảnh hiện có hoặc `clientId` của file upload. Chỉ ảnh có embedding SUCCESS mới có thể lập tức thành ảnh chính; ảnh mới/replacement được chọn làm ảnh chính chỉ được promote khi embedding SUCCESS.
- Khi có replaceImageId, Backend lưu file ứng viên và URL vào pendingImageUrl của ảnh cũ; ảnh cũ/embedding cũ vẫn hoạt động. Chỉ sau SUCCESS mới hoán đổi imageUrl/embedding và hoàn tất xóa ảnh cũ; FAILED thì giữ ảnh cũ. Backend từ chối nếu Product đã có tác vụ thay ảnh đang chạy.
- Không cần upload lại ảnh không thay đổi.
- Sau thao tác phải còn ít nhất một ảnh và đúng một ảnh chính.
- Thay ảnh đang có phải tạo embedding cho ảnh ứng viên trước; lưu URL ứng viên vào pendingImageUrl. Trong thời gian chờ, imageUrl/embedding cũ tiếp tục hoạt động. Khi SUCCESS mới hoán đổi; FAILED giữ ảnh cũ và xóa pendingImageUrl. Vì embeddingStatus của ảnh cũ vẫn SUCCESS, thao tác embedding-retry không áp dụng cho lần thay ảnh thất bại; Admin cần upload lại ảnh ứng viên qua PATCH. Một Product chỉ có một thao tác thay ảnh đang chạy; yêu cầu thay trùng trả 409.
- Thay đổi metadata/price/category không kích hoạt embedding; chỉ ảnh mới/thay ảnh mới kích hoạt.

**Response 200 – data:** Product sau cập nhật; với ảnh mới trả embeddingStatus PENDING; với thay ảnh đang xử lý trả trạng thái ảnh hiện hành cùng pendingReplacement=true.

Ảnh mới/replacement được reserve trong transaction trước khi worker được schedule. Response phản ánh snapshot sau transaction nhưng trước khi worker chạy, do đó ảnh mới là PENDING và replacement vẫn giữ trạng thái ảnh hiện hành với `pendingReplacement=true`. Không trả storage key ứng viên hoặc vector embedding.

### 19.4.1. Admin Product Images

`GET /admin/products/:productId/images` hỗ trợ `page`, `limit` (10 hoặc 15) và `embeddingStatus` (PENDING, PROCESSING, SUCCESS, FAILED). Response `data` gồm `items` và `pagination`; mỗi item có `id, imageUrl, isPrimary, pendingPrimary, displayOrder, embeddingStatus, pendingReplacement` và `lastProcessedAt` nếu đã có history. Không trả vector hoặc storage key nội bộ.

`GET /admin/products/:productId/images/:imageId/embedding-history` hỗ trợ `page` và `limit` (10 hoặc 15), trả history mới nhất trước với `id, source, status, startedAt, completedAt, errorMessage`.

`POST /admin/products/:productId/images/:imageId/embedding-retry` chỉ retry ảnh mới đang FAILED và chưa có embedding hợp lệ; mỗi lần tạo một EmbeddingHistory mới. Trả HTTP 200 với `historyId` và `embeddingStatus: PROCESSING`. Ảnh replacement thất bại không thuộc diện retry endpoint này.

### 19.5. PATCH /admin/products/:productId/variants/:variantId/stock

**Request JSON**
```json
{ "stockQuantity": 12 }
```
- stockQuantity là số nguyên không âm; Backend đọc stock hiện tại, tính quantityChange = new − old.
- Cập nhật Variant và tạo InventoryAdjustment sourceType MANUAL trong cùng transaction; adminId lấy từ Session, orderId NULL.
- Nếu không thay đổi số lượng: trả thành công nhưng không tạo InventoryAdjustment/AuditLog trùng.
- Cho phép điều chỉnh Variant ACTIVE hoặc INACTIVE; không tự đổi status khi stock về 0.
- Khóa hàng/conditional update để chống lost update và không cho stock âm khi có Order đồng thời.
- Khi vượt qua ngưỡng tồn kho thấp theo cấu hình toàn cục, phát notification theo cơ chế chống trùng đã chốt.

**Response 200 – data:** `{ variantId, stockQuantity, quantityChange }`.

### 19.6. PATCH Product/Variant status

- `PATCH /admin/products/:productId/status`: body `{ "status": "ACTIVE" | "INACTIVE" }`.
- `PATCH /admin/products/:productId/variants/:variantId/status`: body tương tự; Variant phải thuộc Product trên URL.
- Status không đổi: trả thành công, không tạo AuditLog/Notification trùng.
- Product INACTIVE ẩn khỏi public, không thêm Cart/Checkout. Variant INACTIVE không thêm Cart/Checkout; CartItem hiện có giữ lại kèm warning; Order hiện có không bị ảnh hưởng.
- Kích hoạt lại Variant bị từ chối nếu Product đang INACTIVE. ACTIVE Variant có thể thêm Cart khi Product ACTIVE, kể cả stock hiện tại bằng 0; Cart sẽ cảnh báo thiếu stock.
- Không thay đổi stock khi đổi status.

### 19.7. POST /admin/products/bulk-delete

**Request JSON:** `{ "productIds": ["uuid-1", "uuid-2"] }`.
Backend xử lý từng Product, không xóa Product đã có OrderItem hoặc có InventoryAdjustment thuộc bất kỳ Variant nào. Với Product đủ điều kiện, Backend xóa CartItem tham chiếu các Variant của Product trong cùng transaction trước khi xóa Product để đáp ứng FK RESTRICT; Guest Cart localStorage không bị Backend can thiệp, các dòng Variant không còn tồn tại sẽ bị bỏ qua ở lần sync tiếp theo. Kết quả partial success gồm danh sách deleted và failed với productId, errorCode, message. Một yêu cầu hàng loạt tạo một AuditLog tổng hợp số thành công/thất bại và các đối tượng thất bại. Xác nhận trước khi xóa do Frontend thực hiện.

### 19.8. Product copy/import/export

- POST `/admin/products/:productId/copy`: tạo một bản sao Product với ProductCode mới, copy metadata/images, variants stock 0, status INACTIVE. Ảnh được tạo bản ghi mới và embedding được lên lịch lại.
- POST `/admin/products/bulk-copy`: body productIds; xử lý từng Product, partial success; một AuditLog tổng hợp.
- POST `/admin/products/import`: multipart file .xlsx/.json/.xml; validate từng dòng, chỉ lưu dòng hợp lệ; ProductCode do Backend sinh, stock mặc định 0; trả summary và lỗi theo dòng. Không tạo ImportHistory entity.
- GET `/admin/products/export`: export theo filter hiện tại và format được hỗ trợ; dữ liệu export không bao gồm embedding/vector.
- Cấu hình cột và phím tắt là Frontend-only, không tạo API.

### 19.9. Inventory list và adjustment history

GET `/admin/inventory` hỗ trợ phân trang và lọc theo keyword, Product, size, trạng thái Product/Variant, low-stock/out-of-stock. Trả từng Variant cùng Product name/code, size, stockQuantity, status và global lowStockThreshold; bao gồm cả Variant INACTIVE. Bộ lọc low-stock của danh sách kho chỉ lấy stockQuantity > 0 và < 5 (1–4); out-of-stock chỉ lấy stockQuantity = 0. lowStockThreshold toàn cục vẫn được trả về để hiển thị cấu hình/cảnh báo ở các khu vực khác.

GET `/admin/inventory/adjustments` hỗ trợ lọc theo Product/Variant, sourceType, khoảng thời gian và phân trang. Field lịch sử phải khớp Data Model: `id, variantId, quantityBefore, quantityAfter, sourceType, adminId, orderId, createdAt`; có thể join Product/Variant để hiển thị productCode, productName, size nhưng không được xem đó là snapshot lưu trong InventoryAdjustment. Không tự tạo reason/notes; endpoint GET không ghi AuditLog.



## 20. Chi tiết hợp đồng API – Admin Order, Customer, Dashboard và Settings

### 20.1. GET /admin/orders và GET /admin/orders/:orderId

- Danh sách hỗ trợ page/limit, keyword theo OrderCode/thông tin Customer cần thiết, status, paymentStatus, khoảng ngày tạo và sort; mặc định mới nhất trước.
- Response list chỉ chứa thông tin tổng quan: id, orderCode, customer snapshot/định danh hiển thị, status, paymentStatus, totalAmount, createdAt.
- Detail trả Order snapshot, OrderItems snapshot, địa chỉ nhận hàng snapshot, Coupon snapshot, payment info, StatusHistory và DeliveryFailure.
- Không lấy dữ liệu hiện tại của Product để ghi đè snapshot Order; không lộ dữ liệu xác thực Customer.

### 20.2. POST /admin/orders/:orderId/confirm

Không yêu cầu body. Chỉ cho phép PENDING_CONFIRMATION. Chuyển CONFIRMED, ghi OrderStatusHistory, AuditLog và Customer Notification trong luồng nghiệp vụ nhất quán. Nếu đã quá 24 giờ, Admin vẫn có thể xác nhận vì hệ thống chỉ cảnh báo quá hạn, không tự động khóa thao tác.

**Response 200 – data:** Order sau chuyển trạng thái.

### 20.3. POST /admin/orders/:orderId/reject

**Request JSON:** `{ "reason": "Lý do từ chối" }`; reason bắt buộc.
Chỉ cho phép PENDING_CONFIRMATION. Trong transaction: chuyển REJECTED, ghi history, hoàn stock và InventoryAdjustment, hoàn Coupon.usedCount nếu Order đã sử dụng Coupon. Thao tác không được thực hiện lặp. Ghi AuditLog và Customer Notification sau sự kiện nghiệp vụ thành công.

### 20.4. POST /admin/orders/:orderId/ship

Không yêu cầu carrier/tracking API. Chỉ cho phép CONFIRMED; chuyển SHIPPING, ghi history/AuditLog/Customer Notification. Giao hàng do shop tự giao hoặc đặt đơn vị giao ngoài hệ thống; MVP không tích hợp API hãng vận chuyển.

### 20.4a. POST /admin/orders/:orderId/deliver

Không yêu cầu body. Chỉ cho phép Order đang SHIPPING. Backend khóa/kiểm tra trạng thái hiện tại và trong cùng transaction:
- Chuyển Order sang DELIVERED.
- Tạo OrderStatusHistory.
- Cập nhật DAILY_PRODUCT_SALES theo từng OrderItem và DAILY_REVENUE theo ngày giao; không cộng lại nếu request được retry hoặc trạng thái đã DELIVERED.
- Bảo đảm cập nhật thống kê và chuyển trạng thái nguyên tử.

Sau transaction thành công, tạo AuditLog và đúng một Customer Notification về giao hàng thành công. COD paymentStatus vẫn giữ UNPAID cho đến khi Admin gọi confirm-payment.

**Response 200 – data:** Order sau chuyển trạng thái, gồm status=DELIVERED và paymentStatus hiện tại.

**Lỗi chính:** 401/403; 404 Order không tồn tại; 409 trạng thái không phải SHIPPING hoặc đã được xử lý bởi request đồng thời.

### 20.5. POST /admin/orders/:orderId/delivery-failures

**Request JSON:** `{ "reason": "Không liên hệ được người nhận" }`; reason bắt buộc.
Chỉ ghi khi Order SHIPPING; lưu Admin và thời điểm. Backend khóa/kiểm soát đồng thời để không vượt 3 lần thất bại. Không tự động hủy Order ở lần thứ ba; Admin có thể quyết định hủy.

### 20.6. POST /admin/orders/:orderId/cancel

**Request JSON:** `{ "reason": "Đã giao thất bại đủ 3 lần" }`; reason bắt buộc.
Chỉ cho phép Order SHIPPING có đúng 3 lần giao thất bại và chưa bị hủy. Trong transaction: chuyển CANCELLED, ghi history, hoàn stock/InventoryAdjustment và Coupon.usedCount đúng một lần. Ghi AuditLog và Customer Notification.

### 20.7. POST /admin/orders/:orderId/confirm-payment

Không nhận amount từ Client. Chỉ cho phép Order DELIVERED và paymentStatus UNPAID. Trong transaction tạo CODPayment với amount = Order.totalAmount, confirmedByAdminId từ Session, paidAt do Backend ghi nhận và chuyển paymentStatus PAID. Không cho xác nhận lần hai hoặc chuyển ngược UNPAID.

### 20.8. Customer Management

**GET /admin/customers**
- Query: page, limit, keyword (fullName/email/phone), status, sort.
- Chỉ trả Customer role; không trả passwordHash/session hoặc dữ liệu nhạy cảm.

**GET /admin/customers/:customerId**
- Trả thông tin hồ sơ cần cho Admin quản lý, trạng thái tài khoản, createdAt và số liệu tổng quan phù hợp.
- Không cho sửa hồ sơ hoặc reset password qua API Admin.

**GET /admin/customers/:customerId/orders**
- Phân trang lịch sử Order của Customer, mới nhất trước; detail Order giữ nguyên snapshot.
- Không được truy cập Customer khác bằng cách thay ID nếu không có quyền Admin.

**PATCH /admin/customers/:customerId/status**
- Request khóa: `{ "status": "LOCKED", "reason": "..." }`; reason bắt buộc.
- Request mở khóa: `{ "status": "ACTIVE", "reason": "..." }`; reason optional.
- Khóa/mở khóa thành công cập nhật status và thu hồi toàn bộ Session Customer trong transaction; sau commit ghi AuditLog và đúng một Customer Account Notification. AuditLog/Notification được retry và không rollback nghiệp vụ đã commit. Admin nhận Toast/Success Message, không tạo Admin Notification.
- Nếu status không đổi, trả thành công nhưng không tạo AuditLog/Notification trùng.

### 20.9. GET /admin/dashboard

Không nhận accountId; Admin lấy từ Session. Response tổng hợp:
- KPI doanh thu và số Order theo phạm vi thời gian.
- Doanh thu theo ngày/tháng từ BusinessStatistic; DAILY_REVENUE chỉ ghi nhận Order DELIVERED.
- DAILY_ORDER_COUNT theo ngày tạo Order.
- Top Products chỉ tính Order DELIVERED, theo DAILY_PRODUCT_SALES.
- Số Order theo trạng thái.
- Danh sách Variant tồn kho thấp/hết hàng từ stock hiện tại và SystemConfiguration.low_stock_threshold.
Frontend không tự cộng 30 ngày để tạo số liệu chính thức; Backend trả các series/aggregate cần hiển thị.

### 20.10. GET/PATCH /admin/settings

**GET response:** `{ shippingFee, lowStockThreshold }`.

**PATCH request JSON**
```json
{
  "shippingFee": 30000,
  "lowStockThreshold": 5
}
```
Cho phép gửi một hoặc cả hai field. Giá trị là số nguyên không âm. Backend cập nhật SystemConfiguration theo configKey, lưu Admin cập nhật và updatedAt. shippingFee mới chỉ áp dụng Order tạo sau thời điểm cập nhật; Order hiện có giữ snapshot. lowStockThreshold mới áp dụng phân loại/cảnh báo tồn kho từ thời điểm cập nhật; không sửa stock hoặc lịch sử cũ. Nếu giá trị không đổi, không tạo AuditLog trùng.

**PUT /admin/settings/announcement:** body `{ enabled, text }`, cần CSRF. `text` tối đa 120 ký tự, bắt buộc có chữ khi `enabled=true`. Lưu ở SystemConfiguration.store_announcement và ghi AuditLog khi có thay đổi. Khi tắt, chữ được giữ lại nhưng API công khai không trả ra.



## 21. Chi tiết hợp đồng API – Notification và AuditLog

### 21.1. GET /admin/notifications và GET /customers/me/notifications

Query:
- `page`, `limit` (mặc định 10), `type`, `isRead`.
- Admin hỗ trợ 6 nhóm Order, Inventory, AI, System, Security, Backup và trạng thái ALL/UNREAD/READ.
- Customer chỉ có nhóm Order/Account.
- Sắp xếp createdAt giảm dần; nếu trùng thời điểm dùng ID/thứ tự tạo làm tiêu chí phụ ổn định.
- List không đánh dấu đã đọc. Backend trả unreadCount thực tế; UI chỉ hiển thị tối đa 99+.

**Response 200 – data**
```json
{
  "items": [
    {
      "id": "uuid",
      "type": "ORDER",
      "title": "Có đơn hàng mới",
      "content": "Đơn hàng vừa được tạo.",
      "isRead": false,
      "createdAt": "2026-12-14T08:35:00.000Z",
      "relatedEntityType": "ORDER",
      "relatedEntityId": "order-uuid"
    }
  ],
  "unreadCount": 1,
  "pagination": {
    "page": 1,
    "limit": 10,
    "totalItems": 1,
    "totalPages": 1
  }
}
```
Dữ liệu minh họa; nội dung Notification do Backend tạo và không chứa secret/credential.

### 21.2. GET detail và PATCH read

- GET `/admin/notifications/:notificationId` hoặc `/customers/me/notifications/:notificationId`: xác minh đúng recipient theo Session. Nếu unread, đánh dấu read và set readAt trong thao tác đọc chi tiết; nếu đã read, không thay đổi.
- PATCH `/:notificationId/read`: đánh dấu một Notification read; idempotent.
- PATCH `/read-all`: đánh dấu tất cả Notification chưa đọc thuộc recipient hiện tại; không tác động recipient khác.
- Chỉ cập nhật giao diện/badge sau khi Backend xác nhận thành công.

**Response:** detail trả notification đầy đủ; các thao tác mark read trả số lượng cập nhật hoặc trạng thái đã đọc.

### 21.3. DELETE một và POST bulk-delete

- DELETE một Notification chỉ xóa bản ghi thuộc recipient hiện tại.
- POST bulk-delete body: `{ "notificationIds": ["uuid-1", "uuid-2"] }`.
- Nếu lựa chọn có ít nhất một Notification unread, Frontend phải yêu cầu xác nhận trước khi gửi request; Backend vẫn kiểm tra ownership và existence.
- Bulk delete hỗ trợ partial success; response phân tách deletedIds và failures [{ id, code, message }]. Không giả định tất cả đã xóa nếu có lỗi.
- Không có mark unread. Xóa Notification không xóa AuditLog hoặc Technical Log.
- Các thao tác đọc/list/filter/pagination/mark read/delete Notification không tạo AuditLog.

### 21.4. Notification event và chống trùng

- Admin Notification có sáu nhóm Order/Inventory/AI/System/Security/Backup; Customer Notification có Order/Account.
- Mỗi sự kiện nghiệp vụ thành công chỉ tạo tối đa một Notification cho recipient/event; dùng eventKey hoặc Event ID chống trùng.
- Lỗi Notification không rollback nghiệp vụ; retry Notification không chạy lại nghiệp vụ và không tạo trùng.
- Lock/unlock Customer tạo đúng một Customer Account Notification cho mỗi lần đổi trạng thái thành công; Admin chỉ nhận Toast, không tạo Admin Notification.
- Admin Notification giữ content snapshot và tồn tại khi entity liên quan bị xóa; điều hướng chỉ thực hiện nếu entity còn tồn tại và Admin còn quyền.
- Customer Notification bị xóa khi Customer bị xóa; giữ khi Customer chỉ bị LOCKED.

### 21.5. GET /admin/audit-logs

Query hỗ trợ page, limit (10 hoặc 15), action, result, entityType, keyword, from/to. Keyword tìm tên/mã Product theo partial match, không phân biệt hoa/thường/dấu; trim khoảng trắng đầu/cuối. Sort createdAt DESC, AuditLog ID DESC khi trùng thời điểm.

**Response item** dùng đúng Data Model: `id, actorAccountId, actorNameSnapshot, action, entityType, entityId, entityLabelSnapshot, result, oldData, newData, metadata, reason, createdAt`. Không tự thêm adminId, description hoặc ipAddress.

### 21.6. GET /admin/audit-logs/:auditLogId

Trả một bản ghi đầy đủ theo snapshot đã lưu. AuditLog bất biến; không có API PATCH/DELETE. Không ghi AuditLog cho hành động đọc AuditLog.

### 21.7. GET /admin/audit-logs/export

- Query filter giống GET list; export toàn bộ phạm vi filter, không chỉ trang hiện tại.
- Backend cố định tập dữ liệu tại thời điểm nhận yêu cầu, đọc theo batch và stream file .xlsx trực tiếp cho trình duyệt.
- Không lưu file tạm trên server, không tạo URL công khai. Chống request export trùng từ cùng Session Admin.
- Tên file: `admin-audit-log_YYYYMMDD_HHmmss.xlsx` theo UTC+7; cột gồm STT, Admin thực hiện, Hành động, Đối tượng liên quan, Thời điểm, Kết quả, Nguyên nhân thất bại.
- Escape nội dung có nguy cơ Formula Injection trong file, không thay đổi dữ liệu Database.
- Chỉ xác định thành công khi file tạo xong và gửi hết qua kết nối mà không phát hiện lỗi; không khẳng định người dùng đã lưu/mở file.
- Endpoint export hỗ trợ `format=xlsx|json|xml` (mặc định xlsx); JSON là mảng record, XML là `<auditLogs>` gồm các `<auditLog>`, dữ liệu object được serialize JSON trong node tương ứng. Tất cả định dạng stream trực tiếp theo snapshot filter.
- Sau khi export kết thúc, ghi AuditLog cho chính thao tác export, gồm kết quả, số lượng record và lý do thất bại nếu có. Record này không xuất hiện trong file vừa tạo.
- AuditLog write retry tối đa 3 lần rồi ghi Technical Log; không rollback export/nghiệp vụ đã thành công, không tự chạy export lại chỉ vì lỗi ghi log.



## 22. Chi tiết hợp đồng API – Catalog Admin và AI Visual Search

### 22.1. Category

- GET `/admin/categories`: query page/limit/keyword/status/sortBy/sortOrder; limit mặc định 10, tối đa 100; sortBy là name/createdAt/updatedAt (mặc định name), sortOrder asc/desc (mặc định asc); trả id, name, description, status, createdAt, updatedAt.
- POST `/admin/categories`: body `{ name, description? }`; name bắt buộc; Backend tự sinh `normalizedName` theo Data Model, không nhận trường này từ Client; status mặc định ACTIVE.
- GET `/admin/categories/:categoryId`: trả chi tiết Category và thông tin số Product liên quan nếu cần cho giao diện.
- PATCH `/admin/categories/:categoryId`: chỉ sửa name/description; không sửa id/status/timestamps.
- PATCH `/admin/categories/:categoryId/status`: body `{ status: "ACTIVE" | "INACTIVE" }`.
- `normalizedName` phải UNIQUE trong bảng Category, không phân biệt chữ hoa/thường, dấu tiếng Việt hoặc khoảng trắng thừa; vi phạm UNIQUE trả HTTP 409 với code `CATEGORY_NAME_CONFLICT`, không trả lỗi Database thô.
- Không hard-delete Category đang được Product tham chiếu. Category INACTIVE không dùng để tạo/chuyển Product mới; Product hiện tại vẫn giữ liên kết.

### 22.2. Team

- GET `/admin/teams`: query page/limit/keyword/status/sortBy/sortOrder; limit mặc định 10, tối đa 100; sortBy là name/createdAt/updatedAt (mặc định name), sortOrder asc/desc (mặc định asc); trả id, name, description, status, timestamps.
- POST `/admin/teams`: JSON body `{ name, description? }`; name bắt buộc; Backend tự sinh `normalizedName` theo Data Model, không nhận trường này từ Client; status mặc định ACTIVE.
- GET `/admin/teams/:teamId`: chi tiết Team và số Product liên quan nếu cần.
- PATCH `/admin/teams/:teamId`: chỉ cập nhật name/description; không có upload hoặc lưu logo trong MVP.
- PATCH `/admin/teams/:teamId/status`: body `{ status: "ACTIVE" | "INACTIVE" }`.
- `normalizedName` phải UNIQUE trong bảng Team, không phân biệt chữ hoa/thường, dấu tiếng Việt hoặc khoảng trắng thừa; vi phạm UNIQUE trả HTTP 409 với code `TEAM_NAME_CONFLICT`, không trả lỗi Database thô.
- Không hard-delete Team đang được Product tham chiếu.

### 22.3. Season

- GET `/admin/seasons`: query page/limit/keyword/status/sortBy/sortOrder; limit mặc định 10, tối đa 100; sortBy là name/createdAt/updatedAt (mặc định name), sortOrder asc/desc (mặc định asc); trả id, name, description, startYear, endYear, status, timestamps.
- POST `/admin/seasons`: body `{ name, description?, startYear, endYear }`; cả hai trường năm bắt buộc và phải là số nguyên; `startYear` phải nhỏ hơn hoặc bằng `endYear`; status mặc định ACTIVE.
- GET `/admin/seasons/:seasonId`: chi tiết Season và số Product liên quan nếu cần.
- PATCH `/admin/seasons/:seasonId`: cập nhật các field được gửi; giá trị năm được gửi phải là số nguyên. Backend merge với giá trị hiện tại và kiểm tra cả hai năm tồn tại cùng điều kiện `startYear <= endYear` trước khi lưu; vi phạm trả HTTP 422 với code `VALIDATION_ERROR` và field `endYear`.
- PATCH `/admin/seasons/:seasonId/status`: body `{ status: "ACTIVE" | "INACTIVE" }`.
- Không hard-delete Season đang được Product tham chiếu. Season INACTIVE không dùng cho Product mới/chuyển đổi; Product hiện tại vẫn giữ liên kết.

### 22.4. POST /ai/visual-search

**Request:** multipart/form-data field `image`; chỉ JPG/JPEG/PNG, tối đa 10 MB. Không nhận image URL từ Client để Backend tải tùy ý.

**Actor:** Guest hoặc Customer. IP limiter 5 request/phút áp dụng cho mọi caller. Optional Session authentication nạp account nếu có; Customer đã đăng nhập chịu thêm account limiter độc lập 5 request/phút, trong khi Guest không cần đăng nhập. Tối đa 2 tác vụ đồng thời; timeout 30 giây.

**Luồng xử lý:** Frontend gửi ảnh đến Node Backend; Node xác thực loại/kích thước, gọi Python FastAPI tạo CLIP query embedding cho cả ảnh và phần giữa ảnh, lấy điểm cao hơn; mỗi Product trả kèm các trường công khai như danh sách Product (gồm `primaryImage`); Node Backend truy vấn pgvector. Python không kết nối PostgreSQL. Chỉ Product ACTIVE được trả về; tối đa 3 kết quả sau khi kết hợp CLIP similarity và độ tương đồng màu HSV; kết quả cách quá xa điểm tổng hợp tốt nhất bị loại. Ngưỡng cấu hình vẫn được áp dụng cho CLIP candidate retrieval.

**Response 200 – data**
```json
{
  "items": [
    {
      "productId": "uuid",
      "productCode": "string",
      "name": "string",
      "price": 450000,
      "primaryImageUrl": "https://example.invalid/image.jpg",
      "availableSizes": ["M", "L"]
    }
  ]
}
```
Không trả similarity/score/vector. Nếu không có kết quả phù hợp, trả items rỗng.

**Lỗi chính:** 400 file thiếu/sai định dạng; 413 file quá 10 MB; 429 rate limit/concurrency limit; 503 AI Service không sẵn sàng/timeout. Không partial result, keyword fallback hoặc automatic retry. Không lưu ảnh truy vấn hoặc lịch sử tìm kiếm. Lỗi tạo embedding ảnh Product được xử lý theo FR-AI-25 đến FR-AI-36 và gửi Admin Notification khi thất bại.



## 23. Chi tiết hợp đồng API – Customer Profile, Address, Coupon và Customer Order

### 23.1. GET/PATCH /customers/me

**GET response 200 – data**
```json
{
  "profile": {
    "id": "account-uuid",
    "fullName": "Nguyen Van A",
    "email": "customer@example.com",
    "phone": "0912345678"
  }
}
```
Customer được xác định từ Session; không nhận customerId. Email không thể thay đổi.

**PATCH request JSON**
```json
{
  "fullName": "Nguyen Van B",
  "phone": null
}
```
- Chỉ cập nhật fullName và phone; chỉ field được gửi mới được cập nhật.
- phone optional; null hoặc chuỗi rỗng dùng để xóa phone; nếu có giá trị phải khớp `^0[0-9]{9}$`.
- Không xác minh OTP/sự tồn tại của số điện thoại.
- Không tạo AuditLog cho thao tác Customer tự cập nhật hồ sơ.

**Response 200:** profile sau cập nhật. Lỗi 401 Session không hợp lệ; 422 fullName/phone không hợp lệ.

### 23.2. DELETE /customers/me

**Request JSON**
```json
{
  "currentPassword": "example123"
}
```
- Backend xác minh mật khẩu hiện tại và kiểm tra lại Account ACTIVE.
- Từ chối nếu Customer có Order PENDING_CONFIRMATION, CONFIRMED hoặc SHIPPING.
- Transaction xóa Account Customer và dữ liệu phụ thuộc gồm Address, Cart/CartItem, CartSyncRequest, Order/OrderItem, OrderStatusHistory, DeliveryFailure, CODPayment và Customer Notification theo quan hệ đã chốt.
- Giữ InventoryAdjustment (Order FK có thể SET NULL), Admin Notification, AuditLog và BusinessStatistic tổng hợp.
- Chỉ sau transaction thành công mới thu hồi Session. Không tạo Customer Notification hoặc AuditLog cho thao tác tự xóa.

**Response:** 204 No Content. Lỗi 401 mật khẩu sai/Session không hợp lệ; 403 tài khoản không ACTIVE; 409 còn Order chưa hoàn tất.

### 23.3. Address CRUD

**GET /customers/me/addresses:** trả danh sách Address thuộc Customer hiện tại, sắp xếp default trước rồi createdAt tăng dần.

**POST /customers/me/addresses – Request**
```json
{
  "recipientName": "Nguyen Van A",
  "recipientPhone": "0912345678",
  "province": "Ha Noi",
  "ward": "Phuong X",
  "detailAddress": "So nha, ten duong",
  "isDefault": true
}
```
- recipientName, recipientPhone, province, ward, detailAddress bắt buộc; recipientPhone khớp `^0[0-9]{9}$`.
- Tối đa 5 Address/Customer. Address đầu tiên tự động là default. Nếu chọn Address mới làm default, transaction bỏ default của Address cũ.
- Không có trường district.

**PATCH /customers/me/addresses/:addressId:** nhận các field được gửi trong Address; kiểm tra ownership. Nếu isDefault=true, chuyển default trong cùng transaction. Không cho xóa/chỉnh Address thuộc Customer khác.

**DELETE /customers/me/addresses/:addressId:** từ chối nếu Address đang được Order chưa kết thúc tham chiếu. Nếu xóa Address mặc định và còn Address khác, chọn Address có createdAt sớm nhất làm default. Xóa Address không làm thay đổi snapshot địa chỉ của Order đã tạo.

**Response:** POST trả 201 + Address; GET/PATCH trả 200; DELETE trả 204. Lỗi chính: 401, 404, 409 ADDRESS_LIMIT_REACHED/ADDRESS_IN_USE, 422 dữ liệu hoặc số điện thoại không hợp lệ.

### 23.4. POST /coupons/validate

**Request JSON:** `{ "code": "NNKB10" }`.

Backend chuẩn hóa code, lấy Customer và Cart từ Session/Database, tính subtotal từ giá hiện tại và quantity trong Cart; không nhận customerId/subtotal từ Client. Kiểm tra Coupon ACTIVE, thời gian hiệu lực, minOrderAmount, usageLimit/usedCount. Không reserve Coupon và không tăng usedCount.

**Response 200 – data**
```json
{
  "coupon": {
    "id": "coupon-uuid",
    "code": "NNKB10",
    "discountType": "PERCENTAGE",
    "discountValue": 10,
    "discountAmount": 90000,
    "minOrderAmount": 300000,
    "maxDiscountAmount": 150000,
    "endAt": "2026-12-31T16:59:59.000Z"
  },
  "subtotal": 900000
}
```
discountAmount do Backend tính; không giảm shippingFee. Lỗi 404 COUPON_NOT_FOUND; 409 COUPON_INACTIVE/COUPON_NOT_STARTED/COUPON_EXPIRED/COUPON_EXHAUSTED; 422 MIN_ORDER_AMOUNT_NOT_MET hoặc Cart không hợp lệ. Checkout luôn validate lại.

### 23.5. GET /coupons

Public Guest/Customer; chỉ trả Coupon ACTIVE, đã đến startAt, chưa hết endAt và chưa hết usageLimit. Phân trang mặc định page=1, limit=10; sắp xếp endAt ASC. Response chỉ chứa thông tin cần công khai: id, code, description, discountType, discountValue, minOrderAmount, maxDiscountAmount, startAt, endAt; không trả usedCount nội bộ hoặc dữ liệu quản trị.

### 23.6. Admin Coupon CRUD

- **GET /admin/coupons:** page/limit, keyword theo code, status, discountType, sort; trả thêm usedCount/usageLimit để Admin quản lý.
- **POST /admin/coupons:** body gồm code, description?, discountType (PERCENTAGE/FIXED_AMOUNT), discountValue, minOrderAmount, maxDiscountAmount?, startAt, endAt, usageLimit?. Backend chuẩn hóa code, tạo status ACTIVE và usedCount=0.
- **GET /admin/coupons/:couponId:** trả toàn bộ field Coupon theo Data Model.
- **PATCH /admin/coupons/:couponId:** chỉ cập nhật description, discountType, discountValue, minOrderAmount, maxDiscountAmount, startAt, endAt, usageLimit. Không đổi code/status/usedCount tại endpoint này. Validate dữ liệu sau khi merge với giá trị cũ; usageLimit không được thấp hơn usedCount hiện tại.
- **PATCH /admin/coupons/:couponId/status:** body `{ "status": "ACTIVE" | "INACTIVE" }`. Khi kích hoạt lại, từ chối nếu Coupon hết hạn, đã hết lượt hoặc có giới hạn/ngày hiệu lực không hợp lệ. startAt trong tương lai vẫn có thể ACTIVE; public listing chỉ xuất hiện khi đã tới thời gian hiệu lực.
- Không có CouponUsage và không giới hạn số lần dùng theo Customer.

**Response:** POST 201; GET/PATCH 200. Lỗi 409 code trùng hoặc giới hạn usage thấp hơn usedCount; 422 discount/date/amount không hợp lệ.

### 23.7. Customer Order read/cancel

- **GET /orders:** chỉ Order thuộc Customer trong Session; page mặc định 1, limit 10; createdAt DESC. Có thể lọc status và paymentStatus. Không cho Client truyền customerId.
- **GET /orders/:orderId:** xác minh ownership; trả Order snapshot, OrderItem snapshot, địa chỉ snapshot, Coupon snapshot, paymentStatus, CODPayment nếu đã xác nhận, DeliveryFailure (reason/attemptedAt) và canCancel. Không lấy giá/tên hiện tại của Product để ghi đè snapshot.
- **GET /orders/:orderId/status-history:** xác minh ownership; trả lịch sử tăng dần theo createdAt, gồm oldStatus, newStatus, changedBy (SYSTEM/ADMIN/CUSTOMER), reason nếu có và createdAt; không trả changedByAccountId.
- **POST /orders/:orderId/cancel:** body `{ "reason": "..." }`; reason bắt buộc. Chỉ Order PENDING_CONFIRMATION thuộc Customer hiện tại. Trong một transaction chuyển CANCELLED, tạo history, hoàn stock/InventoryAdjustment và Coupon.usedCount đúng một lần. Sau thành công tạo AuditLog và Customer Notification. Request lặp không được hoàn kho/Coupon hoặc tạo event lần hai.
- COD là phương thức duy nhất của MVP; Order tạo mới luôn paymentMethod=COD, paymentStatus=UNPAID. UC-C07 chỉ hiển thị thông tin COD, không cần API chọn phương thức thanh toán riêng.



## 24. Quyết định kỹ thuật nền tảng và hợp đồng nội bộ

### 24.1. Session, lưu trữ Session và CSRF

- Dùng express-session kết hợp PostgreSQL session store (ví dụ connect-pg-simple); không dùng MemoryStore trong môi trường chạy thực tế và chưa bổ sung Redis cho MVP.
- Session store là bảng kỹ thuật phục vụ xác thực, không phải Entity nghiệp vụ và không bổ sung vào ERD Logic.
- Session chỉ lưu định danh Account cần thiết (accountId); Backend phải đọc trạng thái và role hiện hành từ Database khi xác thực request nhạy cảm, không tin role do Client gửi.
- Sau đăng nhập/đăng ký thành công, Backend gọi session.regenerate() trước khi lưu Session mới để hạn chế Session Fixation.
- Khi khóa Customer hoặc đổi mật khẩu, Backend thu hồi các Session khác/các Session của tài khoản theo quy tắc Auth đã chốt. Khi Admin đăng nhập, Backend tuần tự hóa thao tác đăng nhập Admin, thu hồi Session Admin cũ rồi mới tạo Session mới; bảo đảm chỉ một Session Admin hoạt động.
- Cookie Session dùng HttpOnly, SameSite=Lax, Secure=true khi chạy HTTPS; môi trường localhost HTTP được cấu hình Secure=false. Cookie có Path phù hợp và không đặt Domain rộng hơn mức cần thiết.
- API thay đổi dữ liệu phải có CSRF protection. Backend cung cấp GET /api/v1/auth/csrf để cấp synchronizer token gắn với Session; Frontend gửi token qua header X-CSRF-Token cho request thay đổi trạng thái. Backend đồng thời kiểm tra Origin/Referer theo allowlist và cấu hình CORS chỉ cho phép origin Frontend đã khai báo, bật credentials khi cần.
- CSRF token không phải Session ID; không ghi token hoặc cookie vào log. Các request đọc dữ liệu không làm thay đổi trạng thái không cần CSRF token.

### 24.2. Lưu trữ file và quy trình upload

- MVP lưu file trên ổ đĩa persistent của Backend; thư mục upload phải tồn tại qua restart/deploy và không nằm trong thư mục tạm hoặc Git repository. Database chỉ lưu storage key/đường dẫn tương đối, không lưu đường dẫn tuyệt đối của máy chủ.
- Ảnh sản phẩm, logo đội bóng và file import được lưu với tên do Backend sinh ngẫu nhiên; không dùng tên file Client làm tên vật lý.
- Backend kiểm tra phần mở rộng, MIME type, chữ ký file (magic bytes), dung lượng và khả năng giải mã ảnh. Không tin riêng Content-Type do Client gửi. Ảnh chỉ nhận JPG/JPEG/PNG, tối đa 10 MB.
- File được nhận vào vùng staging; chỉ chuyển sang vùng chính thức sau khi kiểm tra hợp lệ. Nếu thao tác nghiệp vụ thất bại, Backend dọn file staging và file mồ côi theo cơ chế cleanup.
- Với ảnh mới, lưu ảnh hợp lệ và trạng thái PENDING trước khi xử lý embedding bất đồng bộ; ảnh chưa SUCCESS không được dùng trong tìm kiếm vector.
- Với thay ảnh hiện hành, lưu file ứng viên riêng và giữ file ảnh cũ/embedding cũ hoạt động. Chỉ sau khi embedding mới SUCCESS và Database hoán đổi thành công mới xóa file cũ. Nếu FAILED hoặc thao tác bị hủy, xóa file ứng viên và giữ nguyên ảnh cũ.
- Xóa ProductImage phải vô hiệu hóa tác vụ đang chạy; file vật lý hiện hành và file ứng viên được dọn sau khi Database xác nhận xóa thành công.
- File export được stream trực tiếp theo quy tắc AuditLog; không lưu file export tạm hoặc tạo URL công khai. File import được xử lý từ vùng staging và dọn sau khi hoàn tất.
- Nếu chuyển sang object storage ở giai đoạn mở rộng, chỉ thay lớp lưu file; không thay đổi API nghiệp vụ hoặc quyền sở hữu dữ liệu.

### 24.3. Sinh ProductCode và OrderCode

- ProductCode dùng PostgreSQL Sequence riêng, định dạng SP- + số thứ tự có padding 6 chữ số, ví dụ SP-000001.
- OrderCode dùng PostgreSQL Sequence riêng, định dạng DH- + số thứ tự có padding 6 chữ số, ví dụ DH-000001.
- Sequence được Database cấp phát an toàn khi nhiều request đồng thời; UNIQUE constraint trên Product.productCode và Order.orderCode vẫn là lớp bảo vệ cuối.
- Không dùng MAX(id) + 1, đếm số bản ghi hoặc tạo mã ở Frontend. Mã đã cấp không tái sử dụng.
- Sequence có thể có khoảng trống khi transaction thất bại/rollback; mã không yêu cầu liên tục tuyệt đối. Không thêm bảng Counter nghiệp vụ.

### 24.4. Hợp đồng nội bộ Node.js – FastAPI

- AI Service chỉ nhận request từ Node Backend qua mạng nội bộ; không công khai endpoint nội bộ cho Frontend.
- Backend xác thực service-to-service bằng shared secret trong header X-Internal-Service-Key; secret lấy từ biến môi trường, không hard-code, không ghi log. AI Service chỉ chấp nhận request có secret hợp lệ.
- Endpoint nội bộ đề xuất: POST /internal/v1/embeddings/image, multipart/form-data field image; không nhận URL tùy ý để tự tải ảnh.
- Response thành công gồm embedding (mảng số thực), modelName và dimensions. Node kiểm tra đúng 512 chiều, tất cả phần tử hữu hạn và modelName đúng cấu hình trước khi lưu; vector không được trả về Frontend.
- Mô hình cố định cho MVP: OpenAI CLIP pretrained ViT-B/32, embedding ảnh 512 chiều. Không fine-tune hoặc huấn luyện lại model trong MVP. Cùng một model/version phải được dùng nhất quán cho ảnh sản phẩm và ảnh truy vấn.
- Node áp dụng timeout phù hợp với giới hạn nghiệp vụ 30 giây của AI Visual Search; timeout/lỗi AI trả lỗi kiểm soát được, không lộ stack trace. Tác vụ embedding sản phẩm được ghi trạng thái/history theo quy tắc đã chốt; không tự retry. Retry chỉ do Admin gọi API retry.
- FastAPI không truy cập PostgreSQL, không lưu ảnh truy vấn/lịch sử tìm kiếm và không tự quyết định Product nào được hiển thị. Backend chịu trách nhiệm lọc Product ACTIVE và truy vấn pgvector.
- Không bổ sung Message Broker/Circuit Breaker độc lập cho MVP; giới hạn concurrency và timeout tại Backend, giải phóng tài nguyên khi request bị hủy/hết hạn.

### 24.5. PostgreSQL, pgvector và Prisma

- Prisma là ORM chính cho CRUD và transaction nghiệp vụ thông thường. Các cấu trúc PostgreSQL không được Prisma biểu diễn đầy đủ được tạo bằng SQL migration nằm trong lịch sử Prisma Migrate.
- Bật extension vector bằng migration. Cột embedding dùng vector(512); HNSW index dùng cosine operator class vector_cosine_ops và chỉ lập index cho vector NOT NULL.
- Các CHECK constraint, partial unique index, composite foreign key, Sequence và HNSW index cần thiết được quản lý bằng SQL migration; không tạo trùng hoặc để migration sau xóa các cấu trúc SQL tùy chỉnh.
- Truy vấn pgvector có thể dùng Prisma raw query có tham số hóa; tuyệt đối không nối chuỗi dữ liệu Client trực tiếp vào SQL.
- Partial unique index bảo đảm tối đa một ProductImage chính/Product và tối đa một EmbeddingHistory PROCESSING/ProductImage. Quy tắc tối thiểu một ảnh/Variant và các giới hạn liên bảng được Backend bảo đảm bằng transaction/locking như Data Model.
- HNSW cosine index là phương án mặc định cho MVP; cần kiểm thử với dữ liệu thực tế trước khi điều chỉnh tham số index hoặc ngưỡng tìm kiếm.

### 24.6. Transaction và xử lý đồng thời

- Trừ kho khi tạo Order: cập nhật có điều kiện theo từng Variant (chỉ trừ khi stockQuantity hiện tại đủ) trong transaction; nếu bất kỳ Variant nào không đủ, rollback toàn bộ. Khi xử lý nhiều Variant, khóa/cập nhật theo thứ tự ID ổn định để giảm deadlock.
- Admin điều chỉnh tồn kho: đọc/cập nhật Variant và tạo InventoryAdjustment trong cùng transaction; dùng row lock hoặc conditional update để không ghi đè thay đổi đồng thời.
- Coupon: tăng usedCount bằng cập nhật có điều kiện (Coupon ACTIVE, còn hiệu lực và usedCount chưa đạt usageLimit) trong transaction tạo Order. Nếu không cập nhật được đúng một Coupon khi request yêu cầu Coupon, rollback Order. Hoàn lượt dùng chỉ khi chuyển trạng thái Order hợp lệ và chưa được hoàn trước đó.
- Idempotency: UNIQUE (customerId, idempotencyKey) là lớp bảo vệ ở Database; Backend so requestHash để phân biệt retry cùng payload và tái sử dụng key với payload khác. Request đồng thời cùng key chỉ một request tạo dữ liệu; request còn lại đọc kết quả đã commit hoặc trả lỗi xung đột có kiểm soát.
- DeliveryFailure: khóa Order trước khi đếm và thêm lần thất bại; chỉ thêm khi Order vẫn SHIPPING và tổng số lần hiện tại nhỏ hơn 3.
- DELIVERED và thống kê: chuyển trạng thái bằng cập nhật có điều kiện status=SHIPPING; ghi OrderStatusHistory và UPSERT BusinessStatistic theo UNIQUE key trong cùng transaction. Request lặp không cộng doanh thu/sản phẩm lần hai.
- Cancel/Reject: chuyển trạng thái có điều kiện từ trạng thái nguồn hợp lệ; chỉ request thắng cập nhật trạng thái mới được hoàn kho/Coupon và ghi lịch sử trong cùng transaction.
- Notification/AuditLog: tiếp tục tách khỏi transaction nghiệp vụ theo quy tắc đã chốt; lỗi ghi log/thông báo không rollback giao dịch đã thành công và phải được ghi Technical Log/retry theo FR/NFR.

Các quy tắc tại mục này là hướng triển khai kỹ thuật; không thay đổi trạng thái Order, chính sách tồn kho, Coupon, giới hạn giao thất bại hoặc quy tắc nghiệp vụ đã thống nhất.
