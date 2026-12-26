# Mô hình dữ liệu và đặc tả Physical – Step 2.2/2.3/2.4

> Trạng thái: ERD Logic và thiết kế Physical cho 24 thực thể đã được đồng bộ theo các quyết định mới nhất.  
> Phạm vi: Phần đầu tài liệu mô tả mô hình dữ liệu logic và quy tắc nghiệp vụ; Phụ lục A ghi nhận kiểu dữ liệu PostgreSQL, khóa, ràng buộc, index và các lưu ý triển khai Physical ERD. Đây chưa phải Prisma Schema hoàn chỉnh.  
> Quy ước: Tên thuộc tính trong mô hình logic dùng camelCase; tên bảng/cột PostgreSQL dùng snake_case. Prisma ánh xạ bằng `@map`/`@@map` khi cần.

## 1. Danh sách 24 thực thể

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
| 24 | CartSyncRequest | Idempotency và snapshot kết quả đồng bộ Guest Cart |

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
| seasonId | FK → Season.id; bắt buộc với Product mới qua API (nullable chỉ để tương thích dữ liệu cũ) |
| shirtType | Chỉ nhận `HOME`, `AWAY`, `THIRD`. |
| price | Giá sản phẩm; số nguyên VND ở mức nghiệp vụ |
| status | ENUM: ACTIVE, INACTIVE |
| createdAt, updatedAt | Thời điểm tạo/cập nhật |

Product mới bắt buộc có Season ở API; tên Product do Backend tạo theo `Tên đội bóng + Mùa giải/Năm + HOME/AWAY/THIRD`. Mỗi bộ `(teamId, seasonId, shirtType)` là duy nhất. Category phải tương ứng với Team.teamType và Season.seasonType phải trùng Team.teamType. Các cột season_id vẫn nullable trong schema để giữ tương thích dữ liệu cũ; API không cho tạo mới hoặc cập nhật Product không có Season. Product có giá chung cho mọi size; giá không đặt ở ProductVariant. Product ACTIVE được hiển thị; Product INACTIVE bị ẩn và không được thêm vào Cart hoặc Checkout. Product chỉ được xóa cứng khi chưa từng được OrderItem tham chiếu và không tồn tại InventoryAdjustment thuộc bất kỳ Variant nào của Product; nếu không, Admin phải chuyển Product sang INACTIVE. Khi xóa cứng hợp lệ, Backend xóa các CartItem đang tham chiếu Variant của Product trong cùng transaction trước khi xóa Product để đáp ứng FK CartItem.variantId ON DELETE RESTRICT; Guest Cart trên Frontend không thể được xóa từ Backend và dòng cũ sẽ bị bỏ qua ở lần sync tiếp theo.

### 3.2. Category, Team, Season

Category chỉ có hai giá trị nghiệp vụ `CLB` và `ĐTQG`; Backend từ chối tạo/đổi tên sang giá trị khác. Team có các thuộc tính:
- `id`: PK.
- `name`: tên, bắt buộc.
- `normalizedName`: tên chuẩn hóa do Backend sinh từ `name`, bắt buộc và UNIQUE.
- `teamType`: ENUM `CLUB` hoặc `NATIONAL`.
- `description`: mô tả, tùy chọn.
- `status`: ENUM ACTIVE/INACTIVE.
- `createdAt`, `updatedAt`.

Backend chuẩn hóa `normalizedName` bằng cách chuẩn hóa Unicode NFD, bỏ các combining mark, ánh xạ `đ/Đ` thành `d`, chuyển thành chữ thường, loại bỏ khoảng trắng đầu/cuối và gộp các khoảng trắng liên tiếp thành một dấu cách. Tên gốc `name` không bị thay đổi; Client không được gửi hoặc quyết định `normalizedName`. Vì Category và Team là hai bảng riêng, giá trị chuẩn hóa chỉ cần duy nhất trong từng bảng.

Season có các thuộc tính:
- `id`: PK.
- `name`: do Backend tự sinh; mùa CLB theo `YYYY/YY`, mùa đội tuyển theo `YYYY`.
- `seasonType`: ENUM `CLUB` hoặc `NATIONAL`.
- `description`: mô tả, tùy chọn.
- `startYear`, `endYear`: số nguyên; CLB phải là hai năm liên tiếp, đội tuyển dùng cùng một năm.
- `status`: ENUM ACTIVE/INACTIVE.
- `createdAt`, `updatedAt`.

Không xóa cứng Category/Team/Season khi còn Product tham chiếu. Khi chuyển INACTIVE, Product hiện tại vẫn giữ liên kết và không tự động bị ẩn. Không tạo Product mới hoặc chuyển Product sang phân loại INACTIVE.

### 3.3. ProductVariant

| Thuộc tính | Ý nghĩa / quy tắc |
|---|---|
| id | PK |
| productId | FK → Product.id, NOT NULL |
| size | Chỉ nhận `S`, `M`, `L`, `XL`, `XXL`; mỗi Product tối đa 5 size. |
| stockQuantity | Tồn kho, mặc định 0, không âm |
| status | ENUM ACTIVE/INACTIVE, mặc định ACTIVE |
| createdAt, updatedAt | Thời điểm tạo/cập nhật |

