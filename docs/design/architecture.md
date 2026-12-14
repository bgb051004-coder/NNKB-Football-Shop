# Thiết kế kiến trúc hệ thống – Step 2.1

> Trạng thái: Đề xuất đã được thống nhất ở mức kiến trúc tổng thể.  
> Phạm vi: Xác định các thành phần, ranh giới trách nhiệm và luồng giao tiếp. Chưa đặc tả database schema, API endpoint, cấu trúc thư mục hoặc chi tiết triển khai.

## 1. Mục tiêu

Tài liệu mô tả kiến trúc tổng thể cho NNKB Football Shop, bảo đảm:
- Phù hợp phạm vi MVP của một cửa hàng bán áo bóng đá.
- Bám sát yêu cầu chức năng, phi chức năng, Use Case và Acceptance Criteria đã thống nhất ở Giai đoạn 1.
- Phân chia trách nhiệm rõ ràng giữa Frontend, Backend, Database và AI Service.
- Đủ đơn giản để nhóm 3 thành viên có thể phát triển, kiểm thử và trình bày.
- Không bổ sung hạ tầng phức tạp khi chưa có nhu cầu.

## 2. Quyết định kiến trúc

Hệ thống sử dụng mô hình kiến trúc gồm:
1. **Frontend:** React + Vite.
2. **Backend:** Node.js + Express.js, tổ chức theo Modular Monolith.
3. **Database:** PostgreSQL kết hợp pgvector.
4. **AI Service:** Python + FastAPI, sử dụng mô hình CLIP pretrained.

Backend là đầu mối xử lý nghiệp vụ và kiểm soát truy cập dữ liệu. AI Service là dịch vụ chuyên biệt cho tác vụ suy luận AI, không phải một Backend nghiệp vụ thứ hai.

## 3. Sơ đồ kiến trúc tổng thể

```mermaid
flowchart TB
    U["Guest / Customer / Admin"] --> FE["Frontend - React + Vite"]
    FE -->|"HTTP/HTTPS"| BE["Backend - Node.js + Express.js\nModular Monolith"]
    BE -->|"Read / Write qua Backend"| DB[("PostgreSQL + pgvector")]
    BE -->|"Yêu cầu tạo embedding / tìm embedding"| AI["AI Service - Python + FastAPI"]
    AI --> CLIP["CLIP pretrained"]
    AI -->|"Embedding / kết quả xử lý"| BE
```

Frontend không kết nối trực tiếp Database. AI Service cũng không kết nối trực tiếp Database.

## 4. Trách nhiệm theo thành phần

### 4.1. Frontend – React + Vite

Frontend chịu trách nhiệm:
- Hiển thị giao diện theo vai trò Guest, Customer và Admin.
- Tiếp nhận thao tác và gửi yêu cầu đến Backend.
- Hiển thị dữ liệu, trạng thái xử lý, thông báo thành công và lỗi.
- Quản lý Guest Cart ở phía Client theo quy tắc đã thống nhất.
- Hỗ trợ chọn ảnh hoặc chụp ảnh trực tiếp nếu thiết bị và trình duyệt hỗ trợ.
- Hiển thị kết quả tìm kiếm hình ảnh do Backend trả về.

Frontend không phải nơi thực thi hoặc quyết định cuối cùng đối với quy tắc nghiệp vụ quan trọng. Các phép tính hoặc kiểm tra hiển thị ở Frontend chỉ có tính hỗ trợ trải nghiệm; Backend phải kiểm tra lại trước khi ghi nhận dữ liệu.

### 4.2. Backend – Node.js + Express.js

Backend là trung tâm nghiệp vụ và là thành phần duy nhất điều phối quyền truy cập dữ liệu của hệ thống.

