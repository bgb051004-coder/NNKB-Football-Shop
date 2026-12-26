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
| FR-AUTH-07 | Mỗi tài khoản Admin chỉ có một phiên đăng nhập hoạt động; khi Admin đăng nhập mới, phiên trước đó của cùng tài khoản bị vô hiệu hóa. | Admin |

### 1.2. Guest Cart

| Mã | Yêu cầu | Actor |
|---|---|---|
| FR-CART-01 | Guest được thêm sản phẩm vào giỏ hàng mà không cần đăng nhập. | Guest |
| FR-CART-02 | Giỏ hàng Guest được lưu tạm trên trình duyệt bằng localStorage. | Guest |
| FR-CART-03 | Khi Guest đăng nhập hoặc đăng ký, hệ thống đồng bộ giỏ tạm với giỏ hàng tài khoản. | Customer |
| FR-CART-04 | Khi đồng bộ, hệ thống gộp số lượng nếu cùng biến thể sản phẩm xuất hiện trong hai giỏ. | Customer |
| FR-CART-05 | Backend phải xác minh sản phẩm, biến thể, giá và tồn kho trước khi chấp nhận giỏ hàng để đặt hàng. | Customer |
| FR-CART-06 | Người dùng phải đăng nhập trước khi hoàn tất đặt hàng. | Customer |

Lưu ý: FR-CART-01 đến FR-CART-06 là yêu cầu nền tảng. Các yêu cầu chi tiết Step 1.7 được bổ sung tại mục 2.11.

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

Quy tắc: chỉ có hai Category CLB/ĐTQG; Team phân loại CLUB/NATIONAL; Season CLB dùng YYYY/YY và Season đội tuyển dùng YYYY. Season phải cùng loại với Team. Dữ liệu Category, Team hoặc Season đang được sản phẩm sử dụng không được xóa cứng; Admin có thể ngừng sử dụng.

### 2.3. Product Management

| Mã | Yêu cầu chức năng |
|---|---|
| FR-PROD-01 | Admin có thể quản lý thông tin sản phẩm. |
| FR-PROD-02 | Admin có thể quản lý nhiều hình ảnh cho một sản phẩm. |
| FR-PROD-03 | Admin có thể quản lý các biến thể kích thước. |
| FR-PROD-04 | Admin có thể thực hiện đầy đủ 11 chức năng Product Management đã thống nhất. |
| FR-PROD-05 | Customer và Guest có thể xem danh sách và chi tiết sản phẩm. |
| FR-PROD-06 | Customer và Guest có thể tìm kiếm và lọc sản phẩm. |
| FR-PROD-07 | Admin xem danh sách sản phẩm theo phân trang; mặc định 10 sản phẩm/trang và cho phép chọn 10 hoặc 15 sản phẩm/trang. |
| FR-PROD-08 | Admin thêm sản phẩm bằng cách chọn danh mục, đội bóng, mùa giải, loại áo (HOME/AWAY/THIRD), giá, hình ảnh và các size được phép (S/M/L/XL/XXL). Tên sản phẩm được tự động tạo từ đội bóng + mùa giải + loại áo; mô tả tùy chọn. Mỗi tổ hợp đội bóng + mùa giải + loại áo chỉ có một sản phẩm. |
| FR-PROD-09 | Hệ thống tự động sinh mã duy nhất khi tạo sản phẩm thành công; Admin không được nhập hoặc chỉnh sửa mã. |
| FR-PROD-10 | Admin cập nhật thông tin sản phẩm nhưng không được thay đổi mã sản phẩm. |
| FR-PROD-11 | Hệ thống kiểm tra tính hợp lệ của dữ liệu trước khi lưu sản phẩm hoặc cập nhật sản phẩm. |
| FR-PROD-12 | Admin xem chi tiết sản phẩm, bao gồm thông tin chung, giá bán, kích cỡ, tồn kho từng kích cỡ, hình ảnh, trạng thái, ngày tạo và ngày cập nhật. |
| FR-PROD-13 | Admin xóa một hoặc nhiều sản phẩm bằng checkbox và phải xác nhận trước khi xóa. |
| FR-PROD-14 | Chỉ cho phép xóa cứng Product khi chưa từng được OrderItem tham chiếu và không có InventoryAdjustment thuộc bất kỳ Variant nào của Product; nếu một trong hai điều kiện không đạt, Admin phải chuyển Product sang INACTIVE. |
| FR-PROD-15 | Admin tìm kiếm sản phẩm theo mã, tên, đội bóng, mùa giải, danh mục và trạng thái. |
| FR-PROD-16 | Tìm kiếm không phân biệt chữ hoa/chữ thường và dấu tiếng Việt. |
| FR-PROD-17 | Admin sao chép một sản phẩm; hệ thống sinh mã mới, sao chép thông tin và hình ảnh, đặt tồn kho tất cả kích cỡ bằng 0, trạng thái mặc định là INACTIVE (Ẩn). |
| FR-PROD-18 | Admin sao chép nhiều sản phẩm; mỗi sản phẩm được tạo thành một bản sao riêng với mã mới, tồn kho bằng 0 và trạng thái mặc định là INACTIVE (Ẩn). |
| FR-PROD-19 | Khi sao chép nhiều sản phẩm, hệ thống thông báo cụ thể sản phẩm không thể sao chép nhưng vẫn xử lý các sản phẩm hợp lệ. |
| FR-PROD-20 | Admin Import/Export dữ liệu sản phẩm bằng Excel (.xlsx), JSON (.json) và XML (.xml). |
| FR-PROD-21 | Hệ thống kiểm tra từng bản ghi khi Import; bản ghi hợp lệ được lưu, bản ghi lỗi không được lưu. |
| FR-PROD-22 | Khi Import có lỗi, hệ thống thông báo số lượng thành công, thất bại và nguyên nhân lỗi cụ thể. |
| FR-PROD-23 | Admin có thể tải file chứa các bản ghi lỗi, chỉnh sửa và Import lại. |
| FR-PROD-24 | Hệ thống tự sinh mã sản phẩm mới khi Import; không cho phép ghi đè mã sản phẩm hiện có. Tồn kho sản phẩm Import mặc định bằng 0. |
| FR-PROD-25 | Admin cấu hình ẩn/hiện các cột trong bảng sản phẩm, khôi phục cấu hình mặc định và lưu lựa chọn cho lần truy cập sau. |
| FR-PROD-26 | Hệ thống không cho phép ẩn cột checkbox và cột thao tác. |
| FR-PROD-27 | Admin sử dụng các phím tắt đã thống nhất để thực hiện chức năng quản lý sản phẩm. |
| FR-PROD-28 | Phím tắt chỉ hoạt động trong trang quản lý sản phẩm và không kích hoạt khi Admin đang nhập liệu trong Input/Textarea. |
| FR-PROD-29 | Hệ thống cung cấp danh sách phím tắt để Admin tra cứu; thao tác xóa vẫn yêu cầu xác nhận. |