UNIQUE `(productId, size)`. Ngưỡng tồn kho thấp dùng chung từ `SystemConfiguration.low_stock_threshold` (mặc định 5). Variant INACTIVE không được thêm vào Cart; nếu đã có trong Cart thì giữ lại kèm cảnh báo và chặn Checkout. Không tái kích hoạt Variant nếu Product đang INACTIVE. Không xóa cứng Variant đang được Order, CartItem hoặc InventoryAdjustment tham chiếu.

### 3.4. ProductImage

| Thuộc tính | Ý nghĩa / quy tắc |
|---|---|
| id | PK |
| productId | FK → Product.id, NOT NULL |
| imageUrl | Đường dẫn ảnh |
| isPrimary | Ảnh chính hay không |
| displayOrder | Thứ tự hiển thị, số nguyên không âm, bắt đầu từ 0 |
| embeddingStatus | ENUM PENDING, PROCESSING, SUCCESS, FAILED |
| pendingImageUrl | URL ảnh thay thế đang chờ embedding thành công, NULL nếu không có tác vụ thay ảnh |
| pendingIsPrimary | Ý định đặt ảnh làm ảnh chính sau khi embedding thành công; NULL nếu không có |
| createdAt | Thời điểm tạo |

Mỗi Product phải có ít nhất một ảnh và tối đa một ảnh chính. Khi xóa ảnh chính, phải chọn ảnh SUCCESS khác làm ảnh chính trước khi xóa. Khi thêm ảnh mới, embeddingStatus bắt đầu PENDING và xử lý bất đồng bộ; ảnh mới chỉ trở thành ảnh chính sau embedding SUCCESS. Nếu Admin chọn ảnh mới hoặc ảnh replacement làm ảnh chính, pendingIsPrimary lưu ý định bền vững qua restart; SUCCESS chuyển primary trong transaction rồi xóa cờ, còn FAILED/recovery xóa cờ và giữ primary hiện hành. Khi thay ảnh hiện tại, lưu URL ảnh mới vào pendingImageUrl; giữ imageUrl, embedding và embeddingStatus hiện tại cho đến khi embedding mới SUCCESS. Khi thành công, Backend hoán đổi pendingImageUrl vào imageUrl và cập nhật embedding trong transaction; khi FAILED, xóa pendingImageUrl và giữ nguyên ảnh/embedding cũ. Ảnh được sắp xếp theo displayOrder tăng dần; Backend gán thứ tự và xử lý reorder trong transaction.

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

Đây là sổ ghi nhận duy nhất cho mọi thay đổi tồn kho thực tế. MANUAL yêu cầu adminId và orderId NULL. Khi tạo bản ghi từ nguồn phát sinh của Order, orderId bắt buộc có giá trị và adminId phải NULL. Nếu Order sau đó bị xóa hợp lệ, FK order_id ON DELETE SET NULL chuyển orderId thành NULL nhưng vẫn giữ bản ghi InventoryAdjustment để bảo toàn lịch sử kho. Bản ghi bất biến; không có reason hoặc snapshot sản phẩm. Việc thay đổi stockQuantity và tạo InventoryAdjustment phải cùng transaction.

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

### 4.3. CartSyncRequest

| Thuộc tính | Ý nghĩa / quy tắc |
|---|---|
| id | PK |
| customerId | FK → Account.id, NOT NULL |
| idempotencyKey | Khóa idempotency do Client gửi, NOT NULL |
| requestHash | Hash payload đã chuẩn hóa, NOT NULL |
| responseSnapshot | JSON snapshot kết quả đồng bộ đã trả về, NOT NULL |
| createdAt | Thời điểm tạo |

UNIQUE `(customerId, idempotencyKey)`. Cùng khóa và cùng requestHash trả responseSnapshot đã lưu, không merge lần hai; cùng khóa nhưng payload khác trả 409. Cập nhật Cart, tạo CartSyncRequest và lưu responseSnapshot trong cùng transaction. Transaction lỗi không tạo bản ghi thành công. Không TTL; bản ghi được giữ đến khi Customer bị xóa, khi đó CASCADE.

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
- `idempotencyKey`: NOT NULL; `requestHash`: NOT NULL.
- UNIQUE `(customerId, idempotencyKey)`; cùng Customer/key/hash trả Order hiện có, cùng Customer/key nhưng hash khác trả 409.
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
- `usageLimit`, `usedCount`.
- `status`, `createdAt`, `updatedAt`.

Ràng buộc nghiệp vụ: discountValue > 0; minOrderAmount ≥ 0; maxDiscountAmount > 0 nếu có; usageLimit > 0 nếu có; usedCount ≥ 0 và không vượt usageLimit; endAt > startAt. Chỉ áp dụng giới hạn tổng lượt dùng, không giới hạn theo Customer. usedCount chỉ tăng khi tạo Order thành công và được khôi phục đúng một lần khi Order bị hủy/từ chối hợp lệ. Tối đa một Coupon/Order; giảm trên subtotal, không giảm shippingFee. MVP không có giá sale/chương trình khuyến mại trực tiếp trên Product; không tạo CouponUsage.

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
| embedding | VECTOR(512), NULL nếu chưa có embedding thành công |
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

