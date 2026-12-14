## 1. Tiêu chí nghiệm thu – Phân hệ Admin

| Mã | Tiêu chí nghiệm thu |
|---|---|
| ADM-AC-01 | Admin có thể đăng nhập, đăng xuất và cập nhật thông tin tài khoản của mình. |
| ADM-AC-02 | Người không có quyền Admin không thể truy cập chức năng hoặc API dành riêng cho Admin. |
| ADM-AC-03 | Admin có thể quản lý Category, Team và Season. Dữ liệu đang được sản phẩm sử dụng không thể bị xóa cứng. |
| ADM-AC-04 | Admin có thể quản lý sản phẩm, hình ảnh và các phiên bản kích thước. |
| ADM-AC-05 | Admin có thể điều chỉnh tăng/giảm tồn kho; hệ thống từ chối thao tác khiến tồn kho âm và lưu lịch sử điều chỉnh. |
| ADM-AC-06 | Hệ thống cảnh báo khi tồn kho của một phiên bản kích thước nhỏ hơn hoặc bằng 5 theo ngưỡng mặc định. |
| ADM-AC-07 | Admin có thể thay đổi ngưỡng cảnh báo tồn kho và hệ thống áp dụng ngưỡng mới. |
| ADM-AC-08 | Admin có thể xem đơn hàng và cập nhật trạng thái theo luồng hợp lệ. |
| ADM-AC-09 | Hệ thống không cho phép chuyển đơn đã giao trở lại trạng thái đang xử lý. |
| ADM-AC-10 | Admin có thể ghi nhận trạng thái thanh toán COD độc lập với trạng thái đơn hàng. |
| ADM-AC-11 | Admin có thể tạo, cập nhật, bật và tắt Coupon. |
| ADM-AC-12 | Admin có thể xem thông tin và lịch sử đơn hàng của khách hàng. |
| ADM-AC-13 | Dashboard hiển thị đủ 6 nhóm thống kê đã thống nhất và sử dụng dữ liệu thực tế. |
| ADM-AC-14 | Admin có thể cập nhật phí vận chuyển; đơn hàng cũ vẫn giữ nguyên phí đã lưu tại thời điểm đặt hàng. |
| ADM-AC-15 | Admin có thể xem danh sách, tìm kiếm, xem thông tin, trạng thái và lịch sử mua hàng Customer; không được sửa hồ sơ, đặt lại mật khẩu hoặc xóa tài khoản Customer. |
### 1.1. Quản lý sản phẩm – 11 chức năng

| Mã | Tiêu chí nghiệm thu |
|---|---|
| ADM-AC-16 | Admin có thể xem danh sách sản phẩm theo phân trang. Mặc định hiển thị 10 sản phẩm/trang và cho phép chọn 10 hoặc 15 sản phẩm/trang. |
| ADM-AC-17 | Admin có thể thêm sản phẩm mới khi cung cấp đầy đủ các thông tin bắt buộc: tên sản phẩm, danh mục, đội bóng, loại áo, giá, hình ảnh và kích thước. Mô tả và mùa giải không bắt buộc. |
| ADM-AC-18 | Khi tạo sản phẩm thành công, hệ thống tự động sinh mã sản phẩm duy nhất. Admin không thể tự nhập hoặc chỉnh sửa mã sản phẩm. Giá bán được áp dụng thống nhất cho tất cả kích thước của sản phẩm. |
| ADM-AC-19 | Admin có thể cập nhật thông tin sản phẩm, ngoại trừ mã sản phẩm. Hệ thống phải kiểm tra dữ liệu hợp lệ trước khi lưu và không lưu dữ liệu không hợp lệ. |
| ADM-AC-20 | Admin có thể xem chi tiết sản phẩm, bao gồm thông tin chung, giá bán, kích thước, số lượng tồn kho từng kích thước, hình ảnh, trạng thái và thời gian tạo/cập nhật. |
| ADM-AC-21 | Admin có thể chọn một hoặc nhiều sản phẩm bằng checkbox để thực hiện xóa. Hệ thống phải yêu cầu xác nhận trước khi thực hiện thao tác. |
| ADM-AC-22 | Hệ thống chỉ cho phép xóa cứng Product khi chưa từng được OrderItem tham chiếu và không có InventoryAdjustment thuộc bất kỳ Variant nào của Product. Nếu một trong hai điều kiện không đạt, Admin phải chuyển Product sang INACTIVE. |
| ADM-AC-23 | Admin có thể tìm kiếm sản phẩm theo mã sản phẩm, tên sản phẩm, đội bóng, mùa giải, danh mục và trạng thái sản phẩm. |
| ADM-AC-24 | Chức năng tìm kiếm không phân biệt chữ hoa/chữ thường và dấu tiếng Việt. Phím tắt tìm kiếm là `Alt + Q`. |
| ADM-AC-25 | Admin có thể sao chép một sản phẩm. Sản phẩm mới được sao chép thông tin và hình ảnh từ sản phẩm gốc, được sinh mã sản phẩm mới, có tồn kho bằng 0 ở tất cả kích thước và mặc định ở trạng thái INACTIVE (Ẩn). |
| ADM-AC-26 | Admin có thể chọn nhiều sản phẩm để sao chép. Mỗi sản phẩm được chọn phải tạo thành một sản phẩm mới độc lập, áp dụng quy tắc sinh mã mới, tồn kho bằng 0 và trạng thái mặc định là INACTIVE (Ẩn). |
| ADM-AC-27 | Khi sao chép nhiều sản phẩm, nếu có sản phẩm không thể sao chép, hệ thống phải thông báo cụ thể sản phẩm bị lỗi; các sản phẩm hợp lệ vẫn được xử lý. |
| ADM-AC-28 | Admin có thể nhập và xuất dữ liệu sản phẩm bằng các định dạng Excel (`.xlsx`), JSON (`.json`) và XML (`.xml`). |
| ADM-AC-29 | Khi nhập dữ liệu, hệ thống phải kiểm tra tính hợp lệ độc lập trên từng bản ghi. Bản ghi hợp lệ được lưu; bản ghi không hợp lệ không được lưu. Lỗi ở một bản ghi không làm hủy các bản ghi hợp lệ khác. |
| ADM-AC-30 | Sau khi nhập dữ liệu, hệ thống phải thông báo số lượng bản ghi thành công, số lượng bản ghi thất bại và lý do lỗi tương ứng. |
| ADM-AC-31 | Admin có thể tải xuống tệp chứa các bản ghi nhập thất bại để chỉnh sửa và thực hiện nhập lại. |
| ADM-AC-32 | Khi nhập sản phẩm, hệ thống tự động sinh mã sản phẩm mới, không cho phép ghi đè mã sản phẩm hiện có và thiết lập tồn kho ban đầu bằng 0 cho các kích thước. |
| ADM-AC-33 | Admin có thể ẩn/hiện các cột trong bảng sản phẩm, khôi phục cấu hình mặc định và hệ thống phải lưu cấu hình để sử dụng cho lần truy cập tiếp theo. Cột checkbox và cột thao tác không được phép ẩn. |
| ADM-AC-34 | Admin có thể sử dụng các phím tắt sau trên trang quản lý sản phẩm: `Alt + N` (thêm), `Alt + E` (cập nhật), `Alt + V` (xem chi tiết), `Alt + D` (xóa), `Alt + Q` (tìm kiếm), `Alt + C` (sao chép), `Alt + I` (nhập), `Alt + X` (xuất), `Alt + S` (lưu biểu mẫu) và `Esc` (hủy thao tác). |
| ADM-AC-35 | Phím tắt chỉ hoạt động trên trang quản lý sản phẩm và không được kích hoạt khi Admin đang nhập dữ liệu trong Input hoặc Textarea. Hệ thống phải cung cấp danh sách phím tắt để Admin tra cứu. Thao tác xóa bằng phím tắt vẫn phải yêu cầu xác nhận. |
| ADM-AC-36 | Khi Admin đăng nhập mới bằng cùng tài khoản, phiên đăng nhập trước đó bị vô hiệu hóa và không thể tiếp tục truy cập chức năng dành riêng cho Admin. |
| ADM-AC-37 | Admin có phiên hợp lệ có thể khóa Customer đang Active; hệ thống bắt buộc nhập lý do và xác nhận trước khi thực hiện. |
| ADM-AC-38 | Khi khóa thành công, toàn bộ session Customer bị thu hồi; Customer không thể đăng nhập hoặc quản lý hồ sơ, địa chỉ, Cart, đặt hàng và tài khoản. Dữ liệu/Cart được giữ và Order hiện có vẫn được Admin xử lý. |
| ADM-AC-39 | Admin có thể mở khóa Customer đang bị khóa sau khi xác nhận; lý do mở khóa là tùy chọn. |
| ADM-AC-40 | Khóa/mở khóa thành công phải ghi AuditLog và tạo thông báo In-app cho Customer. Admin thực hiện thao tác nhận Toast/Success Message trực tiếp trên giao diện, không có thông báo tương ứng trong trang thông báo Admin; thao tác thất bại hiển thị thông báo lỗi và không tạo thông báo nghiệp vụ. |

