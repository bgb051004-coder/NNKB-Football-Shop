# Use Case – NNKB Football Shop

## 1. Actors

| Actor | Mô tả |
|---|---|
| Guest | Người truy cập chưa đăng nhập; không phải Role trong database. |
| Customer | Khách hàng đã đăng ký và đăng nhập; Role `Customer`. |
| Admin | Quản trị viên; Role `Admin`. |

Hệ thống chỉ lưu hai Role trong database: `Admin` và `Customer`.

## 2. Danh sách Use Cases

Cách chia nhóm bên dưới dựa trên mã định danh để tiện quản lý; **Actor** trong từng dòng mới là căn cứ xác định tác nhân được phép thực hiện Use Case.


### 2.1. Nhóm UC-G

| Mã | Use Case | Actor | Mô tả |
|---|---|---|
| UC-G01 | Browse Products | Guest, Customer | Xem danh sách sản phẩm. |
| UC-G02 | View Product Detail | Guest, Customer | Xem chi tiết sản phẩm. |
| UC-G03 | Search and Filter Products | Guest, Customer | Tìm kiếm và lọc sản phẩm. |
| UC-G04 | AI Visual Product Search | Guest, Customer | Tìm sản phẩm tương tự bằng hình ảnh. |
| UC-G05 | Manage Guest Cart | Guest | Thêm, xem, sửa, xóa sản phẩm trong giỏ tạm. |
| UC-G06 | Register | Guest | Đăng ký tài khoản Customer. |
| UC-G07 | Login | Guest, Admin | Đăng nhập. |

### 2.2. Nhóm UC-C

| Mã | Use Case | Actor | Mô tả |
|---|---|---|
| UC-C01 | Manage Profile & Account | Customer | Quản lý hồ sơ/tài khoản, bao gồm yêu cầu xóa tài khoản khi đáp ứng điều kiện; quản lý địa chỉ thuộc UC-C02. |
| UC-C02 | Manage Addresses | Customer | Quản lý địa chỉ giao hàng; thuộc CUS-02. |
| UC-C03 | Manage Cart | Customer | Quản lý giỏ hàng đã đăng nhập. |
| UC-C04 | Sync Guest Cart | Customer | Đồng bộ giỏ Guest sau khi đăng nhập/đăng ký. |
| UC-C05 | Apply Coupon | Customer | Áp dụng mã giảm giá hợp lệ. |
| UC-C06 | Place Order | Customer | Tạo đơn hàng. |
| UC-C07 | View COD Payment Information | Customer | Vì COD là phương thức thanh toán duy nhất trong MVP, hệ thống thông báo phương thức COD và ghi nhận trạng thái thanh toán ban đầu là Chưa thanh toán; Customer không phải lựa chọn giữa nhiều phương thức thanh toán. |
| UC-C08 | View My Orders | Customer | Xem danh sách đơn hàng của mình. |
| UC-C09 | View Order Detail | Customer | Xem chi tiết đơn hàng của mình. |
| UC-C10 | Track Order Status | Customer | Theo dõi trạng thái đơn hàng trong hệ thống. |
| UC-C11 | Cancel Order | Customer | Customer yêu cầu hủy đơn hàng khi đơn hàng đang ở trạng thái cho phép hủy theo quy tắc nghiệp vụ.|
| UC-C12 | Logout | Customer, Admin | Đăng xuất. |
| UC-C13 | Change Password | Customer | Đổi mật khẩu sau khi xác minh mật khẩu hiện tại. |
| UC-C14 | View and Manage Notifications | Customer | Xem, lọc, phân trang, đánh dấu đã đọc và xóa thông báo thuộc tài khoản của chính mình. |

### 2.3. Nhóm UC-A

| Mã | Use Case | Actor | Mô tả |
|---|---|---|
| UC-A01 | Manage Products | Admin | Quản lý sản phẩm. |
| UC-A02 | Manage Categories | Admin | Quản lý danh mục. |
| UC-A03 | Manage Teams | Admin | Quản lý đội bóng. |
| UC-A04 | Manage Seasons | Admin | Quản lý mùa giải. |
| UC-A05 | Manage Product Images | Admin | Quản lý hình ảnh sản phẩm. |
| UC-A06 | Manage Product Variants | Admin | Quản lý biến thể và size. |
| UC-A07 | Manage Inventory | Admin | Quản lý tồn kho. |
| UC-A08 | View Inventory Adjustments | Admin | Xem lịch sử biến động kho. |
| UC-A09 | Manage Orders | Admin | Xem danh sách đơn hàng, tìm kiếm, lọc và xem thông tin tổng quan đơn hàng. |
| UC-A10 | Update Order Status | Admin | Cập nhật trạng thái đơn hàng theo luồng hợp lệ. |
| UC-A11 | Record COD Collection | Admin | Admin xác nhận đã thu tiền COD, không cần nhập số tiền; hệ thống ghi nhận theo tổng tiền của Order. |
| UC-A12 | Manage Coupons | Admin | Quản lý mã giảm giá. |
| UC-A13 | Manage Customers | Admin | Xem/tìm kiếm khách hàng, xem lịch sử mua hàng và khóa/mở khóa tài khoản theo quy tắc nghiệp vụ. |
| UC-A14 | View Dashboard | Admin | Xem dashboard. |
| UC-A15 | Configure Shipping Fee | Admin | Cấu hình phí vận chuyển. |
| UC-A16 | Manage Admin Account | Admin | Quản lý tài khoản Admin của mình. |
| UC-A17 | Manage Audit Log | Admin | Xem, lọc, xem chi tiết và xuất nhật ký hoạt động quản trị. |
| UC-A18 | View and Manage Notifications | Admin | Xem, lọc, phân trang, đánh dấu đã đọc và xóa các thông báo vận hành dành cho Admin; không có chức năng đánh dấu trở lại chưa đọc. |

## 3. Quan hệ và giới hạn Actor
- Guest có thể thực hiện UC-G01 đến UC-G07 theo điều kiện của từng chức năng; riêng UC-G01 đến UC-G04 cũng do Customer thực hiện được.
- Customer có thể thực hiện UC-G01 đến UC-G04 như Guest và các UC-C01 đến UC-C14 theo điều kiện tương ứng.
- Guest và Admin đều có thể thực hiện UC-G07 Login; đây là Use Case đăng nhập dùng chung, không tạo Use Case đăng nhập riêng cho Admin.
- Customer và Admin đều có thể thực hiện UC-C12 Logout; đây là Use Case đăng xuất dùng chung, không tạo Use Case đăng xuất riêng cho Admin.
- Admin thực hiện UC-A01 đến UC-A18; UC-A16 chỉ cho phép Admin quản lý tài khoản của chính mình.
- Guest phải đăng nhập trước khi hoàn tất UC-C06 Place Order.
- Khi Guest đăng nhập hoặc đăng ký, hệ thống thực hiện đồng bộ giỏ theo UC-C04.
- Customer chỉ được xem và quản lý dữ liệu tài khoản, địa chỉ, giỏ hàng, đơn hàng và thông báo của chính mình.
- Admin chỉ xem và quản lý các thông báo thuộc phạm vi Admin; không được xem hoặc quản lý thông báo cá nhân của Customer.
- UC-C01 bao gồm yêu cầu xóa tài khoản của Customer khi đáp ứng đầy đủ điều kiện đã thống nhất.
- UC-A13 cho phép Admin khóa/mở khóa Customer theo điều kiện và quy trình đã thống nhất.
- Admin không có chức năng đặt lại mật khẩu Customer, chỉnh sửa hồ sơ cá nhân hoặc xóa tài khoản Customer.
- AI Visual Product Search không xác minh hàng chính hãng.

## 4. Phạm vi đặc tả chi tiết trong Step 1.10

Các Use Case đã được đặc tả chi tiết trong tài liệu:

- UC-C01 – Manage Profile & Account.
- UC-A01 – Manage Products.
- UC-A13 – Manage Customers.
- UC-C14 – View and Manage Customer Notifications.
- UC-G04 – AI Visual Product Search.
- UC-A05 – Manage Product Images và embedding.
- UC-A17 – Manage Audit Log.
- UC-A09 – Manage Orders.
- UC-A10 – Update Order Status.
- UC-A11 – Record COD Collection.
- UC-A18 – View and Manage Admin Notifications.
- UC-G05 – Manage Guest Cart.
- UC-C04 – Sync Guest Cart.
- UC-C06 – Place Order.
- UC-C11 – Cancel Order.
- UC-A07 – Manage Inventory.
- UC-A16 – Manage Admin Account.

**UC-C13 – Change Password** không có đặc tả luồng riêng trong Step 1.10 vì quy tắc đổi mật khẩu Customer đã được quy định trong FR/AC; nội dung này đã được đối chiếu trong rà soát truy vết Step 1.11.

## 5. Use Case chi tiết

### UC-C01: Quản lý tài khoản và yêu cầu tự xóa tài khoản

| Thuộc tính | Nội dung |
|---|---|
| Mã Use Case | UC-C01 |
| Tên Use Case | Manage Profile & Account |
| Actor chính | Customer |
| Mục tiêu | Cho phép Customer xem thông tin tài khoản tổng quan và yêu cầu tự xóa tài khoản khi đáp ứng đầy đủ điều kiện. |
| Tiền điều kiện | Customer đã đăng nhập bằng tài khoản Active và có session hợp lệ. |
| Hậu điều kiện thành công | Nếu chỉ xem thông tin: hệ thống hiển thị thông tin tài khoản tổng quan. Nếu tự xóa: tài khoản và dữ liệu cá nhân/giao dịch thuộc phạm vi xóa được xóa hoàn toàn; session của Customer bị thu hồi; số liệu thống kê kinh doanh tổng hợp, không định danh vẫn được bảo toàn. |
| Phạm vi ngoài Use Case | Cập nhật họ tên/số điện thoại và quản lý địa chỉ thuộc UC-C02; đổi mật khẩu thuộc UC-C13; đăng ký và đăng nhập thuộc UC-G06 và UC-G07. |

**Luồng sự kiện chính – Xem thông tin tài khoản:**

1. Customer truy cập trang tài khoản.
2. Hệ thống xác thực session và xác định Customer từ session.
3. Hệ thống lấy và hiển thị thông tin tài khoản tổng quan của Customer hiện tại.
4. Customer có thể chọn yêu cầu tự xóa tài khoản nếu muốn.

**Luồng thay thế – Customer yêu cầu tự xóa tài khoản:**

1. Customer chọn chức năng Xóa tài khoản.
2. Hệ thống kiểm tra tài khoản đang Active và session còn hợp lệ.
3. Hệ thống kiểm tra Customer không có Order ở trạng thái Pending Confirmation, Confirmed hoặc Shipping.
4. Nếu đủ điều kiện, hệ thống yêu cầu Customer nhập mật khẩu hiện tại và xác nhận rõ ràng việc xóa tài khoản.
5. Customer nhập mật khẩu và thực hiện xác nhận.
6. Backend tự xác định Customer từ session, xác minh lại session, trạng thái tài khoản, mật khẩu hiện tại và điều kiện không có Order chưa hoàn tất.
7. Hệ thống thực hiện xóa Customer, hồ sơ, địa chỉ, Cart, toàn bộ Order lịch sử và dữ liệu phụ thuộc gồm Order Detail, lịch sử trạng thái, COD/thanh toán liên quan trong một transaction.
8. Hệ thống chỉ giữ số liệu thống kê kinh doanh đã tổng hợp, không định danh và không thể truy ngược về Customer.
9. Khi transaction hoàn tất thành công, hệ thống thu hồi toàn bộ session của Customer. Tài khoản đã xóa không thể khôi phục và email được phép dùng để đăng ký tài khoản mới.

**Luồng thay thế và ngoại lệ:**

- **A1 – Session không hợp lệ/hết hạn/bị thu hồi:** Hệ thống từ chối yêu cầu; Customer phải đăng nhập lại.
- **A2 – Tài khoản không ở trạng thái Active:** Hệ thống từ chối yêu cầu tự xóa. Customer đang bị khóa cần được Admin mở khóa trước.
- **A3 – Còn Order chưa hoàn tất:** Nếu có Order Pending Confirmation, Confirmed hoặc Shipping, hệ thống thông báo không thể xóa tài khoản; không yêu cầu tiếp tục xác minh xóa và không thay đổi dữ liệu.
- **A4 – Mật khẩu hiện tại không chính xác:** Hệ thống thông báo lỗi xác minh; không thực hiện xóa.
- **A5 – Customer hủy xác nhận:** Hệ thống kết thúc yêu cầu; tài khoản và toàn bộ dữ liệu được giữ nguyên.
- **A6 – Dữ liệu thay đổi trong lúc xác nhận:** Backend kiểm tra lại điều kiện ngay trước khi xóa; nếu phát sinh Order chưa hoàn tất hoặc tài khoản không còn đủ điều kiện, hệ thống từ chối thao tác.
- **A7 – Xảy ra lỗi trong quá trình xóa:** Transaction rollback toàn bộ; không xóa một phần dữ liệu và không thu hồi session. Hệ thống thông báo thao tác thất bại để Customer có thể thử lại sau.
- **A8 – Xóa thành công:** Hệ thống không tạo AuditLog hoặc thông báo In-app cho Customer/Admin về thao tác tự xóa.

**Quy tắc nghiệp vụ liên quan:**

