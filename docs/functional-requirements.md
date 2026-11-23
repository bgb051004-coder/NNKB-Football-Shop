# Functional Requirements – NNKB Football Shop

## Quy ước mã
- `FR-AUTH-*`: xác thực và tài khoản ở mức nền tảng.
- `FR-CART-*`: giỏ hàng Guest và Customer.
- `FR-CAT-*`, `FR-PROD-*`, `FR-INV-*`, `FR-ORD-*`, `FR-COUPON-*`, `FR-CUSTOMER-*`, `FR-DASH-*`, `FR-AI-*`: yêu cầu theo module.
- `ADM-FR-*`: yêu cầu chức năng phía Admin.
- `FR-CUS-*`: yêu cầu chi tiết CUS-01.
- Mỗi mã yêu cầu chỉ được định nghĩa một lần trong tài liệu. Các phần tổng quan tham chiếu mã đã định nghĩa, không cấp lại mã cho nội dung khác.

## 1. Authentication và Guest Cart – yêu cầu nền tảng đã thống nhất

### 1.1. Authentication

| Mã | Yêu cầu | Actor |
|---|---|---|
| FR-AUTH-01 | Hệ thống cho phép Guest đăng ký tài khoản Customer. | Guest |
| FR-AUTH-02 | Hệ thống cho phép Customer và Admin đăng nhập, đăng xuất. | Customer, Admin |
| FR-AUTH-03 | Hệ thống chỉ cấp Role Customer cho tài khoản đăng ký công khai. | Guest |
| FR-AUTH-04 | Tài khoản Admin ban đầu được tạo thủ công trong quá trình thiết lập hệ thống. | Admin |
| FR-AUTH-05 | Backend phải xác thực session và kiểm tra quyền trước khi thực hiện chức năng được bảo vệ. | Customer, Admin |
| FR-AUTH-06 | Customer chỉ được truy cập dữ liệu thuộc tài khoản của mình. | Customer |

### 1.2. Guest Cart

| Mã | Yêu cầu | Actor |
|---|---|---|
| FR-CART-01 | Guest được thêm sản phẩm vào giỏ hàng mà không cần đăng nhập. | Guest |
| FR-CART-02 | Giỏ hàng Guest được lưu tạm trên trình duyệt bằng localStorage. | Guest |
| FR-CART-03 | Khi Guest đăng nhập hoặc đăng ký, hệ thống đồng bộ giỏ tạm với giỏ hàng tài khoản. | Customer |
| FR-CART-04 | Khi đồng bộ, hệ thống gộp số lượng nếu cùng biến thể sản phẩm xuất hiện trong hai giỏ. | Customer |
| FR-CART-05 | Backend phải xác minh sản phẩm, biến thể, giá và tồn kho trước khi chấp nhận giỏ hàng để đặt hàng. | Customer |
| FR-CART-06 | Người dùng phải đăng nhập trước khi hoàn tất đặt hàng. | Customer |

Lưu ý: Đây là các yêu cầu nền tảng đã thống nhất ở Step 1.2. Quy tắc chi tiết về đồng bộ giỏ, số lượng, kiểm tra tồn kho và đặt hàng sẽ được đặc tả ở Step 1.7.

## 2. Yêu cầu chức năng tổng quan theo module

### 2.1. Authentication & User Management
Module này triển khai các yêu cầu `FR-AUTH-01` đến `FR-AUTH-06` và các yêu cầu chi tiết `FR-CUS-*` liên quan đến CUS-01. Hồ sơ và địa chỉ Customer được đặc tả ở CUS-02.

### 2.2. Catalog Management

| Mã | Yêu cầu chức năng |
|---|---|
| FR-CAT-01 | Admin có thể quản lý danh mục sản phẩm (Category). |
| FR-CAT-02 | Admin có thể quản lý đội bóng (Team). |
| FR-CAT-03 | Admin có thể quản lý mùa giải (Season). |
| FR-CAT-04 | Customer và Guest có thể xem thông tin phân loại sản phẩm. |

