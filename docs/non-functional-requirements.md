# Non-Functional Requirements – NNKB Football Shop

Tài liệu này tổng hợp các yêu cầu phi chức năng đã thống nhất đến hết Step 1.9. Các quy tắc nghiệp vụ chi tiết vẫn được đặc tả tại `requirements.md`, `functional-requirements.md` và `acceptance-criteria.md`; tài liệu này không thay thế các đặc tả đó. Đối với COD, điều kiện và thao tác xác nhận thu tiền được quy định tại FR-COD và UC-A11; NFR chỉ áp dụng các ràng buộc chung về bảo mật, toàn vẹn dữ liệu, độ tin cậy và ghi log.

## 1. Performance – Hiệu năng

| Mã | Yêu cầu phi chức năng |
|---|---|
| NFR-PER-01 | Các API thông thường phải có thời gian phản hồi không quá 2 giây trong điều kiện kiểm thử bình thường. |
| NFR-PER-02 | Các thao tác Dashboard, thống kê và xử lý nghiệp vụ phức tạp thông thường phải có thời gian phản hồi không quá 3 giây trong điều kiện kiểm thử bình thường. |
| NFR-PER-03 | AI Visual Search tuân thủ giới hạn timeout tối đa 30 giây đã quy định tại NFR-AI-07. |
| NFR-PER-04 | Hiệu năng được kiểm thử bằng bộ dữ liệu có quy mô phù hợp với MVP và môi trường kiểm thử được ghi nhận. |

## 2. Load & Concurrency – Khả năng chịu tải và xử lý đồng thời

Các con số dưới đây là mục tiêu kiểm thử phù hợp với quy mô MVP, không phải cam kết năng lực cho mọi môi trường triển khai.

| Mã | Yêu cầu phi chức năng |
|---|---|
| NFR-LOAD-01 | Hệ thống phải đáp ứng kiểm thử với 20 người dùng đồng thời. |
| NFR-LOAD-02 | Backend phải đáp ứng kiểm thử với 10 yêu cầu thông thường đang được xử lý đồng thời. |
| NFR-LOAD-03 | Kiểm thử ít nhất 3 yêu cầu tạo đơn hàng đồng thời; kết quả phải bảo đảm toàn vẹn tồn kho, không oversell và không phát sinh tồn kho âm. |
| NFR-LOAD-04 | AI Service giới hạn tối đa 2 tác vụ tìm kiếm ảnh xử lý đồng thời trong cấu hình kiểm thử MVP; việc xử lý AI không được làm gián đoạn chức năng mua sắm thông thường. |

Không yêu cầu Auto Scaling, Load Balancer, Kubernetes hoặc hệ thống điều phối tải nâng cao trong MVP.

## 3. Security – Bảo mật tổng thể

| Mã | Yêu cầu phi chức năng |
|---|---|
| NFR-SEC-01 | Dữ liệu nhạy cảm khi truyền tải qua mạng, đặc biệt là thông tin đăng nhập, cá nhân và đơn hàng, phải được bảo vệ bằng cấu hình truyền tải an toàn phù hợp với môi trường triển khai. |
| NFR-SEC-02 | Mật khẩu Database, Session Secret, API Key và thông tin bí mật không được ghi trực tiếp trong mã nguồn hoặc đưa lên GitHub; phải được quản lý bằng biến môi trường hoặc phương thức cấu hình an toàn phù hợp. |
| NFR-SEC-03 | Backend phải kiểm tra và xác thực dữ liệu đầu vào trước khi xử lý. |
| NFR-SEC-04 | Backend phải kiểm tra quyền truy cập đối với API và tài nguyên được bảo vệ; không chỉ dựa vào việc ẩn/hiện thành phần giao diện Frontend. |

### 3.1. Customer Account Security

#### NFR-SEC-CUS-01: Password Security
- Mật khẩu không được lưu dưới dạng văn bản thuần.
- Mật khẩu phải được băm bằng bcrypt.
- Mật khẩu phải đáp ứng chính sách tối thiểu 8 ký tự, chứa ít nhất một chữ cái và một chữ số.
- Không trả mật khẩu hoặc thông tin xác thực nhạy cảm trong response API.
- Không ghi mật khẩu hoặc thông tin xác thực nhạy cảm vào log.

#### NFR-SEC-CUS-02: Session Security
- Hệ thống sử dụng express-session để quản lý session.
- Session cookie phải được cấu hình với các thuộc tính bảo mật phù hợp với môi trường triển khai.
- Backend phải kiểm tra session trước khi cho phép truy cập chức năng yêu cầu đăng nhập.
- Khi Customer đăng xuất, session hiện tại phải bị hủy.
- Khi Customer đổi mật khẩu thành công, các session khác phải bị vô hiệu hóa và session hiện tại được giữ lại.

