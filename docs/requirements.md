# Tài liệu yêu cầu hệ thống – NNKB Football Shop

## 1. Giả định và quyết định nghiệp vụ đã thống nhất

| Mã | Nội dung | Quyết định |
|---|---|---|
| ASM-01 | Mô hình kinh doanh | Một cửa hàng duy nhất quản lý toàn bộ hoạt động kinh doanh. |
| ASM-02 | Hình thức đặt hàng | Customer phải đăng nhập trước khi hoàn tất đặt hàng. |
| ASM-03 | Phạm vi giao hàng | Chỉ mô phỏng quy trình giao hàng để trình diễn; không tích hợp đơn vị vận chuyển thực tế. |
| ASM-04 | Giá bán | Các biến thể kích thước của cùng sản phẩm sử dụng chung một giá bán. |
| ASM-05 | Phí vận chuyển | Admin cấu hình một mức phí vận chuyển cố định cho cửa hàng. |
| ASM-06 | Tài khoản Admin | Tài khoản Admin ban đầu được tạo thủ công trong quá trình thiết lập hệ thống. |
| ASM-07 | Giỏ hàng Guest | Guest được thêm sản phẩm vào giỏ; giỏ được lưu tạm bằng localStorage. |
| ASM-08 | Đồng bộ giỏ hàng | Khi Guest đăng nhập hoặc đăng ký, giỏ tạm được đồng bộ với giỏ hàng Customer. |

### 1.1. Quy tắc nghiệp vụ bổ sung

**Đặt hàng và tài khoản**
- Guest có thể xem sản phẩm, tìm kiếm, lọc và sử dụng AI Visual Search mà không cần đăng nhập.
- Guest phải đăng nhập trước khi hoàn tất đặt hàng.
- Đăng ký thành công tự động đăng nhập Customer.
- Không hỗ trợ quên hoặc khôi phục mật khẩu trong MVP.
- Email đăng nhập không được thay đổi trong MVP.
- Số điện thoại không bắt buộc trong hồ sơ cá nhân; thông tin số điện thoại người nhận được xử lý trong luồng đặt hàng tại Step 1.7.
- Không hỗ trợ ảnh đại diện Customer trong MVP.
- Sau khi Customer đổi mật khẩu thành công, các session khác bị vô hiệu hóa; session hiện tại được giữ lại.

**Giao hàng**
- Khi đặt hàng, Customer cung cấp thông tin người nhận, số điện thoại và địa chỉ giao hàng.
- Hệ thống lưu thông tin giao hàng trong đơn hàng.
- Admin cập nhật trạng thái xử lý và giao hàng thủ công.
- Mỗi Order có tối đa 3 lần giao thất bại; từng lần phải có lý do, Backend ghi thời điểm và Admin thực hiện.
- Sau 3 lần giao thất bại, Admin có thể hủy Order đang Shipping với lý do bắt buộc; hệ thống hoàn tồn kho và khôi phục lượt Coupon (nếu có) trong cùng transaction, chỉ một lần. Hệ thống không tự động hủy và không cho phép lần giao thứ tư.
- Không tích hợp API của đơn vị vận chuyển.
- Không hỗ trợ tạo vận đơn hoặc theo dõi vị trí giao hàng thực tế.

**Giá sản phẩm**
- Giá bán được quản lý ở cấp sản phẩm.
- Các biến thể kích thước sử dụng chung giá bán.
- Khi Customer nhấn nút “Đặt hàng”, Frontend tạo Request từ bộ thông tin Checkout Customer đã xác nhận. Bộ dữ liệu Request được giữ nguyên trong suốt quá trình gửi, Backend tiếp nhận và xử lý.
- Mọi thay đổi từ Customer hoặc Admin phát sinh sau thời điểm nhấn nút không được ghi đè hoặc thay thế dữ liệu Request đang gửi/xử lý; chỉ áp dụng cho yêu cầu đặt hàng tiếp theo.
- Khi Backend tiếp nhận Request, phải đối chiếu giá sản phẩm và phí vận chuyển với giá trị hiện hành tại thời điểm tiếp nhận; đồng thời kiểm tra Coupon còn hiệu lực và đáp ứng điều kiện áp dụng. Nếu giá/phí không khớp hoặc Coupon không hợp lệ, Backend từ chối toàn bộ Request, thông báo rõ giá trị đã xác nhận và giá trị hiện tại/lý do không hợp lệ, giữ Cart và yêu cầu Customer kiểm tra/xác nhận lại; không tạo đơn một phần, không tự đổi giá/phí, bỏ Coupon hoặc thay đổi tổng tiền đã xác nhận.
- Backend vẫn kiểm tra tồn kho thực tế và giới hạn lượt Coupon trong transaction tạo Order; nếu điều kiện không đáp ứng, từ chối toàn bộ Request và giữ Cart.

**Phí vận chuyển**
- Admin cấu hình mức phí vận chuyển mặc định.
- Phí vận chuyển được tính vào tổng thanh toán.
- Phí vận chuyển đã được Customer xác nhận trong Request được giữ nguyên cho yêu cầu đó; thay đổi cấu hình sau khi Customer nhấn “Đặt hàng” chỉ áp dụng cho yêu cầu tiếp theo.
- Order tạo thành công lưu snapshot phí vận chuyển đã xác nhận.

**Công thức tính tiền**

`Total Amount = Subtotal - Discount + Shipping Fee`

### 1.2. Giới hạn giao hàng
Hệ thống chỉ mô phỏng nghiệp vụ giao hàng trong MVP. Việc cập nhật trạng thái giao hàng phục vụ quản lý và trình diễn, không khẳng định sản phẩm đã được bàn giao cho đơn vị vận chuyển thực tế.

### 1.3. Giới hạn thanh toán
- Chỉ hỗ trợ thanh toán COD.
- Không kết nối cổng thanh toán trực tuyến.
- Trạng thái thanh toán độc lập với trạng thái xử lý đơn hàng.
- Việc xác nhận đã thu tiền COD được ghi nhận thủ công trong hệ thống.
- COD có hai trạng thái thanh toán đã thống nhất: Chưa thanh toán và Đã thanh toán.

## 2. Actors, Roles và Permissions

### 2.1. Actors

| Actor | Mô tả |
|---|---|
| Guest | Người truy cập website chưa đăng nhập. |
| Customer | Khách hàng đã đăng ký và đăng nhập. |
| Admin | Người quản trị hệ thống. |

### 2.2. Roles
Database chỉ quản lý hai Role:
- `Admin`: Quản trị viên.
- `Customer`: Khách hàng.

Guest là Actor/trạng thái truy cập chưa xác thực, không phải Role được lưu trong database.

### 2.3. Quyền của từng Actor

**Guest**
- Xem danh sách và chi tiết sản phẩm.
- Xem Category, Team và Season.
- Tìm kiếm và lọc sản phẩm.
- Sử dụng AI Visual Product Search.
- Thêm, xem, cập nhật và xóa sản phẩm trong giỏ tạm trên trình duyệt.
- Đăng ký tài khoản Customer và đăng nhập.
- Không được hoàn tất đặt hàng nếu chưa đăng nhập.
- Không được truy cập trang quản trị hoặc dữ liệu cá nhân của Customer khác.

**Customer**
- Đăng nhập và đăng xuất tài khoản của mình.
- Sử dụng các chức năng công khai của Guest.
- Quản lý tài khoản, hồ sơ và địa chỉ giao hàng của mình.
- Quản lý giỏ hàng đã đăng nhập.
- Áp dụng coupon hợp lệ.
- Tạo đơn hàng và chọn phương thức COD.
- Xem đơn hàng và trạng thái đơn hàng của mình.
- Hủy đơn hàng nếu đơn hàng đang ở trạng thái cho phép hủy.
- Không được quản lý sản phẩm, tồn kho, khách hàng khác hoặc truy cập dashboard quản trị.

**Admin**
- Đăng nhập và đăng xuất tài khoản Admin của mình.
- Quản lý sản phẩm và các chức năng Product Management.
- Quản lý Category, Team và Season.
- Quản lý hình ảnh và biến thể sản phẩm.
- Quản lý tồn kho và lịch sử biến động kho.
- Quản lý đơn hàng và cập nhật trạng thái đơn hàng.
- Ghi nhận việc thu tiền COD.
- Quản lý Coupon.
- Xem danh sách, tìm kiếm, xem thông tin và lịch sử mua hàng của Customer.
- Xem Dashboard.
- Cấu hình phí vận chuyển.
- Quản lý thông tin tài khoản Admin của mình.
- Không được xem mật khẩu gốc hoặc mật khẩu đã băm của người dùng.
- Xem danh sách, tìm kiếm, xem thông tin, trạng thái và lịch sử mua hàng của Customer.
- Khóa/mở khóa tài khoản Customer theo quy tắc nghiệp vụ; thao tác khóa phải có lý do và xác nhận, thao tác mở khóa phải được xác nhận.
- Không được chỉnh sửa hồ sơ Customer, đặt lại mật khẩu Customer hoặc xóa tài khoản Customer.
- Không được xem mật khẩu gốc hoặc mật khẩu đã băm của người dùng.

### 2.4. Quy tắc xác thực và phân quyền

| Mã | Quy tắc |
|---|---|
| AUTH-01 | Backend phải xác thực và kiểm tra quyền truy cập đối với các API được bảo vệ. |
| AUTH-02 | Customer chỉ được xem và chỉnh sửa dữ liệu thuộc tài khoản của mình. |
| AUTH-03 | Đăng ký công khai chỉ cấp Role Customer; không cho phép tự đăng ký hoặc tự nâng quyền Admin. |
| AUTH-04 | API được bảo vệ phải kiểm tra session và quyền truy cập; khi đăng xuất, session hiện tại phải kết thúc. |
| AUTH-05 | Mật khẩu phải được băm bằng bcrypt; không lưu mật khẩu dạng văn bản và không cung cấp mật khẩu gốc cho Admin. |
| AUTH-06 | Guest được sử dụng giỏ hàng tạm nhưng phải đăng nhập trước khi hoàn tất đặt hàng. |
| AUTH-07 | Khi đồng bộ giỏ hàng, Backend phải kiểm tra lại sản phẩm, biến thể, giá và tồn kho. |