Quy tắc: dữ liệu Category, Team hoặc Season đang được sản phẩm sử dụng không được xóa cứng; Admin có thể ngừng sử dụng.

### 2.3. Product Management

| Mã | Yêu cầu chức năng |
|---|---|
| FR-PROD-01 | Admin có thể quản lý thông tin sản phẩm. |
| FR-PROD-02 | Admin có thể quản lý nhiều hình ảnh cho một sản phẩm. |
| FR-PROD-03 | Admin có thể quản lý các biến thể kích thước. |
| FR-PROD-04 | Admin có thể thực hiện đầy đủ 11 chức năng Product Management đã thống nhất. |
| FR-PROD-05 | Customer và Guest có thể xem danh sách và chi tiết sản phẩm. |
| FR-PROD-06 | Customer và Guest có thể tìm kiếm và lọc sản phẩm. |

Chi tiết và tiêu chí nghiệm thu cho 11 chức năng sẽ được phân rã tại Step 1.6. Không tự diễn giải hoặc cắt giảm phạm vi 11 chức năng đã thống nhất.

### 2.4. Inventory Management

| Mã | Yêu cầu chức năng |
|---|---|
| FR-INV-01 | Admin có thể theo dõi tồn kho theo từng biến thể sản phẩm. |
| FR-INV-02 | Admin có thể ghi nhận nhập kho và điều chỉnh kho. |
| FR-INV-03 | Hệ thống lưu lịch sử biến động kho. |
| FR-INV-04 | Hệ thống kiểm tra tồn kho khi đặt hàng. |
| FR-INV-05 | Hệ thống cập nhật tồn kho theo các quy tắc xử lý đơn hàng đã thống nhất. |

Quy tắc đã chốt: không cho phép tồn kho âm; mọi lần nhập hoặc điều chỉnh kho phải có lịch sử; ngưỡng cảnh báo mặc định là 5 sản phẩm cho mỗi biến thể kích thước và Admin được phép thay đổi.

### 2.5. Cart Management
Module này triển khai `FR-CART-01` đến `FR-CART-06`. Customer có thể quản lý giỏ hàng tài khoản; Guest cart được lưu localStorage; giỏ được đồng bộ sau đăng nhập/đăng ký và gộp số lượng theo cùng biến thể. Chi tiết xử lý thuộc Step 1.7.

### 2.6. Order & COD Management

| Mã | Yêu cầu chức năng |
|---|---|
| FR-ORD-01 | Customer có thể tạo đơn hàng khi đã đăng nhập. |
| FR-ORD-02 | Hệ thống lưu thông tin người nhận và địa chỉ giao hàng. |
| FR-ORD-03 | Hệ thống lưu thông tin sản phẩm, biến thể, số lượng và giá tại thời điểm đặt hàng. |
| FR-ORD-04 | Hệ thống tính tổng tiền đơn hàng theo công thức đã thống nhất. |
| FR-ORD-05 | Hệ thống quản lý trạng thái đơn hàng. |
| FR-ORD-06 | Customer có thể xem đơn hàng của mình. |
| FR-ORD-07 | Customer có thể hủy đơn khi đáp ứng điều kiện nghiệp vụ. |
| FR-ORD-08 | Admin có thể cập nhật trạng thái đơn hàng theo luồng hợp lệ. |
| FR-ORD-09 | Admin có thể ghi nhận trạng thái thanh toán COD độc lập với trạng thái đơn hàng. |

Công thức: `Total Amount = Subtotal - Discount + Shipping Fee`. Phí vận chuyển và thông tin sản phẩm/giá được lưu snapshot tại thời điểm tạo đơn. MVP chỉ hỗ trợ COD; giao hàng được mô phỏng và cập nhật thủ công. Chi tiết vòng đời đơn, điều kiện hủy và tồn kho thuộc Step 1.7.