Các nhóm trách nhiệm:
- Xác thực, phân quyền, quản lý session và kiểm tra quyền sở hữu dữ liệu.
- Quản lý sản phẩm, danh mục, đội bóng, mùa giải và hình ảnh sản phẩm.
- Quản lý biến thể, tồn kho và lịch sử điều chỉnh tồn kho.
- Xử lý Cart, đồng bộ Guest Cart, Checkout, Order, COD và Coupon.
- Quản lý tài khoản, hồ sơ, địa chỉ và các trạng thái liên quan.
- Tạo và quản lý thông báo trong ứng dụng.
- Tính toán và cung cấp dữ liệu Dashboard.
- Ghi AuditLog.
- Điều phối các yêu cầu đến AI Service; kiểm soát timeout, giới hạn yêu cầu, trạng thái embedding và xử lý lỗi.
- Kiểm tra dữ liệu và thực hiện transaction cho các nghiệp vụ cần tính toàn vẹn.

Backend được tổ chức theo **Modular Monolith**: chia mã nguồn theo các module nghiệp vụ trong cùng một ứng dụng, không tách mỗi module thành một microservice độc lập.

### 4.3. Database – PostgreSQL + pgvector

Database lưu trữ dữ liệu bền vững của hệ thống, gồm:
- Dữ liệu tài khoản và phân quyền.
- Dữ liệu danh mục, sản phẩm, biến thể và tồn kho.
- Dữ liệu Cart, Order, Coupon và địa chỉ giao hàng.
- Dữ liệu thông báo, AuditLog và các dữ liệu nghiệp vụ khác.
- Dữ liệu hình ảnh sản phẩm và embedding theo mô hình dữ liệu được thiết kế ở bước sau.

PostgreSQL đảm nhiệm lưu trữ quan hệ và transaction. pgvector hỗ trợ lưu trữ và truy vấn độ tương đồng vector trong cùng hệ quản trị dữ liệu.

Quyền truy cập Database được kiểm soát bởi Backend. Frontend và AI Service không truy cập Database trực tiếp.

### 4.4. AI Service – Python + FastAPI

AI Service chỉ phụ trách xử lý AI:
- Nhận dữ liệu ảnh hoặc yêu cầu xử lý từ Backend.
- Sử dụng CLIP pretrained để tạo embedding.
- Trả embedding về Backend.
- Không tự quyết định sản phẩm nào được phép bán hoặc hiển thị.
- Không xử lý giá, tồn kho, Coupon, Order, quyền Customer hoặc các quy tắc nghiệp vụ bán hàng.
- Không tự ghi, sửa hoặc xóa dữ liệu trong PostgreSQL.

AI Service không lưu lịch sử ảnh tìm kiếm của người dùng. Ảnh truy vấn và embedding truy vấn được xử lý tạm thời theo yêu cầu đã thống nhất.

## 5. Nguyên tắc giao tiếp và quyền sở hữu dữ liệu

| Giao tiếp | Quy tắc |
|---|---|
| Frontend → Backend | Gửi yêu cầu nghiệp vụ qua HTTP/HTTPS; Backend xác thực, phân quyền và kiểm tra dữ liệu |
| Backend → Database | Backend thực hiện truy vấn và cập nhật dữ liệu; dùng transaction khi nghiệp vụ yêu cầu |
| Backend → AI Service | Backend gửi dữ liệu cần xử lý và kiểm soát timeout/lỗi |
| AI Service → Backend | Trả embedding hoặc kết quả xử lý; Backend xác thực ngữ cảnh và quyết định bước tiếp theo |
| Frontend → Database | Không cho phép |
| AI Service → Database | Không cho phép |

### 5.1. Tìm kiếm sản phẩm bằng hình ảnh

1. Frontend gửi ảnh truy vấn đến Backend.
2. Backend kiểm tra yêu cầu và các giới hạn đã quy định.
3. Backend gửi ảnh đến AI Service để tạo embedding bằng CLIP.
4. AI Service trả embedding cho Backend.
5. Backend sử dụng pgvector trong PostgreSQL để tìm các embedding sản phẩm tương đồng.
6. Backend áp dụng các điều kiện nghiệp vụ cần thiết và trả danh sách sản phẩm phù hợp cho Frontend.

Ảnh truy vấn và embedding truy vấn không được lưu thành lịch sử tìm kiếm. Backend chịu trách nhiệm kiểm soát timeout, giới hạn yêu cầu và phản hồi lỗi theo yêu cầu Giai đoạn 1.