Ghi chú:
- Các tiêu chí ADM-AC-01 đến ADM-AC-35 là căn cứ kiểm thử nghiệm thu các chức năng thuộc phân hệ Admin đã được phân tích.
- Các tiêu chí ADM-AC-16 đến ADM-AC-35 mô tả chi tiết 11 chức năng quản lý sản phẩm tại Step 1.6.
- Tiêu chí cho Cart, Checkout, Order/COD, Inventory và Coupon đã được bổ sung tại mục 4 theo Step 1.7. Tiêu chí kiểm tra sơ bộ cho AI Visual Search và Audit Log đã được bổ sung tại mục 5 theo Step 1.8; NFR tổng thể tiếp tục được rà soát tại Step 1.9.

### 1.2. Thông báo In-app dành cho Admin
| Mã | Tiêu chí nghiệm thu |
|---|---|
| ADM-AC-41 | Admin nhận In-app Notification cho các sự kiện vận hành quan trọng thuộc sáu nhóm Order, Inventory, AI, System, Security và Backup; không nhận thông báo Admin khi khóa/mở khóa Customer vì kết quả thao tác được phản hồi trực tiếp bằng Toast/Success Message. |
| ADM-AC-42 | Admin chỉ xem/quản lý thông báo thuộc phạm vi Admin; không thể xem hoặc xóa thông báo cá nhân của Customer. |
| ADM-AC-43 | Danh sách thông báo Admin sắp xếp mới nhất trước, mặc định 10 thông báo/trang; số chưa đọc hiển thị tối đa 99+. |
| ADM-AC-44 | Mở chi tiết thông báo đánh dấu thông báo đó đã đọc; chỉ xem danh sách không tự động đánh dấu đã đọc. |
| ADM-AC-45 | Admin có thể đánh dấu một thông báo hoặc tất cả thông báo đã đọc. |
| ADM-AC-46 | Admin có thể xóa một hoặc nhiều thông báo trong phạm vi Admin. |
| ADM-AC-47 | Admin có thể lọc thông báo theo loại; dữ liệu lọc không hiển thị thông báo Customer. |
| ADM-AC-48 | Thông báo Admin chỉ được tạo sau sự kiện tương ứng thành công, không tạo trùng khi retry; lỗi thông báo không rollback sự kiện và được xử lý retry lỗi tạm thời. |
| ADM-AC-49 | Admin nhận thông báo theo đủ sáu nhóm: đơn hàng mới/quá hạn 24 giờ; tồn kho thấp/hết hàng; embedding ảnh thất bại; lỗi chức năng quan trọng đạt ngưỡng 3 lần/5 phút; cảnh báo bảo mật theo ngưỡng đã chốt; sao lưu hằng ngày thành công hoặc thất bại sau 4 lần thử. |
| ADM-AC-50 | Cảnh báo đăng nhập Admin chỉ phát sau 5 lần thất bại liên tiếp trong 10 phút; cảnh báo truy cập trái quyền phát sau 5 lần/10 phút hoặc ngay khi hệ thống xác định một sự cố nghiêm trọng. Không tự động khóa tài khoản Admin. |
| ADM-AC-51 | Cùng một sự cố không tạo thông báo lặp; nếu sự cố đã khắc phục rồi tái diễn, hệ thống được phép tạo thông báo mới. Lỗi chức năng đơn lẻ được xử lý an toàn chỉ ghi Technical Log. |
| ADM-AC-52 | Sao lưu PostgreSQL tự động mỗi ngày; giữ 7 bản sao lưu thành công gần nhất. Khi thất bại, thử lại tối đa 3 lần, cách nhau 5 phút; chỉ thông báo thất bại sau khi cả lần chạy ban đầu và 3 lần retry đều thất bại. |
| ADM-AC-53 | Mỗi lần sao lưu thành công tạo thông báo Admin có tiêu đề “Sao lưu dữ liệu thành công”, thời điểm hoàn tất và trạng thái; không tiết lộ đường dẫn lưu trữ hoặc thông tin kỹ thuật nhạy cảm. |
| ADM-AC-54 | Admin lọc được theo sáu nhóm Order, Inventory, AI, System, Security, Backup và trạng thái Tất cả/Chưa đọc/Đã đọc; thay đổi bộ lọc về trang 1, chuyển trang giữ bộ lọc. |
| ADM-AC-55 | Mở chi tiết đánh dấu thông báo đã đọc sau khi Backend xác nhận; chỉ xem danh sách/lọc/chuyển trang không tự đánh dấu. Admin không thể đánh dấu thông báo trở lại chưa đọc. |
| ADM-AC-56 | Khi xóa lựa chọn có thông báo chưa đọc, hệ thống hiển thị xác nhận đúng nội dung; Hủy không xóa, Tiếp tục xóa toàn bộ lựa chọn. |
| ADM-AC-57 | Nếu đọc/xóa thất bại, trạng thái và badge không bị cập nhật sai; xóa nhiều thành công một phần phải báo rõ và giữ lại các thông báo thất bại. |
| ADM-AC-58 | Danh sách hiển thị 10 thông báo/trang, mới nhất trước; nếu trang hiện tại rỗng sau xóa thì chuyển về trang trước gần nhất còn dữ liệu. Phân biệt trạng thái không có thông báo với không có kết quả theo bộ lọc. |
| ADM-AC-59 | Khi Admin đăng nhập hoặc tải lại trang, danh sách và số chưa đọc được tải từ Backend; trạng thái được giữ qua các lần đăng nhập; không yêu cầu cập nhật thời gian thực. |
| ADM-AC-60 | Thời gian do Backend ghi nhận, hiển thị UTC+7; nội dung/loại/người nhận không do Frontend tự quyết định; mọi thao tác kiểm tra session, vai trò và quyền sở hữu ở Backend. |
| ADM-AC-61 | Thông báo đơn hàng điều hướng đến Order liên quan; tồn kho đến khu vực Inventory/biến thể; AI đến sản phẩm/ảnh liên quan. Nếu dữ liệu không còn, hiển thị thông báo phù hợp và không gây lỗi. |
| ADM-AC-62 | Thông báo được giữ đến khi Admin chủ động xóa; dữ liệu nghiệp vụ liên quan thay đổi hoặc bị xóa không tự xóa thông báo. |
| ADM-AC-63 | Không có Security Log riêng; sự kiện bảo mật thuộc phạm vi AuditLog được ghi vào AuditLog. Mỗi lần truy cập trái quyền thuộc phạm vi này có một bản ghi riêng; Technical Log lưu chi tiết điều tra an toàn. |
| ADM-AC-64 | Cảnh báo bảo mật chỉ tạo khi đạt ngưỡng 5 lần/10 phút hoặc có sự cố nghiêm trọng; một sự cố chỉ tạo một Notification. Sự cố đã khắc phục rồi tái diễn có thể tạo cảnh báo mới. |
| ADM-AC-65 | Nội dung cảnh báo bảo mật chỉ gồm loại sự cố, mức độ, thời điểm và thông tin khái quát; không chứa thông tin xác thực/dữ liệu nhạy cảm. Điều hướng đến AuditLog chỉ phục vụ tra cứu; nếu không có bản ghi liên quan phải hiển thị thông báo phù hợp. |
| ADM-AC-66 | Xem/lọc/phân trang/đánh dấu đã đọc/xóa Notification không tạo AuditLog. Xóa Notification không xóa AuditLog hoặc Technical Log. |
| ADM-AC-67 | AuditLog thất bại không ngăn tạo cảnh báo bảo mật đủ điều kiện. Notification thất bại không rollback nghiệp vụ/AuditLog đã thành công; retry, sau đó ghi Technical Log nếu vẫn lỗi; không tạo AuditLog mới hoặc chạy lại nghiệp vụ chỉ vì Notification lỗi. |