### 2.4. Inventory Management

| Mã | Yêu cầu chức năng |
|---|---|
| FR-INV-01 | Admin có thể theo dõi tồn kho theo từng biến thể sản phẩm. |
| FR-INV-02 | Admin có thể điều chỉnh tăng/giảm tồn kho theo từng biến thể sản phẩm. |
| FR-INV-03 | Hệ thống lưu lịch sử biến động kho. |
| FR-INV-04 | Hệ thống kiểm tra tồn kho khi đặt hàng. |
| FR-INV-05 | Hệ thống cập nhật tồn kho theo các quy tắc xử lý đơn hàng đã thống nhất. |

Quy tắc đã chốt: không cho phép tồn kho âm; mọi lần điều chỉnh tăng/giảm tồn kho đều có lịch sử; MVP không có module nhập hàng riêng. Ngưỡng cảnh báo tồn kho thấp dùng chung toàn hệ thống, mặc định 5 sản phẩm và Admin có thể thay đổi trong SystemConfiguration; không lưu ngưỡng riêng trên từng Variant. Chi tiết transaction được bổ sung tại mục 2.11.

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

Công thức: `Total Amount = Subtotal - Discount + Shipping Fee`. Order lưu snapshot dữ liệu Customer đã xác nhận trong Request. MVP chỉ hỗ trợ COD; giao hàng được mô phỏng và cập nhật thủ công. Yêu cầu chi tiết được bổ sung tại mục 2.11.

### 2.7. Coupon Management

| Mã | Yêu cầu chức năng |
|---|---|
| FR-COUPON-01 | Admin có thể tạo và quản lý Coupon. |
| FR-COUPON-02 | Admin có thể cấu hình điều kiện áp dụng Coupon. |
| FR-COUPON-03 | Customer có thể nhập Coupon khi đặt hàng. |
| FR-COUPON-04 | Hệ thống kiểm tra tính hợp lệ của Coupon. |
| FR-COUPON-05 | Hệ thống giới hạn và ghi nhận tổng lượt sử dụng Coupon bằng usageLimit/usedCount; không giới hạn lượt dùng theo từng Customer và không tạo CouponUsage riêng. |

### 2.8. Customer Management

| Mã | Yêu cầu chức năng |
|---|---|
| FR-CUSTOMER-01 | Admin có thể xem danh sách khách hàng. |
| FR-CUSTOMER-02 | Admin có thể tìm kiếm khách hàng. |
| FR-CUSTOMER-03 | Admin có thể xem thông tin chi tiết khách hàng. |
| FR-CUSTOMER-04 | Admin có thể xem lịch sử mua hàng của khách hàng khi dữ liệu lịch sử còn được lưu hợp lệ. |
| FR-CUSTOMER-05 | Admin có thể khóa tài khoản Customer đang hoạt động; thao tác khóa bắt buộc có lý do và xác nhận. |
| FR-CUSTOMER-06 | Admin có thể mở khóa tài khoản Customer đang bị khóa sau khi xác nhận; lý do mở khóa không bắt buộc. |

Quy tắc: Admin không được chỉnh sửa hồ sơ Customer, đặt lại mật khẩu Customer hoặc xóa tài khoản Customer; không được xem mật khẩu gốc hoặc mật khẩu đã băm. Khi khóa, hệ thống thu hồi toàn bộ session Customer; dữ liệu và Cart được giữ lại, các Order hiện có vẫn được Admin xử lý.

### 2.9. Dashboard & Statistics

| Mã | Yêu cầu chức năng |
|---|---|
| FR-DASH-01 | Dashboard hiển thị tổng doanh thu. |
| FR-DASH-02 | Dashboard hiển thị tổng số đơn hàng. |
| FR-DASH-03 | Dashboard thống kê đơn hàng theo trạng thái. |
| FR-DASH-04 | Dashboard hiển thị sản phẩm bán chạy. |
| FR-DASH-05 | Dashboard hiển thị sản phẩm tồn kho thấp. |
| FR-DASH-06 | Dashboard thống kê doanh thu theo thời gian. |

Dashboard phải sử dụng dữ liệu thực tế. Quy tắc tính toán chi tiết của từng chỉ số sẽ được chốt trong thiết kế Dashboard ở Giai đoạn 2.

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


### 2.11. Yêu cầu chức năng chi tiết – Step 1.7

#### Cart và đồng bộ Guest Cart
| Mã | Yêu cầu chức năng | Mức độ |
|---|---|---|
| FR-CART-07 | Cart hỗ trợ nhiều Cart Line; mỗi dòng xác định một Product Variant và Quantity. | Must |
| FR-CART-08 | Mỗi Variant chỉ có một Cart Line; thêm lại cùng Variant làm tăng Quantity. | Must |
| FR-CART-09 | Customer Cart lưu tại Backend, gắn Customer và dùng chung giữa các thiết bị. | Must |
| FR-CART-10 | Cart không giữ chỗ tồn kho; logout không xóa Customer Cart hoặc tự chuyển thành Guest Cart. | Must |
| FR-CART-11 | Đồng bộ Guest Cart gộp Quantity cùng Variant và chỉ xóa Guest Cart sau khi Backend xác nhận thành công. | Must |
| FR-CART-12 | Đồng bộ Guest Cart idempotent; retry cùng Request ID không merge nhiều lần. | Must |
| FR-CART-13 | Quantity vượt tồn kho khi đồng bộ được giữ nguyên và cảnh báo; không tự giảm. | Must |
| FR-CART-14 | Variant ngừng kinh doanh được giữ trong Cart nhưng chặn Checkout; Product/Variant đã xóa hợp lệ được bỏ qua riêng lẻ và thông báo. | Must |
| FR-CART-15 | Cập nhật Quantity đồng thời được xử lý theo thứ tự Backend; request set Quantity sau cùng quyết định giá trị cuối; delete lặp lại idempotent. | Must |
| FR-CART-16 | Checkout cùng Request từ nhiều thiết bị không tạo nhiều Order hoặc cập nhật kho/Coupon nhiều lần. | Must |
| FR-CART-17 | Khi Customer nhấn “Đặt hàng”, Request chứa đúng Cart Line và Quantity đã xác nhận tại thời điểm nhấn; thay đổi Cart sau đó không làm đổi Request. | Must |
| FR-CART-18 | Khi Order thành công, chỉ xóa Cart Line thuộc Request; Cart Line thêm hoặc thay đổi sau thời điểm gửi Request phải được giữ. | Must |