Mỗi lần xử lý/retry tạo bản ghi mới. PROCESSING yêu cầu completedAt và errorMessage NULL; SUCCESS yêu cầu completedAt NOT NULL, errorMessage NULL; FAILED yêu cầu completedAt và errorMessage NOT NULL. completedAt không trước startedAt. Khi service khởi động lại, tác vụ PROCESSING bị treo được đánh dấu FAILED. Không tự retry; Admin retry thủ công. ProductImage.embeddingStatus mô tả trạng thái ảnh hiện hành, không bị đổi khỏi SUCCESS trong lúc ảnh thay thế đang xử lý. pendingImageUrl lưu ảnh ứng viên bền vững qua restart; kết quả SUCCESS mới hoán đổi ảnh/embedding; FAILED xóa pendingImageUrl và giữ ảnh/embedding cũ. Xóa ProductImage thì xóa embedding/history, xóa ảnh ứng viên và vô hiệu hóa tác vụ đang chạy để kết quả đến muộn không thể tạo lại dữ liệu.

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
- DAILY_PRODUCT_SALES: tăng số lượng sản phẩm trong Order khi Order chuyển sang DELIVERED, ghi theo ngày giao thành công.
- DAILY_REVENUE: cập nhật khi Order chuyển sang DELIVERED, theo ngày chuyển sang DELIVERED; giá trị dựa trên Order.totalAmount.
- Cập nhật phải idempotent và nằm cùng transaction với sự kiện nghiệp vụ tương ứng.
- Thống kê tháng/năm tổng hợp từ thống kê ngày; không cần Scheduler nửa đêm.
- Revenue là giá trị đơn đã giao, không đồng nghĩa tiền COD đã thu thực tế; CODPayment theo dõi việc thu tiền riêng.

## 9. Các quyết định không tạo thực thể riêng

Không tạo các thực thể sau trong MVP:
- CustomerProfile, Admin, Role, Guest, Session.
- CouponUsage.
- Không tạo thực thể `StockMovement` riêng; `InventoryAdjustment` là thực thể duy nhất lưu lịch sử biến động tồn kho.
- Supplier, PurchaseOrder, GoodsReceipt, StockReservation.
- EmbeddingTask, EmbeddingVersion, AIStatistics.
- SecurityLog, TechnicalLog.
- Dashboard hoặc bảng thống kê trạng thái đơn riêng.

Các nội dung này hoặc là cơ chế kỹ thuật, hoặc được xử lý bằng thực thể hiện có/Backend, hoặc nằm ngoài phạm vi MVP.


---

# Phụ lục A – Đặc tả Physical ERD (Step 2.4)

## A.1. Quy ước PostgreSQL

- Database: PostgreSQL; định danh PK dùng UUID.
- Tên bảng và cột: snake_case; Prisma field dùng camelCase và ánh xạ bằng `@map`/ `@@map`.
- Thời gian: `TIMESTAMPTZ(3)`; ngày thống kê dùng `DATE`.
- Tiền VND: `INTEGER` cho giá/đơn giá sản phẩm; `BIGINT` cho tổng tiền Order, số tiền thanh toán và metric.
- Mô tả/nội dung dài: `TEXT`; dữ liệu snapshot có độ dài theo trường tương ứng.
- JSON cấu hình: `JSONB`.
- Vector CLIP: `VECTOR(512)`, dùng extension `vector`.
- Các cột thời gian tạo dùng `DEFAULT CURRENT_TIMESTAMP`; trường cập nhật do Prisma `@updatedAt` quản lý. Nếu có thao tác ghi SQL trực tiếp ngoài Prisma thì cần cơ chế cập nhật tương ứng.
- Email được Backend chuẩn hóa lowercase trước khi ghi; không dùng CITEXT.

## A.2. Kiểu dữ liệu, NULL/NOT NULL và DEFAULT theo 24 thực thể

Quy ước: mọi `id` là `UUID PRIMARY KEY NOT NULL`; các trường FK được ghi rõ NULL/NOT NULL. Trường thời gian tạo dùng `TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP`; trường cập nhật dùng `TIMESTAMPTZ(3) NOT NULL` do Prisma `@updatedAt` quản lý, trừ khi ghi khác. Không tự đặt DEFAULT cho ENUM nghiệp vụ nếu không được nêu.

