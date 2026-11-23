## 1. Tiêu chí nghiệm thu – Phân hệ Admin

| Mã | Tiêu chí nghiệm thu |
|---|---|
| ADM-AC-01 | Admin có thể đăng nhập, đăng xuất và cập nhật thông tin tài khoản của mình. |
| ADM-AC-02 | Người không có quyền Admin không thể truy cập chức năng hoặc API dành riêng cho Admin. |
| ADM-AC-03 | Admin có thể quản lý Category, Team và Season. Dữ liệu đang được sản phẩm sử dụng không thể bị xóa cứng. |
| ADM-AC-04 | Admin có thể quản lý sản phẩm, hình ảnh và các phiên bản kích thước. |
| ADM-AC-05 | Admin có thể nhập và điều chỉnh tồn kho; hệ thống từ chối thao tác khiến tồn kho âm. |
| ADM-AC-06 | Hệ thống cảnh báo khi tồn kho của một phiên bản kích thước nhỏ hơn hoặc bằng 5 theo ngưỡng mặc định. |
| ADM-AC-07 | Admin có thể thay đổi ngưỡng cảnh báo tồn kho và hệ thống áp dụng ngưỡng mới. |
| ADM-AC-08 | Admin có thể xem đơn hàng và cập nhật trạng thái theo luồng hợp lệ. |
| ADM-AC-09 | Hệ thống không cho phép chuyển đơn đã giao trở lại trạng thái đang xử lý. |
| ADM-AC-10 | Admin có thể ghi nhận trạng thái thanh toán COD độc lập với trạng thái đơn hàng. |
| ADM-AC-11 | Admin có thể tạo, cập nhật, bật và tắt Coupon. |
| ADM-AC-12 | Admin có thể xem thông tin và lịch sử đơn hàng của khách hàng. |
| ADM-AC-13 | Dashboard hiển thị đủ 6 nhóm thống kê đã thống nhất và sử dụng dữ liệu thực tế. |
| ADM-AC-14 | Admin có thể cập nhật phí vận chuyển; đơn hàng cũ vẫn giữ nguyên phí đã lưu tại thời điểm đặt hàng. |
| ADM-AC-15 | MVP không có chức năng khóa hoặc mở khóa tài khoản khách hàng. |

Ghi chú:
- Tiêu chí nghiệm thu trên dùng để kiểm thử khi triển khai hệ thống.
- Các tiêu chí liên quan đến 11 chức năng quản lý sản phẩm sẽ được bổ sung và chi tiết hóa tại Step 1.6.

## 2. Tiêu chí nghiệm thu – CUS-01 Quản lý tài khoản Customer

Các tiêu chí dưới đây được xây dựng từ các quyết định CUS-01 đã thống nhất. Bộ tiêu chí này cần người dùng rà soát và xác nhận trước khi xem là bộ nghiệm thu chính thức.

| Mã | Tiêu chí nghiệm thu |
|---|---|
| CUS-AC-01 | Guest có thể đăng ký Customer bằng họ tên, email, mật khẩu và xác nhận mật khẩu hợp lệ. |
| CUS-AC-02 | Hệ thống từ chối đăng ký nếu thiếu họ tên hoặc email. |
| CUS-AC-03 | Hệ thống từ chối email sai định dạng hoặc đã được sử dụng. |
| CUS-AC-04 | Mật khẩu đăng ký phải có tối thiểu 8 ký tự, chứa ít nhất một chữ cái và một chữ số. |
| CUS-AC-05 | Hệ thống từ chối đăng ký nếu xác nhận mật khẩu không khớp. |
| CUS-AC-06 | Sau đăng ký thành công, hệ thống tự động đăng nhập Customer. |
| CUS-AC-07 | Tài khoản mới được gán Role Customer; Guest không thể tự chọn hoặc thay đổi Role. |
| CUS-AC-08 | Customer có thể đăng nhập bằng email và mật khẩu hợp lệ. |
| CUS-AC-09 | Hệ thống từ chối thông tin xác thực sai và không tiết lộ email có tồn tại hay không. |
| CUS-AC-10 | Customer đăng xuất thành công và session hiện tại bị hủy. |
| CUS-AC-11 | Customer đổi được mật khẩu khi cung cấp đúng mật khẩu hiện tại và mật khẩu mới đạt chính sách. |
| CUS-AC-12 | Hệ thống từ chối đổi mật khẩu nếu mật khẩu hiện tại không chính xác. |
| CUS-AC-13 | Hệ thống từ chối mật khẩu mới không đạt chính sách hoặc xác nhận mật khẩu mới không khớp. |
| CUS-AC-14 | Sau khi đổi mật khẩu thành công, Customer có thể sử dụng mật khẩu mới để đăng nhập. |
| CUS-AC-15 | Sau khi đổi mật khẩu, mọi session khác bị vô hiệu hóa và session hiện tại được giữ lại. |
| CUS-AC-16 | Customer không thể thay đổi email đăng nhập trong MVP. |
| CUS-AC-17 | Customer không thể tự thay đổi Role hoặc truy cập chức năng Admin. |
| CUS-AC-18 | Guest không truy cập được chức năng yêu cầu đăng nhập; hệ thống yêu cầu đăng nhập trước khi tiếp tục. |
| CUS-AC-19 | Customer chỉ có thể xem và quản lý dữ liệu tài khoản của chính mình. |
| CUS-AC-20 | Mật khẩu được lưu dưới dạng bcrypt hash, không lưu plaintext. |