#### Checkout, giá và tạo Order
| Mã | Yêu cầu chức năng | Mức độ |
|---|---|---|
| FR-ORD-10 | Frontend tạo Request từ bộ thông tin Checkout Customer đã xác nhận khi nhấn “Đặt hàng”. | Must |
| FR-ORD-11 | Backend xử lý đúng dữ liệu Request; thay đổi sau thời điểm Customer nhấn nút không được ghi đè Request. Tại thời điểm tiếp nhận Request, Backend đối chiếu giá từng sản phẩm và phí vận chuyển với giá trị hiện hành, đồng thời kiểm tra Coupon còn hiệu lực và đáp ứng điều kiện áp dụng. Nếu có sai lệch hoặc Coupon không hợp lệ, từ chối toàn bộ Request, thông báo rõ nguyên nhân, giữ Cart; không tự thay giá/phí, bỏ Coupon hoặc tính lại tổng tiền để tạo Order. Sau khi Request hợp lệ được tiếp nhận và Order tạo thành công, không đọc lại cấu hình mới để ghi đè snapshot. | Must |
| FR-ORD-12 | Nếu hệ thống phát hiện giá sản phẩm, phí vận chuyển hoặc Coupon thay đổi trước khi Customer nhấn “Đặt hàng”, phải thông báo tình trạng và yêu cầu Customer kiểm tra/xác nhận lại; không bắt buộc cập nhật theo thời gian thực trong lúc Checkout đang mở. Nếu Backend từ chối Request do giá/phí không khớp hoặc Coupon không hợp lệ tại thời điểm tiếp nhận, phải thông báo chi tiết dữ liệu đã xác nhận và dữ liệu hiện hành/lý do không hợp lệ, giữ Cart và yêu cầu Customer xác nhận lại. | Must |
| FR-ORD-13 | Order lưu snapshot Product, Variant, Quantity, giá, phí ship, Coupon/Discount và thông tin giao hàng theo Request đã xác nhận. | Must |
| FR-ORD-14 | Backend kiểm tra tồn kho và giới hạn Coupon trong transaction tạo Order; không tạo Order một phần. | Must |
| FR-ORD-15 | Nếu tồn kho hoặc giới hạn Coupon không đáp ứng, từ chối toàn bộ Request, thông báo lý do, giữ Cart; không tự đổi tổng tiền hoặc bỏ Coupon. | Must |
| FR-ORD-16 | Tạo Order, trừ tồn kho và ghi nhận lượt Coupon phải nguyên tử trong một transaction. | Must |
| FR-ORD-17 | Request đặt hàng dùng Idempotency Key; retry cùng Request trả kết quả trước đó và không tạo Order trùng. | Must |
| FR-ORD-18 | Session hết hạn trước khi Backend tiếp nhận Request thì từ chối, không tạo Order/trừ kho và giữ Customer Cart. | Must |
| FR-ORD-19 | Tổng tiền = Subtotal - Discount + Shipping Fee; giá trị tiền tệ là số nguyên VND. | Must |

#### Inventory
| Mã | Yêu cầu chức năng | Mức độ |
|---|---|---|
| FR-INV-06 | Backend kiểm tra và trừ tồn kho theo từng Variant một cách nguyên tử khi tạo Order. | Must |
| FR-INV-07 | Nếu bất kỳ Variant nào thiếu tồn kho, toàn bộ yêu cầu tạo Order thất bại và không trừ kho bất kỳ Variant nào. | Must |
| FR-INV-08 | Xử lý đồng thời giữa tạo Order và điều chỉnh kho phải ngăn oversell, tồn kho âm và lost update. | Must |
| FR-INV-09 | Điều chỉnh kho không làm thay đổi snapshot hoặc Quantity của Order đã tạo. | Must |
| FR-INV-10 | Mọi điều chỉnh kho lưu số lượng trước/sau, Admin và thời điểm; lịch sử bất biến, không yêu cầu nhập lý do/ghi chú. | Must |
| FR-INV-11 | Admin điều chỉnh tồn kho bằng cách nhập số tồn kho mục tiêu mới; Backend tự tính chênh lệch so với số hiện tại. Nếu số mới thấp hơn số hiện tại, yêu cầu Admin xác nhận trước khi lưu. Mọi thay đổi tạo lịch sử bất biến; không bắt buộc nhập lý do/ghi chú. | Must |
| FR-INV-12 | Variant đã sử dụng trong Order không được xóa cứng; có thể ngừng kinh doanh. | Must |
| FR-INV-13 | MVP không có module nhập hàng riêng; tăng tồn kho được ghi nhận bằng điều chỉnh kho có lịch sử. | Must |
| FR-INV-14 | Mỗi lần điều chỉnh tồn kho thành công phải được ghi AuditLog theo phạm vi thao tác quản trị quan trọng; lỗi AuditLog không rollback nghiệp vụ, retry tối đa 3 lần rồi ghi Technical Log. | Must |

#### Order lifecycle và COD
| Mã | Yêu cầu chức năng | Mức độ |
|---|---|---|
| FR-ORD-20 | Order mới tạo có trạng thái Pending Confirmation và thanh toán Unpaid. | Must |
| FR-ORD-21 | Admin xác nhận hoặc từ chối Order Pending Confirmation; từ chối bắt buộc có lý do. | Must |
| FR-ORD-22 | Admin có 24 giờ xử lý; quá hạn không tự động từ chối, hủy hoặc hoàn kho. | Must |
| FR-ORD-23 | Customer chỉ tự hủy Order Pending Confirmation và phải cung cấp lý do. | Must |
| FR-ORD-24 | Hoàn kho và khôi phục Coupon khi hủy/từ chối phải nguyên tử, idempotent và chỉ một lần. | Must |
| FR-ORD-25 | Luồng trạng thái thông thường: Pending Confirmation → Confirmed/Rejected/Cancelled; Confirmed → Shipping → Delivered; ngoại lệ Admin chuyển Shipping → Cancelled chỉ sau đủ 3 lần giao thất bại. | Must |
| FR-ORD-26 | Mỗi lần chuyển trạng thái lưu lịch sử bất biến gồm trạng thái cũ/mới, tác nhân, thời điểm và lý do nếu có. | Must |
| FR-ORD-27 | Giao hàng MVP được Admin cập nhật thủ công; mỗi lần giao thất bại bắt buộc có lý do, Backend tự ghi thời điểm/Admin, Order vẫn Shipping và mỗi lần được lưu thành lịch sử riêng. | Must |
| FR-ORD-28 | Customer hủy đồng thời Admin xác nhận/từ chối: chuyển trạng thái hợp lệ đầu tiên thành công; không hoàn kho/Coupon hai lần. | Must |
| FR-ORD-29 | Order đã tạo giữ nguyên snapshot sản phẩm, số lượng, giá, phí ship, Coupon và thông tin giao hàng. | Must |
| FR-ORD-31 | Tạo thông báo In-app cho Customer sau khi Order được xác nhận, từ chối, Customer hủy thành công, Admin hủy hợp lệ sau 3 lần giao thất bại, chuyển Shipping hoặc Delivered; thông báo hủy có lý do. | Must |
| FR-ORD-32 | Customer chỉ được xem Cart, Order và dữ liệu giao hàng thuộc tài khoản mình. | Must |
| FR-ORD-33 | Mỗi Order tối đa 3 lần giao thất bại; lần thứ tư bị từ chối. Sau lần thứ ba, không tự động hủy Order. | Must |
| FR-ORD-34 | Khi Order Shipping đã có đủ 3 lần giao thất bại, Admin được phép hủy với lý do bắt buộc; không cho phép hủy theo ngoại lệ này trước đủ 3 lần. | Must |
| FR-ORD-35 | Admin hủy Order Shipping sau 3 lần giao thất bại phải chuyển Cancelled và hoàn tồn kho/khôi phục Coupon (nếu có) nguyên tử, idempotent, đúng một lần. | Must |
| FR-ORD-36 | Giao thất bại không tạo In-app Notification cho Customer; Customer có thể xem lịch sử giao hàng trong chi tiết Order. | Must |