### 2.7. Coupon Management

| Mã | Yêu cầu chức năng |
|---|---|
| FR-COUPON-01 | Admin có thể tạo và quản lý Coupon. |
| FR-COUPON-02 | Admin có thể cấu hình điều kiện áp dụng Coupon. |
| FR-COUPON-03 | Customer có thể nhập Coupon khi đặt hàng. |
| FR-COUPON-04 | Hệ thống kiểm tra tính hợp lệ của Coupon. |
| FR-COUPON-05 | Hệ thống ghi nhận lịch sử sử dụng Coupon. |

### 2.8. Customer Management

| Mã | Yêu cầu chức năng |
|---|---|
| FR-CUSTOMER-01 | Admin có thể xem danh sách khách hàng. |
| FR-CUSTOMER-02 | Admin có thể tìm kiếm khách hàng. |
| FR-CUSTOMER-03 | Admin có thể xem thông tin chi tiết khách hàng. |
| FR-CUSTOMER-04 | Admin có thể xem lịch sử mua hàng của khách hàng. |

Giới hạn MVP: không có chức năng khóa hoặc mở khóa tài khoản Customer.

### 2.9. Dashboard & Statistics

| Mã | Yêu cầu chức năng |
|---|---|
| FR-DASH-01 | Dashboard hiển thị tổng doanh thu. |
| FR-DASH-02 | Dashboard hiển thị tổng số đơn hàng. |
| FR-DASH-03 | Dashboard thống kê đơn hàng theo trạng thái. |
| FR-DASH-04 | Dashboard hiển thị sản phẩm bán chạy. |
| FR-DASH-05 | Dashboard hiển thị sản phẩm tồn kho thấp. |
| FR-DASH-06 | Dashboard thống kê doanh thu theo thời gian. |

Dashboard phải sử dụng dữ liệu thực tế. Quy tắc tính toán cụ thể sẽ được xác định ở bước phân tích Dashboard tương ứng.

### 2.10. AI Visual Product Search

| Mã | Yêu cầu chức năng |
|---|---|
| FR-AI-01 | Người dùng có thể tải ảnh lên để tìm sản phẩm tương đồng. |
| FR-AI-02 | Người dùng có thể chụp ảnh nếu trình duyệt và thiết bị hỗ trợ camera. |
| FR-AI-03 | Hệ thống kiểm tra ảnh đầu vào trước khi xử lý. |
| FR-AI-04 | AI Service sử dụng CLIP pretrained để tạo embedding. |
| FR-AI-05 | Hệ thống tìm kiếm embedding tương đồng bằng pgvector. |
| FR-AI-06 | Hệ thống trả về danh sách sản phẩm theo mức độ tương đồng. |
| FR-AI-07 | AI Visual Search không được mô tả là chức năng xác minh hàng chính hãng. |

## 3. Yêu cầu chức năng – Admin

| Mã | Yêu cầu chức năng | Mô tả |
|---|---|---|
| ADM-FR-01 | Quản lý tài khoản Admin | Admin đăng nhập, đăng xuất, xem/cập nhật thông tin cá nhân và đổi mật khẩu. |
| ADM-FR-02 | Quản lý Category | Thêm, xem, cập nhật và ngừng sử dụng danh mục. |
| ADM-FR-03 | Quản lý Team | Thêm, xem, cập nhật và ngừng sử dụng đội bóng. |
| ADM-FR-04 | Quản lý Season | Thêm, xem, cập nhật và ngừng sử dụng mùa giải. |
| ADM-FR-05 | Quản lý sản phẩm | Quản lý thông tin, hình ảnh, kích thước và trạng thái sản phẩm. |
| ADM-FR-06 | Quản lý tồn kho | Xem, nhập, điều chỉnh và theo dõi lịch sử tồn kho theo từng biến thể kích thước. |
| ADM-FR-07 | Cảnh báo tồn kho thấp | Cảnh báo khi tồn kho của biến thể nhỏ hơn hoặc bằng ngưỡng cấu hình; mặc định là 5. |
| ADM-FR-08 | Quản lý đơn hàng | Xem danh sách, tìm kiếm, xem chi tiết và cập nhật trạng thái đơn hàng theo quy tắc nghiệp vụ. |
| ADM-FR-09 | Quản lý COD | Ghi nhận đơn hàng đã thu tiền hoặc chưa thu tiền. |
| ADM-FR-10 | Quản lý Coupon | Tạo, xem, cập nhật, bật/tắt Coupon và thiết lập điều kiện sử dụng. |
| ADM-FR-11 | Quản lý khách hàng | Xem danh sách, thông tin và lịch sử đơn hàng của khách hàng. |
| ADM-FR-12 | Dashboard | Hiển thị 6 nhóm thống kê kinh doanh đã được phê duyệt. |
| ADM-FR-13 | Cấu hình phí vận chuyển | Xem và cập nhật phí vận chuyển cố định. |