## 2. Tiêu chí nghiệm thu – CUS-01 Quản lý tài khoản Customer

Các tiêu chí dưới đây được xây dựng từ các quyết định CUS-01 đã thống nhất và là căn cứ nghiệm thu CUS-01.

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

### 2.1. Xóa tài khoản Customer
| Mã | Tiêu chí nghiệm thu |
|---|---|
| CUS-AC-50 | Chỉ Customer đang Active và có session hợp lệ mới được bắt đầu yêu cầu tự xóa tài khoản; Customer bị khóa phải được Admin mở khóa trước. |
| CUS-AC-51 | Hệ thống yêu cầu xác minh đúng mật khẩu hiện tại và xác nhận rõ ràng trước khi xóa. |
| CUS-AC-52 | Nếu Customer còn Order Pending Confirmation, Confirmed hoặc Shipping, hệ thống từ chối xóa và giữ nguyên toàn bộ dữ liệu. |
| CUS-AC-53 | Khi xóa thành công, một transaction xóa Customer, hồ sơ, địa chỉ, Cart, toàn bộ Order lịch sử và dữ liệu phụ thuộc gồm Order Detail, lịch sử trạng thái, COD/thanh toán liên quan. |
| CUS-AC-54 | Nếu một thao tác xóa trong transaction thất bại, toàn bộ transaction rollback; không được xóa một phần dữ liệu. |
| CUS-AC-55 | Sau khi xóa thành công, mọi session của Customer bị thu hồi; API dùng session cũ bị từ chối. |
| CUS-AC-56 | Email đã xóa có thể được dùng để đăng ký tài khoản mới; tài khoản đã xóa không thể khôi phục. |
| CUS-AC-57 | Sau khi xóa, chỉ còn số liệu thống kê kinh doanh tổng hợp không định danh; không còn lịch sử giao dịch có thể truy ngược về Customer. |
| CUS-AC-58 | Thao tác Customer tự xóa không tạo AuditLog hoặc thông báo cho Customer/Admin. |

### 2.2. Giới hạn phạm vi CUS-01 cần được kiểm tra khi nghiệm thu
- Không có chức năng quên hoặc khôi phục mật khẩu trong MVP.
- Admin không có chức năng đặt lại mật khẩu Customer trong MVP.
- Không hỗ trợ ảnh đại diện Customer trong MVP.
- Số điện thoại không bắt buộc trong hồ sơ cá nhân; phần kiểm tra chi tiết thuộc CUS-02.
- Quản lý hồ sơ và địa chỉ giao hàng chi tiết thuộc CUS-02.

### 2.3. Thông báo In-app dành cho Customer
| Mã | Tiêu chí nghiệm thu |
|---|---|
| CUS-AC-59 | Customer nhận thông báo In-app sau khi Order chuyển thành công sang Confirmed, Rejected, Cancelled (do Customer hủy), Shipping hoặc Delivered; thông báo từ chối có lý do. |
| CUS-AC-60 | Customer nhận thông báo Account khi tài khoản được Admin khóa hoặc mở khóa thành công. |
| CUS-AC-61 | Customer chỉ xem/quản lý thông báo của chính mình; thông báo hiện có vẫn được lưu khi tài khoản bị khóa. |
| CUS-AC-62 | Hệ thống chỉ dùng thông báo In-app; không gửi Email, SMS, Push Notification, thông báo trình duyệt, âm thanh hoặc popup. |
| CUS-AC-63 | Thông báo có loại, tiêu đề, nội dung, thời điểm tạo và trạng thái đọc; danh sách mới nhất trước, 10 thông báo/trang, số chưa đọc hiển thị tối đa 99+. |
| CUS-AC-64 | Mở chi tiết thông báo đánh dấu thông báo đó đã đọc; chỉ xem danh sách không tự động đánh dấu đã đọc. |
| CUS-AC-65 | Customer có thể đánh dấu một hoặc tất cả thông báo đã đọc. |
| CUS-AC-66 | Customer có thể xóa một hoặc nhiều thông báo và lọc theo loại Order/Account trong phạm vi của mình. |
| CUS-AC-67 | Thông báo chỉ tạo sau sự kiện thành công, không tạo trùng khi retry; lỗi thông báo không rollback sự kiện nghiệp vụ và được xử lý retry lỗi tạm thời. |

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


## 4. Tiêu chí nghiệm thu – Step 1.7: Cart, Checkout, Order, Inventory, COD và Coupon

Các tiêu chí dưới đây đặc tả riêng phạm vi Step 1.7 và được sử dụng cùng bộ Acceptance Criteria toàn hệ thống đã được rà soát, chuẩn hóa tại Step 1.11.