| Mã | Yêu cầu chức năng | Mức độ |
|---|---|---|
| FR-COD-01 | Order tạo thành công bắt đầu Unpaid; trạng thái thanh toán độc lập với trạng thái Order. | Must |
| FR-COD-02 | Admin chỉ ghi nhận COD khi Order Delivered. | Must |
| FR-COD-03 | Admin xác nhận đã thu tiền COD bằng thao tác xác nhận, không phải nhập số tiền; hệ thống ghi nhận số tiền theo tổng tiền COD đã lưu trong Order. | Must |
| FR-COD-04 | Mỗi Order có tối đa một bản ghi COD thành công; không sửa/xóa bản ghi thành công trong MVP. | Must |
| FR-COD-05 | Order Delivered nhưng Unpaid vẫn hợp lệ và có thể ghi nhận COD sau. | Must |
| FR-COD-06 | Ghi nhận COD idempotent; retry không tạo bản ghi thu tiền trùng. | Must |

#### Coupon
| Mã | Yêu cầu chức năng | Mức độ |
|---|---|---|
| FR-COUPON-06 | Mỗi Order tối đa một Coupon; Coupon chỉ giảm trên Subtotal sản phẩm, không giảm phí ship. | Must |
| FR-COUPON-07 | Discount không vượt Subtotal; Coupon 100% có thể đưa tiền hàng về 0 nhưng vẫn trả phí ship COD. | Must |
| FR-COUPON-09 | Coupon đã xác nhận trong Request không bị thay đổi bởi cập nhật sau thời điểm Customer nhấn “Đặt hàng”. | Must |
| FR-COUPON-10 | Xác nhận Coupon không giữ chỗ lượt; Backend kiểm tra và cập nhật lượt trong transaction tạo Order. | Must |
| FR-COUPON-11 | Nếu Coupon hết lượt hoặc Customer đạt giới hạn tại thời điểm transaction, từ chối toàn bộ Request, không tự bỏ Coupon/đổi tổng tiền và giữ Cart. | Must |
| FR-COUPON-12 | Lượt Coupon chỉ ghi nhận khi Order tạo thành công. | Must |
| FR-COUPON-13 | Khi Order dùng Coupon bị hủy/từ chối thành công, khôi phục lượt tổng và quyền sử dụng của Customer đúng một lần. | Must |
| FR-COUPON-14 | Coupon từng được sử dụng trong Order không được xóa cứng; chỉ vô hiệu hóa. | Must |
| FR-COUPON-15 | Admin có thể kích hoạt lại Coupon nếu còn hạn, còn lượt và điều kiện hợp lệ; chỉ áp dụng cho Request mới. | Must |

## 3. Yêu cầu chức năng – Admin

| Mã | Yêu cầu chức năng | Mô tả |
|---|---|---|
| ADM-FR-01 | Quản lý tài khoản Admin | Admin đăng nhập, đăng xuất, xem/cập nhật thông tin cá nhân và đổi mật khẩu. |
| ADM-FR-02 | Quản lý Category | Thêm, xem, cập nhật và ngừng sử dụng danh mục. |
| ADM-FR-03 | Quản lý Team | Thêm, xem, cập nhật và ngừng sử dụng đội bóng. |
| ADM-FR-04 | Quản lý Season | Thêm, xem, cập nhật và ngừng sử dụng mùa giải. |
| ADM-FR-05 | Quản lý sản phẩm | Quản lý thông tin, hình ảnh, kích thước và trạng thái sản phẩm. |
| ADM-FR-06 | Quản lý tồn kho | Xem, điều chỉnh tăng/giảm và theo dõi lịch sử tồn kho theo từng biến thể kích thước. |
| ADM-FR-07 | Cảnh báo tồn kho thấp | Cảnh báo khi tồn kho của biến thể nhỏ hơn hoặc bằng ngưỡng cấu hình; mặc định là 5. |
| ADM-FR-08 | Quản lý đơn hàng | Xem danh sách, tìm kiếm, xem chi tiết và cập nhật trạng thái đơn hàng theo quy tắc nghiệp vụ. |
| ADM-FR-09 | Quản lý COD | Ghi nhận đơn hàng đã thu tiền hoặc chưa thu tiền. |
| ADM-FR-10 | Quản lý Coupon | Tạo, xem, cập nhật, bật/tắt Coupon và thiết lập điều kiện sử dụng. |
| ADM-FR-11 | Quản lý khách hàng | Xem danh sách, thông tin, trạng thái, lịch sử mua hàng và khóa/mở khóa tài khoản Customer theo quy tắc nghiệp vụ. |
| ADM-FR-12 | Dashboard | Hiển thị 6 nhóm thống kê kinh doanh đã được phê duyệt. |
| ADM-FR-13 | Cấu hình phí vận chuyển | Xem và cập nhật phí vận chuyển cố định. |
| ADM-FR-14 | Quản lý thông báo Admin | Xem và quản lý thông báo vận hành dành riêng cho Admin. |