### 2.5. Quyết định về tài khoản Admin
- Tài khoản Admin ban đầu được tạo thủ công trong quá trình thiết lập hệ thống.
- Không có chức năng đăng ký Admin công khai.
- Không lưu mật khẩu mặc định hoặc thông tin bí mật trực tiếp trong mã nguồn/Git.
- Mật khẩu được xử lý bằng bcrypt.

### 2.6. Quyết định về giỏ hàng Guest
- Guest được thêm sản phẩm vào giỏ mà không cần đăng nhập.
- Giỏ Guest được lưu tạm bằng localStorage trên trình duyệt.
- Khi Guest đăng nhập hoặc đăng ký, hệ thống đồng bộ giỏ tạm với giỏ hàng Customer.
- Nếu hai giỏ có cùng biến thể sản phẩm, hệ thống gộp số lượng.
- Backend phải xác minh lại sản phẩm, biến thể, giá và tồn kho.
- Guest phải đăng nhập trước khi đặt hàng.
- Chi tiết quy tắc đồng bộ, xử lý số lượng và kiểm tra tồn kho được đặc tả tại Step 1.7.

## 3. Phân chia module chức năng tổng thể

Hệ thống có 10 module nghiệp vụ chính. Các module Backend được tổ chức trong cùng một ứng dụng Node.js + Express.js theo kiến trúc Modular Monolith. AI Service là dịch vụ riêng sử dụng Python + FastAPI.

### 3.1. Danh sách module

| Mã | Module | Trách nhiệm | Thành viên |
|---|---|---|---|
| MOD-01 | Authentication & User Management | Xác thực, tài khoản, hồ sơ, địa chỉ và phân quyền | Thành viên 1 |
| MOD-02 | Catalog Management | Quản lý Category, Team và Season | Thành viên 2 |
| MOD-03 | Product Management | Quản lý sản phẩm, hình ảnh, biến thể và 11 chức năng quản lý sản phẩm | Thành viên 2 |
| MOD-04 | Inventory Management | Quản lý tồn kho và lịch sử biến động kho | Thành viên 2 |
| MOD-05 | Cart Management | Quản lý giỏ hàng Guest và Customer | Thành viên 3 |
| MOD-06 | Order & COD Management | Đặt hàng, xử lý đơn hàng và thanh toán COD | Thành viên 3 |
| MOD-07 | Coupon Management | Quản lý và áp dụng mã giảm giá | Thành viên 3 |
| MOD-08 | Customer Management | Quản lý thông tin khách hàng và lịch sử mua hàng | Thành viên 1 phối hợp Thành viên 3 |
| MOD-09 | Dashboard & Statistics | Thống kê hoạt động kinh doanh | Thành viên 3 |
| MOD-10 | AI Visual Product Search | Tìm kiếm sản phẩm tương đồng bằng hình ảnh | Thành viên 3 |

### 3.2. Mô tả trách nhiệm từng module

**MOD-01 – Authentication & User Management**
- Đăng ký, đăng nhập, đăng xuất.
- Quản lý session và phân quyền.
- Quản lý hồ sơ cá nhân và địa chỉ giao hàng.
- Bảo vệ các chức năng yêu cầu xác thực.

**MOD-02 – Catalog Management**
- Quản lý Category, Team và Season.
- Cung cấp dữ liệu phân loại cho chức năng tìm kiếm và lọc.

**MOD-03 – Product Management**
- Quản lý thông tin sản phẩm.
- Quản lý hình ảnh và biến thể sản phẩm.
- Thực hiện đầy đủ 11 chức năng Product Management đã thống nhất; chi tiết được phân tích tại Step 1.6.

**MOD-04 – Inventory Management**
- Theo dõi tồn kho theo từng biến thể.
- Ghi nhận nhập kho và điều chỉnh kho.
- Lưu lịch sử biến động kho.
- Kiểm tra tồn kho phục vụ đặt hàng.
- Phối hợp cập nhật kho khi đơn hàng được tạo hoặc hủy theo quy tắc nghiệp vụ.

**MOD-05 – Cart Management**
- Quản lý giỏ hàng Guest và Customer.
- Thêm, sửa, xóa sản phẩm trong giỏ.
- Tính tạm tính.
- Đồng bộ giỏ Guest khi đăng nhập hoặc đăng ký.
- Gộp các sản phẩm cùng biến thể.
- Kiểm tra lại dữ liệu giỏ hàng trước khi đặt hàng.

**MOD-06 – Order & COD Management**
- Tạo và quản lý đơn hàng.
- Lưu thông tin người nhận và chi tiết sản phẩm tại thời điểm đặt.
- Tính tiền hàng, giảm giá và phí vận chuyển.
- Quản lý trạng thái đơn hàng.
- Hỗ trợ hủy đơn theo điều kiện.
- Ghi nhận thanh toán COD.

**MOD-07 – Coupon Management**
- Tạo, sửa và quản lý Coupon.
- Cấu hình và kiểm tra điều kiện giảm giá.
- Áp dụng Coupon vào đơn hàng.
- Ghi nhận lịch sử sử dụng Coupon.

**MOD-08 – Customer Management**
- Xem và tìm kiếm khách hàng.
- Xem thông tin khách hàng.
- Theo dõi lịch sử mua hàng.
- Khóa/mở khóa tài khoản Customer theo quyền Admin và quy tắc nghiệp vụ đã thống nhất; ghi AuditLog và gửi thông báo In-app cho Customer khi trạng thái thay đổi thành công. Admin nhận Toast/Success Message trực tiếp sau thao tác, không lưu thành thông báo trong trang thông báo Admin.

**MOD-09 – Dashboard & Statistics**
- Thống kê doanh thu.
- Thống kê đơn hàng.
- Thống kê đơn hàng theo trạng thái.
- Thống kê sản phẩm bán chạy.
- Thống kê sản phẩm tồn kho thấp.
- Thống kê doanh thu theo thời gian.

**MOD-10 – AI Visual Product Search**
- Tiếp nhận ảnh từ người dùng.
- Kiểm tra ảnh đầu vào.
- Gửi ảnh đến AI Service.
- Sử dụng CLIP pretrained để tạo embedding.
- Tìm kiếm vector tương đồng bằng pgvector.
- Trả về danh sách sản phẩm có hình ảnh tương đồng.
- Không xác minh tính chính hãng của sản phẩm.

### 3.3. Chức năng tìm kiếm sản phẩm
Hệ thống cung cấp ba phương thức:
1. Tìm kiếm thông thường theo tên sản phẩm, đội bóng, mùa giải và danh mục.
2. Lọc sản phẩm theo danh mục, đội bóng, mùa giải, loại áo, size và khoảng giá.
3. Tìm kiếm sản phẩm tương đồng bằng hình ảnh thông qua AI Visual Search.

Không thuộc phạm vi MVP:
- Tìm kiếm bằng giọng nói.
- Chatbot tư vấn sản phẩm.

### 3.4. Phạm vi Dashboard MVP

| Mã | Nhóm thống kê |
|---|---|
| DASH-01 | Tổng doanh thu |
| DASH-02 | Tổng số đơn hàng |
| DASH-03 | Số đơn hàng theo trạng thái |
| DASH-04 | Sản phẩm bán chạy |
| DASH-05 | Sản phẩm tồn kho thấp |
| DASH-06 | Doanh thu theo thời gian |

Quy tắc tính toán cụ thể sẽ được xác định trong quá trình phân tích chi tiết chức năng và nghiệp vụ.

### 3.5. Quan hệ phụ thuộc giữa các module

| Module | Module liên quan | Nội dung phối hợp |
|---|---|---|
| MOD-03 | MOD-02 | Gắn sản phẩm với Category, Team và Season |
| MOD-04 | MOD-03 | Quản lý tồn kho theo biến thể |
| MOD-05 | MOD-01, MOD-03, MOD-04 | Xác định người dùng, sản phẩm và tồn kho |
| MOD-06 | MOD-01, MOD-03, MOD-04, MOD-05, MOD-07 | Tạo đơn, kiểm tra tồn kho và tính giá |
| MOD-08 | MOD-01, MOD-06 | Quản lý thông tin khách hàng và lịch sử mua hàng |
| MOD-09 | MOD-03, MOD-04, MOD-06, MOD-08 | Tổng hợp dữ liệu thống kê |
| MOD-10 | MOD-03 | Sử dụng hình ảnh sản phẩm để tìm kiếm tương đồng |

### 3.6. Nguyên tắc phối hợp module
- Mỗi module có trách nhiệm nghiệp vụ riêng.
- Không chia 10 module nghiệp vụ thành 10 ứng dụng Backend độc lập.
- Các module nghiệp vụ trao đổi trong ứng dụng Modular Monolith.
- AI Service hoạt động riêng và giao tiếp với Backend thông qua API.
- Việc tạo đơn hàng và cập nhật tồn kho phải đảm bảo tính nhất quán dữ liệu.
- Dashboard chỉ tổng hợp dữ liệu, không tự ý thay đổi dữ liệu nghiệp vụ.
- Các module phải phối hợp kiểm thử toàn bộ luồng mua hàng trước khi nghiệm thu.

## 4. Phân hệ quản trị Admin

Admin chịu trách nhiệm quản lý và vận hành cửa hàng NNKB Football Shop.

### ADM-01. Quản lý tài khoản và bảo mật
- Đăng nhập, đăng xuất.
- Xem và cập nhật thông tin cá nhân.
- Đổi mật khẩu.
- Không cho phép đăng ký Admin công khai.
- Không hiển thị mật khẩu dạng văn bản thuần.

### ADM-02. Quản lý dữ liệu phân loại
- Quản lý Category, Team và Season.
- Hỗ trợ thêm, xem, cập nhật và ngừng sử dụng.
- Không cho phép xóa cứng dữ liệu phân loại đang được sản phẩm sử dụng.

### ADM-03. Quản lý sản phẩm

Admin được phép quản lý thông tin và dữ liệu sản phẩm áo bóng đá, bao gồm:

- Hiển thị danh sách sản phẩm theo phân trang; mặc định 10 sản phẩm/trang, cho phép chọn 10 hoặc 15 sản phẩm/trang.
- Thêm mới, cập nhật, xem chi tiết và xóa một hoặc nhiều sản phẩm theo quy tắc nghiệp vụ.
- Tìm kiếm sản phẩm theo mã, tên, đội bóng, mùa giải, danh mục và trạng thái.
- Sao chép một hoặc nhiều sản phẩm.
- Nhập và xuất dữ liệu sản phẩm bằng Excel (`.xlsx`), JSON (`.json`) và XML (`.xml`).
- Tùy chỉnh ẩn/hiện các cột trong bảng sản phẩm, khôi phục cấu hình mặc định và lưu cấu hình cho lần truy cập tiếp theo.
- Sử dụng phím tắt để thực hiện các thao tác quản lý sản phẩm.
- Quản lý thông tin hình ảnh và các biến thể kích thước thông qua các chức năng liên quan.

**Quy tắc nghiệp vụ tổng quan:**
- Mã sản phẩm do hệ thống tự động sinh, duy nhất và không cho phép Admin chỉnh sửa.
- Giá bán được quản lý ở cấp sản phẩm và áp dụng thống nhất cho tất cả kích thước.
- Sản phẩm được sao chép hoặc nhập mới có tồn kho ban đầu bằng 0.
- Sản phẩm được sao chép mặc định ở trạng thái Ẩn.
- Không cho phép xóa sản phẩm đã phát sinh trong đơn hàng để bảo toàn lịch sử giao dịch.
- Khi Import, hệ thống xử lý độc lập từng bản ghi; lỗi ở một bản ghi không làm hủy các bản ghi hợp lệ khác.

Chi tiết 11 chức năng được đặc tả tại `functional-requirements.md`, `use-case.md` và `acceptance-criteria.md` trong Step 1.6.

### ADM-04. Quản lý kho hàng
- Theo dõi tồn kho theo từng phiên bản kích thước.
- Nhập hàng, điều chỉnh số lượng và xem lịch sử biến động kho.
- Không cho phép tồn kho âm.
- Mặc định cảnh báo khi tồn kho của một phiên bản kích thước nhỏ hơn hoặc bằng 5.
- Ngưỡng cảnh báo có thể được Admin thay đổi.

### ADM-05. Quản lý đơn hàng và COD
- Xem danh sách và chi tiết đơn hàng.
- Xem danh sách, tìm kiếm theo mã Order/email Customer, lọc theo trạng thái Order và thanh toán, xem chi tiết.
- Cập nhật trạng thái đơn hàng theo luồng nghiệp vụ hợp lệ; ghi nhận tối đa 3 lần giao thất bại cho mỗi Order.
- Sau 3 lần giao thất bại, Admin có thể hủy Order Shipping với lý do; hoàn tồn kho và khôi phục Coupon (nếu có) nguyên tử, idempotent.
- Ghi nhận trạng thái thanh toán COD.
- Trạng thái thanh toán độc lập với trạng thái xử lý đơn hàng.
- Không chuyển đơn đã giao trở lại trạng thái đang xử lý.

### ADM-06. Quản lý Coupon
- Tạo, xem, cập nhật, bật và tắt mã giảm giá.
- Thiết lập thời gian hiệu lực, số lượng sử dụng và điều kiện áp dụng.
- Backend kiểm tra tính hợp lệ của Coupon khi khách đặt hàng.

### ADM-07. Quản lý khách hàng
- Xem danh sách và thông tin chi tiết khách hàng.
- Tìm kiếm khách hàng.
- Xem lịch sử đơn hàng.
- Admin được khóa/mở khóa tài khoản Customer. Khi khóa, bắt buộc nhập lý do và xác nhận; khi mở khóa, yêu cầu xác nhận và cho phép nhập lý do tùy chọn.
- Khóa tài khoản làm vô hiệu hóa toàn bộ session Customer; Customer bị khóa không thể đăng nhập hoặc sử dụng chức năng quản lý hồ sơ, địa chỉ, giỏ hàng, đặt hàng và tài khoản. Dữ liệu và giỏ hàng được giữ lại; các Order đã tồn tại vẫn được Admin tiếp tục xử lý.
- Mỗi lần khóa/mở khóa thành công phải ghi AuditLog và tạo In-app Notification cho Customer. Admin thực hiện thao tác chỉ nhận phản hồi thành công trực tiếp trên giao diện (Toast/Success Message), không tạo bản ghi trong trang thông báo Admin; nếu thao tác thất bại, giao diện hiển thị thông báo lỗi.

### ADM-08. Dashboard và thống kê
Dashboard gồm 6 nhóm: tổng doanh thu; tổng số đơn hàng; số lượng đơn hàng theo trạng thái; sản phẩm bán chạy; sản phẩm tồn kho thấp; doanh thu theo thời gian. Các thống kê phải được tính toán từ dữ liệu thực tế.

### ADM-09. Cấu hình phí vận chuyển
- Xem và cập nhật phí vận chuyển cố định.
- Phí vận chuyển mới áp dụng cho các đơn hàng được tạo sau khi cấu hình thay đổi.
- Đơn hàng cũ giữ nguyên phí vận chuyển tại thời điểm đặt hàng.

## 5. Phân hệ Customer – CUS-01 Quản lý tài khoản

### 5.1. Phạm vi
CUS-01 tập trung vào xác thực, định danh, bảo mật tài khoản Customer và cho phép Customer tự yêu cầu xóa tài khoản khi đáp ứng đầy đủ điều kiện. Quản lý hồ sơ cá nhân và địa chỉ giao hàng chi tiết thuộc CUS-02.

### 5.2. Chức năng thuộc MVP
- Đăng ký Customer.
- Đăng nhập và đăng xuất.
- Đổi mật khẩu.
- Xem thông tin tài khoản ở mức tổng quan; chi tiết hồ sơ thuộc CUS-02.
- Yêu cầu tự xóa tài khoản khi đáp ứng điều kiện nghiệp vụ.

### 5.3. Quy tắc nghiệp vụ CUS-01

| Mã | Quy tắc |
|---|---|
| CUS-BR-01 | Guest được phép đăng ký tài khoản Customer. |
| CUS-BR-02 | Họ và tên là thông tin bắt buộc khi đăng ký. |
| CUS-BR-03 | Email bắt buộc, đúng định dạng và không được trùng. |
| CUS-BR-04 | Email là định danh đăng nhập và không được thay đổi trong MVP. |
| CUS-BR-05 | Mật khẩu tối thiểu 8 ký tự, có ít nhất một chữ cái và một chữ số; không bắt buộc chữ hoa hoặc ký tự đặc biệt. |
| CUS-BR-06 | Mật khẩu phải được băm bằng bcrypt trước khi lưu. |
| CUS-BR-07 | Đăng ký thành công tự động đăng nhập Customer. |
| CUS-BR-08 | Tài khoản đăng ký công khai được Backend gán Role Customer. |
| CUS-BR-09 | Không hỗ trợ quên hoặc khôi phục mật khẩu trong MVP. |
| CUS-BR-10 | Admin không có chức năng đặt lại mật khẩu Customer trong MVP. |
| CUS-BR-11 | Số điện thoại không bắt buộc trong hồ sơ cá nhân. |
| CUS-BR-12 | Không hỗ trợ ảnh đại diện Customer trong MVP. |
| CUS-BR-13 | Đổi mật khẩu yêu cầu xác minh mật khẩu hiện tại. |
| CUS-BR-14 | Đổi mật khẩu thành công hủy các session khác và giữ session hiện tại. |
| CUS-BR-15 | Customer chỉ được truy cập và quản lý tài khoản của chính mình. |
| CUS-BR-16 | Chỉ Customer đang Active, có session hợp lệ, xác minh đúng mật khẩu hiện tại và xác nhận rõ ràng mới được yêu cầu tự xóa tài khoản. |
| CUS-BR-17 | Không cho phép xóa tài khoản nếu Customer còn Order Pending Confirmation, Confirmed hoặc Shipping. |
| CUS-BR-18 | Khi xóa thành công, hệ thống xóa Customer, hồ sơ, địa chỉ, Cart, toàn bộ Order lịch sử và dữ liệu phụ thuộc trong một transaction. |
| CUS-BR-19 | Nếu bất kỳ bước xóa dữ liệu nào thất bại, transaction phải rollback toàn bộ; không để lại dữ liệu ở trạng thái xóa một phần. |
| CUS-BR-20 | Sau khi xóa thành công, hệ thống thu hồi toàn bộ session; email được phép đăng ký lại và tài khoản đã xóa không thể khôi phục. |
| CUS-BR-21 | Chỉ giữ số liệu thống kê kinh doanh đã tổng hợp, không định danh; không giữ lịch sử giao dịch có thể truy ngược Customer. Việc Customer tự xóa không tạo AuditLog hoặc thông báo In-app. |

### 5.4. Phân định với CUS-02
- Họ tên và số điện thoại cập nhật trong hồ sơ thuộc CUS-02.
- Quản lý địa chỉ giao hàng thuộc CUS-02.
- Email đăng nhập không được thay đổi trong MVP.
- Đổi mật khẩu thuộc CUS-01.

### 5.5. Ngoài phạm vi CUS-01 trong MVP
- Quên mật khẩu và khôi phục mật khẩu.
- Admin đặt lại mật khẩu Customer.
- Thay đổi email đăng nhập.
- Ảnh đại diện Customer.
- Số điện thoại bắt buộc trong hồ sơ cá nhân.

## 6. Phân hệ Customer – CUS-02 Quản lý hồ sơ cá nhân và địa chỉ giao hàng

### 6.1. Phạm vi

CUS-02 cho phép Customer quản lý thông tin hồ sơ cá nhân và các địa chỉ giao hàng được lưu trong tài khoản.

Phân hệ bao gồm:
- Xem và cập nhật hồ sơ cá nhân.
- Xem danh sách địa chỉ giao hàng.
- Thêm, chỉnh sửa và xóa địa chỉ giao hàng.
- Thiết lập và thay đổi địa chỉ giao hàng mặc định.

### 6.2. Chức năng thuộc MVP

- CUS-02.01 – Xem hồ sơ cá nhân.
- CUS-02.02 – Cập nhật hồ sơ cá nhân.
- CUS-02.03 – Xem danh sách địa chỉ giao hàng.
- CUS-02.04 – Thêm địa chỉ giao hàng.
- CUS-02.05 – Chỉnh sửa địa chỉ giao hàng.
- CUS-02.06 – Xóa địa chỉ giao hàng.
- CUS-02.07 – Thiết lập địa chỉ giao hàng mặc định.