| Thực thể | Cột Physical, kiểu dữ liệu và NULL/DEFAULT |
|---|---|
| Account | `full_name VARCHAR(100) NOT NULL`; `email VARCHAR(254) NOT NULL UNIQUE`; `password_hash VARCHAR(255) NOT NULL`; `phone VARCHAR(15) NULL`; `role AccountRole NOT NULL`; `status AccountStatus NOT NULL DEFAULT 'ACTIVE'`; `created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP`; `updated_at TIMESTAMPTZ(3) NOT NULL @updatedAt` |
| Address | `customer_id UUID NOT NULL FK`; `recipient_name VARCHAR(100) NOT NULL`; `recipient_phone VARCHAR(15) NOT NULL`; `province VARCHAR(100) NOT NULL`; `ward VARCHAR(100) NOT NULL`; `detail_address VARCHAR(255) NOT NULL`; `is_default BOOLEAN NOT NULL DEFAULT FALSE`; created/updated timestamps theo quy ước |
| Product | `product_code VARCHAR(20) NOT NULL UNIQUE`; `name VARCHAR(200) NOT NULL`; `description TEXT NULL`; `category_id UUID NOT NULL FK`; `team_id UUID NOT NULL FK`; `season_id UUID NULL FK`; `shirt_type VARCHAR(30) NOT NULL`; `price INTEGER NOT NULL`; `status ProductStatus NOT NULL`; created/updated timestamps theo quy ước |
| Category | `name VARCHAR(100) NOT NULL`; `normalized_name TEXT NOT NULL UNIQUE`; `description TEXT NULL`; `status CatalogStatus NOT NULL`; created/updated timestamps theo quy ước |
| Team | `name VARCHAR(100) NOT NULL`; `normalized_name TEXT NOT NULL UNIQUE`; `team_type team_type NOT NULL DEFAULT 'CLUB'`; `description TEXT NULL`; `status CatalogStatus NOT NULL`; created/updated timestamps theo quy ước |
| Season | `name VARCHAR(100) NOT NULL`; `season_type season_type NOT NULL DEFAULT 'CLUB'`; `description TEXT NULL`; `start_year INTEGER NOT NULL`; `end_year INTEGER NOT NULL`; `status CatalogStatus NOT NULL`; created/updated timestamps theo quy ước |
| ProductVariant | `product_id UUID NOT NULL FK`; `size VARCHAR(10) NOT NULL` (API whitelist S/M/L/XL/XXL); `stock_quantity INTEGER NOT NULL DEFAULT 0`; `status VariantStatus NOT NULL DEFAULT 'ACTIVE'`; created/updated timestamps theo quy ước |
| ProductImage | `product_id UUID NOT NULL FK`; `image_url VARCHAR(2048) NOT NULL`; `pending_image_url VARCHAR(2048) NULL`; `pending_is_primary BOOLEAN NULL`; `is_primary BOOLEAN NOT NULL DEFAULT FALSE`; `display_order INTEGER NOT NULL DEFAULT 0`; `embedding_status EmbeddingStatus NOT NULL`; `created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP`; không có updated_at |
| InventoryAdjustment | `variant_id UUID NOT NULL FK`; `admin_id UUID NULL FK`; `order_id UUID NULL FK`; `source_type InventoryAdjustmentSource NOT NULL`; `quantity_before INTEGER NOT NULL`; `quantity_after INTEGER NOT NULL`; `created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP` |
| Cart | `customer_id UUID NOT NULL UNIQUE FK`; `created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP`; `updated_at TIMESTAMPTZ(3) NOT NULL @updatedAt` |
| CartItem | `cart_id UUID NOT NULL FK`; `variant_id UUID NOT NULL FK`; `quantity INTEGER NOT NULL`; created/updated timestamps theo quy ước |
| Order | `order_code VARCHAR(30) NOT NULL UNIQUE`; `customer_id UUID NOT NULL FK`; `source_address_id UUID NULL FK`; `status OrderStatus NOT NULL`; `payment_method PaymentMethod NOT NULL`; `payment_status PaymentStatus NOT NULL`; `subtotal BIGINT NOT NULL`; `discount_amount BIGINT NOT NULL`; `shipping_fee BIGINT NOT NULL`; `total_amount BIGINT NOT NULL`; `coupon_id UUID NULL FK`; `coupon_code_snapshot VARCHAR(50) NULL`; `recipient_name_snapshot VARCHAR(100) NOT NULL`; `recipient_phone_snapshot VARCHAR(15) NOT NULL`; `province_snapshot VARCHAR(100) NOT NULL`; `ward_snapshot VARCHAR(100) NOT NULL`; `detail_address_snapshot VARCHAR(255) NOT NULL`; `idempotency_key VARCHAR(100) NOT NULL`; `request_hash CHAR(64) NOT NULL`; created/updated timestamps theo quy ước |
| OrderItem | `order_id UUID NOT NULL FK`; `product_id UUID NOT NULL FK`; `variant_id UUID NOT NULL FK`; `product_code_snapshot VARCHAR(20) NOT NULL`; `product_name_snapshot VARCHAR(200) NOT NULL`; `shirt_type_snapshot VARCHAR(30) NOT NULL`; `size_snapshot VARCHAR(10) NOT NULL`; `unit_price INTEGER NOT NULL`; `quantity INTEGER NOT NULL`; `line_total BIGINT NOT NULL` |
| OrderStatusHistory | `order_id UUID NOT NULL FK`; `old_status OrderStatus NULL`; `new_status OrderStatus NOT NULL`; `changed_by_account_id UUID NULL FK`; `changed_by_name_snapshot VARCHAR(100) NOT NULL`; `reason TEXT NULL`; `created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP` |
| DeliveryFailure | `order_id UUID NOT NULL FK`; `admin_id UUID NOT NULL FK`; `reason TEXT NOT NULL`; `attempted_at TIMESTAMPTZ(3) NOT NULL` |
| CODPayment | `order_id UUID NOT NULL UNIQUE FK`; `amount BIGINT NOT NULL`; `confirmed_by_admin_id UUID NOT NULL FK`; `paid_at TIMESTAMPTZ(3) NOT NULL` |
| Coupon | `code VARCHAR(50) NOT NULL UNIQUE`; `description TEXT NULL`; `discount_type DiscountType NOT NULL`; `discount_value BIGINT NOT NULL`; `min_order_amount BIGINT NOT NULL DEFAULT 0`; `max_discount_amount BIGINT NULL`; `start_at TIMESTAMPTZ(3) NOT NULL`; `end_at TIMESTAMPTZ(3) NOT NULL`; `usage_limit INTEGER NULL`; `used_count INTEGER NOT NULL DEFAULT 0`; `status CouponStatus NOT NULL`; created/updated timestamps theo quy ước |
| Notification | `recipient_account_id UUID NOT NULL FK`; `recipient_role AccountRole NOT NULL`; `type VARCHAR(50) NOT NULL`; `title VARCHAR(200) NOT NULL`; `content TEXT NOT NULL`; `is_read BOOLEAN NOT NULL DEFAULT FALSE`; `related_entity_type VARCHAR(50) NULL`; `related_entity_id UUID NULL`; `event_key VARCHAR(150) NOT NULL`; `created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP`; `read_at TIMESTAMPTZ(3) NULL` |
| AuditLog | `actor_account_id UUID NULL FK`; `actor_name_snapshot VARCHAR(100) NOT NULL`; `action VARCHAR(100) NOT NULL`; `entity_type VARCHAR(50) NOT NULL`; `entity_id UUID NULL`; `entity_label_snapshot VARCHAR(200) NULL`; `result AuditResult NOT NULL`; `old_data JSONB NULL`; `new_data JSONB NULL`; `metadata JSONB NULL`; `reason TEXT NULL`; `created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP` |
| ProductImageEmbedding | `product_image_id UUID NOT NULL UNIQUE FK`; `embedding VECTOR(512) NULL`; `model_name VARCHAR(100) NULL`; `updated_at TIMESTAMPTZ(3) NOT NULL @updatedAt` |
| EmbeddingHistory | `product_image_id UUID NOT NULL FK`; `triggered_by_admin_id UUID NULL FK`; `source EmbeddingSource NOT NULL`; `status EmbeddingHistoryStatus NOT NULL`; `started_at TIMESTAMPTZ(3) NOT NULL`; `completed_at TIMESTAMPTZ(3) NULL`; `error_message TEXT NULL` |
| SystemConfiguration | `config_key VARCHAR(100) NOT NULL UNIQUE`; `config_value JSONB NOT NULL`; `description TEXT NULL`; `updated_by_admin_id UUID NULL FK`; `updated_at TIMESTAMPTZ(3) NOT NULL @updatedAt` |
| BusinessStatistic | `statistic_date DATE NOT NULL`; `metric_type StatisticMetricType NOT NULL`; `dimension_type StatisticDimensionType NOT NULL`; `dimension_key VARCHAR(100) NOT NULL`; `dimension_label_snapshot VARCHAR(200) NOT NULL`; `metric_value BIGINT NOT NULL`; `created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP`; `updated_at TIMESTAMPTZ(3) NOT NULL @updatedAt` |
| CartSyncRequest | `customer_id UUID NOT NULL FK`; `idempotency_key VARCHAR(100) NOT NULL`; `request_hash CHAR(64) NOT NULL`; `response_snapshot JSONB NOT NULL`; `created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP` |

