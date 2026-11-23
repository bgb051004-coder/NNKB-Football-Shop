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