### 6.3. Quy tắc nghiệp vụ CUS-02

| Mã | Quy tắc |
|---|---|
| CUS-02-BR-01 | Mỗi Customer được lưu tối đa 5 địa chỉ giao hàng. |
| CUS-02-BR-02 | Mỗi Customer có tối đa một địa chỉ mặc định. Khi thêm địa chỉ đầu tiên, hệ thống tự động đặt địa chỉ đó làm mặc định. |
| CUS-02-BR-03 | Khi thêm địa chỉ, tên và số điện thoại người nhận mặc định lấy từ hồ sơ cá nhân nếu có. Customer có thể chỉnh sửa riêng hai thông tin này cho từng địa chỉ. |
| CUS-02-BR-04 | Địa chỉ giao hàng gồm Tỉnh/Thành phố, Phường/Xã và Địa chỉ chi tiết. |
| CUS-02-BR-05 | Không cho phép xóa địa chỉ đang được sử dụng trong đơn hàng chưa hoàn tất. |
| CUS-02-BR-06 | Customer được cập nhật họ tên và số điện thoại trong hồ sơ. Họ tên bắt buộc, không được để trống hoặc chỉ chứa khoảng trắng. Số điện thoại không bắt buộc; nếu được cung cấp phải hợp lệ. Email không được thay đổi và không hỗ trợ ảnh đại diện trong MVP. |
| CUS-02-BR-07 | Khi xóa địa chỉ mặc định và còn địa chỉ khác, hệ thống chọn địa chỉ được tạo sớm nhất trong danh sách còn lại làm mặc định. Danh sách địa chỉ được sắp xếp theo thời gian tạo tăng dần. |
| CUS-02-BR-08 | Khi thêm địa chỉ tiếp theo, Customer được quyền lựa chọn đặt địa chỉ mới làm mặc định. Nếu không chọn, địa chỉ mặc định hiện tại được giữ nguyên. |
| CUS-02-BR-09 | Hồ sơ cá nhân được phép không có số điện thoại. Khi thêm địa chỉ giao hàng, số điện thoại người nhận là bắt buộc. Chỉ chấp nhận số điện thoại Việt Nam.|

### 6.4. Quy định về dữ liệu người nhận và địa chỉ

- Tên và số điện thoại người nhận được điền mặc định từ hồ sơ cá nhân khi tạo địa chỉ nếu thông tin tương ứng đã có.
- Customer có thể chỉnh sửa tên và số điện thoại người nhận mà không làm thay đổi hồ sơ cá nhân.
- Khi cập nhật hồ sơ cá nhân, các địa chỉ đã lưu không tự động thay đổi thông tin người nhận.
- Khi chỉnh sửa hoặc xóa địa chỉ, thông tin giao hàng đã lưu trong các đơn hàng trước đó phải được giữ nguyên.
- Nếu địa chỉ mặc định bị xóa và còn địa chỉ khác, hệ thống chọn địa chỉ đứng đầu danh sách còn lại làm mặc định.
- Nếu địa chỉ duy nhất bị xóa, Customer không còn địa chỉ mặc định.

### 6.5. Phân quyền

- Guest không được truy cập chức năng quản lý hồ sơ và địa chỉ của Customer.
- Customer chỉ được xem và quản lý hồ sơ, địa chỉ thuộc tài khoản của chính mình.
- Customer không được truy cập hoặc chỉnh sửa dữ liệu của Customer khác.
- Các thao tác quản lý hồ sơ và địa chỉ phải được Backend kiểm tra quyền truy cập.

### 6.6. Ngoài phạm vi CUS-02 trong MVP

- Thay đổi email đăng nhập.
- Ảnh đại diện Customer.
- Lưu nhiều hơn 5 địa chỉ cho một Customer.
- Quản lý địa chỉ của Customer bởi Admin trong phạm vi chức năng này.

Các nội dung chi tiết được quản lý trong những tài liệu liên quan:
- Step 1.6 – Product Management: đã hoàn thành phân tích 11 chức năng; chi tiết được thể hiện trong `functional-requirements.md`, `use-case.md` và `acceptance-criteria.md`.
- Step 1.7 – Cart, Checkout, Order, Inventory, COD và Coupon: đã hoàn thành phân tích; quy tắc nghiệp vụ chi tiết nằm tại mục 7 của tài liệu này.
- Step 1.8 – AI Visual Product Search: đã hoàn thành phân tích nghiệp vụ và đồng bộ yêu cầu nền tảng; Use Case chi tiết, NFR tổng thể và Acceptance Criteria chính thức tiếp tục được hoàn thiện tại Step 1.9–1.11.
- Step 1.9 – Non-functional Requirements: tiếp tục rà soát và hoàn thiện.
- Step 1.10 – Use Case và đặc tả chi tiết: tiếp tục hoàn thiện.
- Step 1.11 – Acceptance Criteria: tiếp tục rà soát và hoàn thiện.


## 7. Phân hệ Customer – Step 1.7: Cart, Checkout, Order, Inventory, COD và Coupon

### 7.1. Nguyên tắc cố định yêu cầu đặt hàng – ORDER-40
Khi Customer nhấn nút “Đặt hàng”, Frontend tạo Request từ bộ thông tin Checkout mà Customer đã xác nhận. Bộ dữ liệu này được giữ nguyên trong suốt quá trình gửi, Backend tiếp nhận và xử lý.
- Dữ liệu cố định gồm Product, Variant/Size, Quantity, giá, phí vận chuyển, Coupon, mức giảm giá, người nhận và địa chỉ giao hàng.
- Thay đổi từ Customer hoặc Admin sau thời điểm nhấn nút không được ghi đè, thay thế hoặc làm thay đổi Request đang gửi/xử lý; chỉ áp dụng cho yêu cầu đặt hàng tiếp theo.
- Backend xử lý theo đúng dữ liệu Request, không đọc lại Cart hoặc cấu hình mới để thay thế dữ liệu đã gửi.
- Việc cố định Request không giữ chỗ tồn kho hoặc lượt Coupon. Backend vẫn phải kiểm tra tồn kho thực tế và giới hạn Coupon.
- Nếu điều kiện toàn vẹn không đáp ứng, Backend từ chối toàn bộ yêu cầu, thông báo nguyên nhân và giữ Cart; không tạo đơn một phần, không trừ kho một phần, không tự bỏ Coupon hoặc thay đổi tổng tiền đã xác nhận.
- Khi tạo Order thành công, lưu snapshot theo dữ liệu đã xác nhận trong Request.

### 7.2. Cart và đồng bộ Guest Cart – CART-01..CART-19, SYNC-01..SYNC-09
- Cart có nhiều dòng; mỗi dòng xác định một Product Variant/Size và Quantity. Mỗi Variant chỉ có một dòng; thêm lại cùng Variant thì cộng Quantity.
- Customer Cart lưu ở Backend, gắn tài khoản và dùng chung giữa các thiết bị. Guest Cart lưu localStorage. Cart không giữ chỗ tồn kho.
- Logout không xóa Customer Cart và không tự chuyển Customer Cart thành Guest Cart.
- Guest xóa sản phẩm trước khi đăng nhập thì sản phẩm đó không được đồng bộ. Guest Cart trống không làm thay đổi Customer Cart hiện có.
- Khi đồng bộ, cùng Variant được gộp Quantity; thao tác đồng bộ idempotent. Chỉ xóa Guest Cart sau khi Backend xác nhận thành công.
- Nếu Quantity vượt tồn kho, giữ nguyên Quantity và cảnh báo; không tự giảm.
- Variant ngừng kinh doanh được giữ trong Cart nhưng cảnh báo và chặn Checkout. Product/Variant đã bị xóa hợp lệ được bỏ qua riêng lẻ và thông báo; lỗi hệ thống khiến đồng bộ không thể hoàn tất phải rollback toàn bộ.
- Cập nhật Quantity đồng thời được xử lý theo thứ tự Backend; request set Quantity được xử lý sau cùng quyết định giá trị cuối. Xóa lặp lại cùng Cart Line phải idempotent.
- Checkout đồng thời từ nhiều thiết bị dùng Idempotency Key; cùng Request không tạo nhiều Order hoặc trừ kho/Coupon nhiều lần.
- CART-18: Request chỉ chứa Cart Line đã xác nhận khi Customer nhấn “Đặt hàng”. Sản phẩm thêm sau đó không thuộc Request và vẫn được giữ trong Cart.
- CART-19: Quantity trong Request cố định tại thời điểm nhấn nút. Thay đổi Quantity sau đó không làm thay đổi Request; khi Order thành công chỉ xóa Cart Line còn tương ứng với dữ liệu đã gửi, giữ lại dòng đã được thay đổi sau đó.

### 7.3. Giá và Checkout – PRICE-01..PRICE-10
- Cart chỉ lưu Product, Variant và Quantity; giá trong Cart chỉ mang tính tham khảo.
- Trước khi Customer nhấn “Đặt hàng”, nếu giá sản phẩm, phí vận chuyển hoặc Coupon/mức giảm thay đổi, hệ thống thông báo tổng tiền mới và yêu cầu xác nhận lại. Giá tăng hoặc giảm đều áp dụng quy tắc này.
- Nếu Customer không xác nhận, không tạo Order và giữ Cart.
- Khi Backend tiếp nhận Request đặt hàng, giá từng sản phẩm và phí vận chuyển phải khớp đồng thời với giá trị hiện hành tại thời điểm tiếp nhận và giá trị Customer đã xác nhận; Coupon phải còn hiệu lực và đáp ứng điều kiện áp dụng. Nếu giá/phí không khớp hoặc Coupon không hợp lệ, từ chối tạo Order, thông báo rõ giá/phí đã xác nhận và giá/phí hiện tại/lý do không hợp lệ, giữ Cart và yêu cầu Customer kiểm tra/xác nhận lại.
- Không bắt buộc cập nhật giá/phí/Coupon theo thời gian thực trong lúc Customer đang mở Checkout. Khi Request hợp lệ được tiếp nhận và Order tạo thành công, giá sản phẩm, phí vận chuyển, Coupon và mức giảm trong Order được cố định theo ORDER-40; thay đổi cấu hình sau đó không áp dụng cho Order đang tồn tại.
- Nếu Variant hết hàng hoặc không đủ số lượng khi kiểm tra tạo đơn, yêu cầu thất bại, Cart được giữ và Customer được thông báo số lượng có thể đặt.