### 5.2. Tạo hoặc cập nhật embedding ảnh sản phẩm

1. Admin thực hiện thao tác tải ảnh sản phẩm lên Frontend.
2. Backend tiếp nhận và quản lý dữ liệu ảnh sản phẩm.
3. Backend yêu cầu AI Service tạo embedding.
4. AI Service xử lý bằng CLIP và trả embedding về Backend.
5. Backend kiểm tra ngữ cảnh/kết quả, sau đó lưu embedding và cập nhật trạng thái, lịch sử tương ứng trong Database.

Backend chịu trách nhiệm điều phối trạng thái, retry thủ công, ngăn tác vụ trùng lặp và xử lý kết quả trả về muộn. AI Service không tự ghi embedding vào Database. Việc xử lý lỗi AI không được làm thất bại thao tác tải ảnh sản phẩm theo quy tắc đã thống nhất.

## 6. Các nguyên tắc kiến trúc bắt buộc

1. **Backend là nguồn kiểm soát nghiệp vụ:** mọi quy tắc quan trọng phải được kiểm tra ở Backend, không tin tưởng dữ liệu do Client tự quyết định.
2. **Một đầu mối truy cập Database:** chỉ Backend truy cập PostgreSQL.
3. **AI tách biệt nghiệp vụ:** AI Service chỉ xử lý suy luận và không sở hữu dữ liệu/nghiệp vụ bán hàng.
4. **Giao dịch nghiệp vụ được bảo vệ:** các thao tác tạo Order, cập nhật tồn kho và sử dụng Coupon phải tuân thủ quy tắc transaction đã thống nhất ở Giai đoạn 1.
5. **Lỗi AI không làm gián đoạn bán hàng:** chức năng bán hàng thông thường vẫn hoạt động khi AI Service không khả dụng.
6. **Giữ kiến trúc vừa đủ:** không tách microservice cho từng module nghiệp vụ trong MVP.

## 7. Đối chiếu yêu cầu phi chức năng

| Nhóm yêu cầu | Hướng đáp ứng ở mức kiến trúc |
|---|---|
| Hiệu năng API | Backend xử lý nghiệp vụ; truy vấn và tối ưu Database sẽ được thiết kế ở các bước sau |
| Khả năng chịu tải | Modular Monolith phù hợp mục tiêu tải MVP đã thống nhất; cần kiểm thử theo NFR |
| Bảo mật | Backend xác thực session, phân quyền và kiểm tra quyền sở hữu |
| Toàn vẹn dữ liệu | PostgreSQL transaction và kiểm tra nghiệp vụ ở Backend |
| Độ tin cậy | AI Service tách riêng; lỗi AI không làm dừng nghiệp vụ bán hàng |
| AI | CLIP pretrained và pgvector; giới hạn thời gian và concurrency theo NFR |
| Sao lưu và phục hồi | PostgreSQL là nguồn dữ liệu chính; chi tiết backup/recovery triển khai theo NFR |
| Bảo trì và kiểm thử | Chia module nghiệp vụ trong Backend; AI Service có ranh giới độc lập |

Các ngưỡng hiệu năng, tải đồng thời, timeout và backup cụ thể tiếp tục được giữ theo `docs/non-functional-requirements.md`; tài liệu kiến trúc không thay thế hoặc điều chỉnh các ngưỡng đó.

## 8. Những công nghệ/hạ tầng chưa đưa vào MVP

Chưa bổ sung các thành phần sau vì chưa có yêu cầu bắt buộc:
- Microservices cho từng module nghiệp vụ.
- Redis hoặc hệ thống cache phân tán.
- RabbitMQ/Kafka hoặc Message Broker riêng.
- API Gateway độc lập.
- Vector Database riêng ngoài PostgreSQL + pgvector.

Có thể xem xét các thành phần này ở giai đoạn mở rộng nếu có vấn đề thực tế về tải, hiệu năng hoặc khả năng mở rộng.

## 9. Phạm vi để lại cho các bước tiếp theo

