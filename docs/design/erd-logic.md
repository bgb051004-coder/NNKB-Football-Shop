# ERD Logic và quy tắc quan hệ – Step 2.3

> Trạng thái: Đã rà soát và thống nhất.  
> Số lượng thực thể: 24.  
> Tài liệu thuộc mức ERD Logic; kiểu dữ liệu vật lý PostgreSQL, index cụ thể và Prisma mapping được ghi nhận tại Phụ lục A của `docs/design/data-model.md` (Physical ERD, Step 2.4).

## 1. Nguyên tắc đọc

- `1 : 0..N`: một bản ghi phía cha có thể có 0 đến nhiều bản ghi phía con.
- `1 : 1`: mỗi phía có đúng một bản ghi tương ứng trong phạm vi quan hệ.
- FK nullable thể hiện liên kết tùy chọn.
- Quy tắc tối thiểu như Product phải có ảnh hoặc Order phải có OrderItem không được FK thông thường bảo đảm; Backend kiểm tra trong transaction.
- Mọi hành động có quyền phải được Backend kiểm tra vai trò, trạng thái tài khoản và quyền sở hữu; FK chỉ bảo đảm bản ghi tham chiếu tồn tại.

## 2. Danh sách quan hệ và cardinality

| STT | Quan hệ | Cardinality | FK / ghi chú |
|---:|---|---|---|
| 1 | Account – Address | Account 1 : 0..5 Address | Address.customerId NOT NULL |
| 2 | Account – Cart | Account 1 : 0..1 Cart | Cart.customerId UNIQUE, NOT NULL |
| 3 | Cart – CartItem | Cart 1 : 0..N CartItem | CartItem.cartId NOT NULL |
| 4 | ProductVariant – CartItem | Variant 1 : 0..N CartItem | CartItem.variantId NOT NULL |
| 5 | Category – Product | Category 1 : 0..N Product | Product.categoryId NOT NULL |
| 6 | Team – Product | Team 1 : 0..N Product | Product.teamId NOT NULL |
| 7 | Season – Product | Season 1 : 0..N Product | Product.seasonId nullable for legacy rows; required by API for new Products |
| 8 | Product – ProductVariant | Product 1 : 1..N Variant | ProductVariant.productId NOT NULL |
| 9 | Product – ProductImage | Product 1 : 1..N Image | ProductImage.productId NOT NULL |
| 10 | ProductVariant – InventoryAdjustment | Variant 1 : 0..N Adjustment | variantId NOT NULL |
| 11 | Account – InventoryAdjustment (Admin) | Account 1 : 0..N Adjustment | adminId NULL |
| 12 | Order – InventoryAdjustment | Order 1 : 0..N Adjustment | orderId NULL |
| 13 | Account – Order (Customer) | Account 1 : 0..N Order | Order.customerId NOT NULL |
| 14 | Address – Order | Address 1 : 0..N Order | Order.sourceAddressId NULL |
| 15 | Coupon – Order | Coupon 1 : 0..N Order | Order.couponId NULL |
| 16 | Order – OrderItem | Order 1 : 1..N OrderItem | OrderItem.orderId NOT NULL |
| 17 | Product – OrderItem | Product 1 : 0..N OrderItem | OrderItem.productId NOT NULL |
| 18 | ProductVariant – OrderItem | Variant 1 : 0..N OrderItem | OrderItem.variantId NOT NULL |
| 19 | Order – OrderStatusHistory | Order 1 : 1..N History | orderId NOT NULL |
| 20 | Account – OrderStatusHistory | Account 1 : 0..N History | changedByAccountId NULL |
| 21 | Order – DeliveryFailure | Order 1 : 0..3 DeliveryFailure | orderId NOT NULL |
| 22 | Account – DeliveryFailure (Admin) | Account 1 : 0..N DeliveryFailure | adminId NOT NULL |
| 23 | Order – CODPayment | Order 1 : 0..1 CODPayment | CODPayment.orderId UNIQUE, NOT NULL |
| 24 | Account – CODPayment (Admin) | Account 1 : 0..N CODPayment | confirmedByAdminId NOT NULL |
| 25 | Account – Notification | Account 1 : 0..N Notification | recipientAccountId NOT NULL |
| 26 | Account – AuditLog | Account 1 : 0..N AuditLog | actorAccountId NULL |
| 27 | ProductImage – ProductImageEmbedding | Image 1 : 0..1 Embedding | productImageId UNIQUE, NOT NULL |
| 28 | Account – CartSyncRequest | Account 1 : 0..N CartSyncRequest | customerId NOT NULL; CASCADE khi xóa Customer |
| 29 | ProductImage – EmbeddingHistory | Image 1 : 0..N History | productImageId NOT NULL |
| 30 | Account – EmbeddingHistory (Admin) | Account 1 : 0..N History | triggeredByAdminId NULL |
| 31 | Account – SystemConfiguration (Admin) | Account 1 : 0..N Configuration | updatedByAdminId NULL |
| 32 | BusinessStatistic – nghiệp vụ gốc | Độc lập | Không có FK đến Account, Order, Product |