### 3.1. Quy tắc chức năng bổ sung
- `ADM-FR-02`, `ADM-FR-03`, `ADM-FR-04`: không xóa cứng dữ liệu phân loại đang được sản phẩm sử dụng; thay vào đó cho phép ngừng sử dụng.
- `ADM-FR-06`: không cho phép tồn kho âm; mọi lần điều chỉnh tăng/giảm kho phải có lịch sử ghi nhận.
- `ADM-FR-07`: ngưỡng cảnh báo mặc định là 5 sản phẩm cho mỗi biến thể kích thước; Admin được phép thay đổi.
- `ADM-FR-08`: chỉ cập nhật trạng thái đơn theo luồng hợp lệ; không chuyển đơn đã giao trở lại trạng thái đang xử lý.
- `ADM-FR-09`: trạng thái thanh toán độc lập với trạng thái xử lý đơn hàng.
- `ADM-FR-11`: Admin được khóa/mở khóa Customer; khóa bắt buộc có lý do và xác nhận, mở khóa bắt buộc xác nhận và có thể có lý do tùy chọn. Cả hai thao tác khi thành công đều ghi AuditLog và tạo thông báo In-app cho Customer. Admin thực hiện thao tác nhận Toast/Success Message trực tiếp trên giao diện, không tạo thông báo trong trang thông báo Admin; thao tác thất bại hiển thị thông báo lỗi và không tạo thông báo nghiệp vụ.
- Customer bị khóa không thể đăng nhập hoặc sử dụng chức năng quản lý hồ sơ, địa chỉ, Cart, đặt hàng và tài khoản; dữ liệu/Cart được giữ, Order hiện có vẫn được Admin xử lý. Mở khóa cho phép Customer đăng nhập lại.
- `ADM-FR-13`: thay đổi phí vận chuyển không làm thay đổi các đơn hàng đã được tạo trước đó.

Lưu ý: `ADM-FR-05` đã được phân rã chi tiết trong các yêu cầu `FR-PROD-07` đến `FR-PROD-29`.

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

| FR-CUS-45 | Hệ thống chỉ cho phép Customer đang Active, có session hợp lệ, xác minh đúng mật khẩu hiện tại và xác nhận rõ ràng để yêu cầu xóa tài khoản. | Must |
| FR-CUS-46 | Backend tự xác định Customer từ session và kiểm tra lại điều kiện xóa; Customer bị khóa phải được Admin mở khóa trước khi có thể tự xóa. | Must |
| FR-CUS-47 | Hệ thống từ chối xóa tài khoản nếu Customer còn Order Pending Confirmation, Confirmed hoặc Shipping. | Must |
| FR-CUS-48 | Khi xóa tài khoản thành công, hệ thống xóa Customer, hồ sơ, địa chỉ, Cart, toàn bộ Order lịch sử và dữ liệu phụ thuộc gồm Order Detail, lịch sử trạng thái và bản ghi COD/thanh toán liên quan trong một transaction. | Must |
| FR-CUS-49 | Nếu bất kỳ bước xóa dữ liệu nào thất bại, transaction rollback toàn bộ; không để lại trạng thái xóa một phần. | Must |
| FR-CUS-50 | Sau khi xóa thành công, hệ thống thu hồi toàn bộ session; các request dùng session cũ bị từ chối. | Must |
| FR-CUS-51 | Email của tài khoản đã xóa được phép đăng ký lại; không hỗ trợ khôi phục tài khoản đã xóa. | Must |
| FR-CUS-52 | Chỉ giữ số liệu thống kê kinh doanh đã tổng hợp, không còn định danh cá nhân; không giữ lịch sử giao dịch có thể truy ngược về Customer. | Must |
| FR-CUS-53 | Customer tự xóa tài khoản không tạo AuditLog và không tạo thông báo cho Customer hoặc Admin. | Must |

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
| FR-CUS-22 | Hệ thống cho phép Customer xem thông tin hồ sơ cá nhân của mình. | Must |
| FR-CUS-23 | Hệ thống cho phép Customer cập nhật họ và tên trong hồ sơ cá nhân. | Must |
| FR-CUS-24 | Hệ thống yêu cầu họ và tên không được để trống hoặc chỉ chứa khoảng trắng. | Must |
| FR-CUS-25 | Hệ thống cho phép Customer cập nhật số điện thoại trong hồ sơ cá nhân. | Must |
| FR-CUS-26 | Nếu Customer cung cấp số điện thoại trong hồ sơ, hệ thống phải kiểm tra tính hợp lệ của số điện thoại. | Must |

### 5.2. Quản lý địa chỉ giao hàng

| Mã | Yêu cầu chức năng | Mức độ |
|---|---|---|
| FR-CUS-27 | Hệ thống cho phép Customer xem danh sách địa chỉ giao hàng của mình. | Must |
| FR-CUS-28 | Hệ thống cho phép Customer thêm địa chỉ giao hàng mới. | Must |
| FR-CUS-29 | Hệ thống giới hạn tối đa 5 địa chỉ giao hàng cho mỗi Customer. | Must |
| FR-CUS-30 | Hệ thống yêu cầu tên người nhận và số điện thoại người nhận khi thêm địa chỉ giao hàng. | Must |
| FR-CUS-31 | Hệ thống cho phép địa chỉ giao hàng lấy mặc định tên và số điện thoại người nhận từ hồ sơ cá nhân nếu có. | Must |
| FR-CUS-32 | Hệ thống cho phép Customer chỉnh sửa riêng tên và số điện thoại người nhận tại từng địa chỉ giao hàng. | Must |
| FR-CUS-33 | Hệ thống yêu cầu địa chỉ giao hàng có đầy đủ Tỉnh/Thành phố, Phường/Xã và Địa chỉ chi tiết. | Must |
| FR-CUS-34 | Hệ thống cho phép Customer chỉnh sửa địa chỉ giao hàng của mình. | Must |
| FR-CUS-35 | Hệ thống cho phép Customer xóa địa chỉ giao hàng của mình nếu địa chỉ đó không bị ràng buộc bởi đơn hàng chưa hoàn tất. | Must |
| FR-CUS-36 | Hệ thống không cho phép Customer xóa địa chỉ đang được sử dụng trong đơn hàng chưa hoàn tất. | Must |
| FR-CUS-37 | Hệ thống tự động đặt địa chỉ đầu tiên được thêm làm địa chỉ mặc định. | Must |
| FR-CUS-38 | Hệ thống cho phép Customer lựa chọn đặt địa chỉ mới làm địa chỉ mặc định khi thêm địa chỉ tiếp theo. | Must |
| FR-CUS-39 | Nếu Customer không chọn địa chỉ mới làm mặc định, hệ thống giữ nguyên địa chỉ mặc định hiện tại. | Must |
| FR-CUS-40 | Hệ thống chỉ cho phép mỗi Customer có tối đa một địa chỉ giao hàng mặc định. | Must |
| FR-CUS-41 | Hệ thống cho phép Customer thay đổi địa chỉ giao hàng mặc định. | Must |
| FR-CUS-42 | Khi Customer xóa địa chỉ mặc định và vẫn còn địa chỉ khác, hệ thống tự động chọn địa chỉ đứng đầu danh sách còn lại làm mặc định. | Must |
| FR-CUS-43 | Khi Customer xóa địa chỉ duy nhất, hệ thống không yêu cầu phải duy trì địa chỉ mặc định. | Must |
| FR-CUS-44 | Hệ thống chỉ cho phép Customer xem và quản lý địa chỉ giao hàng thuộc tài khoản của mình. | Must |