### 4.1. Cart và đồng bộ Guest Cart
| Mã | Tiêu chí nghiệm thu |
|---|---|
| CART-AC-01 | Một Cart có thể chứa nhiều Variant; mỗi Variant chỉ có một Cart Line. |
| CART-AC-02 | Thêm lại cùng Variant làm tăng Quantity của Cart Line hiện có, không tạo dòng trùng. |
| CART-AC-03 | Customer Cart được lưu Backend, gắn tài khoản và hiển thị nhất quán trên các thiết bị. |
| CART-AC-04 | Guest Cart lưu localStorage; logout không xóa Customer Cart hoặc tự chuyển thành Guest Cart. |
| CART-AC-05 | Khi Guest đăng nhập/đăng ký, chỉ các Cart Line còn tồn tại tại thời điểm đồng bộ được merge; sản phẩm đã xóa không được đồng bộ. |
| CART-AC-06 | Guest Cart trống không làm thay đổi Customer Cart hiện có. |
| CART-AC-07 | Đồng bộ Guest Cart idempotent; retry cùng Request ID không cộng Quantity lần thứ hai. |
| CART-AC-08 | Quantity vượt tồn kho khi đồng bộ được giữ nguyên và cảnh báo; không tự giảm. |
| CART-AC-09 | Variant ngừng kinh doanh vẫn được giữ trong Cart, có cảnh báo và không thể Checkout. |
| CART-AC-10 | Product/Variant đã xóa hợp lệ được bỏ qua riêng lẻ; các dòng hợp lệ vẫn đồng bộ. Nếu lỗi hệ thống khiến đồng bộ không thể hoàn tất, toàn bộ transaction rollback và Guest Cart được giữ. |
| CART-AC-11 | Cập nhật Quantity đồng thời được xử lý theo thứ tự Backend; request set Quantity được xử lý sau cùng quyết định giá trị cuối. |
| CART-AC-12 | Xóa lặp lại cùng Cart Line là idempotent và không tạo lại dòng. |
| CART-AC-13 | Checkout cùng Request từ nhiều thiết bị không tạo nhiều Order hoặc trừ kho/Coupon nhiều lần. |
| CART-AC-14 | Cart Line được thêm sau khi Customer nhấn “Đặt hàng” không thuộc Request đang gửi/xử lý và vẫn được giữ trong Cart. |
| CART-AC-15 | Quantity trong Request không đổi khi Customer cập nhật Cart sau khi nhấn “Đặt hàng”; Cart Line đã thay đổi không bị xóa nhầm. |
| CART-AC-16 | Order thành công chỉ xóa Cart Line thuộc Request; Order thất bại giữ nguyên Cart. |

### 4.2. Checkout và nguyên tắc ORDER-40
| Mã | Tiêu chí nghiệm thu |
|---|---|
| ORDER-AC-01 | Guest không thể hoàn tất đặt hàng và được yêu cầu đăng nhập. |
| ORDER-AC-02 | Giá hiển thị trong Cart chỉ mang tính tham khảo. Khi Backend tiếp nhận Request, giá từng sản phẩm và phí vận chuyển phải khớp giá trị hiện hành tại thời điểm tiếp nhận và giá trị Customer đã xác nhận; Coupon phải còn hiệu lực và đáp ứng đầy đủ điều kiện áp dụng. Nếu bất kỳ điều kiện nào không đạt, Backend từ chối toàn bộ Request, thông báo rõ nguyên nhân, giữ Cart và yêu cầu Customer kiểm tra/xác nhận lại; không tự thay giá, đổi phí, bỏ Coupon hoặc tính lại tổng tiền để tạo Order. Sau khi Request hợp lệ được tiếp nhận và Order tạo thành công, không đọc lại cấu hình mới để ghi đè snapshot. |
| ORDER-AC-03 | Nếu hệ thống phát hiện giá sản phẩm thay đổi trước khi Customer nhấn “Đặt hàng”, phải hiển thị giá mới và tổng tiền tương ứng để Customer kiểm tra, xác nhận lại. Không bắt buộc cập nhật giá theo thời gian thực trong lúc Customer đang mở Checkout; Backend vẫn đối chiếu giá tại thời điểm tiếp nhận Request theo ORDER-AC-02. |
| ORDER-AC-04 | Nếu hệ thống phát hiện phí vận chuyển thay đổi trước khi Customer nhấn “Đặt hàng”, phải hiển thị phí mới và tổng tiền tương ứng để Customer kiểm tra, xác nhận lại. Không bắt buộc cập nhật phí theo thời gian thực trong lúc Customer đang mở Checkout; Backend vẫn đối chiếu phí tại thời điểm tiếp nhận Request theo ORDER-AC-02. |
| ORDER-AC-05 | Nếu Coupon thay đổi, hết hiệu lực hoặc không còn đáp ứng điều kiện trước khi Customer nhấn “Đặt hàng”, hệ thống phải thông báo rõ tình trạng và tổng tiền áp dụng nếu Customer chọn phương án hợp lệ khác; Customer phải chủ động kiểm tra và xác nhận lại. Không tự bỏ Coupon hoặc âm thầm thay đổi mức giảm để tiếp tục đặt hàng. Backend kiểm tra lại tính hợp lệ tại thời điểm tiếp nhận Request theo ORDER-AC-02. |
| ORDER-AC-06 | Nếu giá sản phẩm, phí vận chuyển hoặc Coupon thay đổi và Customer chưa xác nhận lại thông tin/tổng tiền mới, hệ thống không gửi Request đặt hàng. Nếu Request đã được gửi nhưng bị Backend từ chối do dữ liệu không còn hợp lệ tại thời điểm tiếp nhận, không tạo Order, không trừ tồn kho, không tiêu thụ lượt Coupon và giữ nguyên Cart để Customer kiểm tra/xác nhận lại. |
| ORDER-AC-07 | Khi Customer nhấn “Đặt hàng”, Frontend tạo Request từ đúng bộ thông tin đã xác nhận, gồm Cart Line, Quantity, giá, phí vận chuyển, Coupon/mức giảm và thông tin giao hàng; thay đổi sau đó không làm thay đổi Request trong lúc gửi, tiếp nhận hoặc xử lý. Backend kiểm tra giá sản phẩm, phí vận chuyển và tính hợp lệ/điều kiện Coupon tại thời điểm tiếp nhận Request; nếu có sai lệch hoặc Coupon không hợp lệ thì từ chối toàn bộ Request theo ORDER-AC-02. |
| ORDER-AC-08 | Thay đổi địa chỉ trên thiết bị khác sau khi nhấn “Đặt hàng” không thay thế địa chỉ trong Request đang gửi/xử lý; Order thành công lưu địa chỉ giao hàng từ Request đã được xác nhận. |
| ORDER-AC-09 | Thay đổi Coupon trên thiết bị khác sau khi nhấn “Đặt hàng” không thay thế Coupon/mức giảm trong Request đang gửi/xử lý. Backend vẫn kiểm tra Coupon tại thời điểm tiếp nhận Request; nếu Coupon không còn hiệu lực hoặc không đáp ứng điều kiện thì từ chối toàn bộ Request, giữ Cart và thông báo lý do. |
| ORDER-AC-10 | Admin đổi giá sản phẩm hoặc phí vận chuyển sau khi Customer nhấn “Đặt hàng” không tự ghi đè dữ liệu Request. Nếu thay đổi xảy ra trước khi Backend tiếp nhận và giá/phí trong Request không còn khớp giá trị hiện hành, Backend từ chối Request, thông báo giá/phí Customer đã xác nhận và giá/phí hiện tại, đồng thời giữ Cart. Nếu Request hợp lệ và Order đã tạo thành công, thay đổi sau đó không ảnh hưởng snapshot. |
| ORDER-AC-11 | Admin vô hiệu hóa hoặc thay đổi Coupon/điều kiện/mức giảm sau khi Customer nhấn “Đặt hàng” không làm thay đổi dữ liệu Coupon đã gửi trong Request. Tuy nhiên, Backend kiểm tra Coupon tại thời điểm tiếp nhận Request; nếu Coupon không còn hiệu lực hoặc không đáp ứng điều kiện thì từ chối Request, thông báo lý do và giữ Cart. Nếu Coupon hợp lệ tại thời điểm tiếp nhận và Order tạo thành công, thay đổi sau đó không ảnh hưởng Order. |
| ORDER-AC-12 | Nếu điều kiện toàn vẹn bắt buộc không đáp ứng, bao gồm giá sản phẩm hoặc phí vận chuyển không khớp, Coupon không hợp lệ/không đáp ứng điều kiện tại thời điểm Backend tiếp nhận Request, Product/Variant không hợp lệ hoặc tồn kho không đủ, Backend từ chối toàn bộ Request, thông báo rõ nguyên nhân, giữ Cart và không tự đổi tổng tiền/bỏ Coupon. Không tạo Order, không trừ kho hoặc ghi nhận lượt Coupon một phần. |
| ORDER-AC-13 | Order thành công lưu snapshot Product, Variant, Quantity, giá, phí ship, Coupon/Discount và thông tin giao hàng theo Request đã xác nhận. |
| ORDER-AC-14 | Tổng tiền = Subtotal - Discount + Shipping Fee; tiền tệ là số nguyên VND. |
| ORDER-AC-15 | Session hết hạn trước khi Backend tiếp nhận Request thì không tạo Order/trừ kho và Customer Cart được giữ. |
| ORDER-AC-16 | Nếu Order đã tạo nhưng mất phản hồi, retry cùng Idempotency Key trả về Order cũ, không tạo Order mới. |