## 3. Quy tắc ON DELETE cho FK

| Bảng FK | Trường FK | ON DELETE | Lý do |
|---|---|---|---|
| Address | customerId | CASCADE | Address thuộc Customer; xóa Customer hợp lệ thì xóa Address |
| Cart | customerId | CASCADE | Cart thuộc Customer |
| CartItem | cartId | CASCADE | CartItem phụ thuộc Cart |
| CartItem | variantId | RESTRICT | Không xóa Variant còn trong Cart |
| Product | categoryId | RESTRICT | Không xóa Category đang được Product dùng |
| Product | teamId | RESTRICT | Không xóa Team đang được Product dùng |
| Product | seasonId | RESTRICT | Không xóa Season đang được Product dùng |
| ProductVariant | productId | CASCADE* | Chỉ khi Product đủ điều kiện xóa và các tham chiếu phụ thuộc đã xử lý |
| ProductImage | productId | CASCADE* | Chỉ khi Product đủ điều kiện xóa |
| InventoryAdjustment | variantId | RESTRICT | Bảo toàn lịch sử kho |
| InventoryAdjustment | adminId | RESTRICT | Admin không xóa cứng trong MVP |
| InventoryAdjustment | orderId | SET NULL | Giữ lịch sử kho khi Order bị xóa |
| Order | customerId | CASCADE* | Chỉ khi Customer thỏa điều kiện xóa tài khoản |
| Order | sourceAddressId | SET NULL | Snapshot địa chỉ trong Order vẫn giữ |
| Order | couponId | SET NULL | Order còn tồn tại thì snapshot Coupon vẫn giữ |
| OrderItem | orderId | CASCADE | Chi tiết phụ thuộc Order |
| OrderItem | productId | RESTRICT | Bảo toàn tham chiếu lịch sử sản phẩm |
| OrderItem | variantId | RESTRICT | Bảo toàn tham chiếu lịch sử Variant |
| OrderStatusHistory | orderId | CASCADE | Lịch sử thuộc Order |
| OrderStatusHistory | changedByAccountId | SET NULL | Giữ actor snapshot |
| DeliveryFailure | orderId | CASCADE | Bản ghi giao thất bại thuộc Order |
| DeliveryFailure | adminId | RESTRICT | Giữ dấu vết Admin; Admin không xóa cứng |
| CODPayment | orderId | CASCADE | Thanh toán phụ thuộc Order |
| CODPayment | confirmedByAdminId | RESTRICT | Giữ dấu vết Admin |
| Notification | recipientAccountId | CASCADE | Xóa thông báo của Customer khi xóa Customer; Admin không xóa cứng |
| AuditLog | actorAccountId | SET NULL | Giữ actorNameSnapshot và lịch sử |
| ProductImageEmbedding | productImageId | CASCADE | Embedding thuộc ảnh |
| EmbeddingHistory | productImageId | CASCADE | Lịch sử xử lý thuộc ảnh |
| EmbeddingHistory | triggeredByAdminId | SET NULL | Giữ lịch sử và tác nhân snapshot/nguồn |
| SystemConfiguration | updatedByAdminId | RESTRICT | Admin không xóa cứng |
| BusinessStatistic | — | Không có FK | Dữ liệu tổng hợp độc lập |