### 5.3. Ghi chú CUS-02

- Hồ sơ cá nhân và địa chỉ giao hàng chỉ được Customer đã đăng nhập truy cập và quản lý.
- Số điện thoại trong hồ sơ cá nhân không bắt buộc; số điện thoại người nhận tại địa chỉ giao hàng là bắt buộc.
- Tên và số điện thoại người nhận tại địa chỉ giao hàng được phép khác với thông tin trong hồ sơ cá nhân.
- Khi Customer cập nhật hồ sơ cá nhân, thông tin người nhận tại các địa chỉ đã lưu không tự động thay đổi.
- Khi Customer chỉnh sửa hoặc xóa địa chỉ giao hàng, thông tin giao hàng đã được lưu trong đơn hàng trước đó không bị thay đổi.
- Việc xóa địa chỉ đang được sử dụng trong đơn hàng chưa hoàn tất phải bị từ chối.
- Địa chỉ đang được sử dụng trong Order có trạng thái Pending Confirmation, Confirmed hoặc Shipping được xem là đang được sử dụng trong đơn hàng chưa hoàn tất và không thể xóa.
- Số điện thoại người nhận phải tuân theo định dạng số điện thoại Việt Nam đã thống nhất.

### 5.4. Nội dung tham chiếu và giới hạn tài liệu
- Các quy tắc nghiệp vụ tổng thể và quyết định phạm vi được quản lý tại requirements.md.
- Các tiêu chí nghiệm thu tương ứng được quản lý tại acceptance-criteria.md.
- Chi tiết AI Visual Search, embedding, Audit Log và thông báo Admin được trình bày tại mục 6.


## 6. Functional Requirements – Step 1.8: AI Visual Search và quản trị embedding

### 6.1. AI Visual Search cho Guest/Customer
| Mã | Yêu cầu chức năng | Mức độ |
|---|---|---|
| FR-AI-08 | Guest và Customer có thể mở và sử dụng AI Visual Search mà không cần đăng nhập. | Must |
| FR-AI-09 | Người dùng có thể tải một ảnh JPG/JPEG hoặc PNG từ thiết bị; hệ thống hỗ trợ chụp ảnh tĩnh bằng camera nếu thiết bị/trình duyệt cho phép. | Must |
| FR-AI-10 | Hệ thống từ chối ảnh không đúng định dạng, không đọc được hoặc vượt quá 10 MB; không tự nén ảnh trong MVP. | Must |
| FR-AI-11 | Người dùng xem trước, thay ảnh và chỉ bắt đầu tìm kiếm khi nhấn nút Tìm kiếm. | Must |
| FR-AI-12 | Hệ thống gửi ảnh từ Frontend tới Backend; Backend kiểm tra và chuyển ảnh hợp lệ tới AI Service riêng. | Must |
| FR-AI-13 | Hệ thống chỉ trả tối đa 10 sản phẩm đang kinh doanh/được phép hiển thị và có điểm tương đồng đạt ngưỡng; sắp xếp giảm dần. | Must |
| FR-AI-14 | Sản phẩm hết hàng vẫn có thể xuất hiện nếu còn kinh doanh và được phép hiển thị; Product INACTIVE hoặc đã xóa không được trả về. | Must |
| FR-AI-15 | Kết quả hiển thị bằng Product Cards, không hiển thị điểm tương đồng; nhấn thẻ mở chi tiết sản phẩm. | Must |
| FR-AI-16 | Lượt tìm kiếm mới thay thế kết quả cũ; không phân trang và không trộn kết quả nhiều ảnh. | Must |
| FR-AI-17 | Khi không có kết quả đạt ngưỡng, hiển thị thông báo đã thống nhất và giữ ảnh đầu vào để thử lại/thay ảnh. | Must |
| FR-AI-18 | Hệ thống giới hạn 5 lượt/phút; Guest được giới hạn theo IP; Customer được giới hạn theo tài khoản và đồng thời áp dụng giới hạn theo IP để chống lạm dụng; chỉ tính khi Backend tiếp nhận yêu cầu tìm kiếm. | Must |
| FR-AI-19 | Nút Tìm kiếm bị vô hiệu hóa trong lúc request đang xử lý để ngăn gửi trùng. | Must |
| FR-AI-20 | Request tìm kiếm có thời gian xử lý tối đa ban đầu 30 giây; quá hạn kết thúc request, giải phóng dữ liệu tạm và cho phép thử lại. | Must |
| FR-AI-21 | Khi AI Service lỗi hoặc timeout, hiển thị thông báo phù hợp, giữ ảnh trên giao diện, không trả kết quả không đầy đủ và không fallback sang từ khóa. | Must |
| FR-AI-22 | Giao diện thể hiện trạng thái loading, hoàn thành hoặc thất bại; không hiển thị phần trăm tiến độ. | Must |
| FR-AI-23 | Ảnh và embedding truy vấn chỉ được giữ tạm trong quá trình xử lý; không lưu Database, kho ảnh sản phẩm hoặc lịch sử tìm kiếm. | Must |
| FR-AI-24 | Backend kiểm tra lại điều kiện hiển thị sản phẩm tại thời điểm trả kết quả. | Must |