### 4.3. Order lifecycle
| Mã | Tiêu chí nghiệm thu |
|---|---|
| ORDER-AC-17 | Order mới có trạng thái Pending Confirmation và thanh toán Unpaid. |
| ORDER-AC-18 | Admin có thể xác nhận Order Pending Confirmation. |
| ORDER-AC-19 | Admin từ chối Order Pending Confirmation phải nhập lý do; lý do được lưu. |
| ORDER-AC-20 | Order quá hạn 24 giờ vẫn Pending Confirmation; không tự động từ chối/hủy hoặc hoàn kho. |
| ORDER-AC-21 | Customer chỉ tự hủy Order Pending Confirmation và phải cung cấp lý do. |
| ORDER-AC-22 | Hủy/từ chối thành công hoàn kho và khôi phục Coupon (nếu có) đúng một lần. |
| ORDER-AC-23 | Luồng thông thường: Pending Confirmation → Confirmed/Rejected/Cancelled; Confirmed → Shipping → Delivered. Ngoại lệ: Admin được chuyển Shipping → Cancelled chỉ sau đủ 3 lần giao thất bại và phải nhập lý do hủy. |
| ORDER-AC-24 | Không cho phép chuyển trạng thái ngược hoặc chuyển khỏi Rejected, Cancelled, Delivered. |
| ORDER-AC-25 | Mỗi lần chuyển trạng thái lưu lịch sử bất biến gồm trạng thái cũ/mới, tác nhân, thời điểm và lý do nếu có. |
| ORDER-AC-26 | Nếu Customer hủy đồng thời Admin xác nhận/từ chối, chỉ chuyển trạng thái hợp lệ đầu tiên thành công được ghi nhận; không hoàn kho/Coupon hai lần. |
| ORDER-AC-27 | Giao hàng thất bại không tự động hủy Order; Order vẫn Shipping và Admin ghi nhận từng lần thử kèm lý do, thời điểm và Admin thực hiện. |
| ORDER-AC-28 | Customer nhận thông báo khi Order được xác nhận, từ chối (kèm lý do), hủy thành công, Shipping hoặc Delivered. |
| ORDER-AC-29 | Customer chỉ xem Order và dữ liệu giao hàng thuộc tài khoản mình. |
| ORDER-AC-30 | Điều kiện và quy trình nghiệm thu việc Customer tự xóa tài khoản được quy định tập trung tại CUS-AC-50 đến CUS-AC-58; nhóm Order không đặt tiêu chí xóa tài khoản riêng. |
| ORDER-AC-31 | Mỗi Order chỉ ghi nhận tối đa 3 lần giao thất bại; lần thứ tư bị Backend từ chối và không tạo lịch sử mới. |
| ORDER-AC-32 | Sau mỗi lần giao thất bại, Order vẫn Shipping; hệ thống không tự động hủy, hoàn kho hoặc khôi phục Coupon. |
| ORDER-AC-33 | Khi đã có 3 lần giao thất bại, Admin có thể hủy Order Shipping với lý do bắt buộc; trước đủ 3 lần, thao tác hủy theo ngoại lệ này bị từ chối. |
| ORDER-AC-34 | Hủy hợp lệ sau 3 lần giao thất bại chuyển Order sang Cancelled và hoàn tồn kho/khôi phục Coupon trong cùng transaction, đúng một lần; lỗi transaction không để lại thay đổi một phần. |
| ORDER-AC-35 | Hủy theo ngoại lệ ghi lịch sử trạng thái và AuditLog, gửi Customer In-app Notification kèm lý do; giao thất bại đơn lẻ không gửi Customer Notification. |
| ORDER-AC-36 | Customer có thể xem lịch sử từng lần giao thất bại trong chi tiết Order; mỗi bản ghi có lý do, thời điểm và Admin thực hiện. |
| ORDER-AC-37 | Khi giá sản phẩm hoặc phí vận chuyển trong Request không khớp giá trị hiện hành tại thời điểm Backend tiếp nhận, hệ thống thông báo chi tiết từng sản phẩm bị thay đổi (tên sản phẩm, giá Customer đã xác nhận, giá hiện tại) và/hoặc phí vận chuyển (phí đã xác nhận, phí hiện tại); từ chối toàn bộ Request, giữ Cart và yêu cầu Customer kiểm tra/xác nhận lại. Không yêu cầu cập nhật giá/phí theo thời gian thực khi Customer đang mở Checkout. |

### 4.4. Inventory
| Mã | Tiêu chí nghiệm thu |
|---|---|
| INV-AC-01 | Tồn kho được quản lý theo từng Variant và không bao giờ âm. |
| INV-AC-02 | Nếu một Variant không đủ hàng, toàn bộ yêu cầu tạo Order thất bại; không tạo Order một phần và không trừ kho bất kỳ Variant nào. |
| INV-AC-03 | Admin giảm tồn kho thấp hơn Quantity trong Cart không làm Cart tự thay đổi; khi đặt hàng, Backend kiểm tra tồn kho thực tế và thông báo số lượng có thể đặt nếu thiếu. |
| INV-AC-04 | Tạo Order đồng thời với điều chỉnh kho không gây oversell, tồn kho âm hoặc lost update. |
| INV-AC-05 | Nếu tồn kho không đủ trước khi transaction tạo Order hoàn tất, toàn bộ yêu cầu thất bại và không trừ kho một phần. |
| INV-AC-06 | Điều chỉnh kho sau khi Order thành công không thay đổi snapshot hoặc Quantity của Order đó. |
| INV-AC-07 | Điều chỉnh kho lưu số lượng trước/sau, Admin và thời điểm; lịch sử không được sửa/xóa và không yêu cầu nhập lý do/ghi chú. |
| INV-AC-08 | Admin nhập số tồn kho mục tiêu mới; hệ thống tự tính chênh lệch. Nếu số mới thấp hơn số hiện tại, Admin phải xác nhận; mọi thay đổi đều tạo lịch sử bất biến và không bắt buộc nhập lý do/ghi chú. |
| INV-AC-09 | Variant đã được sử dụng trong Order không thể xóa cứng; có thể ngừng kinh doanh. |
| INV-AC-10 | MVP không có module nhập hàng riêng; tăng tồn kho được ghi nhận bằng điều chỉnh có lịch sử. |
| INV-AC-11 | Điều chỉnh tồn kho thành công phải được ghi AuditLog; nếu ghi thất bại, retry tối đa 3 lần rồi ghi Technical Log, không rollback nghiệp vụ đã thành công. |