- Áp dụng CUS-BR-16 đến CUS-BR-21 trong `requirements.md`.
- Áp dụng FR-CUS-45 đến FR-CUS-53 trong `functional-requirements.md`.
- Áp dụng CUS-AC-50 đến CUS-AC-58 trong `acceptance-criteria.md`.
- Việc xóa dữ liệu phải tuân thủ transaction all-or-nothing; không lưu lịch sử giao dịch có thể định danh hoặc truy ngược Customer sau khi xóa.
- UC-C01 không bao gồm cập nhật hồ sơ chi tiết, quản lý địa chỉ hoặc đổi mật khẩu.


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
- **Sao chép một sản phẩm:** Tạo sản phẩm mới từ thông tin và hình ảnh của sản phẩm gốc, sinh mã mới, tồn kho bằng 0 và mặc định trạng thái INACTIVE (Ẩn).
- **Sao chép nhiều sản phẩm:** Tạo bản sao độc lập cho từng sản phẩm được chọn, áp dụng quy tắc sao chép tương tự.
- **Import/Export:** Nhập hoặc xuất dữ liệu sản phẩm bằng Excel (.xlsx), JSON (.json) và XML (.xml).
- **Cấu hình cột:** Cho phép ẩn/hiện cột, khôi phục cấu hình mặc định và lưu cấu hình cho lần truy cập tiếp theo.
- **Phím tắt:** Hỗ trợ các phím tắt CRUD và Import/Export theo quy định của hệ thống.

5. Hệ thống kiểm tra quyền và tính hợp lệ của dữ liệu trước khi thực hiện thao tác.
6. Hệ thống thông báo kết quả thực hiện cho Admin.

**Luồng thay thế và ngoại lệ:**

- **A1 – Dữ liệu không hợp lệ:** Hệ thống thông báo lỗi và không lưu dữ liệu không hợp lệ.
- **A2 – Xóa sản phẩm đã có trong đơn hàng:** Hệ thống chỉ cho phép xóa cứng Product khi chưa từng được OrderItem tham chiếu và không có InventoryAdjustment thuộc bất kỳ Variant nào của Product. Nếu không đủ điều kiện, Admin phải chuyển Product sang INACTIVE.
- **A3 – Sao chép nhiều sản phẩm:** Nếu một số sản phẩm không thể sao chép, hệ thống thông báo cụ thể các sản phẩm bị lỗi; các sản phẩm hợp lệ vẫn được xử lý.
- **A4 – Import có bản ghi lỗi:** Hệ thống xử lý độc lập từng bản ghi, lưu bản ghi hợp lệ và bỏ qua bản ghi không hợp lệ. Hệ thống thông báo số lượng thành công, thất bại và lý do lỗi; Admin có thể tải tệp chứa bản ghi lỗi để chỉnh sửa và nhập lại.
- **A5 – Hủy thao tác:** Admin có thể hủy thao tác đang thực hiện bằng nút hủy hoặc phím `Esc`, nếu thao tác chưa được xác nhận hoàn tất.

**Quy tắc nghiệp vụ:**

- Mã sản phẩm do hệ thống tự động sinh, duy nhất và không được chỉnh sửa.
- Giá sản phẩm áp dụng thống nhất cho tất cả kích thước.
- Sản phẩm được sao chép hoặc nhập mới có tồn kho ban đầu bằng 0.
- Sản phẩm được sao chép mặc định ở trạng thái INACTIVE (Ẩn).
- Sản phẩm đã phát sinh trong đơn hàng không được xóa.
- Khi Import, lỗi của một bản ghi không làm hủy các bản ghi hợp lệ khác.
- Checkbox và cột thao tác không được phép ẩn.
- Phím tắt chỉ hoạt động trên trang quản lý sản phẩm và không kích hoạt khi Admin đang nhập dữ liệu trong Input hoặc Textarea.
- Thao tác xóa luôn yêu cầu xác nhận, kể cả khi được kích hoạt bằng phím tắt.

**Use Case liên quan:**

- UC-A05 – Quản lý hình ảnh sản phẩm.
- UC-A06 – Quản lý phiên bản kích thước.
- UC-A07 – Quản lý tồn kho.



### UC-A13: Quản lý khách hàng và khóa/mở khóa tài khoản

| Thuộc tính | Nội dung |
|---|---|
| Mã Use Case | UC-A13 |
| Tên Use Case | Manage Customers |
| Actor chính | Admin |
| Mục tiêu | Cho phép Admin xem/tìm kiếm Customer, xem thông tin và lịch sử mua hàng, đồng thời khóa hoặc mở khóa tài khoản theo quy tắc nghiệp vụ. |
| Tiền điều kiện | Admin đã đăng nhập bằng session hợp lệ; tài khoản Admin có quyền truy cập chức năng quản lý Customer. |
| Hậu điều kiện thành công | Thông tin Customer được hiển thị; hoặc trạng thái tài khoản Customer được thay đổi thành công, AuditLog được ghi nhận và Customer nhận thông báo In-app tương ứng. |
| Phạm vi ngoài Use Case | Admin không được chỉnh sửa hồ sơ cá nhân, xem password hash, đặt lại mật khẩu hoặc xóa tài khoản Customer. Customer tự quản lý hồ sơ và tự yêu cầu xóa tài khoản theo UC-C01/UC-C02. |

**Luồng sự kiện chính – Xem và tìm kiếm Customer:**

1. Admin truy cập trang quản lý Customer.
2. Hệ thống xác thực session và quyền Admin.
3. Hệ thống hiển thị danh sách Customer theo phân trang.
4. Admin nhập từ khóa hoặc điều kiện tìm kiếm.
5. Hệ thống kiểm tra đầu vào và trả danh sách Customer phù hợp.
6. Admin chọn một Customer để xem thông tin chi tiết.
7. Hệ thống hiển thị thông tin được phép xem, trạng thái tài khoản và lịch sử mua hàng của Customer được chọn.

**Luồng thay thế – Admin khóa tài khoản Customer:**

1. Từ danh sách hoặc trang chi tiết, Admin chọn Customer đang Active và chọn Khóa tài khoản.
2. Hệ thống hiển thị hộp thoại xác nhận và yêu cầu Admin nhập lý do khóa.
3. Admin nhập lý do và xác nhận thao tác.
4. Backend xác thực lại session/quyền Admin, xác định Customer mục tiêu và kiểm tra Customer vẫn đang Active.
5. Backend cập nhật trạng thái Customer thành Locked và thu hồi toàn bộ session đang hoạt động của Customer trong quy trình xử lý nhất quán.
6. Hệ thống ghi AuditLog cho thao tác khóa thành công.
7. Hệ thống tạo một In-app Notification thuộc nhóm Account cho Customer, nêu rõ tài khoản đã bị khóa.
8. Giao diện hiển thị Toast/Success Message cho Admin; không tạo In-app Notification trong trang thông báo Admin.

**Luồng thay thế – Admin mở khóa tài khoản Customer:**

1. Admin chọn Customer đang Locked và chọn Mở khóa tài khoản.
2. Hệ thống hiển thị hộp thoại xác nhận; Admin có thể nhập lý do mở khóa nhưng không bắt buộc.
3. Admin xác nhận thao tác.
4. Backend xác thực lại session/quyền Admin, xác định Customer mục tiêu và kiểm tra Customer vẫn đang Locked.
5. Backend cập nhật trạng thái Customer thành Active.
6. Hệ thống ghi AuditLog cho thao tác mở khóa thành công.
7. Hệ thống tạo một In-app Notification thuộc nhóm Account cho Customer, nêu rõ tài khoản đã được mở khóa.
8. Giao diện hiển thị Toast/Success Message cho Admin; không tạo In-app Notification trong trang thông báo Admin. Customer có thể đăng nhập lại bằng thông tin đăng nhập hiện có.

**Luồng thay thế và ngoại lệ:**

- **A1 – Session Admin không hợp lệ/hết hạn/bị thu hồi:** Hệ thống từ chối truy cập hoặc thao tác; Admin phải đăng nhập lại.
- **A2 – Admin không có quyền:** Hệ thống từ chối request; không trả dữ liệu Customer và không thay đổi trạng thái.
- **A3 – Không tìm thấy Customer:** Hệ thống thông báo không tìm thấy bản ghi phù hợp.
- **A4 – Customer đã bị xóa hoặc không còn tồn tại:** Hệ thống từ chối thao tác khóa/mở khóa và không thay đổi dữ liệu.
- **A5 – Customer không ở trạng thái phù hợp:** Nếu Admin yêu cầu khóa Customer không còn Active hoặc mở khóa Customer không còn Locked, hệ thống từ chối thao tác; không ghi nhận sự kiện khóa/mở khóa mới và không tạo thông báo nghiệp vụ.
- **A6 – Admin hủy xác nhận hoặc không nhập lý do khóa:** Hệ thống không thực hiện thao tác khóa; trạng thái Customer giữ nguyên.
- **A7 – Trạng thái Customer thay đổi đồng thời:** Backend phải kiểm tra lại trạng thái ngay trước khi cập nhật; chỉ một thao tác hợp lệ được ghi nhận. Request còn lại bị từ chối và không tạo AuditLog thành công/Notification thành công giả.
- **A8 – Cập nhật trạng thái thất bại:** Hệ thống không ghi nhận thao tác thành công và không tạo In-app Notification; giao diện hiển thị thông báo lỗi cho Admin.
- **A9 – Ghi AuditLog hoặc tạo Notification gặp lỗi:** Việc xử lý phải tuân thủ cơ chế nhất quán và retry đã quy định; lỗi Notification không được làm rollback thao tác khóa/mở khóa đã thành công. Không tạo Notification trùng khi retry.
- **A10 – Customer bị khóa:** Customer không thể đăng nhập hoặc sử dụng chức năng quản lý hồ sơ, địa chỉ, Cart, đặt hàng và tài khoản. Dữ liệu và Cart được giữ nguyên; các Order đã tồn tại vẫn được Admin tiếp tục xử lý. Tất cả session Customer bị thu hồi.
- **A11 – Admin xem thông tin Customer:** Không hiển thị mật khẩu gốc hoặc password hash; không cung cấp thao tác chỉnh sửa hồ sơ, đặt lại mật khẩu hoặc xóa Customer.

**Quy tắc nghiệp vụ liên quan:**

- Áp dụng ADM-07 trong `requirements.md` và các quy tắc khóa/mở khóa Customer đã thống nhất.
- Áp dụng ADM-FR-11 và FR-NOTIF-03, FR-NOTIF-04, FR-NOTIF-09 trong `functional-requirements.md`.
- Áp dụng ADM-AC-37 đến ADM-AC-40 trong `acceptance-criteria.md`.
- Áp dụng NFR-SEC-04, NFR-SEC-AUTH-02 và NFR-SEC-AUTH-04 trong `non-functional-requirements.md`.
- Mỗi lần khóa/mở khóa thành công phải ghi AuditLog và tạo đúng một thông báo In-app cho Customer. Admin chỉ nhận Toast/Success Message trực tiếp; không tạo thông báo Admin cho thao tác do chính Admin thực hiện.
- Khóa/mở khóa không được xóa dữ liệu Customer, Cart hoặc làm gián đoạn việc Admin xử lý các Order đã tồn tại.
- UC-A13 không bao gồm chỉnh sửa hồ sơ, đặt lại mật khẩu hoặc xóa tài khoản Customer.


### UC-C14: Xem và quản lý thông báo Customer

| Thuộc tính | Nội dung |
|---|---|
| Mã Use Case | UC-C14 |
| Tên Use Case | View and Manage Notifications |
| Actor chính | Customer |
| Mục tiêu | Cho phép Customer xem danh sách/chi tiết, lọc, phân trang, đánh dấu đã đọc và xóa các thông báo thuộc tài khoản của chính mình. |
| Tiền điều kiện | Customer đã đăng nhập bằng tài khoản Active; session còn hợp lệ và chưa bị thu hồi. |
| Hậu điều kiện thành công | Danh sách/chi tiết được hiển thị theo quyền sở hữu; trạng thái đọc, thao tác xóa và số lượng chưa đọc được cập nhật theo kết quả Backend xác nhận. |
| Phạm vi ngoài Use Case | Tạo thông báo từ sự kiện Order và Account thuộc luồng nghiệp vụ tương ứng; quản lý thông báo vận hành Admin thuộc UC-A18. |

**Luồng sự kiện chính – Xem danh sách thông báo:**

1. Customer mở khu vực Thông báo.
2. Backend xác thực session, xác định Customer và kiểm tra trạng thái tài khoản Active; không sử dụng CustomerID do Frontend tự gửi để xác định người sở hữu.
3. Backend lấy danh sách thông báo thuộc Customer hiện tại, sắp xếp theo thời điểm tạo mới nhất; nếu trùng thời điểm, dùng tiêu chí phụ ổn định như ID/thứ tự tạo.
4. Hệ thống hiển thị danh sách mặc định 10 thông báo/trang, trang đầu tiên; mỗi thông báo thể hiện loại, tiêu đề, nội dung tóm tắt, thời điểm tạo và trạng thái đọc/chưa đọc.
5. Thông báo chưa đọc được phân biệt trực quan với thông báo đã đọc bằng dấu hiệu không chỉ dựa vào màu sắc.
6. Hệ thống lấy số lượng chưa đọc thực tế từ Backend và hiển thị badge tối đa `99+`; số lượng thực tế không bị giới hạn ở 99.
7. Việc chỉ xem danh sách không làm thay đổi trạng thái đọc của bất kỳ thông báo nào.

