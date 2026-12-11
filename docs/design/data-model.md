# Mô hình dữ liệu logic – Step 2.2/2.3

> Trạng thái: Đã thống nhất ở mức phân tích dữ liệu và ERD Logic.  
> Phạm vi: Mô tả 23 thực thể, thuộc tính và quy tắc dữ liệu nghiệp vụ. Chưa phải PostgreSQL DDL hoặc Prisma Schema.  
> Quy ước: `id` là định danh logic UUID nếu không ghi chú khác; kiểu dữ liệu vật lý, độ dài VARCHAR, precision và cách ánh xạ Prisma được quyết định ở Step 2.4.

## 1. Danh sách 23 thực thể

| STT | Thực thể | Mục đích |
|---:|---|---|
| 1 | Account | Tài khoản Admin và Customer |
| 2 | Address | Địa chỉ nhận hàng do Customer quản lý |
| 3 | Product | Thông tin sản phẩm áo bóng đá |
| 4 | Category | Danh mục sản phẩm |
| 5 | Team | Đội bóng |
| 6 | Season | Mùa giải |
| 7 | ProductVariant | Biến thể theo size và tồn kho |
| 8 | ProductImage | Ảnh sản phẩm và trạng thái embedding |
| 9 | InventoryAdjustment | Lịch sử mọi biến động tồn kho |
| 10 | Cart | Giỏ hàng của Customer đã đăng nhập |
| 11 | CartItem | Sản phẩm/biến thể trong giỏ |
| 12 | Order | Đơn hàng và snapshot thông tin giao nhận |
| 13 | OrderItem | Chi tiết đơn hàng và snapshot sản phẩm |
| 14 | OrderStatusHistory | Lịch sử trạng thái đơn |
| 15 | DeliveryFailure | Lần giao hàng thất bại |
| 16 | CODPayment | Xác nhận thu tiền COD |
| 17 | Coupon | Mã giảm giá |
| 18 | Notification | Thông báo trong ứng dụng |
| 19 | AuditLog | Nhật ký hành động quản trị quan trọng |
| 20 | ProductImageEmbedding | Embedding hiện hành của ảnh sản phẩm |
| 21 | EmbeddingHistory | Lịch sử từng lần xử lý embedding |
| 22 | SystemConfiguration | Cấu hình nghiệp vụ hệ thống |
| 23 | BusinessStatistic | Số liệu thống kê tổng hợp theo ngày |

## 2. Tài khoản và địa chỉ

### 2.1. Account

| Thuộc tính | Ý nghĩa / quy tắc |
|---|---|
| id | PK |
| fullName | Họ tên |
| email | Email đăng nhập, UNIQUE |
| passwordHash | Mật khẩu đã băm |
| phone | Số điện thoại, tùy chọn |
| role | ENUM: ADMIN, CUSTOMER |
| status | ENUM: ACTIVE, LOCKED |
| createdAt, updatedAt | Thời điểm tạo/cập nhật |

Không tạo bảng Admin, Customer, Role, Guest hoặc Session riêng. Guest Cart được lưu phía Client; session là cơ chế kỹ thuật. Admin được tạo thủ công. Admin không bị xóa cứng trong MVP; có thể khóa tài khoản. Chỉ có một phiên Admin hoạt động tại một thời điểm.

### 2.2. Address

| Thuộc tính | Ý nghĩa / quy tắc |
|---|---|
| id | PK |
| customerId | FK → Account.id, bắt buộc; chỉ Customer được sở hữu |
| recipientName | Tên người nhận |
| recipientPhone | Số điện thoại người nhận |
| province | Tỉnh/thành |
| ward | Phường/xã |
| detailAddress | Địa chỉ chi tiết |
| isDefault | Địa chỉ mặc định hay không |
| createdAt, updatedAt | Thời điểm tạo/cập nhật |