#### NFR-SEC-CUS-03: Authentication Protection
- Thông báo lỗi đăng nhập không được tiết lộ email có tồn tại hay không.
- Hệ thống cần có cơ chế giới hạn các lần đăng nhập thất bại để hạn chế dò mật khẩu.
- Dữ liệu đầu vào phải được kiểm tra ở Backend.
- Nếu đăng ký tạo tài khoản thành công nhưng tạo session thất bại, hệ thống không được tạo trùng tài khoản khi người dùng thử lại; người dùng có thể đăng nhập lại.

#### NFR-SEC-CUS-04: Authorization
- Backend phải xác minh quyền truy cập trước khi trả dữ liệu tài khoản.
- Customer chỉ được truy cập dữ liệu cá nhân của chính mình.
- Customer không được tự thay đổi Role.
- Không được tin tưởng Role hoặc thông tin định danh do Client tự gửi lên.
- Guest không được truy cập chức năng yêu cầu đăng nhập hoặc chức năng Admin.

#### NFR-SEC-CUS-05: Data Protection
- Không trả mật khẩu đã băm trong response API.
- Không ghi mật khẩu hoặc thông tin xác thực nhạy cảm vào log.
- Dữ liệu cá nhân chỉ được cung cấp cho người dùng có quyền truy cập hợp lệ.
- Admin không được xem mật khẩu gốc hoặc mật khẩu đã băm của Customer.

### 3.2. Quy tắc bảo mật cần duy trì
- Phương thức xác thực: express-session.
- Phương thức lưu mật khẩu: bcrypt.
- Phân quyền được kiểm tra tại Backend.
- Đăng ký công khai chỉ tạo tài khoản Customer.
- Không có luồng quên/khôi phục mật khẩu hoặc Admin đặt lại mật khẩu Customer trong MVP.

## 4. Data Integrity – Tính toàn vẹn dữ liệu

| Mã | Yêu cầu phi chức năng |
|---|---|
| NFR-DATA-01 | Các thao tác ghi dữ liệu liên quan phải bảo đảm tính nhất quán. Nếu transaction thất bại, các thay đổi thuộc transaction đó phải được rollback. |
| NFR-DATA-02 | Database phải sử dụng các ràng buộc phù hợp như Primary Key, Foreign Key, UNIQUE, NOT NULL và CHECK để hạn chế dữ liệu không hợp lệ. |
| NFR-DATA-03 | Giá tiền, số lượng tồn kho và các giá trị nghiệp vụ quan trọng phải được lưu trữ, tính toán chính xác theo quy tắc đã thống nhất. |

Các quy tắc nghiệp vụ cụ thể về Order, Inventory, Coupon, COD và dữ liệu snapshot tiếp tục được đặc tả tại tài liệu yêu cầu chức năng; không sao chép lại toàn bộ ở đây.

## 5. Reliability – Tính tin cậy và xử lý lỗi

| Mã | Yêu cầu phi chức năng |
|---|---|
| NFR-REL-01 | Khi thao tác thất bại, hệ thống phải thông báo lỗi phù hợp, không hiển thị stack trace hoặc thông tin kỹ thuật nhạy cảm cho người dùng. |
| NFR-REL-02 | Khi Backend hoặc dịch vụ phụ trợ gặp lỗi, hệ thống phải tránh làm hỏng dữ liệu đã được lưu thành công trước đó. |
| NFR-REL-03 | Khi AI Service tạm thời không hoạt động, các chức năng mua sắm thông thường vẫn phải hoạt động. |
| NFR-REL-04 | Hệ thống phải ghi nhận các lỗi kỹ thuật cần thiết để phục vụ kiểm tra và sửa lỗi, không ghi thông tin nhạy cảm. |

## 6. Compatibility – Khả năng tương thích

| Mã | Yêu cầu phi chức năng |
|---|---|
| NFR-COMP-01 | Website phải hỗ trợ các phiên bản ổn định gần đây của Google Chrome, Microsoft Edge và Mozilla Firefox. |
| NFR-COMP-02 | Giao diện phải hiển thị và sử dụng được trên máy tính, máy tính bảng và điện thoại thông minh. |
| NFR-COMP-03 | Các chức năng chính phải hoạt động nhất quán trên những trình duyệt được hỗ trợ. |
| NFR-COMP-04 | Chức năng chụp ảnh trực tiếp chỉ hoạt động khi trình duyệt và thiết bị hỗ trợ, đồng thời đáp ứng yêu cầu quyền truy cập camera và môi trường bảo mật phù hợp. Nếu không hỗ trợ, người dùng vẫn có thể tải ảnh lên. |