### 2.1. Giới hạn phạm vi CUS-01 cần được kiểm tra khi nghiệm thu
- Không có chức năng quên hoặc khôi phục mật khẩu trong MVP.
- Admin không có chức năng đặt lại mật khẩu Customer trong MVP.
- Không hỗ trợ ảnh đại diện Customer trong MVP.
- Số điện thoại không bắt buộc trong hồ sơ cá nhân; phần kiểm tra chi tiết thuộc CUS-02.
- Quản lý hồ sơ và địa chỉ giao hàng chi tiết thuộc CUS-02.

## 3. Tiêu chí nghiệm thu – CUS-02 Quản lý hồ sơ cá nhân và địa chỉ giao hàng

**Trạng thái: Dự thảo chờ xác nhận**

Các tiêu chí dưới đây được xây dựng từ các quy tắc nghiệp vụ và yêu cầu chức năng CUS-02 đã thống nhất. Bộ tiêu chí cần được rà soát và xác nhận trước khi xem là bộ nghiệm thu chính thức.

### 3.1. Quản lý hồ sơ cá nhân

| Mã | Tiêu chí nghiệm thu |
|---|---|
| CUS-AC-21 | Customer đã đăng nhập có thể xem thông tin hồ sơ cá nhân của chính mình, bao gồm họ tên, email và số điện thoại nếu đã cung cấp. |
| CUS-AC-22 | Customer có thể cập nhật họ và tên trong hồ sơ cá nhân. |
| CUS-AC-23 | Hệ thống từ chối cập nhật hồ sơ nếu họ và tên bị bỏ trống hoặc chỉ chứa khoảng trắng. |
| CUS-AC-24 | Customer có thể cập nhật số điện thoại hoặc để trống số điện thoại trong hồ sơ cá nhân. |
| CUS-AC-25 | Hệ thống từ chối số điện thoại không hợp lệ nếu Customer cung cấp số điện thoại trong hồ sơ. |
| CUS-AC-26 | Customer không thể thay đổi email đăng nhập trong MVP. |
| CUS-AC-27 | Khi Customer cập nhật họ tên hoặc số điện thoại trong hồ sơ, thông tin người nhận tại các địa chỉ giao hàng đã lưu không tự động thay đổi. |

### 3.2. Xem và thêm địa chỉ giao hàng