Mỗi Customer có 0–5 Address và tối đa một Address mặc định. Mỗi bản ghi Address thuộc đúng một Customer; nhiều Customer vẫn có thể lưu cùng một địa chỉ thực tế thành các bản ghi riêng. Không có trường district trong phạm vi đã chốt.

## 3. Danh mục và sản phẩm

### 3.1. Product

| Thuộc tính | Ý nghĩa / quy tắc |
|---|---|
| id | PK |
| productCode | Mã sản phẩm tự sinh, UNIQUE |
| name | Tên sản phẩm |
| description | Mô tả, NULL được phép |
| categoryId | FK → Category.id, NOT NULL |
| teamId | FK → Team.id, NOT NULL |
| seasonId | FK → Season.id, NULL được phép |
| shirtType | Loại áo |
| price | Giá sản phẩm; số nguyên VND ở mức nghiệp vụ |
| status | ENUM: HIDDEN, ACTIVE, DISCONTINUED |
| createdAt, updatedAt | Thời điểm tạo/cập nhật |

Product có giá chung cho mọi size; giá không đặt ở ProductVariant. Product HIDDEN không hiển thị ở cửa hàng; Product DISCONTINUED không được thêm vào Cart hoặc Checkout.

### 3.2. Category, Team, Season

Mỗi thực thể có các thuộc tính:
- `id`: PK.
- `name`: tên, bắt buộc.
- `description`: mô tả, tùy chọn.
- `status`: ENUM ACTIVE/INACTIVE.
- `createdAt`, `updatedAt`.

Không xóa cứng Category/Team/Season khi còn Product tham chiếu. Khi chuyển INACTIVE, Product hiện tại vẫn giữ liên kết và không tự động bị ẩn. Không tạo Product mới hoặc chuyển Product sang phân loại INACTIVE.

### 3.3. ProductVariant

| Thuộc tính | Ý nghĩa / quy tắc |
|---|---|
| id | PK |
| productId | FK → Product.id, NOT NULL |
| size | Size áo |
| stockQuantity | Tồn kho, mặc định 0, không âm |
| lowStockThreshold | Ngưỡng cảnh báo, mặc định 5, không âm |
| status | ENUM ACTIVE/INACTIVE, mặc định ACTIVE |
| createdAt, updatedAt | Thời điểm tạo/cập nhật |

UNIQUE `(productId, size)`. Variant INACTIVE không được thêm vào Cart; nếu đã có trong Cart thì giữ lại kèm cảnh báo và chặn Checkout. Không tái kích hoạt Variant nếu Product đang HIDDEN hoặc DISCONTINUED. Không xóa cứng Variant đang được Order, CartItem hoặc InventoryAdjustment tham chiếu.

### 3.4. ProductImage

| Thuộc tính | Ý nghĩa / quy tắc |
|---|---|
| id | PK |
| productId | FK → Product.id, NOT NULL |
| imageUrl | Đường dẫn ảnh |
| isPrimary | Ảnh chính hay không |
| displayOrder | Thứ tự hiển thị, số nguyên không âm, bắt đầu từ 0 |
| embeddingStatus | ENUM NOT_PROCESSED, PROCESSING, SUCCESS, FAILED |
| createdAt | Thời điểm tạo |

Mỗi Product phải có ít nhất một ảnh và tối đa một ảnh chính. Khi xóa ảnh chính, phải chọn ảnh khác làm ảnh chính trước khi xóa. Thay ảnh chính chỉ hoàn tất sau khi embedding ảnh mới thành công. Ảnh được sắp xếp theo displayOrder tăng dần; Backend gán thứ tự và xử lý reorder trong transaction.

## 4. Tồn kho và giỏ hàng

### 4.1. InventoryAdjustment

