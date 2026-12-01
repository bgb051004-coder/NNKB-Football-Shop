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
| UC-C07 | View COD Payment Information | Vì COD là phương thức thanh toán duy nhất trong MVP, hệ thống thông báo phương thức COD và ghi nhận trạng thái thanh toán ban đầu là Chưa thanh toán; Customer không phải lựa chọn giữa nhiều phương thức thanh toán. |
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
- UC-A07: Manage Inventory.
- UC-A09 và UC-A10: Quản lý và cập nhật trạng thái đơn hàng.
- UC-G04: AI Visual Product Search.
- UC-C13: Change Password (nếu cần đặc tả luồng bảo mật chi tiết).
- UC-A11: Record COD Collection.

Danh sách Use Case là danh sách tổng quan, có thể được bổ sung hoặc điều chỉnh khi phân tích chi tiết các bước tiếp theo.

## 5. Use Case chi tiết

### UC-A01: Quản lý sản phẩm

| Thuộc tính | Nội dung |
|---|---|
| Mã Use Case | UC-A01 |
| Tên Use Case | Quản lý sản phẩm |
| Actor chính | Admin |
| Mục tiêu | Cho phép Admin quản lý thông tin và dữ liệu sản phẩm trong hệ thống. |
| Tiền điều kiện | Admin đã đăng nhập và có quyền quản lý sản phẩm. |
| Hậu điều kiện | Thông tin sản phẩm được hiển thị, tạo mới, cập nhật, sao chép, xóa hoặc nhập/xuất theo thao tác hợp lệ của Admin. |

**Luồng sự kiện chính:**

1. Admin truy cập trang quản lý sản phẩm.
2. Hệ thống hiển thị danh sách sản phẩm theo phân trang, mặc định 10 sản phẩm/trang.
3. Admin có thể chọn hiển thị 10 hoặc 15 sản phẩm/trang.
4. Admin lựa chọn một trong các chức năng quản lý sản phẩm:

- **Thêm mới:** Nhập thông tin sản phẩm, hệ thống kiểm tra dữ liệu và tự động sinh mã sản phẩm duy nhất khi tạo thành công.
- **Cập nhật:** Chỉnh sửa thông tin sản phẩm, không cho phép thay đổi mã sản phẩm.
- **Xem chi tiết:** Xem thông tin chung, giá, kích thước, tồn kho từng kích thước, hình ảnh, trạng thái và thời gian tạo/cập nhật.
- **Xóa:** Chọn một hoặc nhiều sản phẩm bằng checkbox và xác nhận thao tác.
- **Tìm kiếm:** Tìm theo mã sản phẩm, tên sản phẩm, đội bóng, mùa giải, danh mục và trạng thái.
- **Sao chép một sản phẩm:** Tạo sản phẩm mới từ thông tin và hình ảnh của sản phẩm gốc, sinh mã mới, tồn kho bằng 0 và mặc định trạng thái Ẩn.
- **Sao chép nhiều sản phẩm:** Tạo bản sao độc lập cho từng sản phẩm được chọn, áp dụng quy tắc sao chép tương tự.
- **Import/Export:** Nhập hoặc xuất dữ liệu sản phẩm bằng Excel (.xlsx), JSON (.json) và XML (.xml).
- **Cấu hình cột:** Cho phép ẩn/hiện cột, khôi phục cấu hình mặc định và lưu cấu hình cho lần truy cập tiếp theo.
- **Phím tắt:** Hỗ trợ các phím tắt CRUD và Import/Export theo quy định của hệ thống.

5. Hệ thống kiểm tra quyền và tính hợp lệ của dữ liệu trước khi thực hiện thao tác.
6. Hệ thống thông báo kết quả thực hiện cho Admin.

**Luồng thay thế và ngoại lệ:**

- **A1 – Dữ liệu không hợp lệ:** Hệ thống thông báo lỗi và không lưu dữ liệu không hợp lệ.
- **A2 – Xóa sản phẩm đã có trong đơn hàng:** Hệ thống không cho phép xóa để bảo toàn lịch sử giao dịch. Admin có thể chuyển sản phẩm sang trạng thái ngừng kinh doanh.
- **A3 – Sao chép nhiều sản phẩm:** Nếu một số sản phẩm không thể sao chép, hệ thống thông báo cụ thể các sản phẩm bị lỗi; các sản phẩm hợp lệ vẫn được xử lý.
- **A4 – Import có bản ghi lỗi:** Hệ thống xử lý độc lập từng bản ghi, lưu bản ghi hợp lệ và bỏ qua bản ghi không hợp lệ. Hệ thống thông báo số lượng thành công, thất bại và lý do lỗi; Admin có thể tải tệp chứa bản ghi lỗi để chỉnh sửa và nhập lại.
- **A5 – Hủy thao tác:** Admin có thể hủy thao tác đang thực hiện bằng nút hủy hoặc phím `Esc`, nếu thao tác chưa được xác nhận hoàn tất.

**Quy tắc nghiệp vụ:**

- Mã sản phẩm do hệ thống tự động sinh, duy nhất và không được chỉnh sửa.
- Giá sản phẩm áp dụng thống nhất cho tất cả kích thước.
- Sản phẩm được sao chép hoặc nhập mới có tồn kho ban đầu bằng 0.
- Sản phẩm được sao chép mặc định ở trạng thái Ẩn.
- Sản phẩm đã phát sinh trong đơn hàng không được xóa.
- Khi Import, lỗi của một bản ghi không làm hủy các bản ghi hợp lệ khác.
- Checkbox và cột thao tác không được phép ẩn.
- Phím tắt chỉ hoạt động trên trang quản lý sản phẩm và không kích hoạt khi Admin đang nhập dữ liệu trong Input hoặc Textarea.
- Thao tác xóa luôn yêu cầu xác nhận, kể cả khi được kích hoạt bằng phím tắt.

**Use Case liên quan:**

- UC-A05 – Quản lý hình ảnh sản phẩm.
- UC-A06 – Quản lý phiên bản kích thước.
- UC-A07 – Quản lý tồn kho.