### 6.2. Quản lý embedding ảnh sản phẩm (mở rộng UC-A05)
| Mã | Yêu cầu chức năng | Mức độ |
|---|---|---|
| FR-AI-25 | Sau khi ảnh sản phẩm được lưu, hệ thống khởi tạo quy trình tạo embedding riêng; lỗi AI không làm thao tác lưu ảnh thất bại. | Must |
| FR-AI-26 | Hệ thống quản lý trạng thái embedding riêng cho từng ProductImage theo PENDING, PROCESSING, SUCCESS, FAILED. Trạng thái phản ánh ảnh hiện hành; ảnh thay thế đang xử lý không làm mất trạng thái/embedding cũ. | Must |
| FR-AI-27 | Admin xem danh sách ảnh, trạng thái embedding, lọc theo trạng thái và xem thời điểm xử lý gần nhất. | Must |
| FR-AI-28 | Admin xem lịch sử xử lý embedding của từng ảnh, gồm thời điểm bắt đầu/kết thúc, kết quả, nguyên nhân lỗi và nguồn kích hoạt. | Must |
| FR-AI-29 | Admin chỉ được dùng embedding-retry cho ảnh mới/ảnh hiện hành có `embeddingStatus = FAILED` và chưa có embedding hoạt động; mỗi lần retry tạo bản ghi lịch sử mới. Nếu thay ảnh thất bại, ảnh cũ vẫn `SUCCESS`; muốn thử lại ảnh thay thế phải tải lại file ứng viên qua PATCH Product. | Must |
| FR-AI-30 | Hệ thống không tự động retry tạo embedding; cùng một ảnh không có hai tác vụ tạo embedding hoạt động đồng thời. | Must |
| FR-AI-31 | Khi thay ảnh, lưu URL ảnh ứng viên riêng trong pendingImageUrl; giữ imageUrl và embedding cũ đến khi embedding mới thành công. Khi thành công mới hoán đổi ảnh/embedding; khi thất bại xóa pendingImageUrl và tiếp tục sử dụng ảnh/embedding cũ. | Must |
| FR-AI-32 | Mỗi sản phẩm chỉ có một thao tác thay ảnh đang xử lý tại một thời điểm; Backend từ chối thao tác thay ảnh trùng/đồng thời. URL ảnh ứng viên phải được lưu bền vững để xử lý trạng thái sau khi Backend/AI Service restart. | Must |
| FR-AI-33 | Khi xóa ảnh, xóa embedding và lịch sử liên quan; kết quả xử lý đến muộn không được tạo embedding cho ảnh đã xóa/thay thế. | Must |
| FR-AI-34 | Khi Backend/AI Service restart, EmbeddingHistory còn PROCESSING nhưng không còn worker phải chuyển FAILED. Với ảnh mới chưa có embedding, ProductImage.embeddingStatus chuyển FAILED; với thao tác thay ảnh, xóa pendingImageUrl và giữ imageUrl/embedding/embeddingStatus cũ. Admin có thể chủ động retry theo quy tắc. | Must |
| FR-AI-35 | Khi embedding thất bại, hệ thống gửi In-app Notification cho Admin, xác định sản phẩm/ảnh và liên kết tới khu vực quản lý ảnh. | Must |
| FR-AI-36 | Chỉ Admin được xem trạng thái, lịch sử, lỗi embedding và thực hiện retry; Guest/Customer không nhận dữ liệu kỹ thuật nội bộ. | Must |

### 6.3. Audit Log quản trị
| Mã | Yêu cầu chức năng | Mức độ |
|---|---|---|
| FR-AUD-01 | Hệ thống ghi AuditLog thống nhất cho các thao tác quản trị quan trọng và thao tác bị từ chối/thất bại; không ghi thao tác xem thông thường. | Must |
| FR-AUD-02 | Admin xem danh sách AuditLog mới nhất trước, lọc theo hành động/kết quả và tìm theo tên/mã sản phẩm. | Must |
| FR-AUD-03 | Admin xem chi tiết bản ghi AuditLog; bản ghi không thể sửa hoặc xóa qua giao diện/API quản trị. | Must |

### 6.4. In-app Notification
| Mã | Yêu cầu chức năng | Mức độ |
|---|---|---|
| FR-NOTIF-01 | Hệ thống chỉ triển khai thông báo In-app trong MVP; không gửi Email, SMS, Push Notification, thông báo trình duyệt, âm thanh hoặc popup. | Must |
| FR-NOTIF-02 | Hệ thống tách biệt phạm vi và giao diện thông báo Customer với thông báo Admin; mỗi Actor chỉ xem và quản lý thông báo thuộc phạm vi của mình. | Must |
| FR-NOTIF-03 | Thông báo Customer có nhóm Order và Account; bao gồm các sự kiện Order tại FR-ORD-31 và sự kiện khóa/mở khóa tài khoản Customer thành công. | Must |
| FR-NOTIF-04 | Thông báo Admin gồm sáu nhóm: Order (đơn mới, đơn Pending Confirmation quá 24 giờ); Inventory (tồn kho thấp/hết hàng); AI (embedding ảnh sản phẩm thất bại); System (cùng lỗi chức năng quan trọng xảy ra ít nhất 3 lần/5 phút); Security (5 lần đăng nhập Admin thất bại liên tiếp/10 phút, 5 lần truy cập trái quyền/10 phút hoặc một sự cố nghiêm trọng do hệ thống xác định); Backup (sao lưu hằng ngày thành công hoặc thất bại sau tối đa 3 lần retry). Khóa/mở khóa Customer chỉ phản hồi Admin bằng Toast/Success Message, không tạo thông báo Admin. | Must |
| FR-NOTIF-05 | Mỗi thông báo lưu loại, tiêu đề, nội dung, thời điểm tạo và trạng thái đã đọc/chưa đọc; danh sách sắp xếp mới nhất trước, mặc định 10 thông báo/trang; badge chưa đọc hiển thị tối đa 99+ nhưng số thực tế không bị giới hạn. | Must |
| FR-NOTIF-06 | Người dùng có thể mở chi tiết để đánh dấu một thông báo đã đọc; chỉ xem danh sách không tự động đánh dấu đã đọc. | Must |
| FR-NOTIF-07 | Người dùng có thể đánh dấu một/tất cả thông báo đã đọc, xóa một/nhiều thông báo và lọc theo loại trong phạm vi của mình; không có chức năng đánh dấu trở lại chưa đọc. Với thông báo Admin, có thêm lọc trạng thái Tất cả/Chưa đọc/Đã đọc. | Must |
| FR-NOTIF-08 | Thông báo Customer được giữ đến khi Customer xóa hoặc tài khoản bị xóa; thông báo vẫn được giữ khi Customer bị khóa. Thông báo Admin được giữ đến khi Admin chủ động xóa; không tự động xóa thông báo cũ. | Must |
| FR-NOTIF-09 | Chỉ tạo thông báo sau sự kiện nghiệp vụ thành công; mỗi sự kiện chỉ tạo một thông báo, có cơ chế chống trùng khi retry. Lỗi thông báo không rollback sự kiện nghiệp vụ và phải được ghi nhận/xử lý retry lỗi tạm thời. | Must |
| FR-NOTIF-10 | Danh sách Admin hỗ trợ lọc theo sáu nhóm Order, Inventory, AI, System, Security, Backup và trạng thái Tất cả/Chưa đọc/Đã đọc; đổi bộ lọc về trang 1, chuyển trang giữ bộ lọc. | Must |
| FR-NOTIF-11 | Xóa thông báo Admin có chứa thông báo chưa đọc phải yêu cầu xác nhận; Hủy không xóa, Tiếp tục xóa toàn bộ lựa chọn. Xóa nhiều có thể trả kết quả một phần và phải giữ lại, báo rõ các bản ghi thất bại. | Must |
| FR-NOTIF-12 | Thông báo Admin có thể điều hướng đến khu vực nghiệp vụ liên quan khi dữ liệu còn tồn tại và người dùng có quyền; điều hướng không tự thay đổi trạng thái nghiệp vụ. Thông báo vẫn được giữ khi dữ liệu liên quan thay đổi hoặc bị xóa. | Must |
| FR-NOTIF-13 | Sự kiện bảo mật thuộc phạm vi AuditLog được ghi vào AuditLog; không tạo Security Log riêng. Mỗi lần truy cập trái quyền thuộc phạm vi này tạo một bản ghi AuditLog riêng; chi tiết điều tra kỹ thuật ghi vào Technical Log an toàn. | Must |
| FR-NOTIF-14 | Admin Notification bảo mật chỉ phát khi đạt ngưỡng 5 lần/10 phút hoặc có sự cố nghiêm trọng; một sự cố chỉ tạo một Notification, không gửi lặp cho từng lần thử. Sự cố đã khắc phục rồi tái diễn có thể tạo Notification mới. | Must |
| FR-NOTIF-15 | Nội dung cảnh báo bảo mật chỉ hiển thị loại sự cố, mức độ, thời điểm và thông tin khái quát; không chứa thông tin xác thực hoặc dữ liệu nhạy cảm. Có thể điều hướng đến AuditLog với bộ lọc/sự cố liên quan; nếu không có bản ghi, hiển thị thông báo phù hợp. | Must |
| FR-NOTIF-16 | Xem/lọc/phân trang/đánh dấu đã đọc/xóa Admin Notification không tạo AuditLog. Xóa Notification không xóa AuditLog hoặc Technical Log. | Must |
| FR-NOTIF-17 | Lỗi AuditLog không ngăn tạo cảnh báo bảo mật đủ điều kiện; lỗi Notification không rollback nghiệp vụ/AuditLog đã thành công. Retry Notification không tạo trùng; nếu vẫn thất bại, ghi Technical Log, không tạo AuditLog mới chỉ để ghi lỗi Notification và không chạy lại nghiệp vụ. | Must |
| FR-AUD-04 | Danh sách AuditLog phân trang mặc định 10 bản ghi; Admin chọn 10 hoặc 15 bản ghi/trang. | Must |
| FR-AUD-05 | Admin xuất Excel theo toàn bộ bộ lọc/từ khóa hiện tại, không giới hạn ở trang đang xem. | Must |
| FR-AUD-06 | Backend tạo Excel theo lô và gửi trực tiếp cho trình duyệt; không lưu file Excel tạm trên máy chủ. | Must |
| FR-AUD-07 | Chỉ Admin có phiên hợp lệ được xem, lọc, xem chi tiết và xuất AuditLog. | Must |