### 3.1. Quy tắc chức năng bổ sung
- `ADM-FR-02`, `ADM-FR-03`, `ADM-FR-04`: không xóa cứng dữ liệu phân loại đang được sản phẩm sử dụng; thay vào đó cho phép ngừng sử dụng.
- `ADM-FR-06`: không cho phép tồn kho âm; mọi lần nhập hoặc điều chỉnh kho phải có lịch sử ghi nhận.
- `ADM-FR-07`: ngưỡng cảnh báo mặc định là 5 sản phẩm cho mỗi biến thể kích thước; Admin được phép thay đổi.
- `ADM-FR-08`: chỉ cập nhật trạng thái đơn theo luồng hợp lệ; không chuyển đơn đã giao trở lại trạng thái đang xử lý.
- `ADM-FR-09`: trạng thái thanh toán độc lập với trạng thái xử lý đơn hàng.
- `ADM-FR-11`: MVP không bao gồm khóa hoặc mở khóa tài khoản Customer.
- `ADM-FR-13`: thay đổi phí vận chuyển không làm thay đổi các đơn hàng đã được tạo trước đó.

Lưu ý: `ADM-FR-05` sẽ được phân rã chi tiết hơn tại Step 1.6.

## 4. Functional Requirements – CUS-01: Quản lý tài khoản Customer

| Mã | Yêu cầu chức năng | Mức độ |
|---|---|---|
| FR-CUS-01 | Hệ thống cho phép Guest đăng ký tài khoản Customer. | Must |
| FR-CUS-02 | Hệ thống yêu cầu họ và tên khi đăng ký. | Must |
| FR-CUS-03 | Hệ thống kiểm tra định dạng và tính duy nhất của email. | Must |
| FR-CUS-04 | Hệ thống yêu cầu mật khẩu tối thiểu 8 ký tự, chứa ít nhất một chữ cái và một chữ số. | Must |
| FR-CUS-05 | Hệ thống yêu cầu xác nhận mật khẩu khi đăng ký. | Must |
| FR-CUS-06 | Hệ thống tự động đăng nhập sau khi đăng ký thành công. | Must |
| FR-CUS-07 | Tài khoản đăng ký mới được Backend gán Role Customer. | Must |
| FR-CUS-08 | Hệ thống cho phép Customer đăng nhập bằng email và mật khẩu. | Must |
| FR-CUS-09 | Hệ thống cho phép Customer đăng xuất. | Must |
| FR-CUS-10 | Hệ thống sử dụng express-session để quản lý trạng thái đăng nhập. | Must |
| FR-CUS-11 | Mật khẩu phải được băm bằng bcrypt trước khi lưu. | Must |
| FR-CUS-12 | Hệ thống cho phép Customer đổi mật khẩu sau khi xác minh mật khẩu hiện tại. | Must |
| FR-CUS-13 | Hệ thống kiểm tra mật khẩu mới theo chính sách mật khẩu đã thống nhất. | Must |
| FR-CUS-14 | Sau khi đổi mật khẩu thành công, hệ thống hủy các session khác và giữ session hiện tại. | Must |
| FR-CUS-15 | Hệ thống không cho phép Customer tự thay đổi Role. | Must |
| FR-CUS-16 | Hệ thống không cho phép Customer thay đổi email trong MVP. | Must |
| FR-CUS-17 | Hệ thống không cung cấp chức năng quên hoặc khôi phục mật khẩu trong MVP. | Out of Scope |
| FR-CUS-18 | Admin không có chức năng đặt lại mật khẩu Customer trong MVP. | Out of Scope |
| FR-CUS-19 | Hệ thống chỉ cho phép Customer truy cập và quản lý tài khoản của chính mình. | Must |
| FR-CUS-20 | Hệ thống không hỗ trợ ảnh đại diện Customer trong MVP. | Out of Scope |
| FR-CUS-21 | Số điện thoại không bắt buộc trong hồ sơ cá nhân. | Must |