Ghi chú:
- Tất cả 24 thực thể có `id UUID PRIMARY KEY NOT NULL`.
- CartItem có `created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP` và `updated_at TIMESTAMPTZ(3) NOT NULL @updatedAt`.
- OrderItem không có created_at/updated_at trong mô hình đã chốt; không tự bổ sung.
- ProductCode và OrderCode được Backend tự sinh; giới hạn lưu trữ hiện tại lần lượt VARCHAR(20) và VARCHAR(30). ProductCode dùng Sequence riêng theo format SP- + 6 chữ số; OrderCode dùng Sequence riêng theo format DH- + 6 chữ số.
- Các DEFAULT trạng thái chỉ áp dụng đúng những cột đã nêu; status của Product, Catalog, Order, Payment, Coupon và các ENUM còn lại do Backend truyền khi tạo.

## A.3. PostgreSQL ENUM

- `AccountRole`: ADMIN, CUSTOMER.
- `AccountStatus`: ACTIVE, LOCKED.
- `CatalogStatus`: ACTIVE, INACTIVE.
- `ProductStatus`: ACTIVE, INACTIVE.
- `VariantStatus`: ACTIVE, INACTIVE.
- `EmbeddingStatus`: PENDING, PROCESSING, SUCCESS, FAILED.
- `InventoryAdjustmentSource`: MANUAL, ORDER_CREATED, ORDER_CANCELLED, ORDER_REJECTED, DELIVERY_FAILURE_CANCELLED.
- `OrderStatus`: PENDING_CONFIRMATION, CONFIRMED, REJECTED, CANCELLED, SHIPPING, DELIVERED.
- `PaymentMethod`: COD.
- `PaymentStatus`: UNPAID, PAID.
- `DiscountType`: PERCENTAGE, FIXED_AMOUNT.
- `CouponStatus`: ACTIVE, INACTIVE.
- `AuditResult`: SUCCESS, FAILURE, DENIED.
- `EmbeddingSource`: IMAGE_CREATED, IMAGE_REPLACED, ADMIN_RETRY.
- `EmbeddingHistoryStatus`: PROCESSING, SUCCESS, FAILED.
- `StatisticMetricType`: DAILY_REVENUE, DAILY_ORDER_COUNT, DAILY_PRODUCT_SALES.
- `StatisticDimensionType`: ALL, PRODUCT.
- Notification tái sử dụng `AccountRole`; `shirt_type` giữ VARCHAR(30), API chỉ chấp nhận `HOME`, `AWAY`, `THIRD`; `shirt_type_snapshot` lưu giá trị tại thời điểm đặt hàng.