### 7.4. Order và vòng đời đơn hàng – ORDER-01..ORDER-40
- Customer phải đăng nhập để đặt hàng. Backend kiểm tra Request, tồn kho, Coupon và thông tin giao hàng; tạo Order và cập nhật tồn kho/Coupon trong transaction.
- Tổng tiền = Subtotal - Discount + Shipping Fee. Mọi giá trị tiền tệ là số nguyên VND.
- Order lưu snapshot Product, Variant, Quantity, giá, phí ship, Coupon/Discount và thông tin người nhận/địa chỉ.
- Địa chỉ mới chỉ lưu vào sổ địa chỉ nếu Customer chọn lưu và chưa vượt giới hạn 5 địa chỉ.
- Admin có 24 giờ xử lý Order Pending Confirmation. Quá hạn không tự động hủy, từ chối hoặc hoàn kho.
- Admin từ chối phải có lý do; từ chối thành công hoàn kho và lượt Coupon (nếu có) đúng một lần, cùng transaction cập nhật trạng thái.
- Customer chỉ tự hủy khi Order Pending Confirmation và phải cung cấp lý do; hủy thành công hoàn kho và lượt Coupon đúng một lần.
- Luồng trạng thái thông thường: Pending Confirmation → Confirmed/Rejected/Cancelled; Confirmed → Shipping → Delivered. Không chuyển ngược; Rejected, Cancelled, Delivered là trạng thái kết thúc. Ngoại lệ duy nhất cho phép Admin chuyển Shipping → Cancelled là sau khi Order có đủ 3 lần giao thất bại và Admin nhập lý do hủy.
- Mỗi lần đổi trạng thái lưu lịch sử bất biến gồm trạng thái cũ/mới, tác nhân, thời điểm và lý do nếu có.
- MVP mô phỏng giao hàng; Admin cập nhật thủ công. Giao thất bại vẫn giữ Shipping, ghi nhận từng lần thử và không tự động hủy.
- Khi Customer hủy đồng thời Admin xác nhận/từ chối, chuyển trạng thái hợp lệ đầu tiên thành công sẽ thắng; không hoàn kho/Coupon hai lần.
- Request dùng Idempotency Key; gửi lại cùng Request sau thành công trả về Order đã tạo, không tạo trùng.
- Session hết hạn trước khi Backend tiếp nhận Request thì từ chối, không tạo Order/trừ kho; Customer Cart được giữ.
- Customer chỉ được tự yêu cầu xóa tài khoản khi tài khoản đang Active, đã đăng nhập hợp lệ, xác minh mật khẩu hiện tại và xác nhận rõ ràng; đồng thời không còn Order Pending Confirmation, Confirmed hoặc Shipping.
- Khi xóa thành công, hệ thống xóa Customer cùng hồ sơ, địa chỉ, giỏ hàng, toàn bộ Order lịch sử và dữ liệu phụ thuộc (Order Detail, lịch sử trạng thái, bản ghi COD/thanh toán liên quan) trong một transaction. Nếu có lỗi, rollback toàn bộ.
- Thu hồi toàn bộ session của Customer; Email được phép đăng ký lại sau khi xóa. Không hỗ trợ khôi phục tài khoản đã xóa.
- Chỉ giữ lại số liệu thống kê kinh doanh đã tổng hợp và không còn định danh cá nhân (ví dụ tổng doanh thu, số đơn và số lượng sản phẩm đã bán); không giữ lịch sử giao dịch có thể truy ngược về Customer. Không gửi thông báo cho Customer/Admin và không tạo AuditLog cho thao tác Customer tự xóa tài khoản.
- ORDER-38: thay đổi địa chỉ trên thiết bị khác trước khi nhấn nút có thể được xác nhận vào Request; sau khi nhấn nút, địa chỉ trong Request không đổi.
- ORDER-39: thay đổi Coupon trước khi nhấn nút phải tính lại và yêu cầu xác nhận; sau khi nhấn nút, Coupon trong Request không bị thay thế.
- ORDER-40: áp dụng nguyên tắc cố định toàn bộ dữ liệu Request nêu tại mục 7.1.

### 7.5. Inventory – INV-01..INV-12
- Tồn kho quản lý theo từng Variant; không cho phép tồn kho âm.
- Nếu một Variant trong Order không đủ tồn kho, toàn bộ yêu cầu tạo Order thất bại; không tạo Order một phần và không trừ kho bất kỳ Variant nào.
- Admin có thể giảm tồn kho thấp hơn Quantity trong Cart; Cart không tự đổi. Backend kiểm tra tồn kho thực tế khi tạo Order.
- Tạo Order đồng thời với điều chỉnh tồn kho phải được xử lý an toàn, ngăn oversell, tồn kho âm và lost update. Nếu tồn kho không đủ trước khi transaction tạo Order hoàn tất, toàn bộ yêu cầu thất bại.
- Điều chỉnh tồn kho không làm thay đổi snapshot hoặc Quantity của Order đã tạo.
- Mọi điều chỉnh kho phải có lý do/ghi chú và lịch sử Stock Movement bất biến gồm số lượng trước/sau, Admin và thời điểm; thao tác điều chỉnh kho thành công cũng phải được ghi AuditLog theo phạm vi AuditLog đã thống nhất. Giảm kho yêu cầu xác nhận; tăng kho cũng phải có ghi chú.
- Variant đã xuất hiện trong Order không được xóa cứng; có thể ngừng kinh doanh. Variant ngừng kinh doanh trong Cart được giữ lại nhưng không thể Checkout.
- Product đã xuất hiện trong Order không được xóa cứng. Product chưa từng xuất hiện trong Order và đủ điều kiện xóa có thể xóa cùng Variant và dữ liệu tồn kho liên quan.
- MVP không có module nhập hàng riêng; tăng kho thực hiện bằng điều chỉnh tồn kho có lịch sử. Ngưỡng cảnh báo mặc định là 5/Variant và Admin có thể thay đổi.

### 7.6. Quy tắc quản lý và giao hàng Order
- Admin xem danh sách Order theo phân trang Backend, mặc định 10/trang, chọn 10 hoặc 15; tìm theo mã Order/email Customer (khớp một phần, không phân biệt hoa/thường và dấu); lọc kết hợp trạng thái Order và trạng thái thanh toán.
- Danh sách sắp xếp mới nhất theo thời điểm tạo; nếu trùng thời điểm, mã Order là tiêu chí phụ ổn định. Hiển thị mã Order, thời điểm tạo, tên/email Customer, tổng tiền, trạng thái Order và trạng thái thanh toán.
- Luồng trạng thái thông thường: Pending Confirmation → Confirmed/Rejected/Cancelled; Confirmed → Shipping → Delivered. Ngoại lệ Admin hủy Shipping chỉ được phép sau đủ 3 lần giao thất bại.
- Mỗi lần giao thất bại bắt buộc có lý do; Backend tự ghi thời điểm và Admin thực hiện; mỗi lần là một lịch sử riêng. Order vẫn Shipping sau mỗi lần thất bại; không tự động hủy/hoàn kho/Coupon và không gửi thông báo Customer cho từng lần thất bại.
- Tối đa 3 lần giao thất bại; lần thứ tư bị chặn. Sau lần thứ ba, Admin có thể hủy Order với lý do bắt buộc. Khi hủy thành công, chuyển Cancelled, hoàn tồn kho và khôi phục Coupon (nếu có) trong cùng transaction, idempotent, đúng một lần.
- Hệ thống lưu lịch sử giao hàng và lịch sử trạng thái; Customer xem được lịch sử giao hàng của Order của chính mình. Thông báo hủy được gửi cho Customer sau khi hủy thành công và phải kèm lý do.
- Khi Backend tiếp nhận Request đặt hàng, giá sản phẩm trong Request phải khớp giá hiện tại tại thời điểm tiếp nhận và giá Customer đã xác nhận. Nếu không khớp, từ chối tạo Order, giữ Cart và yêu cầu Customer kiểm tra/xác nhận lại; sau khi Request hợp lệ được tiếp nhận, thay đổi giá tiếp theo không ghi đè snapshot của Request.

### 7.7. COD – COD-01..COD-06
- Order tạo thành công có trạng thái thanh toán Unpaid; trạng thái thanh toán độc lập với trạng thái Order.
- Admin chỉ được xác nhận đã thu tiền COD khi Order ở trạng thái Delivered và thanh toán Unpaid; Admin không phải nhập số tiền thực thu.
- Khi Admin xác nhận, hệ thống sử dụng tổng tiền COD đã lưu trong snapshot Order để ghi nhận khoản thu; số tiền trong bản ghi được hệ thống lấy từ Order, không do Admin nhập.
- Mỗi Order có tối đa một lần ghi nhận COD thành công; bản ghi thành công không được sửa/xóa trong MVP.
- Delivered nhưng Unpaid vẫn hợp lệ; Admin có thể xác nhận đã thu tiền sau.
- Bản ghi COD lưu Order, số tiền lấy từ tổng tiền Order, phương thức COD, Admin xác nhận và thời điểm. Request xác nhận COD phải idempotent để tránh ghi nhận trùng.