* CASCADE không có nghĩa cho phép xóa tùy ý. Backend chỉ thực hiện xóa Product/Customer/Order trong điều kiện nghiệp vụ đã quy định; phải xử lý các tham chiếu RESTRICT trước và dùng transaction.

## 4. Quy tắc xóa dữ liệu theo nghiệp vụ

### 4.1. Customer và dữ liệu phụ thuộc

Customer chỉ được xóa tài khoản khi không có Order ở các trạng thái PENDING_CONFIRMATION, CONFIRMED hoặc SHIPPING.

Khi xóa hợp lệ, trong một transaction:
- Xóa Account Customer, Address và Cart.
- Xóa Order history của Customer cùng OrderItem, OrderStatusHistory, DeliveryFailure và CODPayment.
- InventoryAdjustment được giữ; orderId chuyển NULL.
- Notification của Customer bị xóa.
- Notification của Admin được giữ; liên kết logic đến Customer/Order bị xóa hoặc vô hiệu hóa, nội dung snapshot giữ lại.
- AuditLog được giữ; actorAccountId có thể SET NULL, actorNameSnapshot giữ lại.
- BusinessStatistic được giữ nguyên.

### 4.2. Admin

Admin không bị hard-delete trong MVP; chỉ chuyển status LOCKED. Các FK lịch sử Admin dùng RESTRICT, trừ các FK nullable đã định nghĩa SET NULL cho tình huống ngoại lệ. Khóa Admin không xóa Notification hoặc lịch sử.

### 4.3. Product, ProductVariant và ProductImage

- Product chỉ được xóa cứng khi chưa từng được OrderItem tham chiếu và không có InventoryAdjustment thuộc bất kỳ Variant nào của Product.
- Nếu có OrderItem hoặc InventoryAdjustment, không được xóa cứng; Admin phải chuyển Product sang INACTIVE.
- ProductVariant đã xuất hiện trong Order không được xóa cứng.
- Variant còn CartItem phải xử lý CartItem trước; Variant có InventoryAdjustment không được xóa cứng.
- Product chỉ dùng ACTIVE/INACTIVE; INACTIVE ẩn khỏi cửa hàng và không thể thêm Cart/Checkout.
- ProductImage không được xóa nếu đó là ảnh cuối cùng của Product.
- Khi xóa ProductImage, xóa ProductImageEmbedding, EmbeddingHistory và file ảnh; vô hiệu hóa tiến trình đang chạy để kết quả muộn không thể tạo lại dữ liệu.
- Khi thay ảnh, ảnh cũ và embedding cũ chỉ bị thay sau khi ảnh mới xử lý thành công.

### 4.4. Category, Team và Season

Không xóa cứng nếu còn Product tham chiếu. Có thể chuyển INACTIVE; Product đang tồn tại vẫn giữ liên kết. Chỉ xóa cứng khi không còn Product tham chiếu.

Category chỉ cho phép hai tên chuẩn `CLB` và `ĐTQG`. Team có `teamType` (`CLUB`/`NATIONAL`); Season có `seasonType` (`CLUB`/`NATIONAL`). Team giữ `name` gốc và `normalizedName` UNIQUE do Backend sinh. Season có `startYear` và `endYear` bắt buộc: CLB dùng hai năm liên tiếp với tên `YYYY/YY`, đội tuyển dùng cùng một năm với tên `YYYY`. Product mới bắt buộc Season qua API; cột FK nullable chỉ để tương thích bản ghi cũ. Các thuộc tính này không làm thay đổi cardinality hoặc FK của ERD.

### 4.5. Coupon