**Luồng thay thế – Lọc và chuyển trang:**

- Customer có thể lọc theo loại `Order` hoặc `Account`. Khi thay đổi bộ lọc, hệ thống tải lại danh sách từ trang 1; trạng thái đọc/chưa đọc không thay đổi.
- Nếu tải bộ lọc thất bại, hệ thống giữ bộ lọc trước đó, không thay đổi dữ liệu và hiển thị lỗi để Customer thử lại.
- Customer có thể chuyển trang; hệ thống tải dữ liệu của trang được chọn, giữ nguyên bộ lọc hiện tại và không tự đánh dấu đã đọc.
- Nếu trang hiện tại không còn dữ liệu sau khi xóa, hệ thống tự chuyển về trang trước gần nhất còn dữ liệu. Nếu không còn dữ liệu ở bất kỳ trang nào, hiển thị trạng thái danh sách trống phù hợp.
- Khi dữ liệu mới được Backend trả về sau lần tải/làm mới tiếp theo, thông báo mới nhất xuất hiện ở đầu danh sách và số chưa đọc được đồng bộ. MVP không yêu cầu cập nhật thời gian thực hoặc WebSocket.

**Luồng thay thế – Xem chi tiết thông báo:**

1. Customer chọn một thông báo trong danh sách.
2. Backend xác thực session và kiểm tra quyền sở hữu thông báo trước khi trả nội dung.
3. Hệ thống tải thành công nội dung chi tiết.
4. Nếu thông báo đang chưa đọc, Backend cập nhật trạng thái thành đã đọc; giao diện chỉ cập nhật trạng thái và badge sau khi Backend xác nhận thành công.
5. Nếu thông báo đã đọc, hệ thống chỉ hiển thị nội dung, không phát sinh cập nhật trạng thái đọc lần nữa.

**Luồng thay thế – Đánh dấu đã đọc:**

- Customer có thể đánh dấu một thông báo chưa đọc là đã đọc.
- Customer có thể chọn “Đánh dấu tất cả đã đọc”; thao tác áp dụng cho toàn bộ thông báo chưa đọc thuộc Customer, không giới hạn ở trang hiện tại hoặc bộ lọc đang chọn.
- Hệ thống chỉ cập nhật giao diện và số chưa đọc sau khi Backend xác nhận thành công.

**Luồng thay thế – Xóa thông báo:**

1. Customer chọn xóa một hoặc nhiều thông báo thuộc tài khoản của mình.
2. Nếu tập thông báo được chọn có ít nhất một thông báo chưa đọc, hệ thống hiển thị xác nhận: **“Có thông báo chưa đọc, bạn có muốn xóa không?”**. Với thao tác xóa nhiều, chỉ hiển thị xác nhận một lần.
3. Nếu tất cả thông báo được chọn đều đã đọc, hệ thống không yêu cầu xác nhận bổ sung.
4. Customer chọn Hủy thì không xóa thông báo nào trong tập đã chọn.
5. Customer xác nhận tiếp tục thì Backend kiểm tra lại session, quyền sở hữu và sự tồn tại của từng thông báo; chỉ xóa các thông báo còn tồn tại và thuộc Customer hiện tại.
6. Sau khi Backend trả kết quả, hệ thống cập nhật danh sách và số chưa đọc theo dữ liệu thực tế. Nếu chỉ xóa thành công một phần, giữ lại các thông báo xóa thất bại và thông báo rõ kết quả.

**Luồng thay thế và ngoại lệ:**

- **A1 – Session hết hạn, không hợp lệ hoặc bị thu hồi:** Backend từ chối request. Frontend thông báo phiên đăng nhập hết hạn và yêu cầu Customer đăng nhập lại; không tiếp tục thao tác đọc/xóa/cập nhật. Dữ liệu chưa được thao tác thành công vẫn được giữ nguyên.
- **A2 – Customer bị khóa:** Customer không thể đăng nhập hoặc truy cập khu vực thông báo trong thời gian bị khóa. Các thông báo hiện có vẫn được lưu; sau khi Admin mở khóa và Customer đăng nhập lại, Customer có thể tiếp tục xem và quản lý thông báo.
- **A3 – Tải danh sách thất bại:** Hiển thị lỗi thân thiện và nút “Thử lại”; không thay đổi trạng thái đọc/xóa hoặc tự đặt số chưa đọc về 0.
- **A4 – Tải chi tiết thất bại:** Hiển thị lỗi và cho phép thử lại; không đánh dấu đã đọc. Chỉ đánh dấu đã đọc sau khi tải chi tiết thành công.
- **A5 – Đánh dấu đã đọc thất bại:** Giữ nguyên trạng thái chưa đọc và số badge; hiển thị lỗi, cho phép thử lại. Chỉ cập nhật giao diện sau khi Backend xác nhận.
- **A6 – Xóa thất bại:** Giữ nguyên các thông báo chưa xóa thành công; không cập nhật sai số chưa đọc; hiển thị lỗi và cho phép thử lại. Nếu xóa nhiều thành công một phần, nêu rõ kết quả.
- **A7 – Một thông báo được chọn đã bị xóa hoặc không còn tồn tại:** Backend bỏ qua bản ghi không còn tồn tại, chỉ xử lý các thông báo còn tồn tại và thuộc Customer hiện tại; không xóa dữ liệu của tài khoản khác. Danh sách và badge được đồng bộ theo dữ liệu thực tế.
- **A8 – Không có thông báo:** Nếu Customer chưa có thông báo, hiển thị “Bạn chưa có thông báo nào.” Nếu bộ lọc hiện tại không có kết quả, hiển thị “Không có thông báo thuộc loại này.” Không hiển thị phân trang khi danh sách trống.
- **A9 – Trang hiện tại không còn dữ liệu:** Sau thao tác xóa/làm mới dữ liệu, tự chuyển về trang trước gần nhất còn dữ liệu; không hiển thị trang rỗng không cần thiết.
- **A10 – Không thể xác định hoặc xác minh người nhận/quyền sở hữu:** Backend không trả nội dung và không thực hiện thay đổi dữ liệu; không tiết lộ sự tồn tại hoặc thông tin của thông báo thuộc tài khoản khác.
- **A11 – Customer tự thay đổi ID trên URL, request body hoặc gọi trực tiếp API:** Backend phải xác thực session, vai trò, quyền thao tác và quyền sở hữu tài nguyên cho mọi request. Không tin ID/Role do Client cung cấp; từ chối mọi thao tác trái quyền, không chỉ riêng xem chi tiết, đánh dấu đã đọc và xóa. Quy tắc kiểm soát này áp dụng chung cho các tài nguyên/chức năng khác của hệ thống theo NFR-SEC-04 và NFR-SEC-AUTH-04.
- **A12 – Số lượng chưa đọc không tải được:** Không tự đặt badge về 0 hoặc hiển thị số liệu giả; giữ trạng thái dữ liệu gần nhất nếu có và cho phép tải lại. Khi đăng nhập hoặc tải lại thành công, lấy số lượng thực tế từ Backend.
- **A13 – Nhiều thiết bị/trình duyệt:** Trạng thái đọc/xóa dùng chung dữ liệu Backend; khi đăng nhập hoặc tải lại trên thiết bị khác, tải trạng thái mới nhất. Không tạo bản sao theo thiết bị và không yêu cầu đồng bộ thời gian thực.
- **A14 – Không có kết quả theo bộ lọc hoặc lỗi khi đổi bộ lọc:** Phân biệt trạng thái không có kết quả với lỗi tải; khi lỗi, giữ bộ lọc trước đó.
- **A15 – Nội dung thông báo không hợp lệ hoặc chứa dữ liệu không an toàn:** Nội dung phải do Backend tạo từ dữ liệu nghiệp vụ được kiểm soát; xử lý an toàn khi hiển thị, phòng tránh XSS. Không nhận nội dung tùy ý từ Frontend và không đưa mật khẩu, token, thông tin xác thực hoặc dữ liệu nhạy cảm vào tiêu đề/nội dung.
- **A16 – Retry tạo thông báo:** Mỗi sự kiện nghiệp vụ thành công chỉ tạo một thông báo. Retry phải dùng cơ chế định danh/chống trùng; lỗi tạo thông báo không rollback sự kiện nghiệp vụ ban đầu.
- **A17 – Thời điểm tạo:** Backend là nguồn thời gian có thẩm quyền; lưu thời điểm theo chuẩn thống nhất và hiển thị theo múi giờ Việt Nam (UTC+7). Không dùng thời gian do thiết bị Customer gửi lên để sắp xếp.
- **A18 – Không có thông báo mới trong thời gian dài:** Không tự động xóa thông báo cũ hoặc thông báo đã đọc. Không đặt giới hạn tổng số thông báo lưu trong MVP; chỉ phân trang 10 thông báo/trang.

**Quy tắc nghiệp vụ liên quan:**

- Áp dụng FR-NOTIF-01 đến FR-NOTIF-09 trong `functional-requirements.md` và CUS-AC-59 đến CUS-AC-67 trong `acceptance-criteria.md`.
- Áp dụng các quy tắc thông báo tại mục 7.8 và quy tắc phân quyền Customer tại `requirements.md`.
- Áp dụng NFR-SEC-04, NFR-SEC-AUTH-02, NFR-SEC-AUTH-04, NFR-REL-01, NFR-REL-02 và NFR-DATA-01 trong `non-functional-requirements.md`.
- Customer không có chức năng đánh dấu thông báo trở lại trạng thái chưa đọc.
- Không giới hạn tổng số thông báo; thông báo được giữ đến khi Customer xóa hoặc tài khoản Customer bị xóa.
- Thông báo chỉ được tạo sau sự kiện nghiệp vụ thành công; người nhận do Backend tự xác định từ sự kiện, không lấy CustomerID do Frontend gửi.
- Thời gian tạo do Backend ghi nhận; hiển thị UTC+7, sắp xếp mới nhất trước và dùng tiêu chí phụ ổn định khi trùng thời điểm.
- Không yêu cầu WebSocket, Push Notification hoặc đồng bộ thời gian thực trong MVP.
- UC-C14 chỉ quản lý thông báo của Customer hiện tại; UC-A18 quản lý thông báo vận hành dành riêng cho Admin.


## 6. Use Case bổ sung – Step 1.8 và Audit Log

### 6.1. UC-G04: AI Visual Product Search
- **Actor chính:** Guest, Customer.
- **Mục tiêu:** Tìm sản phẩm có hình ảnh tương đồng với ảnh người dùng cung cấp.
- **Tiền điều kiện:** Không yêu cầu đăng nhập; website có thể tiếp nhận thao tác tìm kiếm. Tình trạng sẵn sàng của AI Service được kiểm tra trong quá trình xử lý và nếu dịch vụ lỗi/timeout thì áp dụng luồng ngoại lệ.
- **Kích hoạt:** Người dùng mở chức năng AI Visual Search.
- **Luồng chính:**
  1. Người dùng tải một ảnh JPG/JPEG hoặc PNG không quá 10 MB, hoặc chụp ảnh tĩnh nếu thiết bị hỗ trợ.
  2. Hệ thống kiểm tra định dạng, dung lượng và khả năng đọc ảnh.
  3. Người dùng xem trước, có thể thay ảnh, sau đó chủ động nhấn Tìm kiếm.
  4. Frontend gửi ảnh tới Backend; Backend áp dụng giới hạn 5 lượt/phút theo IP đối với Guest; Customer áp dụng giới hạn theo tài khoản và đồng thời theo IP, sau đó chuyển ảnh hợp lệ tới AI Service.
  5. AI Service tạo query embedding bằng CLIP và trả vector cho Node Backend; Node Backend truy vấn PostgreSQL/pgvector để tìm các ảnh sản phẩm tương đồng.
  6. Backend kiểm tra lại trạng thái kinh doanh/hiển thị của sản phẩm, loại sản phẩm không còn hợp lệ và trả tối đa 10 kết quả đạt ngưỡng theo thứ tự tương đồng giảm dần.
  7. Frontend hiển thị Product Cards; người dùng có thể mở trang chi tiết sản phẩm.
  8. Hệ thống giải phóng ảnh và embedding truy vấn tạm sau xử lý.
- **Luồng thay thế/ngoại lệ:**
  - Ảnh sai định dạng, vượt 10 MB hoặc không đọc được: từ chối và thông báo; không gọi AI.
  - Vượt rate limit: thông báo giới hạn và không xử lý tìm kiếm.
  - Không có kết quả đạt ngưỡng: hiển thị thông báo không tìm thấy; giữ ảnh trên giao diện.
  - AI Service lỗi: hiển thị thông báo lỗi đã thống nhất; giữ ảnh trên giao diện để thử lại; không fallback từ khóa.
  - Quá 30 giây: kết thúc request, giải phóng dữ liệu tạm và cho phép thử lại.
  - Người dùng nhấn liên tục: chỉ request đầu được gửi trong khi đang xử lý.
- **Hậu điều kiện:** Không lưu ảnh/embedding truy vấn hoặc lịch sử tìm kiếm của người dùng; dữ liệu tạm được giải phóng.