### 7.8. Coupon – COUPON-01..COUPON-20
- Mỗi Order chỉ áp dụng tối đa một Coupon; Coupon chỉ giảm trên Subtotal sản phẩm, không giảm phí vận chuyển. Discount không vượt Subtotal; Coupon 100% có thể làm tiền hàng bằng 0 nhưng vẫn phải trả phí ship COD.
- Coupon không áp dụng nếu Order có ít nhất một sản phẩm đang giảm giá.
- Coupon/mức giảm đã xác nhận được giữ nguyên trong Request sau khi Customer nhấn “Đặt hàng”; cập nhật từ Admin/Customer không ghi đè dữ liệu Request.
- Tại thời điểm Backend tiếp nhận Request, Coupon phải còn hiệu lực và đáp ứng điều kiện áp dụng. Nếu không, từ chối toàn bộ Request, thông báo lý do và giữ Cart; không tự bỏ Coupon hoặc tính lại tổng tiền.
- Xác nhận Coupon không giữ chỗ lượt sử dụng. Backend kiểm tra và tăng lượt trong transaction tạo Order, bảo đảm giới hạn tổng và giới hạn theo Customer; nếu hết lượt/đạt giới hạn tại transaction, từ chối toàn bộ Request và giữ Cart.
- Nếu không còn lượt hoặc Customer đạt giới hạn tại thời điểm transaction, từ chối toàn bộ yêu cầu, không tự bỏ Coupon/đổi tổng tiền và giữ Cart.
- Lượt sử dụng chỉ ghi nhận khi Order tạo thành công; tạo Order thất bại không tiêu thụ lượt.
- Nếu Order dùng Coupon bị hủy hoặc từ chối thành công, khôi phục lượt tổng và quyền sử dụng của Customer đúng một lần, cùng transaction cập nhật trạng thái.
- Coupon đã từng được sử dụng không được xóa cứng; chỉ vô hiệu hóa. Admin có thể kích hoạt lại Coupon nếu còn hạn, còn lượt và điều kiện hợp lệ; chỉ ảnh hưởng yêu cầu mới.
- Khi khôi phục lượt Coupon, giữ nguyên ngày hết hạn ban đầu; Coupon đã hết hạn không thể sử dụng lại.

### 7.9. Thông báo In-app và quyền truy cập
- Hệ thống sử dụng thông báo In-app thống nhất trong website; không triển khai Email, SMS, Push Notification, thông báo trình duyệt, âm thanh hoặc popup thông báo trong MVP.
- Có hai phạm vi và giao diện quản lý tách biệt: Customer chỉ xem/quản lý thông báo của chính mình; Admin chỉ xem/quản lý thông báo vận hành thuộc tài khoản Admin. Admin không được xem hoặc xóa thông báo cá nhân của Customer.
- Thông báo Customer gồm hai nhóm Order và Account. Customer nhận thông báo sau khi Order được xác nhận, từ chối (kèm lý do), Customer hủy thành công, chuyển Shipping hoặc Delivered; đồng thời nhận thông báo khi tài khoản bị khóa hoặc được mở khóa thành công.
- Thông báo Admin có sáu nhóm:
  - **Order:** Customer tạo Order thành công; Order ở Pending Confirmation quá thời hạn xác nhận 24 giờ.
  - **Inventory:** Biến thể sản phẩm đạt/ngưỡng tồn kho thấp đã cấu hình hoặc hết hàng (tồn kho bằng 0).
  - **AI:** Tạo embedding ảnh sản phẩm thất bại.
  - **System:** Cùng một lỗi ảnh hưởng chức năng quan trọng (ví dụ đặt hàng hoặc cập nhật tồn kho) xảy ra ít nhất 3 lần trong 5 phút.
  - **Security:** Có ít nhất 5 lần đăng nhập Admin thất bại liên tiếp trong 10 phút; hoặc có ít nhất 5 lần truy cập trái quyền trong 10 phút; một sự cố nghiêm trọng do hệ thống xác định cũng có thể phát cảnh báo ngay.
  - **Backup:** Mỗi lần sao lưu PostgreSQL hằng ngày hoàn tất thành công; hoặc một lần sao lưu thất bại sau lần chạy ban đầu và tối đa 3 lần thử lại.
- Khi Admin khóa/mở khóa Customer, Admin chỉ nhận Toast/Success Message trực tiếp trên giao diện, không tạo In-app Notification cho Admin. Customer nhận thông báo Account sau khi thay đổi trạng thái thành công. Customer tự xóa tài khoản không tạo thông báo.
- Không triển khai Security Log riêng. Sự kiện bảo mật thuộc phạm vi AuditLog được ghi vào AuditLog; mỗi lần truy cập trái quyền thuộc phạm vi này tạo một bản ghi riêng. Chi tiết điều tra kỹ thuật được ghi vào Technical Log, không chứa mật khẩu, token, Session ID hoặc dữ liệu nhạy cảm.
- Cảnh báo bảo mật được tạo khi có ít nhất 5 lần đăng nhập Admin thất bại liên tiếp trong 10 phút, ít nhất 5 lần truy cập trái quyền trong 10 phút hoặc một sự cố nghiêm trọng do hệ thống xác định. Một sự cố chỉ tạo một Admin Notification, không gửi một thông báo cho từng lần thử; nếu sự cố đã khắc phục rồi tái diễn, có thể tạo cảnh báo mới. Không tự động khóa tài khoản Admin.
- Nội dung Admin Notification bảo mật chỉ gồm loại sự cố, mức độ, thời điểm và thông tin khái quát cần thiết; không chứa thông tin xác thực hoặc dữ liệu nhạy cảm. Có thể điều hướng đến AuditLog với bộ lọc bảo mật và bản ghi cùng sự cố nếu có mã liên kết; nếu không có bản ghi liên quan, hiển thị thông báo phù hợp. Điều hướng chỉ phục vụ tra cứu.
- Xem/lọc/phân trang/đánh dấu đã đọc/xóa Admin Notification không tạo AuditLog. Xóa Notification không xóa AuditLog hoặc Technical Log.
- Nếu AuditLog thất bại sau tối đa 3 lần retry, vẫn tạo Notification khi sự cố đủ điều kiện cảnh báo; không giả định đã có AuditLog. Nếu Notification thất bại, không rollback nghiệp vụ hoặc AuditLog đã thành công; retry theo cơ chế Notification, sau đó ghi Technical Log nếu vẫn lỗi. Không tạo AuditLog mới chỉ để ghi lỗi Notification và không chạy lại nghiệp vụ.
- Với lỗi chức năng quan trọng, một lỗi đơn lẻ được xử lý an toàn chỉ cần ghi Technical Log; không tự động sửa dữ liệu hoặc thay đổi trạng thái nghiệp vụ.
- Cảnh báo cùng một sự cố không được tạo lặp. Nếu sự cố đã được khắc phục nhưng tái diễn, hệ thống được phép tạo thông báo mới. Với tồn kho, không lặp cảnh báo trong cùng một đợt liên tục ở mức thấp/hết hàng; sau khi tồn kho phục hồi trên ngưỡng rồi lại giảm xuống ngưỡng, có thể phát cảnh báo mới.
- Sao lưu tự động mỗi ngày; giữ 7 bản sao lưu thành công gần nhất. Nếu lần sao lưu ban đầu thất bại, tự động thử lại tối đa 3 lần, cách nhau 5 phút. Chỉ gửi cảnh báo thất bại sau khi cả 4 lần đều thất bại; ghi thời điểm, nguyên nhân và kết quả từng lần vào Technical Log. Sao lưu thành công tạo thông báo Admin với tiêu đề “Sao lưu dữ liệu thành công”, có thời điểm hoàn tất và trạng thái; không hiển thị đường dẫn lưu trữ hoặc thông tin kỹ thuật nhạy cảm. Sao lưu thất bại/không hoàn chỉnh không được tính là bản sao lưu hợp lệ và không làm mất các bản sao lưu hợp lệ trước đó.
- Mỗi thông báo lưu loại, tiêu đề, nội dung, thời điểm tạo và trạng thái đã đọc/chưa đọc. Danh sách sắp xếp mới nhất trước, phân trang mặc định 10 thông báo/trang; badge số chưa đọc hiển thị tối đa 99+ nhưng số thực tế không bị giới hạn.
- Admin có thể lọc theo sáu nhóm Order, Inventory, AI, System, Security, Backup và theo trạng thái Tất cả/Chưa đọc/Đã đọc. Thay đổi bộ lọc đưa danh sách về trang 1; chuyển trang giữ nguyên bộ lọc.
- Mở chi tiết thông báo tự động đánh dấu thông báo đó đã đọc sau khi Backend xác nhận thành công. Admin có thể đánh dấu một hoặc tất cả thông báo đã đọc; không có chức năng đánh dấu trở lại chưa đọc. Chỉ xem danh sách, lọc hoặc chuyển trang không tự đánh dấu đã đọc.
- Admin có thể xóa một hoặc nhiều thông báo. Nếu lựa chọn có thông báo chưa đọc, hiển thị xác nhận “Có thông báo chưa đọc, bạn có muốn xóa không?”; Hủy thì không xóa, Tiếp tục thì xóa toàn bộ lựa chọn. Xóa thông báo đã đọc không cần xác nhận bổ sung. Không giới hạn tổng số thông báo; giữ đến khi Admin chủ động xóa.
- Customer và Admin đều xem dữ liệu thông báo từ Backend; trạng thái và số chưa đọc được tải lại khi đăng nhập/tải lại trang. MVP không yêu cầu WebSocket hoặc đồng bộ thời gian thực. Thời gian do Backend ghi nhận, hiển thị UTC+7; nếu trùng thời điểm, dùng ID/thứ tự tạo làm tiêu chí phụ ổn định.
- Backend tự xác định người nhận từ sự kiện/tài khoản Admin hợp lệ, không tin AdminID/CustomerID, loại, nội dung hoặc thời gian do Frontend gửi. Mọi thao tác phải kiểm tra session, vai trò và quyền sở hữu; thay đổi ID/URL không được vượt quyền. Nội dung tạo từ dữ liệu nghiệp vụ đáng tin cậy, được xử lý an toàn chống XSS và không chứa mật khẩu, token, API Key hoặc dữ liệu nhạy cảm.
- Chỉ tạo thông báo sau khi sự kiện tương ứng thành công; mỗi sự kiện chỉ tạo một thông báo và có cơ chế chống trùng khi retry (Event ID hoặc tương đương). Lỗi thông báo không rollback sự kiện nghiệp vụ; lỗi tạm thời được ghi log và retry. Lỗi đọc/xóa không được làm sai trạng thái hoặc badge; thao tác xóa một phần phải báo rõ kết quả và giữ lại bản ghi xóa thất bại.
- Nếu Admin chọn điều hướng từ thông báo, hệ thống mở đúng khu vực nghiệp vụ liên quan (Order, Inventory hoặc sản phẩm/ảnh có lỗi embedding). Nếu dữ liệu đã bị xóa/không còn truy cập được, hiển thị thông báo phù hợp; thao tác điều hướng không tự thay đổi trạng thái nghiệp vụ.
- Thông báo lưu thông tin cần thiết tại thời điểm sự kiện; dữ liệu liên quan bị ẩn, vô hiệu hóa hoặc xóa không làm mất thông báo. Không tự động xóa thông báo cũ.