- Coupon chưa được sử dụng và không có Order tham chiếu có thể xóa cứng.
- Coupon đã dùng hoặc đang được Order tham chiếu không xóa cứng; chuyển INACTIVE.
- Coupon hết hạn vẫn được giữ để Admin tra cứu.
- Xóa Coupon khi Order còn tồn tại làm Order.couponId thành NULL; snapshot Coupon trong Order vẫn giữ.
- Khi Customer xóa tài khoản hợp lệ, Order lịch sử của họ cũng bị xóa theo quy tắc xóa Customer.

### 4.6. Notification và AuditLog

- Notification Customer bị xóa khi Customer bị xóa hợp lệ.
- Notification Admin giữ nội dung snapshot khi đối tượng liên quan bị xóa; chỉ vô hiệu hóa liên kết logic.
- AuditLog không cascade-delete theo Account, Order hoặc Product; giữ entityId như mã lịch sử và các snapshot.
- Admin không được sửa/xóa AuditLog qua giao diện thông thường.

### 4.7. SystemConfiguration và BusinessStatistic

- Không xóa cấu hình bắt buộc như shipping_fee và low_stock_threshold.
- BusinessStatistic không bị xóa khi Order, Customer hoặc Product bị xóa.
- BusinessStatistic không có FK đến thực thể nghiệp vụ; dimensionKey và dimensionLabelSnapshot giữ được chiều thống kê lịch sử.

## 5. Ràng buộc UNIQUE và các ràng buộc số lượng

| Thực thể | Ràng buộc |
|---|---|
| Account | UNIQUE(email) |
| Product | UNIQUE(productCode) |
| ProductVariant | UNIQUE(productId, size), UNIQUE(id, productId) phục vụ Composite FK |
| Cart | UNIQUE(customerId) |
| CartItem | UNIQUE(cartId, variantId) |
| Order | UNIQUE(orderCode), UNIQUE(customerId, idempotencyKey) |
| CartSyncRequest | UNIQUE(customerId, idempotencyKey) |
| CODPayment | UNIQUE(orderId) |
| Coupon | UNIQUE(code) |
| Notification | UNIQUE(recipientAccountId, eventKey) |
| ProductImageEmbedding | UNIQUE(productImageId) |
| SystemConfiguration | UNIQUE(configKey) |
| BusinessStatistic | UNIQUE(statisticDate, metricType, dimensionType, dimensionKey) |

Các giới hạn cần kiểm soát thêm:
- Tối đa 5 Address/Customer.
- Tối đa 1 Address mặc định/Customer.
- Tối đa 1 ảnh chính/Product.
- Tối đa 3 DeliveryFailure/Order.
- Tối đa 1 CODPayment/Order.
- Product có ít nhất 1 ProductVariant và 1 ProductImage.
- Order có ít nhất 1 OrderItem.
- Mỗi Admin chỉ có một phiên đăng nhập hoạt động.

Các giới hạn “tối đa một” có thể dùng UNIQUE/partial unique index khi phù hợp; giới hạn số lượng và điều kiện tối thiểu cần Backend transaction/locking hoặc cơ chế kiểm soát phù hợp.

## 6. Ràng buộc CHECK và điều kiện dữ liệu

Các điều kiện logic cần bảo đảm:
- Product.price ≥ 0.
- ProductVariant.stockQuantity ≥ 0; ngưỡng tồn kho thấp lấy từ SystemConfiguration, mặc định 5.
- ProductImage.displayOrder ≥ 0.
- CartItem.quantity > 0.
- OrderItem.quantity > 0; unitPrice ≥ 0; lineTotal ≥ 0; lineTotal = unitPrice × quantity.
- Order.subtotal ≥ 0; discountAmount ≥ 0 và discountAmount ≤ subtotal; shippingFee ≥ 0; totalAmount = subtotal - discountAmount + shippingFee.
- InventoryAdjustment.quantityBefore ≥ 0; quantityAfter ≥ 0; quantityBefore ≠ quantityAfter. MANUAL yêu cầu adminId NOT NULL và orderId NULL; nguồn Order yêu cầu adminId NULL và orderId NOT NULL tại thời điểm tạo. Sau khi Order bị xóa hợp lệ, FK ON DELETE SET NULL có thể chuyển orderId thành NULL.
- Coupon.discountValue > 0; minOrderAmount ≥ 0; maxDiscountAmount > 0 nếu có; usageLimit > 0 nếu có; usedCount ≥ 0 và không vượt usageLimit; endAt > startAt. Không có giới hạn lượt dùng theo Customer.
- EmbeddingHistory: PROCESSING → completedAt NULL và errorMessage NULL; SUCCESS → completedAt NOT NULL và errorMessage NULL; FAILED → completedAt NOT NULL và errorMessage NOT NULL; completedAt ≥ startedAt.
- BusinessStatistic.metricValue ≥ 0.
- Notification: `(isRead = FALSE AND readAt IS NULL) OR (isRead = TRUE AND readAt IS NOT NULL)`.
- Order: paymentStatus chỉ được PAID khi status = DELIVERED.
- ProductImageEmbedding: embedding và modelName cùng NULL hoặc cùng NOT NULL.
- Các ENUM chỉ nhận các giá trị đã nêu trong tài liệu mô hình dữ liệu.