## A.4. UNIQUE, CHECK và partial unique index

### UNIQUE

- Account(email); Product(product_code); ProductVariant(product_id, size).
- Product(team_id, season_id, shirt_type) cho các Product có season_id; Product mới qua API luôn phải có Season.
- Season(season_type, name).
- Category(normalized_name) với hai tên CLB/ĐTQG; Team(normalized_name).
- Cart(customer_id); CartItem(cart_id, variant_id).
- Order(order_code); Order(customer_id, idempotency_key); CartSyncRequest(customer_id, idempotency_key); CODPayment(order_id); Coupon(code).
- Notification(recipient_account_id, event_key).
- ProductImageEmbedding(product_image_id); SystemConfiguration(config_key).
- ProductVariant (id, product_id) để làm đích cho Composite FK của OrderItem (chi tiết tại A.7).
- BusinessStatistic(statistic_date, metric_type, dimension_type, dimension_key).

### Partial unique index

```sql
CREATE UNIQUE INDEX uq_addresses_one_default_per_customer
ON addresses (customer_id) WHERE is_default = TRUE;

CREATE UNIQUE INDEX uq_product_images_one_primary
ON product_images (product_id) WHERE is_primary = TRUE;

CREATE UNIQUE INDEX uq_product_images_one_pending_primary
ON product_images (product_id) WHERE pending_is_primary = TRUE;

CREATE UNIQUE INDEX uq_embedding_history_one_processing
ON embedding_history (product_image_id) WHERE status = 'PROCESSING';
```

### CHECK

- Product: `price >= 0`; `shirt_type IN ('HOME', 'AWAY', 'THIRD')`.
- Season format được kiểm tra ở Backend: CLB dùng hai năm liên tiếp và tên `YYYY/YY`; đội tuyển dùng cùng một năm và tên `YYYY`.
- ProductVariant: `stock_quantity >= 0`; API chỉ chấp nhận size `S`, `M`, `L`, `XL`, `XXL`.
- ProductImage: `display_order >= 0`; `pending_is_primary` chỉ được dùng cho ảnh mới PENDING/PROCESSING hoặc replacement có `pending_image_url`.
- CartItem: `quantity > 0`.
- InventoryAdjustment: `quantity_before >= 0`, `quantity_after >= 0`, hai giá trị phải khác nhau; MANUAL yêu cầu admin_id NOT NULL và order_id NULL; nguồn khác yêu cầu admin_id NULL.
- Order: subtotal, discount_amount, shipping_fee không âm; discount_amount không vượt subtotal; total_amount = subtotal - discount_amount + shipping_fee.
- OrderItem: unit_price, line_total không âm; quantity > 0; line_total = unit_price::BIGINT * quantity.
- Coupon: discount_value > 0; min_order_amount >= 0; max_discount_amount NULL hoặc > 0; usage_limit NULL hoặc > 0; used_count >= 0 và không vượt usage_limit nếu có; end_at > start_at.
- CODPayment: amount >= 0.
- Notification: `(is_read = FALSE AND read_at IS NULL) OR (is_read = TRUE AND read_at IS NOT NULL)`.
- Order: `payment_status = 'UNPAID' OR (payment_status = 'PAID' AND status = 'DELIVERED')`.
- ProductImage: `pending_image_url` chỉ có giá trị trong lúc thao tác thay ảnh đang PROCESSING; mỗi Product tối đa một thao tác thay ảnh.
- CartSyncRequest: response_snapshot bắt buộc; request_hash là SHA-256 payload đã chuẩn hóa.
- ProductImageEmbedding: embedding và model_name cùng NULL hoặc cùng NOT NULL.
- EmbeddingHistory: PROCESSING yêu cầu completed_at/error_message NULL; SUCCESS yêu cầu completed_at NOT NULL và error_message NULL; FAILED yêu cầu completed_at/error_message NOT NULL; completed_at >= started_at nếu có.
- BusinessStatistic: metric_value >= 0.