Tài liệu này không quyết định trước:
- Entity, bảng, trường, khóa và quan hệ dữ liệu: Step 2.2 và Step 2.3.
- Transaction, concurrency, idempotency và chi tiết quy trình nghiệp vụ: Step 2.4.
- Quy tắc cookie/session và ma trận phân quyền chi tiết: Step 2.5.
- Endpoint, request/response và hợp đồng giao tiếp chi tiết: Step 2.6.
- Cấu trúc thư mục, cấu hình triển khai và Docker: Step 2.8.
- Chi tiết UI và điều hướng: Step 2.7.

## 10. Tiêu chí rà soát Step 2.1

- [x] Xác định Frontend, Backend, Database và AI Service.
- [x] Xác định Backend là trung tâm xử lý nghiệp vụ.
- [x] Xác định Backend là thành phần duy nhất truy cập Database.
- [x] Xác định AI Service chỉ xử lý tác vụ AI, không xử lý nghiệp vụ bán hàng.
- [x] Mô tả luồng tìm kiếm hình ảnh và tạo embedding.
- [x] Đối chiếu kiến trúc với các nhóm NFR.
- [x] Không đưa thêm hạ tầng không cần thiết cho MVP.
- [x] Giữ các chi tiết database, API và triển khai cho đúng bước phân tích tiếp theo.


## 11. Quyết định kỹ thuật nền tảng được chốt tại Step 2.6

### 11.1. Session và bảo mật

- Backend sử dụng express-session với PostgreSQL session store; chưa bổ sung Redis trong MVP. Bảng Session store là bảng kỹ thuật, không phải Entity nghiệp vụ.
- Session cookie dùng HttpOnly, SameSite=Lax và Secure khi triển khai HTTPS. Backend dùng session regeneration sau đăng nhập/đăng ký; thu hồi Session theo quy tắc khóa tài khoản, đổi mật khẩu và đăng nhập Admin một phiên.
- Các request thay đổi dữ liệu được bảo vệ bằng synchronizer CSRF token, kiểm tra Origin/Referer và CORS allowlist. Frontend không truy cập trực tiếp AI Service hoặc Database.

### 11.2. File và upload

- MVP lưu file trên persistent volume của Backend; Database chỉ lưu storage key/đường dẫn tương đối. File upload qua staging, kiểm tra định dạng thực tế, dung lượng và khả năng giải mã trước khi chuyển sang vùng chính thức.
- Khi thay ảnh sản phẩm, ảnh cũ được giữ cho đến khi embedding ảnh mới thành công và Database đã hoán đổi thành công. File ứng viên được dọn nếu xử lý thất bại/hủy; file cũ chỉ được dọn sau khi thay thế thành công.
- Có thể thay lớp lưu trữ bằng object storage ở giai đoạn mở rộng mà không thay đổi trách nhiệm nghiệp vụ của Backend.

### 11.3. Mô hình AI và giao tiếp nội bộ

- AI Service sử dụng OpenAI CLIP pretrained ViT-B/32, vector ảnh 512 chiều; không huấn luyện lại mô hình trong MVP.
- Node Backend gọi FastAPI qua mạng nội bộ, xác thực bằng shared secret trong header. FastAPI không truy cập Database; Node kiểm tra vector 512 chiều và modelName trước khi lưu hoặc truy vấn pgvector.
- PostgreSQL dùng pgvector vector(512) và HNSW cosine index. Prisma là ORM chính; các CHECK/partial unique/composite FK/Sequence/pgvector index cần thiết được quản lý bằng SQL migration trong Prisma Migrate.

### 11.4. Mã định danh và tính đồng thời

- ProductCode và OrderCode được sinh bằng PostgreSQL Sequence riêng, lần lượt theo định dạng SP- + 6 chữ số và DH- + 6 chữ số. Không dùng MAX(id)+1; mã không yêu cầu liên tục tuyệt đối.
- Các nghiệp vụ cập nhật tồn kho, Coupon, chuyển trạng thái Order, DeliveryFailure và BusinessStatistic dùng transaction, conditional update/row locking và UNIQUE constraint để bảo vệ khi request đồng thời.
- Không bổ sung Message Broker, Redis, API Gateway hoặc microservice nghiệp vụ riêng trong MVP.