Một số điều kiện liên bảng không thể dùng CHECK thông thường, ví dụ:
- OrderItem.productId phải khớp ProductVariant.productId.
- Order.customerId phải là chủ sở hữu Address được chọn.
- Các FK Admin phải thuộc Account có role ADMIN và status ACTIVE khi thực hiện thao tác.
- Product phải có ít nhất một ảnh/Variant.
- Order phải có ít nhất một OrderItem.
- Trạng thái Order và DeliveryFailure phải tuân theo luồng nghiệp vụ.
Các điều kiện này do Backend kiểm tra và thực hiện trong transaction. Physical ERD đã xác định các constraint/index tương ứng tại Phụ lục A của `docs/design/data-model.md`; Composite FK (variantId, productId) → ProductVariant(id, productId) bảo vệ tính nhất quán Product–Variant ở Database. Partial Unique Index, CHECK, pgvector/HNSW và một số constraint có thể cần SQL migration riêng.

## 7. Transaction và tính nhất quán xuyên thực thể

### 7.1. Tạo Order

Trong một transaction:
1. Kiểm tra Customer, quyền sở hữu Address, giá hiện hành, Variant, tồn kho và Coupon.
2. Tạo Order cùng snapshot.
3. Tạo OrderItem.
4. Trừ tồn kho và tạo InventoryAdjustment.
5. Tăng Coupon.usedCount nếu áp dụng.
6. Tạo OrderStatusHistory đầu tiên.
7. Cập nhật BusinessStatistic cho DAILY_ORDER_COUNT.
8. Chỉ xóa các CartItem thuộc request đã được tạo Order thành công; CartItem được thêm/thay đổi sau đó phải được giữ.

Nếu bất kỳ bước bắt buộc nào thất bại, rollback toàn bộ; Cart được giữ. Xử lý idempotency để request lặp không tạo Order hoặc trừ kho hai lần.

### 7.2. Hủy hoặc từ chối Order

Trong một transaction:
- Kiểm tra trạng thái và bảo đảm thao tác chỉ thực hiện một lần.
- Chuyển trạng thái và tạo OrderStatusHistory.
- Hoàn kho và tạo InventoryAdjustment.
- Khôi phục Coupon.usedCount nếu có và nếu trước đó đã tăng.
- Không hoàn lặp khi request hoặc event bị xử lý lại.

### 7.3. Xác nhận COD

Khi Order DELIVERED và Admin xác nhận thu tiền:
- Tạo CODPayment với amount = Order.totalAmount.
- Chuyển paymentStatus sang PAID.
- Hai thay đổi trong cùng transaction.
- Không tạo trùng, không cho chuyển ngược về UNPAID.

### 7.4. Ghi nhận giao thất bại

Chỉ ghi khi Order SHIPPING; khóa/kiểm soát đồng thời để không vượt ba lần. Sau lần thứ ba, Admin có thể hủy đơn và thực hiện hoàn kho/Coupon đúng một lần.

### 7.5. Xử lý embedding ảnh