### 6.2. UC-A05: Manage Product Images – mở rộng quản lý embedding
Ngoài thêm/xem/thay/xóa ảnh sản phẩm, UC-A05 bao gồm:
- Xem trạng thái embedding riêng của từng ảnh.
- Lọc ảnh theo trạng thái Chưa xử lý/Đang xử lý/Thành công/Thất bại.
- Xem lịch sử xử lý embedding của ảnh.
- Chỉ chủ động retry ảnh mới/ảnh hiện hành có `embeddingStatus = FAILED` và chưa có embedding hoạt động; mỗi lần retry tạo lịch sử mới. Nếu thao tác thay ảnh thất bại, ảnh cũ vẫn `SUCCESS`; Admin phải tải lại ảnh ứng viên qua chức năng cập nhật Product, không dùng embedding-retry.
- Nhận và mở In-app Notification khi tạo embedding thất bại.
- Mỗi sản phẩm chỉ có một thao tác thay ảnh đang xử lý tại một thời điểm; thao tác trùng bị Backend từ chối.
- Khi thay ảnh, giữ embedding cũ đến khi embedding mới thành công; nếu thất bại, giữ embedding cũ.
- Khi xóa ảnh, xóa embedding và lịch sử tương ứng; kết quả xử lý đến muộn không được ghi nhận.


### 6.3. UC-A16: Quản lý tài khoản Admin

| Thuộc tính | Nội dung |
|---|---|
| Mã Use Case | UC-A16 |
| Tên Use Case | Manage Admin Account |
| Actor chính | Admin |
| Mục tiêu | Cho phép Admin xem/cập nhật thông tin cá nhân và đổi mật khẩu của chính mình. |
| Tiền điều kiện | Admin đã đăng nhập bằng phiên hợp lệ; hệ thống chỉ cho phép một phiên Admin hoạt động tại một thời điểm. |
| Hậu điều kiện thành công | Thông tin cá nhân được cập nhật; hoặc mật khẩu mới được lưu dưới dạng bcrypt hash, các session Admin khác bị vô hiệu hóa và session hiện tại được giữ lại. |
| Phạm vi ngoài Use Case | Không đăng ký Admin công khai, không quản lý tài khoản Admin khác và không cung cấp chức năng quên/khôi phục mật khẩu trong MVP. |

**Luồng sự kiện chính – Xem và cập nhật thông tin cá nhân:**

1. Admin mở khu vực tài khoản cá nhân.
2. Backend xác thực session và quyền Admin.
3. Hệ thống hiển thị thông tin tài khoản được phép chỉnh sửa.
4. Admin cập nhật thông tin và gửi yêu cầu lưu.
5. Backend kiểm tra dữ liệu hợp lệ, lưu thay đổi và thông báo kết quả.

**Luồng sự kiện chính – Đổi mật khẩu:**

1. Admin chọn chức năng đổi mật khẩu.
2. Hệ thống yêu cầu mật khẩu hiện tại, mật khẩu mới và xác nhận mật khẩu mới.
3. Admin nhập và gửi thông tin.
4. Backend xác minh mật khẩu hiện tại; từ chối nếu không chính xác.
5. Backend kiểm tra mật khẩu mới có tối thiểu 8 ký tự, chứa ít nhất một chữ cái và một chữ số, không trùng mật khẩu hiện tại; đồng thời xác nhận mật khẩu mới khớp.
6. Nếu dữ liệu hợp lệ, Backend băm mật khẩu mới bằng bcrypt và cập nhật tài khoản.
7. Backend vô hiệu hóa các session khác, giữ session hiện tại; hệ thống thông báo đổi mật khẩu thành công.

**Luồng thay thế và ngoại lệ:**

- Nếu mật khẩu hiện tại không đúng, hệ thống từ chối yêu cầu và không thay đổi mật khẩu.
- Nếu mật khẩu mới không đạt chính sách, trùng mật khẩu hiện tại hoặc xác nhận không khớp, hệ thống thông báo lỗi tương ứng và không thay đổi mật khẩu.
- Nếu session không hợp lệ hoặc Admin không còn quyền truy cập, Backend từ chối yêu cầu.
- Không hiển thị hoặc ghi mật khẩu/mật khẩu đã băm vào response hay log.

**Use Case và tiêu chí liên quan:** UC-G07 – Login; UC-C12 – Logout; ADM-FR-01; NFR-SEC-AUTH-01; NFR-SEC-AUTH-02; ADM-AC-73 đến ADM-AC-76.

### 6.4. UC-A17: Quản lý Audit Log
- **Actor chính:** Admin.
- **Mục tiêu:** Theo dõi, tra cứu và xuất nhật ký các hoạt động quản trị quan trọng trên toàn website.
- **Tiền điều kiện:** Admin đã đăng nhập bằng phiên hợp lệ; Backend xác thực vai trò Admin cho mọi API thuộc Use Case này.
- **Hậu điều kiện:** Admin chỉ xem được dữ liệu AuditLog; không thể sửa hoặc xóa bản ghi. Nếu xuất Excel hoàn tất hoặc thất bại, hệ thống ghi nhận kết quả thao tác xuất theo quy tắc AuditLog.

**Luồng chính – Xem và tra cứu AuditLog:**
1. Admin mở khu vực Audit Log.
2. Backend xác thực phiên và quyền Admin, sau đó truy vấn AuditLog theo điều kiện hiện tại.
3. Hệ thống hiển thị danh sách mới nhất trước, mặc định 10 bản ghi/trang; Admin có thể chọn 10 hoặc 15 bản ghi/trang.
4. Admin có thể lọc đồng thời theo Hành động và Kết quả, đồng thời tìm kiếm theo Tên sản phẩm hoặc Mã sản phẩm.
5. Từ khóa được loại bỏ khoảng trắng đầu/cuối; tìm kiếm một phần, không phân biệt chữ hoa/thường và dấu tiếng Việt. Từ khóa rỗng không tạo điều kiện tìm kiếm.
6. Khi thay đổi bộ lọc/từ khóa hoặc số bản ghi/trang, hệ thống quay về trang 1. Khi chuyển trang, điều kiện lọc/tìm kiếm được giữ nguyên.
7. Backend phân trang phía máy chủ; kết quả sắp xếp theo thời điểm mới nhất trước, nếu trùng thời điểm thì theo AuditLog ID giảm dần.
8. Admin mở một bản ghi để xem chi tiết. Thông tin đối tượng được hiển thị từ snapshot đã lưu trong AuditLog, kể cả khi đối tượng gốc đã bị xóa.
9. Nếu trang hiện tại không còn dữ liệu sau khi dữ liệu thay đổi, hệ thống chuyển về trang trước gần nhất còn dữ liệu. Khi có AuditLog mới phát sinh, danh sách không tự làm mới hoặc tự chuyển trang; Admin có thể tải lại hoặc quay về trang 1.

**Luồng chính – Xuất Excel:**
1. Admin chọn xuất Excel theo bộ lọc/từ khóa hiện tại.
2. Frontend hiển thị trạng thái đang xử lý và khóa thao tác xuất để tránh gửi yêu cầu trùng; Backend tiếp tục kiểm tra tính hợp lệ và chống yêu cầu xuất trùng lặp.
3. Backend xác thực lại phiên Admin, cố định phạm vi dữ liệu phù hợp với bộ lọc/từ khóa tại thời điểm nhận yêu cầu và sắp xếp ổn định theo quy tắc danh sách.
4. Backend đọc dữ liệu theo từng lô, tạo file .xlsx theo toàn bộ phạm vi đã cố định, không chỉ trang đang xem.
5. Backend xử lý an toàn các ô văn bản để nội dung AuditLog không bị Excel hiểu là công thức; dữ liệu gốc trong Database không bị thay đổi.
6. File có tên `admin-audit-log_YYYYMMDD_HHmmss.xlsx` theo UTC+7 và gồm các cột: STT, Admin thực hiện, Hành động, Đối tượng liên quan, Thời điểm, Kết quả, Nguyên nhân thất bại.
7. Backend gửi file trực tiếp cho trình duyệt, không tạo đường dẫn tải công khai và không lưu file tạm trên máy chủ.
8. Chỉ khi tạo file hoàn tất và gửi hết dữ liệu qua kết nối mà không phát hiện lỗi, Backend mới xác định thao tác xuất thành công. Điều này không xác nhận Admin đã lưu hoặc mở file.
9. Sau khi thao tác xuất kết thúc, hệ thống ghi AuditLog cho chính thao tác xuất, gồm Admin thực hiện, thời điểm, kết quả, số lượng bản ghi xuất và nguyên nhân nếu thất bại. Bản ghi này không nằm trong chính file được tạo bởi thao tác đó.

**Luồng thay thế/ngoại lệ:**
- **A1 – Phiên không hợp lệ/hết hạn/bị thu hồi:** Backend từ chối truy cập hoặc dừng gửi file nếu có thể; không để Guest/Customer truy cập dữ liệu hoặc file qua URL/ID.
- **A2 – Không có kết quả:** Hiển thị trạng thái không có bản ghi phù hợp; không tạo file rỗng nếu quy tắc giao diện không cho phép xuất khi không có dữ liệu.
- **A3 – Thay đổi bộ lọc/từ khóa:** Quay về trang 1 và truy vấn lại theo điều kiện mới.
- **A4 – Có AuditLog mới khi Admin đang xem danh sách:** Không tự làm mới; khi Admin tải lại hoặc chuyển trang, Backend truy vấn dữ liệu mới nhất theo điều kiện hiện tại.
- **A5 – Đối tượng liên quan đã bị xóa:** Vẫn hiển thị snapshot định danh đã lưu; không yêu cầu truy vấn đối tượng gốc và không tạo liên kết đến trang chi tiết không còn tồn tại.
- **A6 – Thao tác hàng loạt:** Ghi một AuditLog cho mỗi yêu cầu hàng loạt, gồm tổng số thành công/thất bại và định danh các đối tượng thất bại cùng nguyên nhân nếu có; không ghi đối tượng không bị tác động.
- **A7 – Xuất Excel lỗi hoặc kết nối bị ngắt trước khi gửi hoàn tất:** Hiển thị lỗi và cho phép Admin thử lại; ghi nhận kết quả thất bại và nguyên nhân nếu xác định được.
- **A8 – Gửi nhiều yêu cầu xuất liên tiếp:** Frontend khóa nút xuất trong khi xử lý; Backend kiểm tra để không tạo các yêu cầu trùng lặp ngoài ý muốn.
- **A9 – Không ghi được AuditLog cho thao tác xuất hoặc thao tác quản trị:** Thử ghi lại tối đa 3 lần; nếu vẫn thất bại, ghi lỗi vào Technical Log. Không tự động chạy lại thao tác nghiệp vụ/xuất file chỉ vì lỗi ghi AuditLog. File đã xuất thành công không bị thu hồi; không thông báo sai rằng AuditLog đã được ghi thành công.
- **A10 – Lỗi truy vấn/tạo file:** Không gửi file không hoàn chỉnh; hiển thị thông báo dễ hiểu và cho phép thử lại khi phù hợp.
- **A11 – Nhiều bản ghi có cùng thời điểm:** Sử dụng AuditLog ID giảm dần làm tiêu chí sắp xếp phụ để thứ tự ổn định.
- **A12 – Không đủ quyền:** Backend từ chối Guest/Customer hoặc yêu cầu không có phiên Admin hợp lệ; không tiết lộ dữ liệu AuditLog.

**Quy tắc nghiệp vụ:**
- Chỉ ghi các thao tác quản trị quan trọng ảnh hưởng dữ liệu, bảo mật hoặc vận hành; không ghi thao tác xem danh sách/chi tiết/lọc thông thường.
- Mỗi lần truy cập trái quyền thuộc phạm vi AuditLog được ghi thành một bản ghi riêng. Admin Notification chỉ được tạo khi đạt ngưỡng 5 lần/10 phút hoặc phát hiện sự cố nghiêm trọng; một sự cố chỉ tạo một cảnh báo, không gửi một cảnh báo cho từng lần thử.
- Không ghi AuditLog cho thao tác xem/lọc/phân trang/đánh dấu đã đọc/xóa thông báo trong UC-A18.
- Nhóm sự kiện gồm: đăng nhập Admin thành công/thất bại và quản lý phiên; quản lý sản phẩm, danh mục, đội bóng, mùa giải, ảnh và biến thể; embedding/retry; điều chỉnh tồn kho; thay đổi trạng thái đơn hàng và xác nhận thu COD; quản lý Coupon; khóa/mở khóa Customer; thay đổi phí vận chuyển/cấu hình quan trọng; thao tác xuất AuditLog; các thao tác quan trọng bị từ chối/thất bại.
- Bản ghi chung gồm Admin thực hiện, hành động, đối tượng liên quan, thời điểm, kết quả và nguyên nhân thất bại nếu có. Với chỉnh sửa, ghi trường và giá trị cũ/mới nếu không nhạy cảm. Không ghi mật khẩu, token, session ID, dữ liệu thanh toán nhạy cảm hoặc dữ liệu cá nhân không cần thiết.
- Với thao tác hàng loạt, một yêu cầu tạo một AuditLog tổng hợp kết quả; không tạo một bản ghi riêng cho từng đối tượng.
- AuditLog được tạo sau khi thao tác nghiệp vụ thành công hoặc sau khi hệ thống xác định thao tác thất bại/bị từ chối. Thời điểm do Backend kiểm soát theo UTC+7.
- AuditLog không bị xóa khi đối tượng liên quan bị xóa; thông tin định danh cần thiết được lưu dưới dạng snapshot tại thời điểm phát sinh.
- AuditLog không cho phép Admin sửa/xóa qua giao diện hoặc API. Chỉ Admin có phiên hợp lệ được xem, tìm kiếm, lọc, xem chi tiết và xuất.
- Phạm vi dữ liệu của một lần xuất được cố định khi Backend nhận yêu cầu; AuditLog phát sinh sau thời điểm đó không được thêm vào file đang xuất.
- AuditLog cho thao tác xuất được ghi sau khi thao tác xuất kết thúc nên không xuất hiện trong chính file đó. Thành công nghĩa là tạo file hoàn tất và gửi hết dữ liệu qua kết nối mà không phát hiện lỗi; không xác nhận việc người dùng đã lưu file.
- Nếu ghi AuditLog thất bại, retry tối đa 3 lần rồi ghi Technical Log; không rollback thao tác nghiệp vụ đã thành công và không tự động thực hiện lại thao tác nghiệp vụ/xuất.
- Không triển khai xử lý đồng thời nhiều Admin xuất AuditLog vì hệ thống chỉ có một phiên Admin hoạt động; vẫn phải chống yêu cầu xuất trùng từ cùng phiên.