## 7. Usability – Khả năng sử dụng

| Mã | Yêu cầu phi chức năng |
|---|---|
| NFR-USE-01 | Giao diện phải có bố cục rõ ràng, dễ hiểu và thống nhất giữa các trang. |
| NFR-USE-02 | Các thao tác quan trọng như đặt hàng, hủy đơn, xóa dữ liệu và điều chỉnh tồn kho phải có thông báo hoặc xác nhận phù hợp. |
| NFR-USE-03 | Hệ thống phải hiển thị trạng thái xử lý, kết quả thành công hoặc lỗi để người dùng biết thao tác đã được thực hiện hay chưa. |
| NFR-USE-04 | Các biểu mẫu phải hướng dẫn người dùng nhập dữ liệu và thông báo rõ trường không hợp lệ để họ có thể sửa. |

MVP không yêu cầu chứng nhận WCAG đầy đủ hoặc kiểm thử khả năng tiếp cận chuyên sâu.

## 8. Maintainability & Testability – Khả năng bảo trì và kiểm thử

| Mã | Yêu cầu phi chức năng |
|---|---|
| NFR-MAIN-01 | Mã nguồn phải được tổ chức thành các module có trách nhiệm rõ ràng, hạn chế phụ thuộc không cần thiết giữa các thành phần. |
| NFR-MAIN-02 | Frontend, Backend, Database và AI Service phải có ranh giới xử lý rõ ràng, giao tiếp thông qua các giao diện đã xác định. |
| NFR-MAIN-03 | Các chức năng quan trọng phải có khả năng kiểm thử độc lập, đặc biệt là xác thực, quản lý tồn kho, đặt hàng, phân quyền và AI Visual Search. |
| NFR-MAIN-04 | Các cấu hình quan trọng phải được quản lý tập trung, hạn chế viết cứng giá trị cấu hình trong mã nguồn. |

Không bắt buộc Microservices, CI/CD nâng cao hoặc tỷ lệ Unit Test cố định.

## 9. Backup & Recovery – Sao lưu và khôi phục

| Mã | Yêu cầu phi chức năng |
|---|---|
| NFR-BACKUP-01 | Database phải có phương án sao lưu dữ liệu để có thể khôi phục khi xảy ra sự cố mất hoặc hỏng dữ liệu. |
| NFR-BACKUP-02 | Quá trình sao lưu và khôi phục phải có hướng dẫn thực hiện rõ ràng, phù hợp với môi trường triển khai của dự án. |
| NFR-BACKUP-03 | Các bản sao lưu phải được bảo vệ, không công khai hoặc lưu chung trong GitHub repository. |

Không yêu cầu sao lưu thời gian thực, replication nhiều máy chủ, Disaster Recovery riêng hoặc cam kết RPO/RTO phức tạp trong MVP.

## 10. Logging & Monitoring – Ghi nhận và giám sát

| Mã | Yêu cầu phi chức năng |
|---|---|
| NFR-LOG-01 | Hệ thống cần ghi nhận các lỗi kỹ thuật quan trọng phát sinh trong Backend và AI Service để phục vụ kiểm tra, sửa lỗi. |
| NFR-LOG-02 | Log kỹ thuật không được chứa mật khẩu, token, Session ID, API Key hoặc thông tin cá nhân nhạy cảm. |
| NFR-LOG-03 | AuditLog phải được quản lý riêng biệt với log kỹ thuật và tuân thủ các quy tắc AuditLog đã thống nhất tại Step 1.8. |

NFR-LOG-01 làm rõ phạm vi ghi nhận lỗi kỹ thuật của NFR-REL-04, không tạo ra một hệ thống Operational Log riêng. MVP không yêu cầu dashboard giám sát thời gian thực, cảnh báo tự động phức tạp, hash chain hoặc kiểm tra AuditLog định kỳ.

## 11. Deployment & Configuration – Triển khai và cấu hình

| Mã | Yêu cầu phi chức năng |
|---|---|
| NFR-DEPLOY-01 | Các thành phần hệ thống phải có hướng dẫn cài đặt, cấu hình và khởi chạy rõ ràng. |
| NFR-DEPLOY-02 | Thông tin cấu hình theo môi trường phải được quản lý thông qua biến môi trường hoặc tệp cấu hình phù hợp. |
| NFR-DEPLOY-03 | Hệ thống phải có hướng dẫn cấu hình để Frontend, Backend, PostgreSQL và AI Service giao tiếp được với nhau. |
| NFR-DEPLOY-04 | Dự án được phép sử dụng Docker và Docker Compose ở mức cơ bản để hỗ trợ khởi chạy, quản lý dịch vụ; cần có hướng dẫn sử dụng phù hợp. |
| NFR-DEPLOY-05 | Khi một thành phần không thể khởi chạy do thiếu cấu hình hoặc dịch vụ phụ thuộc, phải có thông báo lỗi đủ rõ để phục vụ kiểm tra. |