Mỗi ProductImage chỉ có một tiến trình đang chạy. Mỗi lần xử lý tạo EmbeddingHistory mới. Với thay ảnh, pendingImageUrl lưu ảnh ứng viên trong lúc xử lý; imageUrl và embedding cũ tiếp tục hoạt động. Chỉ khi embedding mới SUCCESS mới hoán đổi ảnh/embedding; FAILED thì xóa pendingImageUrl và giữ ảnh/embedding cũ. Tác vụ cũ hoặc kết quả trả về muộn không được ghi đè tác vụ mới hoặc tạo lại ảnh đã xóa.

### 7.6. Thống kê

- DAILY_ORDER_COUNT cập nhật cùng transaction tạo Order.
- DAILY_PRODUCT_SALES và DAILY_REVENUE cập nhật cùng transaction chuyển Order sang DELIVERED; chỉ Order DELIVERED mới được tính sản phẩm bán.
- Cập nhật phải idempotent để không cộng hai lần.
- BusinessStatistic độc lập với Order/Customer/Product và không bị cascade xóa.

## 8. Phân biệt FK, snapshot và tham chiếu logic

| Trường hợp | Cách lưu |
|---|---|
| Liên kết nghiệp vụ cần kiểm soát tồn tại | FK thật |
| Thông tin sản phẩm/địa chỉ tại thời điểm đặt Order | Snapshot trên Order/OrderItem |
| Notification liên quan đối tượng có thể bị xóa | relatedEntityType/relatedEntityId là tham chiếu logic, giữ nội dung snapshot |
| AuditLog tham chiếu đối tượng lịch sử | entityType/entityId logic, không bắt buộc FK |
| BusinessStatistic phân loại theo Product | dimensionKey + dimensionLabelSnapshot, không FK |
| Actor đã bị xóa nhưng cần giữ lịch sử | FK nullable + actor/name snapshot |

## 9. Kết quả chuyển đổi sang Step 2.4 – ERD Physical

Thiết kế Physical ERD tại Step 2.4 chuyển các quyết định logic trong tài liệu này thành thiết kế PostgreSQL cụ thể, được ghi nhận tại Phụ lục A của `docs/design/data-model.md`:
- Kiểu dữ liệu, độ dài, precision và DEFAULT.
- ENUM PostgreSQL.
- PK/FK/UNIQUE/CHECK/INDEX.
- Partial Unique Index.
- ON DELETE thực thi được.
- pgvector và chiều vector CLIP thực tế.
- Các ràng buộc cần SQL migration riêng khi Prisma không biểu diễn trực tiếp.

Không tự ý thay đổi quy tắc nghiệp vụ đã chốt trong quá trình chuyển đổi vật lý. Nếu phát hiện giới hạn kỹ thuật hoặc mâu thuẫn thực sự, phải nêu rõ tác động và xin quyết định trước.


## 10. Ghi chú nhất quán sau Step 2.4

- `InventoryAdjustment.orderId` bắt buộc tại thời điểm tạo bản ghi từ nguồn Order; `adminId` phải NULL. Khi Order bị xóa hợp lệ theo chính sách xóa Account, FK `order_id ON DELETE SET NULL` cho phép giữ lại bản ghi InventoryAdjustment mà không giữ tham chiếu đến Order đã xóa.
- CartSyncRequest lưu requestHash và responseSnapshot để POST /cart/sync retry idempotent; UNIQUE `(customerId, idempotencyKey)`, CASCADE khi xóa Customer.
- `OrderItem.productId` phải khớp `ProductVariant.productId`; Physical ERD bổ sung composite FK để Database thực thi ràng buộc này, bên cạnh kiểm tra nghiệp vụ ở Backend.
- `SystemConfiguration.updatedByAdminId` sử dụng `ON DELETE RESTRICT`.
- Chi tiết kiểu dữ liệu, CHECK, partial unique index, HNSW/pgvector và Prisma mapping được quản lý trong Phụ lục A của `docs/design/data-model.md`; không lặp lại toàn bộ định nghĩa vật lý trong tài liệu Logical ERD.