Các giới hạn tối thiểu/tối đa liên bảng như Product phải có ít nhất một Variant/Image, Order có ít nhất một OrderItem, Customer tối đa 5 Address và Order tối đa 3 DeliveryFailure được Backend bảo đảm bằng transaction/locking; không giả lập bằng CHECK liên bảng.

## A.5. ON DELETE

| FK | ON DELETE |
|---|---|
| Address.customer_id → Account | CASCADE |
| Product.category_id / team_id / season_id → catalog | RESTRICT |
| ProductVariant.product_id → Product | CASCADE |
| ProductImage.product_id → Product | CASCADE |
| InventoryAdjustment.variant_id → ProductVariant | RESTRICT |
| InventoryAdjustment.admin_id → Account | RESTRICT |
| InventoryAdjustment.order_id → Order | SET NULL |
| Cart.customer_id → Account | CASCADE |
| CartSyncRequest.customer_id → Account | CASCADE |
| CartItem.cart_id → Cart | CASCADE |
| CartItem.variant_id → ProductVariant | RESTRICT |
| Order.customer_id → Account | CASCADE, chỉ sau khi Backend xác nhận điều kiện xóa Account |
| Order.source_address_id → Address | SET NULL |
| Order.coupon_id → Coupon | SET NULL |
| OrderItem.order_id → Order | CASCADE |
| OrderItem.product_id / variant_id → Product / ProductVariant | RESTRICT |
| OrderStatusHistory.order_id → Order | CASCADE |
| OrderStatusHistory.changed_by_account_id → Account | SET NULL |
| DeliveryFailure.order_id → Order | CASCADE |
| DeliveryFailure.admin_id → Account | RESTRICT |
| CODPayment.order_id → Order | CASCADE |
| CODPayment.confirmed_by_admin_id → Account | RESTRICT |
| Notification.recipient_account_id → Account | CASCADE; Customer được xóa hợp lệ thì Notification Customer bị xóa; Admin không hard-delete trong MVP, chỉ LOCKED nên Notification Admin được giữ |
| AuditLog.actor_account_id → Account | SET NULL |
| ProductImageEmbedding.product_image_id → ProductImage | CASCADE |
| EmbeddingHistory.product_image_id → ProductImage | CASCADE |
| EmbeddingHistory.triggered_by_admin_id → Account | SET NULL |
| SystemConfiguration.updated_by_admin_id → Account | RESTRICT |

Các FK không nêu trong bảng không có nghiệp vụ thay đổi khóa chính; giữ mặc định PostgreSQL `NO ACTION` cho ON UPDATE. Không có nhu cầu ON UPDATE CASCADE vì UUID PK không được thay đổi.

## A.6. Index

Các index dưới đây được chọn theo truy vấn MVP; không mặc định tạo index cho mọi FK. UNIQUE/Partial Unique Index đã liệt kê ở A.4 đồng thời phục vụ các truy vấn có tiền tố phù hợp.

- Address: index `customer_id`; partial unique index một địa chỉ mặc định/Customer.
- Product: index `category_id`, `team_id`, `season_id`, `status`.
- ProductVariant: UNIQUE `(product_id, size)` đã hỗ trợ truy vấn theo `product_id`; không tạo index riêng trùng lặp.
- ProductImage: index `product_id`; partial unique index ảnh chính/Product không thay thế index này.
- InventoryAdjustment: index `(variant_id, created_at DESC)`.
- Cart: UNIQUE `customer_id`; CartItem UNIQUE `(cart_id, variant_id)` đã hỗ trợ truy vấn theo `cart_id`, không tạo index riêng trùng lặp.
- CartSyncRequest: UNIQUE `(customer_id, idempotency_key)`; index `(customer_id, created_at DESC)` phục vụ truy vấn theo Customer.
- Order: index `(customer_id, created_at DESC)` phục vụ lịch sử đơn của Customer; index `(status, created_at DESC)` phục vụ danh sách đơn theo trạng thái cho Admin. Hai index kết hợp này thay cho index đơn lẻ tương ứng.
- OrderItem: index `order_id`.
- OrderStatusHistory: index `(order_id, created_at DESC)`.
- DeliveryFailure: index `order_id`.
- Coupon: index `status`; UNIQUE `code` đã có index riêng.
- Notification: index `(recipient_account_id, created_at DESC)`; UNIQUE `(recipient_account_id, event_key)` chống trùng sự kiện.
- AuditLog: index `created_at DESC`, `(actor_account_id, created_at DESC)`, `(entity_type, entity_id)`.
- ProductImageEmbedding: HNSW cosine index trên embedding không NULL.
- EmbeddingHistory: index `(product_image_id, started_at DESC)`; partial unique index một tác vụ PROCESSING/ảnh.
- BusinessStatistic: index `(metric_type, statistic_date)`.

