# Use Case – NNKB Football Shop

## 1. Actors

| Actor | Mô tả |
|---|---|
| Guest | Người truy cập chưa đăng nhập; không phải Role trong database. |
| Customer | Khách hàng đã đăng ký và đăng nhập; Role `Customer`. |
| Admin | Quản trị viên; Role `Admin`. |

Hệ thống chỉ lưu hai Role trong database: `Admin` và `Customer`.

## 2. Danh sách Use Cases

### 2.1. Guest

| Mã | Use Case | Mô tả |
|---|---|---|
| UC-G01 | Browse Products | Xem danh sách sản phẩm. |
| UC-G02 | View Product Detail | Xem chi tiết sản phẩm. |
| UC-G03 | Search and Filter Products | Tìm kiếm và lọc sản phẩm. |
| UC-G04 | AI Visual Product Search | Tìm sản phẩm tương tự bằng hình ảnh. |
| UC-G05 | Manage Guest Cart | Thêm, xem, sửa, xóa sản phẩm trong giỏ tạm. |
| UC-G06 | Register | Đăng ký tài khoản Customer. |
| UC-G07 | Login | Đăng nhập. |

### 2.2. Customer

| Mã | Use Case | Mô tả |
|---|---|---|
| UC-C01 | Manage Profile | Quản lý thông tin cá nhân; chi tiết thuộc CUS-02. |
| UC-C02 | Manage Addresses | Quản lý địa chỉ giao hàng; thuộc CUS-02. |
| UC-C03 | Manage Cart | Quản lý giỏ hàng đã đăng nhập. |
| UC-C04 | Sync Guest Cart | Đồng bộ giỏ Guest sau khi đăng nhập/đăng ký. |
| UC-C05 | Apply Coupon | Áp dụng mã giảm giá hợp lệ. |
| UC-C06 | Place Order | Tạo đơn hàng. |
| UC-C07 | Select COD | Customer lựa chọn phương thức thanh toán khi nhận hàng (COD) trong quá trình đặt hàng. Hệ thống ghi nhận phương thức thanh toán và trạng thái thanh toán ban đầu là Chưa thanh toán. |
| UC-C08 | View My Orders | Xem danh sách đơn hàng của mình. |
| UC-C09 | View Order Detail | Xem chi tiết đơn hàng của mình. |
| UC-C10 | Track Order Status | Theo dõi trạng thái đơn hàng trong hệ thống. |
| UC-C11 | Cancel Order | Customer yêu cầu hủy đơn hàng khi đơn hàng đang ở trạng thái cho phép hủy theo quy tắc nghiệp vụ.|
| UC-C12 | Logout | Đăng xuất. |
| UC-C13 | Change Password | Đổi mật khẩu sau khi xác minh mật khẩu hiện tại. |

### 2.3. Admin

| Mã | Use Case | Mô tả |
|---|---|---|
| UC-A01 | Manage Products | Quản lý sản phẩm. |
| UC-A02 | Manage Categories | Quản lý danh mục. |
| UC-A03 | Manage Teams | Quản lý đội bóng. |
| UC-A04 | Manage Seasons | Quản lý mùa giải. |
| UC-A05 | Manage Product Images | Quản lý hình ảnh sản phẩm. |
| UC-A06 | Manage Product Variants | Quản lý biến thể và size. |
| UC-A07 | Manage Inventory | Quản lý tồn kho. |
| UC-A08 | View Stock Movements | Xem lịch sử biến động kho. |
| UC-A09 | Manage Orders | Xem danh sách đơn hàng, tìm kiếm, lọc và xem thông tin tổng quan đơn hàng. |
| UC-A10 | Update Order Status | Cập nhật trạng thái đơn hàng theo luồng hợp lệ. |
| UC-A11 | Record COD Collection | Ghi nhận thu tiền COD độc lập với trạng thái xử lý đơn hàng. |
| UC-A12 | Manage Coupons | Quản lý mã giảm giá. |
| UC-A13 | Manage Customers | Xem/tìm kiếm khách hàng và lịch sử mua hàng; không khóa/mở khóa tài khoản trong MVP. |
| UC-A14 | View Dashboard | Xem dashboard. |
| UC-A15 | Configure Shipping Fee | Cấu hình phí vận chuyển. |
| UC-A16 | Manage Admin Account | Quản lý tài khoản Admin của mình. |

## 3. Quan hệ và giới hạn Actor
- Guest có thể thực hiện UC-G01 đến UC-G07 theo điều kiện của từng chức năng.
- Guest phải đăng nhập trước khi hoàn tất UC-C06 Place Order.
- Khi Guest đăng nhập hoặc đăng ký, hệ thống thực hiện đồng bộ giỏ theo UC-C04.
- Customer chỉ được xem và quản lý dữ liệu tài khoản, địa chỉ, giỏ hàng và đơn hàng của chính mình.
- Admin không có chức năng đặt lại mật khẩu Customer hoặc khóa/mở khóa Customer trong MVP.
- AI Visual Product Search không xác minh hàng chính hãng.

## 4. Các Use Case cần đặc tả chi tiết ở Step 1.10
- UC-G05: Manage Guest Cart.
- UC-C04: Sync Guest Cart.
- UC-C06: Place Order.
- UC-C11: Cancel Order.
- UC-A01: Manage Products.
- UC-A07: Manage Inventory.
- UC-A09 và UC-A10: Quản lý và cập nhật trạng thái đơn hàng.
- UC-G04: AI Visual Product Search.
- UC-C13: Change Password (nếu cần đặc tả luồng bảo mật chi tiết).
- UC-A11: Record COD Collection.

Danh sách Use Case là danh sách tổng quan, có thể được bổ sung hoặc điều chỉnh khi phân tích chi tiết các bước tiếp theo.
