# Non-Functional Requirements – NNKB Football Shop

Tài liệu hiện tại ghi nhận các yêu cầu phi chức năng về bảo mật đã được xác định trong quá trình phân tích CUS-01. Các nhóm NFR tổng thể khác sẽ được rà soát và bổ sung tại Step 1.9; không xem các nội dung chưa có trong tài liệu là đã được phê duyệt.

## 1. Security Requirements – Customer Account

### NFR-SEC-CUS-01: Password Security
- Mật khẩu không được lưu dưới dạng văn bản thuần.
- Mật khẩu phải được băm bằng bcrypt.
- Mật khẩu phải đáp ứng chính sách tối thiểu 8 ký tự, chứa ít nhất một chữ cái và một chữ số.
- Không trả mật khẩu hoặc thông tin xác thực nhạy cảm trong response API.
- Không ghi mật khẩu hoặc thông tin xác thực nhạy cảm vào log.

### NFR-SEC-CUS-02: Session Security
- Hệ thống sử dụng express-session để quản lý session.
- Session cookie phải được cấu hình với các thuộc tính bảo mật phù hợp với môi trường triển khai.
- Backend phải kiểm tra session trước khi cho phép truy cập chức năng yêu cầu đăng nhập.
- Khi Customer đăng xuất, session hiện tại phải bị hủy.
- Khi Customer đổi mật khẩu thành công, các session khác phải bị vô hiệu hóa và session hiện tại được giữ lại.

### NFR-SEC-CUS-03: Authentication Protection
- Thông báo lỗi đăng nhập không được tiết lộ email có tồn tại hay không.
- Hệ thống cần có cơ chế giới hạn các lần đăng nhập thất bại để hạn chế dò mật khẩu.
- Dữ liệu đầu vào phải được kiểm tra ở Backend.
- Nếu đăng ký tạo tài khoản thành công nhưng tạo session thất bại, hệ thống không được tạo trùng tài khoản khi người dùng thử lại; người dùng có thể đăng nhập lại.

### NFR-SEC-CUS-04: Authorization
- Backend phải xác minh quyền truy cập trước khi trả dữ liệu tài khoản.
- Customer chỉ được truy cập dữ liệu cá nhân của chính mình.
- Customer không được tự thay đổi Role.
- Không được tin tưởng Role hoặc thông tin định danh do Client tự gửi lên.
- Guest không được truy cập chức năng yêu cầu đăng nhập hoặc chức năng Admin.

### NFR-SEC-CUS-05: Data Protection
- Không trả mật khẩu đã băm trong response API.
- Không ghi mật khẩu hoặc thông tin xác thực nhạy cảm vào log.
- Dữ liệu cá nhân chỉ được cung cấp cho người dùng có quyền truy cập hợp lệ.
- Admin không được xem mật khẩu gốc hoặc mật khẩu đã băm của Customer.

## 2. Các yêu cầu bảo mật cần được duy trì nhất quán
- Phương thức xác thực đã thống nhất: express-session.
- Phương thức lưu mật khẩu đã thống nhất: bcrypt.
- Phân quyền được kiểm tra tại Backend.
- Đăng ký công khai chỉ tạo tài khoản Customer.
- Không có luồng quên/khôi phục mật khẩu hoặc Admin đặt lại mật khẩu Customer trong MVP.

## 3. Phạm vi cần hoàn thiện tại Step 1.9
Các nhóm sau chưa được đặc tả đầy đủ trong bộ tài liệu đầu vào và không được tự xem là đã chốt:
- Hiệu năng và thời gian phản hồi.
- Khả năng mở rộng và tải đồng thời.
- Tính sẵn sàng, sao lưu và khôi phục dữ liệu.
- Khả năng sử dụng và tương thích trình duyệt/thiết bị.
- Logging, monitoring và audit trail tổng thể.
- Giới hạn file upload và an toàn xử lý ảnh cho AI Visual Search.
- Yêu cầu triển khai, cấu hình môi trường và quản lý secrets.


## 4. Các ràng buộc phi chức năng đã xác định trong Step 1.8

> Các mục dưới đây ghi nhận giới hạn và nguyên tắc kỹ thuật đã được thống nhất riêng cho AI Visual Search. Việc hoàn thiện NFR tổng thể, mức đo kiểm và tiêu chí hiệu năng vẫn thuộc Step 1.9.

### 4.1. An toàn đầu vào và dữ liệu tạm
- NFR-AI-01: Chỉ chấp nhận JPG/JPEG và PNG, dung lượng tối đa 10 MB/ảnh; Backend phải kiểm tra định dạng thực tế, dung lượng và khả năng đọc ảnh trước khi chuyển AI Service.
- NFR-AI-02: Ảnh tìm kiếm và embedding truy vấn chỉ tồn tại tạm trong quá trình xử lý; phải giải phóng/xóa dữ liệu tạm sau thành công hoặc thất bại.
- NFR-AI-03: Không lưu ảnh tìm kiếm, embedding truy vấn hoặc lịch sử tìm kiếm của Guest/Customer vào Database/kho ảnh sản phẩm.
- NFR-AI-04: Frontend không được gọi trực tiếp AI Service; Backend là điểm kiểm soát xác thực/giới hạn và giao tiếp AI.
- NFR-AI-05: Không trả vector embedding, stack trace, đường dẫn máy chủ, thông tin kết nối hoặc dữ liệu nhạy cảm cho Guest/Customer.

### 4.2. Giới hạn xử lý và tính ổn định
- NFR-AI-06: Mỗi người dùng tối đa 5 lượt tìm kiếm trong một phút; định danh Guest phải ổn định theo phiên và Customer theo tài khoản.
- NFR-AI-07: Một request tìm kiếm có thời gian xử lý tối đa ban đầu 30 giây; Backend và AI Service phải kiểm soát timeout và dừng/giải phóng xử lý không còn cần thiết.
- NFR-AI-08: Giao diện ngăn gửi request tìm kiếm trùng khi request trước đang xử lý.
- NFR-AI-09: Khi AI Service lỗi/timeout, hệ thống không trả kết quả một phần và không làm gián đoạn chức năng mua sắm khác.
- NFR-AI-10: Tác vụ tạo embedding ảnh sản phẩm không được làm thao tác lưu/quản lý ảnh Admin thất bại chỉ vì AI Service tạm thời không khả dụng.

### 4.3. Phân quyền và bảo vệ dữ liệu quản trị
- NFR-AI-11: Backend kiểm tra quyền Admin đối với trạng thái, lịch sử, retry embedding và AuditLog; không dựa vào kiểm soát giao diện Frontend.
- NFR-AI-12: Dữ liệu lỗi hiển thị cho Admin phải được giới hạn ở thông tin cần thiết; chi tiết kỹ thuật không được chứa bí mật hoặc thông tin xác thực.
- NFR-AUD-01: AuditLog không cho phép Admin sửa/xóa bản ghi qua chức năng quản trị; chỉ Admin có phiên hợp lệ được truy cập.
- NFR-AUD-02: AuditLog không ghi mật khẩu, token, session ID hoặc dữ liệu cá nhân/thanh toán nhạy cảm.
- NFR-AUD-03: AuditLog được giữ không giới hạn thời gian trong phạm vi MVP; không triển khai hash chain, backup riêng hoặc quy trình kiểm toán nâng cao.