### 4.1. Ghi chú CUS-01
- `FR-CUS-17`, `FR-CUS-18` và `FR-CUS-20` là giới hạn phạm vi, không phải chức năng cần triển khai.
- Quản lý hồ sơ cá nhân chi tiết thuộc CUS-02.
- Quản lý địa chỉ giao hàng thuộc CUS-02.
- Họ tên/số điện thoại cập nhật trong hồ sơ thuộc CUS-02.
- Email là định danh đăng nhập, không thay đổi trong MVP.
- Đổi mật khẩu thuộc CUS-01.

## 5. Functional Requirements – CUS-02: Quản lý hồ sơ cá nhân và địa chỉ giao hàng

### 5.1. Quản lý hồ sơ cá nhân

| Mã | Yêu cầu chức năng | Mức độ |
|---|---|---|
| FR-CUS-21 | Hệ thống cho phép Customer không cung cấp số điện thoại trong hồ sơ cá nhân. | Must |
| FR-CUS-22 | Hệ thống cho phép Customer xem thông tin hồ sơ cá nhân của mình. | Must |
| FR-CUS-23 | Hệ thống cho phép Customer cập nhật họ và tên trong hồ sơ cá nhân. | Must |
| FR-CUS-24 | Hệ thống yêu cầu họ và tên không được để trống hoặc chỉ chứa khoảng trắng. | Must |
| FR-CUS-25 | Hệ thống cho phép Customer cập nhật số điện thoại trong hồ sơ cá nhân. | Must |
| FR-CUS-26 | Nếu Customer cung cấp số điện thoại trong hồ sơ, hệ thống phải kiểm tra tính hợp lệ của số điện thoại. | Must |
| FR-CUS-27 | Hệ thống không cho phép Customer thay đổi email đăng nhập trong MVP. | Must |
| FR-CUS-28 | Hệ thống không hỗ trợ tải lên hoặc thay đổi ảnh đại diện Customer trong MVP. | Out of Scope |

### 5.2. Quản lý địa chỉ giao hàng