Docker/Docker Compose được phép sử dụng ở mức cơ bản, không bắt buộc mọi thành phần phải container hóa. Không yêu cầu Kubernetes, Docker Swarm, CI/CD nâng cao hoặc triển khai đa máy chủ.

## 12. Các ràng buộc phi chức năng đã xác định trong Step 1.8

> Các mục dưới đây ghi nhận giới hạn và nguyên tắc kỹ thuật đã được thống nhất riêng cho AI Visual Search. Các yêu cầu này tiếp tục có hiệu lực song song với NFR tổng thể.

### 12.1. An toàn đầu vào và dữ liệu tạm
- NFR-AI-01: Chỉ chấp nhận JPG/JPEG và PNG, dung lượng tối đa 10 MB/ảnh; Backend phải kiểm tra định dạng thực tế, dung lượng và khả năng đọc ảnh trước khi chuyển AI Service.
- NFR-AI-02: Ảnh tìm kiếm và embedding truy vấn chỉ tồn tại tạm trong quá trình xử lý; phải giải phóng/xóa dữ liệu tạm sau thành công hoặc thất bại.
- NFR-AI-03: Không lưu ảnh tìm kiếm, embedding truy vấn hoặc lịch sử tìm kiếm của Guest/Customer vào Database/kho ảnh sản phẩm.
- NFR-AI-04: Frontend không được gọi trực tiếp AI Service; Backend là điểm kiểm soát xác thực/giới hạn và giao tiếp AI.
- NFR-AI-05: Không trả vector embedding, stack trace, đường dẫn máy chủ, thông tin kết nối hoặc dữ liệu nhạy cảm cho Guest/Customer.

### 12.2. Giới hạn xử lý và tính ổn định
- NFR-AI-06: Mỗi người dùng tối đa 5 lượt tìm kiếm trong một phút; định danh Guest phải ổn định theo phiên và Customer theo tài khoản.
- NFR-AI-07: Một request tìm kiếm có thời gian xử lý tối đa ban đầu 30 giây; Backend và AI Service phải kiểm soát timeout và dừng/giải phóng xử lý không còn cần thiết.
- NFR-AI-08: Giao diện ngăn gửi request tìm kiếm trùng khi request trước đang xử lý.
- NFR-AI-09: Khi AI Service lỗi/timeout, hệ thống không trả kết quả một phần và không làm gián đoạn chức năng mua sắm khác.
- NFR-AI-10: Tác vụ tạo embedding ảnh sản phẩm không được làm thao tác lưu/quản lý ảnh Admin thất bại chỉ vì AI Service tạm thời không khả dụng.

### 12.3. Phân quyền và bảo vệ dữ liệu quản trị
- NFR-AI-11: Backend kiểm tra quyền Admin đối với trạng thái, lịch sử, retry embedding và AuditLog; không dựa vào kiểm soát giao diện Frontend.
- NFR-AI-12: Dữ liệu lỗi hiển thị cho Admin phải được giới hạn ở thông tin cần thiết; chi tiết kỹ thuật không được chứa bí mật hoặc thông tin xác thực.
- NFR-AUD-01: AuditLog không cho phép Admin sửa/xóa bản ghi qua chức năng quản trị; chỉ Admin có phiên hợp lệ được truy cập.
- NFR-AUD-02: AuditLog không ghi mật khẩu, token, session ID hoặc dữ liệu cá nhân/thanh toán nhạy cảm.
- NFR-AUD-03: AuditLog được giữ không giới hạn thời gian trong phạm vi MVP; không triển khai hash chain, backup riêng hoặc quy trình kiểm toán nâng cao.

## 13. Nguyên tắc đánh giá và kiểm thử NFR

- Các yêu cầu có chỉ tiêu đo lường như thời gian phản hồi, số người dùng/yêu cầu đồng thời, dung lượng ảnh và giới hạn AI phải được kiểm thử bằng số liệu cụ thể.
- Các yêu cầu định tính như khả năng sử dụng, bảo trì, ghi nhận lỗi và hướng dẫn triển khai được đánh giá bằng checklist hoặc kiểm tra tài liệu phù hợp.
- Khi ghi nhận kết quả kiểm thử hiệu năng/tải, cần nêu môi trường, bộ dữ liệu và điều kiện kiểm thử để kết quả có thể đối chiếu.
- Không đặt chỉ tiêu định lượng thiếu căn cứ hoặc vượt quá quy mô MVP.