| Thuộc tính | Ý nghĩa / quy tắc |
|---|---|
| id | PK |
| variantId | FK → ProductVariant.id, NOT NULL |
| adminId | FK → Account.id, NULL |
| orderId | FK → Order.id, NULL |
| sourceType | ENUM MANUAL, ORDER_CREATED, ORDER_CANCELLED, ORDER_REJECTED, DELIVERY_FAILURE_CANCELLED |
| quantityBefore | Tồn kho trước thay đổi, không âm |
| quantityAfter | Tồn kho sau thay đổi, không âm và phải khác quantityBefore |
| createdAt | Thời điểm ghi nhận |

Đây là sổ ghi nhận duy nhất cho mọi thay đổi tồn kho thực tế. MANUAL yêu cầu adminId và orderId NULL. Các loại phát sinh từ Order yêu cầu orderId và adminId NULL. Bản ghi bất biến; không có reason hoặc snapshot sản phẩm. Việc thay đổi stockQuantity và tạo InventoryAdjustment phải cùng transaction.

### 4.2. Cart

| Thuộc tính | Ý nghĩa / quy tắc |
|---|---|
| id | PK |
| customerId | FK → Account.id, UNIQUE, NOT NULL |
| createdAt, updatedAt | Thời điểm tạo/cập nhật |

Mỗi Customer có tối đa một Cart. Guest Cart chỉ tồn tại ở localStorage, không có bản ghi Account/Cart cho Guest. Cart không lưu tổng tiền và không giữ chỗ tồn kho.

### 4.3. CartItem

| Thuộc tính | Ý nghĩa / quy tắc |
|---|---|
| id | PK |
| cartId | FK → Cart.id, NOT NULL |
| variantId | FK → ProductVariant.id, NOT NULL |
| quantity | Số lượng, phải lớn hơn 0 |
| createdAt, updatedAt | Thời điểm tạo/cập nhật |

UNIQUE `(cartId, variantId)`. Cùng một Variant được thêm lần nữa thì tăng quantity. Cart có thể giữ số lượng vượt tồn kho; Backend kiểm tra lại khi Checkout.

## 5. Đơn hàng, giao hàng và thanh toán

### 5.1. Order

Các thuộc tính:
- `id`: PK; `orderCode`: mã đơn UNIQUE.
- `customerId`: FK → Account.id, NOT NULL.
- `sourceAddressId`: FK → Address.id, NULL.
- `status`: ENUM PENDING_CONFIRMATION, CONFIRMED, REJECTED, CANCELLED, SHIPPING, DELIVERED.
- `paymentMethod`: phương thức thanh toán; MVP chỉ COD.
- `paymentStatus`: ENUM UNPAID, PAID.
- `subtotal`, `discountAmount`, `shippingFee`, `totalAmount`: số tiền nguyên VND.
- `couponId`: FK → Coupon.id, NULL.
- `couponCodeSnapshot`: mã Coupon tại thời điểm đặt hàng.
- Snapshot địa chỉ: `recipientNameSnapshot`, `recipientPhoneSnapshot`, `provinceSnapshot`, `wardSnapshot`, `detailAddressSnapshot`.
- `idempotencyKey`: UNIQUE.
- `createdAt`, `updatedAt`.

Quy tắc tính: subtotal = tổng lineTotal; totalAmount = subtotal - discountAmount + shippingFee; discountAmount không âm và không vượt subtotal; shippingFee không âm. Backend tự tính, không tin tổng tiền Frontend gửi lên. Mỗi Order phải có ít nhất một OrderItem.

Khi tiếp nhận yêu cầu tạo Order, Backend kiểm tra giá hiện hành, tồn kho và Coupon. Nếu giá không khớp hoặc điều kiện không hợp lệ, từ chối tạo Order và giữ Cart để Customer kiểm tra lại. Sau khi Order được tạo thành công, snapshot và lựa chọn của Order không bị thay đổi bởi các cập nhật sau này.

### 5.2. OrderItem