**Use Case liên quan:** UC-A01 – Manage Products; UC-A02 – Manage Categories; UC-A03 – Manage Teams; UC-A04 – Manage Seasons; UC-A05 – Manage Product Images; UC-A06 – Manage Product Variants; UC-A07 – Manage Inventory; UC-A09 – Manage Orders; UC-A10 – Update Order Status; UC-A11 – Record COD Collection; UC-A12 – Manage Coupons; UC-A13 – Manage Customers; UC-A16 – Manage Admin Account; UC-A18 – View and Manage Admin Notifications.

### 6.5. UC-A09: Quản lý đơn hàng

| Thuộc tính | Nội dung |
|---|---|
| Mã Use Case | UC-A09 |
| Tên Use Case | Manage Orders |
| Actor chính | Admin |
| Mục tiêu | Cho phép Admin xem, tìm kiếm, lọc và mở chi tiết các Order để theo dõi, xử lý. |
| Tiền điều kiện | Admin đã đăng nhập bằng session hợp lệ. |
| Hậu điều kiện | Danh sách hoặc chi tiết Order được hiển thị; UC-A09 không tự thay đổi trạng thái Order hoặc trạng thái thanh toán. |

**Luồng sự kiện chính:**
1. Admin truy cập trang quản lý Order.
2. Backend xác thực session/quyền Admin và trả danh sách Order theo phân trang phía Backend, mặc định 10 Order/trang.
3. Admin có thể chọn 10 hoặc 15 Order/trang.
4. Admin có thể tìm theo mã Order hoặc email Customer; tìm kiếm khớp một phần, không phân biệt chữ hoa/thường và dấu tiếng Việt.
5. Admin có thể lọc theo trạng thái Order và trạng thái thanh toán; hai điều kiện lọc có thể được kết hợp.
6. Hệ thống hiển thị các trường: mã Order, thời điểm tạo, tên Customer, email Customer, tổng tiền, trạng thái Order và trạng thái thanh toán.
7. Admin chọn một Order; hệ thống mở trang chi tiết với thông tin snapshot Order và lịch sử liên quan.

**Luồng thay thế/ngoại lệ:**
- Thay đổi từ khóa hoặc bộ lọc: quay về trang 1 và truy vấn lại; chuyển trang giữ nguyên điều kiện tìm kiếm/lọc.
- Không có kết quả: hiển thị trạng thái danh sách phù hợp, không hiển thị dữ liệu ngoài điều kiện.
- Session hết hạn/không đủ quyền: Backend từ chối và không tiết lộ dữ liệu Order.
- Order không còn tồn tại: hiển thị thông báo phù hợp và quay lại danh sách.
- Nếu nhiều Order có cùng thời điểm tạo, sắp xếp theo mã Order để bảo đảm thứ tự ổn định.

**Quy tắc nghiệp vụ:**
- Mặc định 10 Order/trang; cho phép chọn 10 hoặc 15; phân trang tại Backend.
- Sắp xếp mới nhất trước theo `createdAt`; nếu trùng thời điểm, dùng mã Order làm tiêu chí phụ ổn định.
- Tìm kiếm theo mã Order và email Customer, khớp một phần, không phân biệt hoa/thường và dấu tiếng Việt; loại bỏ khoảng trắng đầu/cuối.
- Có thể kết hợp bộ lọc trạng thái Order (Pending Confirmation, Confirmed, Rejected, Cancelled, Shipping, Delivered) và trạng thái thanh toán (Unpaid, Paid).
- Thay đổi từ khóa/bộ lọc/kích thước trang đưa về trang 1; chuyển trang giữ điều kiện hiện tại.
- UC-A09 chỉ xem/tìm kiếm/lọc; cập nhật trạng thái thuộc UC-A10, xác nhận thu COD thuộc UC-A11.

**Use Case liên quan:** UC-A10 – Update Order Status; UC-A11 – Record COD Collection; UC-A17 – Manage Audit Log.

### 6.6. UC-A10: Cập nhật trạng thái đơn hàng

| Thuộc tính | Nội dung |
|---|---|
| Mã Use Case | UC-A10 |
| Tên Use Case | Update Order Status |
| Actor chính | Admin |
| Mục tiêu | Xác nhận, từ chối, chuyển trạng thái giao hàng, ghi nhận giao thất bại và hủy Order theo đúng điều kiện. |
| Tiền điều kiện | Admin đã đăng nhập bằng session hợp lệ; Order tồn tại. |
| Hậu điều kiện | Trạng thái Order và lịch sử được cập nhật nhất quán; các thao tác hoàn kho/Coupon và thông báo liên quan được thực hiện theo quy tắc nghiệp vụ. |

**Luồng chính – Xử lý Order Pending Confirmation:**
1. Admin mở chi tiết Order từ UC-A09.
2. Backend kiểm tra Order đang ở trạng thái `Pending Confirmation`.
3. Admin chọn xác nhận hoặc từ chối.
4. Nếu từ chối, Admin bắt buộc nhập lý do.
5. Backend kiểm tra lại trạng thái và thực hiện chuyển trạng thái trong transaction.
6. Nếu từ chối, hệ thống hoàn tồn kho và khôi phục lượt Coupon (nếu có) nguyên tử, idempotent và chỉ một lần.
7. Hệ thống ghi lịch sử trạng thái, AuditLog và tạo In-app Notification cho Customer sau khi chuyển trạng thái thành công.

**Luồng thay thế – Bắt đầu giao hàng:**
1. Admin chọn chuyển Order `Confirmed` sang `Shipping`.
2. Backend xác thực trạng thái hiện tại và cập nhật trong transaction.
3. Hệ thống ghi lịch sử trạng thái, AuditLog và thông báo Customer sau khi thành công.

**Luồng thay thế – Giao hàng thất bại:**
1. Khi một lần giao không thành công, Admin ghi nhận lần giao thất bại và bắt buộc nhập lý do.
2. Backend tự ghi thời điểm và Admin thực hiện; mỗi lần thất bại được lưu thành một bản ghi lịch sử giao hàng riêng.
3. Order tiếp tục ở trạng thái `Shipping`; hệ thống không tự động hủy, không hoàn kho/Coupon và không gửi In-app Notification cho Customer chỉ vì lần giao thất bại.
4. Customer có thể xem lịch sử các lần giao thất bại trong chi tiết Order.
5. Sau lần thất bại thứ ba, hệ thống không cho phép ghi nhận lần giao thứ tư.

**Luồng thay thế – Admin hủy sau 3 lần giao thất bại:**
1. Khi Order đang `Shipping` và đã có đủ 3 lần giao thất bại, hệ thống cho phép Admin chọn Hủy Order.
2. Admin bắt buộc nhập lý do hủy và xác nhận.
3. Backend kiểm tra lại trạng thái `Shipping`, số lần giao thất bại bằng 3 và lý do hủy.
4. Backend chuyển Order sang `Cancelled`, hoàn tồn kho của các Variant và khôi phục lượt Coupon (nếu có) trong cùng transaction; thao tác phải idempotent và chỉ thực hiện một lần.
5. Hệ thống ghi lịch sử trạng thái, AuditLog cho thao tác hủy và tạo In-app Notification cho Customer kèm lý do.
6. Lịch sử các lần giao thất bại và lịch sử trạng thái được giữ lại.

**Luồng thay thế – Hoàn tất giao hàng:**
1. Admin chọn chuyển Order `Shipping` sang `Delivered`.
2. Backend kiểm tra trạng thái hiện tại và cập nhật thành công.
3. Hệ thống ghi lịch sử trạng thái, AuditLog và In-app Notification cho Customer.
4. Trạng thái thanh toán vẫn độc lập; Order COD có thể ở `Delivered` và `Unpaid` cho đến khi Admin xác nhận thu tiền tại UC-A11.

**Ngoại lệ:**
- Order không ở trạng thái cho phép: từ chối cập nhật và giữ nguyên dữ liệu.
- Từ chối/hủy thiếu lý do: không thực hiện.
- Ghi nhận giao thất bại khi Order không ở `Shipping`: từ chối.
- Ghi nhận lần giao thứ tư: từ chối; không tạo lịch sử giao hàng mới.
- Hủy Order `Shipping` trước khi đủ 3 lần giao thất bại: từ chối theo quy tắc MVP.
- Hai yêu cầu thay đổi trạng thái đồng thời: chỉ chuyển đổi hợp lệ đầu tiên thành công; không hoàn kho/Coupon hoặc tạo thông báo trùng.
- Transaction chuyển trạng thái/hoàn kho/Coupon thất bại: rollback toàn bộ thay đổi nghiệp vụ; hiển thị lỗi để Admin thử lại.
- AuditLog thất bại: retry tối đa 3 lần; nếu vẫn thất bại ghi Technical Log; không rollback nghiệp vụ đã thành công và không chạy lại thao tác nghiệp vụ.
- Notification thất bại: retry/dedupe theo quy tắc thông báo; không rollback chuyển trạng thái hoặc AuditLog đã thành công.

**Quy tắc nghiệp vụ:**
- Luồng thông thường: `Pending Confirmation → Confirmed/Rejected/Cancelled`; `Confirmed → Shipping → Delivered`.
- Ngoại lệ duy nhất trong MVP cho Admin hủy Order đang giao: `Shipping → Cancelled` chỉ khi đã ghi nhận đủ 3 lần giao thất bại.
- Mỗi lần giao thất bại bắt buộc có lý do; Backend tự ghi thời điểm và Admin; lưu riêng từng lần.
- Tối đa 3 lần giao thất bại; lần thứ tư bị chặn. Sau lần thứ ba, Admin có thể hủy Order; hệ thống không tự động hủy.
- Khi Admin hủy theo ngoại lệ này, hoàn tồn kho và khôi phục lượt Coupon (nếu có) cùng transaction, idempotent và đúng một lần.
- Giao thất bại không làm thay đổi trạng thái `Shipping`, không tạo Customer Notification. Customer xem được lịch sử giao hàng trong chi tiết Order.
- Chỉ thông báo Customer sau chuyển trạng thái thành công; thông báo hủy phải kèm lý do.
- Mọi chuyển trạng thái ghi lịch sử bất biến gồm trạng thái cũ/mới, Actor, thời điểm và lý do nếu có; các thao tác quản trị quan trọng được ghi AuditLog.

**Use Case liên quan:** UC-A09 – Manage Orders; UC-A11 – Record COD Collection; UC-A17 – Manage Audit Log; UC-C09 – View Order Detail; UC-C10 – Track Order Status.

### 6.7. UC-A11: Record COD Collection

- **Actor chính:** Admin.
- **Mục tiêu:** Xác nhận đã thu tiền COD của một Order và cập nhật trạng thái thanh toán độc lập với trạng thái xử lý Order.
- **Tiền điều kiện:** Admin đã đăng nhập; Order tồn tại, có trạng thái `Delivered` và thanh toán `Unpaid`.
- **Hậu điều kiện:** Nếu thành công, trạng thái thanh toán chuyển thành `Paid`; hệ thống lưu bản ghi xác nhận gồm Order, số tiền lấy tự động từ tổng tiền Order, phương thức COD, Admin thực hiện và thời điểm xác nhận.

**Luồng chính:**
1. Admin mở chi tiết Order từ UC-A09.
2. Hệ thống kiểm tra trạng thái Order và trạng thái thanh toán.
3. Nếu Order ở trạng thái `Delivered` và `Unpaid`, hệ thống hiển thị tổng tiền COD và chức năng **Xác nhận đã thu tiền**.
4. Admin kiểm tra thông tin và nhấn **Xác nhận đã thu tiền**; không phải nhập số tiền thực thu.
5. Backend kiểm tra lại trạng thái Order và thanh toán trong thao tác ghi nhận.
6. Backend tạo bản ghi COD; số tiền được lấy tự động từ tổng tiền COD đã lưu trong snapshot Order.
7. Trạng thái thanh toán chuyển thành `Paid`; hệ thống lưu Admin thực hiện và thời điểm xác nhận.
8. Hệ thống ghi AuditLog cho thao tác xác nhận thu COD thành công, gồm Admin thực hiện, Order liên quan, số tiền được ghi nhận, thời điểm và kết quả.
9. Nếu ghi AuditLog thất bại, hệ thống thử lại tối đa 3 lần; nếu vẫn thất bại, ghi lỗi vào Technical Log. Không rollback thao tác thu COD đã thành công và không thực hiện lại thao tác thu tiền chỉ vì AuditLog lỗi.
10. Hệ thống thông báo kết quả thành công.