### 4.5. COD
| Mã | Tiêu chí nghiệm thu |
|---|---|
| COD-AC-01 | Order mới bắt đầu Unpaid; trạng thái thanh toán độc lập với trạng thái Order. |
| COD-AC-02 | Chỉ hiển thị/cho phép thao tác **Xác nhận đã thu tiền** khi Order ở trạng thái Delivered và Unpaid. |
| COD-AC-03 | Admin không phải nhập số tiền; khi xác nhận thành công, hệ thống tự ghi nhận số tiền bằng tổng tiền COD đã lưu trong snapshot Order và chuyển trạng thái thanh toán sang Paid. |
| COD-AC-04 | Mỗi Order có tối đa một bản ghi COD thành công; bản ghi thành công không được sửa/xóa trong MVP. |
| COD-AC-05 | Order Delivered nhưng Unpaid vẫn hợp lệ và có thể được ghi nhận COD sau. |
| COD-AC-06 | Retry ghi nhận COD sau khi mất phản hồi không tạo bản ghi trùng. |

### 4.6. Coupon
| Mã | Tiêu chí nghiệm thu |
|---|---|
| COUPON-AC-01 | Mỗi Order chỉ áp dụng tối đa một Coupon. |
| COUPON-AC-02 | Coupon chỉ giảm trên Subtotal, không giảm phí ship; Discount không vượt Subtotal. |
| COUPON-AC-03 | Coupon 100% có thể làm tiền hàng bằng 0 nhưng Customer vẫn trả phí ship COD. |
| COUPON-AC-05 | Backend kiểm tra giới hạn Coupon tổng thể và theo Customer trong transaction tạo Order. |
| COUPON-AC-06 | Xác nhận Coupon không giữ chỗ lượt; khi hai Request tranh lượt cuối, tối đa một Request được dùng lượt đó. |
| COUPON-AC-07 | Nếu Coupon hết lượt hoặc Customer đạt giới hạn tại transaction, từ chối toàn bộ Request, giữ Cart, không tự bỏ Coupon hoặc đổi tổng tiền. |
| COUPON-AC-08 | Lượt Coupon chỉ ghi nhận khi Order tạo thành công; Request thất bại không tiêu thụ lượt. |
| COUPON-AC-09 | Hủy/từ chối Order dùng Coupon khôi phục lượt tổng và quyền sử dụng Customer đúng một lần. |
| COUPON-AC-10 | Coupon đã từng được sử dụng không được xóa cứng; chỉ vô hiệu hóa. |
| COUPON-AC-11 | Admin có thể kích hoạt lại Coupon nếu còn hạn, còn lượt và điều kiện hợp lệ; không thay đổi Order cũ. |
| COUPON-AC-12 | Khôi phục lượt Coupon giữ nguyên ngày hết hạn ban đầu; Coupon hết hạn không thể sử dụng lại. |

## 5. Tiêu chí nghiệm thu bổ sung – Admin
| Mã | Tiêu chí nghiệm thu |
|---|---|
| ADM-AC-68 | Danh sách Order mặc định 10 Order/trang, cho phép chọn 10 hoặc 15; phân trang được xử lý tại Backend. |
| ADM-AC-69 | Admin tìm kiếm Order theo mã Order hoặc email Customer với khớp một phần, không phân biệt hoa/thường và dấu tiếng Việt. |
| ADM-AC-70 | Admin có thể kết hợp lọc trạng thái Order và trạng thái thanh toán; thay đổi bộ lọc/từ khóa về trang 1, chuyển trang giữ điều kiện. |
| ADM-AC-71 | Danh sách Order hiển thị mã Order, thời điểm tạo, tên/email Customer, tổng tiền, trạng thái Order và trạng thái thanh toán. |
| ADM-AC-72 | Danh sách sắp xếp mới nhất theo createdAt; nếu trùng thời điểm, mã Order được dùng làm tiêu chí phụ ổn định. |
| ADM-AC-73 | Admin có thể xem và cập nhật thông tin cá nhân của chính mình; không thể quản lý tài khoản Admin khác. |
| ADM-AC-74 | Admin chỉ đổi được mật khẩu khi cung cấp đúng mật khẩu hiện tại. |
| ADM-AC-75 | Hệ thống từ chối mật khẩu mới nếu dưới 8 ký tự, thiếu chữ cái/chữ số, trùng mật khẩu hiện tại hoặc xác nhận mật khẩu không khớp. |
| ADM-AC-76 | Sau khi đổi mật khẩu thành công, mật khẩu mới được lưu bằng bcrypt; các session khác bị vô hiệu hóa và session hiện tại được giữ lại. |

Các tiêu chí cho 11 chức năng Product Management đã có tại ADM-AC-16 đến ADM-AC-35; tiêu chí Step 1.7 được bổ sung tại mục 4. Bộ Acceptance Criteria toàn hệ thống đã được rà soát, chuẩn hóa và đối chiếu truy vết tại Step 1.11. NFR tổng thể được trình bày tại mục 7.

## 6. Tiêu chí nghiệm thu – Step 1.8: AI Visual Search

> Bộ tiêu chí này đã được rà soát, chuẩn hóa và đối chiếu với yêu cầu chức năng, Use Case tại Step 1.11.

### 6.1. Đầu vào ảnh và tìm kiếm
| Mã | Tiêu chí |
|---|---|
| AI-AC-01 | Guest và Customer sử dụng AI Visual Search mà không cần đăng nhập. |
| AI-AC-02 | Hệ thống chấp nhận JPG/JPEG và PNG, tối đa 10 MB; từ chối định dạng khác hoặc ảnh vượt giới hạn. |
| AI-AC-03 | Người dùng có thể tải ảnh hoặc chụp ảnh tĩnh nếu thiết bị/trình duyệt hỗ trợ; nếu camera không khả dụng vẫn tải ảnh được. |
| AI-AC-04 | Sau khi chọn/chụp ảnh, người dùng xem trước/thay ảnh; hệ thống chỉ tìm kiếm khi nhấn Tìm kiếm. |
| AI-AC-05 | Mỗi lượt chỉ sử dụng một ảnh; ảnh không đọc được hoặc dữ liệu ảnh không hợp lệ bị từ chối. |
| AI-AC-06 | Hệ thống chỉ trả tối đa 10 sản phẩm đang kinh doanh, được phép hiển thị và đạt ngưỡng tương đồng; hết hàng vẫn có thể xuất hiện nếu còn kinh doanh. |
| AI-AC-07 | Product INACTIVE hoặc đã xóa không xuất hiện; Backend kiểm tra lại trạng thái trước khi trả kết quả. |
| AI-AC-08 | Kết quả được sắp xếp giảm dần theo điểm tương đồng; không hiển thị điểm/phần trăm tương đồng. |
| AI-AC-09 | Kết quả hiển thị Product Cards; nhấn thẻ mở trang chi tiết sản phẩm. |
| AI-AC-10 | Tìm kiếm ảnh mới thay thế kết quả cũ; không trộn kết quả và không phân trang. |
| AI-AC-11 | Không có kết quả đạt ngưỡng thì hiển thị thông báo đã thống nhất và giữ ảnh để thử lại/thay ảnh. |

