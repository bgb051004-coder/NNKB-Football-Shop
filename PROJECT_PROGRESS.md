# TIẾN ĐỘ DỰ ÁN – NNKB FOOTBALL SHOP

## 1. Thông tin dự án

- **Tên dự án:** Website quản lý và kinh doanh áo bóng đá tích hợp AI
- **Mã dự án:** NNKB-Football-Shop
- **Loại dự án:** Website thương mại điện tử
- **Số lượng thành viên:** 3
- **Trạng thái hiện tại:** Giai đoạn 1, Giai đoạn 2 và Giai đoạn 3 đã hoàn thành. Giai đoạn 4 – Backend đang triển khai; Auth, Catalog APIs, Public/Admin Product APIs và P3.4 Admin Product Image API đã có mã nguồn. Catalog HTTP E2E đã PASS 17/17 tests; Auth HTTP E2E đã PASS 9/9 tests và được merge qua PR #10. P3.4 đã hoàn tất kiểm tra schema/migration, Prisma Client, Dev DB integration, unit/integration tests và HTTP E2E. Các module Backend còn lại và kiểm thử tổng thể vẫn đang thực hiện.
- **Giai đoạn hiện tại:** Giai đoạn 4 – Phát triển Backend. Các mốc gần nhất đã hoàn thành gồm P3.4 Admin Product Image API, Catalog HTTP E2E và Auth HTTP E2E. Giai đoạn 5 – Frontend chưa bắt đầu.

## 2. Công nghệ đã thống nhất

| Thành phần | Công nghệ |
|---|---|
| Giao diện người dùng | React + Vite + Bootstrap 5 |
| Backend | Node.js + Express.js |
| Ngôn ngữ lập trình | JavaScript |
| Cơ sở dữ liệu | PostgreSQL |
| ORM | Prisma |
| Dịch vụ AI | Python + FastAPI |
| Mô hình AI | OpenAI CLIP pretrained ViT-B/32, embedding 512 chiều |
| Tìm kiếm vector | pgvector |
| Xác thực | express-session + bcrypt |
| Kiểu API | REST API – `/api/v1` |
| Kiến trúc | Modular Monolith kết hợp dịch vụ AI riêng biệt |

## 3. Phạm vi dự án

### 3.1. Các chức năng thuộc phạm vi thực hiện
- Đăng ký, đăng nhập, đăng xuất và quản lý tài khoản.
- Phân quyền Admin và Customer.
- Quản lý Category, Team và Season.
- Quản lý sản phẩm, hình ảnh và biến thể kích thước.
- Quản lý đầy đủ 11 chức năng Product Management đã thống nhất.
- Quản lý tồn kho.
- Hiển thị, tìm kiếm và lọc sản phẩm.
- Quản lý giỏ hàng Guest và Customer.
- Quản lý đơn hàng và hủy đơn theo điều kiện.
- Thanh toán COD.
- Quản lý Coupon.
- Quản lý khách hàng, bao gồm Admin xem thông tin và khóa/mở khóa tài khoản; Customer tự quản lý hồ sơ và yêu cầu xóa tài khoản khi đủ điều kiện.
- Dashboard thống kê kinh doanh.
- Tìm kiếm sản phẩm bằng hình ảnh tích hợp AI.

### 3.2. Các chức năng không thực hiện trong phiên bản MVP

- Tích hợp thanh toán trực tuyến thực tế.
- Tự huấn luyện mô hình AI từ đầu.
- Xác minh tính chính hãng của sản phẩm.
- Hỗ trợ nhiều cửa hàng hoặc nhiều người bán.
- Tích hợp API vận chuyển thực tế.
- Phát triển ứng dụng di động riêng.
- Chatbot tư vấn và tìm kiếm bằng giọng nói.
- Quên/khôi phục mật khẩu Customer.
- Admin đặt lại mật khẩu Customer.
- Ảnh đại diện Customer.

## 4. Phân công công việc

| Thành viên | Nhiệm vụ chính |
|---|---|
| Thành viên 1 | Backend Core, xác thực, người dùng, hồ sơ cá nhân, địa chỉ và phân quyền |
| Thành viên 2 | Danh mục, đội bóng, mùa giải, quản lý sản phẩm và quản lý tồn kho |
| Thành viên 3 | Giỏ hàng, đơn hàng, COD, mã giảm giá, dashboard và tìm kiếm hình ảnh AI |

Các thành viên phối hợp trong quá trình tích hợp hệ thống, xử lý quy trình đặt hàng và kiểm thử tổng thể.

## 5. Tiến độ thực hiện dự án

### Giai đoạn 1 – Phân tích yêu cầu hệ thống

| Bước | Nội dung công việc | Trạng thái |
|---|---|---|
| 1.1 | Xác định mục tiêu, vấn đề và phạm vi dự án | Hoàn thành |
| 1.2 | Xác định Actor, vai trò và quyền hạn | Hoàn thành |
| 1.3 | Phân tích tổng quan chức năng hệ thống | Hoàn thành |
| 1.4 | Phân tích chi tiết chức năng Admin | Hoàn thành |
| 1.5 | Phân tích chi tiết chức năng Customer | Hoàn thành |
| 1.6 | Phân tích 11 chức năng quản lý sản phẩm | Hoàn thành |
| 1.7 | Phân tích giỏ hàng, đơn hàng, thanh toán và tồn kho | Hoàn thành phân tích và đồng bộ tài liệu |
| 1.8 | Phân tích chức năng tìm kiếm sản phẩm bằng hình ảnh AI | Hoàn thành phân tích và đồng bộ yêu cầu nền tảng |
| 1.9 | Xác định yêu cầu phi chức năng | Hoàn thành phân tích và thống nhất NFR |
| 1.10 | Xây dựng Use Case và đặc tả chi tiết | Hoàn thành |
| 1.11 | Xây dựng tiêu chí nghiệm thu | Hoàn thành |
| 1.12 | Tổng hợp, rà soát và hoàn thiện Giai đoạn 1 | Hoàn thành |

### Giai đoạn 2 – Thiết kế hệ thống

**Trạng thái:** Hoàn thành – Step 2.6: Thiết kế API. Đặc tả đã được rà soát chéo, đồng bộ và merge vào main qua PR #6.