**Luồng thay thế/ngoại lệ:**
- Order chưa ở trạng thái `Delivered`: không cho phép xác nhận; giữ nguyên trạng thái thanh toán.
- Order đã ở trạng thái `Paid`: không cho phép ghi nhận lần thứ hai.
- Hai Admin xác nhận đồng thời: chỉ một thao tác được ghi nhận thành công.
- Transaction thất bại: rollback bản ghi và giữ trạng thái `Unpaid`.
- Request được gửi lại sau khi mất phản hồi: xử lý idempotent, không tạo bản ghi xác nhận trùng.

**Quy tắc nghiệp vụ:**
- Admin chỉ xác nhận đã thu tiền, không nhập số tiền thực thu.
- Số tiền được ghi nhận tự động bằng tổng tiền COD trong snapshot Order.
- Chỉ xác nhận khi Order `Delivered` và thanh toán `Unpaid`.
- Mỗi Order chỉ có tối đa một lần ghi nhận COD thành công.
- Bản ghi xác nhận thành công không được sửa/xóa trong MVP.
- Trạng thái thanh toán độc lập với trạng thái Order; Order `Delivered` nhưng `Unpaid` vẫn hợp lệ.
- Không tự động chuyển trạng thái Order khi xác nhận COD.
- Thao tác xác nhận COD thành công phải được ghi AuditLog; lỗi ghi AuditLog không rollback việc xác nhận COD, áp dụng retry tối đa 3 lần rồi ghi Technical Log.

**Use Case liên quan:** UC-A09 – Manage Orders; UC-A10 – Update Order Status; UC-C07 – View COD Payment Information; UC-C08 – View My Orders; UC-A17 – Manage Audit Log.

### 6.8. UC-A18: Xem và quản lý thông báo vận hành Admin

| Thuộc tính | Nội dung |
|---|---|
| Mã Use Case | UC-A18 |
| Tên Use Case | View and Manage Notifications |
| Actor chính | Admin |
| Mục tiêu | Cho phép Admin xem, lọc, phân trang, đọc và xóa các thông báo vận hành thuộc tài khoản Admin của mình. |
| Tiền điều kiện | Admin đã đăng nhập bằng session hợp lệ; tài khoản Admin được xác thực và có quyền truy cập khu vực thông báo. |
| Hậu điều kiện thành công | Danh sách/chi tiết được hiển thị đúng phạm vi; trạng thái đọc, thao tác xóa và badge chưa đọc phản ánh kết quả Backend xác nhận. |
| Phạm vi ngoài Use Case | Tạo thông báo được kích hoạt bởi sự kiện Order, Inventory, AI, System, Security và Backup tương ứng; kết quả khóa/mở khóa Customer trả trực tiếp bằng Toast cho Admin, không tạo thông báo Admin. |

**Các nhóm sự kiện tạo thông báo Admin:**
- **Order:** Customer tạo Order thành công; Order ở Pending Confirmation quá thời hạn xác nhận 24 giờ.
- **Inventory:** Biến thể đạt hoặc thấp hơn ngưỡng tồn kho thấp đang cấu hình; biến thể hết hàng khi tồn kho bằng 0. Không gửi lặp trong cùng một đợt tồn kho thấp/hết hàng; nếu tồn kho phục hồi trên ngưỡng rồi lại giảm xuống, có thể tạo cảnh báo mới.
- **AI:** Tạo embedding ảnh sản phẩm thất bại.
- **System:** Cùng một lỗi ảnh hưởng chức năng quan trọng (ví dụ Place Order hoặc cập nhật Inventory) xảy ra ít nhất 3 lần trong 5 phút. Lỗi đơn lẻ được xử lý an toàn chỉ ghi Technical Log.
- **Security:** 5 lần đăng nhập Admin thất bại liên tiếp trong 10 phút; hoặc 5 lần truy cập trái quyền trong 10 phút; hoặc một sự cố nghiêm trọng do hệ thống xác định. Mỗi lần truy cập trái quyền thuộc phạm vi AuditLog tạo một bản ghi riêng; sự cố bảo mật được ghi vào AuditLog, chi tiết điều tra kỹ thuật ghi vào Technical Log. Khi đạt ngưỡng, tạo một Admin Notification cho mỗi sự cố, không tạo lặp cho từng lần thử; nếu sự cố đã khắc phục rồi tái diễn, có thể tạo cảnh báo mới. Nội dung Notification chỉ gồm loại sự cố, mức độ, thời điểm và thông tin khái quát cần thiết; không chứa thông tin xác thực/dữ liệu nhạy cảm. Không tự động khóa tài khoản Admin.
- **Backup:** Mỗi lần sao lưu PostgreSQL hằng ngày thành công; hoặc thất bại sau lần chạy ban đầu và tối đa 3 lần retry cách nhau 5 phút. Chỉ phát thông báo thất bại sau khi cả 4 lần đều thất bại. Mỗi lần thử ghi thời điểm, nguyên nhân và kết quả vào Technical Log. Sao lưu thành công thông báo với tiêu đề “Sao lưu dữ liệu thành công”, thời điểm hoàn tất và trạng thái; không hiển thị đường dẫn lưu trữ hoặc thông tin kỹ thuật nhạy cảm. Giữ 7 bản sao lưu thành công gần nhất; sao lưu lỗi không được tính hợp lệ và không làm mất các bản sao lưu hợp lệ trước đó.

**Luồng sự kiện chính – Xem danh sách thông báo:**
1. Admin mở khu vực Thông báo.
2. Backend xác thực session, xác định tài khoản Admin từ session và kiểm tra quyền truy cập; không lấy AdminID từ Frontend.
3. Backend lấy danh sách thông báo thuộc tài khoản Admin hiện tại, sắp xếp thời điểm tạo mới nhất trước; nếu trùng thời điểm, dùng ID/thứ tự tạo làm tiêu chí phụ ổn định.
4. Hệ thống hiển thị 10 thông báo/trang; mỗi thông báo gồm tiêu đề, nội dung tóm tắt, loại, thời điểm tạo và trạng thái đã đọc/chưa đọc.
5. Thông báo chưa đọc được phân biệt trực quan bằng dấu hiệu không chỉ dựa vào màu sắc.
6. Backend trả số lượng chưa đọc thực tế; badge hiển thị tối đa `99+` nhưng không giới hạn số đếm thực tế.
7. Chỉ xem danh sách không làm thay đổi trạng thái đọc.

**Luồng thay thế – Lọc và phân trang:**
- Admin lọc theo một trong sáu nhóm `Order`, `Inventory`, `AI`, `System`, `Security`, `Backup`; đồng thời lọc theo trạng thái `Tất cả`, `Chưa đọc`, `Đã đọc`.
- Khi thay đổi bộ lọc, hệ thống tải lại từ trang 1. Nếu tải thất bại, giữ nguyên bộ lọc trước đó và hiển thị lỗi.
- Admin chuyển trang; hệ thống giữ nguyên bộ lọc và không tự đánh dấu đã đọc.
- Nếu trang hiện tại không còn dữ liệu sau khi xóa, chuyển về trang trước gần nhất còn dữ liệu.
- Nếu chưa có thông báo, hiển thị “Bạn chưa có thông báo nào.” Nếu bộ lọc không có kết quả, hiển thị “Không có thông báo thuộc loại này.” Không hiển thị phân trang khi danh sách trống.
- Mỗi lần Admin đăng nhập hoặc tải lại trang, hệ thống lấy danh sách và badge mới nhất từ Backend. Trạng thái đọc/xóa được lưu tập trung và giữ nguyên qua các lần đăng nhập. MVP không yêu cầu WebSocket hoặc cập nhật thời gian thực.

**Luồng thay thế – Xem chi tiết và đánh dấu đã đọc:**
1. Admin chọn một thông báo.
2. Backend xác thực session và quyền sở hữu thông báo trước khi trả nội dung chi tiết.
3. Hệ thống hiển thị tiêu đề, nội dung, loại và thời gian tạo.
4. Nếu thông báo chưa đọc, Backend cập nhật sang đã đọc; giao diện chỉ cập nhật trạng thái/badge sau khi Backend xác nhận thành công.
5. Admin có thể đánh dấu một hoặc tất cả thông báo đã đọc. Không có chức năng đánh dấu trở lại chưa đọc.
6. Nội dung chi tiết chỉ hiển thị thông tin cần thiết để nhận biết sự kiện; không hiển thị mật khẩu, token, API Key, đường dẫn lưu trữ hoặc thông tin kỹ thuật nhạy cảm.

**Luồng thay thế – Xóa thông báo:**
1. Admin chọn xóa một hoặc nhiều thông báo thuộc tài khoản của mình.
2. Nếu lựa chọn có ít nhất một thông báo chưa đọc, hệ thống hiển thị xác nhận: **“Có thông báo chưa đọc, bạn có muốn xóa không?”**; với xóa nhiều chỉ hiển thị một lần.
3. Nếu tất cả thông báo được chọn đều đã đọc, không yêu cầu xác nhận bổ sung.
4. Admin chọn Hủy thì không xóa thông báo nào; chọn Tiếp tục thì Backend kiểm tra lại session, quyền sở hữu và sự tồn tại rồi xóa toàn bộ lựa chọn hợp lệ.
5. Sau khi Backend trả kết quả, hệ thống cập nhật danh sách và badge theo dữ liệu thực tế. Nếu chỉ xóa thành công một phần, giữ lại thông báo thất bại và thông báo rõ số lượng/kết quả.

**Luồng thay thế – Điều hướng đến nghiệp vụ liên quan:**
- Thông báo Order mới/quá hạn có thể mở trang quản lý Order tương ứng.
- Thông báo Inventory mở khu vực quản lý tồn kho hoặc biến thể liên quan.
- Thông báo AI mở khu vực sản phẩm/ảnh có embedding thất bại.
- Thông báo System và Backup hiển thị chi tiết; không bắt buộc điều hướng đến trang riêng.
- Thông báo Security có thể mở AuditLog với bộ lọc bảo mật và ưu tiên bản ghi cùng sự cố nếu có mã sự kiện liên kết. Điều hướng chỉ phục vụ tra cứu, không tự thực hiện hành động bảo mật; nếu không có bản ghi liên quan, hiển thị thông báo phù hợp và cho phép xem AuditLog thông thường.
- Nếu dữ liệu liên quan đã bị xóa, ẩn hoặc không còn quyền truy cập, hiển thị thông báo dữ liệu không khả dụng; không gây lỗi và không thay đổi trạng thái nghiệp vụ.

**Luồng thay thế và ngoại lệ:**
- **A1 – Session hết hạn, không hợp lệ hoặc bị thu hồi:** Backend từ chối request; yêu cầu Admin đăng nhập lại, không tiếp tục thao tác.
- **A2 – Không có quyền Admin hoặc Admin thay đổi ID/URL/request body:** Backend từ chối; mọi thao tác đều kiểm tra session, vai trò và quyền sở hữu, không chỉ kiểm tra ở Frontend.
- **A3 – Tải danh sách hoặc badge thất bại:** Hiển thị lỗi và cho phép thử lại; không tự đặt số chưa đọc về 0, giữ bộ lọc/trạng thái dữ liệu gần nhất nếu có.
- **A4 – Tải chi tiết thất bại:** Không đánh dấu đã đọc; hiển thị lỗi và cho phép thử lại.
- **A5 – Đánh dấu đã đọc thất bại:** Giữ trạng thái chưa đọc và badge; chỉ cập nhật sau xác nhận Backend.
- **A6 – Xóa thất bại:** Giữ lại thông báo chưa xóa thành công; badge không bị cập nhật sai; hiển thị lỗi và cho phép thử lại.
- **A7 – Một thông báo đã bị xóa/không còn tồn tại:** Bỏ qua bản ghi không còn tồn tại; chỉ xử lý bản ghi còn tồn tại và thuộc Admin hiện tại.
- **A8 – Không xác định được người nhận:** Backend không gửi thông báo cho tài khoản khác; ghi Technical Log và không rollback sự kiện nghiệp vụ đã thành công.
- **A9 – Retry tạo thông báo:** Mỗi sự kiện chỉ tạo một thông báo; dùng Event ID hoặc cơ chế tương đương để chống trùng. Lỗi tạo thông báo không rollback sự kiện nghiệp vụ.
- **A10 – Sự cố tiếp diễn/tái diễn:** Không tạo thông báo lặp trong cùng sự cố. Nếu đã khắc phục và tái diễn, có thể tạo thông báo mới.
- **A11 – Nội dung hoặc dữ liệu liên quan thay đổi:** Thông báo giữ nội dung cần thiết tại thời điểm sự kiện; không tự xóa khi dữ liệu Order/Product/Variant thay đổi. Nội dung do Backend tạo và xử lý an toàn chống XSS.
- **A12 – Lỗi kết nối hoặc thao tác một phần:** Không thay đổi trạng thái/badge ngoài kết quả Backend xác nhận; thông báo rõ kết quả từng phần.