| Thuộc tính | Ý nghĩa / quy tắc |
|---|---|
| id | PK |
| orderId | FK → Order.id, NOT NULL |
| productId | FK → Product.id, NOT NULL |
| variantId | FK → ProductVariant.id, NOT NULL |
| productCodeSnapshot | Mã sản phẩm tại thời điểm đặt |
| productNameSnapshot | Tên sản phẩm tại thời điểm đặt |
| shirtTypeSnapshot | Loại áo tại thời điểm đặt |
| sizeSnapshot | Size tại thời điểm đặt |
| unitPrice | Đơn giá snapshot |
| quantity | Số lượng, lớn hơn 0 |
| lineTotal | Thành tiền = unitPrice × quantity |

unitPrice và lineTotal không âm. productId phải tương ứng với ProductVariant.productId; Backend kiểm tra điều kiện liên bảng này khi tạo OrderItem. Product và Variant đã dùng trong Order không được xóa cứng.

### 5.3. OrderStatusHistory

| Thuộc tính | Ý nghĩa / quy tắc |
|---|---|
| id | PK |
| orderId | FK → Order.id, NOT NULL |
| oldStatus | Trạng thái trước, NULL ở lần ghi đầu tiên |
| newStatus | Trạng thái mới, NOT NULL |
| changedByAccountId | FK → Account.id, NULL nếu hệ thống thực hiện |
| changedByNameSnapshot | Tên/định danh tác nhân tại thời điểm thay đổi |
| reason | Lý do, NULL được phép |
| createdAt | Thời điểm ghi nhận |

Mỗi lần chuyển trạng thái tạo một bản ghi mới; lịch sử bất biến. Sự kiện do hệ thống thực hiện có changedByAccountId NULL và snapshot tác nhân hệ thống.

### 5.4. DeliveryFailure

| Thuộc tính | Ý nghĩa / quy tắc |
|---|---|
| id | PK |
| orderId | FK → Order.id, NOT NULL |
| adminId | FK → Account.id, NOT NULL |
| reason | Lý do giao thất bại, NOT NULL |
| attemptedAt | Thời điểm giao thất bại |

Mỗi Order có tối đa 3 lần giao thất bại. Chỉ ghi nhận khi Order SHIPPING; lần 1 và 2 vẫn giữ SHIPPING. Sau lần 3, Admin có thể hủy đơn. Không ghi nhận thêm sau DELIVERED/CANCELLED. Backend phải kiểm soát đồng thời để không vượt quá 3 lần.

### 5.5. CODPayment

| Thuộc tính | Ý nghĩa / quy tắc |
|---|---|
| id | PK |
| orderId | FK → Order.id, UNIQUE, NOT NULL |
| amount | Số tiền thu, lấy từ Order.totalAmount |
| confirmedByAdminId | FK → Account.id, NOT NULL |
| paidAt | Thời điểm xác nhận đã thu tiền |

Chỉ tạo khi Order DELIVERED và Admin xác nhận đã thu COD. Tạo CODPayment và chuyển Order.paymentStatus sang PAID trong cùng transaction. Không tạo trùng và không chuyển PAID ngược về UNPAID.

## 6. Coupon, Notification và AuditLog

### 6.1. Coupon

Các thuộc tính:
- `id`: PK; `code`: UNIQUE.
- `description`.
- `discountType`, `discountValue`.
- `minOrderAmount`, `maxDiscountAmount`.
- `startAt`, `endAt`.
- `usageLimit`, `usedCount`, `perCustomerLimit`.
- `status`, `createdAt`, `updatedAt`.

Ràng buộc nghiệp vụ: discountValue > 0; minOrderAmount ≥ 0; maxDiscountAmount > 0 nếu có; usageLimit > 0 nếu có; usedCount ≥ 0 và không vượt usageLimit; perCustomerLimit > 0 nếu có; endAt > startAt. usedCount chỉ tăng khi tạo Order thành công và được khôi phục đúng một lần khi Order bị hủy/từ chối hợp lệ. Tối đa một Coupon/Order; giảm trên subtotal, không giảm shippingFee; không áp dụng nếu có item sale. Không tạo CouponUsage.