### 6.2. Giới hạn, trạng thái và lỗi
| Mã | Tiêu chí |
|---|---|
| AI-AC-12 | Hệ thống giới hạn 5 lượt/phút cho mỗi Guest IP; Customer giới hạn 5 lượt/phút theo tài khoản và đồng thời áp dụng giới hạn theo IP để chống lạm dụng; chỉ tính khi Backend tiếp nhận request. |
| AI-AC-13 | Chọn/chụp/xem trước ảnh không tính lượt tìm kiếm. |
| AI-AC-14 | Nút Tìm kiếm bị vô hiệu hóa trong lúc request đang xử lý; không gửi request trùng. |
| AI-AC-15 | Request quá 30 giây kết thúc, giải phóng dữ liệu tạm, hiển thị thông báo timeout và cho phép thử lại. |
| AI-AC-16 | AI Service lỗi hiển thị thông báo đã thống nhất; giữ ảnh trên giao diện, không trả kết quả một phần và không fallback tìm kiếm từ khóa. |
| AI-AC-17 | Giao diện có trạng thái loading, hoàn thành và thất bại; không hiển thị phần trăm tiến độ. |
| AI-AC-18 | Sau thành công hoặc thất bại, ảnh và embedding truy vấn tạm được giải phóng phía máy chủ; không lưu lịch sử tìm kiếm. |

### 6.3. Embedding và quản lý ảnh
| Mã | Tiêu chí |
|---|---|
| AI-AC-19 | Khi ảnh sản phẩm lưu thành công, hệ thống khởi tạo quy trình tạo embedding; lỗi AI không làm thao tác lưu ảnh thất bại. |
| AI-AC-20 | Mỗi ProductImage có một trạng thái trong bốn trạng thái: Chưa xử lý, Đang xử lý, Thành công, Thất bại. |
| AI-AC-21 | Ảnh chưa có embedding hợp lệ không tham gia tìm kiếm; sản phẩm có ít nhất một ảnh có embedding hợp lệ vẫn có thể tham gia nếu đủ điều kiện hiển thị. |
| AI-AC-22 | Admin xem trạng thái từng ảnh, lọc theo trạng thái và xem lịch sử xử lý. |
| AI-AC-23 | Admin chỉ retry ảnh mới/ảnh hiện hành có trạng thái FAILED và chưa có embedding hoạt động; mỗi lần retry tạo lịch sử mới, không tự động retry. Nếu thay ảnh thất bại, ảnh cũ vẫn SUCCESS và Admin phải tải lại ảnh ứng viên qua chức năng cập nhật Product. |
| AI-AC-24 | Cùng một ảnh không có hai tác vụ tạo embedding đang hoạt động; request retry trùng bị từ chối. |
| AI-AC-25 | Mỗi sản phẩm chỉ có một thao tác thay ảnh đang xử lý; thao tác thay ảnh thứ hai bị từ chối cho đến khi thao tác trước kết thúc. |
| AI-AC-26 | Khi thay ảnh, embedding cũ tiếp tục được dùng đến khi embedding mới thành công; nếu thất bại, embedding cũ vẫn hoạt động. |
| AI-AC-27 | Kết quả tạo embedding đến muộn của ảnh đã xóa/thay thế không được lưu hoặc ghi đè embedding đang dùng. |
| AI-AC-28 | Xóa ảnh sẽ xóa embedding và EmbeddingHistory tương ứng; AuditLog vẫn được bảo toàn. |
| AI-AC-29 | Khi Backend/AI Service restart, EmbeddingHistory còn PROCESSING nhưng không còn worker phải chuyển FAILED. Nếu là ảnh mới chưa có embedding hoạt động, ProductImage.embeddingStatus chuyển FAILED để Admin retry; nếu là thao tác thay ảnh, xóa pendingImageUrl và giữ nguyên ảnh/embedding/status SUCCESS hiện hành. |
| AI-AC-30 | Khi embedding thất bại, Admin nhận In-app Notification xác định sản phẩm/ảnh và có thể mở khu vực quản lý ảnh liên quan. |
| AI-AC-31 | Guest/Customer không truy cập được trạng thái, lịch sử, nguyên nhân lỗi kỹ thuật hoặc chức năng retry embedding. |

### 6.4. Audit Log
| Mã | Tiêu chí |
|---|---|
| AUD-AC-01 | Hệ thống ghi nhận các thao tác quản trị quan trọng và thao tác bị từ chối/thất bại; không ghi thao tác xem thông thường. |
| AUD-AC-02 | Bản ghi thể hiện người thực hiện, hành động, đối tượng, thời điểm, kết quả và nguyên nhân thất bại nếu có. |
| AUD-AC-03 | Sự kiện đăng nhập và thao tác quản trị quan trọng ghi IP/User-Agent cơ bản nếu xác định được; không ghi mật khẩu/token/session ID. |
| AUD-AC-04 | Admin xem danh sách mới nhất trước, lọc theo hành động/kết quả, tìm theo tên/mã sản phẩm và xem chi tiết. |
| AUD-AC-05 | Danh sách mặc định 10 bản ghi/trang; Admin chọn 10 hoặc 15; thay bộ lọc/từ khóa quay về trang đầu. |
| AUD-AC-06 | Chỉ Admin có phiên hợp lệ được xem/lọc/chi tiết/xuất; Admin không sửa/xóa bản ghi AuditLog. |
| AUD-AC-07 | Xóa ảnh/sản phẩm không xóa AuditLog liên quan. |
| AUD-AC-08 | Xuất Excel .xlsx theo toàn bộ bộ lọc/từ khóa hiện tại, không chỉ trang đang xem; Backend xử lý theo lô và gửi trực tiếp cho trình duyệt. |
| AUD-AC-09 | File xuất có tên admin-audit-log_YYYYMMDD_HHmmss.xlsx, múi giờ UTC+7 và các cột đã thống nhất. |
| AUD-AC-10 | Lỗi/ngắt kết nối khi xuất được thông báo; Admin có thể thử lại; không lưu file Excel tạm trên máy chủ. |
| AUD-AC-11 | AuditLog được giữ không giới hạn trong MVP; không triển khai hash chain hoặc backup riêng. Cảnh báo bảo mật theo các ngưỡng đã thống nhất được ghi nhận riêng, không biến AuditLog thành hệ thống giám sát nâng cao. |