**Quy tắc nghiệp vụ liên quan:**
- Áp dụng FR-NOTIF-01 đến FR-NOTIF-12 trong `functional-requirements.md` và ADM-AC-41 đến ADM-AC-62 trong `acceptance-criteria.md`.
- Áp dụng mục 7.8 trong `requirements.md`.
- Áp dụng NFR-SEC-04, NFR-SEC-AUTH-02, NFR-SEC-AUTH-04, NFR-REL-01, NFR-REL-02, NFR-REL-04, NFR-LOG-01 và NFR-LOG-02 trong `non-functional-requirements.md`.
- Thời gian do Backend ghi nhận, hiển thị UTC+7; sắp xếp mới nhất trước và có tiêu chí phụ ổn định.
- Không giới hạn tổng số thông báo Admin; giữ đến khi Admin chủ động xóa. Xóa thông báo chỉ xóa Notification tương ứng, không xóa AuditLog hoặc Technical Log.
- Xem danh sách/chi tiết, lọc, phân trang, đánh dấu đã đọc hoặc xóa Notification không tạo AuditLog. Lỗi kỹ thuật phát sinh vẫn được ghi Technical Log khi cần.
- Nếu ghi AuditLog thất bại sau tối đa 3 lần retry nhưng sự cố đủ điều kiện cảnh báo, vẫn tạo Admin Notification; không giả định đã có bản ghi AuditLog. Notification có thể điều hướng đến AuditLog nhưng phải xử lý trạng thái không có bản ghi liên quan.
- Nếu tạo Notification thất bại, không rollback nghiệp vụ hoặc AuditLog đã thành công; retry theo FR-NOTIF. Nếu vẫn thất bại, ghi Technical Log; không tạo AuditLog mới chỉ để ghi lỗi Notification và không chạy lại nghiệp vụ.
- Admin chỉ xem thông báo thuộc tài khoản Admin của mình; không xem/quản lý thông báo Customer.
- Khóa/mở khóa Customer chỉ tạo thông báo cho Customer và Toast trực tiếp cho Admin; không tạo In-app Notification cho Admin.
- Không yêu cầu WebSocket, Push Notification, Email/SMS hoặc hệ thống quản lý sự cố riêng trong MVP.

### 6.9. UC-G05: Quản lý giỏ hàng Guest

| Thuộc tính | Nội dung |
|---|---|
| Mã Use Case | UC-G05 |
| Tên Use Case | Manage Guest Cart |
| Actor chính | Guest |
| Mục tiêu | Cho phép Guest thêm, xem, cập nhật số lượng và xóa sản phẩm trong giỏ tạm mà không cần đăng nhập. |
| Tiền điều kiện | Guest truy cập website; trình duyệt cho phép sử dụng localStorage. |
| Hậu điều kiện thành công | Các Cart Line được lưu trong localStorage và giao diện phản ánh đúng dữ liệu giỏ Guest. |
| Phạm vi ngoài Use Case | Đồng bộ sang Customer Cart thuộc UC-C04; đặt hàng thuộc UC-C06 và yêu cầu đăng nhập. |

**Luồng sự kiện chính:**
1. Guest mở giỏ; Frontend đọc dữ liệu Guest Cart từ localStorage.
2. Hệ thống hiển thị sản phẩm, Variant và Quantity của từng Cart Line.
3. Guest thêm một Variant vào giỏ. Nếu Variant chưa có, tạo Cart Line; nếu đã có, tăng Quantity trên dòng hiện tại.
4. Guest có thể thay đổi Quantity hoặc xóa Cart Line.
5. Frontend lưu thay đổi vào localStorage và cập nhật số lượng hiển thị.
6. Hệ thống kiểm tra trạng thái Variant và tồn kho để hiển thị cảnh báo; Cart không giữ chỗ tồn kho.

**Luồng thay thế và ngoại lệ:**
- **A1 – Quantity vượt tồn kho:** Giữ nguyên Quantity và cảnh báo; không tự giảm số lượng.
- **A2 – Variant ngừng kinh doanh:** Giữ Cart Line, hiển thị cảnh báo và chặn Checkout với Variant đó.
- **A3 – Product/Variant không còn tồn tại:** Không cho phép dùng dòng đó để Checkout; thông báo và cho phép Guest xóa dòng.
- **A4 – localStorage không khả dụng hoặc dữ liệu không đọc được:** Hiển thị lỗi phù hợp; không giả định dữ liệu đã lưu thành công.
- **A5 – Guest xóa Cart Line:** Xóa dòng tương ứng khỏi localStorage; thao tác xóa lặp lại không tạo lại dòng.
- **A6 – Guest chọn Checkout:** Yêu cầu đăng nhập; sau đăng nhập/đăng ký chuyển sang UC-C04 để đồng bộ.

**Quy tắc nghiệp vụ:**
- Guest Cart lưu tạm bằng localStorage; không cần đăng nhập.
- Mỗi Variant chỉ có một Cart Line; thêm lại cùng Variant làm tăng Quantity.
- Cho phép cập nhật Quantity và xóa Cart Line.
- Cart không giữ chỗ tồn kho; Quantity vượt tồn kho được giữ và cảnh báo.
- Variant ngừng kinh doanh được giữ trong Cart nhưng chặn Checkout.
- UC-G05 không thực hiện đồng bộ hoặc tạo Order.

**Use Case liên quan:** UC-G01 – Browse Products; UC-G02 – View Product Detail; UC-C04 – Sync Guest Cart; UC-C06 – Place Order.

### 6.10. UC-C04: Đồng bộ giỏ hàng Guest

| Thuộc tính | Nội dung |
|---|---|
| Mã Use Case | UC-C04 |
| Tên Use Case | Sync Guest Cart |
| Actor chính | Customer |
| Mục tiêu | Đồng bộ Guest Cart vào Customer Cart sau khi đăng nhập hoặc đăng ký thành công. |
| Tiền điều kiện | Customer vừa đăng nhập/đăng ký thành công; session hợp lệ; Guest Cart có thể được đọc. |
| Hậu điều kiện thành công | Customer Cart được cập nhật theo quy tắc merge; Guest Cart chỉ bị xóa sau khi Backend xác nhận thành công. |
| Phạm vi ngoài Use Case | Đăng nhập/đăng ký thuộc UC-G06/UC-G07; quản lý Customer Cart thuộc UC-C03; đặt hàng thuộc UC-C06. |

**Luồng sự kiện chính:**
1. Sau xác thực thành công, Frontend đọc Guest Cart và gửi yêu cầu đồng bộ kèm Request ID/idempotency key.
2. Backend xác thực session, tự xác định Customer từ session và lấy Customer Cart hiện tại.
3. Backend kiểm tra từng Cart Line Guest về sự tồn tại của Product/Variant và trạng thái kinh doanh.
4. Với Variant hợp lệ, Backend gộp Quantity nếu đã có trong Customer Cart; nếu chưa có thì tạo Cart Line.
5. Nếu Quantity sau khi gộp vượt tồn kho, giữ nguyên Quantity và trả cảnh báo.
6. Variant ngừng kinh doanh được giữ trong Customer Cart kèm cảnh báo, nhưng chặn Checkout.
7. Product/Variant đã xóa hoặc không còn tồn tại được bỏ qua riêng lẻ; kết quả được thông báo cho Customer.
8. Backend hoàn tất transaction và trả kết quả.
9. Chỉ sau xác nhận thành công, Frontend xóa Guest Cart đã gửi; các thay đổi phát sinh sau khi gửi request phải được giữ lại.

**Luồng thay thế và ngoại lệ:**
- **A1 – Guest Cart rỗng:** Không thay đổi Customer Cart.
- **A2 – Variant trùng:** Gộp Quantity vào Cart Line hiện có, không tạo dòng trùng.
- **A3 – Product/Variant đã xóa:** Bỏ qua riêng dòng không còn tồn tại; vẫn đồng bộ các dòng hợp lệ.
- **A4 – Quantity vượt tồn kho:** Giữ nguyên Quantity và cảnh báo; không tự giảm.
- **A5 – Variant ngừng kinh doanh:** Giữ dòng và cảnh báo; chặn Checkout.
- **A6 – Retry cùng Request ID:** Không merge Quantity lần thứ hai; trả kết quả đã xử lý.
- **A7 – Lỗi hệ thống/transaction:** Rollback toàn bộ Customer Cart; giữ nguyên Guest Cart để retry.
- **A8 – Session hết hạn/bị thu hồi hoặc Customer bị khóa:** Từ chối đồng bộ; không thay đổi Customer Cart và không xóa Guest Cart.
- **A9 – Guest Cart thay đổi trong lúc xử lý:** Chỉ xóa phiên bản/dữ liệu đã đồng bộ thành công; giữ Cart Line được thêm hoặc thay đổi sau khi gửi request.

**Quy tắc nghiệp vụ:**
- Đồng bộ sau đăng nhập/đăng ký thành công; Customer Cart lưu tại Backend, Guest Cart lưu localStorage.
- Cùng Variant thì gộp Quantity; đồng bộ idempotent.
- Không giữ chỗ tồn kho; Quantity vượt tồn kho được giữ và cảnh báo.
- Variant ngừng kinh doanh được giữ nhưng chặn Checkout.
- Dòng đã xóa được bỏ qua riêng lẻ; lỗi hệ thống phải rollback toàn bộ.
- Chỉ xóa Guest Cart sau xác nhận thành công của Backend.

**Use Case liên quan:** UC-G05 – Manage Guest Cart; UC-C03 – Manage Cart; UC-G06 – Register; UC-G07 – Login; UC-C06 – Place Order.

### 6.11. UC-C06: Đặt hàng

| Thuộc tính | Nội dung |
|---|---|
| Mã Use Case | UC-C06 |
| Tên Use Case | Place Order |
| Actor chính | Customer |
| Mục tiêu | Tạo Order từ Cart và thông tin Checkout đã được Customer kiểm tra, xác nhận. |
| Tiền điều kiện | Customer đăng nhập bằng tài khoản Active và session hợp lệ; Customer Cart có ít nhất một Cart Line có thể Checkout. |
| Hậu điều kiện thành công | Order được tạo với snapshot đã xác nhận; tồn kho và lượt Coupon được cập nhật nguyên tử; Order bắt đầu Pending Confirmation và Unpaid. |
| Phạm vi ngoài Use Case | Quản lý Cart thuộc UC-C03; đồng bộ Guest Cart thuộc UC-C04; Admin xử lý Order thuộc UC-A09/UC-A10. |

**Luồng sự kiện chính:**
1. Customer mở Checkout từ Customer Cart.
2. Hệ thống hiển thị Cart Line, Quantity, giá, Coupon (nếu có), phí vận chuyển, tổng tiền và địa chỉ giao hàng.
3. Customer kiểm tra/chọn địa chỉ, Coupon và xác nhận thông tin Checkout.
4. Khi Customer nhấn “Đặt hàng”, Frontend tạo Request từ đúng Cart Line, Quantity, giá và lựa chọn đã xác nhận; Request có Idempotency Key.
5. Backend tiếp nhận Request, xác thực session và xác định Customer từ session.
6. Backend đối chiếu giá từng sản phẩm và phí vận chuyển trong Request với giá trị hiện hành tại thời điểm tiếp nhận; đồng thời kiểm tra Coupon còn hiệu lực và đáp ứng điều kiện áp dụng. Nếu giá/phí không khớp hoặc Coupon không hợp lệ, Backend từ chối toàn bộ Request, thông báo rõ giá trị Customer đã xác nhận và giá trị hiện tại/lý do không hợp lệ, giữ Cart và yêu cầu Customer kiểm tra/xác nhận lại.
7. Nếu các kiểm tra tại bước 6 hợp lệ, Backend tiếp tục kiểm tra Product/Variant, trạng thái kinh doanh, tồn kho, giới hạn lượt Coupon trong transaction và dữ liệu giao hàng theo các quy tắc đã thống nhất.
8. Nếu hợp lệ, Backend tạo Order, Order Details và snapshot sản phẩm/Variant/Quantity/giá/phí vận chuyển/Coupon/Discount/địa chỉ; đồng thời trừ tồn kho và ghi nhận lượt Coupon trong cùng transaction.
9. Order được tạo ở trạng thái Pending Confirmation, thanh toán Unpaid; tổng tiền = Subtotal - Discount + Shipping Fee, đơn vị VND nguyên.
10. Sau transaction thành công, hệ thống chỉ xóa Cart Line thuộc Request đã xử lý; Cart Line được thêm hoặc thay đổi sau thời điểm gửi Request được giữ lại.
11. Hệ thống trả kết quả và hiển thị Order cho Customer.