## 0. Tài liệu liên quan và nguyên tắc nhất quán
- `functional-requirements.md`: danh sách mã FR và mô tả yêu cầu chức năng.
- `use-case.md`: danh sách Actor và Use Case.
- `non-functional-requirements.md`: yêu cầu bảo mật và các yêu cầu phi chức năng.
- `acceptance-criteria.md`: tiêu chí kiểm thử nghiệm thu.
- `PROJECT_PROGRESS.md`: trạng thái thực hiện và quyết định đã chốt.




## 8. Step 1.8 – Yêu cầu nghiệp vụ AI Visual Search

### 8.1. Phạm vi và Actor
- AI Visual Search cho phép Guest và Customer tìm sản phẩm bằng một ảnh mà không cần đăng nhập/đăng ký.
- Guest và Customer có cùng quyền và giới hạn sử dụng chức năng này.
- Chức năng chỉ tìm sản phẩm có hình ảnh tương đồng; không xác minh hàng chính hãng, không chatbot và không tìm kiếm bằng giọng nói.
- Người dùng có thể tải ảnh từ thiết bị hoặc chụp ảnh tĩnh bằng camera nếu thiết bị/trình duyệt hỗ trợ. Nếu không có camera hoặc người dùng từ chối quyền camera, vẫn có thể tải ảnh.
- Không hỗ trợ video.

### 8.2. Đầu vào ảnh
- Chỉ chấp nhận JPG/JPEG và PNG; không hỗ trợ WebP, HEIC/HEIF trong MVP.
- Dung lượng tối đa 10 MB cho mỗi ảnh, áp dụng cho cả upload và camera.
- Ảnh vượt giới hạn hoặc không đọc được/không phải dữ liệu ảnh hợp lệ bị từ chối với thông báo phù hợp; MVP không tự động nén ảnh.
- Mỗi lượt tìm kiếm chỉ sử dụng một ảnh.
- Sau khi chọn/chụp, người dùng được xem trước và thay ảnh. Chỉ gửi yêu cầu AI khi người dùng chủ động nhấn “Tìm kiếm”.
- Kiểm tra nội dung ảnh ở mức kỹ thuật; không bắt buộc ảnh phải chứa áo bóng đá. Ảnh không liên quan vẫn được xử lý và có thể không có kết quả phù hợp.

### 8.3. Quy tắc tìm kiếm và kết quả
- Chỉ sản phẩm đang kinh doanh và được phép hiển thị cho khách hàng được tham gia tìm kiếm. Sản phẩm ẩn, ngừng kinh doanh hoặc đã xóa không được trả về.
- Sản phẩm hết hàng vẫn có thể xuất hiện nếu còn kinh doanh và được phép hiển thị.
- Chỉ ảnh sản phẩm hợp lệ đã có embedding mới tham gia tìm kiếm.
- Mỗi ảnh sản phẩm có một embedding riêng. Khi sản phẩm có nhiều ảnh, hệ thống so sánh với tất cả embedding; điểm đại diện của sản phẩm là độ tương đồng cao nhất trong các ảnh.
- Chỉ trả tối đa 10 sản phẩm có điểm đại diện đạt ngưỡng tương đồng tối thiểu; sắp xếp giảm dần theo điểm. Ngưỡng số cụ thể được xác định và kiểm thử ở giai đoạn thiết kế/triển khai AI.
- Không hiển thị điểm hoặc phần trăm tương đồng trên giao diện; không diễn giải điểm tương đồng thành xác suất.
- Kết quả hiển thị bằng Product Cards như danh sách sản phẩm thông thường; nhấn thẻ mở trang chi tiết sản phẩm.
- Mỗi lượt tìm kiếm mới thay thế kết quả cũ, không trộn kết quả của nhiều ảnh; không phân trang trong MVP.
- Nếu không có kết quả đạt ngưỡng, hiển thị: “Không tìm thấy sản phẩm phù hợp với hình ảnh của bạn.” và giữ ảnh đầu vào trên giao diện để người dùng thử lại hoặc thay ảnh.
- Backend kiểm tra lại trạng thái sản phẩm tại thời điểm trả kết quả; sản phẩm không còn đủ điều kiện hiển thị phải bị loại.

### 8.4. Kiến trúc và xử lý ảnh tìm kiếm
- Frontend chỉ gửi yêu cầu tới Backend Node.js/Express; Backend kiểm tra ảnh và giới hạn lượt rồi chuyển ảnh hợp lệ tới AI Service Python/FastAPI.
- AI Service không cung cấp API tìm kiếm trực tiếp cho người dùng; Frontend không gọi AI Service trực tiếp.
- AI Service trả kết quả cho Backend; Backend kiểm tra điều kiện sản phẩm và trả kết quả cho Frontend.
- Ảnh tìm kiếm của Guest/Customer chỉ được lưu tạm trong bộ nhớ hoặc khu vực tạm để kiểm tra/xử lý; sau khi xử lý thành công hoặc thất bại phải giải phóng/xóa dữ liệu tạm.
- Embedding của ảnh tìm kiếm chỉ tồn tại trong bộ nhớ trong quá trình xử lý; không lưu vào Database, ProductImageEmbedding hoặc kho ảnh sản phẩm.
- Không lưu ảnh tìm kiếm, lịch sử tìm kiếm hoặc lịch sử tìm kiếm thất bại gắn với Guest/Customer. Không xây dựng bảng thống kê hay Dashboard sử dụng AI Visual Search.

### 8.5. Giới hạn sử dụng, trạng thái và lỗi
- Tối đa 5 lượt tìm kiếm/phút/người dùng; áp dụng như nhau cho Guest và Customer.
- Chỉ tính lượt khi người dùng nhấn Tìm kiếm và Backend tiếp nhận yêu cầu; chọn ảnh, chụp ảnh hoặc xem trước không tính.
- Guest được nhận diện bằng mã phiên/định danh tạm ổn định; Customer được nhận diện theo tài khoản.
- Khi vượt giới hạn, hiển thị: “Bạn đã thực hiện quá nhiều lượt tìm kiếm. Vui lòng thử lại sau.”
- Sau lần nhấn đầu, nút Tìm kiếm chuyển sang trạng thái đang xử lý và bị vô hiệu hóa; không gửi request trùng khi request trước chưa hoàn tất. Khi hoàn tất hoặc thất bại, nút được kích hoạt lại.
- Thời gian xử lý tối đa ban đầu là 30 giây. Quá thời gian, request kết thúc, dữ liệu tạm được giải phóng và hiển thị: “Tìm kiếm mất quá nhiều thời gian. Vui lòng thử lại sau.”
- Backend và AI Service cùng kiểm soát timeout để tránh tác vụ tiếp tục chạy không cần thiết. MVP không có nút hủy thủ công.
- Khi AI Service lỗi, hiển thị: “Hiện tại không thể thực hiện tìm kiếm bằng hình ảnh. Vui lòng thử lại sau.”; giữ ảnh trên giao diện để thử lại; không trả kết quả không đầy đủ và không tự động fallback sang tìm kiếm từ khóa.
- Ba trạng thái giao diện: Đang xử lý (loading và thông báo “AI đang phân tích hình ảnh, vui lòng chờ...”); Hoàn thành (Product Cards hoặc trạng thái không có kết quả); Thất bại (thông báo lỗi/timeout và cho phép thử lại). Không hiển thị phần trăm tiến độ.

### 8.6. Quản lý embedding ảnh sản phẩm
- Embedding được tạo cho ảnh sản phẩm do Admin quản lý, không phải ảnh tìm kiếm của Guest/Customer.
- Ngay sau khi ảnh sản phẩm được lưu thành công, hệ thống gửi ảnh tới AI Service tạo embedding. Khi thành công, lưu vector vào PostgreSQL/pgvector; khi thất bại, ảnh vẫn được lưu và hiển thị bình thường.
- Trạng thái embedding được lưu trực tiếp trên ProductImage, gồm: Chưa xử lý, Đang xử lý, Thành công, Thất bại.
- Mỗi ảnh có tối đa một embedding đang được sử dụng. Ảnh chưa có embedding hợp lệ không tham gia tìm kiếm.
- ProductImageEmbedding lưu vector embedding và phiên bản mô hình AI; không lưu kích thước vector hoặc thời điểm tạo riêng. Kích thước vector được xác định từ cấu hình mô hình/kiểu vector.
- Không lưu phiên bản embedding cũ sau khi thay thế; không tạo bảng EmbeddingTask, bảng phiên bản embedding, bảng metadata ảnh, bảng trạng thái cấp Product, bảng đếm embedding hoặc bảng thống kê AI.
- Mỗi sản phẩm chỉ được có một thao tác thay ảnh đang xử lý tại một thời điểm. Backend phải kiểm tra và từ chối thao tác thay ảnh trùng/đồng thời trên cùng sản phẩm, thông báo ảnh của sản phẩm đang được xử lý.
- Khi thay ảnh, giữ embedding đang dùng cho đến khi embedding của ảnh mới được tạo và lưu thành công; sau đó chuyển sang embedding mới và loại bỏ embedding cũ. Nếu tạo embedding mới thất bại, giữ ảnh/embedding cũ đang hoạt động.
- Khi xóa ảnh, xóa embedding và lịch sử xử lý tương ứng; kết quả AI đến muộn của ảnh đã xóa/thay thế không được lưu.
- Khi sản phẩm ẩn hoặc ngừng kinh doanh, giữ ảnh và embedding nhưng không tham gia tìm kiếm; khi mở bán lại, embedding hợp lệ được dùng mà không cần tạo lại nếu ảnh không đổi. Thay đổi thông tin văn bản sản phẩm không yêu cầu tạo lại embedding.
- Sản phẩm đã có đơn hàng liên quan không được xóa cứng; có thể ẩn/ngừng kinh doanh. Sản phẩm không có đơn hàng liên quan có thể xóa; dữ liệu ảnh, embedding và lịch sử được xử lý theo vòng đời ảnh.
- Nếu việc xóa file ảnh cũ trong quá trình dọn dẹp sau khi thay ảnh thành công gặp lỗi, ghi nhận lỗi trong log kỹ thuật; không tạo bảng quản lý dọn dẹp và không tự động retry. Admin có thể thực hiện xóa lại thủ công. Lỗi này không làm mất khả năng sử dụng ảnh/embedding mới.