| Mã | Yêu cầu chức năng | Mức độ |
|---|---|---|
| FR-CUS-29 | Hệ thống cho phép Customer xem danh sách địa chỉ giao hàng của mình. | Must |
| FR-CUS-30 | Hệ thống cho phép Customer thêm địa chỉ giao hàng mới. | Must |
| FR-CUS-31 | Hệ thống giới hạn tối đa 5 địa chỉ giao hàng cho mỗi Customer. | Must |
| FR-CUS-32 | Hệ thống yêu cầu tên người nhận và số điện thoại người nhận khi thêm địa chỉ giao hàng. | Must |
| FR-CUS-33 | Hệ thống cho phép địa chỉ giao hàng lấy mặc định tên và số điện thoại người nhận từ hồ sơ cá nhân nếu có. | Must |
| FR-CUS-34 | Hệ thống cho phép Customer chỉnh sửa riêng tên và số điện thoại người nhận tại từng địa chỉ giao hàng. | Must |
| FR-CUS-35 | Hệ thống yêu cầu địa chỉ giao hàng có đầy đủ Tỉnh/Thành phố, Phường/Xã và Địa chỉ chi tiết. | Must |
| FR-CUS-36 | Hệ thống cho phép Customer chỉnh sửa địa chỉ giao hàng của mình. | Must |
| FR-CUS-37 | Hệ thống cho phép Customer xóa địa chỉ giao hàng của mình nếu địa chỉ đó không bị ràng buộc bởi đơn hàng chưa hoàn tất. | Must |
| FR-CUS-38 | Hệ thống không cho phép Customer xóa địa chỉ đang được sử dụng trong đơn hàng chưa hoàn tất. | Must |
| FR-CUS-39 | Hệ thống tự động đặt địa chỉ đầu tiên được thêm làm địa chỉ mặc định. | Must |
| FR-CUS-40 | Hệ thống cho phép Customer lựa chọn đặt địa chỉ mới làm địa chỉ mặc định khi thêm địa chỉ tiếp theo. | Must |
| FR-CUS-41 | Nếu Customer không chọn địa chỉ mới làm mặc định, hệ thống giữ nguyên địa chỉ mặc định hiện tại. | Must |
| FR-CUS-42 | Hệ thống chỉ cho phép mỗi Customer có tối đa một địa chỉ giao hàng mặc định. | Must |
| FR-CUS-43 | Hệ thống cho phép Customer thay đổi địa chỉ giao hàng mặc định. | Must |
| FR-CUS-44 | Khi Customer xóa địa chỉ mặc định và vẫn còn địa chỉ khác, hệ thống tự động chọn địa chỉ đứng đầu danh sách còn lại làm mặc định. | Must |
| FR-CUS-45 | Khi Customer xóa địa chỉ duy nhất, hệ thống không yêu cầu phải duy trì địa chỉ mặc định. | Must |
| FR-CUS-46 | Hệ thống chỉ cho phép Customer xem và quản lý địa chỉ giao hàng thuộc tài khoản của mình. | Must |

### 5.3. Ghi chú CUS-02

- Hồ sơ cá nhân và địa chỉ giao hàng chỉ được Customer đã đăng nhập truy cập và quản lý.
- Số điện thoại trong hồ sơ cá nhân không bắt buộc; số điện thoại người nhận tại địa chỉ giao hàng là bắt buộc.
- Tên và số điện thoại người nhận tại địa chỉ giao hàng được phép khác với thông tin trong hồ sơ cá nhân.
- Khi Customer cập nhật hồ sơ cá nhân, thông tin người nhận tại các địa chỉ đã lưu không tự động thay đổi.
- Khi Customer chỉnh sửa hoặc xóa địa chỉ giao hàng, thông tin giao hàng đã được lưu trong đơn hàng trước đó không bị thay đổi.
- Việc xóa địa chỉ đang được sử dụng trong đơn hàng chưa hoàn tất phải bị từ chối.
- Quy tắc xác định trạng thái đơn hàng được xem là chưa hoàn tất sẽ được đối chiếu và thống nhất tại Step 1.7.
- Quy tắc định dạng số điện thoại cụ thể sẽ được xác định tại giai đoạn đặc tả validation.

## 0. Các nội dung chưa được đặc tả ở tài liệu này
- CUS-02: quản lý hồ sơ cá nhân và địa chỉ giao hàng.
- Step 1.6: phân rã và nghiệm thu 11 chức năng Product Management.
- Step 1.7: chi tiết giỏ hàng, đồng bộ, đặt hàng, COD, coupon trong checkout, trạng thái đơn và tồn kho.
- Step 1.8: chi tiết AI Visual Search.
- Step 1.9: yêu cầu phi chức năng tổng thể.