| Mã | Tiêu chí nghiệm thu |
|---|---|
| CUS-AC-28 | Customer có thể xem danh sách địa chỉ giao hàng thuộc tài khoản của mình. |
| CUS-AC-29 | Customer có thể thêm địa chỉ giao hàng mới khi số lượng địa chỉ hiện tại chưa đạt giới hạn. |
| CUS-AC-30 | Hệ thống từ chối thêm địa chỉ mới nếu Customer đã có đủ 5 địa chỉ giao hàng. |
| CUS-AC-31 | Khi thêm địa chỉ, hệ thống tự điền tên và số điện thoại người nhận từ hồ sơ cá nhân nếu các thông tin này đã được cung cấp. |
| CUS-AC-32 | Customer có thể chỉnh sửa tên và số điện thoại người nhận riêng cho từng địa chỉ mà không làm thay đổi hồ sơ cá nhân. |
| CUS-AC-33 | Hệ thống yêu cầu tên người nhận và số điện thoại người nhận khi thêm địa chỉ giao hàng. |
| CUS-AC-34 | Hệ thống từ chối địa chỉ giao hàng nếu thiếu Tỉnh/Thành phố, Phường/Xã hoặc Địa chỉ chi tiết. |
| CUS-AC-35 | Hệ thống từ chối số điện thoại người nhận không hợp lệ. |
| CUS-AC-36 | Khi Customer thêm địa chỉ giao hàng đầu tiên, hệ thống tự động đặt địa chỉ đó làm địa chỉ mặc định. |
| CUS-AC-37 | Khi Customer thêm địa chỉ từ lần thứ hai trở đi, Customer có thể lựa chọn đặt địa chỉ mới làm mặc định. |
| CUS-AC-38 | Nếu Customer không chọn đặt địa chỉ mới làm mặc định, hệ thống giữ nguyên địa chỉ mặc định hiện tại. |
| CUS-AC-39 | Mỗi Customer chỉ có tối đa một địa chỉ giao hàng mặc định. |

### 3.3. Chỉnh sửa và xóa địa chỉ giao hàng

| Mã | Tiêu chí nghiệm thu |
|---|---|
| CUS-AC-40 | Customer có thể chỉnh sửa thông tin của địa chỉ giao hàng thuộc tài khoản của mình khi dữ liệu hợp lệ. |
| CUS-AC-41 | Khi Customer chỉnh sửa địa chỉ giao hàng, thông tin giao hàng đã được lưu trong các đơn hàng trước đó không bị thay đổi. |
| CUS-AC-42 | Customer có thể xóa địa chỉ giao hàng nếu địa chỉ đó không được sử dụng trong đơn hàng chưa hoàn tất. |
| CUS-AC-43 | Hệ thống từ chối xóa địa chỉ đang được sử dụng trong đơn hàng chưa hoàn tất. |
| CUS-AC-44 | Khi Customer xóa địa chỉ mặc định và vẫn còn địa chỉ khác, hệ thống tự động chọn địa chỉ đứng đầu danh sách còn lại làm mặc định. |
| CUS-AC-45 | Khi Customer xóa địa chỉ giao hàng duy nhất, hệ thống cho phép không còn địa chỉ mặc định. |

### 3.4. Thiết lập địa chỉ mặc định và phân quyền

| Mã | Tiêu chí nghiệm thu |
|---|---|
| CUS-AC-46 | Customer có thể chọn một địa chỉ giao hàng khác trong danh sách của mình làm địa chỉ mặc định. |
| CUS-AC-47 | Khi thiết lập địa chỉ mới làm mặc định, địa chỉ mặc định trước đó tự động mất trạng thái mặc định. |
| CUS-AC-48 | Customer không thể xem, chỉnh sửa, xóa hoặc thiết lập mặc định địa chỉ giao hàng thuộc tài khoản Customer khác. |
| CUS-AC-49 | Guest không thể truy cập chức năng xem, thêm, chỉnh sửa, xóa hoặc thiết lập địa chỉ giao hàng; hệ thống yêu cầu đăng nhập trước khi tiếp tục. |

### 3.5. Giới hạn phạm vi CUS-02 cần được kiểm tra khi nghiệm thu

- Không hỗ trợ ảnh đại diện Customer trong MVP.
- Email đăng nhập không được thay đổi trong MVP.
- Số điện thoại trong hồ sơ cá nhân không bắt buộc; số điện thoại người nhận tại địa chỉ giao hàng là bắt buộc.
- Không cho phép lưu quá 5 địa chỉ giao hàng cho một Customer.
- Không cho phép xóa địa chỉ đang được sử dụng trong đơn hàng chưa hoàn tất.
- Việc thay đổi hồ sơ hoặc địa chỉ giao hàng không làm thay đổi thông tin giao hàng đã được lưu trong đơn hàng trước đó.

## 0. Tiêu chí nghiệm thu các module còn lại
Các nhóm tiêu chí cho 11 chức năng Product Management, Inventory, Cart, Order/COD, Coupon, AI Visual Search và NFR tổng thể sẽ được bổ sung sau khi hoàn thành các bước phân tích tương ứng. Không xem việc chưa có tiêu chí trong tài liệu hiện tại là đã được nghiệm thu.