### 8.7. Lịch sử embedding và thông báo Admin
- EmbeddingHistory lưu lịch sử riêng theo ảnh: thời điểm bắt đầu, thời điểm kết thúc, kết quả Thành công/Thất bại, nguyên nhân lỗi nếu thất bại và nguồn kích hoạt (tự động khi lưu ảnh/Admin thử lại).
- Mỗi lần Admin thử lại tạo bản ghi lịch sử mới; không ghi đè lịch sử trước. Admin được retry nhiều lần, chỉ chủ động; không tự động retry tạo embedding.
- Nếu Backend/AI Service khởi động lại và ảnh còn trạng thái Đang xử lý nhưng tác vụ không còn hoạt động, chuyển trạng thái sang Thất bại để Admin chủ động retry. Không cần bảng EmbeddingTask.
- Admin được xem trạng thái, lọc ảnh theo trạng thái, xem lịch sử và thử tạo embedding lại đối với ảnh thất bại. Chỉ Admin được truy cập các chức năng này.
- Khi embedding thất bại, gửi In-app Notification tại biểu tượng chuông; nội dung xác định sản phẩm và ảnh; thông báo có trạng thái đã đọc/chưa đọc và dẫn tới khu vực quản lý ảnh liên quan. Không yêu cầu email/SMS.
- Thông tin lỗi hiển thị cho Admin phải dễ hiểu; chi tiết kỹ thuật cần thiết lưu trong lịch sử/log phù hợp. Không hiển thị stack trace, đường dẫn máy chủ, thông tin kết nối hoặc dữ liệu nhạy cảm.
- Khi ảnh bị xóa, xóa EmbeddingHistory tương ứng. AuditLog không bị xóa theo ảnh/sản phẩm.

### 8.8. Audit Log quản trị
- Sử dụng một AuditLog thống nhất cho các hoạt động quản trị quan trọng trên toàn website; không tạo Audit Log riêng cho AI.
- Ghi nhận thao tác làm thay đổi dữ liệu hoặc ảnh hưởng bảo mật/vận hành; không ghi thao tác xem thông thường.
- Nhóm sự kiện gồm đăng nhập Admin thành công/thất bại, quản lý phiên, thay đổi dữ liệu quan trọng (sản phẩm, danh mục, đội bóng, mùa giải, ảnh, đơn hàng, cấu hình), thao tác embedding/retry và các thao tác bị từ chối/thất bại.
- Bản ghi gồm người thực hiện, hành động, đối tượng liên quan, thời điểm, kết quả và nguyên nhân thất bại nếu có; với đăng nhập và thao tác quản trị quan trọng ghi IP và User-Agent cơ bản nếu xác định được.
- Không ghi mật khẩu, token, session ID, thông tin thanh toán nhạy cảm hoặc toàn bộ dữ liệu cá nhân nhạy cảm. Khi cập nhật dữ liệu chỉ ghi trường và giá trị cần thiết, tránh dữ liệu nhạy cảm.
- AuditLog được giữ không giới hạn thời gian trong MVP; Admin không được sửa/xóa bản ghi. Xóa ảnh/sản phẩm không xóa AuditLog.
- Chỉ Admin có phiên hợp lệ được xem, lọc, xem chi tiết và xuất AuditLog. Giao diện sắp xếp mới nhất trước; lọc theo hành động/kết quả, tìm theo tên/mã sản phẩm; phân trang mặc định 10, cho chọn 10 hoặc 15 bản ghi.
- Xuất Excel .xlsx theo toàn bộ bộ lọc/từ khóa hiện tại, không giới hạn ở trang đang xem. Backend tạo và gửi trực tiếp file cho trình duyệt, không lưu file tạm trên máy chủ. Tên file: admin-audit-log_YYYYMMDD_HHmmss.xlsx; múi giờ UTC+7. Các cột: STT, Admin thực hiện, Hành động, Đối tượng liên quan, Thời điểm, Kết quả, Nguyên nhân thất bại.
- Backend xử lý xuất theo lô; giao diện hiển thị trạng thái đang xử lý. Khi lỗi/ngắt kết nối, thông báo và cho phép thử lại.
- MVP không triển khai hash chain, kiểm tra tính toàn vẹn định kỳ, sao lưu AuditLog riêng, cơ chế giám sát bảo mật nâng cao ngoài các ngưỡng cảnh báo đã thống nhất hoặc module nhật ký vận hành riêng. Backend vẫn có log kỹ thuật cơ bản phục vụ debug.
- Nhóm sự kiện được ghi gồm: đăng nhập Admin thành công/thất bại và quản lý phiên; quản lý sản phẩm/danh mục/đội bóng/mùa giải/ảnh/biến thể; embedding/retry; điều chỉnh tồn kho; thay đổi trạng thái đơn hàng và xác nhận thu COD; quản lý Coupon; khóa/mở khóa Customer; thay đổi phí vận chuyển/cấu hình quan trọng; xuất AuditLog; các thao tác quan trọng bị từ chối/thất bại. Không ghi thao tác xem/lọc thông thường.
- Với thao tác chỉnh sửa, chỉ ghi trường và giá trị cũ/mới cần thiết nếu không nhạy cảm. Thao tác hàng loạt tạo một AuditLog tổng hợp cho mỗi request, gồm số lượng thành công/thất bại và định danh/nguyên nhân của đối tượng thất bại; không ghi đối tượng không bị tác động.
- Nếu đối tượng liên quan bị xóa, AuditLog vẫn tồn tại và hiển thị thông tin định danh snapshot tại thời điểm phát sinh, không phụ thuộc việc truy vấn đối tượng gốc.
- Tìm kiếm theo tên/mã sản phẩm hỗ trợ khớp một phần, không phân biệt chữ hoa/thường và dấu tiếng Việt; loại bỏ khoảng trắng đầu/cuối. Có thể kết hợp từ khóa với bộ lọc Hành động và Kết quả.
- Phân trang thực hiện tại Backend; mặc định 10 bản ghi, Admin chọn 10 hoặc 15. Đổi bộ lọc/từ khóa/kích thước trang quay về trang 1; chuyển trang giữ điều kiện; sắp xếp mới nhất trước, nếu trùng thời điểm thì AuditLog ID giảm dần. Khi trang hiện tại không còn dữ liệu, chuyển về trang trước gần nhất có dữ liệu. Danh sách không tự làm mới khi có bản ghi mới.
- Khi xuất Excel, Backend cố định tập dữ liệu tại thời điểm nhận yêu cầu, xuất tất cả bản ghi phù hợp chứ không chỉ trang hiện tại, đọc theo lô và gửi trực tiếp cho trình duyệt. Bản ghi phát sinh sau thời điểm cố định không nằm trong file hiện tại. Không lưu file tạm hoặc tạo URL công khai.
- File Excel dùng tên admin-audit-log_YYYYMMDD_HHmmss.xlsx theo UTC+7; các cột gồm STT, Admin thực hiện, Hành động, Đối tượng liên quan, Thời điểm, Kết quả, Nguyên nhân thất bại. Backend xử lý an toàn dữ liệu văn bản để tránh Excel thực thi nội dung như công thức, không thay đổi dữ liệu gốc.
- Frontend hiển thị trạng thái xuất và khóa nút trong lúc xử lý; Backend cũng chống yêu cầu xuất trùng lặp. Thành công chỉ được xác định khi tạo file hoàn tất và gửi hết dữ liệu qua kết nối mà không phát hiện lỗi; không khẳng định Admin đã lưu file. Nếu lỗi/ngắt kết nối trước khi hoàn tất, thông báo và cho phép thử lại.
- Mỗi thao tác xuất tạo AuditLog sau khi kết thúc, gồm Admin thực hiện, thời điểm, kết quả, số lượng bản ghi xuất và nguyên nhân nếu thất bại. Bản ghi này không xuất hiện trong chính file vừa tạo. Không lưu nội dung file trong AuditLog.
- Nếu ghi AuditLog thất bại, retry tối đa 3 lần; nếu vẫn lỗi, ghi vào Technical Log. Không rollback thao tác nghiệp vụ đã thành công, không tự động chạy lại thao tác xuất và không thông báo sai rằng AuditLog đã được ghi thành công.

- Mỗi tài khoản Admin chỉ có một phiên đăng nhập hoạt động; đăng nhập mới vô hiệu hóa phiên cũ.

### 8.9. Mô hình dữ liệu AI ở mức yêu cầu
| Bảng | Trách nhiệm |
|---|---|
| ProductImage | Ảnh sản phẩm, thứ tự/ảnh đại diện và trạng thái embedding |
| ProductImageEmbedding | Vector embedding đang được sử dụng và phiên bản mô hình |
| EmbeddingHistory | Lịch sử xử lý embedding theo từng ảnh |

- Product có nhiều ProductImage; mỗi ProductImage có tối đa một ProductImageEmbedding đang hoạt động và nhiều EmbeddingHistory.
- Không tạo bảng EmbeddingTask hoặc bảng quản lý phiên bản embedding.
- Không lưu điểm tương đồng, embedding ảnh tìm kiếm, lịch sử tìm kiếm, thống kê tìm kiếm hoặc số lượng embedding hợp lệ ở cấp Product.
- AuditLog là bảng dùng chung toàn website, tách biệt EmbeddingHistory.
- Chi tiết kiểu dữ liệu, chỉ mục pgvector, transaction, API và thiết kế schema thuộc giai đoạn thiết kế/triển khai; không chốt trong tài liệu yêu cầu nghiệp vụ.

## 9. Yêu cầu phi chức năng tổng thể – Step 1.9
Các yêu cầu phi chức năng tổng thể được quản lý tập trung tại [docs/non-functional-requirements.md](non-functional-requirements.md), gồm 11 nhóm: Performance, Load & Concurrency, Security, Data Integrity, Reliability, Compatibility, Usability, Maintainability & Testability, Backup & Recovery, Logging & Monitoring, Deployment & Configuration. Các ràng buộc AI Visual Search và AuditLog đã thống nhất ở Step 1.8 tiếp tục có hiệu lực. Không lặp lại các quy tắc nghiệp vụ chi tiết tại tài liệu này.