SQL cho index thông báo:

```sql
CREATE INDEX idx_notifications_recipient_created
ON notifications (recipient_account_id, created_at DESC);
```

SQL cho pgvector:

```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE INDEX idx_product_image_embeddings_vector
ON product_image_embeddings
USING hnsw (embedding vector_cosine_ops)
WHERE embedding IS NOT NULL;
```

Không tạo thêm index chỉ vì một cột là FK; chỉ bổ sung khi truy vấn thực tế hoặc kiểm thử hiệu năng chứng minh cần thiết.

## A.7. Composite FK bảo đảm OrderItem nhất quán Product–Variant

ProductVariant cần có UNIQUE `(id, product_id)`. OrderItem dùng FK kép:

```sql
ALTER TABLE product_variants
ADD CONSTRAINT uq_product_variants_id_product
UNIQUE (id, product_id);

ALTER TABLE order_items
ADD CONSTRAINT fk_order_items_variant_product
FOREIGN KEY (variant_id, product_id)
REFERENCES product_variants (id, product_id)
ON DELETE RESTRICT;
```

Giữ các FK riêng đến Product và ProductVariant nếu được khai báo trong Prisma; composite FK là lớp bảo vệ bổ sung. Phần constraint có thể cần SQL migration riêng.

## A.8. Các xử lý bắt buộc ở Backend

- Chỉ Customer sở hữu Address và Cart; các FK Admin phải tham chiếu Account role ADMIN, đồng thời kiểm tra trạng thái ACTIVE khi thực hiện thao tác. Admin không hard-delete trong MVP, chỉ chuyển LOCKED.
- Giới hạn 5 Address/Customer, tối thiểu một ProductVariant/ProductImage, tối thiểu một OrderItem/Order và tối đa 3 DeliveryFailure/Order được kiểm soát bằng transaction/locking.
- Notification.recipient_role phải khớp Account.role; quyền đọc/sửa phải kiểm tra chủ sở hữu. Notification dùng FK ON DELETE CASCADE; Customer được xóa hợp lệ thì thông báo của Customer bị xóa, còn Admin không hard-delete nên thông báo Admin được giữ.
- ProductImage chỉ có một tác vụ embedding PROCESSING; kết quả AI đến muộn không được ghi lại dữ liệu đã xóa.
- Stock và InventoryAdjustment phải cập nhật cùng transaction; khóa hàng hoặc conditional update để chống tồn kho âm.
- Coupon.used_count cập nhật/khôi phục đúng một lần trong transaction.
- Order snapshot và tổng tiền được Backend tính; CODPayment chỉ tạo sau DELIVERED, amount = Order.total_amount.
- BusinessStatistic cập nhật idempotent; doanh thu ghi nhận khi Order DELIVERED.
- Account chỉ được xóa khi không còn Order PENDING_CONFIRMATION, CONFIRMED hoặc SHIPPING; dữ liệu thống kê tổng hợp phải tồn tại độc lập.

## A.9. Ghi chú triển khai

Phiên bản Prisma cụ thể sẽ được khóa khi thiết lập môi trường ở Giai đoạn 3; không làm thay đổi mô hình dữ liệu hoặc hợp đồng API đã thiết kế.

Các quyết định ProductCode/OrderCode đã được chốt tại API Design: PostgreSQL Sequence riêng, định dạng SP- + 6 chữ số và DH- + 6 chữ số. Embedding dùng OpenAI CLIP pretrained ViT-B/32, vector 512 chiều. Các cấu trúc PostgreSQL bổ sung (CHECK, partial unique index, composite FK, Sequence, pgvector/HNSW) được quản lý bằng SQL migration trong Prisma Migrate. Đây là quyết định kỹ thuật triển khai, không tạo Entity nghiệp vụ mới.


## A.10. Quy ước kỹ thuật bổ sung cho Physical Schema

- Product.product_code được sinh từ PostgreSQL Sequence riêng, định dạng SP- + 6 chữ số; Order.order_code dùng Sequence riêng, định dạng DH- + 6 chữ số. Hai cột tiếp tục có UNIQUE constraint; Sequence có thể có khoảng trống và không tái sử dụng mã đã cấp.
- ProductImageEmbedding.embedding sử dụng pgvector vector(512), tương ứng OpenAI CLIP pretrained ViT-B/32. Ảnh sản phẩm và ảnh truy vấn phải dùng cùng model/version để bảo đảm không trộn vector khác không gian.
- Extension vector, cột vector(512), HNSW cosine index, CHECK constraint, partial unique index, composite FK và Sequence được tạo/quản lý bằng SQL migration trong Prisma Migrate. Prisma vẫn là ORM chính; raw SQL chỉ dùng cho truy vấn đặc thù pgvector hoặc cấu trúc không được Prisma biểu diễn, luôn tham số hóa an toàn.
- Session store PostgreSQL là bảng kỹ thuật của express-session, không phải Entity nghiệp vụ và không thêm vào ERD Logic/Physical ERD nghiệp vụ.