| FR-AUD-08 | AuditLog ghi nhận các nhóm thao tác quản trị quan trọng đã quy định, bao gồm thao tác xuất AuditLog; không ghi thao tác xem/lọc thông thường. | Must |
| FR-AUD-09 | AuditLog lưu snapshot định danh đối tượng; thao tác chỉnh sửa lưu trường và giá trị cũ/mới nếu không nhạy cảm; thao tác hàng loạt tạo một bản ghi tổng hợp số lượng thành công/thất bại và đối tượng thất bại. | Must |
| FR-AUD-10 | Tìm kiếm tên/mã sản phẩm hỗ trợ khớp một phần, không phân biệt hoa/thường và dấu tiếng Việt, loại bỏ khoảng trắng đầu/cuối; có thể kết hợp với bộ lọc Hành động và Kết quả. | Must |
| FR-AUD-11 | Backend phân trang AuditLog; đổi bộ lọc/từ khóa/kích thước trang về trang 1, chuyển trang giữ điều kiện; sắp xếp theo thời điểm giảm dần và AuditLog ID giảm dần khi trùng thời điểm. | Must |
| FR-AUD-12 | Khi có AuditLog mới, danh sách không tự làm mới; Backend truy vấn dữ liệu mới nhất khi Admin tải lại hoặc chuyển trang. Nếu trang hiện tại hết dữ liệu, chuyển về trang trước gần nhất còn dữ liệu. | Must |
| FR-AUD-13 | Backend cố định phạm vi dữ liệu xuất tại thời điểm nhận yêu cầu; xuất toàn bộ dữ liệu phù hợp, xử lý theo lô và không đưa bản ghi phát sinh sau thời điểm cố định vào file. | Must |
| FR-AUD-14 | Backend gửi file Excel trực tiếp cho Admin có phiên hợp lệ, không lưu file tạm hoặc tạo URL công khai; Frontend và Backend chống yêu cầu xuất trùng lặp. | Must |
| FR-AUD-15 | Backend chỉ xác định xuất thành công khi tạo file hoàn tất và gửi hết dữ liệu qua kết nối mà không phát hiện lỗi; lỗi/ngắt kết nối trước khi hoàn tất phải được báo và cho phép thử lại. | Must |
| FR-AUD-16 | File Excel có tên và các cột đã quy định; dữ liệu văn bản được xử lý để tránh Formula Injection mà không thay đổi dữ liệu gốc trong Database. | Must |
| FR-AUD-17 | Sau khi xuất kết thúc, hệ thống ghi AuditLog gồm Admin thực hiện, thời điểm, kết quả, số lượng bản ghi và nguyên nhân thất bại nếu có; bản ghi xuất không nằm trong chính file vừa tạo. | Must |
| FR-AUD-18 | Nếu ghi AuditLog thất bại, hệ thống retry tối đa 3 lần rồi ghi Technical Log; không rollback thao tác đã thành công, không tự động thực hiện lại thao tác xuất và không báo ghi log thành công sai sự thật. | Must |

## 7. Ràng buộc phi chức năng áp dụng cho yêu cầu chức năng
Các yêu cầu chức năng trong tài liệu này phải tuân thủ NFR tổng thể tại [docs/non-functional-requirements.md](non-functional-requirements.md), bao gồm hiệu năng, tải đồng thời, bảo mật, toàn vẹn dữ liệu, xử lý lỗi, tương thích, khả năng sử dụng, bảo trì/kiểm thử, sao lưu/khôi phục, ghi nhận lỗi và triển khai. Các giới hạn chuyên biệt của AI Visual Search và AuditLog cũng được giữ nguyên. Không sao chép các NFR vào từng FR để tránh trùng lặp và lệch phiên bản.