**Lộ trình và đầu ra dự kiến:**
- Step 2.1–2.2: Các nội dung thiết kế nền tảng và mô hình dữ liệu theo kế hoạch Giai đoạn 2; trạng thái chi tiết được đối chiếu với lịch sử tài liệu thiết kế.
- Step 2.3: Thiết kế ERD Logic.
- Step 2.4: Thiết kế Physical ERD.
- Step 2.5: Hoàn thiện và rà soát tài liệu Physical ERD.
- Step 2.6: Thiết kế API cho Frontend – Backend và Backend – AI Service (đã hoàn thiện đặc tả endpoint/hợp đồng, truy vết Use Case, kiểm toán kỹ thuật và rà soát chéo; PR #6 đã merge vào main).
- Các bước thiết kế tiếp theo: thiết kế giao diện người dùng và luồng xử lý nghiệp vụ; xác định thứ tự và mã bước sau khi hoàn tất phạm vi API.

**Đầu ra chính:** Bộ tài liệu thiết kế kiến trúc, dữ liệu, API, giao diện và luồng xử lý; làm cơ sở cho giai đoạn thiết lập và phát triển.

### Cập nhật kiểm toán kỹ thuật Step 2.6 (14/12/2026)

- Đã thống nhất Session dùng express-session với PostgreSQL session store; cookie HttpOnly/SameSite=Lax/Secure theo HTTPS; CSRF synchronizer token, Origin/Referer validation và CORS allowlist. Session store là bảng kỹ thuật, không phải Entity nghiệp vụ.
- Đã thống nhất lưu file MVP trên persistent volume của Backend, upload qua staging, kiểm tra MIME/magic bytes; giữ ảnh cũ đến khi embedding ảnh thay thế thành công.
- Đã chốt ProductCode theo PostgreSQL Sequence dạng SP- + 6 chữ số; OrderCode dạng DH- + 6 chữ số. Sequence có thể có khoảng trống.
- Đã chốt giao tiếp Node–FastAPI qua mạng nội bộ, shared secret; FastAPI không truy cập Database.
- Đã chốt OpenAI CLIP pretrained ViT-B/32, embedding 512 chiều; pgvector vector(512), HNSW cosine index. Không huấn luyện lại model trong MVP.
- Đã thống nhất Prisma là ORM chính; các CHECK, partial unique index, composite FK, Sequence và pgvector/HNSW được quản lý bằng SQL migration trong Prisma Migrate.
- Đã bổ sung nguyên tắc concurrency cho tồn kho, Coupon, idempotency, DeliveryFailure, chuyển DELIVERED, thống kê và hoàn kho/Coupon.
- Các quyết định kỹ thuật đã được đồng bộ vào API Design, Data Model và Architecture trên branch docs/step-2-6-api-sync, PR #6. Đây là đặc tả thiết kế, chưa triển khai code.
- Đã chốt `shirtType` là phân loại mẫu/mục đích áo với các giá trị HOME, AWAY, THIRD, GOALKEEPER, TRAINING; không dùng trường này cho phiên bản Fan/Player. Giá trị được đồng bộ vào Functional Requirements, API Design và Data Model.
- Đợt rà soát chéo đã sửa các nội dung lệch quyết định: thống nhất Product chỉ có ACTIVE/INACTIVE (kể cả sao chép và AI Visual Search); điều kiện xóa cứng Product phải đồng thời chưa từng được OrderItem tham chiếu và không có InventoryAdjustment; AI rate limit Guest theo IP, Customer theo tài khoản kèm IP; loại bỏ quy tắc Coupon bị chặn khi Order có sản phẩm giảm giá vì MVP không có giá sale.
- **Kết quả:** không còn Open Point nghiệp vụ/kỹ thuật đã biết trong phạm vi Step 2.6. Phiên bản Prisma sẽ được khóa khi thiết lập môi trường ở Giai đoạn 3 vì không ảnh hưởng hợp đồng API hoặc mô hình dữ liệu logic.

### Giai đoạn 3 – Thiết lập môi trường và cấu trúc dự án

**Trạng thái:** Hoàn thành thiết lập môi trường nền tảng và kiểm tra kết nối giữa các thành phần.

| Bước | Nội dung | Trạng thái ||---|---|---|
| 3.1 | Kiểm tra và thống nhất môi trường phát triển | Hoàn thành |
| 3.2 | Thiết kế cấu trúc thư mục dự án | Hoàn thành |
| 3.3 | Khởi tạo Frontend React + Vite + Bootstrap 5 | Hoàn thành |
| 3.4 | Khởi tạo Backend Node.js + Express.js | Hoàn thành |
| 3.5 | Thiết lập PostgreSQL, pgvector và Prisma 7 | Hoàn thành |
| 3.6 | Khởi tạo AI Service Python + FastAPI | Hoàn thành |
| 3.7 | Thiết lập giao tiếp Backend – AI Service | Hoàn thành |
| 3.8 | Đồng bộ cấu hình môi trường, tài liệu và Git | Hoàn thành |

**Kết quả đã đạt được:**
- Đã thống nhất môi trường phát triển: Node.js 22, Python 3.11, Docker và Docker Compose.
- Đã tạo cấu trúc thư mục Frontend, Backend và AI Service.
- Frontend React + Vite + Bootstrap 5 đã khởi chạy thành công.
- Backend Node.js + Express.js đã khởi chạy và cung cấp API health check.
- PostgreSQL 17 chạy bằng Docker Compose; extension pgvector đã được cài đặt.
- Prisma 7 đã được cấu hình, validate và generate Prisma Client.
- Backend đã kết nối PostgreSQL thành công.
- AI Service FastAPI đã khởi chạy và cung cấp API health check.
- Backend đã gọi AI Service qua HTTP thành công.
- Đã tạo các file `.env.example`, cấu hình `.gitignore` và cập nhật hướng dẫn thiết lập trong README.

**Giới hạn phạm vi Giai đoạn 3:**
- Chưa tạo các bảng nghiệp vụ trong Database; schema sẽ được triển khai ở Giai đoạn 4 theo Data Model đã duyệt.
- Chưa triển khai API nghiệp vụ và giao diện chức năng hoàn chỉnh.
- Chưa tích hợp CLIP vào luồng xử lý AI thực tế.
- AI Service không được kết nối trực tiếp PostgreSQL; Backend là thành phần duy nhất truy cập Database.

**Đầu ra:** Môi trường phát triển và cấu trúc dự án đã được thiết lập; các thành phần nền tảng khởi động và giao tiếp thành công. Chuyển sang Giai đoạn 4 – Phát triển Backend.

### Giai đoạn 4 – Phát triển Backend

**Trạng thái:** Đang triển khai. Các module nền tảng, Auth, Catalog, Product APIs và Product Image lifecycle đã được triển khai ở những phạm vi nêu dưới đây; Backend nghiệp vụ tổng thể chưa hoàn chỉnh.

| Bước | Nội dung | Trạng thái |
|---|---|---|
| 4.1 | Thiết lập Prisma Schema, SQL migrations và cấu trúc dữ liệu Backend | Hoàn thành phần triển khai nền tảng; tiếp tục kiểm thử khi phát triển module |
| 4.2 | Tích hợp AI Visual Search giữa Backend, AI Service và pgvector | Đã triển khai và chạy thử API thành công trong môi trường phát triển |
| 4.3 | Cấu hình express-session với PostgreSQL session store | Hoàn thành và đã kiểm tra lưu Session, cookie và khôi phục Session sau khi tải lại trang |
| 4.4 | Xây dựng Auth Module và Admin Profile theo API Design | Đã triển khai; `npm run test:auth` PASS 9/9 tests, gồm Customer lifecycle, đổi mật khẩu/thu hồi Session, Customer LOCKED, Admin Profile/AuditLog và hành vi single Admin session; kiểm thử hai request Admin đồng thời vẫn chưa xác nhận |
| 4.5 | Xây dựng Catalog dependency APIs (Category, Team, Season) | Đã triển khai public GET và Admin endpoints, schema/migrations, backfill; unit/DB integration và HTTP E2E đều PASS (Catalog suite 17/17 tests) |
| 4.6 | Xây dựng Public Product API và Admin Product API | Đã triển khai; các kiểm tra thủ công P1 Public Product API đã PASS; Admin Product API đã được triển khai |
| 4.7 | Lưu trữ ảnh sản phẩm, CLIP embedding lifecycle và P3.4 Admin Product Image API | Đã triển khai; unit/integration tests và HTTP E2E P3.4 đã PASS; Dev DB schema/migrations đã đồng bộ |
| 4.8 | Admin Product Stock/Status và Admin Inventory Read APIs | Stock/Status đã merge qua PR #11; Inventory list/adjustment history đã merge qua PR #12 sau khi `npm run test:admin-inventory` PASS 4/4 trên Dev DB |

**Kết quả đã xác nhận đến thời điểm cập nhật:**
- Prisma Schema đã validate và Prisma Client đã generate thành công. Dev DB đã áp dụng 6 migrations, bao gồm migration `connect-pg-simple` session store và migration `pending_is_primary`; `prisma:dev:status` xác nhận schema up to date. Các thay đổi này chỉ áp dụng trên Dev DB `nnkb_football_shop_dev`; không thao tác trên official DB.
- Backend sử dụng Prisma Client với PostgreSQL adapter; các cấu trúc PostgreSQL đặc thù tiếp tục được quản lý bằng SQL migration.
- AI Service đã có CLIP model loader, embedding service và API tạo embedding; Backend có luồng Visual Search gọi AI Service và truy vấn vector.
- Đã kiểm tra thử endpoint AI Visual Search với ảnh hợp lệ và nhận response thành công.
- Đã cấu hình `express-session` + `connect-pg-simple`, dùng bảng kỹ thuật `user_sessions`; đã xác nhận bảng được tạo và Session được khôi phục sau khi tải lại trang.
- Auth và Admin Profile đã có Register/Login/Logout/me/CSRF/password/profile, validation Zod, phân quyền từ Account hiện tại, thu hồi Session và AuditLog khi đổi tên Admin.
- Public GET Category/Team/Season chỉ trả bản ghi ACTIVE, không yêu cầu đăng nhập. Admin Category/Team/Season có list/detail/create/update/status routes sau middleware authenticate + ADMIN authorization; mutation routes có CSRF và Zod validation. Category/Team chuẩn hóa tên tại Backend; unique conflicts trả 409. Season kiểm tra năm khi create/patch và có DB CHECK constraint.
- Backfill Category/Team chạy bằng cùng helper JavaScript; migration được tách thành giai đoạn cột nullable, backfill, rồi NOT NULL/UNIQUE/CHECK. Không dùng `unaccent`; DB hiện không có extension này.
- Catalog test suite: normalization/validation/backfill collision, Category duplicate và rename, Team concurrent create, Season year validation/CHECK đều đã chạy thành công trên PostgreSQL local. Các bản ghi test được dọn; Catalog tables hiện rỗng.
- Unit tests Auth/CSRF, import/syntax checks, health endpoint và smoke test vòng đời Session PostgreSQL đã chạy thành công; advisory lock được kiểm tra giữ trong suốt callback bằng một kết nối PostgreSQL độc lập.
- Catalog HTTP E2E đã được bổ sung và chạy thành công qua `npm run test:catalog`: 17/17 tests PASS, bao gồm public Guest GET và các luồng Admin Category/Team/Season có Session, ADMIN authorization, CSRF, validation, CRUD/status và kiểm tra response/error. Test chạy qua Development Guard trên Dev DB.
- Auth HTTP E2E đã được bổ sung và merge qua PR #10 (`0b14c34`): `npm run test:auth` PASS 9/9 tests, gồm đăng ký/đăng nhập Customer, duplicate email, sai mật khẩu, `/auth/me`, đổi mật khẩu và thu hồi Session, Customer LOCKED, Admin profile/AuditLog, single Admin session và logout. Test chạy qua Development Guard trên Dev DB; không thay đổi production auth logic hoặc Prisma schema.
- Kiểm thử thủ công Auth Customer bằng Thunder Client: GET CSRF thành công; đăng ký trả 201 và tự động đăng nhập; `/auth/me` trả đúng Customer; PostgreSQL xác nhận Session chứa `accountId` tương ứng và không có `password`/`passwordHash`; đăng nhập thành công; logout trả 204 và `/auth/me` sau logout trả 401.
- Đăng nhập với mật khẩu sai và email không tồn tại đều trả 401 với cùng `INVALID_CREDENTIALS` và thông báo chung.
- Đã bổ sung middleware nền tảng cho xử lý lỗi, upload/kiểm tra ảnh, rate limit và concurrency của Visual Search.
- Public Product API đã được kiểm tra thủ công: danh sách, tìm kiếm keyword không phân biệt dấu, chi tiết, ẩn sản phẩm INACTIVE bằng 404, lọc giá, shirtType, sắp xếp và validation errors đều PASS. Admin Product API đã được triển khai.
- P3.1 persistent image storage và P3.2 Backend–AI Service embedding integration đã được triển khai. Backend gọi AI Service thành công; `/api/ai/health` xác nhận kết nối Backend → AI Service. AI Service không truy cập Database.
- P3.3.1 đã đánh giá CLIP trên tập ảnh thử nghiệm nhỏ. Điểm tương đồng giữa một số nhóm ảnh còn chồng lấn; chưa chốt threshold chính thức, cần tiếp tục đánh giá khi có dữ liệu phù hợp hơn.
- P3.3.2 Product Image embedding lifecycle core đã có cơ chế reserve/process/complete/fail/retry và startup recovery; hiện giả định chỉ chạy một Backend instance, chưa có distributed worker lease.
- P3.4 Admin Product Image API đã hoàn tất các luồng list images, embedding history, upload ảnh mới, tạo embedding, thay ảnh, đổi ảnh primary và xóa ảnh phụ. HTTP E2E thực hiện bằng Thunder Client; fixture test đã được dọn sau kiểm thử.
- Admin Product Stock/Status đã được merge qua PR #11: điều chỉnh stock và ghi InventoryAdjustment trong transaction; cập nhật trạng thái Product/Variant có khóa và kiểm tra phụ thuộc. Các kiểm thử người dùng đã chạy trước đó: `npm run test:admin-product` 4/4 và CSRF 4/4 PASS.
- Admin Inventory Read APIs đã triển khai `GET /api/v1/admin/inventory` và `GET /api/v1/admin/inventory/adjustments` theo API Design §19.9. Danh sách hỗ trợ phân trang, keyword, Product/size/status, low-stock/out-of-stock và trả global `lowStockThreshold`; lịch sử chỉ trả field có trong Data Model, kèm thông tin Product/Variant để hiển thị. GET routes nằm sau Admin authentication/authorization; không thay đổi schema/migration.
- `npm run test:admin-inventory` đã chạy trên Dev DB qua Development Guard và PASS 4/4 tests (21/12/2026): 3 validation tests và 1 HTTP E2E bao gồm Guest 401, Customer 403, Admin 200, lọc tồn kho, biến thể INACTIVE, lịch sử điều chỉnh, validation và cleanup. Hai lỗi ban đầu về boolean query mặc định và dữ liệu test bị phân trang đã được sửa; kết quả cuối cùng 4 PASS, 0 FAIL.
- Hai migration mới đã được áp dụng trên Dev DB: `20261219092000_connect_pg_simple_sessions` và `20261219093000_product_image_pending_primary`. Prisma Client v7.10.1 đã generate; `npm run prisma:dev:validate` và `npm run prisma:dev:status` đều PASS; 6 migrations ở trạng thái up to date.
- Bộ kiểm thử P3.4 đã xác nhận 48 checks PASS, 0 FAIL: image validation 8, AI embedding client 3, image storage 14, lifecycle 10, repository 4 và lifecycle integration 9. Đây là kết quả của các test suite P3.4, không đồng nghĩa toàn bộ Backend đã được kiểm thử hoàn chỉnh.

**Phạm vi chưa hoàn thành:**
- Các luồng Customer LOCKED, đổi mật khẩu, Admin Profile/AuditLog và hành vi đăng nhập Admin thứ hai thu hồi Session Admin trước đã được kiểm tra trong Auth HTTP E2E. Chưa có kết quả xác nhận cho hai request đăng nhập Admin thực sự đồng thời.
- Kiểm thử Auth còn cần bổ sung: hai request đăng nhập Admin thực sự đồng thời; các kiểm thử tích hợp/bảo mật/concurrency ở phạm vi toàn hệ thống vẫn chưa hoàn thành.
- Các API đọc tồn kho và API Admin điều chỉnh stock/trạng thái Product/Variant đã triển khai; phần trừ/hoàn kho tích hợp trong transaction tạo/hủy/từ chối Order vẫn chờ Order module. Cart, Order, COD, Coupon, Customer Management, Dashboard, Notification và các phần AuditLog chưa hoàn thiện; chưa có kiểm thử tích hợp, bảo mật và concurrency toàn hệ thống.
- Giai đoạn 5 – Frontend chưa bắt đầu. Giai đoạn 6 có một phần nền tảng AI (CLIP, embedding và lifecycle) được triển khai song song trong Giai đoạn 4; chất lượng threshold và kiểm thử AI tổng thể vẫn cần tiếp tục.
- Chưa hoàn thành kiểm thử tích hợp, kiểm thử bảo mật và kiểm thử concurrency toàn hệ thống.

**Định hướng thực hiện tiếp theo:**
- Duy trì Catalog và Auth regression tests khi phát triển các module phụ thuộc; không cần chạy lại chỉ để xác nhận các kết quả đã PASS.
- Tiếp tục triển khai các module Backend còn lại theo thứ tự và checkpoint của dự án; không mở rộng hoặc thay đổi các quy tắc nghiệp vụ đã thống nhất.
- Không tự ý mở rộng 11 chức năng Product Management hoặc thay đổi quy tắc nghiệp vụ đã chốt. Nếu API Design hoặc Schema có điểm chưa đủ rõ, nêu vấn đề và đề xuất trước khi sửa.
- Bổ sung kiểm thử hai request đăng nhập Admin đồng thời trong kế hoạch kiểm thử Auth/integration; không đánh dấu PASS trước khi thực thi.
- Tiếp tục kiểm thử theo từng module sau khi triển khai, không cần chặn tiến độ phát triển chỉ vì các kiểm thử chuyên sâu Auth còn lại.

**Đầu ra dự kiến:** Backend REST API đáp ứng Functional Requirements và Use Case đã thống nhất.

### Giai đoạn 5 – Phát triển Frontend

**Định hướng thực hiện:**
- Xây dựng giao diện React + Vite + Bootstrap 5 theo thiết kế UI đã duyệt.
- Phát triển các trang công khai, xác thực, Customer và Admin.
- Tích hợp Frontend với Backend REST API.
- Xử lý trạng thái loading, empty, validation, lỗi API và thông báo.
- Bảo đảm giao diện phù hợp với luồng nghiệp vụ và quyền của từng vai trò.

**Đầu ra dự kiến:** Giao diện website có thể sử dụng và tích hợp với Backend.

### Giai đoạn 6 – Phát triển dịch vụ AI

**Trạng thái:** Một phần nền tảng AI đã được triển khai song song trong Giai đoạn 4, gồm CLIP embedding API, Backend integration và Product Image embedding lifecycle. Việc đánh giá chất lượng tìm kiếm, chốt threshold và kiểm thử AI tổng thể vẫn tiếp tục ở các giai đoạn sau.

**Định hướng thực hiện:**
- Xây dựng AI Service bằng Python + FastAPI.
- Tích hợp CLIP pretrained để tạo embedding ảnh.
- Tích hợp xử lý vector và tìm kiếm tương đồng thông qua luồng Backend đã thiết kế.
- Hỗ trợ JPG/JPEG/PNG, upload ảnh và chụp ảnh trực tiếp từ thiết bị khi được hỗ trợ.
- Xử lý timeout, giới hạn tác vụ đồng thời, lỗi embedding và cơ chế Admin retry theo quy tắc đã chốt.

**Đầu ra dự kiến:** AI Service hoạt động độc lập và giao tiếp với Backend theo hợp đồng API.

### Giai đoạn 7 – Tích hợp và kiểm thử

**Định hướng thực hiện:**
- Tích hợp Frontend, Backend, Database và AI Service.
- Kiểm thử chức năng theo Acceptance Criteria.
- Kiểm thử luồng nghiệp vụ xuyên suốt, phân quyền và bảo mật.
- Kiểm thử transaction, tồn kho đồng thời, tạo Order, Coupon và idempotency.
- Kiểm thử AI Visual Search, timeout và xử lý lỗi.
- Kiểm thử hiệu năng, tải và khả năng tương thích theo NFR.
- Sửa lỗi và rà soát hồi quy trước khi nghiệm thu.

**Đầu ra dự kiến:** Hệ thống tích hợp hoàn chỉnh, có kết quả kiểm thử và đáp ứng tiêu chí nghiệm thu MVP.

### Giai đoạn 8 – Triển khai và hoàn thiện tài liệu

**Định hướng thực hiện:**
- Chuẩn bị môi trường triển khai phù hợp với phạm vi đồ án.
- Cấu hình biến môi trường, Database, Backend, Frontend và AI Service.
- Kiểm tra quy trình khởi chạy, cấu hình và sao lưu/khôi phục cần thiết.
- Hoàn thiện hướng dẫn cài đặt, sử dụng và quản trị.
- Hoàn thiện báo cáo, tài liệu kỹ thuật, hình ảnh minh họa và nội dung trình diễn.
- Rà soát phiên bản bàn giao và xác nhận phạm vi MVP.

**Đầu ra dự kiến:** Phiên bản MVP có thể triển khai, trình diễn và bàn giao cùng bộ tài liệu dự án.

## 6. Các quy tắc nghiệp vụ đã thống nhất
| Mã | Quy tắc |
|---|---|
| ASM-01 | Hệ thống chỉ phục vụ một cửa hàng duy nhất. |
| ASM-02 | Khách hàng phải đăng nhập trước khi đặt hàng. |
| ASM-03 | Quy trình giao hàng chỉ mô phỏng để phục vụ trình diễn. |
| ASM-04 | Các kích thước của cùng một sản phẩm sử dụng chung một mức giá. |
| ASM-05 | Phí vận chuyển là khoản phí cố định do Admin cấu hình. |
| ASM-06 | Tài khoản Admin ban đầu được tạo thủ công khi thiết lập hệ thống. |
| ASM-07 | Guest được thêm sản phẩm vào giỏ hàng và lưu tạm bằng localStorage. |
| ASM-08 | Khi Guest đăng nhập hoặc đăng ký, giỏ hàng tạm được đồng bộ với giỏ hàng Customer. |
| ASM-09 | Mã sản phẩm do hệ thống tự động sinh, duy nhất và không cho phép Admin chỉnh sửa. |

Các quy tắc nghiệp vụ Step 1.7 về Cart, đồng bộ Guest Cart, Checkout, ORDER-40, Order lifecycle, Inventory, COD và Coupon đã được phân tích; nội dung được tổng hợp tại requirements.md, yêu cầu chức năng tại functional-requirements.md và tiêu chí nghiệm thu tại acceptance-criteria.md.

## 7. Các quyết định đã chốt

### Step 1.2 – Actor, Role và quyền
- Có 3 Actors: Guest, Customer và Admin.
- Chỉ có 2 Roles trong database: Admin và Customer.
- Tài khoản Admin ban đầu được tạo thủ công.
- Không cho phép đăng ký công khai với quyền Admin.
- Guest được thêm sản phẩm vào giỏ hàng bằng localStorage.
- Khi đăng nhập/đăng ký, giỏ Guest được đồng bộ với giỏ Customer.
- Phải đăng nhập trước khi hoàn tất đặt hàng.
- Backend xác minh quyền truy cập, sản phẩm, biến thể, giá và tồn kho.

### Step 1.3 – Tổng quan module
- Có 10 module nghiệp vụ chính.
- Backend dùng Modular Monolith với Node.js + Express.js.
- AI Service dùng Python + FastAPI và triển khai riêng.
- Không tách 10 module thành 10 ứng dụng Backend độc lập.
- Tìm kiếm thường theo tên sản phẩm, đội bóng, mùa giải, danh mục; bộ lọc gồm danh mục, đội bóng, mùa giải, loại áo, size và khoảng giá.
- AI Visual Search tìm sản phẩm có hình ảnh tương đồng; không có chatbot hoặc voice search trong MVP.
- Dashboard gồm 6 nhóm: tổng doanh thu, tổng số đơn, đơn theo trạng thái, sản phẩm bán chạy, tồn kho thấp, doanh thu theo thời gian.
- Thành viên 1 phụ trách Authentication & User; Thành viên 2 phụ trách Catalog, Product, Inventory; Thành viên 3 phụ trách Cart, Order/COD, Coupon, Dashboard, AI; Customer Management do Thành viên 1 và 3 phối hợp.

### Step 1.4 – Phân tích Admin
- Category, Team và Season đang được sử dụng không được xóa cứng; Admin có thể ngừng sử dụng.
- Ngưỡng cảnh báo tồn kho mặc định: ≤ 5 sản phẩm cho mỗi biến thể kích thước; Admin có thể thay đổi.
- Admin chỉ cập nhật trạng thái đơn theo luồng hợp lệ.
- COD có hai trạng thái thanh toán: Chưa thanh toán và Đã thanh toán.
- Admin có thể khóa/mở khóa tài khoản Customer theo điều kiện đã thống nhất; Customer bị khóa không thể đăng nhập hoặc quản lý tài khoản, nhưng dữ liệu/giỏ hàng được giữ và các đơn đã tạo vẫn được Admin xử lý.
- Không chuyển đơn đã giao (Delivered) trở lại trạng thái đang xử lý.
- Admin có thể cập nhật phí vận chuyển; đơn cũ giữ phí đã lưu tại thời điểm tạo đơn.

### CUS-01 – Quản lý tài khoản Customer
- Đăng ký thành công tự động đăng nhập.
- Không hỗ trợ quên/khôi phục mật khẩu trong MVP.
- Email đăng nhập không thay đổi trong MVP.
- Số điện thoại không bắt buộc trong hồ sơ cá nhân.
- Không hỗ trợ ảnh đại diện Customer.
- Đổi mật khẩu yêu cầu xác minh mật khẩu hiện tại.
- Sau khi đổi mật khẩu, hủy session khác và giữ session hiện tại.
- Họ tên bắt buộc khi đăng ký.
- Mật khẩu tối thiểu 8 ký tự, có ít nhất một chữ cái và một chữ số.
- Admin không có chức năng đặt lại mật khẩu Customer, chỉnh sửa hồ sơ hoặc xóa tài khoản Customer.
- Customer được tự yêu cầu xóa tài khoản khi xác minh mật khẩu hiện tại và không có đơn Pending Confirmation, Confirmed hoặc Shipping; dữ liệu lịch sử đơn hàng và dữ liệu liên quan bị xóa theo transaction, còn số liệu kinh doanh tổng hợp không định danh được giữ lại.
- Hồ sơ cá nhân và địa chỉ giao hàng chi tiết thuộc CUS-02.

### CUS-02 – Quản lý hồ sơ cá nhân và địa chỉ giao hàng
**Phạm vi chức năng:**
- Xem hồ sơ cá nhân.
- Cập nhật hồ sơ cá nhân.
- Xem danh sách địa chỉ giao hàng.
- Thêm địa chỉ giao hàng.
- Chỉnh sửa địa chỉ giao hàng.
- Xóa địa chỉ giao hàng.
- Thiết lập địa chỉ giao hàng mặc định.


### Step 1.7 – Cart, Checkout, Order, Inventory, COD và Coupon
- Customer Cart lưu ở Backend; Guest Cart lưu localStorage và đồng bộ idempotent sau đăng nhập/đăng ký.
- Cart không giữ chỗ tồn kho; chỉ xóa Cart Line thuộc Order tạo thành công.
- Khi Customer nhấn “Đặt hàng”, Frontend tạo Request từ bộ dữ liệu đã xác nhận và giữ nguyên Request trong suốt quá trình gửi/xử lý. Backend vẫn đối chiếu giá, phí vận chuyển và Coupon tại thời điểm tiếp nhận; nếu không hợp lệ thì từ chối toàn bộ Request và giữ Cart. Sau khi Order tạo thành công, dữ liệu snapshot của Order không bị thay đổi bởi cập nhật sau đó.
- Backend vẫn kiểm tra tồn kho thực tế và giới hạn Coupon trong transaction. Nếu không đủ điều kiện, từ chối toàn bộ Request, không tạo Order một phần, không tự đổi tổng tiền và giữ Cart.
- Tạo Order, trừ tồn kho và ghi nhận lượt Coupon phải nguyên tử; Request đặt hàng dùng Idempotency Key.
- Order lưu snapshot sản phẩm, Variant, Quantity, giá, phí ship, Coupon/Discount và thông tin giao hàng.
- Luồng Order: Pending Confirmation → Confirmed/Rejected/Cancelled; Confirmed → Shipping → Delivered. Admin có 24 giờ xử lý; quá hạn không tự động hủy/từ chối.
- COD bắt đầu Unpaid; Admin chỉ xác nhận đã thu tiền khi Order Delivered và Unpaid, không nhập số tiền; hệ thống tự ghi nhận theo tổng tiền COD trong snapshot Order.
- Coupon tối đa một mã/Order; lượt sử dụng kiểm soát trong transaction và khôi phục đúng một lần khi hủy/từ chối.
- Chi tiết CART-01..19, SYNC-01..09, PRICE-01..10, ORDER-01..40, INV-01..12, COD-01..06 và COUPON-01..20 được lưu tại docs/requirements.md.

### Step 1.6 – Quản lý sản phẩm
- Có 11 chức năng quản lý sản phẩm đã được phân tích và thống nhất.
- Mã sản phẩm tự động sinh, duy nhất và không thể chỉnh sửa thủ công.
- Giá sản phẩm áp dụng chung cho tất cả kích thước.
- Không xóa sản phẩm đã phát sinh trong đơn hàng.
- Sản phẩm sao chép có tồn kho bằng 0 và mặc định ở trạng thái INACTIVE (Ẩn).
- Sao chép nhiều sản phẩm cho phép xử lý các sản phẩm hợp lệ ngay cả khi có sản phẩm không thể sao chép.
- Import hỗ trợ .xlsx, .json và .xml.
- Import kiểm tra độc lập từng bản ghi; bản ghi hợp lệ được lưu, bản ghi lỗi được báo cáo riêng.
- Sản phẩm Import có mã tự sinh và tồn kho ban đầu bằng 0.
- Admin được tùy chỉnh ẩn/hiện cột bảng, khôi phục cấu hình mặc định và lưu cấu hình.
- Hệ thống hỗ trợ các phím tắt CRUD đã thống nhất, chỉ hoạt động tại trang quản lý sản phẩm và không kích hoạt khi nhập liệu.
Chi tiết từng chức năng và phím tắt được quản lý tại functional-requirements.md, use-case.md và acceptance-criteria.md.

**Các quy tắc nghiệp vụ đã thống nhất:**
- Mỗi Customer được lưu tối đa 5 địa chỉ giao hàng.
- Mỗi Customer có tối đa một địa chỉ mặc định.
- Địa chỉ đầu tiên được thêm tự động trở thành địa chỉ mặc định.
- Khi thêm địa chỉ tiếp theo, Customer được lựa chọn đặt địa chỉ mới làm mặc định.
- Danh sách địa chỉ được sắp xếp theo thời gian tạo tăng dần.
- Khi xóa địa chỉ mặc định và vẫn còn địa chỉ khác, hệ thống chọn địa chỉ được tạo sớm nhất trong danh sách còn lại làm mặc định.
- Hồ sơ cá nhân cho phép bỏ trống số điện thoại.
- Khi thêm địa chỉ, tên và số điện thoại người nhận là bắt buộc.
- Thông tin người nhận mặc định lấy từ hồ sơ cá nhân nếu có, nhưng Customer được phép chỉnh sửa riêng cho từng địa chỉ.
- Số điện thoại chỉ chấp nhận định dạng số điện thoại Việt Nam.
- Không cho phép xóa địa chỉ đang được sử dụng trong đơn hàng chưa hoàn tất.
- Thông tin giao hàng đã được lưu trong đơn hàng không thay đổi khi Customer chỉnh sửa hoặc xóa địa chỉ sau đó.
- Customer chỉ được quản lý hồ sơ và địa chỉ giao hàng của chính mình.

**Phạm vi phân tích CUS-02:** Không bao gồm thiết kế database, API hoặc triển khai code.

## 8. Tài liệu dự án
- `docs/requirements.md`
- `docs/functional-requirements.md`
- `docs/use-case.md`
- `docs/non-functional-requirements.md`
- `docs/acceptance-criteria.md`- `docs/design/architecture.md`
- `docs/design/erd-logic.md`
- `docs/design/data-model.md`
- `docs/design/api-design.md`
- `PROJECT_PROGRESS.md`

## 9. Nguyên tắc thực hiện
- Không bắt đầu lập trình trước khi hoàn thành và phê duyệt các giai đoạn phân tích/thiết kế tương ứng.
- Không tự ý thay đổi kiến trúc hoặc công nghệ đã thống nhất khi chưa đánh giá ảnh hưởng và được chấp thuận.
- Cả 11 chức năng quản lý sản phẩm phải hoạt động thực tế, không chỉ là giao diện minh họa.
- Việc tạo đơn hàng và cập nhật tồn kho phải đảm bảo tính nhất quán dữ liệu.
- Chi tiết sản phẩm, kích thước và giá bán tại thời điểm đặt hàng phải được lưu lại trong đơn hàng.
- AI Visual Product Search chỉ tìm sản phẩm có hình ảnh tương đồng, không xác minh hàng chính hãng.
- Mỗi bước phải được rà soát và xác nhận trước khi chuyển bước tiếp theo.

## 10. Công việc hiện tại
- [x] Tạo thư mục gốc dự án và thư mục `docs/`.
- [x] Hoàn thành Step 1.1–1.12 – Phân tích yêu cầu hệ thống và đồng bộ tài liệu.
- [x] Hoàn thành Step 2.1 – Thiết kế kiến trúc hệ thống.
- [x] Hoàn thành Step 2.3 – Thiết kế ERD Logic.
- [x] Hoàn thành Step 2.4 – Thiết kế Physical ERD và Data Model.
- [x] Hoàn thành Step 2.6 – Thiết kế API; đặc tả đã được rà soát và merge vào `main`.
- [x] Hoàn thành Giai đoạn 3.1 – Kiểm tra môi trường phát triển.
- [x] Hoàn thành Giai đoạn 3.2 – Thiết kế cấu trúc thư mục dự án.
- [x] Hoàn thành Giai đoạn 3.3 – Khởi tạo Frontend React + Vite + Bootstrap 5.
- [x] Hoàn thành Giai đoạn 3.4 – Khởi tạo Backend Node.js + Express.js.
- [x] Hoàn thành Giai đoạn 3.5 – Thiết lập PostgreSQL, pgvector và Prisma 7.
- [x] Hoàn thành Giai đoạn 3.6 – Khởi tạo AI Service Python + FastAPI.
- [x] Hoàn thành Giai đoạn 3.7 – Kết nối Backend với AI Service.
- [x] Hoàn thành Giai đoạn 3.8 – Đồng bộ cấu hình môi trường, README và Git.
- [x] Bắt đầu Giai đoạn 4 – Phát triển Backend theo tài liệu thiết kế đã duyệt.
- [x] Hoàn thành phần nền tảng Step 4.1–4.3 và triển khai Auth Module/Admin Profile ở Step 4.4.
- [x] Kiểm thử thủ công các luồng Auth Customer cơ bản: đăng ký/tự động đăng nhập, Session, đăng nhập, đăng xuất, sai mật khẩu và email không tồn tại.
- [x] Hoàn thiện P3.4 Admin Product Image API: Prisma validate/generate, 6 migrations trên Dev DB, unit/integration tests và HTTP E2E đều PASS.
- [x] Triển khai Public Product API và Admin Product API; các kiểm tra thủ công P1 Public Product API đã PASS.
- [x] Hoàn thành Catalog HTTP E2E: `npm run test:catalog` – 17/17 tests PASS.
- [x] Hoàn thành Auth HTTP E2E: `npm run test:auth` – 9/9 tests PASS; merge PR #10 vào `main` (merge commit `0b14c34`).
- [x] Hoàn thành Admin Product Stock/Status và merge PR #11 vào `main`.
- [x] Hoàn thành Admin Inventory Read APIs; `npm run test:admin-inventory` – 4/4 tests PASS trên Dev DB; chờ PR review/merge.
- [ ] Kiểm thử hai request đăng nhập Admin thực sự đồng thời và hoàn tất kiểm thử tích hợp/bảo mật/concurrency toàn hệ thống.
- [x] Kiểm thử Order concurrency trên Development DB: Admin reject đồng thời không hoàn kho hai lần; Admin confirm chỉ ghi một lần chuyển trạng thái; Customer cancel chỉ hoàn kho một lần; xác nhận COD chỉ tạo một bản ghi thanh toán. `npm run test:order-regression` PASS 13/13.
- [ ] Kiểm thử Checkout concurrency: hai request cùng Customer/Idempotency-Key/payload gửi đồng thời phải trả về cùng một Order, chỉ trừ tồn kho và ghi InventoryAdjustment một lần.
## 11. Kết quả rà soát cuối Giai đoạn 1
- Đã đối chiếu chéo `requirements.md`, `functional-requirements.md`, `non-functional-requirements.md`, `use-case.md` và `acceptance-criteria.md`.
- Đã sửa các diễn đạt chưa đồng bộ về Request đặt hàng, kiểm tra giá/phí vận chuyển tại thời điểm Backend tiếp nhận và điều chỉnh tồn kho.
- Đã loại bỏ các câu/bullet trùng lặp, cập nhật ghi chú lỗi thời và đồng bộ trạng thái tiến độ.
- Không phát hiện mâu thuẫn nghiệp vụ trọng yếu còn mở trong phạm vi Giai đoạn 1.
- Quy tắc tính chi tiết các chỉ số Dashboard được chuyển sang thiết kế Giai đoạn 2; đây là nội dung cần đặc tả tiếp, không phải lỗi đồng bộ của Giai đoạn 1.


## 12. Lịch sử cập nhật Step 1.8 – AI Visual Search (04/12/2026)

> Các mục 12–15 là nhật ký theo thời điểm; trạng thái trong từng mục phản ánh thời điểm ghi nhận, không phải trạng thái hiện tại. Trạng thái hiện tại xem mục 5.
- Đã hoàn tất rà soát và thống nhất phạm vi nghiệp vụ AI Visual Search: đầu vào ảnh, tìm kiếm/kết quả, rate limit, timeout, trạng thái UI, kiến trúc Backend – AI Service.
- Đã thống nhất quản lý embedding theo từng ProductImage; mở rộng UC-A05 để xem trạng thái, lọc, xem lịch sử, retry và nhận thông báo.
- Mô hình dữ liệu AI ở mức yêu cầu giữ 3 bảng: ProductImage, ProductImageEmbedding, EmbeddingHistory; không tạo EmbeddingTask, bảng phiên bản embedding hoặc bảng thống kê AI.
- Đã thống nhất AuditLog là nhật ký quản trị chung toàn website, tách biệt EmbeddingHistory và áp dụng phạm vi MVP đã thu gọn.
- Đã thống nhất mỗi sản phẩm chỉ có một thao tác thay ảnh đang xử lý tại một thời điểm; giữ embedding cũ đến khi embedding mới thành công.
- Tài liệu yêu cầu, yêu cầu chức năng, Use Case và tiêu chí kiểm tra sơ bộ đã được bổ sung nội dung Step 1.8. Các ràng buộc NFR AI được giữ nguyên và NFR tổng thể đã hoàn thành tại Step 1.9.
- **Trạng thái tại ngày 04/12/2026:** Hoàn thành phân tích nghiệp vụ Step 1.8 và đồng bộ yêu cầu nền tảng; các bước 1.10–1.12 khi đó chưa hoàn tất.
- **Lưu ý tại thời điểm ghi nhận:** UC-A17 đã được xác định là mã Use Case chính thức; Use Case và Acceptance Criteria tiếp tục được hoàn thiện ở các bước sau.


## 13. Cập nhật Step 1.9 – Yêu cầu phi chức năng (04/12/2026)
- Đã thống nhất 11 nhóm NFR tổng thể: Performance, Load & Concurrency, Security, Data Integrity, Reliability, Compatibility, Usability, Maintainability & Testability, Backup & Recovery, Logging & Monitoring, Deployment & Configuration.
- Có 42 yêu cầu NFR tổng thể mới; tiếp tục giữ các yêu cầu NFR Customer Account, AI Visual Search và AuditLog đã thống nhất trước đó.
- Mục tiêu tải kiểm thử MVP: 20 người dùng đồng thời, 10 yêu cầu thông thường đồng thời, 3 yêu cầu tạo đơn đồng thời và tối đa 2 tác vụ AI Visual Search đồng thời.
- Đã thống nhất cho phép Docker/Docker Compose ở mức cơ bản; không bắt buộc container hóa toàn bộ hệ thống.
- Đã thống nhất nguyên tắc đo lường: chỉ tiêu định lượng được kiểm thử bằng số liệu; yêu cầu định tính được đánh giá bằng checklist hoặc kiểm tra tài liệu.
- Đã thống nhất không bổ sung Operational Log riêng, giám sát thời gian thực phức tạp, Kubernetes, CI/CD nâng cao hoặc cơ chế vận hành vượt phạm vi MVP.
- **Trạng thái tại ngày 04/12/2026:** Step 1.9 hoàn thành; Step 1.10–1.12 khi đó chưa hoàn tất.


## 14. Cập nhật rà soát chéo Step 1.10 – COD (04/12/2026)
- Đã thống nhất UC-A11: Admin chỉ nhấn **Xác nhận đã thu tiền**, không nhập số tiền thực thu.
- Hệ thống lấy số tiền ghi nhận tự động từ tổng tiền COD trong snapshot Order; chỉ cho phép xác nhận khi Order Delivered và Unpaid.
- Mỗi Order chỉ có một lần ghi nhận thành công; thao tác xác nhận phải idempotent và lưu Admin thực hiện cùng thời điểm.
- Đã đồng bộ quy tắc này trong requirements.md, functional-requirements.md, use-case.md và acceptance-criteria.md.
- non-functional-requirements.md được rà soát; không có NFR nghiệp vụ COD riêng cần thay đổi, chỉ bổ sung tham chiếu tới FR-COD và UC-A11.
- **Trạng thái tại ngày 04/12/2026:** Step 1.10 đang được rà soát chéo.


## 15. Cập nhật rà soát chéo Step 1.10 – Quyết định Use Case, bảo mật và NFR (06/12/2026)
- Đã thống nhất UC-C01 bao gồm Customer tự quản lý hồ sơ và yêu cầu xóa tài khoản; không tạo Use Case xóa tài khoản riêng.
- Đã thống nhất UC-A13 bao gồm Admin xem thông tin, lịch sử mua hàng và khóa/mở khóa Customer. Admin không được chỉnh sửa hồ sơ, đặt lại mật khẩu hoặc tự xóa tài khoản Customer.
- Customer bị khóa không thể đăng nhập, đặt hàng hoặc quản lý hồ sơ, địa chỉ, giỏ hàng, tài khoản và thông báo; dữ liệu/giỏ hàng được giữ, đơn hàng đã tạo vẫn được Admin tiếp tục xử lý. Khóa tài khoản yêu cầu lý do và xác nhận; mở khóa yêu cầu xác nhận. Cả hai sự kiện được ghi AuditLog và tạo In-app Notification theo quy tắc đã thống nhất.
- Customer chỉ được tự xóa tài khoản khi tài khoản Active, xác minh mật khẩu hiện tại và không có đơn Pending Confirmation, Confirmed hoặc Shipping. Xóa Customer và dữ liệu liên quan trong một transaction; thu hồi toàn bộ session. Giữ số liệu kinh doanh tổng hợp không định danh; không khôi phục tài khoản sau khi xóa.
- Notification dùng chung một hệ thống In-app cho Order và Account; có retry và chống trùng, không làm rollback giao dịch nghiệp vụ. Admin có giao diện xem và quản lý Notification riêng của Admin; Customer chỉ truy cập Notification của chính mình.
- Đã rà soát chéo nhóm NFR: cập nhật bảo mật xác thực/phân quyền/xóa tài khoản, tính nguyên tử dữ liệu, xử lý lỗi Notification, kiểm thử tranh chấp tồn kho và sao lưu PostgreSQL hằng ngày, giữ tối thiểu 7 bản sao lưu gần nhất.
- Các nội dung NFR về bảo trì, khả năng sử dụng, tương thích và triển khai đã được bao phủ bởi các NFR hiện có; không tạo yêu cầu hoặc mã NFR/AC trùng lặp.
- **Trạng thái tại ngày 06/12/2026:** Step 1.10 đang rà soát chéo; các quyết định đã thống nhất cần được đồng bộ vào FR, UC, AC và requirements. Việc đồng bộ và hoàn tất Step 1.10–1.11 sau đó đã được thực hiện; hiện chỉ còn Step 1.12.

## 16. Tổng kết Giai đoạn 1 – Phân tích yêu cầu (09/12/2026)

### 16.1. Mục tiêu và phạm vi
Xây dựng website thương mại điện tử cho một cửa hàng áo bóng đá, hỗ trợ quản lý hoạt động bán hàng và tích hợp AI Visual Product Search. MVP không phải nền tảng nhiều người bán; không tích hợp thanh toán trực tuyến hoặc đơn vị vận chuyển thực tế.

### 16.2. Actors và nhóm chức năng
- **Guest:** xem/tìm kiếm sản phẩm, dùng AI Visual Search, quản lý giỏ tạm, đăng ký và đăng nhập.
- **Customer:** các chức năng công khai, quản lý tài khoản/hồ sơ/địa chỉ, giỏ hàng, Coupon, Checkout, Order, COD và thông báo cá nhân.
- **Admin:** quản lý tài khoản Admin, danh mục, sản phẩm (11 chức năng), tồn kho, Order/COD, Coupon, Customer, phí vận chuyển, Dashboard, AuditLog và thông báo Admin.
- Database chỉ có hai Role là `Admin` và `Customer`; Guest là trạng thái truy cập chưa xác thực.

### 16.3. Quy tắc nghiệp vụ trọng tâm
- Customer phải đăng nhập để đặt hàng; Customer Cart lưu Backend, Guest Cart lưu localStorage và được đồng bộ idempotent sau đăng nhập/đăng ký.
- Khi nhấn “Đặt hàng”, Frontend tạo Request từ dữ liệu Customer đã xác nhận và không ghi đè Request trong lúc gửi. Backend kiểm tra giá sản phẩm, phí vận chuyển và Coupon tại thời điểm tiếp nhận; kiểm tra tồn kho/lượt Coupon trong transaction. Nếu không hợp lệ, từ chối toàn bộ Request và giữ Cart.
- Khi tạo Order thành công, snapshot sản phẩm, biến thể, số lượng, giá, phí vận chuyển, Coupon/Discount và thông tin giao hàng được cố định. Tạo Order, trừ kho và ghi nhận Coupon phải nguyên tử.
- Order có luồng trạng thái và điều kiện hủy đã thống nhất; COD là phương thức thanh toán duy nhất, Admin xác nhận đã thu tiền sau khi Order Delivered. Giao hàng được mô phỏng và cập nhật thủ công.
- Tồn kho quản lý theo Variant, không âm; tăng/giảm bằng điều chỉnh có lịch sử, không có module nhập hàng riêng trong MVP.
- Customer chỉ được yêu cầu xóa tài khoản khi đáp ứng điều kiện; dữ liệu giao dịch gắn với tài khoản bị xóa, chỉ giữ số liệu kinh doanh tổng hợp không định danh.

### 16.4. AI và công nghệ
- Frontend: React, Vite, Bootstrap 5.
- Backend: Node.js, Express.js, JavaScript, Prisma; kiến trúc Modular Monolith.
- Database: PostgreSQL và pgvector.
- AI Service: Python, FastAPI, CLIP pretrained; không tự huấn luyện mô hình từ đầu.
- AI Visual Search tìm sản phẩm có hình ảnh tương đồng, không xác minh hàng chính hãng.

### 16.5. Yêu cầu phi chức năng và tài liệu bàn giao
NFR bao phủ hiệu năng, tải/đồng thời, bảo mật, toàn vẹn dữ liệu, độ tin cậy, tương thích, khả năng sử dụng, bảo trì/kiểm thử, sao lưu/khôi phục, logging/monitoring và triển khai. Mục tiêu tải kiểm thử MVP đã được xác định; Docker/Docker Compose chỉ ở mức cơ bản, không yêu cầu hạ tầng vận hành nâng cao.

Bộ tài liệu Giai đoạn 1 gồm `requirements.md`, `functional-requirements.md`, `non-functional-requirements.md`, `use-case.md`, `acceptance-criteria.md`, cùng `PROJECT_PROGRESS.md` và `README.md`.

### 16.6. Bước tiếp theo
Giai đoạn 2 sẽ đặc tả kiến trúc, mô hình dữ liệu, API, giao diện và luồng xử lý. Cần chốt quy tắc tính toán chi tiết cho sáu nhóm Dashboard trong thiết kế Dashboard; không tự suy diễn hoặc mở rộng phạm vi MVP trước khi phân tích.

### Cập nhật Order – Admin từ chối đơn và hoàn tồn kho (21/12/2026)

- Đã tạo branch `feature/admin-order-stock-lifecycle` từ `main` sau merge PR #12.
- Đã triển khai endpoint `POST /api/v1/admin/orders/:orderId/reject`, chỉ cho phép Order ở trạng thái `PENDING_CONFIRMATION`; yêu cầu reason.
- Trong cùng transaction, Backend khóa Order, khóa các ProductVariant theo thứ tự ID ổn định, hoàn số lượng theo OrderItem, ghi InventoryAdjustment với sourceType `ORDER_REJECTED`, giảm Coupon.usedCount nếu Order sử dụng Coupon, cập nhật Order thành `REJECTED` và ghi OrderStatusHistory.
- Việc khóa Order bảo đảm request reject đồng thời/lặp không hoàn kho hoặc Coupon hai lần. AuditLog và Customer Notification được ghi sau transaction; lỗi ghi các event này không rollback nghiệp vụ đã hoàn tất.
- Đã bổ sung validation unit tests, HTTP E2E test, Development Guard task `npm run test:admin-order`; test bao phủ quyền truy cập, reason, hoàn kho, hoàn Coupon, InventoryAdjustment, OrderStatusHistory và retry không hoàn lặp.
- **Trạng thái kiểm thử:** người dùng đã chạy `npm run test:admin-order` trên Dev DB và xác nhận **4/4 tests PASS** (3 validation unit tests + 1 HTTP E2E). E2E xác nhận response `totalAmount` được serialize thành chuỗi thập phân để tương thích Prisma BigInt. Chưa có schema/migration mới.
- **Quy tắc tồn kho đã đối chiếu với API Design:** stock được trừ ngay trong transaction tạo Order; vì vậy Order ở trạng thái `PENDING_CONFIRMATION` đã giữ phần tồn kho tương ứng. Reject chỉ hoàn đúng số lượng đã trừ và hoàn Coupon.usedCount đúng một lần. Fixture E2E của reject biểu diễn tồn kho sau khi Order được tạo.
- **Phạm vi còn lại:** tạo Order từ Cart (trừ kho và tăng Coupon.usedCount trong transaction), Customer Order APIs, Admin confirm/ship/deliver, DeliveryFailure và hủy sau 3 lần giao thất bại. Các phần này chưa được đánh dấu hoàn thành.

### Cập nhật Checkout – Customer tạo Order từ Cart (21/12/2026)

- Đã mở branch stacked `feature/customer-checkout` dựa trên `feature/admin-order-stock-lifecycle`; giữ PR #13 độc lập, chưa merge.
- Đã triển khai `POST /api/v1/orders` cho Customer đã đăng nhập, có authenticate + CUSTOMER authorization + CSRF và header `Idempotency-Key`.
- Request được validate theo API Design: Address, danh sách Variant/quantity/expectedUnitPrice, CartItem snapshot tùy chọn, Coupon tối đa một mã và expectedShippingFee. Variant trùng, quantity/giá/phí không hợp lệ và CartItem snapshot thiếu cặp field bị từ chối.
- Service chuẩn hóa payload và SHA-256 requestHash; cùng Customer/key/hash trả Order đã tạo, key/hash khác trả 409. UNIQUE trong Prisma schema là lớp bảo vệ request đồng thời; P2002 được xử lý bằng cách đọc lại Order đã tạo.
- Trong transaction, Backend kiểm tra Address ownership, phí vận chuyển từ SystemConfiguration `shipping_fee`, khóa Variant theo ID ổn định, kiểm tra Product/Variant ACTIVE, giá hiện hành và tồn kho; kiểm tra Coupon ACTIVE/thời hạn/minimum/usage limit, tính discount và tổng tiền ở Backend.
- Transaction tạo Order/OrderItem cùng snapshot giao hàng/sản phẩm/giá, trừ stock, ghi InventoryAdjustment `ORDER_CREATED`, tăng Coupon.usedCount, tạo OrderStatusHistory đầu tiên, tăng DAILY_ORDER_COUNT và chỉ xóa CartItem nếu id + updatedAt vẫn khớp. Mọi lỗi nghiệp vụ rollback toàn bộ.
- Response tiền BigInt được serialize thành chuỗi thập phân. Customer Notification được ghi sau commit và không làm rollback Order nếu event phụ thất bại.
- Đã thêm validation unit tests, HTTP E2E test và Development Guard task `npm run test:customer-checkout`. E2E dự kiến kiểm tra price mismatch không tạo Order, tạo Order thành công, idempotent replay không tạo/trừ kho lần hai và cleanup fixture.
- **Trạng thái kiểm thử:** người dùng đã chạy `npm run test:customer-checkout` trên Dev DB qua Development Guard và xác nhận **5/5 tests PASS** (4 validation unit tests + 1 HTTP E2E). E2E xác nhận price mismatch, tạo Order thành công, idempotent replay và trừ tồn kho/ghi InventoryAdjustment đúng một lần. Không có test fail/skip; chưa có schema/migration mới.
- **Kết quả chạy Dev DB:** các luồng checkout trong HTTP E2E đã chạy thành công, bao gồm raw query khóa Variant, cấu hình phí vận chuyển, kiểm tra giá, tạo Order, trừ kho và idempotent replay. Các tình huống Coupon đa dạng, tranh chấp concurrency mở rộng và CartItem conditional delete vẫn cần được bổ sung kiểm thử chuyên sâu; không xem 5/5 hiện tại là kiểm thử toàn diện.

### Cập nhật Customer Order APIs – đọc đơn hàng và hủy đơn (22/12/2026)

- Đã đồng bộ local `main` tới merge commit PR #13 (`5d98602`), cập nhật `feature/customer-checkout` tới `0da6711` và merge `main` vào nhánh checkout bằng merge commit local `92ad657`.
- Đã bổ sung các endpoint Customer:
  - `GET /api/v1/orders`: danh sách đơn hàng của Customer hiện tại, phân trang và lọc theo trạng thái đơn/trạng thái thanh toán.
  - `GET /api/v1/orders/:orderId`: chi tiết đơn hàng theo quyền sở hữu, gồm snapshot OrderItem, COD payment, DeliveryFailure và cờ `canCancel`.
  - `GET /api/v1/orders/:orderId/status-history`: lịch sử trạng thái, không trả `changedByAccountId`.
  - `POST /api/v1/orders/:orderId/cancel`: chỉ hủy đơn `PENDING_CONFIRMATION`; khóa Order và Variant, hoàn tồn kho, ghi InventoryAdjustment `ORDER_CANCELLED`, hoàn Coupon.usedCount nếu có, cập nhật trạng thái và lịch sử trong cùng transaction. AuditLog/Notification chạy sau commit.
- Các route dùng Session authentication, role CUSTOMER; các thao tác POST có CSRF. Query, orderId và lý do hủy được validate bằng Zod.
- Đã thêm validation tests và HTTP E2E cho phân quyền, quyền sở hữu, snapshot, lịch sử, hủy đơn và chống hoàn kho lặp; đăng ký Development Guard task `npm run test:customer-order`.
- Đã chỉnh serialization tiền BigInt sang chuỗi, tránh trả `changedByAccountId` và chặn overflow số lượng tồn kho khi hoàn.
- **Trạng thái kiểm thử:** chưa chạy trên máy local/Dev DB. Cần người dùng cập nhật nhánh checkout và chạy `npm run test:customer-order`; chỉ đánh dấu PASS sau khi nhận kết quả thực tế.
- Không thay đổi Prisma schema hoặc tạo migration trong phần Customer Order APIs này. PR #14 tiếp tục ở trạng thái Draft.

#### Kết quả kiểm thử Customer Order APIs (22/12/2026)

- Người dùng đã cập nhật local branch bằng `git pull --no-rebase origin feature/customer-checkout`; Git merge thành công, không có conflict.
- Đã chạy `npm run test:customer-order` qua Development Guard trên Dev DB: **7/7 PASS**, 0 fail, 0 skipped. Bao gồm 6 validation tests (4 checkout validation + 2 customer order validation) và 1 HTTP E2E cho ownership/read/cancel, hoàn kho và chống hoàn lặp.
- Đã chạy `npm run test:customer-checkout` qua Development Guard: **7/7 PASS**, 0 fail, 0 skipped. Bao gồm 6 validation tests (4 checkout validation + 2 customer order validation) và 1 HTTP E2E checkout tạo Order, kiểm tra giá và trừ tồn kho.
- Đây là kết quả test thực tế do người dùng xác nhận; chưa bao gồm kiểm thử stress concurrency hoặc toàn bộ biến thể Coupon/Cart conditional delete.

### Cập nhật Admin Order Lifecycle – triển khai bước đầu (22/12/2026)

- Đã tạo nhánh riêng `feature/admin-order-lifecycle` từ `main` (base commit `5d98602`); không đưa thay đổi của Customer Checkout PR #14 vào nhánh này.
- Trước khi triển khai, người dùng chạy lại `npm run test:admin-order` trên Development DB: **4/4 PASS**, xác nhận Admin Reject không bị hồi quy sau các thay đổi Customer Order/Checkout.
- Đã mở rộng Admin Order API:
  - `POST /admin/orders/:orderId/confirm`: PENDING_CONFIRMATION → CONFIRMED.
  - `POST /admin/orders/:orderId/ship`: CONFIRMED → SHIPPING.
  - `POST /admin/orders/:orderId/delivery-failures`: chỉ ghi nhận khi SHIPPING, khóa Order và giới hạn tối đa 3 lần; lần thứ ba không tự hủy.
  - `POST /admin/orders/:orderId/cancel`: chỉ hủy SHIPPING khi có đúng 3 DeliveryFailure; hoàn stock, InventoryAdjustment và Coupon.usedCount trong cùng transaction.
  - `POST /admin/orders/:orderId/deliver`: SHIPPING → DELIVERED; cập nhật DAILY_REVENUE và DAILY_PRODUCT_SALES cùng transaction.
  - `POST /admin/orders/:orderId/confirm-payment`: chỉ xác nhận COD khi DELIVERED + UNPAID; amount lấy từ Order.totalAmount và Admin lấy từ Session.
- Các thay đổi trạng thái đều khóa Order bằng `SELECT ... FOR UPDATE`, ghi OrderStatusHistory nguyên tử; AuditLog/Customer Notification được ghi sau transaction để lỗi thông báo không rollback nghiệp vụ.
- Đã bổ sung validation cho DeliveryFailure/Cancel và mở rộng HTTP E2E để kiểm tra confirm → ship → 3 lần giao thất bại → cancel/hoàn kho, deliver/thống kê và COD payment/idempotency.
- **Trạng thái hiện tại:** code đã được commit trên nhánh feature; chưa chạy kiểm thử sau triển khai. Cần chạy `npm run test:admin-order` trên Development DB trước khi kết luận PASS. Chưa thay đổi Prisma schema hoặc tạo migration.


#### Sửa lỗi sau lần chạy kiểm thử đầu tiên (22/12/2026)

- Người dùng chạy `npm run test:admin-order`: validation 4/4 PASS, HTTP E2E FAIL tại bước xác nhận giao hàng.
- Nguyên nhân 1: truy vấn khóa Order bằng raw SQL chưa lấy `total_amount`, trong khi bước DELIVERED dùng giá trị này để cộng `DAILY_REVENUE`; dẫn tới `BigInt(undefined)`.
- Nguyên nhân 2: Notification yêu cầu trường `content`, nhưng nhánh hủy sau 3 lần giao thất bại chưa truyền nội dung.
- Đã sửa `lockOrder` lấy thêm `total_amount`; bổ sung nội dung Notification cho hủy đơn và giữ lý do trong thông báo khi có.
- **Trạng thái:** đã commit sửa lỗi `e61ab28`; cần đồng bộ và chạy lại `npm run test:admin-order`. Chưa kết luận E2E PASS.


#### Sửa lỗi Notification khi giao hàng thành công (22/12/2026)

- Người dùng chạy lại `npm run test:admin-order`: **5/5 tests PASS**, 0 FAIL. Tuy nhiên log vẫn ghi nhận PrismaClientValidationError khi tạo Notification `ORDER_DELIVERED` vì thiếu trường bắt buộc `content`; lỗi post-commit được bắt và log nên không làm test thất bại.
- Nguyên nhân: luồng `deliverAdminOrder` gọi `writePostCommitEvents` mà chưa truyền nội dung thông báo; hàm ghi event trước đó không có fallback dùng chung.
- Đã cập nhật `writePostCommitEvents` để tự tạo nội dung mặc định từ OrderCode và trạng thái mới nếu caller không truyền `content`. Các luồng đã có nội dung riêng tiếp tục giữ nguyên nội dung đó.
- Commit sửa lỗi: `611d7b5` (`fix(orders): provide content for delivery notification`).
- **Trạng thái:** cần pull commit mới và chạy lại `npm run test:admin-order`; chỉ xác nhận hoàn tất khi test PASS và không còn log lỗi Notification. Không thay đổi schema/migration; chưa merge vào `main`.


#### Xác nhận Admin Order Lifecycle sau sửa lỗi Notification (22/12/2026)

- Người dùng đã pull các commit sửa lỗi và chạy lại `npm run test:admin-order` trên Development DB.
- **Kết quả cuối cùng: 5/5 tests PASS, 0 FAIL, 0 skipped; không còn log lỗi Notification.** Bốn validation tests và một HTTP E2E tổng hợp đều thành công.
- HTTP E2E xác nhận Admin Reject/hoàn kho và Coupon; Confirm → Ship → ghi nhận tối đa ba lần giao thất bại → Cancel/hoàn kho; Deliver/cập nhật DAILY_REVENUE và DAILY_PRODUCT_SALES; xác nhận COD sau DELIVERED và từ chối xác nhận thanh toán lần hai.
- Commit sửa fallback Notification là `611d7b5`; cập nhật tiến độ này ghi nhận kết quả xác nhận sau sửa lỗi.
- **Trạng thái:** Admin Order Lifecycle đã PASS bộ kiểm thử hiện có trên Development DB. Nhánh vẫn là `feature/admin-order-lifecycle`; chưa merge vào `main`. Chưa có thay đổi schema/migration.

### Kiểm thử tích hợp Order – chuẩn bị

- Tạo nhánh kiểm thử tạm `test/order-lifecycle-integration` từ `feature/customer-checkout`, giữ nguyên PR #14 Draft và hai nhánh tính năng gốc.
- Đồng bộ các file Admin Order Lifecycle đã kiểm thử từ `feature/admin-order-lifecycle` vào nhánh tích hợp để chạy Customer Checkout, Customer Order và Admin Order trên cùng một codebase.
- Đây là nhánh kiểm thử, không phải nhánh phát hành; không thay đổi `main` và không merge PR #14.
- **Trạng thái:** đang chuẩn bị tác vụ regression có Development Guard; chưa chạy trên Development DB.


#### Hoàn tất chuẩn bị bộ kiểm thử Order Regression (22/12/2026)

- Nhánh `test/order-lifecycle-integration` đã được ghép các file Customer Checkout/Customer Order từ nhánh checkout và Admin Order Lifecycle đã kiểm thử; giữ nguyên các nhánh tính năng gốc và PR #14 Draft.
- Đã thêm Development Guard task `npm run test:order-regression`.
- Task chạy tuần tự (`--test-concurrency=1`) các validation test Admin/Customer và ba HTTP E2E: checkout tạo đơn/idempotency/trừ kho, Customer đọc/hủy đơn/hoàn kho, Admin reject/confirm/ship/delivery failure/cancel/deliver/thống kê/COD.
- Tổng số dự kiến theo test hiện tại: 13 tests (10 validation + 3 HTTP E2E). Kết quả chưa được xác nhận; phải chạy trên Development DB qua Development Guard.
- Không thêm migration/schema. Task chỉ dùng Development Guard; không được chạy trực tiếp bằng `node --test` hoặc nhắm vào DB chính thức.
- **Lệnh kiểm thử:** `npm run test:order-regression` trong thư mục `backend` trên nhánh `test/order-lifecycle-integration`.
- PR thử nghiệm #15 không còn cần thiết vì đã đồng bộ trực tiếp các file cần thiết vào nhánh tích hợp; PR #15 được đóng, không ảnh hưởng PR #14 hoặc `main`.


#### Kết quả Order Regression tích hợp – 22/12/2026

- Người dùng đã chạy `npm run test:order-regression` trên nhánh `test/order-lifecycle-integration` qua Development Guard.
- **Kết quả: PASS 13/13, FAIL 0, CANCELLED 0, SKIPPED 0, TODO 0; thời gian 3.843 giây.**
- Validation: Admin Order 4/4; Customer Checkout 4/4; Customer Order 2/2.
- HTTP E2E: Admin Order 1/1; Customer Checkout 1/1; Customer Order 1/1.
- Các luồng đã xác nhận: checkout tạo đơn và trừ kho; customer API kiểm tra quyền sở hữu và hủy đơn pending hoàn kho nguyên tử; admin reject hoàn kho và ghi inventory/order history nguyên tử.
- **Phạm vi Admin Order E2E:** dù Node hiển thị một test case Admin E2E, test này bao gồm cả reject/hoàn kho, confirm → ship → ghi nhận 3 lần giao thất bại → cancel/hoàn kho, và deliver → cập nhật DAILY_REVENUE/DAILY_PRODUCT_SALES → xác nhận COD → chặn xác nhận thanh toán trùng. Các nhánh này đều nằm trong test case đã PASS.
- Không thay đổi `main`, không merge PR #14.

#### Xác nhận Order concurrency và Checkout idempotency concurrency – 22/12/2026

- Người dùng đã cập nhật nhánh tích hợp và chạy lại `npm run test:order-regression`: **13/13 PASS**, không có FAIL/CANCELLED/SKIPPED/TODO.
- Bốn tình huống Order concurrency đã được kiểm thử: hai Admin reject cùng Order chỉ hoàn kho một lần; hai Admin confirm chỉ ghi một lần chuyển trạng thái; hai Customer cancel chỉ hoàn kho một lần; hai Admin xác nhận COD đồng thời chỉ tạo một CODPayment.
- HTTP E2E Checkout đã được mở rộng để gửi đồng thời hai request cùng Customer, Idempotency-Key và payload. Kết quả kỳ vọng và được kiểm tra: một response 201, một response 200; cả hai cùng Order ID; chỉ có một Order, stock chỉ giảm một lần và chỉ có một InventoryAdjustment `ORDER_CREATED`.
- **Kết quả:** do người dùng xác nhận bộ Order Regression 13/13 PASS sau khi đồng bộ nhánh có thay đổi này, Checkout idempotency concurrency được ghi nhận PASS trong HTTP E2E hiện có (không làm tăng số lượng test case vì mở rộng test hiện hữu).
- Phạm vi chưa bao phủ: tranh chấp tồn kho giữa nhiều Customer khác nhau và tranh chấp Coupon có usage limit khi nhiều Checkout diễn ra đồng thời. Đây là các kiểm thử tiếp theo; không suy diễn rằng 13/13 đã bao phủ chúng.
- Không thay đổi schema/migration; không cập nhật `main`, không merge PR #14.

- [x] Kiểm thử tranh chấp tồn kho giữa hai Customer khác nhau: hai Checkout đồng thời cùng mua đơn vị hàng cuối của một Variant phải có đúng một Order thành công (201), request còn lại bị từ chối (409), tồn kho về 0 và chỉ ghi một InventoryAdjustment. **PASS** trong HTTP E2E Checkout; đã chạy qua `npm run test:order-regression`.

- [x] Kiểm thử tranh chấp Coupon: hai Customer Checkout đồng thời với cùng Coupon có `usageLimit = 1` chỉ có một Order thành công (201), request còn lại bị từ chối (422), `usedCount = 1` và chỉ ghi nhận một InventoryAdjustment cho Order thành công. **PASS** trong HTTP E2E Checkout; đã chạy qua `npm run test:order-regression`.

### Bổ sung kiểm thử Admin Delivery Failure concurrency (22/12/2026)

- Mở rộng HTTP E2E Admin Order trên nhánh `test/order-lifecycle-integration`: sau khi ghi nhận hai lần giao thất bại tuần tự, gửi đồng thời hai request Admin để ghi nhận lần thứ ba.
- Kỳ vọng: đúng một request trả `201`, request còn lại trả `409`; response thành công báo `failureCount = 3`; database có đúng ba bản ghi `DeliveryFailure`; request thứ tư tiếp tục bị từ chối `409`.
- Mục đích: xác minh `SELECT ... FOR UPDATE` trên Order ngăn hai request đồng thời vượt giới hạn ba lần giao thất bại và giữ điều kiện hủy đơn chỉ sau đúng ba lần.
- Commit kiểm thử: `63f0239` (`test(orders): cover concurrent third delivery failure`).
- **Trạng thái:** mới bổ sung test, chưa chạy trên Development DB. Chưa đánh dấu PASS; cần chạy `npm run test:order-regression` qua Development Guard.

#### Kết quả Order Regression sau bổ sung Delivery Failure concurrency – 22/12/2026

- Người dùng đã chạy `npm run test:order-regression` trên Development DB qua Development Guard sau commit `63f0239`.
- **Kết quả: PASS 13/13, FAIL 0, CANCELLED 0, SKIPPED 0, TODO 0; thời gian 4.190 giây.**
- HTTP E2E Admin Order PASS bao gồm reject/hoàn kho, confirm đồng thời, ship, hai request đồng thời tranh lần giao thất bại thứ ba (201/409), xác nhận đúng ba bản ghi DeliveryFailure, từ chối lần thứ tư, cancel/hoàn kho, deliver/thống kê và xác nhận COD đồng thời.
- HTTP E2E Checkout PASS bao gồm idempotency cùng key, tranh chấp tồn kho giữa hai Customer cho đơn vị cuối (201/409), và tranh chấp Coupon usageLimit=1 (201/422, usedCount=1). Các tình huống concurrency nằm bên trong test E2E tổng hợp nên không làm tăng tổng số test case.
- **Kết luận:** ba luồng concurrency mới được xác nhận: Admin DeliveryFailure giới hạn ba lần; Customer checkout tranh tồn kho cuối; Customer checkout tranh lượt Coupon cuối. Không còn mục nào trong ba tình huống trên ở trạng thái chờ xác nhận.
- Không thay đổi schema/migration; không cập nhật `main`, không merge PR #14 hoặc nhánh tích hợp.


### Rà soát API Design với Order implementation – 22/12/2026

- Đã đối chiếu `docs/design/api-design.md` với code trên nhánh `test/order-lifecycle-integration`: Customer Checkout/Create Order, Customer Order read/cancel, Admin Order state lifecycle và các HTTP E2E liên quan.
- Đã cập nhật API Design để phản ánh đúng hợp đồng JSON đang chạy:
  - Các trường tiền Order dùng Prisma BigInt được serialize thành chuỗi số nguyên thập phân; ví dụ `subtotal`, `discountAmount`, `shippingFee`, `totalAmount` và `lineTotal`.
  - POST `/orders` trả HTTP 201 khi tạo mới, HTTP 200 khi replay cùng Idempotency-Key/requestHash; replay không tạo Order/trừ kho lần nữa.
  - Customer Order status history trả `changedByRole`, `changedByName`, không trả `changedByAccountId`.
  - Đồng bộ mã lỗi Checkout thực tế: `INSUFFICIENT_STOCK` là HTTP 409; Address/Variant không tồn tại trả 404; Coupon không đạt minOrderAmount dùng `COUPON_MINIMUM_NOT_MET`.
- Đã xác nhận các API Customer Order GET list/detail/status-history và POST cancel, cùng các Admin Order POST confirm/reject/ship/deliver/delivery-failures/cancel/confirm-payment có route trên nhánh tích hợp.
- **Khoảng trống còn lại:** API Design đã đặc tả GET `/admin/orders` và GET `/admin/orders/:orderId`, nhưng Admin Order routes hiện chưa triển khai hai endpoint đọc này. Bộ Order Regression 13/13 không bao phủ Admin Order list/detail. Cần triển khai và bổ sung HTTP E2E cho hai API này trước khi xem Admin Order module hoàn tất.
- Thay đổi tài liệu không ảnh hưởng schema/migration hoặc nghiệp vụ; chỉ cập nhật nhánh kiểm thử `test/order-lifecycle-integration`, không cập nhật `main`, không merge PR #14 hoặc nhánh tích hợp.


### Triển khai Admin Order List/Detail APIs – 22/12/2026

- Đã xác minh khoảng trống từ audit trước: `admin-order.routes.js` chưa có hai route GET, trong khi API Design đã đặc tả.
- Đã bổ sung:
  - `GET /api/v1/admin/orders`: phân trang; tìm theo OrderCode, tên/email/số điện thoại Customer; lọc status/paymentStatus/date range; sắp xếp theo createdAt/totalAmount/orderCode.
  - `GET /api/v1/admin/orders/:orderId`: trả snapshot đơn hàng, Customer identity tối thiểu, OrderItems, địa chỉ nhận hàng, Coupon snapshot, COD payment, StatusHistory và DeliveryFailure.
- Đã thêm Zod validation cho query: default page=1/limit=10/sortBy=createdAt/sortOrder=desc; limit tối đa 50; dateFrom không sau dateTo; strict unknown-field rejection.
- Serialization các trường tiền BigInt ở list/detail thành chuỗi thập phân; query chỉ select thông tin Customer cần hiển thị, không lấy passwordHash/session; detail dùng snapshot Order thay vì dữ liệu Product hiện tại.
- Đã thêm HTTP E2E vào test Admin Order hiện hữu: kiểm tra 401 Guest, 403 Customer, 400 query/orderId không hợp lệ, 404 Order không tồn tại, lọc keyword, pagination, Customer identity, snapshot, BigInt serialization và không lộ passwordHash.
- Đã bổ sung validation unit test cho query filters. `test:order-regression` đã có sẵn hai test file Admin Order validation + HTTP E2E nên không cần thay đổi Development Guard runner.
- Các commit code/test/docs được tạo trực tiếp trên `test/order-lifecycle-integration`; không sửa `main`, không merge PR #14 hoặc các nhánh tính năng. Không thay đổi Prisma schema/migration.
- **Trạng thái kiểm thử:** code và test đã được commit nhưng chưa chạy trên Development DB. Cần đồng bộ nhánh tích hợp và chạy `npm run test:order-regression` qua Development Guard; chỉ ghi nhận PASS sau khi có output thực tế.


#### Điều chỉnh sau lần chạy regression đầu tiên

- Regression lần đầu đạt 13/14. E2E báo 400 thực tế nhưng test mong 422 ở query status không hợp lệ.
- Đã kiểm tra `validateQuery` và `validateParams`: middleware hiện tại quy định lỗi query/route params trả HTTP 400 (`BAD_REQUEST`); 422 chỉ áp dụng cho một số lỗi quy tắc dữ liệu body. Giữ nguyên middleware chung để tránh thay đổi hành vi các API khác.
- Đã sửa kỳ vọng E2E cho query sai và orderId sai định dạng thành 400; cập nhật API Design tương ứng. Chưa ghi nhận regression PASS cho đến khi chạy lại trên Development DB.

- Sau lần chạy 13/14, rà soát lại assertion còn sót tại `admin-order.http.e2e.test.js`: trường hợp `orderId` sai định dạng vẫn mong 422. Đã sửa thành 400, thống nhất với `validateParams`; commit `22aa922`. Cần chạy lại `npm run test:order-regression` để xác nhận kết quả cuối cùng.


#### Xác nhận Order Regression sau khi bổ sung Admin Order List/Detail – 22/12/2026

- Người dùng đã chạy lại `npm run test:order-regression` trên nhánh `test/order-lifecycle-integration` qua Development Guard sau khi đồng bộ các commit sửa kỳ vọng HTTP 400.
- **Kết quả xác nhận: PASS 14/14 tests, FAIL 0, CANCELLED 0, SKIPPED 0, TODO 0; thời gian 4.077 giây.**
- 11 validation tests PASS, bao gồm Admin Order params/reject/delivery-failure/cancel/list query, Customer Checkout và Customer Order.
- 3 HTTP E2E PASS: Admin Order (bao gồm list/detail, phân quyền, lọc/phân trang, snapshot và serialization; cùng lifecycle/reject/hoàn kho), Customer Checkout và Customer Order.
- Đã xác nhận các assertion invalid query và invalid orderId trả HTTP 400 theo `validateQuery`/`validateParams`; không thay đổi middleware dùng chung.
- **Kết luận:** Admin Order List/Detail đã có kiểm thử HTTP E2E PASS; bộ Order Regression hiện tại đạt 14/14. Đây là kiểm thử tích hợp trên Dev DB, chưa thay thế full backend regression hoặc kiểm thử frontend/system integration.
- Không thay đổi Prisma schema/migration; không cập nhật `main`, không merge PR #14 hoặc nhánh tích hợp.