### 6.2. Notification

| Thuộc tính | Ý nghĩa / quy tắc |
|---|---|
| id | PK |
| recipientAccountId | FK → Account.id, NOT NULL |
| recipientRole | ENUM CUSTOMER, ADMIN |
| type | Loại thông báo |
| title, content | Nội dung và tiêu đề |
| isRead | Trạng thái đã đọc |
| relatedEntityType, relatedEntityId | Tham chiếu logic, không phải FK bắt buộc |
| eventKey | Khóa sự kiện chống trùng |
| createdAt, readAt | Thời điểm tạo/đọc |

UNIQUE `(recipientAccountId, eventKey)`. Dùng chung một bảng cho Customer và Admin nhưng Backend tách quyền truy cập. Chỉ tạo sau khi sự kiện nghiệp vụ thành công; lỗi Notification không rollback nghiệp vụ chính. Admin chỉ nhận sự kiện quan trọng cần chú ý. Customer chỉ quản lý thông báo của mình. Khi xóa Customer hợp lệ, Notification của Customer bị xóa; Notification Admin được giữ và xóa liên kết logic đến dữ liệu đã xóa, nội dung snapshot vẫn còn.

### 6.3. AuditLog

| Thuộc tính | Ý nghĩa / quy tắc |
|---|---|
| id | PK |
| actorAccountId | FK → Account.id, NULL |
| actorNameSnapshot | Tên tác nhân tại thời điểm ghi |
| action | Hành động |
| entityType | Loại đối tượng |
| entityId | ID lịch sử, không bắt buộc FK |
| entityLabelSnapshot | Nhãn đối tượng, NULL |
| result | ENUM SUCCESS, FAILURE, DENIED |
| oldData, newData, metadata | JSONB logic, NULL |
| reason | Lý do, NULL |
| createdAt | Thời điểm ghi |

Ghi các hành động quản trị quan trọng, gồm cả thất bại/bị từ chối; không ghi lượt xem trang hoặc thay đổi Cart thông thường. Không lưu credential/secret. AuditLog bất biến, không bị xóa theo Order/Product/Account; actorAccountId có thể SET NULL nhưng snapshot được giữ. Bulk action có thể ghi một bản tóm tắt.

## 7. AI embedding

### 7.1. ProductImageEmbedding

| Thuộc tính | Ý nghĩa / quy tắc |
|---|---|
| id | PK |
| productImageId | FK → ProductImage.id, UNIQUE, NOT NULL |
| embedding | VECTOR logic, NULL nếu chưa có embedding thành công |
| modelName | Tên mô hình, NULL nếu chưa có vector |
| updatedAt | Thời điểm cập nhật |

Mỗi ProductImage có tối đa một embedding hiện hành. Không có status riêng trong thực thể này; trạng thái hiện hành thuộc ProductImage.embeddingStatus. Không lưu lastProcessedAt; thời điểm xử lý gần nhất lấy từ EmbeddingHistory.startedAt.

### 7.2. EmbeddingHistory

| Thuộc tính | Ý nghĩa / quy tắc |
|---|---|
| id | PK |
| productImageId | FK → ProductImage.id, NOT NULL |
| triggeredByAdminId | FK → Account.id, NULL |
| source | ENUM IMAGE_CREATED, IMAGE_REPLACED, ADMIN_RETRY |
| status | ENUM PROCESSING, SUCCESS, FAILED |
| startedAt | Thời điểm bắt đầu |
| completedAt | Thời điểm kết thúc, NULL khi PROCESSING |
| errorMessage | Thông tin lỗi, NULL trừ FAILED |