**Luồng thay thế và ngoại lệ:**
- **A1 – Guest chưa đăng nhập:** Yêu cầu đăng nhập; không tạo Order.
- **A2 – Session hết hạn/bị thu hồi hoặc Customer bị khóa trước khi Backend tiếp nhận Request:** Từ chối; không tạo Order, không trừ kho/Coupon và giữ Cart.
- **A3 – Giá thay đổi trước khi Customer nhấn “Đặt hàng”:** Hiển thị giá/tổng tiền mới và yêu cầu xác nhận lại; nếu Customer không xác nhận thì giữ Cart.
- **A4 – Giá sản phẩm hoặc phí vận chuyển thay đổi sau khi Customer xác nhận nhưng trước khi Backend tiếp nhận Request:** Nếu giá/phí hiện hành không khớp dữ liệu Customer đã xác nhận, từ chối toàn bộ Request; thông báo giá/phí đã xác nhận và giá/phí hiện tại; không tự áp dụng giá/phí mới; giữ Cart và yêu cầu Customer kiểm tra/xác nhận lại.
- **A5 – Giá sản phẩm hoặc phí vận chuyển thay đổi sau khi Backend đã tiếp nhận Request hợp lệ và Order được tạo:** Không ghi đè dữ liệu trong Request; Order dùng snapshot đã tiếp nhận. Thay đổi giá/phí sau đó chỉ áp dụng cho Request/Order tiếp theo.
- **A6 – Phí vận chuyển hoặc Coupon thay đổi trước khi Customer xác nhận Checkout:** Hiển thị lại thông tin và yêu cầu xác nhận; không tự đặt hàng khi Customer chưa xác nhận.
- **A7 – Coupon không còn hiệu lực hoặc không đáp ứng điều kiện tại thời điểm Backend tiếp nhận Request:** Từ chối toàn bộ Request, thông báo rõ lý do, không tự bỏ Coupon hoặc tính lại giá để tạo Order; giữ Cart. Nếu Coupon hợp lệ tại thời điểm tiếp nhận nhưng lượt sử dụng cuối bị Request khác chiếm trước trong transaction, từ chối Request, giữ Cart và không ghi nhận lượt Coupon.
- **A8 – Variant ngừng kinh doanh/không tồn tại hoặc tồn kho không đủ:** Từ chối toàn bộ Request; không tạo Order một phần hoặc trừ kho một phần; giữ Cart.
- **A9 – Địa chỉ/thông tin giao hàng không hợp lệ:** Từ chối Request; giữ Cart.
- **A10 – Transaction thất bại:** Rollback Order, Order Details, snapshot, tồn kho và lượt Coupon; giữ Cart.
- **A11 – Retry do mất phản hồi:** Cùng Idempotency Key trả về kết quả trước đó; không tạo Order hoặc trừ kho/Coupon lần thứ hai.
- **A12 – Cart thay đổi sau khi nhấn “Đặt hàng”:** Request giữ nguyên dữ liệu tại thời điểm nhấn; khi thành công chỉ xóa Cart Line thuộc Request.

**Quy tắc nghiệp vụ:**
- Chỉ Customer có session hợp lệ và tài khoản Active mới được đặt hàng.
- Giá hiển thị trong Cart chỉ mang tính tham khảo; Checkout phải được Customer xác nhận.
- Giá sản phẩm và phí vận chuyển trong Request phải khớp giá trị hiện hành tại thời điểm Backend tiếp nhận và giá trị Customer đã xác nhận. Nếu không khớp, từ chối toàn bộ Request, thông báo giá/phí đã xác nhận và giá/phí hiện tại, giữ Cart và yêu cầu xác nhận lại; không tự áp dụng giá/phí mới.
- Coupon trong Request phải còn hiệu lực và đáp ứng điều kiện áp dụng tại thời điểm Backend tiếp nhận. Giới hạn lượt Coupon vẫn được kiểm tra lại trong transaction tạo Order để xử lý cạnh tranh lượt; nếu thất bại, từ chối toàn bộ Request và giữ Cart.
- Khi Backend tiếp nhận Request hợp lệ và Order được tạo thành công, dữ liệu và lựa chọn của Request được cố định; thay đổi sau đó không ghi đè Order.
- Tạo Order, snapshot, trừ tồn kho và ghi nhận lượt Coupon phải nguyên tử.
- Nếu điều kiện bắt buộc không hợp lệ, từ chối toàn bộ Request, giữ Cart và không tự điều chỉnh dữ liệu đã xác nhận.
- Dùng Idempotency Key để ngăn tạo Order trùng; chỉ xóa Cart Line thuộc Request sau khi tạo Order thành công.

**Use Case liên quan:** UC-C03 – Manage Cart; UC-C04 – Sync Guest Cart; UC-C05 – Apply Coupon; UC-C07 – View COD Payment Information; UC-A09 – Manage Orders; UC-A10 – Update Order Status.

### 6.12. UC-C11: Customer hủy đơn hàng

| Thuộc tính | Nội dung |
|---|---|
| Mã Use Case | UC-C11 |
| Tên Use Case | Cancel Order |
| Actor chính | Customer |
| Mục tiêu | Cho phép Customer hủy Order của chính mình khi Order ở Pending Confirmation. |
| Tiền điều kiện | Customer đăng nhập bằng session hợp lệ; Order tồn tại và thuộc Customer hiện tại. |
| Hậu điều kiện thành công | Order chuyển Cancelled; tồn kho và lượt Coupon (nếu có) được hoàn nguyên đúng một lần; lịch sử, AuditLog và thông báo được ghi nhận. |
| Phạm vi ngoài Use Case | Admin từ chối/hủy Order hoặc hủy Shipping sau 3 lần giao thất bại thuộc UC-A10. |

**Luồng sự kiện chính:**
1. Customer mở danh sách hoặc chi tiết Order của mình.
2. Hệ thống xác thực session, quyền sở hữu và trạng thái Order.
3. Nếu Order đang Pending Confirmation, hệ thống hiển thị chức năng hủy.
4. Customer chọn hủy; hệ thống yêu cầu nhập lý do.
5. Customer nhập lý do và xác nhận.
6. Backend xác thực lại session, quyền sở hữu, trạng thái và lý do.
7. Backend chuyển Order sang Cancelled, hoàn tồn kho các Variant và khôi phục lượt Coupon (nếu có) trong cùng transaction; thao tác idempotent và chỉ một lần.
8. Hệ thống ghi lịch sử trạng thái bất biến, AuditLog và tạo Customer In-app Notification sau khi hủy thành công.
9. Hệ thống thông báo kết quả cho Customer.

**Luồng thay thế và ngoại lệ:**
- **A1 – Order không thuộc Customer:** Từ chối; không tiết lộ dữ liệu Order của tài khoản khác.
- **A2 – Order không ở Pending Confirmation:** Từ chối. Customer không được tự hủy Confirmed, Shipping, Delivered, Rejected hoặc Cancelled.
- **A3 – Thiếu lý do hoặc chưa xác nhận:** Không thực hiện hủy.
- **A4 – Admin đồng thời xác nhận/từ chối:** Chỉ thao tác chuyển trạng thái hợp lệ đầu tiên thành công; không hoàn kho/Coupon hoặc gửi thông báo trùng.
- **A5 – Transaction hoàn kho/Coupon thất bại:** Rollback toàn bộ; Order giữ trạng thái trước đó.
- **A6 – Request hủy được gửi lại:** Idempotent; không hoàn kho/Coupon hoặc tạo sự kiện hủy trùng.
- **A7 – AuditLog thất bại:** Retry tối đa 3 lần; nếu vẫn thất bại ghi Technical Log; không rollback việc hủy đã thành công hoặc chạy lại nghiệp vụ.
- **A8 – Notification thất bại:** Retry/dedupe; không rollback Order đã hủy hoặc AuditLog đã thành công.

**Quy tắc nghiệp vụ:**
- Customer chỉ tự hủy Order Pending Confirmation và bắt buộc có lý do.
- Backend kiểm tra quyền sở hữu và trạng thái trước khi cập nhật.
- Hoàn tồn kho và khôi phục Coupon (nếu có) trong cùng transaction, đúng một lần.
- Ghi lịch sử trạng thái, AuditLog và Customer In-app Notification sau khi hủy thành công.
- Customer không được tự hủy Confirmed hoặc Shipping; ngoại lệ Admin hủy Shipping sau 3 lần giao thất bại thuộc UC-A10.

**Use Case liên quan:** UC-C08 – View My Orders; UC-C09 – View Order Detail; UC-C10 – Track Order Status; UC-A10 – Update Order Status; UC-A17 – Manage Audit Log; UC-C14 – Manage Notifications.

### 6.13. UC-A07: Quản lý tồn kho

| Thuộc tính | Nội dung |
|---|---|
| Mã Use Case | UC-A07 |
| Tên Use Case | Manage Inventory |
| Actor chính | Admin |
| Mục tiêu | Cho phép Admin theo dõi và điều chỉnh tồn kho theo từng Product Variant, đồng thời lưu lịch sử biến động kho. |
| Tiền điều kiện | Admin đăng nhập bằng session hợp lệ; Product Variant tồn tại. |
| Hậu điều kiện thành công | Tồn kho được cập nhật; InventoryAdjustment lưu bất biến số lượng trước/sau, Admin và thời điểm. Không yêu cầu nhập lý do/ghi chú. |
| Phạm vi ngoài Use Case | Xem InventoryAdjustment thuộc UC-A08; trừ/hoàn kho do Order thuộc UC-C06, UC-C11 và UC-A10. |

**Luồng sự kiện chính:**
1. Admin truy cập khu vực quản lý tồn kho.
2. Backend xác thực session/quyền Admin và trả tồn kho theo từng Product Variant.
3. Admin chọn Variant và nhập số tồn kho mục tiêu mới (`stockQuantity`).
4. Nếu giảm tồn kho, hệ thống hiển thị thông tin thay đổi và yêu cầu xác nhận; Admin có thể hủy trước khi xác nhận.
5. Backend kiểm tra lại Variant, số lượng, quyền Admin và tồn kho hiện tại.
6. Backend tính mức chênh lệch so với tồn kho hiện tại và xác định tồn kho sau điều chỉnh; từ chối nếu dữ liệu không hợp lệ hoặc kết quả âm.
7. Backend cập nhật tồn kho và tạo InventoryAdjustment gồm số lượng trước/sau, Admin và thời điểm trong cùng transaction.
8. Sau khi cập nhật tồn kho và InventoryAdjustment thành công, hệ thống ghi AuditLog cho thao tác điều chỉnh kho, gồm Admin thực hiện, Variant liên quan, số lượng trước/sau, thời điểm và kết quả.
9. Nếu ghi AuditLog thất bại, hệ thống retry tối đa 3 lần; nếu vẫn thất bại, ghi Technical Log. Không rollback điều chỉnh kho đã thành công và không tự thực hiện lại thao tác nghiệp vụ chỉ vì AuditLog lỗi.
10. Hệ thống thông báo kết quả và hiển thị tồn kho mới.

**Luồng thay thế và ngoại lệ:**
- **A1 – Số lượng không hợp lệ:** Từ chối; không thay đổi tồn kho hoặc tạo InventoryAdjustment.
- **A2 – Giảm kho khiến tồn kho âm:** Từ chối; tồn kho giữ nguyên.
- **A4 – Admin hủy xác nhận giảm kho:** Không cập nhật tồn kho và không tạo InventoryAdjustment.
- **A5 – Variant không tồn tại/đã xóa:** Từ chối thao tác.
- **A6 – Order đồng thời trừ/hoàn kho:** Backend xử lý nhất quán, ngăn oversell, tồn kho âm và lost update; không làm thay đổi snapshot Order.
- **A7 – Transaction thất bại:** Rollback cả cập nhật tồn kho và InventoryAdjustment.
- **A8 – InventoryAdjustment đã tạo:** Không cho phép sửa hoặc xóa lịch sử qua chức năng quản trị.
- **A9 – AuditLog thất bại:** Retry tối đa 3 lần; nếu vẫn thất bại ghi Technical Log; không rollback cập nhật tồn kho/InventoryAdjustment đã thành công và không chạy lại thao tác điều chỉnh.

**Quy tắc nghiệp vụ:**
- Tồn kho quản lý riêng theo từng Variant và không bao giờ âm.
- Admin không bắt buộc nhập lý do/ghi chú khi điều chỉnh tăng/giảm tồn kho; giảm kho phải xác nhận.
- Cập nhật tồn kho và tạo InventoryAdjustment nằm trong cùng transaction.
- InventoryAdjustment lưu số lượng trước/sau, Admin và thời điểm; lịch sử bất biến.
- Điều chỉnh kho thành công phải được ghi AuditLog; lỗi ghi AuditLog không rollback nghiệp vụ, retry tối đa 3 lần rồi ghi Technical Log.
- Variant đã được sử dụng trong Order không được xóa cứng.
- MVP không có module nhập hàng riêng; Admin tăng tồn kho bằng chức năng điều chỉnh có lịch sử.
- Điều chỉnh kho không thay đổi snapshot hoặc Quantity của Order đã tạo.
- Ngưỡng tồn kho thấp mặc định là 5/Variant và Admin có thể cấu hình.

**Use Case liên quan:** UC-A01 – Manage Products; UC-A06 – Manage Product Variants; UC-A08 – View Inventory Adjustments; UC-C06 – Place Order; UC-C11 – Cancel Order; UC-A10 – Update Order Status.

## 7. Ràng buộc phi chức năng
Tất cả Use Case trong tài liệu phải tuân thủ các yêu cầu phi chức năng đã thống nhất tại [docs/non-functional-requirements.md](non-functional-requirements.md). NFR quy định chất lượng và giới hạn vận hành của hệ thống, không tạo thêm Actor hoặc Use Case nghiệp vụ mới. Các luồng AI Visual Search và AuditLog tiếp tục tuân thủ những ràng buộc chuyên biệt đã xác định ở Step 1.8.