| AUD-AC-12 | AuditLog ghi nhận đầy đủ các nhóm thao tác quản trị quan trọng, bao gồm xuất AuditLog; không ghi thao tác xem/lọc thông thường. |
| AUD-AC-13 | Chỉnh sửa ghi trường và giá trị cũ/mới nếu không nhạy cảm; thao tác hàng loạt chỉ tạo một bản ghi tổng hợp, có số lượng thành công/thất bại và đối tượng thất bại/nguyên nhân nếu có. |
| AUD-AC-14 | Tìm kiếm tên/mã sản phẩm khớp một phần, không phân biệt hoa/thường và dấu tiếng Việt, loại bỏ khoảng trắng đầu/cuối; có thể kết hợp với bộ lọc Hành động/Kết quả. |
| AUD-AC-15 | Backend phân trang; đổi bộ lọc/từ khóa/kích thước trang về trang 1, chuyển trang giữ điều kiện; sắp xếp thời điểm mới nhất trước và ID giảm dần khi trùng thời điểm. |
| AUD-AC-16 | Danh sách không tự làm mới khi có bản ghi mới; tải lại/chuyển trang truy vấn dữ liệu mới nhất. Nếu trang hiện tại rỗng sau thay đổi dữ liệu, chuyển về trang trước gần nhất còn dữ liệu. |
| AUD-AC-17 | Xuất Excel lấy toàn bộ bản ghi phù hợp với bộ lọc/từ khóa, không chỉ trang hiện tại; Backend cố định phạm vi tại thời điểm nhận yêu cầu và loại trừ bản ghi phát sinh sau thời điểm đó. |
| AUD-AC-18 | Backend đọc dữ liệu theo lô và gửi file trực tiếp; không lưu file tạm, không tạo URL công khai; chỉ Admin có phiên hợp lệ được nhận file. |
| AUD-AC-19 | Frontend khóa thao tác xuất khi đang xử lý và Backend chống request trùng; lỗi/ngắt kết nối trước khi gửi hết dữ liệu được báo là thất bại và cho phép thử lại. |
| AUD-AC-20 | Xuất chỉ được ghi thành công khi tạo file hoàn tất và gửi hết dữ liệu mà không phát hiện lỗi; không khẳng định Admin đã lưu file. |
| AUD-AC-21 | File có đúng tên, múi giờ và các cột đã quy định; dữ liệu văn bản không bị Excel thực thi như công thức; dữ liệu gốc trong Database không thay đổi. |
| AUD-AC-22 | Sau khi xuất kết thúc, AuditLog ghi Admin, thời điểm, kết quả, số lượng bản ghi và nguyên nhân thất bại nếu có; bản ghi này không nằm trong chính file vừa xuất. |
| AUD-AC-23 | Nếu ghi AuditLog thất bại, hệ thống retry tối đa 3 lần rồi ghi Technical Log; không rollback thao tác đã thành công, không tự xuất lại và không hiển thị thông báo ghi log thành công sai sự thật. |
| AUD-AC-24 | Nếu đối tượng liên quan bị xóa, AuditLog vẫn hiển thị snapshot định danh; không phụ thuộc dữ liệu đối tượng gốc. |

## 7. Tiêu chí nghiệm thu NFR tổng thể – Step 1.9
Các tiêu chí dưới đây dùng để kiểm tra việc đáp ứng NFR tổng thể. Kết quả kiểm thử định lượng cần ghi nhận môi trường và bộ dữ liệu sử dụng; các yêu cầu định tính được đánh giá bằng checklist hoặc kiểm tra tài liệu.

### 7.1. Hiệu năng và tải đồng thời
| Mã | Tiêu chí nghiệm thu |
|---|---|
| NFR-AC-01 | Trong điều kiện kiểm thử bình thường đã ghi nhận, API thông thường có thời gian phản hồi không quá 2 giây. |
| NFR-AC-02 | Trong điều kiện kiểm thử bình thường đã ghi nhận, thao tác Dashboard, thống kê và xử lý nghiệp vụ phức tạp thông thường có thời gian phản hồi không quá 3 giây. |
| NFR-AC-03 | Bộ kiểm thử tải có thể mô phỏng 20 người dùng đồng thời và 10 yêu cầu thông thường đang được xử lý đồng thời. |
| NFR-AC-04 | Khi kiểm thử ít nhất 3 yêu cầu tạo đơn đồng thời trên lượng tồn kho giới hạn, không phát sinh oversell hoặc tồn kho âm; transaction thất bại không để lại thay đổi một phần. |
| NFR-AC-05 | AI Service không xử lý quá 2 tác vụ tìm kiếm ảnh đồng thời trong cấu hình kiểm thử MVP; các chức năng mua sắm thông thường vẫn sử dụng được. |
| NFR-AC-06 | AI Visual Search tuân thủ timeout tối đa 30 giây và các giới hạn AI đã nêu tại nhóm NFR-AI. |

### 7.2. Bảo mật, toàn vẹn và xử lý lỗi
| Mã | Tiêu chí nghiệm thu |
|---|---|
| NFR-AC-07 | Repository không chứa mật khẩu Database, Session Secret, API Key hoặc thông tin bí mật; cấu hình nhạy cảm được cung cấp qua môi trường/tệp cấu hình không đưa lên GitHub. |
| NFR-AC-08 | API/tài nguyên được bảo vệ từ chối truy cập không có quyền hợp lệ kể cả khi gọi trực tiếp, không phụ thuộc trạng thái hiển thị trên Frontend. |
| NFR-AC-09 | Kiểm tra các thao tác ghi dữ liệu liên quan: transaction thất bại phải rollback các thay đổi thuộc transaction đó; các ràng buộc Database ngăn dữ liệu vi phạm. |
| NFR-AC-10 | Thông báo lỗi cho người dùng không hiển thị stack trace, đường dẫn máy chủ, thông tin kết nối hoặc bí mật. |
| NFR-AC-11 | Khi AI Service không khả dụng, các chức năng mua sắm thông thường vẫn hoạt động và không nhận kết quả tìm kiếm một phần. |
| NFR-AC-12 | Log kỹ thuật không chứa mật khẩu, token, Session ID, API Key hoặc dữ liệu cá nhân nhạy cảm; AuditLog được quản lý tách biệt. |

### 7.3. Tương thích và khả năng sử dụng
| Mã | Tiêu chí nghiệm thu |
|---|---|
| NFR-AC-13 | Kiểm thử các chức năng chính trên phiên bản ổn định gần đây của Chrome, Edge và Firefox. |
| NFR-AC-14 | Giao diện được kiểm tra trên màn hình máy tính, máy tính bảng và điện thoại thông minh; nội dung và thao tác chính không bị che khuất hoặc tràn gây cản trở. |
| NFR-AC-15 | Khi camera không được hỗ trợ hoặc người dùng từ chối quyền camera, chức năng tải ảnh lên vẫn sử dụng được. |
| NFR-AC-16 | Các thao tác quan trọng có xác nhận/thông báo phù hợp; trạng thái xử lý và kết quả thành công/thất bại được hiển thị rõ. |
| NFR-AC-17 | Biểu mẫu có hướng dẫn và chỉ rõ trường dữ liệu không hợp lệ để người dùng sửa. |

### 7.4. Bảo trì, sao lưu và triển khai
| Mã | Tiêu chí nghiệm thu |
|---|---|
| NFR-AC-18 | Cấu trúc mã nguồn thể hiện module và trách nhiệm rõ ràng; các thành phần Frontend, Backend, Database và AI Service có ranh giới giao tiếp được mô tả. |
| NFR-AC-19 | Có thể thực hiện kiểm thử độc lập các chức năng quan trọng: xác thực, phân quyền, tồn kho, đặt hàng và AI Visual Search. |
| NFR-AC-20 | Có hướng dẫn sao lưu và khôi phục PostgreSQL; bản sao lưu không được đưa công khai vào repository. |
| NFR-AC-21 | Có hướng dẫn cài đặt, cấu hình và khởi chạy các thành phần; nếu sử dụng Docker/Docker Compose thì có hướng dẫn lệnh và cấu hình cần thiết. |
| NFR-AC-22 | Khi thiếu cấu hình hoặc dịch vụ phụ thuộc, thông báo lỗi đủ rõ để xác định thành phần cần kiểm tra nhưng không làm lộ bí mật. |