Mỗi lần xử lý/retry tạo bản ghi mới. PROCESSING yêu cầu completedAt và errorMessage NULL; SUCCESS yêu cầu completedAt NOT NULL, errorMessage NULL; FAILED yêu cầu completedAt và errorMessage NOT NULL. completedAt không trước startedAt. Khi service khởi động lại, tác vụ PROCESSING bị treo được đánh dấu FAILED. Không tự retry; Admin retry thủ công. ProductImage.embeddingStatus đồng bộ với lần xử lý mới nhất. Nếu thay ảnh thất bại, giữ ảnh và embedding cũ. Xóa ProductImage thì xóa embedding/history và vô hiệu hóa tác vụ đang chạy để kết quả đến muộn không thể tạo lại dữ liệu.

## 8. Cấu hình và thống kê

### 8.1. SystemConfiguration

| Thuộc tính | Ý nghĩa / quy tắc |
|---|---|
| id | PK |
| configKey | Khóa cấu hình, UNIQUE |
| configValue | Giá trị cấu hình dạng JSON |
| description | Mô tả, NULL |
| updatedByAdminId | FK → Account.id, NULL nếu cấu hình khởi tạo bởi hệ thống |
| updatedAt | Thời điểm cập nhật |

Các khóa bắt buộc gồm shipping_fee và low_stock_threshold (mặc định 5). Chỉ Admin ACTIVE được cập nhật; Backend xác thực theo configKey. Cấu hình bắt buộc không được xóa. Thay đổi shipping_fee chỉ áp dụng cho Order mới. Không lưu secret/credential.

### 8.2. BusinessStatistic

| Thuộc tính | Ý nghĩa / quy tắc |
|---|---|
| id | PK |
| statisticDate | Ngày thống kê |
| metricType | ENUM DAILY_REVENUE, DAILY_ORDER_COUNT, DAILY_PRODUCT_SALES |
| dimensionType | Chiều thống kê; NOT NULL |
| dimensionKey | Khóa chiều; NOT NULL |
| dimensionLabelSnapshot | Nhãn snapshot; NOT NULL |
| metricValue | Giá trị BIGINT logic, không âm |
| createdAt, updatedAt | Thời điểm tạo/cập nhật |

UNIQUE `(statisticDate, metricType, dimensionType, dimensionKey)`. Thống kê tổng không phân loại dùng dimensionType = ALL và dimensionKey = ALL. Thống kê sản phẩm dùng dimensionType = PRODUCT và dimensionKey là Product ID dạng chuỗi; dimensionLabelSnapshot giữ tên/nhãn tại thời điểm ghi. Không tạo FK đến Account, Order hoặc Product.

- DAILY_ORDER_COUNT: tăng khi Order tạo thành công, ghi theo ngày tạo Order.
- DAILY_PRODUCT_SALES: tăng số lượng sản phẩm được đặt khi Order tạo thành công, ghi theo ngày tạo Order.
- DAILY_REVENUE: cập nhật khi Order chuyển sang DELIVERED, theo ngày chuyển sang DELIVERED; giá trị dựa trên Order.totalAmount.
- Cập nhật phải idempotent và nằm cùng transaction với sự kiện nghiệp vụ tương ứng.
- Thống kê tháng/năm tổng hợp từ thống kê ngày; không cần Scheduler nửa đêm.
- Revenue là giá trị đơn đã giao, không đồng nghĩa tiền COD đã thu thực tế; CODPayment theo dõi việc thu tiền riêng.

## 9. Các quyết định không tạo thực thể riêng

Không tạo các thực thể sau trong MVP:
- CustomerProfile, Admin, Role, Guest, Session.
- CouponUsage.
- StockMovement.
- Supplier, PurchaseOrder, GoodsReceipt, StockReservation.
- EmbeddingTask, EmbeddingVersion, AIStatistics.
- SecurityLog, TechnicalLog.
- Dashboard hoặc bảng thống kê trạng thái đơn riêng.

Các nội dung này hoặc là cơ chế kỹ thuật, hoặc được xử lý bằng thực thể hiện có/Backend, hoặc nằm ngoài phạm vi MVP.
