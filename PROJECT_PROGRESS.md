### 2026-12-24 – V2 Giai đoạn 3: nền thiết kế (nhánh `feat/v2-design-foundation`)

- Nhóm chọn phương án A. Cài Tailwind CSS 4 và 18 component shadcn/ui; gỡ gói `bootstrap`.
- Màu, cỡ chữ và bo góc nằm trong một file: `frontend/src/styles/theme.css`.
- Thêm `StoreLayout`, `AdminLayout` và component dùng chung: `ProductCard`, `PriceText`, `EmptyState`, `ErrorState`, `Skeletons`, thông báo góc màn hình (Sonner).
- Mọi trang có trạng thái tải, trống và lỗi kèm nút thử lại. Không đổi API backend, route hay phân quyền.
- CSS cũ nằm trong lớp `legacy` (`legacy-bootstrap.css`, `App.css`, `store-theme.css`), xóa dần ở Giai đoạn 4 và 5.
- Kiểm tra: lint và build PASS; đã mở 18 màn hình ở 375, 768 và 1280px, không trang nào cuộn ngang. Ảnh: `docs/screenshots/`.
- **Giới hạn:** API công khai không trả số lượng tồn, nên `ProductCard` chưa hiện được "Chỉ còn N" ở cửa hàng; "Hết hàng" chỉ hiện khi sản phẩm không còn size nào đang bán.

### 2026-12-24 – V2 Giai đoạn 0: baseline và mở rộng phạm vi (nhánh `chore/v2-baseline`)

**Baseline trên code của `main` (`a67f0cd`), Development DB, WSL2:**

| Kiểm tra | Kết quả |
|---|---|
| Frontend `npm run lint` | PASS |
| Frontend `npm run build` | PASS |
| Backend `npm run test:backend` | **FAIL** – dừng ở nhóm thứ hai (`test:catalog`) |
| Chạy riêng từng nhóm trong 16 nhóm | 14/16 nhóm PASS, 149/151 test PASS |

- Hai test fail là Catalog Admin HTTP E2E và Auth HTTP E2E. Cả hai dừng vì máy chạy chưa đặt biến `NNKB_E2E_ADMIN_PASSWORD`; chưa có bằng chứng lỗi code. Cần người có mật khẩu Admin dev đặt biến rồi chạy lại.
- Prisma Client dùng khi test được sinh từ schema của nhánh `wip/local-before-v2` (dư trường `Product.unit`), vì `prisma:dev:generate` cần người gõ xác nhận trong terminal.
- `test:admin-product` để lại một tài khoản Customer test trong DB sau khi chạy; đã xóa tay.

**Tài liệu:** thêm phạm vi v2 ở mục 3.1 và 3.2, hai phương án giao diện ở mục 2.1, tạo `frontend/STYLE_NOTES.md`. Không thay đổi code, API hoặc schema.

**Việc cần nhóm xử lý trước Giai đoạn 1:**
- **Development DB đi trước `main`:** DB đã áp dụng migration `20261224130000_product_unit`, file này chỉ có trên `wip/local-before-v2`. Nếu tạo migration mới từ `main`, Prisma sẽ báo lệch và có thể đòi reset DB. Nên merge phần `unit` vào `main` trước.
- **Tài liệu yêu cầu còn mâu thuẫn với phạm vi v2** (chưa sửa): FR-NOTIF-01, ADM-AC-59, CUS-AC-62, các đoạn về thanh toán trực tuyến, Email và thời gian thực trong `docs/requirements.md` và `docs/use-case.md`.

### 2026-12-24 – Tài liệu: bổ sung hướng dẫn cài đặt môi trường cho thành viên mới

- Tạo `SETUP_GUIDE.md` hướng dẫn Windows/PowerShell từ cài công cụ, clone Private Repository, khởi tạo PostgreSQL 17 + pgvector, cấu hình Development Database/shadow database, cài Backend/AI Service/Frontend đến chạy và kiểm tra toàn hệ thống.
- Làm rõ sự khác nhau giữa PostgreSQL bootstrap account trong Docker local và role ứng dụng `nnkb_dev_user`; hướng dẫn tạo role không có SUPERUSER/CREATEDB/CREATEROLE, tạo extension pgvector trước migration và xác nhận danh tính DB theo guard hiện có.
- Bổ sung hướng dẫn tạo Admin đầu tiên, đồng bộ internal key giữa Backend và AI Service, cập nhật code từ main, bảo vệ file env và tránh các thao tác reset/xóa Docker volume không an toàn.
- Liên kết tài liệu mới từ README. Đây là thay đổi tài liệu; chưa chạy cài đặt clean-room trên một máy Windows thứ hai để nghiệm chứng toàn bộ quy trình.

### 2026-12-24 – Backend: đồng bộ test mặc định Audit Logs

- Cập nhật hai object kỳ vọng trong `backend/src/modules/audit-logs/audit-log.validation.test.js` để bao gồm `format: 'xlsx'`, đúng với giá trị mặc định của `auditLogQuerySchema`.
- Không thay đổi schema, controller, API contract hoặc logic export; đây là sửa sai lệch trong test expectation.
- Đã tạo nhánh `fix/audit-log-validation-test` từ `main`. Chưa chạy được bộ test trên môi trường Windows/PostgreSQL của dự án trong phiên này; cần pull nhánh và chạy `node --test src/modules/audit-logs/audit-log.validation.test.js` cùng `npm run test:audit-logs` tại máy phát triển.

### 2026-12-24 – Frontend: tối ưu tải JavaScript theo trang

- Chuyển `CustomerAccountPage` và `CheckoutPage` từ static import sang `React.lazy()`; hai module chỉ được tải khi người dùng mở đúng route.
- Bổ sung `Suspense` với trạng thái chờ tải trang riêng, không dùng nhầm thông báo kiểm tra phiên đăng nhập.
- Gỡ `bootstrap.bundle.min.js` khỏi entrypoint vì đã rà soát các module App, Customer Account và Checkout: không có tham chiếu API Bootstrap JS hoặc thuộc tính `data-bs-*`; tiếp tục giữ nguyên Bootstrap CSS.
- Không đổi URL, route, phân quyền, API, nghiệp vụ, giao diện chính hoặc dữ liệu.
- Kết quả baseline trước thay đổi (máy người dùng, 24/12/2026): `npm ci`, `npm run lint`, `npm run build` đều PASS; JS bundle 573.48 kB (gzip 153.13 kB), Vite cảnh báo chunk vượt 500 kB.
- Sau thay đổi: đã ghi trực tiếp lên `main`; cần chạy lại `npm run lint` và `npm run build` trên máy local để xác nhận kích thước chunk và kiểm tra tải route. Chưa tuyên bố mức giảm bundle trước khi có kết quả build mới.



### Giai đoạn 5 – Điều chỉnh bộ lọc kho và chuẩn hóa nhập tiền (23/12/2026)

- Trang Admin Inventory khi bật bộ lọc “Sắp hết” chỉ lấy biến thể có tồn kho từ 1 đến 4 (stockQuantity > 0 và < 5); biến thể tồn kho 0 thuộc bộ lọc “Hết hàng”, không bị tính trùng vào “Sắp hết”. Điều kiện được áp dụng ở truy vấn Backend trước khi đếm và phân trang.
- Bổ sung HTTP E2E kiểm tra các biên tồn kho 0, 1, 2, 4, 5 và 20.
- Chuẩn hóa các ô nhập tiền trên Admin Product, Coupon và Settings theo bội số 1.000 VND bằng bước nhập 1000 và kiểm tra trước khi gửi; trường giảm giá theo phần trăm vẫn dùng bước 1%.
- Không thay đổi schema, migration, API payload hoặc giá trị tiền đã lưu; cần chạy npm run test:admin-inventory, kiểm tra lint/build và xác nhận thao tác trên trình duyệt local.
### Giai đoạn 5 – Hoàn thiện xuất dữ liệu JSON/XML và giải thích cấu trúc dữ liệu (23/12/2026)

- Đối chiếu lại `admin-product-import.controller.js`, `admin-product-import.service.js`, `product-data-format.js`, `xlsx-stream.js` và API Design: Backend vốn đã có parser Import XLSX/JSON/XML và exporter XLSX/JSON/XML; thiếu sót là giao diện chỉ cố định format XLSX.
- Bổ sung lựa chọn định dạng xuất XLSX/JSON/XML tại trang Admin Products; giữ nguyên bộ lọc, thứ tự sắp xếp, giới hạn 5.000 sản phẩm và xác thực Admin hiện có.
- Làm rõ mapping cột A–M của file XLSX và cấu trúc JSON/XML trong phần giải thích gửi người dùng. Import vẫn giới hạn 10 MB/5.000 bản ghi; ProductCode/status/stock từ file chỉ tham khảo, sản phẩm/biến thể nhập mới ACTIVE và tồn kho 0.
- Không thay đổi schema, migration, hoặc chính sách xóa dữ liệu sản phẩm có lịch sử đơn hàng/kho.

### Giai đoạn 5 – Khắc phục giới hạn quản trị sản phẩm và cài đặt (23/12/2026)

- Đối chiếu `docs/backend-acceptance-traceability.md`, `docs/design/api-design.md`, `docs/design/data-model.md` và mã nguồn. Xác nhận hai giới hạn Admin: thiếu thao tác thêm/xóa ProductVariant sau khi tạo Product và thiếu thao tác xóa cấu hình `shipping_fee`.
- Bổ sung API Admin tạo Variant (size uppercase, stock khởi tạo 0, tối đa 20 biến thể) và xóa Variant có điều kiện. Backend khóa Product/Variant trong transaction; không xóa biến thể cuối cùng, biến thể còn tồn kho hoặc có tham chiếu OrderItem/CartItem/InventoryAdjustment. Biến thể có lịch sử phải chuyển INACTIVE để bảo toàn dữ liệu. Ghi AuditLog cho thao tác tạo/xóa.
- Bổ sung `DELETE /api/v1/admin/settings/shipping-fee` có ADMIN + CSRF, advisory lock, xóa cấu hình và ghi AuditLog; phí vận chuyển snapshot của đơn hàng đã tạo không thay đổi. Xóa khi chưa có cấu hình là idempotent.
- Nối hai chức năng vào Admin Product editor và Admin Settings. Không thay đổi Prisma schema/migration hoặc hợp đồng Checkout/Order hiện có.
- Đã bổ sung validation tests cho tạo Variant. Cần chạy `npm run test:admin-product`, `npm run test:admin-settings`, `npm run test:backend`, lint/build và browser QA trên local trước khi nghiệm thu. Chưa có kết quả chạy local tại thời điểm commit.

# TIẾN ĐỘ DỰ ÁN – NNKB FOOTBALL SHOP
### Frontend – Khắc phục lỗi khởi tạo AuthProvider (23/12/2026)

- Sửa named import bị thiếu `getCurrentAccount` trong `frontend/src/App.jsx`. Hàm đã được export sẵn từ `frontend/src/services/api.js` và dùng endpoint `GET /v1/auth/me`; lỗi chỉ nằm ở import phía Frontend.
- Không thay đổi logic xác thực, session, CSRF, API contract, Backend hoặc Database.
- Đã đối chiếu import với export nguồn; chưa chạy lint/build hoặc browser QA tại máy local.


## 1. Thông tin dự án

- **Tên dự án:** Website quản lý và kinh doanh áo bóng đá tích hợp AI
- **Mã dự án:** NNKB-Football-Shop
- **Loại dự án:** Website thương mại điện tử
- **Số lượng thành viên:** 3
- **Trạng thái hiện tại:** Giai đoạn 1, 2 và 3 đã hoàn thành. Backend Full Regression ngày 23/12/2026: 16/16 nhóm, 147/147 tests PASS; Development DB: 6 migrations, schema up to date; Gitleaks 8.30.1 quét 823 commits với `--all` và báo `no leaks found`. NFR-AC-07 đã có bằng chứng scan lịch sử Git PASS. Giai đoạn 4 đã đạt các checkpoint Backend đã liệt kê; các giới hạn/deferred thuộc Giai đoạn 5/7/8 vẫn được giữ riêng trong `docs/backend-acceptance-traceability.md`.
- **Giai đoạn hiện tại:** Giai đoạn 4 – Các checkpoint Backend cuối đã đạt: Full Regression 147/147, Development DB up to date và Git history secret scan không phát hiện leak. Chuyển sang bước tổng kết/nghiệm thu Giai đoạn 4; Giai đoạn 5 – Frontend tiếp tục độc lập và chưa xem là hoàn thành.

## 2. Công nghệ đã thống nhất

| Thành phần | Công nghệ |
|---|---|
| Giao diện người dùng | React + Vite + Tailwind CSS 4 + shadcn/ui (từ v2, xem mục 2.1) |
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

### 2.1. Phương án giao diện v2 – ĐÃ CHỌN PHƯƠNG ÁN A

**Trạng thái: đã chọn phương án A (Tailwind CSS + shadcn/ui) ngày 24/12/2026.**

| | Phương án A: Tailwind CSS + shadcn/ui | Phương án B: giữ Bootstrap 5 + theme CSS riêng |
|---|---|---|
| Thay đổi công nghệ | Có; phải sửa bảng mục 2 và cả nhóm đồng ý | Không |
| Cách làm | Cài Tailwind, thêm các component shadcn/ui cần dùng, viết lại giao diện từng trang | Viết `frontend/src/styles/store-theme.css` ghi đè biến màu, bo góc, bóng, khoảng cách |
| Điểm mạnh | Có sẵn hộp thoại, menu, tìm kiếm, bảng với hỗ trợ bàn phím; giao diện đồng nhất | Ít rủi ro, làm nhanh, không thêm thư viện UI |
| Điểm yếu | Khối lượng lớn; trong lúc chuyển đổi, class của Bootstrap và Tailwind có thể xung đột; cả nhóm phải học cách dùng mới | Phải tự viết hành vi bàn phím cho hộp thoại, menu, gợi ý tìm kiếm |
| Phần dùng lại được | Bố cục và nội dung trang | Theme nền sáng cho mọi trang đã có trên nhánh `wip/local-before-v2` |

- **Đề xuất ban đầu:** phương án B, vì không đổi công nghệ và đã có sẵn phần lớn theme.
- **Quyết định của nhóm:** phương án A, 24/12/2026. Người đồng ý: _(ba thành viên tự ghi tên)_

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

**Phạm vi mở rộng v2 (bổ sung 24/12/2026, chưa triển khai):**
- Chuyển khoản qua mã VietQR, Admin xác nhận thủ công đã nhận tiền. Không kết nối cổng thanh toán.
- Tra cứu đơn hàng không cần đăng nhập (mã đơn và số điện thoại).
- Danh sách sản phẩm yêu thích của Customer.
- Gợi ý khi gõ tìm kiếm.
- Bảng size và gợi ý size theo chiều cao, cân nặng.
- Thông báo thời gian thực qua SSE.
- Email xác nhận đơn hàng; môi trường dev dùng Ethereal, không gửi tới hộp thư thật.
- In hóa đơn (Customer) và phiếu giao hàng (Admin).
- Lịch sử đăng nhập và quản lý phiên Admin.
- Gợi ý mua kèm trên trang sản phẩm.

### 3.2. Các chức năng không thực hiện trong phiên bản MVP

- Tích hợp cổng thanh toán trực tuyến thực tế, gồm VNPay và MoMo. Chuyển khoản VietQR có Admin xác nhận thủ công **thuộc** phạm vi v2 (mục 3.1).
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

**Trạng thái:** Các module Backend nghiệp vụ chính đã triển khai; Full Regression mới nhất 16/16 nhóm, 147/147 tests PASS theo kết quả người dùng xác nhận ngày 23/12/2026. Đang xử lý các mục OPEN/PARTIAL của ma trận `docs/backend-acceptance-traceability.md`; không dùng trạng thái Frontend để đánh giá Giai đoạn 4.

| Bước | Nội dung | Trạng thái |
|---|---|---|
| 4.1 | Thiết lập Prisma Schema, SQL migrations và cấu trúc dữ liệu Backend | Hoàn thành phần triển khai nền tảng; tiếp tục kiểm thử khi phát triển module |
| 4.2 | Tích hợp AI Visual Search giữa Backend, AI Service và pgvector | Đã triển khai và chạy thử API thành công trong môi trường phát triển |
| 4.3 | Cấu hình express-session với PostgreSQL session store | Hoàn thành và đã kiểm tra lưu Session, cookie và khôi phục Session sau khi tải lại trang |
| 4.4 | Xây dựng Auth Module và Admin Profile theo API Design | Đã triển khai; `npm run test:auth` PASS 9/9 tests, gồm Customer lifecycle, đổi mật khẩu/thu hồi Session, Customer LOCKED, Admin Profile/AuditLog, single Admin session và hai request đăng nhập Admin thực sự đồng thời (chỉ một session còn hiệu lực) |
| 4.5 | Xây dựng Catalog dependency APIs (Category, Team, Season) | Đã triển khai public GET và Admin endpoints, schema/migrations, backfill; unit/DB integration và HTTP E2E đều PASS (Catalog suite 17/17 tests) |
| 4.6 | Xây dựng Public Product API và Admin Product API | Đã triển khai; các kiểm tra thủ công P1 Public Product API đã PASS; Admin Product API đã được triển khai |
| 4.7 | Lưu trữ ảnh sản phẩm, CLIP embedding lifecycle và P3.4 Admin Product Image API | Đã triển khai; unit/integration tests và HTTP E2E P3.4 đã PASS; Dev DB schema/migrations đã đồng bộ |
| 4.8 | Admin Product Stock/Status và Admin Inventory Read APIs | Stock/Status đã merge qua PR #11; Inventory list/adjustment history đã merge qua PR #12 sau khi `npm run test:admin-inventory` PASS 4/4 trên Dev DB |
| 4.9 | Admin Customer Management APIs | Đã triển khai list/detail/order history/lock-unlock; `npm run test:admin-customer` PASS 5/5 trên Dev DB |
| 4.10 | Admin Dashboard API | Read API và tích hợp Checkout/Order Lifecycle writers đã PASS trong Full Regression: Dashboard 5/5, Checkout 7/7, Admin Order 6/6 |
| 4.11 | Customer Cart, Checkout, Order Lifecycle, Inventory, COD và Coupon | Đã triển khai; Checkout E2E xác nhận idempotency, 3 Customer cạnh tranh tồn kho giới hạn, coupon tranh lượt cuối và replay không tiêu thụ lượt trùng; Checkout 7/7, Order 7/7, Cart 5/5 PASS trong Full Regression |
| 4.12 | Customer Account, Profile, Address và Admin Customer Management | Đã triển khai; Auth 9/9 (bao gồm hai Admin login đồng thời, chỉ một session còn hiệu lực), Customer Profile 7/7 và Admin Customer 5/5 PASS trong Full Regression |
| 4.13 | Admin/Customer Notification APIs và event producers | API CRUD/list/filter/read/delete, event retry/idempotency, Admin operational/security alerts và overdue-order scheduler đã được kiểm thử; Notifications 20/20 PASS trong Full Regression |
| 4.14 | AuditLog API, immutable history và XLSX export | Đã triển khai; retry writer, immutable history, lọc/phân trang và XLSX export; Audit Logs 4/4 PASS trong Full Regression |
| 4.15 | Admin Settings, shipping fee và low-stock threshold | Đã triển khai; AuditLog post-commit và cập nhật shipping fee/low-stock threshold; Admin Settings 3/3 PASS trong Full Regression |
| 4.16 | Product Create/Update/Status/Stock, Bulk Delete/Copy, Import/Export | Đã triển khai; AuditLog post-commit, cảnh báo tồn kho, bulk delete/copy và Import/Export XLSX/JSON/XML; Admin Product 36/36 PASS trong Full Regression |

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
- Các luồng Customer LOCKED, đổi mật khẩu, Admin Profile/AuditLog, đăng nhập Admin thứ hai thu hồi Session trước và hai request đăng nhập Admin thực sự đồng thời đã được kiểm tra trong Auth HTTP E2E. Hai request concurrent đều trả đăng nhập thành công, sau đó xác nhận đúng một session còn hiệu lực và session còn lại bị thu hồi.
- Kiểm thử hai request đăng nhập Admin thực sự đồng thời đã được xác nhận trong Auth HTTP E2E. Các kiểm thử tích hợp/bảo mật/concurrency xuyên toàn bộ Frontend–Backend–AI vẫn thuộc Giai đoạn 7; không phải khoảng trống của riêng Backend Giai đoạn 4.
- Các module Inventory, Order, COD, Coupon, Customer Management, Dashboard, Notification và AuditLog đã được triển khai và có HTTP E2E/validation coverage trong Full Regression 145/145. Kiểm thử chuyên sâu xuyên Frontend–Backend–AI và kiểm thử bảo mật/concurrency toàn hệ thống được tiếp tục ở Giai đoạn 7.
- Giai đoạn 5 – Frontend đã khởi động độc lập; phần Admin Login/Product Workspace được theo dõi ở Giai đoạn 5 và không làm thay đổi phạm vi nghiệm thu Backend Giai đoạn 4. Giai đoạn 6 có một phần nền tảng AI (CLIP, embedding và lifecycle) được triển khai song song trong Giai đoạn 4; chất lượng threshold và kiểm thử AI tổng thể vẫn cần tiếp tục.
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


### Bổ sung kiểm thử Checkout concurrency vào nhánh Customer Checkout (22/12/2026)

- Đã đưa các tình huống kiểm thử concurrency từ nhánh tích hợp vào HTTP E2E của nhánh `feature/customer-checkout`, để PR #14 có thể được kiểm chứng độc lập mà không phụ thuộc nhánh Admin Order Lifecycle.
- Bổ sung hai Customer đồng thời mua đơn vị hàng cuối của cùng Variant: kỳ vọng một Checkout thành công (201), một request bị từ chối (409), tồn kho bằng 0 và chỉ có một InventoryAdjustment `ORDER_CREATED`.
- Bổ sung hai Customer đồng thời dùng cùng Coupon có `usageLimit = 1`: kỳ vọng một Checkout thành công (201), request còn lại bị từ chối với `COUPON_INVALID`, `usedCount = 1`, chỉ có một Order dùng Coupon và một InventoryAdjustment cho Order thành công.
- **Trạng thái:** mã kiểm thử đã được commit trên `feature/customer-checkout` tại `97c5b6a`; chưa xác nhận trên máy local của người dùng. Cần pull nhánh này và chạy `npm run test:customer-checkout` trong thư mục `backend` qua Development Guard trước khi đánh dấu PASS.
- Không thay đổi production logic, Prisma schema hoặc migration; PR #14 vẫn Draft và chưa merge.### Xác nhận đồng bộ và kiểm thử Checkout/Customer Order (22/12/2026)

- Local branch và remote `feature/customer-checkout` đã đồng bộ tại commit merge `79bd2e2`; GitHub compare với `main` xác nhận `ahead_by=34`, `behind_by=0`. Không có tracked changes chưa commit ở local; các file untracked cá nhân được giữ nguyên.
- Người dùng đã chạy `npm run test:customer-checkout`: **7/7 PASS**, 0 fail, 0 skipped (6 validation tests + 1 HTTP E2E). Đã kiểm tra mã E2E trên branch: HTTP E2E bao gồm concurrent requests cùng Customer/Idempotency-Key (200/201, một Order và một lần trừ kho), hai Customer tranh đơn vị tồn kho cuối (201/409), và hai Customer tranh lượt dùng Coupon cuối (201/422, usedCount=1).
- Người dùng đã chạy `npm run test:customer-order`: **7/7 PASS**, 0 fail, 0 skipped (6 validation tests + 1 HTTP E2E), bao gồm quyền sở hữu, đọc đơn hàng/lịch sử và hủy đơn, hoàn kho đúng một lần.
- Như vậy các bài kiểm thử concurrency được thực thi bên trong HTTP E2E, dù runner hiển thị một test E2E tổng hợp chứ không tách thành test case riêng.
- Không có thay đổi Prisma schema/migration trong phạm vi Checkout/Customer Order.
- PR #14 vẫn Open/Draft, chưa merge. Compare xác nhận không còn commit nào của `main` bị thiếu. GitHub fetch PR mới nhất báo mergeable=true; trạng thái mergeability có thể cập nhật trễ giữa các API.


### Triển khai Customer Cart API – 22/12/2026

- Tạo nhánh riêng `feature/customer-cart` từ `feature/customer-checkout`; không thay đổi `main`, không tác động nhánh kiểm thử `test/order-lifecycle-integration` và không merge PR #14.
- Đã bổ sung Customer Cart module:
  - `GET /api/v1/cart`: đọc Cart của Customer hiện tại; không trả stock quantity.
  - `POST /api/v1/cart/items`: thêm Variant hoặc cộng quantity nếu dòng đã tồn tại.
  - `PATCH /api/v1/cart/items/:cartItemId`: cập nhật quantity, kiểm tra ownership.
  - `DELETE /api/v1/cart/items/:cartItemId` và `DELETE /api/v1/cart`: xóa dòng hoặc toàn bộ CartItem, giữ Cart.
  - `POST /api/v1/cart/sync`: merge Guest Cart; gộp Variant trùng, chuẩn hóa thứ tự, SHA-256 requestHash, Idempotency-Key và responseSnapshot; cùng key/hash replay không merge lần hai, cùng key khác hash trả 409.
- Cart giữ dòng vượt tồn kho và trả `canCheckout`, `warningCode`, `warningMessage`; không từ chối chỉ vì quantity lớn hơn stock. Product/Variant không ACTIVE bị từ chối khi thêm thủ công hoặc được bỏ qua kèm warning khi Guest Cart sync.
- Các route yêu cầu Session CUSTOMER; mutation có CSRF. Đã thêm Zod validation, structured error handling và Development Guard task `npm run test:customer-cart`.
- Đã bổ sung 4 validation tests và 1 HTTP E2E bao phủ Guest 401, đọc Cart rỗng, add/update, cảnh báo thiếu tồn kho, sync/replay/idempotency conflict, delete item và clear Cart.
- **Trạng thái kiểm thử:** chưa chạy trên máy local/Dev DB. Chưa đánh dấu PASS; cần pull nhánh và chạy `npm run test:customer-cart` qua Development Guard. Chưa thay đổi Prisma schema/migration.


#### Xác nhận Customer Cart – 22/12/2026

- Người dùng đã chạy `npm run test:customer-cart` qua Development Guard trên nhánh `feature/customer-cart`.
- **Kết quả xác nhận: PASS 5/5 tests, FAIL 0, CANCELLED 0, SKIPPED 0, TODO 0; thời gian 1.227 giây.**
- 4 validation tests và 1 HTTP E2E PASS. HTTP E2E xác nhận Session CUSTOMER, Guest 401, đọc Cart, add/update, warning tồn kho, Guest Cart sync, replay idempotency, conflict 409, delete item và clear Cart.
- **Kết luận:** Customer Cart API foundation đã được kiểm thử HTTP E2E thành công trên Development DB. Không thay đổi Prisma schema/migration.


### Triển khai Customer Profile và Address API – 22/12/2026

- Tạo nhánh `feature/customer-profile-address` từ nhánh đã có Customer Cart; không thay đổi `main`, không merge PR #14.
- Bổ sung:
  - `GET/PATCH /api/v1/customers/me`: đọc/cập nhật fullName và phone; không expose passwordHash, email không được sửa qua endpoint này.
  - `GET/POST /api/v1/customers/me/addresses`: liệt kê/tạo địa chỉ, tối đa 5 địa chỉ/customer; địa chỉ đầu tiên tự động default.
  - `PATCH/DELETE /api/v1/customers/me/addresses/:addressId`: kiểm tra ownership; chuyển default trong transaction; khi xóa default chọn địa chỉ còn lại cũ nhất.
  - Từ chối xóa Address được Order PENDING_CONFIRMATION, CONFIRMED hoặc SHIPPING tham chiếu bằng 409 ADDRESS_IN_USE.
- Tất cả route yêu cầu Session CUSTOMER; mutation có CSRF; Zod validation và structured API error handling.
- Đã bổ sung 5 validation tests và 1 HTTP E2E kiểm tra Guest 401, profile update, không lộ passwordHash, address default, ownership, delete/default fallback và giới hạn 5 địa chỉ.
- Đã cập nhật API Design và thêm Development Guard task `npm run test:customer-profile`.
- **Trạng thái kiểm thử:** chưa chạy trên máy local/Dev DB. Chưa đánh dấu PASS; chờ người dùng pull nhánh và chạy task qua Development Guard. Không thay đổi Prisma schema/migration.


#### Sửa lỗi kiểm thử Customer Profile/Address – 22/12/2026

- Lần chạy đầu tiên của người dùng: 5/5 validation tests PASS; HTTP E2E FAIL tại bước tạo địa chỉ do Prisma yêu cầu quan hệ bắt buộc `Address.customer` nhưng payload `prisma.address.create()` chưa connect Customer.
- Đã sửa `createCustomerAddress()` bằng nested relation `customer: { connect: { id: customerId } }`, vẫn giữ transaction khóa Account, giới hạn 5 địa chỉ và quy tắc default; không sửa schema/migration.
- Commit sửa lỗi: `0b307db` (`fix(customers): connect owner when creating address`).
- **Trạng thái:** chờ người dùng pull commit và chạy lại `npm run test:customer-profile`; chưa đánh dấu E2E PASS.


#### Sửa lỗi kiểm thử xóa Customer Address – 22/12/2026

- Sau khi sửa quan hệ Customer khi tạo Address, lần chạy tiếp theo tiếp tục đạt 5/5 validation tests; HTTP E2E đi sâu hơn tới thao tác xóa địa chỉ và phát hiện truy vấn Order dùng nhầm field `addressId`.
- Prisma model `Order` lưu địa chỉ nguồn tại `sourceAddressId`; đã sửa điều kiện kiểm tra Order đang tham chiếu Address thành `where: { sourceAddressId: addressId, status: { in: activeOrderStatuses } }`.
- Commit sửa lỗi: `18c33b5` (`fix(customers): query order source address field`). Không thay đổi schema/migration.
- **Trạng thái:** chờ người dùng pull và chạy lại `npm run test:customer-profile`; HTTP E2E chưa được xác nhận PASS.

#### Xác nhận kiểm thử Customer Profile và Address – 22/12/2026

- Người dùng đã cập nhật nhánh `feature/customer-profile-address` sau commit sửa truy vấn `Order.sourceAddressId` và chạy lại `npm run test:customer-profile` qua Development Guard trên Development DB.
- **Kết quả xác nhận: PASS 6/6 tests, FAIL 0.** Bao gồm 5 validation tests và 1 HTTP E2E; HTTP E2E đã đi qua các luồng đọc/cập nhật Customer Profile, tạo/cập nhật/xóa Address, kiểm tra ownership, default address, giới hạn 5 địa chỉ và chặn xóa địa chỉ đang được Order hợp lệ tham chiếu.
- Hai lỗi E2E liên tiếp đã được xử lý: tạo Address thiếu nested relation `customer.connect`; truy vấn Order dùng sai field `addressId` thay vì `sourceAddressId`.
- **Kết luận:** Customer Profile/Address API đã vượt qua bộ kiểm thử hiện có trên Development DB. Customer Cart suite trước đó cũng đã PASS 5/5 trên nhánh nền. Không phát sinh thay đổi Prisma schema hoặc migration.
- Nhánh `feature/customer-profile-address` vẫn độc lập; không merge vào `main`. PR #14 (Customer Checkout/Order) vẫn Draft/Open và không bị thay đổi.

### Triển khai Customer tự yêu cầu xóa tài khoản – 22/12/2026

- Bổ sung `DELETE /api/v1/customers/me`; yêu cầu Session CUSTOMER, CSRF và body `{ currentPassword }`.
- Backend khóa Account bằng `SELECT ... FOR UPDATE`, xác minh mật khẩu hiện tại bằng bcrypt trong transaction; nếu còn Order `PENDING_CONFIRMATION`, `CONFIRMED` hoặc `SHIPPING`, trả 409 `CUSTOMER_HAS_ACTIVE_ORDERS`.
- Khi đủ điều kiện, xóa toàn bộ Session của Customer và Account trong cùng transaction. Các dữ liệu phụ thuộc được xử lý theo FK CASCADE/SET NULL hiện có; BusinessStatistic không gắn FK Account và không bị xóa. Response 204 và clear cookie Session.
- Đã bổ sung Zod schema, controller, route, validation test và mở rộng HTTP E2E để kiểm tra chặn active order, sai mật khẩu, xóa thành công và thu hồi Session.
- Đã cập nhật hợp đồng trong `docs/design/api-design.md`.
- **Trạng thái kiểm thử:** mã đã được cập nhật vào Development Guard task `npm run test:customer-profile`; người dùng chưa chạy lại sau phần bổ sung. Kỳ vọng 6 validation tests + 1 HTTP E2E = **7/7 PASS**. Chỉ ghi nhận hoàn thành sau khi có kết quả thực tế.
- Không thay đổi Prisma schema hoặc migration. Không merge nhánh vào `main`.


### Triển khai Admin Customer Management – 22/12/2026

- Tạo nhánh `feature/admin-customer-management` từ `feature/customer-profile-address`; giữ nguyên `main` và các PR đang mở.
- Bổ sung các API Admin:
  - `GET /api/v1/admin/customers`: tìm theo họ tên/email/số điện thoại; lọc ACTIVE/LOCKED; phân trang 10/15; sắp xếp mới/cũ.
  - `GET /api/v1/admin/customers/:customerId`: thông tin hồ sơ, Address, số lượng Order theo trạng thái và tổng tiền Order DELIVERED.
  - `GET /api/v1/admin/customers/:customerId/orders`: lịch sử Order có phân trang/lọc trạng thái; tiền BigInt trả dưới dạng chuỗi.
  - `PATCH /api/v1/admin/customers/:customerId/status`: khóa/mở khóa; khóa bắt buộc reason; mutation có CSRF.
- Lock/unlock khóa Account row và thực hiện cập nhật trạng thái, thu hồi toàn bộ Session, ghi AuditLog và tạo Customer Account Notification trong cùng transaction. Gửi lại trạng thái hiện tại không tạo event lặp; eventKey dùng UUID để hỗ trợ nhiều chu kỳ khóa/mở khóa. Không tạo Admin Notification.
- Chỉ truy vấn Account role CUSTOMER; không trả passwordHash/session; Admin không được sửa hồ sơ, reset mật khẩu hoặc xóa tài khoản Customer.
- Đã bổ sung Zod validation, validation tests, HTTP E2E (Guest 401, Customer 403, Admin list/detail/order history, CSRF, lock/unlock, session revocation, AuditLog/Notification và idempotent same-status), Development Guard task `npm run test:admin-customer`; đã cập nhật API Design.
- Không thay đổi Prisma schema hoặc migration.
- **Trạng thái kiểm thử:** chưa chạy trên máy local/Dev DB; chưa đánh dấu PASS. Người dùng cần pull nhánh và chạy `npm run test:admin-customer` từ thư mục `backend`. Nếu có lỗi, tiếp tục sửa trên cùng nhánh.


#### Xác nhận kiểm thử hồi quy Customer Profile/Address/Account Deletion – 22/12/2026

- Người dùng đã chạy `npm run test:customer-profile` trên nhánh làm việc Admin Customer Management qua Development Guard.
- Kết quả xác nhận: **7/7 PASS**, 0 fail, 0 skipped. Bao gồm 6 validation tests và 1 HTTP E2E cho profile, address, giới hạn/default/ownership và xóa tài khoản có xác minh mật khẩu, chặn active Order, thu hồi Session.
- Kết luận: Customer Profile/Address/Account Deletion tiếp tục hoạt động sau khi kế thừa vào nhánh Admin Customer Management.


#### Xác nhận kiểm thử Admin Customer Management – 22/12/2026

- Người dùng đã chạy `npm run test:admin-customer` qua Development Guard trên Development DB.
- Kết quả xác nhận: **PASS 5/5**, không có lỗi. Bộ test bao gồm validation và HTTP E2E cho phân quyền, tìm kiếm/danh sách, chi tiết Customer, lịch sử Order, CSRF, khóa/mở khóa, thu hồi Session, AuditLog/Notification và tính idempotent khi gửi lại trạng thái.
- Kết luận: Admin Customer Management đã vượt qua bộ kiểm thử local hiện có. Không thay đổi Prisma schema hoặc migration.


### Triển khai Admin Dashboard API – 22/12/2026

- Bổ sung `GET /api/v1/admin/dashboard` sau Admin authentication/authorization; query hỗ trợ `period=day|month`, `from` và `to` YYYY-MM-DD, bắt buộc truyền đủ cặp ngày, kiểm tra ngày lịch hợp lệ và giới hạn khoảng thời gian.
- Dashboard trả trend doanh thu/đơn theo ngày hoặc tháng từ BusinessStatistic; Top 5 Product theo DAILY_PRODUCT_SALES; tồn kho Variant ACTIVE thuộc Product ACTIVE với ngưỡng low_stock_threshold (mặc định 5); số Order hiện tại theo từng trạng thái.
- Doanh thu và tiền thống kê trả chuỗi số nguyên để bảo toàn BigInt. Top Product dùng dimensionLabelSnapshot, không phụ thuộc Product còn tồn tại; bucket ngày/tháng liên tục kể cả bucket không có dữ liệu.
- Đã bổ sung Zod validation tests và HTTP E2E bao phủ Guest 401, Customer 403, Admin dashboard, trend, Top Product, status summary, date validation và monthly bucket; Development Guard task `npm run test:admin-dashboard`.
- Đã cập nhật API Design. Không thay đổi Prisma schema/migration.
- **Trạng thái kiểm thử:** chưa chạy trên local/Dev DB; chưa đánh dấu PASS. Người dùng cần chạy `npm run test:admin-dashboard` qua Development Guard.
- **Phụ thuộc thống kê (đã triển khai trên nhánh hiện tại):** Checkout ghi DAILY_ORDER_COUNT trong transaction tạo Order; Admin Order Lifecycle ghi DAILY_REVENUE và DAILY_PRODUCT_SALES cùng transaction chuyển SHIPPING → DELIVERED. Cần chạy hồi quy `test:customer-checkout`, `test:admin-order`, `test:admin-dashboard` để xác nhận tích hợp thực tế trên Development DB.


#### Sửa lỗi kiểm thử Admin Dashboard – 22/12/2026

- Người dùng đã chạy `npm run test:admin-dashboard`: 4/5 tests PASS; HTTP E2E fail tại assertion ngày lịch không hợp lệ do test kỳ vọng HTTP 422 trong khi `validateQuery()` của backend đang quy định query validation errors trả HTTP 400 (`BAD_REQUEST`). Đây là khác biệt giữa kỳ vọng test và hợp đồng middleware hiện hành, không phải lỗi truy vấn Dashboard.
- Đã sửa assertion của HTTP E2E về 400 để thống nhất với `validateQuery()`; không thay đổi hành vi API hoặc middleware dùng chung.
- Đã cô lập BusinessStatistic fixtures: ngày test được tạo động theo UUID và cleanup chỉ xóa các dòng có `dimensionLabelSnapshot` chứa suffix riêng của test, thay vì xóa toàn bộ thống kê trong một khoảng ngày cố định. Điều này tránh xóa nhầm dữ liệu thống kê khác trong Development DB.
- Commit sửa: `6935a3c` (`test(admin): align dashboard query validation and isolate fixtures`).
- **Trạng thái:** đã push lên `feature/admin-customer-management`; chờ người dùng pull và chạy lại `npm run test:admin-dashboard`. Chưa ghi nhận PASS cho đến khi có kết quả chạy thực tế.


#### Xác nhận kiểm thử Admin Dashboard – 22/12/2026

- Người dùng đã cập nhật nhánh `feature/admin-customer-management` và chạy lại `npm run test:admin-dashboard` qua Development Guard trên Development DB.
- **Kết quả xác nhận: PASS 5/5 tests, FAIL 0, CANCELLED 0, SKIPPED 0, TODO 0.** Bốn validation tests và một HTTP E2E đều PASS.
- HTTP E2E xác nhận quyền truy cập Dashboard, dữ liệu trend theo kỳ, Top Product đã giao, tổng quan tồn kho, số lượng Order theo trạng thái và validation date range/monthly bucket.
- Lỗi assertion trước đó đã được xử lý bằng cách thống nhất kỳ vọng HTTP 400 theo `validateQuery()`; fixture BusinessStatistic đã được cô lập theo suffix riêng để cleanup không xóa dữ liệu thống kê ngoài test.
- **Kết luận:** Admin Dashboard read API đã vượt qua bộ kiểm thử hiện có trên Development DB. Phần writer từ Checkout và Order DELIVERED được tích hợp sau đó và đã được xác nhận bằng kiểm thử hồi quy tại mục bên dưới.
- Không thay đổi Prisma schema hoặc migration trong đợt sửa test này.


### Tích hợp Admin Order Lifecycle và BusinessStatistic writers vào nhánh Dashboard (22/12/2026)

- Tiếp tục trực tiếp trên nhánh `feature/admin-customer-management`; không merge hoặc thay đổi `main`.
- Tích hợp các endpoint Admin Order Lifecycle vào `admin-order.routes.js` và controller:
  - `POST /api/v1/admin/orders/:orderId/confirm`: PENDING_CONFIRMATION → CONFIRMED.
  - `POST /api/v1/admin/orders/:orderId/ship`: CONFIRMED → SHIPPING.
  - `POST /api/v1/admin/orders/:orderId/delivery-failures`: ghi nhận tối đa ba lần giao thất bại.
  - `POST /api/v1/admin/orders/:orderId/cancel`: chỉ hủy đơn SHIPPING sau đúng ba lần thất bại; hoàn tồn kho và Coupon trong transaction.
  - `POST /api/v1/admin/orders/:orderId/deliver`: SHIPPING → DELIVERED.
  - `POST /api/v1/admin/orders/:orderId/confirm-payment`: chỉ xác nhận COD khi DELIVERED + UNPAID.
- Checkout hiện có ghi `DAILY_ORDER_COUNT` cùng transaction tạo Order. Luồng DELIVERED được tích hợp ghi `DAILY_REVENUE` theo `Order.totalAmount` và `DAILY_PRODUCT_SALES` theo tổng số lượng từng Product, cùng transaction cập nhật trạng thái Order và OrderStatusHistory.
- Chống ghi trùng: Order được khóa bằng `SELECT ... FOR UPDATE`; chỉ cho phép chuyển từ SHIPPING sang DELIVERED một lần. Nếu transaction thất bại, thay đổi trạng thái và các BusinessStatistic cùng rollback.
- Tích hợp bộ validation và HTTP E2E Admin Order Lifecycle, bao gồm quyền truy cập, reject/hoàn kho/Coupon, confirm → ship → ba delivery failures → cancel, deliver/thống kê và COD payment.
- Đã đồng bộ mã nguồn từ nhánh `feature/admin-order-lifecycle` theo từng file vào nhánh hiện tại; không merge toàn bộ branch và không đưa các thay đổi không liên quan vào.
- Các file tích hợp: `admin-order.service.js`, `admin-order.controller.js`, `admin-order.routes.js`, `admin-order.validation.js`, `admin-order.validation.test.js`, `admin-order.http.e2e.test.js`.
- Không thay đổi Prisma schema/migration; không thay đổi `main`.
- **Kết quả kiểm thử tích hợp do người dùng xác nhận (22/12/2026):**
  - `npm run test:admin-dashboard`: **5/5 PASS**, 0 fail/cancelled/skipped/todo.
  - `npm run test:customer-checkout`: **7/7 PASS**, 0 fail/cancelled/skipped/todo.
  - `npm run test:admin-order`: **4/4 PASS**, 0 fail/cancelled/skipped/todo.
  - Tổng cộng **16/16 test PASS** trên Development DB sau khi pull commit tích hợp.
  - Admin Order E2E được viết thành một test tổng hợp; bên trong test có thực thi confirm → ship → ba delivery failures → cancel, sau đó một đơn riêng đi qua deliver → kiểm tra DAILY_REVENUE/DAILY_PRODUCT_SALES → confirm-payment COD. Vì vậy số lượng 4 test hiển thị không có nghĩa chỉ kiểm tra Reject.
- **Kết luận:** tích hợp Checkout writer `DAILY_ORDER_COUNT`, Admin Order Lifecycle và Dashboard readers/writers đã vượt qua ba bộ kiểm thử hồi quy hiện có trên Development DB. Không thay đổi Prisma schema/migration.


#### Xác nhận kiểm thử hồi quy tích hợp Checkout, Admin Order Lifecycle và Dashboard – 22/12/2026

- Người dùng đã pull cập nhật mới nhất của `feature/admin-customer-management` và chạy đủ ba Development Guard tasks trên Development DB.
- Kết quả: `test:admin-dashboard` **5/5 PASS**; `test:customer-checkout` **7/7 PASS**; `test:admin-order` **4/4 PASS**. Tổng cộng **16/16 PASS**, không có fail/cancelled/skipped/todo.
- Admin Order HTTP E2E là một test tổng hợp. Trong cùng test, hệ thống đã xác nhận Reject/hoàn kho/Coupon; Confirm → Ship → ghi ba lần giao thất bại → Cancel và hoàn kho; một đơn khác chuyển DELIVERED, ghi DAILY_REVENUE và DAILY_PRODUCT_SALES, sau đó xác nhận COD payment. Vì thế output 4/4 vẫn bao gồm các bước lifecycle được assert bên trong test E2E.
- Checkout E2E xác nhận tạo Order và trừ tồn kho/idempotency theo các assertion hiện có; Dashboard E2E xác nhận đọc trend, Top Product đã giao, tồn kho, trạng thái đơn và validation.
- **Kết luận:** tích hợp BusinessStatistic writers và Dashboard readers đã vượt qua kiểm thử hồi quy hiện có trên Development DB. Chưa có thay đổi Prisma schema/migration; `main` không bị thay đổi hoặc merge.


### Xác nhận kiểm thử hồi quy các module Customer và Admin – 22/12/2026

- Người dùng xác nhận toàn bộ sáu Development Guard tasks được yêu cầu trong đợt hồi quy đều chạy hoàn tất và PASS trên Development DB:
  - `npm run test:customer-cart`: **5/5 PASS**.
  - `npm run test:customer-order`: **7/7 PASS**.
  - `npm run test:customer-profile`: **7/7 PASS**.
  - `npm run test:admin-customer`: **5/5 PASS**.
  - `npm run test:admin-inventory`: **4/4 PASS**.
  - `npm run test:admin-product`: **4/4 PASS**.
- Tổng cộng **32/32 tests PASS** theo kết quả các suite; không ghi nhận lỗi trong xác nhận của người dùng.
- **Kết luận:** Customer Cart, Customer Order, Customer Profile/Address/Account Deletion, Admin Customer Management, Admin Inventory Read và Admin Product Stock/Status đã vượt qua đợt kiểm thử hồi quy sau khi tích hợp vào nhánh `feature/admin-customer-management`.
- Chưa thay đổi Prisma schema/migration và không merge vào `main`.


### Admin Order List & Detail API – triển khai ban đầu (22/12/2026)

- Đã bổ sung `GET /api/v1/admin/orders` và `GET /api/v1/admin/orders/:orderId` theo API Design trên nhánh `feature/admin-customer-management`.
- Danh sách hỗ trợ phân trang (page/limit), tìm theo OrderCode và thông tin Customer, lọc status/paymentStatus/khoảng ngày, sắp xếp createdAt/totalAmount/orderCode.
- Chi tiết trả Customer, OrderItems snapshot, địa chỉ nhận hàng snapshot, Coupon snapshot, CODPayment, OrderStatusHistory và DeliveryFailure.
- BigInt của subtotal/discountAmount/shippingFee/totalAmount/lineTotal/COD amount được serialize thành chuỗi; loại bỏ idempotencyKey/requestHash và các ID tài khoản Admin nội bộ khỏi response chi tiết.
- Đã bổ sung validation cho query list và test validation; HTTP E2E bổ sung kiểm tra Guest 401, Customer 403, Admin list/detail 200, snapshot/BigInt serialization và không lộ idempotencyKey/requestHash; đã đồng bộ API Design.
- **Trạng thái kiểm thử:** Test mới đã được bổ sung nhưng chưa xác nhận chạy trên Dev DB/HTTP E2E; cần chạy `npm run test:admin-order` sau khi pull commit mới (nhánh này không khai báo script `test:order-regression`; script đó thuộc nhánh test riêng). Chưa có thay đổi Prisma Schema/migration; không thao tác Official DB; không merge vào main.


#### Sửa HTTP method trong Admin Order E2E – 22/12/2026

- Người dùng chạy `npm run test:admin-order`: 5 validation tests PASS; HTTP E2E lỗi khi parse response HTML thành JSON.
- Đã truy nguyên nguyên nhân: helper `request()` trong `backend/test/admin-order.http.e2e.test.js` mặc định gửi POST cho mọi endpoint, trong khi các bước kiểm tra Admin Order list/detail cần GET. Các request GET sai method nên không đi vào route đọc dữ liệu và nhận HTML response.
- Đã sửa helper nhận tham số `method` tùy chọn (mặc định POST để giữ nguyên các request lifecycle) và chuyển năm request đọc danh sách/chi tiết/kiểm tra quyền sang GET.
- Commit sửa: `26993e7623dcb75ddbe5db867a398b3bd7851a00` (`test(orders): use GET for admin order read endpoints`).
- **Trạng thái:** đã push lên `feature/admin-customer-management`; cần pull commit mới và chạy lại `npm run test:admin-order` trên Development DB để xác nhận toàn bộ HTTP E2E. Chưa ghi nhận PASS sau bản sửa này. Không thay đổi API runtime, Prisma schema/migration hoặc `main`.


#### Xác nhận Admin Order List & Detail HTTP E2E – 22/12/2026

- Người dùng đã pull commit sửa HTTP method và chạy lại `npm run test:admin-order` qua Development Guard trên Development DB.
- **Kết quả xác nhận: 6/6 tests PASS, FAIL 0, CANCELLED 0, SKIPPED 0, TODO 0.** Bao gồm năm validation tests và một HTTP E2E tổng hợp.
- HTTP E2E đã vượt qua các assertion Guest 401, Customer 403, Admin list/detail 200, tìm kiếm/phân trang, Order snapshot, BigInt serialization, ẩn idempotencyKey/requestHash, Reject/hoàn kho/Coupon, chống hoàn kho hai lần, Confirm → Ship → delivery failures → Cancel, Deliver → cập nhật BusinessStatistic và xác nhận COD payment.
- **Kết luận:** Admin Order List & Detail API cùng Admin Order Lifecycle đã vượt qua suite hiện có trên Development DB. Không thay đổi Prisma schema/migration; không merge vào `main`.


## Cập nhật Giai đoạn 4 – Coupon Management (22/12/2026)

- Bắt đầu triển khai trên nhánh feature/admin-customer-management; không merge vào main.
- Đã xác nhận Prisma Schema hiện có Coupon, CouponStatus, DiscountType, các trường BigInt và quan hệ Order; phạm vi API hiện tại không yêu cầu thay đổi schema hoặc migration.
- Đã bổ sung module backend/src/modules/coupons: validation Zod, service, controller và route groups cho public, Customer và Admin.
- Endpoint đã mount: GET /api/v1/coupons, POST /api/v1/coupons/validate, Admin CRUD/status tại /api/v1/admin/coupons.
- Coupon validate lấy Customer từ Session và Cart từ Database; tự tính subtotal theo giá hiện tại, không nhận customerId/subtotal từ Client, không reserve và không tăng usedCount.
- Admin create/list/detail/update/status; chuẩn hóa code uppercase, BigInt serialize thành chuỗi, khóa Coupon row khi update/status và không cho hạ usageLimit dưới usedCount.
- Đã thêm npm run test:coupons và unit tests cho validation request schemas. Đã đồng bộ chi tiết hợp đồng Coupon vào docs/design/api-design.md.
- **Chưa xác nhận kiểm thử runtime/HTTP E2E** vì cần chạy trong môi trường local Development Guard; chưa ghi nhận PASS. Bước tiếp theo là chạy npm run test:coupons, bổ sung HTTP E2E cho public/customer/admin, xử lý lỗi phát hiện và cập nhật kết quả. Không thao tác official DB; không tạo migration.

#### Coupon Management – kiểm thử validation và bổ sung HTTP E2E (22/12/2026)

- Người dùng đã chạy `npm run test:coupons` trên Development Guard; kết quả **5/5 PASS**, 0 fail/cancelled/skipped/todo. Đây là bộ kiểm thử Zod request schemas, chưa phải kiểm thử API/Database.
- Trong quá trình chuẩn bị HTTP E2E, rà soát route phát hiện `coupon.routes.js` đang dùng `authenticate` và `authorize` nhưng thiếu import hai middleware. Đã bổ sung import; đây là lỗi có thể làm module Coupon không khởi tạo được khi load routes.
- Bổ sung `backend/test/coupon.http.e2e.test.js` để kiểm tra public list, Guest 401, Customer 403 khi gọi Admin, Admin tạo/list/detail/update/status, Customer validate yêu cầu CSRF và trả CART_EMPTY khi chưa có Cart.
- Đưa HTTP E2E vào Development Guard task `npm run test:coupons`; đồng thời bổ sung đường dẫn `/api/v1/coupons` vào nhóm structured API error để lỗi không dự kiến có response JSON thống nhất.
- Fixture Coupon được cleanup theo code duy nhất của test, kể cả khi assertion lỗi trước khi nhận ID.
- Các cập nhật đã push tuần tự lên `feature/admin-customer-management`; **HTTP E2E chưa được chạy trên máy local/Dev DB, chưa ghi nhận PASS**. Cần pull commit mới nhất và chạy lại `npm run test:coupons`; nếu có lỗi sẽ tiếp tục sửa trên cùng nhánh.
- Không thay đổi Prisma Schema/migration, không thao tác Official DB và không merge vào `main`.


#### Sửa assertion chuẩn hóa Coupon code trong HTTP E2E – 23/12/2026

- Người dùng chạy `npm run test:coupons`: 5/5 validation tests PASS; HTTP E2E phát hiện assertion so sánh `coupon.code` với `payload.code` nguyên bản.
- API đã chuẩn hóa Coupon code thành chữ hoa theo thiết kế; test tạo code có suffix UUID chứa chữ thường nên kỳ vọng ban đầu không phù hợp với hợp đồng API. Đây là lỗi assertion trong test, không phải lỗi xử lý Coupon.
- Đã sửa HTTP E2E so sánh `coupon.code` với `payload.code.toUpperCase()`; không thay đổi runtime API, DB hoặc schema.
- Commit sửa: `14df53dbea5da249752e5792cb88ac42221db7dc` (`test(coupons): expect normalized uppercase code`).
- **Trạng thái:** đã push lên `feature/admin-customer-management`; chờ người dùng pull và chạy lại `npm run test:coupons`. HTTP E2E chưa được xác nhận PASS sau bản sửa.
- Không thao tác Official DB, không tạo migration và không merge vào `main`.


#### Xác nhận kiểm thử Coupon Management – 23/12/2026

- Người dùng đã pull bản sửa assertion chuẩn hóa Coupon code và chạy lại `npm run test:coupons` qua Development Guard trên Development DB.
- **Kết quả xác nhận: 6/6 tests PASS, FAIL 0, CANCELLED 0, SKIPPED 0, TODO 0.**
- Năm validation tests và HTTP E2E tổng hợp đều PASS. HTTP E2E xác nhận public coupon list, Guest 401, Customer 403 khi truy cập Admin, Admin create/list/detail/update/status, CSRF cho Admin mutation và Customer validate, cùng CART_EMPTY khi Customer chưa có Cart.
- Lỗi trước đó chỉ nằm ở kỳ vọng test chưa chuyển code sang uppercase; đã sửa assertion theo hợp đồng API. Không thay đổi runtime API hoặc Prisma Schema/migration.
- **Kết luận:** Coupon validation và các API public/Customer/Admin đã vượt qua bộ kiểm thử hiện có trên Development DB. Cần tiếp tục kiểm thử tích hợp Coupon với Checkout và Order lifecycle trong đợt regression tổng thể.
- Không thao tác Official DB và không merge vào `main`.


### Bổ sung kiểm thử tích hợp Coupon – Checkout và Order Cancellation (23/12/2026)

- Rà soát mã nguồn xác nhận Checkout khóa Coupon row bằng `SELECT ... FOR UPDATE`, kiểm tra trạng thái/thời hạn/usageLimit, tính lại mức giảm theo subtotal server-side và tăng `usedCount` trong cùng transaction tạo Order/trừ tồn kho. Request replay được tra cứu theo cặp Customer + Idempotency-Key và requestHash trước khi chạy nghiệp vụ, nên không được tiêu thụ Coupon lần nữa.
- Bổ sung Checkout HTTP E2E: hai request đồng thời cùng Idempotency-Key có Coupon phải chỉ tạo một Order, trả một response tạo mới và một response replay, chỉ tăng `usedCount` một lần và chỉ ghi một InventoryAdjustment.
- Bổ sung Customer Order HTTP E2E: đơn có Coupon khi Customer hủy PENDING_CONFIRMATION phải hoàn `usedCount` về đúng giá trị trước đó; request hủy lặp lại phải bị từ chối và không hoàn tồn kho/Coupon lần hai.
- Bổ sung Admin Order HTTP E2E: đơn có Coupon đi qua CONFIRMED → SHIPPING → ba lần giao thất bại → CANCELLED phải hoàn `usedCount` đúng một lần; lần gọi cancel lặp lại phải bị từ chối, không thay đổi tồn kho/Coupon/InventoryAdjustment.
- Các fixture mới dùng code UUID riêng và được cleanup theo ID; không thay đổi runtime API, Prisma Schema hoặc migration.
- Các commit test đã push tuần tự lên `feature/admin-customer-management`:
  - `e1d67605bb2374fbd8c265a6b67642e71401e5ac` – Customer cancellation restores Coupon usage.
  - `be4a649614cefff75e837e298d89384e1da5e8ad` – Admin cancellation restores Coupon usage once.
  - `3b2cb6e8bca1d4eafdeb21882d0c861c63f8faa1` – Checkout Coupon idempotency replay.
- **Trạng thái:** mới bổ sung test, chưa xác nhận chạy trên máy local/Development DB. Sau khi pull cần chạy `npm run test:customer-checkout`, `npm run test:customer-order`, `npm run test:admin-order`; chỉ đánh dấu PASS khi nhận được output thực tế.
- Không thao tác Official DB, không tạo migration và không merge vào `main`.


### Xác nhận chạy kiểm thử Coupon Lifecycle trên Development DB (23/12/2026)

Người dùng đã chạy lại ba bộ HTTP E2E sau khi pull các commit bổ sung và xác nhận tất cả đều PASS:

- `npm run test:customer-checkout`: **7/7 PASS** – bao gồm Checkout dùng Coupon và idempotency replay không tiêu thụ Coupon lần hai.
- `npm run test:customer-order`: **7/7 PASS** – bao gồm Customer hủy đơn có Coupon, hoàn lượt sử dụng đúng một lần và chống hủy lặp.
- `npm run test:admin-order`: **6/6 PASS** – bao gồm Admin hủy đơn sau ba lần giao thất bại, hoàn lượt sử dụng Coupon đúng một lần và chống xử lý lặp.
- Tổng cộng đợt xác nhận này: **20/20 test PASS**.- Các kiểm thử được xác nhận trên môi trường Development theo Development Guard; không thao tác Official DB, không thay đổi Prisma Schema/migration và không merge vào `main`.
- Coupon Lifecycle qua Checkout → Customer Cancel → Admin Cancel hiện đã có kiểm thử E2E được người dùng xác nhận PASS.


### Bổ sung lệnh Backend Full Regression có Development Guard (23/12/2026)

- Đã bổ sung lệnh `npm run test:backend` để chạy tuần tự toàn bộ 12 nhóm kiểm thử backend hiện có: Catalog, Auth, Admin Product, Admin Inventory, Admin Order, Customer Checkout, Customer Order, Customer Cart, Customer Profile, Admin Customer, Admin Dashboard và Coupons.
- Runner chỉ nạp Development Environment một lần, sau đó chạy từng nhóm bằng Node test runner; dừng ngay khi một nhóm có lỗi và trả exit code khác 0. Chạy tuần tự để tránh các HTTP E2E fixtures tranh chấp tài nguyên/port khi thực thi song song.
- Lệnh đi qua `scripts/run-development-task.js`, do đó vẫn sử dụng Development Guard; không gọi Prisma trực tiếp và không thay đổi cơ chế bảo vệ Official DB.
- Các commit:
  - `5f38703` – thêm orchestration task vào Development Guard runner.
  - `e0a8eb0` – expose script `test:backend` trong package.json.
  - Commit kế tiếp – chỉnh định dạng log của runner.
- **Trạng thái:** mới bổ sung, chưa xác nhận chạy toàn bộ trên máy local. Cần pull nhánh và chạy `npm run test:backend`; nếu nhóm nào fail, runner sẽ dừng tại nhóm đó để sửa và chạy lại.
- Không thay đổi API runtime, Prisma Schema/migration, không thao tác Official DB và không merge vào `main`.


### Xác nhận Backend Full Regression – 23/12/2026

- Người dùng xác nhận đã cấu hình biến môi trường kiểm thử Admin cần thiết và chạy hoàn tất lệnh `npm run test:backend` trên Development DB qua Development Guard.
- **Kết quả: cả 12/12 nhóm kiểm thử Backend Full Regression đều PASS**, không còn nhóm nào chặn runner:
  1. Catalog
  2. Auth
  3. Admin Product
  4. Admin Inventory
  5. Admin Order
  6. Customer Checkout
  7. Customer Order
  8. Customer Cart
  9. Customer Profile
  10. Admin Customer
  11. Admin Dashboard
  12. Coupons
- Đây là lần xác nhận chạy hồi quy tổng hợp toàn bộ các nhóm backend đã được đăng ký trong `test:backend`; kết quả xác nhận dựa trên thông báo hoàn tất của người dùng.
- Sự cố trước đó ở Catalog HTTP E2E do thiếu `NNKB_E2E_ADMIN_PASSWORD` trong môi trường tiến trình test, không phải lỗi nghiệp vụ/API. Sau khi cấu hình biến môi trường, người dùng xác nhận toàn bộ các nhóm đều PASS.
- **Kết luận:** Backend Full Regression đã PASS trên Development DB. Tiếp tục giai đoạn audit tổng thể và rà soát tiêu chí bàn giao; chưa tự động kết luận toàn bộ Giai đoạn 4 hoàn tất chỉ dựa trên test runner.
- Không thao tác Official DB, không thay đổi Prisma Schema/migration và không merge vào `main`. Nhánh làm việc vẫn là `feature/admin-customer-management`.


### Backend Audit tổng thể – Đợt 1: Security và transaction (23/12/2026)

- Rà soát trực tiếp mã nguồn trên nhánh `feature/admin-customer-management`: Express app/server, Auth/Session, CORS, CSRF, authentication/authorization, validation/error middleware và route groups của Auth, Admin, Customer, Cart, Order, Coupon, AI.
- Xác nhận route Admin được bảo vệ tập trung bằng `authenticate` + `authorize('ADMIN')`; route Customer yêu cầu đúng role; các mutation nghiệp vụ có CSRF protection. Login có rate limit; đăng nhập Admin thu hồi các Admin session cũ trong advisory lock.
- Rà soát luồng Auth: session regeneration khi login/register, session save trước response, password change thu hồi session khác; account bị LOCKED hoặc không còn ACTIVE sẽ bị từ chối và session bị destroy khi authenticate.
- Rà soát luồng Checkout/Order: variant được khóa theo thứ tự ID trước khi trừ kho; Coupon được khóa row trước khi kiểm tra usage và tăng usedCount; idempotency key + requestHash chống tạo đơn/tiêu thụ Coupon trùng; Customer/Admin cancellation khóa Order và cập nhật tồn kho, InventoryAdjustment, Coupon usage, Order status/history trong cùng transaction.
- Rà soát Admin delivery failure: Order được khóa trước khi đếm/tạo DeliveryFailure, ngăn các request đồng thời vượt ngưỡng nghiệp vụ; deliver cập nhật thống kê và trạng thái đơn trong cùng transaction.
- Rà soát Cart sync dùng Serializable transaction và idempotency snapshot; các thao tác Address khóa Account row để tuần tự hóa thay đổi default address/giới hạn số địa chỉ.
- Rà soát upload AI: giới hạn file 10 MB, chỉ nhận JPEG/PNG, kiểm tra magic bytes bằng file-type, rate limit/concurrency middleware và deadline 30 giây.
- **Kết quả đợt 1:** chưa xác nhận lỗi bảo mật nghiêm trọng hoặc lỗi transaction có thể tái hiện từ các phần đã rà soát; chưa sửa runtime code để tránh thay đổi không có căn cứ.
- **Điểm cần xác minh ở đợt tiếp theo:** xóa tài khoản Customer hiện chặn đơn đang hoạt động, nhưng quan hệ Account → Order trong Prisma dùng `onDelete: Cascade`; vì vậy các đơn lịch sử có thể bị xóa cùng tài khoản. Cần đối chiếu yêu cầu nghiệp vụ/chính sách lưu trữ trước khi kết luận đây là hành vi mong muốn hay cần thay đổi.
- Tiếp tục audit: Admin Product/Inventory/Catalog, AI service boundary, response data exposure, database indexes/constraints, API Design đối chiếu implementation, production configuration và test gaps. Chưa kết luận hoàn tất Giai đoạn 4; không merge vào `main`.


### Backend Audit tổng thể – Đợt 2: API contract, database và production configuration (23/12/2026)

- Đối chiếu các phần chính của `docs/design/api-design.md` với route mounting và service implementation: Auth, Public Catalog/Product, Customer Profile/Address, Cart/Sync, Coupon, Customer Checkout/Order, Admin Order/COD, Product/Image, Inventory, Customer Management, Dashboard và AI Visual Search.
- Xác minh điểm nghi vấn Account → Order: `api-design.md` mục 3 ghi rõ xóa Customer sẽ xóa dữ liệu phụ thuộc theo FK CASCADE/SET NULL, đồng thời giữ Admin Notification/AuditLog/BusinessStatistic. Vì vậy quan hệ `Order.customer onDelete: Cascade` hiện tại là quyết định nghiệp vụ đã được tài liệu hóa, **không xem là defect** trong audit này.
- Đối chiếu các luồng API đã kiểm tra với contract: Backend lấy actor/customer từ Session; Order/Cart/Coupon không tin customerId hoặc subtotal từ Client; response public Coupon không lộ usedCount/usageLimit; Visual Search bỏ similarity khỏi response; Admin Order không trả idempotencyKey/requestHash hoặc ID Admin nội bộ; Product detail không trả embedding/pending storage key thô.
- Rà soát DB schema liên quan: UNIQUE customerId + idempotencyKey cho Order/CartSyncRequest; unique ProductVariant theo productId + size; FK OrderItem giữ Product/Variant được tham chiếu; FK InventoryAdjustment giữ Variant và Admin; các index theo customer/status/createdAt và variant/createdAt có mặt trong Prisma schema. Cần tiếp tục đối chiếu migration SQL thực tế để xác nhận drift/schema constraints.
- Rà soát production startup: chặn khởi động nếu thiếu DATABASE_URL, SESSION_SECRET hoặc FRONTEND_URL; production bật secure cookie; CORS chỉ cho phép frontend origin đã cấu hình; static product upload chỉ expose thư mục products và từ chối dotfiles/index.
- **Điểm vận hành cần kiểm tra trước triển khai production:** nếu backend đặt sau reverse proxy HTTPS, cần xác nhận cấu hình Express `trust proxy`/cookie secure phù hợp với topology thực tế; hiện chưa thấy cấu hình `trust proxy` trong app. Không tự bật trust proxy khi chưa biết proxy topology vì cấu hình sai có thể ảnh hưởng trust boundary.
- **Khoảng trống đối chiếu acceptance criteria:** tài liệu nghiệm thu còn có các nhóm chức năng như Notification/AuditLog, cấu hình shipping fee/low-stock threshold, product import/export/copy/bulk actions và một số chức năng Admin mở rộng. Cần lập ma trận AC → API/implementation/test để xác định nhóm nào thuộc phạm vi Backend MVP đã triển khai, nhóm nào còn thiếu; không coi việc có mô tả trong AC là bằng chứng endpoint đã tồn tại.
- **NFR chưa có bằng chứng nghiệm thu từ regression hiện tại:** mục tiêu API latency 2s/3s và tải đồng thời 20 người dùng/10 request/3 checkout cần kết quả đo riêng; bộ `test:backend` hiện là regression chức năng, không thay thế load/performance test.
- **Kết quả đợt 2:** chưa phát hiện lỗi contract nghiêm trọng trong các nhóm API đã đối chiếu. Chưa thay đổi runtime code; tiếp tục kiểm tra migration/schema, endpoint inventory còn lại, AI service và ma trận acceptance trước khi chốt báo cáo.


### Backend Audit tổng thể – Đợt 3: Xác nhận khoảng trống API theo API Design (23/12/2026)

- Đã đối chiếu trực tiếp mục 11 `docs/design/api-design.md` với `backend/src/routes/index.js`, `backend/src/modules/admin/admin.routes.js` và `backend/src/modules/customers/customer.routes.js`.
- **Khoảng trống đã xác nhận – Notification API chưa được triển khai:** API Design quy định 6 endpoint Admin Notification và 6 endpoint Customer Notification (list/detail/read/read-all/delete/bulk-delete), nhưng hiện không có Notification module và không có route mount tương ứng. Bảng `notifications` đã tồn tại trong initial migration/schema, do đó đây là thiếu phần API/service, không phải thiếu mô hình dữ liệu.
- **Khoảng trống đã xác nhận – Admin AuditLog API chưa được triển khai:** API Design quy định GET list/detail/export Excel; hiện Admin routes không mount AuditLog module. Bảng `audit_logs` đã có trong schema/migration. Cần triển khai theo hợp đồng immutable/audit export đã mô tả, hoặc đánh dấu rõ ngoài phạm vi release nếu có quyết định thay đổi phạm vi.
- **Khoảng trống cần đối chiếu tiếp:** API Design mục 9 và Acceptance Criteria ADM-AC-07 yêu cầu quản lý low-stock threshold/shipping fee; module system-config hiện chỉ có service đọc `AI_VISUAL_SEARCH_SIMILARITY_THRESHOLD`, chưa thấy route Admin cấu hình threshold kho/shipping fee. Tiếp tục kiểm tra data model và yêu cầu chức năng để xác định endpoint/hạng mục nào thuộc backend release hiện tại.
- **NFR load/performance:** Regression 12 nhóm đã PASS theo xác nhận người dùng nhưng chưa chứng minh NFR-PER-01/02 và NFR-LOAD-01/02/03; cần kế hoạch đo riêng, không đánh đồng unit/integration/E2E với load test.
- **Migration audit:** đã đọc các migration init, catalog constraints, connect-pg-simple và pending-primary; initial migration có CHECK stock không âm, coupon usedCount hợp lệ, unique primary image, unique PROCESSING embedding history, HNSW vector index và composite FK bảo đảm OrderItem.variant thuộc đúng Product. Migration session có kiểm tra cấu trúc bảng hiện hữu trước khi chấp nhận; chưa thấy drift đã xác nhận từ file migration.
- **Kết luận tạm thời:** Backend regression hiện tại pass nhưng Backend chưa đủ điều kiện nghiệm thu đầy đủ theo toàn bộ API Design/Acceptance Criteria do Notification và AuditLog APIs chưa có. Không tự ý thu hẹp yêu cầu hoặc bỏ qua các khoảng trống này. Chưa merge vào `main`.


### Backend Audit tổng thể – Đợt 4: Triển khai Notification API (23/12/2026)

- Bắt đầu triển khai Notification API trên nhánh `feature/admin-customer-management`, không thay đổi Prisma Schema/migration và không merge vào `main`.
- Tạo module dùng chung `backend/src/modules/notifications/` gồm validation, service, controller và routes; mount cho Admin tại `/admin/notifications` và Customer tại `/customers/me/notifications`.
- Hoàn thành các endpoint list/detail/mark-read/read-all/delete/bulk-delete cho cả hai role. Mọi truy vấn và mutation đều scope theo đồng thời `recipientAccountId = req.account.id` và `recipientRole = req.account.role`, tránh đọc hoặc xóa thông báo của tài khoản khác.
- List hỗ trợ phân trang, lọc theo type/isRead và trả unreadCount; chỉ detail/mark-read/read-all mới cập nhật trạng thái đọc. Bulk delete trả deletedCount/notDeletedCount để thể hiện partial success.
- Mark-read chỉ cập nhật bản ghi chưa đọc, giữ nguyên readAt gốc khi request lặp lại. Không phát sinh AuditLog cho thao tác đọc/lọc/xóa Notification vì API Design không yêu cầu audit các thao tác này.
- **Trạng thái:** mã nguồn đã được ghi lên GitHub; chưa chạy được test/runtime trên Development DB trong môi trường này. Cần bổ sung HTTP E2E cho Admin/Customer, kiểm tra ownership, CSRF, filter/pagination, detail-read và bulk partial success trước khi xem hạng mục hoàn tất.
- AuditLog API/export Excel, System Configuration và load/performance tests vẫn còn trong danh sách công việc. Không tuyên bố Backend đã đủ điều kiện nghiệm thu Giai đoạn 4.


### Backend Audit tổng thể – Đợt 4: Notification API và AuditLog API (23/12/2026)

- Triển khai Notification module dùng chung cho Admin và Customer tại `backend/src/modules/notifications/`; mount đủ 6 endpoint cho mỗi role: list/detail/mark-read/read-all/delete/bulk-delete.
- Notification được scope bắt buộc theo cả `recipientAccountId` và `recipientRole` lấy từ Session. List có phân trang/filter type/isRead/unreadCount, không tự mark-read; detail và endpoint mark-read chỉ cập nhật bản ghi chưa đọc, giữ nguyên readAt khi gọi lặp. Bulk delete trả deletedCount/notDeletedCount; request từ chối ID trùng để tránh thống kê partial sai. Mutation yêu cầu CSRF.
- Bổ sung Notification validation tests và HTTP E2E cho role/ownership, filter/pagination, list không mark-read, detail mark-read, idempotent mark-read, read-all, CSRF, delete và bulk partial success. Đăng ký `test:notifications` trong `test:backend`.
- Triển khai Admin AuditLog module tại `backend/src/modules/audit-logs/`: GET list, GET detail và GET export. List/detail trả đúng các field snapshot theo Data Model; sort createdAt DESC + ID DESC; filter page/limit 10 hoặc 15, action/result/entityType/keyword/from/to. Keyword Product name/code và entity label được tìm partial match không phân biệt hoa/thường và dấu tiếng Việt bằng PostgreSQL translate/strpos; query không diễn giải ký tự wildcard từ người dùng.
- AuditLog chỉ có read/export endpoints; không có PATCH/DELETE. Admin authorization được áp dụng bởi route group; thao tác đọc AuditLog không tạo AuditLog mới.
- Export tạo workbook XLSX trực tiếp bằng streaming ZIP/XML thuần Node.js, không thêm dependency và không ghi file tạm. Stream worksheet theo batch 500 bản ghi; filter áp dụng cho toàn bộ tập, không giới hạn page; snapshot cutoff theo thời điểm nhận request; tên file UTC+7; cột đúng hợp đồng; escape XML, giới hạn độ dài cell và chống formula injection. Chặn export trùng trong cùng Session Admin.
- Sau khi response stream kết thúc, hệ thống ghi AuditLog cho export với số lượng record, filter và kết quả; retry tối đa 3 lần, hết retry ghi Technical Log và không làm rollback file đã gửi. Record export được tạo sau stream nên không xuất hiện trong file.
- Bổ sung validation tests và HTTP E2E cho AuditLog list/detail, role authorization, không audit thao tác đọc, XLSX ZIP/worksheet content, filename và AuditLog event sau export. Đăng ký `test:audit-logs` trong `test:backend`.
- **Trạng thái kiểm thử:** đã thêm hai nhóm vào runner nhưng chưa thực thi trên Development DB trong môi trường làm việc hiện tại. Không tuyên bố các test mới PASS cho đến khi chạy thành công tại máy người dùng. Bộ `test:backend` sẽ tăng từ 12 lên 14 nhóm sau cập nhật này.
- **Không thay đổi Prisma Schema/migration, không thêm thư viện Excel, không thao tác Official DB và không merge vào `main`.**
- Việc còn lại: chạy 2 nhóm test mới và full regression; xử lý lỗi phát sinh; tiếp tục đối chiếu System Configuration (shipping fee/low-stock threshold) và NFR load/performance trước khi chốt Giai đoạn 4.


### Backend Audit tổng thể – Đợt 5: Admin System Settings (23/12/2026)

- Đối chiếu API Design mục 9/20.10 và Data Model mục 8.1: Admin Settings gồm `shipping_fee` và `low_stock_threshold`; giá trị không âm; có thể PATCH một hoặc cả hai; shipping fee chỉ áp dụng Order mới; low-stock threshold áp dụng phân loại tồn kho từ thời điểm thay đổi.
- Triển khai `GET/PATCH /api/v1/admin/settings` qua module `backend/src/modules/system-config/admin-settings.*`, bảo vệ bằng Admin authentication/authorization và CSRF cho PATCH.
- GET đọc hai SystemConfiguration keys; lowStockThreshold mặc định 5 theo Data Model. Không tự đặt một giá trị shippingFee không có trong yêu cầu: nếu key chưa được cấu hình, response trả `shippingFee: null` để Admin có thể thiết lập qua PATCH; Checkout hiện tại vẫn từ chối tạo Order khi shipping_fee thiếu/sai cấu hình.
- PATCH nhận một hoặc cả hai field; kiểm tra số nguyên không âm và giới hạn kiểu an toàn; dùng transaction + advisory transaction lock theo configKey để tuần tự hóa cập nhật; lưu updatedByAdminId; tạo một AuditLog tổng hợp trong cùng transaction khi có thay đổi; không cập nhật/audit nếu gửi lại cùng giá trị.
- Bổ sung validation test và HTTP E2E: authorization, GET defaults, update cả hai keys, idempotent update không tạo AuditLog trùng, CSRF và validation. Test có snapshot/restore SystemConfiguration trước/sau để không để lại thay đổi môi trường Development.
- Đăng ký `test:admin-settings` trong `test:backend`. Bộ runner hiện dự kiến có 15 nhóm (12 nhóm trước đó + Notification + AuditLog + Admin Settings).
- **Trạng thái kiểm thử:** chưa thực thi các nhóm mới trên Development DB trong môi trường này; các test chỉ được xem là đã viết, chưa được xác nhận PASS. Người dùng cần pull nhánh và chạy các lệnh test riêng cùng full regression để xác nhận.
- **Không thay đổi Prisma Schema/migration, không thêm dependency, không thao tác Official DB và không merge vào `main`.**
- Việc còn lại sau kiểm thử: rà soát NFR load/performance và hoàn thiện ma trận Acceptance Criteria; xử lý các lỗi test/runtime phát sinh trước khi chốt Giai đoạn 4.

### Sửa lỗi kiểm thử Admin Settings – 23/12/2026

- Người dùng chạy `npm run test:admin-settings`: validation PASS 2/2; HTTP E2E thất bại ở thao tác cập nhật với HTTP 500.
- Nguyên nhân: service gọi `pg_advisory_xact_lock()` (kiểu PostgreSQL `void`) bằng Prisma `$queryRaw()`; PostgreSQL adapter không deserialize được kiểu trả về này.
- Đã sửa sang `$executeRaw()`, giữ nguyên advisory transaction lock và transaction boundary. Cách gọi phù hợp với precedent đang có trong `backend/scripts/provision-admin.js`.
- Commit sửa lỗi: `b2f1589599581228da599813ed41912fb2540a68` (`fix(settings): execute advisory lock without deserializing void`).
- **Trạng thái:** đã sửa trên `feature/admin-customer-management`; cần người dùng pull và chạy lại `npm run test:admin-settings`. Chưa xác nhận HTTP E2E PASS và chưa chạy full regression 15 nhóm.
- Không thay đổi schema/migration, không thao tác Official DB và không merge vào `main`.

### Điều chỉnh validation Admin Settings – 23/12/2026

- Sau khi sửa advisory lock, người dùng chạy lại `npm run test:admin-settings`: phần GET/PATCH và audit đã đi qua; test dừng ở trường hợp `lowStockThreshold: 1.5`, API trả 400 trong khi hợp đồng test yêu cầu 422.
- Nguyên nhân: Zod `.int()` phát sinh issue `invalid_type`, và middleware validation phân loại `invalid_type` là request malformed (400). Giá trị số thập phân là giá trị có kiểu number hợp lệ nhưng không thỏa quy tắc nghiệp vụ số nguyên, do đó cần 422.
- Đã thay `.int()` bằng custom integer refinement sau các kiểm tra min/max, giữ nguyên giới hạn số và để fractional values được phân loại thành 422. Không thay đổi middleware dùng chung, tránh ảnh hưởng hợp đồng validation các module khác.
- Các commit liên quan: `3c62766`, `e34c0a7`, `fab74c3` (commit mới nhất chứa thứ tự schema chain đã chỉnh đúng).
- **Trạng thái:** cần pull và chạy lại `npm run test:admin-settings`; chưa xác nhận PASS. Nếu PASS, chạy full regression 15 nhóm.
- Không thay đổi schema/migration, không thao tác Official DB và không merge vào `main`.


### Xác nhận Backend Full Regression – 23/12/2026

- Người dùng đã chạy lại `npm run test:backend` sau khi cập nhật nhánh `feature/admin-customer-management` và xác nhận **toàn bộ 15/15 nhóm kiểm thử đều PASS**, bao gồm Catalog, Auth, Admin Product, Admin Inventory, Admin Order, Customer Checkout, Customer Order, Customer Cart, Customer Profile, Admin Customer, Admin Dashboard, Coupons, Notifications, Audit Logs và Admin Settings.
- Như vậy các lỗi Admin Settings liên quan advisory lock và phân loại validation đã được xác nhận khắc phục qua full regression; không còn nhóm test backend nào thất bại trong runner hiện tại.
- Kết quả này xác nhận regression chức năng/unit/integration/HTTP E2E được đăng ký trong runner trên Development DB; không thay thế kiểm thử tải/hiệu năng và không tự chứng minh toàn bộ Acceptance Criteria đã được đáp ứng.
- Tiếp tục Backend Audit: lập ma trận Acceptance Criteria ↔ API ↔ implementation ↔ test; xác minh các hạng mục Product Management mở rộng và NFR latency/concurrency; kiểm tra migration/schema thực tế trên Development DB và chuẩn bị điều kiện nghiệm thu.
- Không thao tác Official DB, không thay đổi Prisma Schema/migration trong đợt xác nhận này và không merge vào `main`. Nhánh làm việc vẫn là `feature/admin-customer-management`.


### Đối chiếu Admin Product Acceptance Criteria – phát hiện khoảng trống API (23/12/2026)

- Đã đọc trực tiếp `docs/acceptance-criteria.md` (ADM-AC-16 đến ADM-AC-35), `docs/design/api-design.md` (mục 8) và route/controller hiện tại trên `feature/admin-customer-management`.
- `backend/src/modules/products/admin-product.routes.js` hiện có GET danh sách, GET chi tiết, PATCH metadata, PATCH Product/Variant status, PATCH stock và các GET/POST embedding image lifecycle; chưa mount các route tạo Product (`POST /admin/products`), bulk-delete, copy một Product, bulk-copy, import và export như API Design.
- Vì vậy, dù regression hiện tại PASS, các tiêu chí ADM-AC-17 đến ADM-AC-19 (tạo Product và kiểm tra create/update), ADM-AC-21 (bulk delete), ADM-AC-25 đến ADM-AC-32 (copy/import/export) chưa có bằng chứng API tương ứng trong module route hiện tại. ADM-AC-16/20/23/24 đã có một phần API list/detail/search nhưng cần đối chiếu đầy đủ các quy tắc page size, filter và response.
- ADM-AC-33 đến ADM-AC-35 (ẩn/hiện/lưu cột, phím tắt và hướng dẫn phím tắt) là trách nhiệm Frontend; chưa thể nghiệm thu ở giai đoạn Backend.
- **Kết luận:** 15/15 regression PASS chỉ xác nhận phạm vi test đã đăng ký, không đồng nghĩa toàn bộ Admin Product Management 11 chức năng đã hoàn tất. Cần triển khai và kiểm thử các API còn thiếu theo API Design trước khi chốt Backend acceptance.
- Chưa sửa runtime code trong bước đối chiếu này; không thay đổi schema/migration, không thao tác Official DB và không merge vào `main`.


### Triển khai Admin Product Bulk Delete – 23/12/2026

- Bổ sung `POST /api/v1/admin/products/bulk-delete` trên nhánh `feature/admin-customer-management`.
- Validation: nhận danh sách 1–100 Product UUID, từ chối ID trùng và field ngoài hợp đồng; route yêu cầu ADMIN thông qua Admin router và CSRF.
- Xử lý từng Product trong transaction riêng để hỗ trợ partial success. Khóa Product row; từ chối hard-delete nếu Product đã có OrderItem hoặc bất kỳ Variant nào có InventoryAdjustment. Product đủ điều kiện sẽ xóa CartItem liên quan trước, sau đó xóa Product.
- Lấy ảnh trước khi xóa và gọi lifecycle cleanup sau commit để abort embedding jobs và dọn file ảnh; lỗi dọn file được ghi log kỹ thuật, không báo xóa DB thất bại khi Product đã xóa.
- Ghi một AuditLog tổng hợp cho cả request với số lượng yêu cầu/xóa/thất bại và chi tiết kết quả; partial failure được đánh dấu AuditResult FAILURE.
- Thêm unit validation và HTTP E2E bao phủ quyền truy cập, CSRF, payload lỗi, partial success, bảo vệ lịch sử tồn kho, Product không tồn tại, xóa CartItem và AuditLog tổng hợp. Đã đăng ký E2E mới vào `test:admin-product`.
- **Chưa có kết quả chạy test sau commit**; cần người dùng pull nhánh và chạy `npm run test:admin-product` trong Backend Development trước khi xem tính năng này là PASS.
- Chưa thay đổi Prisma Schema/migration, không thao tác Official DB và không merge vào `main`.


### Triển khai Admin Product Create – 23/12/2026

- Bổ sung `POST /api/v1/admin/products` dùng multipart/form-data, CSRF, ADMIN authorization kế thừa từ Admin router và middleware upload ảnh hiện có.
- Validation metadata: tên, mô tả tùy chọn, Category/Team UUID, Season tùy chọn, shirtType, giá VND số nguyên, danh sách size/stock; từ chối size trùng không phân biệt hoa thường, stock/price âm hoặc không nguyên, field ngoài hợp đồng.
- Bắt buộc ít nhất một ảnh JPG/JPEG/PNG hợp lệ; tối đa 10 file theo giới hạn middleware 10 MiB/file. Hỗ trợ metadata thứ tự và ảnh chính; nếu không gửi metadata thì ảnh đầu tiên được chọn làm ảnh chính.
- Transaction kiểm tra Category/Team ACTIVE và Season ACTIVE nếu có; tạo Product với ProductCode từ DB sequence, Product/Variant ACTIVE, size chuẩn hóa uppercase; tạo ProductImage PENDING; tạo InventoryAdjustment MANUAL cho từng Variant có stock ban đầu > 0; ghi AuditLog `ADMIN_PRODUCT_CREATED`.
- Sau commit đọc snapshot Product/Variant/Image rồi lên lịch embedding bất đồng bộ. Lỗi lên lịch trả 503 và Technical Log nhưng không rollback Product đã commit. Nếu transaction thất bại, dọn file ảnh đã finalize.
- Bổ sung unit validation cho metadata và multipart image, HTTP E2E tạo Product có 2 size, stock ban đầu, ảnh chính, ProductCode sinh tự động và AuditLog. Đã đăng ký vào `test:admin-product`.
- **Chưa có kết quả chạy test sau các thay đổi này**. Cần chạy `npm run test:admin-product` trước; chỉ khi PASS mới chạy lại `npm run test:backend`.
- Kết hợp với Bulk Delete ở mục trước, hai API mới hiện đang chờ xác nhận kiểm thử trên Development DB. Không thay đổi Prisma Schema/migration, không thao tác Official DB và không merge `main`.


### Sửa fixture Admin Product Bulk Delete E2E – 23/12/2026

- Lần chạy đầu `npm run test:admin-product`: 16/17 PASS, 1 FAIL tại bước chuẩn bị fixture InventoryAdjustment trong `admin-product-bulk-delete.http.e2e.test.js`.
- Nguyên nhân: fixture tạo InventoryAdjustment với `quantityBefore = quantityAfter = 0`, vi phạm CHECK constraint `chk_inventory_adjustments_quantities_different`. Đây là lỗi dữ liệu test, không phải lỗi endpoint bulk-delete.
- Đã sửa fixture: cập nhật Variant tồn kho lên 1, sau đó tạo MANUAL adjustment từ 0 lên 1. Giữ nguyên mục đích kiểm thử Product có lịch sử điều chỉnh tồn kho phải bị bảo vệ khi bulk-delete.
- Commit sửa test: `da6326a`. **Chưa có kết quả chạy lại**, cần pull và chạy lại `npm run test:admin-product`.


### Xác nhận Admin Product Create/Bulk Delete và Full Backend Regression – 23/12/2026

- Người dùng đã chạy `npm run test:admin-product` sau khi cập nhật fixture Bulk Delete: 16/17 test PASS, còn 1 test thất bại do dữ liệu fixture InventoryAdjustment có quantityBefore và quantityAfter cùng bằng 0, vi phạm CHECK constraint `chk_inventory_adjustments_quantities_different`.
- Đã sửa fixture trong HTTP E2E: thiết lập tồn kho Variant từ 0 lên 1 và tạo InventoryAdjustment MANUAL với quantityBefore = 0, quantityAfter = 1. Đây là lỗi chuẩn bị dữ liệu test, không phải lỗi nghiệp vụ của API Bulk Delete.
- Sau đó người dùng xác nhận `npm run test:admin-product` đã chạy lại thành công (cả 17 test PASS; bao gồm Product Create, Bulk Delete, validation và Admin Product HTTP E2E).
- Người dùng tiếp tục xác nhận `npm run test:backend`: **toàn bộ 15/15 nhóm regression PASS** trên Development DB qua Development Guard. Các nhóm bao gồm Catalog, Auth, Admin Product, Admin Inventory, Admin Order, Customer Checkout, Customer Order, Customer Cart, Customer Profile, Admin Customer, Admin Dashboard, Coupons, Notifications, Audit Logs và Admin Settings.
- Kết quả xác nhận các test unit/validation, integration và HTTP E2E hiện có trong runner đều PASS; không thay thế kiểm thử tải/hiệu năng (mục tiêu NFR 20 người dùng đồng thời), kiểm thử Admin login song song, kiểm thử backup/recovery hoặc xác nhận toàn bộ Acceptance Criteria.
- Tiếp tục hoàn thiện các tiêu chí Admin Product Management còn thiếu theo API Design: Copy Product, Bulk Copy, Import/Export; sau đó chuyển sang đối chiếu Frontend criteria ADM-AC-33–35 và ma trận Acceptance Criteria toàn hệ thống.
- Không thay đổi Prisma Schema/migration trong đợt sửa fixture; không thao tác Official DB và không merge vào `main`. Nhánh làm việc vẫn là `feature/admin-customer-management`.


### Triển khai Admin Product Copy và Bulk Copy – 23/12/2026

- Bắt đầu triển khai hai endpoint theo API Design trên `feature/admin-customer-management`:
  - `POST /api/v1/admin/products/:productId/copy`
  - `POST /api/v1/admin/products/bulk-copy`
- Copy tạo Product mới để Database tự sinh ProductCode; sao chép metadata (name, description, Category, Team, Season, shirtType, price) và danh sách size Variant; stock của Variant đặt 0; Product và Variant đặt INACTIVE để không được bán trước khi Admin kiểm tra/kích hoạt.
- Bulk Copy nhận 1–100 Product UUID duy nhất, xử lý mỗi nguồn trong transaction riêng để có partial success; trả danh sách copied/failed và summary. Single Copy và Bulk Copy yêu cầu CSRF, quyền ADMIN kế thừa từ Admin route group.
- Single Copy ghi AuditLog trong cùng transaction tạo Product. Bulk Copy ghi một AuditLog tổng hợp sau khi xử lý.
- Các commit triển khai: `b13c442` (service), `4834d57` (controller), `0355b99` (validation), `c27d4a9` và `08a822c` (routes).
- **Chưa có validation/HTTP E2E tests mới và chưa chạy runtime test.** Cần bổ sung kiểm thử source không tồn tại, metadata/variant copy, stock 0, trạng thái INACTIVE, CSRF/authorization, duplicate IDs, partial success và AuditLog.
- **Giới hạn cần hoàn thiện:** bản copy hiện tại chưa sao chép ProductImage. Không tái sử dụng trực tiếp URL file nguồn vì có thể khiến thao tác xóa sản phẩm nguồn xóa nhầm ảnh đang được sản phẩm copy tham chiếu. Cần bổ sung cơ chế nhân bản file vật lý an toàn và tạo ProductImage/embedding lifecycle trước khi coi Copy hoàn tất.
- Không thay đổi Prisma Schema/migration, không thao tác Official DB và không merge vào `main`.


### Hoàn thiện Admin Product Copy/Bulk Copy – nhân bản ảnh và bổ sung E2E (23/12/2026)

- Nâng cấp `copyAdminProduct` và `bulkCopyAdminProducts`: đọc từng ảnh hiện tại của Product nguồn bằng storage key đã validate; tạo file mới với UUID mới trong `storage/products`; không dùng chung URL/file với Product nguồn.
- Transaction khóa Product nguồn, đọc lại metadata/Variant/ProductImage và xác nhận danh sách ảnh không đổi so với snapshot dùng để chuẩn bị file. Nếu Product/ảnh nguồn đã bị xóa hoặc thay đổi trong lúc chuẩn bị, transaction bị từ chối và file ảnh bản sao được dọn.
- Tạo ProductImage mới cho Product copy với URL độc lập, giữ isPrimary/displayOrder; embeddingStatus bắt đầu PENDING và mỗi ảnh được đăng ký qua `startNewImageEmbedding` sau commit. Không copy pending replacement URL; chỉ nhân bản ảnh đang là ảnh hiện hành.
- Nếu tác vụ embedding không được đăng ký, Product đã commit vẫn được báo là đã copy; trường `embeddingScheduling` trả `PARTIAL_FAILURE` để tránh báo nhầm bản copy thất bại và tạo bản trùng khi người dùng retry. Bulk Copy vẫn xử lý từng Product riêng và tổng hợp AuditLog.
- Bổ sung validation test Bulk Copy: 1–100 UUID duy nhất, từ chối danh sách rỗng, trùng ID, UUID lỗi, field thừa và quá 100 phần tử.
- Bổ sung `backend/test/admin-product-copy.http.e2e.test.js`: kiểm tra Admin/Customer/Guest, CSRF, metadata và Variant copy, ProductCode mới, trạng thái INACTIVE, stock 0, ProductImage URL/file độc lập và nội dung file giống nguồn, embedding PENDING, AuditLog, Bulk Copy partial success và duplicate ID.
- Đăng ký E2E mới trong task `test:admin-product`.
- Các commit phần hoàn thiện Copy/Bulk Copy: `9c7b7ae`, `3e57178`, `17123d5`, `23b17ce`, `4eee52d`, `1de11e1`.
- **Trạng thái kiểm thử:** chưa thể chạy Node/Prisma trên Development DB từ phiên làm việc này. Các test mới chỉ được thêm vào source, chưa được xác nhận PASS. Sau khi pull nhánh, bắt buộc chạy `npm run test:admin-product`; nếu PASS mới chạy `npm run test:backend`.
- Không thay đổi Prisma Schema/migration, không thao tác Official DB, không xóa dữ liệu/file cục bộ và không merge vào `main`.

- **Cập nhật sau rà soát source:** response Product Copy đã include `embeddingStatus` của ảnh; E2E không giả định worker embedding bất đồng bộ luôn dừng ở PENDING mà chấp nhận các trạng thái hợp lệ trong lifecycle. Commits bổ sung: `e9ba919`, `468ca68`. Latest branch commit tại thời điểm ghi nhận: `468ca68`.


### Admin Product Import/Export – triển khai Backend (23/12/2026)

- Thêm `POST /api/v1/admin/products/import` với multipart field `file`; hỗ trợ XLSX/JSON/XML, giới hạn upload 10 MB và 5.000 bản ghi.
- Parser JSON nhận mảng hoặc object `{ products: [] }`; XML nhận `<products><product>…</product></products>` và từ chối DTD/ENTITY; XLSX đọc worksheet đầu tiên theo cấu trúc sheet1/sharedStrings, có giới hạn giải nén và kiểm tra đường dẫn entry ZIP.
- Mỗi bản ghi validate độc lập và tạo trong transaction riêng. Category/Team/Season phải ACTIVE; ProductCode luôn do Database sinh, trạng thái Product/Variant ACTIVE, mọi stock khởi tạo bằng 0 dù file có gửi stock/status cũ. Không tạo InventoryAdjustment cho tồn kho 0. Có AuditLog cho từng Product tạo thành công.
- Import response gồm tổng số bản ghi, thành công/thất bại, lý do theo từng row và nội dung JSON để Frontend tải tệp các bản ghi lỗi rồi chỉnh sửa/import lại.
- Thêm `GET /api/v1/admin/products/export` hỗ trợ keyword/status/category/team/season/shirtType và sortBy/sortOrder; format XLSX/JSON/XML (mặc định XLSX), giới hạn 5.000 Product/file.
- Export XLSX sử dụng streaming ZIP/XML writer được tái sử dụng từ module AuditLog; JSON có dạng `{ products: [] }`; XML có nested variants. Dữ liệu Export không chứa ảnh; Import cũng không tạo ảnh, cần bổ sung ảnh qua API Product sau khi nhập.
- Không thêm package, không đổi Prisma Schema/migration, không tạo ImportHistory; các API kế thừa Admin authentication, Import yêu cầu CSRF.
- Bổ sung unit tests cho schema, JSON/XML/XLSX parser và XLSX round-trip; bổ sung HTTP E2E cho authorization/CSRF, import partial success, ProductCode mới, stock 0 và export 3 định dạng. Đăng ký trong `test:admin-product`.
- Cập nhật API Design mô tả hợp đồng Import/Export và giới hạn.
- **Trạng thái kiểm thử:** code và test mới đã được push lên branch nhưng chưa chạy trên Development DB. Kết quả PASS trước đó của user không bao gồm các thay đổi Import/Export này. Sau khi pull, chạy `npm run test:admin-product`, rồi `npm run test:backend`; kiểm tra thêm `npm run test:audit-logs` nếu muốn khoanh vùng regression của XLSX writer.
- Chưa merge vào `main`; không thao tác Official DB hoặc dữ liệu cục bộ.

- Rà soát bổ sung: giới hạn số ZIP entries của XLSX và tổng kích thước XML giải nén, chỉ giải nén worksheet/sharedStrings cần thiết; sanitize control characters khi xuất XML; giữ thứ tự Export theo sort của SQL. Latest code commit: `0d7ce33`. Các test mới vẫn đang chờ chạy ở Development.

### Xác nhận Backend Regression và khởi tạo Frontend Admin – 23/12/2026

- Người dùng xác nhận **tất cả kết quả kiểm thử vừa chạy đều PASS**, sau yêu cầu chạy `npm run test:admin-product` và `npm run test:backend`. Ghi nhận kết quả mới nhất: Admin Product suite PASS và Backend full regression PASS (15/15 nhóm). Kết quả này bao gồm các thay đổi Copy/Bulk Copy và Import/Export đã được đăng ký trong Admin Product test runner.
- Chuyển sang Frontend vì `frontend/src/App.jsx` trước đó chỉ là trang placeholder, chưa có giao diện quản trị có thể sử dụng.
- Đã triển khai nền tảng frontend trên cùng nhánh:
  - `frontend/src/services/api.js`: API client dùng `credentials: include`, xử lý envelope success/error, lấy CSRF token và gửi `X-CSRF-Token` cho login/logout mutation; API base lấy từ `VITE_API_BASE_URL`, mặc định `http://localhost:5000/api`.
  - `frontend/src/App.jsx`: khôi phục phiên qua `GET /v1/auth/me`, đăng nhập qua CSRF + `POST /v1/auth/login`, chỉ cho phép tài khoản ADMIN vào workspace, đăng xuất qua API; trang quản lý sản phẩm gọi `GET /v1/admin/products`.
  - Bảng sản phẩm hỗ trợ keyword, status filter, sort field/order, page size 10/15, pagination và trạng thái loading/error/empty.
  - Bộ chọn ẩn/hiện cột lưu preference bằng localStorage; phím tắt `/` hoặc Ctrl+K tìm kiếm, `?` mở trợ giúp và Esc đóng trợ giúp/menu. Đây là bước triển khai ban đầu cho ADM-AC-33–35, chưa thay thế nghiệm thu đầy đủ theo Acceptance Criteria.
  - `App.css`, `index.css`, `index.html` được thay từ giao diện Vite placeholder sang Admin workspace responsive, metadata tiếng Việt.
- Các commit Frontend hiện tại: `d5ff456` (API client), `ecbe235` (App/login/product workspace), `f4354ba` (styles), `0792695` (global CSS), `6595795` (HTML metadata). Latest branch commit: `6595795095c296e28571163f99dccd9983b4f940`.
- **Trạng thái kiểm thử Frontend: CHƯA CHẠY trong môi trường local**. Cần người dùng pull nhánh rồi chạy `cd frontend; npm run lint; npm run build`. Sau đó kiểm tra tích hợp thật với Backend đang chạy tại `http://localhost:5000` và `FRONTEND_URL=http://localhost:5173` (hoặc cấu hình URL tương ứng).
- Phạm vi hiện tại chưa có Product detail/create/edit, image management UI, import/export UI, bulk actions hoặc các trang quản trị khác; nút “Thêm sản phẩm” đang disabled có chủ đích, không giả lập chức năng chưa triển khai.
- Không thêm dependency, không đổi Prisma Schema/migration, không thao tác Official DB, không xóa dữ liệu/file cục bộ và không merge vào `main`.


### Hoàn thiện Backend Acceptance – 23/12/2026 (đang chờ kiểm thử)

- Xác định lại ranh giới giai đoạn: Frontend thuộc **Giai đoạn 5**, không phải điều kiện hoàn thành Giai đoạn 4. Các commit Frontend Admin đã có ở cùng nhánh chỉ được theo dõi trong mục Giai đoạn 5.
- Bổ sung notification-events.service.js: Notification có retry 3 lần, delay tăng dần, idempotency theo eventKey; AuditLog có retry 3 lần và không throw làm rollback nghiệp vụ đã commit.
- Bổ sung Admin Notification producers: đơn hàng mới, đơn Pending Confirmation quá 24 giờ (scheduler quét 15 phút/lần), tồn kho vừa chuyển xuống ngưỡng thấp/hết hàng, embedding ảnh thất bại, lỗi chức năng quan trọng đạt 3 lần/5 phút và cảnh báo bảo mật theo 5 lần/10 phút.
- Bổ sung Security AuditLog cho Admin login thành công/thất bại và truy cập Admin trái quyền; không khóa Admin tự động. Incident được deduplicate và reset khi ghi nhận recovery thành công.
- Customer Notification hỗ trợ lọc theo nhóm Order/Account; Admin/Customer notification list mặc định 10 item/trang.
- Tách AuditLog/Notification ra sau transaction trong Customer lock/unlock, Admin Profile, Admin Settings, Product create/update/status/stock, Product import/copy/bulk-copy/bulk-delete và các luồng Order liên quan; lỗi ghi AuditLog không rollback nghiệp vụ đã commit.
- Bổ sung unit tests cho Notification/AuditLog retry, security alert thresholds, recovery/deduplication, overdue-order scheduler và embedding failure callback.
- Bổ sung Auth HTTP E2E cho hai request Admin login thực sự đồng thời; bổ sung Checkout HTTP E2E cho ba Customer đặt hàng cạnh tranh với tồn kho giới hạn (2 thành công, 1 thất bại, không oversell).
- Bổ sung npm run test:nfr-load: đo 20 request đồng thời, 10 request thông thường đồng thời và latency Admin Dashboard trên Development DB. Đây là smoke test cục bộ; chưa có kết quả đo.
- **Kiểm thử sau các thay đổi trong mục này CHƯA ĐƯỢC CHẠY.** Kết quả 15/15 nhóm PASS trước đó không bao gồm các thay đổi mới này.
- Cần chạy trên Backend Development: npm run test:notifications; npm run test:auth; npm run test:admin-product; npm run test:customer-checkout; npm run test:admin-settings; npm run test:backend; npm run test:nfr-load.
- **Khoảng việc không thuộc phạm vi Backend API Giai đoạn 4:** automated PostgreSQL backup/restore và thông báo nhóm Backup được hoàn thiện cùng quy trình vận hành tại Giai đoạn 8; kiểm thử tích hợp xuyên Frontend/Backend/AI và nghiệm thu NFR toàn hệ thống thuộc Giai đoạn 7. API Design không định nghĩa Backup API/BackupLog/BackupHistory.
- Không thay đổi Prisma Schema/migration, không thao tác Official DB, không xóa dữ liệu/file cục bộ và không merge vào main.

### Xác nhận Regression Backend và NFR Load Smoke – 23/12/2026

- Người dùng đã xác nhận toàn bộ lệnh hồi quy Backend sau đợt hoàn thiện cuối đều PASS: `npm run test:backend`, bao gồm 15/15 nhóm regression.
- Người dùng chạy `npm run test:nfr-load` trên local Development DB và xác nhận PASS: 1/1 test; 20 người dùng mô phỏng, 10 request đồng thời; public API max 236,6 ms, nhóm 10 request max 81,3 ms, Admin Dashboard max 30,2 ms; tổng thời gian test 1.671,8 ms.
- Các số liệu trên là **load smoke test cục bộ**, không thay thế kiểm thử tải production hoặc bài kiểm thử sức chịu tải kéo dài.
- Kết quả này xác nhận regression và NFR smoke test thuộc Backend đã đạt tại môi trường local Development DB. Chưa tuyên bố nghiệm thu toàn bộ Giai đoạn 4 cho đến khi hoàn tất rà soát cuối: xác nhận migration status/schema trên đúng Development DB, kiểm tra cấu hình session cookie/CSRF/CORS và reverse proxy theo môi trường triển khai, rà soát các Acceptance Criteria còn lại và cập nhật ma trận truy vết.- Backup/restore vận hành thuộc Giai đoạn 8; kiểm thử tích hợp Frontend–Backend–AI và nghiệm thu NFR toàn hệ thống thuộc Giai đoạn 7. Frontend thuộc Giai đoạn 5 và không phải điều kiện để chốt riêng Backend Giai đoạn 4.
- Không thao tác Official DB, không thay đổi schema/migration trong cập nhật tiến độ này, không xóa dữ liệu/file cục bộ và không merge vào `main`.


### Xác nhận Prisma Migration Status và rà soát cấu hình bảo mật – 23/12/2026

- Người dùng chạy `npm run prisma:dev:status` qua Development Guard và nhập chính xác identity `localhost:5433/nnkb_football_shop_dev`; Prisma xác nhận tìm thấy 6 migrations và `Database schema is up to date!`. Shadow database được reset theo thiết kế của lệnh status; không có thao tác lên Official DB.
- Đã rà soát source trên branch `feature/admin-customer-management`:
  - Session dùng PostgreSQL store; cookie có `HttpOnly=true`, `SameSite=Lax`, `Secure=true` khi `NODE_ENV=production`, thời hạn 24 giờ.
  - CORS chỉ phản hồi origin khớp `FRONTEND_URL`, bật credentials; production bắt buộc khai báo FRONTEND_URL hợp lệ.
  - CSRF yêu cầu Origin hoặc Referer khớp frontend origin, đồng thời so sánh synchronizer token bằng `timingSafeEqual`.
  - Production startup yêu cầu `DATABASE_URL`, `SESSION_SECRET`, `FRONTEND_URL`; development startup nạp riêng `backend/.env.development` và kiểm tra đúng DB/role Development.
- Điểm cần chốt trước triển khai thật: source `app.js` chưa cấu hình Express `trust proxy`. Nếu TLS kết thúc ở reverse proxy/load balancer, cần xác định topology và số proxy tin cậy để cấu hình chính xác; không tự đặt giá trị `trust proxy` khi chưa biết hạ tầng. Nếu chạy HTTPS trực tiếp tại Node, rủi ro này không áp dụng theo cùng cách.
- Cần xác nhận Frontend và Backend được triển khai cùng site hay khác site. Cookie hiện dùng `SameSite=Lax`; nếu khác site, cấu hình cookie/CORS/CSRF cần được thiết kế lại đồng bộ (không tự chuyển sang `SameSite=None` khi chưa có HTTPS và topology rõ ràng).
- `backend/.env.example` được README mô tả là cấu hình cho `backend/.env` production; development phải dùng riêng `backend/.env.development.example`. Vì vậy không đổi template này sang DB Development một cách mù quáng; phải tiếp tục giữ quy tắc không sao chép URL Official DB sang môi trường development.
- **Trạng thái Giai đoạn 4:** regression 15/15 PASS; NFR load smoke PASS; Prisma migration status PASS (6 migrations). Chưa đánh dấu hoàn thành cho đến khi chốt topology reverse proxy/cookie, hoàn tất truy vết Acceptance Criteria Backend và ghi rõ các tiêu chí thuộc Giai đoạn 5/7/8 được loại khỏi nghiệm thu riêng Giai đoạn 4.
- Không thay đổi source nghiệp vụ hoặc Prisma Schema/migration trong lần cập nhật này; không thao tác Official DB, không xóa dữ liệu/file cục bộ và không merge vào `main`.


### Đồng bộ README và xác nhận phạm vi demo local – 23/12/2026

- Làm rõ môi trường demo của nhóm là chạy local trên cùng máy: Frontend `localhost:5173`, Backend `localhost:5000`, AI Service `localhost:8000`, PostgreSQL/pgvector qua Docker tại cổng host `5433`. Không cần hosting/tên miền công khai cho buổi demo trên máy nhóm.
- Rà soát source cấu hình:
  - Session cookie: `HttpOnly=true`, `SameSite=Lax`, `Secure` phụ thuộc `NODE_ENV`; vì demo dùng HTTP local và không chạy production mode nên cookie `Secure=false`.
  - CORS chỉ cho phép origin khớp `FRONTEND_URL`, bật credentials; mặc định development origin là `http://localhost:5173`.
  - CSRF vẫn được áp dụng cho request thay đổi dữ liệu; không tắt CSRF khi demo.
  - Backend lắng nghe cổng `PORT`, mặc định 5000; AI Service theo hướng dẫn README chạy cổng 8000.
  - Không cần `trust proxy` khi truy cập trực tiếp localhost, không qua reverse proxy/TLS termination.
- Cập nhật mục 8 README để thay nội dung trạng thái Backend/Auth cũ đã lỗi thời bằng danh sách phân hệ hiện có, kết quả regression 15/15, NFR load smoke, migration status và phạm vi nghiệm thu còn lại.
- Đã đọc `docs/acceptance-criteria.md`: có tiêu chí Admin, Customer, Inventory, AI Visual Search và NFR; cần phân loại Backend API so với UI/Frontend, tích hợp toàn hệ thống và vận hành backup/restore. Không đánh dấu các tiêu chí UI hoặc Stage 7/8 là thiếu sót của riêng Backend Giai đoạn 4.
- Commit README: `ea38251ef4d9195cc06b814f674e4226071417b8` (`docs(readme): refresh backend and local demo status`).
- Chưa thay đổi source nghiệp vụ, schema/migration hoặc dữ liệu; không truy cập Official DB; không merge vào `main`.
- Công việc tiếp theo: lập ma trận truy vết tiêu chí Backend Giai đoạn 4 từ Acceptance Criteria đến module/API/test evidence; xác minh từng tiêu chí còn thiếu thay vì suy luận hoàn thành chỉ từ tổng số test suite.


### Hoàn thiện AI Visual Search – giới hạn lượt theo Customer và IP – 23/12/2026

- Đối chiếu `AI-AC-12` với source phát hiện trước thay đổi: Visual Search đã có IP rate limit 5 request/phút và concurrency limit 2, nhưng route chưa nạp Session/Customer nên chưa áp dụng quota độc lập theo tài khoản Customer.
- Đã triển khai trên nhánh `feature/admin-customer-management`:
  - Thêm `optional-authenticate.middleware.js`: Guest không có Session tiếp tục truy cập public endpoint; request có Session được xác thực qua middleware hiện hành và nạp `req.account`, đồng thời vẫn áp dụng quy tắc tài khoản bị khóa/Session không hợp lệ.
  - Giữ IP limiter 5 request/phút cho mọi caller.
  - Thêm Customer account limiter 5 request/phút, key theo account ID; chỉ áp dụng cho role CUSTOMER. Admin/Guest không bị áp quota account.
  - Gắn thứ tự middleware: IP limiter → optional authentication → Customer account limiter → concurrency limiter → upload/validation/controller. Như vậy IP quota được kiểm tra trước khi truy vấn Account.
  - Bổ sung unit test cho quota độc lập theo Customer (một Customer bị 429 ở request thứ 6, Customer khác vẫn có quota riêng, Guest/Admin không chịu account quota) và giới hạn concurrency tối đa 2, giải phóng slot idempotent trên finish/close.
  - Đăng ký task `test:ai-visual-search` và đưa vào `test:backend` (dự kiến tăng từ 15 lên 16 nhóm regression sau khi chạy xác nhận).
  - Cập nhật API Design mô tả IP quota và account quota độc lập.
- Các commit triển khai:
  - `2e76620471e5abca411d4b6e04e13d1d682b101b` optional authentication middleware.
  - `e2dcd360d4021e6edf121a7a2dec3d05a6b88b99` account rate limiter.
  - `fb7e1fb74f907213cbf1b9319cd7ce67727a370c` route middleware order.
  - `a04b928667c8f37af907c7ce2cd7b95008472833` regression task registration.
  - `4f9ea815fd7718182d254449c1c2b9b3b6c81703` Customer quota unit test.
  - `4c92f89f9001bc9166ab9d07e0fd423b7de6cabe` npm script.
  - `8c9aea77ac374e20b8919ff8dbcce5e6bc96d6ed` concurrency unit test.
  - `6d4aeb978adf049baffe5525c9f0420bddc6ae58` API Design.
- **Trạng thái xác minh:** code và test đã được thêm nhưng chưa chạy trong môi trường local của người dùng. Chưa ghi nhận PASS cho task mới hoặc regression tổng thể sau thay đổi.
- Không thay đổi Prisma Schema/migration, không thao tác dữ liệu Database, không truy cập Official DB và không merge vào `main`.


### Xác nhận AI Visual Search rate limit và Backend Regression 16/16 – 23/12/2026

- Người dùng đã chạy lại `npm run test:backend` trên Development local và xác nhận **tất cả đều PASS** sau khi thêm `test:ai-visual-search` vào regression runner.
- Regression runner hiện gồm 16 nhóm: AI Visual Search, Catalog, Auth, Admin Product, Admin Inventory, Admin Order, Customer Checkout, Customer Order, Customer Cart, Customer Profile, Admin Customer, Admin Dashboard, Coupons, Notifications, Audit Logs và Admin Settings.
- Kết quả xác nhận mới bao gồm unit test quota Visual Search 5 request/phút theo IP cho mọi caller, quota độc lập 5 request/phút theo Customer account, và concurrency tối đa 2. Guest/Admin không chịu account quota; mỗi Customer có quota riêng.
- README đã được đồng bộ từ 15/15 lên 16/16 nhóm regression.
- Không có thay đổi Prisma Schema/migration; không cần reset database. Không thao tác Official DB, không xóa dữ liệu/file local và không merge vào `main`.
- Tiếp tục rà soát Acceptance Criteria Backend theo module và bằng chứng API/E2E; PASS của regression không tự động đồng nghĩa mọi tiêu chí nghiệm thu đã được chứng minh.


### Rà soát ORDER-AC-36 – bổ sung người thực hiện giao thất bại – 23/12/2026

- Đối chiếu `ORDER-AC-36` với API Customer Order phát hiện GET `/api/v1/orders/:orderId` đã trả `reason` và `attemptedAt` trong DeliveryFailure nhưng thiếu tên Admin thực hiện, dù bảng `delivery_failures` đã có `admin_id` và quan hệ Prisma `admin`.
- Sửa `customer-order.service.js` để select quan hệ Admin và trả `admin.fullName` trong từng DeliveryFailure; không cần thêm cột, migration hoặc thay đổi schema.
- Bổ sung HTTP E2E trong `test/customer-order.http.e2e.test.js`: tạo DeliveryFailure gắn Admin fixture, gọi Customer Order detail và assert reason, thời điểm, tên Admin. Cleanup fixture theo thứ tự an toàn.
- Cập nhật API Design mô tả đầy đủ trường Admin trong DeliveryFailure.
- **Trạng thái kiểm thử:** người dùng đã xác nhận `npm run test:backend` PASS toàn bộ sau khi bổ sung HTTP E2E này. Vì `test:customer-order` nằm trong danh sách regressionTaskNames, bài kiểm thử ORDER-AC-36 đã được thực thi trong lần regression mới nhất. Không ghi nhận lỗi.
- Không thay đổi Prisma Schema/migration; không thao tác Official DB, không xóa dữ liệu/file local và không merge vào `main`.

### Xác nhận Backend Regression sau bổ sung Customer Order E2E – 23/12/2026

- Người dùng xác nhận chạy `npm run test:backend` trên Development local: **toàn bộ 16/16 nhóm regression PASS**, không có nhóm thất bại.
- Regression runner gọi `test:customer-order`; task này bao gồm validation tests và `test/customer-order.http.e2e.test.js`. Do đó HTTP E2E mới cho `ORDER-AC-36` (DeliveryFailure reason, attemptedAt và tên Admin thực hiện) đã được chạy trong lượt regression này.
- Auth HTTP E2E cũng PASS trong lượt regression mới nhất. Trước đó đã có một lần chạy đơn lẻ thất bại ở assertion hai Admin login đồng thời (kỳ vọng 1 session hoạt động, quan sát 2), nhưng lần chạy `test:auth` tiếp theo PASS 9/9 và full regression mới nhất PASS. Chưa đủ bằng chứng để kết luận nguyên nhân gốc đã được loại bỏ; tiếp tục theo dõi nếu lỗi tái diễn.
- Không thay đổi Prisma Schema/migration; không cần reset Development DB. Không truy cập Official DB, không xóa dữ liệu/file local và không merge vào `main`.
- **Trạng thái tiếp theo:** tiếp tục kiểm toán truy vết Acceptance Criteria Backend và đối chiếu cấu hình demo local. Regression PASS là bằng chứng thực thi test, không thay thế việc rà soát độ bao phủ từng AC.

### Mở rộng truy vết CUS-AC-50..58 – Customer tự xóa tài khoản – 23/12/2026

- Kiểm tra `customer.service.js`, `customer.routes.js` và HTTP E2E hiện có: luồng tự xóa đã có kiểm tra Customer đang Active qua `authenticate`, xác minh mật khẩu, chặn Order Pending Confirmation/Confirmed/Shipping, transaction xóa Account và thu hồi session, nhưng bằng chứng E2E chưa bao phủ đầy đủ rollback, đăng ký lại email, dữ liệu giao dịch phụ thuộc và bảo toàn thống kê tổng hợp.
- Mở rộng `backend/test/customer-profile-address.http.e2e.test.js` để kiểm tra:
  - Customer LOCKED không thể gọi API tự xóa; session bị thu hồi.
  - Nhiều session của Customer được giữ nguyên khi transaction xóa thất bại và đều bị thu hồi khi xóa thành công.
  - Dùng một quan hệ `SystemConfiguration.updatedByAdminId` có FK RESTRICT làm điều kiện gây lỗi ở bước xóa Account; xác nhận transaction rollback giữ Account, Address, Order, OrderItem, Cart, CartSyncRequest và session.
  - Khi xóa thành công, xác nhận cascade xóa Address, Cart/CartItem, CartSyncRequest, Order lịch sử, OrderItem, OrderStatusHistory, CODPayment, DeliveryFailure và Notification Customer.
  - Xác nhận BusinessStatistic tổng hợp vẫn tồn tại; thao tác xóa thành công không tạo AuditLog hoặc Notification Admin.
  - Session cũ không thể gọi API sau khi xóa; Guest có thể đăng ký lại bằng email cũ và nhận Account ID mới.
- File kiểm thử đã được cập nhật trên branch `feature/admin-customer-management`; task `test:customer-profile` hiện đã được đăng ký trong `test:backend`, nên full regression sẽ thực thi các kiểm tra mới.
- **Trạng thái xác minh:** Người dùng đã chạy `npm run test:customer-profile` trên Development local và xác nhận **7/7 PASS**. Log P2003 là lỗi FK RESTRICT có chủ đích; test tổng thể thành công. Chưa chạy lại full regression sau phần bổ sung AI Visual Search E2E mới nhất.
- Không thao tác Official DB, không xóa dữ liệu/file local và không merge vào `main`.

- **Sửa lỗi sau lượt kiểm thử đầu tiên:** test gọi nhầm Prisma delegate `prisma.codPayment`; model `CODPayment` được Prisma Client expose dưới tên `prisma.cODPayment`. Đã sửa tại commit `5a9a967`. Sau khi pull đến `3c26776`, người dùng xác nhận `npm run test:customer-profile` PASS 7/7; P2003 là lỗi FK có chủ đích và test đã xác nhận rollback thành công.


### Bổ sung AI Visual Search HTTP E2E – 23/12/2026

- Sau khi Customer Profile tự xóa tài khoản đã PASS 7/7, tiếp tục rà soát AI Visual Search và xác định regression trước mới chứng minh quota/concurrency middleware; chưa có HTTP E2E cho upload ảnh, gọi AI Service và truy vấn pgvector.
- Bổ sung backend/test/ai-visual-search.http.e2e.test.js:
  - Khởi tạo AI Service giả lập trong test, xác minh endpoint nội bộ và X-Internal-Service-Key; trả embedding CLIP 512 chiều.
  - Tạo fixture Product/ProductImage và vector embedding trong Development DB; gửi multipart image qua API HTTP và xác nhận Guest/Customer đều nhận đúng Product match từ pgvector.
  - Kiểm tra AI Service trả lỗi 503 được Backend xử lý thành lỗi HTTP 500 tổng quát; ảnh sai định dạng và request thiếu file bị từ chối trước khi gọi AI.
  - Cleanup fixture Account/Product/Category/Team/session; không thay đổi cấu hình threshold hiện có.
- Đăng ký HTTP E2E vào task test:ai-visual-search, do đó được chạy cùng npm run test:backend.
- Trạng thái: mới bổ sung source kiểm thử; CHƯA xác nhận chạy trên Development local. Chưa thay đổi nghiệp vụ API, Prisma Schema/migration hoặc cấu hình môi trường; không reset DB và không truy cập Official DB.
- Không xóa file/dữ liệu local và không merge vào main.

- **Điều chỉnh sau lượt chạy local đầu tiên:** Development DB không có row `AI_VISUAL_SEARCH_SIMILARITY_THRESHOLD`; Backend yêu cầu cấu hình này và trả lỗi khi thiếu. E2E fixture nay tạo tạm giá trị kiểm thử `0.5` chỉ khi chưa tồn tại, giữ nguyên row có sẵn và chỉ xóa row do chính test tạo. Đây là fixture dữ liệu trong Development DB, không thay đổi nghiệp vụ hoặc cấu hình môi trường. Đã cập nhật trong commit `3a40d27`; cần chạy lại `npm run test:ai-visual-search` để xác minh.


### Sửa fixture AI Visual Search HTTP E2E – 23/12/2026

- Người dùng chạy `npm run test:ai-visual-search`: hai unit tests rate limit/concurrency PASS; HTTP E2E dừng ở INSERT vector với PostgreSQL error `23502` do câu SQL thô không truyền cột `id` bắt buộc của `product_image_embeddings`.
- Đối chiếu Prisma Schema và integration test P3.3.2 xác nhận bảng yêu cầu UUID `id` và `updated_at`; Prisma `@default(uuid())` không tự áp dụng cho SQL thô.
- Đã sửa fixture HTTP E2E để truyền `randomUUID()` vào `id`, đồng thời đặt `updated_at = NOW()`, theo đúng mẫu INSERT của integration test hiện có. Không sửa API runtime, schema/migration hoặc dữ liệu ngoài fixture.
- Commit sửa: `0f4a496ab70df98a61a5920e381059ed73f63985` (`test(ai): provide required embedding UUID in visual search E2E`).
- **Trạng thái:** đã push lên `feature/admin-customer-management`; chưa xác nhận chạy lại. Sau khi pull, chạy `npm run test:ai-visual-search`; nếu PASS tiếp tục `npm run test:backend` và `npm run test:nfr-load`.
- Không reset DB, không thao tác Official DB, không xóa file local và không merge vào `main`.

### Xác nhận AI Visual Search HTTP E2E và Backend Regression – 23/12/2026

- Người dùng xác nhận chạy `npm run test:ai-visual-search`: **3/3 tests PASS**, gồm:
  - Customer account rate limit 5 request/phút độc lập.
  - Concurrency giới hạn tối đa 2 request và giải phóng slot đúng một lần.
  - HTTP E2E Guest/Customer upload ảnh, gọi AI Service giả lập, nhận embedding 512 chiều, truy vấn pgvector và xác minh kết quả; kiểm tra cả lỗi AI Service, ảnh không hợp lệ và thiếu file.
- Lượt chạy đầu gặp lỗi fixture SQL thiếu UUID `id` trong `product_image_embeddings`; đã bổ sung `randomUUID()` và `updated_at = NOW()`. Lượt chạy tiếp theo PASS hoàn toàn.
- Log `AI_SERVICE_AUTH_ERROR` trong E2E là lỗi xác thực AI Service được test cố ý mô phỏng; test xác nhận Backend xử lý lỗi đúng và vẫn PASS.
- Sau đó người dùng xác nhận **`npm run test:backend` PASS toàn bộ**, bao gồm nhóm AI Visual Search mới và các nhóm regression còn lại (16/16 nhóm).
- Không thay đổi Prisma Schema/migration; không yêu cầu reset DB. Không thao tác Official DB, không xóa file local và không merge vào `main`.
- Việc còn lại trước nghiệm thu Backend: chạy lại NFR load smoke sau thay đổi mới; thiết lập/kiểm tra cấu hình threshold vận hành thực tế cho AI Visual Search (fixture E2E chỉ tạo giá trị tạm khi thiếu, không thay thế cấu hình demo); tiếp tục ma trận truy vết Acceptance Criteria Backend.

### Xác nhận NFR Load Smoke sau AI Visual Search E2E – 23/12/2026

- Người dùng chạy `npm run test:nfr-load` trên local Development DB và xác nhận **1/1 test PASS**.
- Kịch bản ghi nhận 20 người dùng mô phỏng, 10 request thông thường đồng thời; public API max **363 ms**, nhóm 10 request max **109,7 ms**, Admin Dashboard max **40,8 ms**; tổng thời gian test **2.185,2 ms**.
- Đây là load smoke test cục bộ với tải mô phỏng giới hạn, không phải chứng nhận tải production hoặc kiểm thử tải kéo dài.
- Kết quả này bổ sung bằng chứng sau khi thêm AI Visual Search HTTP E2E; Backend regression trước đó cũng đã được người dùng xác nhận PASS toàn bộ 16/16 nhóm.
- Không thay đổi source nghiệp vụ, Prisma Schema/migration hoặc dữ liệu; không reset DB, không thao tác Official DB, không xóa file local và không merge vào `main`.
- Việc còn lại: thiết lập/kiểm tra cấu hình threshold vận hành thực tế cho AI Visual Search và hoàn thiện ma trận truy vết Acceptance Criteria Backend.

### Đính chính rà soát cấu hình AI Visual Search – 23/12/2026

- Rà soát lại lịch sử làm việc ngày 16/12/2026 xác nhận người dùng đã tạo cấu hình Development DB: `AI_VISUAL_SEARCH_SIMILARITY_THRESHOLD = 0.25`, mô tả “Minimum cosine similarity threshold for AI visual search.”
- Code hiện tại đã có đầy đủ đường đọc và áp dụng threshold: `system-config.service.js` đọc/validate SystemConfiguration; `ai.service.js` expose `getVisualSearchThreshold()`; `visual-search.service.js` lọc cosine similarity theo threshold.
- `backend/check-config.mjs` là script kiểm tra cấu hình threshold hiện có.
- Admin Settings `GET/PATCH /admin/settings` đã tồn tại, nhưng chỉ quản lý `shippingFee` và `lowStockThreshold`; chưa cung cấp API chỉnh AI threshold. API Design mục 20.10 hiện mô tả đúng hai field này.
- E2E test chỉ tạo tạm threshold 0.5 khi DB test không có key, bảo toàn cấu hình có sẵn và chỉ xóa fixture do test tạo. Đây không phải bằng chứng cấu hình Development DB thực tế đang thiếu.
- Đính chính trạng thái: không cần triển khai lại threshold service hoặc mặc định threshold. Việc còn lại trước khi kết luận runtime config là xác minh key/value hiện đang có trong Development DB bằng `npm run check-config` (script `backend/check-config.mjs`). Mở rộng Admin Settings để chỉnh threshold là tính năng mới, không phải lỗi thiếu cơ chế AI Visual Search hiện tại.

### Khôi phục công cụ provision AI Visual Search threshold – 23/12/2026

- Người dùng chạy `node check-config.mjs` và xác nhận Development DB thiếu `AI_VISUAL_SEARCH_SIMILARITY_THRESHOLD`; runtime config chưa được provision trong DB hiện tại.
- Bổ sung `backend/scripts/ensure-visual-search-threshold.js` và npm script `config:visual-search:ensure`.
- Script chỉ chấp nhận đúng Development DB identity `localhost:5433/nnkb_football_shop_dev`, yêu cầu nhập xác nhận chính xác trước khi thao tác; không chạy migration/reset.
- Nếu key chưa tồn tại, script tạo cấu hình với giá trị đã thống nhất trước đây `0.25`; nếu key đã tồn tại, giữ nguyên giá trị, không ghi đè.
- Không thay đổi Prisma schema/migration; không truy cập Official DB; không merge vào main.
- Chờ người dùng pull branch và chạy script provision, sau đó xác minh bằng `node check-config.mjs`.

### Xác minh cấu hình AI Visual Search trên Development DB – 23/12/2026

- Người dùng đã chạy `npm run config:visual-search:ensure`; script xác nhận đúng identity `localhost:5433/nnkb_football_shop_dev` và tạo `AI_VISUAL_SEARCH_SIMILARITY_THRESHOLD = 0.25`.
- Người dùng tiếp tục chạy `node check-config.mjs`; kết quả xác nhận `AI Visual Search threshold: 0.25`.
- Runtime config AI Visual Search hiện đã được provision và xác minh trên Development DB. Không cần migration hoặc thay đổi schema.
- Công cụ provision có tính idempotent theo hướng bảo toàn: nếu key đã tồn tại thì không ghi đè.
- Không tác động Official DB; chưa merge vào main.


### Xác nhận AI Visual Search với threshold Development thực tế – 23/12/2026

- Người dùng đã chạy lại `npm run test:ai-visual-search` sau khi provision và xác minh `AI_VISUAL_SEARCH_SIMILARITY_THRESHOLD = 0.25` trên Development DB.
- **Kết quả: 3/3 tests PASS**:
  - Customer account rate limit độc lập 5 request/phút.
  - Concurrency tối đa 2 request và giải phóng slot đúng một lần.
  - HTTP E2E Guest/Customer upload ảnh, tạo embedding, truy vấn vector và xử lý các trường hợp AI Service lỗi, ảnh không hợp lệ, thiếu file.
- E2E có log `AI_SERVICE_AUTH_ERROR` vì test chủ động mô phỏng AI Service authentication/configuration failure; assertion xử lý lỗi thành công, không phải lỗi runtime còn tồn tại.
- Như vậy AI Visual Search đã có bằng chứng kiểm thử trên cấu hình Development thực tế `0.25`; không chỉ dựa vào threshold fixture tạm của test.
- Không thay đổi source nghiệp vụ, Prisma Schema/migration hoặc dữ liệu cấu hình; không reset DB, không truy cập Official DB và không merge vào `main`.
- Tiếp tục Stage 4: truy vết Acceptance Criteria Backend theo module/API/test evidence, rà soát các NFR còn lại và xác minh lại Prisma migration status trước khi chốt nghiệm thu.


### Truy vết NFR Backend – hiệu năng, giao dịch và AI – 23/12/2026

- Đã đối chiếu `docs/acceptance-criteria.md` mục 7 với test và source Backend trên branch hiện tại; ghi nhận bằng chứng cho nhóm NFR-AC-01..06:
  - **NFR-AC-01:** `test:nfr-load` mô phỏng 20 request Product đồng thời; lần chạy local được người dùng xác nhận public API max 363 ms, dưới ngưỡng 2 giây.
  - **NFR-AC-02:** cùng bài smoke gọi Admin Dashboard; lần chạy local ghi nhận 40,8 ms, dưới ngưỡng 3 giây.
  - **NFR-AC-03:** smoke test xác nhận 20 request đồng thời và 10 request thông thường đồng thời đều trả HTTP 200; nhóm 10 request có max 109,7 ms.
  - **NFR-AC-04:** `customer-checkout.http.e2e.test.js` tạo 3 Customer gửi 3 request đặt hàng đồng thời cho Variant chỉ còn 2 đơn vị; kết quả 2 đơn thành công/1 request bị từ chối, tồn kho về 0, có đúng 2 InventoryAdjustment. Đây là bằng chứng chống oversell và tồn kho âm.
  - **NFR-AC-05:** Visual Search concurrency middleware giới hạn tối đa 2 request đang xử lý; unit test tương ứng PASS trong `test:ai-visual-search`. Các request mua sắm thông thường được kiểm tra riêng trong NFR load smoke.
  - **NFR-AC-06:** Backend Visual Search có deadline 30 giây, AbortController hủy request khi hết hạn/ngắt kết nối; AI embedding HTTP client cũng có timeout 30 giây. HTTP E2E và rate-limit/concurrency tests PASS; timeout thực tế 30 giây chưa được mô phỏng chờ đủ 30 giây trong lượt test hiện tại.
- **Giới hạn bằng chứng:** NFR load smoke là kiểm thử cục bộ trên Development DB, không phải kiểm thử tải production hoặc tải kéo dài. NFR-AC-01..03 có số đo định lượng; NFR-AC-04..06 có bằng chứng E2E/source, nhưng chưa phải kiểm thử tải chuyên sâu cho mọi kịch bản.
- Tiếp tục audit các tiêu chí Backend còn lại: bảo mật/cấu hình/logging (NFR-AC-07..12), kiến trúc/khả năng kiểm thử và hướng dẫn triển khai (NFR-AC-18..19, 21..22). NFR giao diện 13..17 thuộc kiểm thử Frontend; hướng dẫn backup/restore NFR-AC-20 thuộc vận hành Giai đoạn 8.
- Không thay đổi source nghiệp vụ, Prisma Schema/migration hoặc dữ liệu; không truy cập Official DB và không merge vào `main`.


### Bổ sung kiểm chứng NFR-AC-11 – AI Service lỗi không ảnh hưởng mua sắm – 23/12/2026

- Rà soát AI Visual Search HTTP E2E cho thấy test đã mô phỏng AI Service trả HTTP 503 và xác nhận Backend trả lỗi tổng quát, nhưng chưa kiểm tra API mua sắm thông thường ngay sau tình huống đó.
- Bổ sung vào `backend/test/ai-visual-search.http.e2e.test.js`: sau khi AI Service giả lập lỗi, test gọi `GET /api/v1/products?page=1&limit=10` và yêu cầu HTTP 200.
- Thay đổi chỉ bổ sung regression assertion, không sửa API runtime, không thay Prisma Schema/migration và không thay dữ liệu/configuration.
- **Trạng thái:** đã commit lên `feature/admin-customer-management`; chờ người dùng pull và chạy `npm run test:ai-visual-search` để xác nhận.
- Không truy cập Official DB, không xóa file local và không merge vào `main`.


### Xác nhận regression NFR-AC-11 sau sự cố AI Service – 23/12/2026

- Người dùng đã pull thay đổi `64b8b1a` và chạy lại `npm run test:ai-visual-search` trên local Development environment.
- **Kết quả: 3/3 tests PASS**; trong HTTP E2E, sau khi mô phỏng AI Service lỗi, `GET /api/v1/products?page=1&limit=10` vẫn trả HTTP 200.
- Log `AI_SERVICE_AUTH_ERROR` là nhánh lỗi được E2E mô phỏng có chủ đích; test xác nhận Backend xử lý lỗi đúng và Public Product API vẫn hoạt động.
- NFR-AC-11 có thêm regression evidence; không thay đổi runtime API, Prisma Schema/migration hoặc dữ liệu/configuration. Không reset DB, không truy cập Official DB, không merge `main`.


### Kiểm toán NFR-AC-07..12 và gia cố Technical Logging – 23/12/2026

- **NFR-AC-07 – Secrets/config:** rà soát `.gitignore` và ví dụ cấu hình. `.env`, `.env.*` bị ignore; chỉ cho phép commit `.env.example` và `backend/.env.development.example`. Ví dụ chỉ chứa placeholder, không chứa giá trị bí mật thực tế. Đây là kiểm tra cấu hình và nội dung tracked files, không thay thế secret scanning toàn bộ lịch sử Git.
- **NFR-AC-08 – Backend authorization:** có E2E Auth/Admin AuditLog kiểm tra Guest 401, Customer gọi Admin API 403, Admin hợp lệ 200; middleware xác thực session/role chạy ở Backend. CSRF unit test kiểm tra origin, token thiếu/sai và token hợp lệ.
- **NFR-AC-09 – Transaction integrity:** checkout E2E kiểm tra idempotency và 3 Customer cạnh tranh 2 đơn vị tồn kho (2 thành công, 1 từ chối, tồn kho về 0); các E2E Order/Admin Customer/Product tiếp tục kiểm tra rollback/atomicity trong các nghiệp vụ tương ứng. Cần giữ regression suite xanh để bảo toàn bằng chứng.
- **NFR-AC-10 – Error response:** error middleware trả envelope lỗi tổng quát cho API; không đưa stack trace hoặc nội dung lỗi nội bộ vào response. Có test cho lỗi server và JSON malformed; Visual Search E2E xác nhận lỗi upstream không trả partial results.
- **NFR-AC-11:** đã xác nhận ở mục regression trước đó: sau AI Service giả lập lỗi, Public Product API vẫn HTTP 200.
- **NFR-AC-12 – Technical Logging:** rà soát phát hiện một số nơi log trực tiếp object Error hoặc định danh tài khoản. Đã thay bằng metadata giới hạn `errorName`, `errorCode`, `status` hoặc thông điệp cố định tại:
  - `backend/src/modules/ai/ai.controller.js`
  - `backend/src/config/session.js`
  - `backend/src/server.js`
  - `backend/src/modules/audit-logs/audit-log.service.js`
  - `backend/src/modules/notifications/security-events.service.js`
  Những thay đổi này tránh ghi stack/raw error và accountId vào các log đã rà soát. Các log khác trong notification/image services vốn đã giới hạn trường lỗi; vẫn cần tiếp tục rà soát các log trong scripts và các module còn lại.
- **Trạng thái:** thay đổi logging đã commit trên `feature/admin-customer-management`; chờ chạy regression local. NFR-AC-07..11 có bằng chứng source/test như mô tả; NFR-AC-12 được gia cố nhưng chưa tuyên bố hoàn tất audit toàn repo.
- Không thay đổi Prisma Schema/migration hoặc dữ liệu DB; không reset DB, không truy cập Official DB và không merge `main`.

### Xác nhận NFR Load Smoke sau Backend Regression – 23/12/2026

- Người dùng đã chạy `npm run test:nfr-load` trên local Development DB sau đợt thay đổi Technical Logging.
- **Kết quả: 1/1 test PASS**, không có test thất bại.
- Số liệu lần chạy:
  - 20 người dùng mô phỏng đồng thời.
  - 10 request thông thường đồng thời.
  - Public API max: **493 ms**.
  - Nhóm 10 request max: **126,5 ms**.
  - Admin Dashboard max: **36,8 ms**.
- Các số đo vẫn thấp hơn ngưỡng NFR-AC-01 (2 giây) và NFR-AC-02 (3 giây) đã nêu trong bộ tiêu chí; NFR-AC-03 ghi nhận các request đồng thời hoàn tất thành công.
- Kết hợp với lượt xác nhận ngay trước đó: `npm run test:backend` PASS toàn bộ **16/16 nhóm, 143/143 tests**. Như vậy regression Backend và NFR load smoke sau đợt chỉnh sửa logging đều đã PASS.
- Giới hạn: đây là load smoke cục bộ trên Development DB với tải mô phỏng giới hạn, không phải kiểm thử tải production hoặc kiểm thử tải kéo dài.
- Chưa kết luận NFR-AC-12 hoàn tất audit toàn repo; vẫn cần rà soát logging ở scripts/modules còn lại, xử lý/đánh giá cảnh báo `client.query()` khi client đang chạy query, và tiếp tục ma trận truy vết Acceptance Criteria/NFR còn mở.
- Không chạy migration/reset, không thao tác Official DB, không xóa file local và không merge vào `main`.

## Khắc phục cảnh báo pg client.query trong Admin Product Bulk Delete – 23/12/2026

- Đã truy vết `NODE_OPTIONS=--trace-deprecation`: stack đi qua `PgTransaction.performIO/queryRaw` của `@prisma/adapter-pg`, không trỏ tới lệnh `client.query()` do ứng dụng tự gọi.
- Nguyên nhân cụ thể ở `bulkDeleteAdminProducts`: trong interactive transaction, một `tx.product.findUnique()` chọn đồng thời ba quan hệ `variants`, `orderItems`, `images`. Prisma Client engine fan-out các relation query đồng thời trên cùng một PostgreSQL transaction client; `pg` cảnh báo khi client đang thực thi query trước đó.
- Workaround ứng dụng: tách truy vấn Product, InventoryAdjustment, OrderItem và ProductImage thành các lệnh Prisma riêng, `await` tuần tự trong cùng transaction; không còn nested relation selection trong transaction này. Giữ nguyên row lock, kiểm tra lịch sử Order/Inventory, lấy ảnh và quy trình delete/cleanup/audit; không đổi schema hoặc migration.
- Đây là workaround cho lỗi concurrency trong Prisma PostgreSQL driver adapter, không phải lỗi dữ liệu hoặc lỗi kiểm thử. Upstream Prisma đã có báo cáo cùng stack và hướng sửa bằng serialization ở adapter; phiên bản project đang dùng 7.10.1 chưa có fix đó.
- Cần xác nhận tại máy phát triển bằng `$env:NODE_OPTIONS="--trace-deprecation"; npm run test:admin-product`, sau đó chạy `npm run test:backend`. Kỳ vọng 36/36 Admin Product và toàn bộ backend regression PASS, không còn cảnh báo này.
- Chưa chạy migration/reset; không truy cập Official DB; không merge vào `main`.

## Xác nhận Backend Regression sau workaround pg adapter – 23/12/2026

- Người dùng đã cập nhật nhánh và chạy lại `npm run test:backend`.
- Kết quả: **16/16 nhóm, 143/143 tests PASS**, không có test fail/cancel/skip.
- Nhóm Admin Product: **36/36 PASS**; bài HTTP E2E bulk delete hoàn tất thành công.
- Trong output `test:backend` được gửi, không thấy `DeprecationWarning: Calling client.query()` xuất hiện tại nhóm Admin Product hoặc các nhóm khác.
- Đây là bằng chứng regression sau thay đổi; để khẳng định cảnh báo đã được loại bỏ trong điều kiện truy vết deprecation, vẫn nên chạy riêng `$env:NODE_OPTIONS="--trace-deprecation"; npm run test:admin-product` và kiểm tra output.
- Các log `AI_SERVICE_AUTH_ERROR`, `P2003`, lỗi embedding và notification persistence thuộc các nhánh lỗi được test có chủ đích; không làm thay đổi kết quả PASS.
- Không chạy migration/reset; không thao tác Official DB; không merge vào `main`.



### Xác nhận dứt điểm cảnh báo pg client.query bằng deprecation trace – 23/12/2026

- Người dùng đã chạy đúng trình tự PowerShell: đặt `$env:NODE_OPTIONS="--trace-deprecation"`, chạy `npm run test:admin-product`, sau đó xóa biến môi trường bằng `Remove-Item Env:NODE_OPTIONS`.
- **Kết quả: 36/36 Admin Product tests PASS**, fail/cancel/skip đều bằng 0.
- Output có bật deprecation trace không xuất hiện `DeprecationWarning: Calling client.query() when the client is already executing a query` và không có stack trace deprecation.
- Xác nhận workaround trong `bulkDeleteAdminProducts()` đã loại bỏ cảnh báo ở kịch bản tái hiện Admin Product. Các log `AI_SERVICE_UNAVAILABLE` và `P2003` là log từ các nhánh lỗi được kiểm thử có chủ đích; toàn bộ test vẫn PASS.
- **Đóng hạng mục điều tra cảnh báo pg adapter**; không cần thay đổi dependency hoặc tắt warning.
- Regression nền trước đó: `npm run test:backend` 16/16 nhóm, 143/143 PASS; lượt Admin Product có trace riêng hiện tại 36/36 PASS.
- Không thay đổi Prisma Schema/migration hoặc dữ liệu DB; không reset DB, không thao tác Official DB và không merge vào `main`.
- Tiếp tục Giai đoạn 4 với các hạng mục còn mở: hoàn thiện audit NFR-AC-12 logging toàn repo, truy vết Backend Acceptance Criteria và rà soát các NFR-AC còn lại trước khi lập biên bản nghiệm thu.


### Rà soát NFR-AC-18..22 và hoàn thiện cấu hình AI Service – 23/12/2026

- Đối chiếu trực tiếp mục 7 trong `docs/acceptance-criteria.md` với tài liệu kiến trúc, README, package scripts và cấu hình runtime:
  - **NFR-AC-18 – Cấu trúc/ranh giới kiến trúc:** có `docs/design/architecture.md` mô tả Frontend React/Vite, Backend Express Modular Monolith, PostgreSQL/pgvector và AI Service FastAPI; xác định Backend là đầu mối nghiệp vụ và thành phần duy nhất truy cập Database. README và cấu trúc thư mục phản ánh cùng ranh giới. Có bằng chứng tài liệu/source; chưa phải kiểm toán dependency toàn bộ module.
  - **NFR-AC-19 – Kiểm thử độc lập:** `backend/package.json` có các script test theo nhóm cho Auth, Inventory, Checkout, Order, AI Visual Search và các phân hệ Backend khác; `npm run test:backend` đã được người dùng xác nhận 16/16 nhóm, 143/143 tests PASS. Bằng chứng kiểm thử Backend độc lập có; phạm vi tiêu chí NFR này không được dùng để kết luận kiểm thử Frontend đã hoàn tất.
  - **NFR-AC-21 – Hướng dẫn cài đặt/chạy:** README có hướng dẫn Docker Compose/PostgreSQL, Backend, AI Service, Frontend, biến môi trường và endpoint health. Rà soát phát hiện thiếu hướng dẫn tạo/cấu hình khóa nội bộ AI Service; đã bổ sung hướng dẫn ở README.
  - **NFR-AC-22 – Thông báo thiếu cấu hình/phụ thuộc:** Backend production startup kiểm tra các biến bắt buộc `DATABASE_URL`, `SESSION_SECRET`, `FRONTEND_URL`; Development Guard báo rõ khi thiếu file/cấu hình hoặc sai Development DB identity. AI embedding API trả lỗi 503 nếu thiếu `INTERNAL_SERVICE_KEY`, 401 nếu khóa không hợp lệ; Backend trả mã lỗi tổng quát xác định AI Service config/auth. Tuy nhiên cách nạp env trước đây dựa vào working directory, trong khi README khởi chạy Uvicorn từ project root; đây là điểm cấu hình cần sửa để thông báo/kiểm tra hoạt động ổn định.
- Đã sửa:
  - `ai-service/.env.example`: bổ sung `INTERNAL_SERVICE_KEY` placeholder; file local `ai-service/.env` được `.gitignore` loại trừ bởi quy tắc `.env`.
  - `ai-service/app/main.py`: nạp `ai-service/.env` theo đường dẫn tuyệt đối tính từ file mã nguồn, không phụ thuộc working directory.
  - `README.md`: hướng dẫn tạo `ai-service/.env` và dùng cùng một giá trị local giữa `INTERNAL_SERVICE_KEY` của AI Service và `AI_SERVICE_INTERNAL_KEY` của Backend; nêu rõ HTTP 503 khi thiếu khóa và HTTP 401 khi khóa không khớp.
- **Trạng thái:** NFR-AC-18/19/21 có bằng chứng tài liệu/source/test nêu trên. NFR-AC-22 đã được gia cố về tài liệu và cách nạp cấu hình nhưng cần người dùng pull và xác minh khởi động AI Service + gọi embedding thực tế trước khi đóng tiêu chí. NFR-AC-12 technical logging vẫn còn mở, chờ audit toàn repo.
- Không thay đổi Prisma Schema/migration hoặc dữ liệu DB; không reset DB, không thao tác Official DB và không merge vào `main`.


### Xác nhận NFR-AC-22 – kiểm thử embedding thực tế qua Backend – 23/12/2026

- Người dùng đã pull commit `9962531`, tạo `ai-service/.env` từ `.env.example` nếu chưa tồn tại và xác minh an toàn rằng `AI_SERVICE_INTERNAL_KEY` trong `backend/.env.development` trùng chính xác với `INTERNAL_SERVICE_KEY` trong `ai-service/.env`; không hiển thị giá trị bí mật trong output.
- AI Service được khởi động từ thư mục gốc bằng Uvicorn; log xác nhận model `openai/clip-vit-base-patch32` tải thành công trên CUDA và application startup hoàn tất. `GET /api/health` trả `success=True`, `status=healthy`.
- Backend được khởi động trên cổng 5000; `GET /api/ai/health` trả `success=True`, thông báo Backend kết nối AI Service thành công.
- Kiểm thử tích hợp embedding thật: người dùng gửi ảnh `ai-service/test_image.jpg` tới `POST /api/v1/ai/visual-search` qua Backend. API trả HTTP 200, `success=true`, `No matching products found.`, `products=[]`. Điều này chứng minh ảnh đã đi qua luồng upload/validation, Backend gọi AI Service bằng internal key, AI Service tạo embedding CLIP hợp lệ và Backend hoàn tất truy vấn vector; danh sách rỗng chỉ cho biết chưa có sản phẩm phù hợp trong dữ liệu hiện tại, không phải lỗi.
- **Kết luận:** NFR-AC-22 đã có bằng chứng local cho cấu hình khóa, khởi động AI Service, health check hai chiều và yêu cầu embedding thực tế. Đóng phần xác minh cấu hình/khả năng giao tiếp Backend–AI Service của NFR-AC-22.
- Giới hạn: lần gọi này chưa chứng minh chất lượng tìm kiếm/độ chính xác semantic vì không có sản phẩm tương đồng trong dữ liệu; tiêu chí chất lượng AI cần được đánh giá riêng bằng bộ fixture/đánh giá đã có.
- Không thay đổi source runtime, Prisma Schema/migration hoặc dữ liệu DB; không reset DB, không truy cập Official DB và không merge vào `main`.


### Tiếp tục audit NFR-AC-12 – chuẩn hóa log trong script chẩn đoán – 23/12/2026

- Tiếp tục rà soát mã nguồn trên branch `feature/admin-customer-management`, tập trung các đường log lỗi ngoài request lifecycle.
- Phát hiện ba điểm chẩn đoán còn in trực tiếp đối tượng lỗi, có khả năng đưa thông tin nội bộ từ Prisma/PostgreSQL ra terminal:
  - `backend/check-config.mjs` – lỗi đọc cấu hình ngưỡng AI Visual Search.
  - `backend/check-visual-search-data.mjs` – lỗi truy vấn thống kê dữ liệu Visual Search.
  - `backend/src/config/test-db.js` – lỗi kiểm tra kết nối PostgreSQL.
- Đã sửa cả ba: chỉ ghi thông điệp cố định cùng `errorName` và `errorCode` đã giới hạn kiểu; không in stack, message nguyên bản, connection string, query params hoặc đối tượng lỗi đầy đủ. Script kiểm tra DB cũng bỏ in kết quả query không cần thiết.
- Đã rà soát lại các điểm log quan trọng đã biết trong Backend: error middleware chỉ ghi metadata an toàn; AI Visual Search chỉ ghi tên lỗi/mã lỗi/status; session pool và shutdown chỉ ghi tên lỗi/mã lỗi; notification/security event writer chỉ ghi metadata giới hạn. Product image lifecycle vẫn ghi storage key cùng mã/tên lỗi để điều tra cleanup; cần đánh giá thêm storage key có được xem là dữ liệu nội bộ cần che trong môi trường triển khai hay không.
- **Trạng thái NFR-AC-12: đang xử lý, chưa đóng.** Đã xử lý ba điểm lộ raw error trong script chẩn đoán; vẫn cần hoàn tất rà soát toàn bộ scripts/modules và kiểm tra các log có thể chứa dữ liệu cá nhân hoặc bí mật, sau đó chạy regression tại máy phát triển.
- Các thay đổi chỉ liên quan logging/diagnostic output; không thay đổi nghiệp vụ, Prisma Schema/migration hoặc dữ liệu DB. Không chạy migration/reset, không truy cập Official DB, không xóa file local và không merge vào `main`.
### Tiếp tục audit NFR-AC-12 – chuẩn hóa Product Image failure metadata và production startup – 23/12/2026

- Truy vết luồng Product Image Embedding từ lifecycle service đến Admin Notification và phát hiện trường errorCode đang nhận chuỗi thông báo đã format (Embedding processing failed (CODE).) thay vì mã lỗi thuần. Dù nội dung đã được giới hạn an toàn, cách đặt tên này làm sai hợp đồng metadata và khiến thông báo Admin ghi “Mã lỗi” kèm cả câu mô tả.
- Đã tách rõ hai giá trị:
  - getSafeFailureCode(error) chỉ trả mã theo allowlist hình dạng [A-Z0-9_]{1,80}, fallback EMBEDDING_PROCESSING_FAILED.
  - getSafeFailureMessage(error) dùng câu thông báo cố định để lưu trạng thái thất bại trong EmbeddingHistory.
  - Callback notification và log warning nhận mã lỗi thuần, không nhận câu mô tả.
- Rà soát backend/scripts/run-production.js: phát hiện catch startup in trực tiếp error.message, có thể làm lộ chi tiết cấu hình/kết nối từ lỗi khởi động. Đã thay bằng thông điệp cố định cùng errorName và errorCode đã giới hạn; không in raw message hoặc stack.
- **Trạng thái NFR-AC-12:** đã xử lý thêm hai điểm logging/diagnostic. Chưa đóng tiêu chí vì cần tiếp tục audit toàn bộ callsites, đặc biệt các log chứa storage key, request/account metadata và lỗi được chuyển tiếp từ dependency.
- Các thay đổi không sửa nghiệp vụ, schema/migration hoặc dữ liệu DB. Chưa chạy migration/reset, không thao tác Official DB và không merge vào main.
### Mở rộng audit NFR-AC-12 – launcher Backend/Prisma development – 23/12/2026

- Rà soát thêm các entrypoint `run-development.js`, `run-development-task.js` và `prisma-development.js`; cả ba đều in trực tiếp `error.message` khi khởi động hoặc xác thực môi trường thất bại.
- Đã chuẩn hóa cả ba entrypoint: thông báo cố định, chỉ kèm `errorName` và `errorCode` qua cùng quy tắc allowlist `[A-Z0-9_]{1,80}`; không đưa raw error message/stack vào terminal.
- Giữ nguyên Development Guard, xác nhận đúng database identity, xác nhận reset và cách gọi Prisma CLI; thay đổi chỉ tác động diagnostic output.
- NFR-AC-12 vẫn mở: tiếp tục rà soát các logger còn lại trong request middleware, server shutdown, service nghiệp vụ và scripts kiểm thử/chẩn đoán; sau đó cần chạy test phù hợp trên máy local.
### Rà soát tiếp error middleware – 23/12/2026

- Kiểm tra `error.middleware.js`: các log không in raw error object/message; tuy nhiên `errorCode` của monitoring failure và unhandled error mới chỉ kiểm tra kiểu string, chưa giới hạn định dạng.
- Đã bổ sung allowlist `[A-Z0-9_]{1,80}` cho cả hai nhánh; giá trị không hợp lệ chuyển thành `UNKNOWN`. AppError response vẫn giữ nguyên hợp đồng API, không thay đổi status/code/message trả cho client.
- `server.js` đã được kiểm tra: shutdown logs chỉ ghi errorName/errorCode, không ghi raw error object/message. Tiếp tục audit các script test/seed và module nghiệp vụ còn lại trước khi kết luận NFR-AC-12.

### Sửa sai lệch Product Image errorCode trong log – 23/12/2026

- Sau khi xác nhận local HEAD và origin cùng ở commit `d567a99`, truy vết trực tiếp `product-image-embedding.lifecycle.js` cho thấy callback Admin Notification đã dùng mã lỗi thuần, nhưng nhánh `logger.warn('Product image embedding failed.')` vẫn gọi nhầm `getSafeFailureMessage(error)`.
- Sửa log warning dùng `getSafeFailureCode(error)`; câu mô tả cố định tiếp tục chỉ dùng cho `EmbeddingHistory.errorMessage`.
- Bổ sung assertion trong lifecycle test để xác nhận log metadata chứa mã `AI_SERVICE_UNAVAILABLE` thuần, không chứa chuỗi mô tả đã format.
- Đây là lỗi còn sót trong một callsite, không phải do local branch chưa pull. NFR-AC-12 vẫn mở cho đến khi audit toàn bộ callsites/scripts và người dùng chạy test xác nhận.
- Chỉ thay đổi logging và test; không thay đổi nghiệp vụ, Prisma Schema/migration hoặc dữ liệu DB. Không reset DB, không thao tác Official DB, không xóa file local và không merge vào `main`.


### Tiếp tục audit NFR-AC-12 – script fixture, seed và catalog backfill – 23/12/2026

- Người dùng đã chạy lại `npm run test:backend` sau khi cập nhật nhánh; **16/16 nhóm, 143/143 tests PASS**, không fail/cancel/skip. Admin Product 36/36 PASS và log Product Image đã hiển thị mã thuần `AI_REQUEST_ABORTED`, xác nhận lỗi format errorCode đã được sửa.
- Audit thêm các entrypoint chạy thủ công và phát hiện ba catch block còn in raw `error.message`: `backend/scripts/prepare-product-image-e2e.js`, `backend/scripts/seed-p1-products.js` và `backend/src/modules/catalog/backfill-normalized-names.js`.
- Đã chuẩn hóa output lỗi của ba script: thông điệp cố định, chỉ ghi `errorName` và `errorCode` qua allowlist `[A-Z0-9_]{1,80}`; cleanup failure của fixture cũng không in raw message.
- Các thay đổi chưa được người dùng chạy kiểm thử; NFR-AC-12 tiếp tục mở. Cần kiểm tra tiếp các script provisioning/diagnostic, các log chứa storage key hoặc định danh và các error message được đưa ra health response.
- Không thay đổi nghiệp vụ, Prisma Schema/migration hoặc dữ liệu DB. Không chạy migration/reset, không thao tác Official DB, không xóa file local và không merge vào `main`.


### Giảm metadata nội bộ trong Product Image cleanup logs – 23/12/2026

- Tiếp tục rà soát Product Image lifecycle: hai log cleanup/reference-check còn ghi trực tiếp `storageKey`, tức đường dẫn nội bộ trong vùng lưu trữ ảnh.
- Đã bỏ storage key khỏi hai log; giữ thông điệp cố định và `errorName` để chẩn đoán loại lỗi mà không phát tán internal storage path.
- NFR-AC-12 vẫn mở cho đến khi người dùng cập nhật branch và chạy regression sau các thay đổi logging mới, đồng thời hoàn tất rà soát các script/entrypoint còn lại.


### Tiếp tục audit NFR-AC-10/12 – ẩn lỗi dependency khỏi AI health response – 23/12/2026

- Rà soát endpoint `GET /api/ai/health` phát hiện `checkAIService()` ghép trực tiếp `error.message` từ Axios vào Error mới và controller trả nguyên thông báo đó cho client. Khi AI Service mất kết nối, nội dung có thể tiết lộ URL/host hoặc chi tiết transport nội bộ.
- Đã sửa `backend/src/modules/ai/ai.service.js`: lỗi dependency được chuyển thành `AppError(503, AI_SERVICE_UNAVAILABLE, ...)` với thông điệp cố định; không giữ hoặc ghi lại raw error message.
- Đã sửa `backend/src/modules/ai/ai.controller.js`: health endpoint luôn trả thông báo tổng quát `AI Service is unavailable.` khi dependency lỗi; không phản chiếu message từ exception.
- Phân loại: xử lý trực tiếp NFR-AC-10 (không tiết lộ chi tiết nội bộ trong response) và giảm rủi ro log/diagnostic theo NFR-AC-12. Chưa đóng hai tiêu chí cho đến khi rà soát toàn repo và kiểm thử nhánh AI health lỗi.
- Không thay đổi API success payload, nghiệp vụ Visual Search, schema/migration hoặc dữ liệu DB. Không reset DB, không thao tác Official DB, không xóa file local và không merge vào `main`.


### Mở rộng audit NFR-AC-12 – chuẩn hóa error metadata ở Notification và Admin Provisioning – 23/12/2026

- Kiểm tra trực tiếp các callsite log còn lại trong Notification/AuditLog writers, Security Event recorder và script cấp tài khoản Admin.
- Phát hiện `notification-events.service.js` chỉ kiểm tra kiểu string đối với `errorCode`, còn `security-events.service.js` cũng ghi trực tiếp `error.code`; các giá trị bất thường có thể mang nội dung ngoài định dạng mã lỗi. Đã giới hạn error code theo `[A-Z0-9_]{1,80}`, tên lỗi theo `[A-Za-z][A-Za-z0-9_]{0,63}`, fallback an toàn.
- Trong `provision-admin.js`, các mã lỗi từ nhánh lỗi không dự kiến và lỗi Prisma disconnect được in trực tiếp. Đã bổ sung helper lọc mã lỗi và áp dụng cho cả hai đường output. Các ProvisioningError do ứng dụng tự tạo vẫn giữ thông báo hướng dẫn có kiểm soát; output thành công vẫn cung cấp thông tin tài khoản cho người vận hành CLI.
- Đã rà soát các log ở Product Image service/lifecycle: không thấy raw error message, stack hoặc storage key ở các callsite đã kiểm tra; metadata cleanup chỉ gồm error code/name và ID phục vụ đối soát.
- Các thay đổi chưa được chạy test trên máy local. NFR-AC-12 tiếp tục mở cho đến khi hoàn tất audit và chạy regression liên quan.
- Không thay đổi nghiệp vụ, Prisma Schema/migration hoặc dữ liệu DB; không reset DB, không thao tác Official DB, không xóa file local và không merge vào `main`.


### Tiếp tục hardening NFR-AC-12 – middleware, shutdown và Product Image metadata – 23/12/2026

- Mở rộng kiểm tra metadata ở error middleware: chuẩn hóa cả `errorName` và `errorCode` theo allowlist trước khi ghi log, bao gồm AppError, lỗi monitoring và lỗi không xử lý. API error envelope và thông điệp nghiệp vụ không bị thay đổi.
- Rà soát shutdown flow của Backend: thay các trường error name/code lấy trực tiếp từ dependency bằng helper lọc metadata; worker shutdown không còn ghi trực tiếp tên lỗi tùy ý.
- Rà soát Product Image Admin service và embedding lifecycle: giới hạn tên lỗi trong cleanup/scheduling/worker logs; giữ mã lỗi đã chuẩn hóa và UUID cần thiết để liên kết lịch sử xử lý; không ghi storage key hoặc raw message/stack.
- Notification event logs đã bỏ eventKey nội bộ (có thể chứa ID tài khoản/đối tượng), giữ type/action, entity type, attempt và metadata lỗi đã lọc. Notification/AuditLog error metadata và Security Event error metadata đều giới hạn tên/mã lỗi.
- Bổ sung `backend/src/modules/ai/ai.controller.test.js` để kiểm tra khi Axios ném lỗi chứa URL nội bộ và chuỗi giả lập credential, endpoint AI health vẫn trả 503 với thông điệp tổng quát; thêm test này vào nhóm `test:ai-visual-search` để chạy trong full backend regression.
- Các thay đổi source/test vừa nêu chưa được chạy trên máy local. NFR-AC-10/12 chưa đóng cho đến khi người dùng pull branch, chạy nhóm AI và full regression; tiếp tục rà soát các callsite còn lại trước nghiệm thu.
- Không thay đổi Prisma Schema/migration hoặc dữ liệu DB; không chạy migration/reset, không thao tác Official DB, không xóa file local và không merge vào `main`.


### Rà soát tiếp các script E2E/chẩn đoán Backend – 23/12/2026

- Mở rộng tìm kiếm các callsite `console.*` và `logger.*` trong Backend, đối chiếu nội dung thực tế trên đúng feature branch.
- Đã thay diagnostic message có thể chứa nội dung từ dependency bằng metadata giới hạn trong các script `team-http-e2e.js`, `season-http-e2e.js` và `test-product-image-embedding.integration.js`; không còn in nguyên `error.message` hoặc chuỗi lỗi đã lọc chưa đầy đủ.
- Chuẩn hóa thêm lỗi trong `prepare-product-image-e2e.js` và `seed-p1-products.js`; tên lỗi và mã lỗi đều qua allowlist.
- Các script `ai-embedding.test.js`, `image-storage.test.js` và `test-visual-search.mjs` đã được rà soát/sửa để không in raw error message hoặc error object khi thất bại.
- Session PostgreSQL pool và Admin login advisory-lock logs đã dùng metadata tên/mã lỗi có giới hạn. Security Event recorder đã chuẩn hóa cả hai nhánh lỗi AuditLog và notification writer.
- Những output chẩn đoán vẫn giữ kết quả PASS/FAIL, mã HTTP, mã lỗi an toàn và định danh fixture cần thiết; không ghi connection string, stack trace, credential hoặc nội dung exception tùy ý.
- NFR-AC-12 vẫn chưa đóng: source/test mới chưa được chạy local; tiếp tục rà soát callsites còn lại và sau đó yêu cầu xác nhận regression.
- Không thay đổi nghiệp vụ, Prisma Schema/migration hoặc dữ liệu DB; không chạy migration/reset, không thao tác Official DB, không xóa file local và không merge vào `main`.


### Bổ sung kiểm thử bảo vệ Technical Logging – 23/12/2026

- Mở rộng `notification-events.service.test.js`: mô phỏng dependency trả về error name/code có newline, chuỗi credential và connection string; xác nhận logger chỉ nhận fallback `Error`/`UNKNOWN`, không lộ message và không ghi eventKey.
- Mở rộng `security-events.service.test.js`: mô phỏng AuditLog/Notification writer ném lỗi chứa dữ liệu giả lập nhạy cảm; xác nhận cả hai nhánh log đều giới hạn error name/code và không phát tán nội dung exception.
- Các test mới được đặt trong hai file vốn đã thuộc nhóm `test:notifications`, không cần thêm script mới.
- Kết quả kiểm thử local chưa có; cần pull branch và chạy `npm run test:notifications`, `npm run test:ai-visual-search`, sau đó `npm run test:backend` để xác nhận toàn bộ thay đổi.
- NFR-AC-12 vẫn mở cho đến khi xác nhận test và hoàn tất ma trận rà soát toàn repo.


### Hoàn thiện vòng rà soát metadata các entrypoint và diagnostic scripts – 23/12/2026

- Kiểm tra lại các helper metadata ở `run-development.js`, `run-development-task.js`, `run-production.js`, `prisma-development.js`, `backfill-normalized-names.js`, `prepare-product-image-e2e.js`, `seed-p1-products.js`, `check-config.mjs`, `check-visual-search-data.mjs` và `config/test-db.js`.
- Chuẩn hóa `errorName` theo `[A-Za-z][A-Za-z0-9_]{0,63}` và `errorCode` theo `[A-Z0-9_]{1,80}`; metadata không hợp lệ chuyển về giá trị fallback. Không log raw error message, stack hoặc error object.
- Đã đối chiếu các điểm `console.error` còn lại được tìm thấy qua code search: error middleware, AI controller, session pool, Backend shutdown, Product Image lifecycle/Admin service, Notification/Security event writers và các script E2E/chẩn đoán. Các callsite đã kiểm tra chỉ ghi thông điệp cố định và metadata giới hạn; các test file dùng error message cho assertion không phát ra nội dung đó như log.
- Các thao tác vừa thực hiện là source/test/documentation commits trên feature branch. Chưa có xác nhận chạy local sau toàn bộ đợt chỉnh sửa; NFR-AC-12 chưa được đóng.
- Tiếp tục cần: kiểm tra diff/tính nhất quán cuối, cập nhật branch tại máy phát triển và chạy các nhóm test liên quan cùng full regression; sau đó mới lập kết luận nghiệm thu NFR-AC-12.
- Không thay đổi Prisma Schema/migration hoặc dữ liệu DB; không chạy migration/reset, không thao tác Official DB, không xóa file local và không merge vào `main`.


### Giảm dữ liệu định danh trong output cấp Admin – 23/12/2026

- Rà soát NFR-AC-12 ở script provisioning: output thành công trước đây in email và UUID của Admin vừa tạo. Đây là thông tin định danh không cần thiết cho xác nhận thao tác.
- Đã đổi thông báo thành công chỉ xác nhận role, trạng thái và Database identity; không in email hoặc Account ID. Thông tin này vẫn có thể được kiểm tra qua luồng đăng nhập/tra cứu Admin có phân quyền.
- Các lỗi provisioning do ứng dụng chủ động tạo vẫn trả hướng dẫn cụ thể; lỗi ngoài dự kiến chỉ hiển thị mã lỗi đã lọc.
- NFR-AC-12 tiếp tục chờ xác nhận test local sau toàn bộ đợt hardening.


### Trạng thái bàn giao kiểm thử sau đợt audit logging – 23/12/2026

- Đã rà soát các callsite log kỹ thuật Backend được tìm thấy trong source, middleware, services, runtime scripts, E2E/diagnostic scripts và notification/security writers. Các đường log đã kiểm tra không ghi mật khẩu, token, Session ID, API Key, raw error message, stack trace, connection string hoặc storage key; metadata lỗi được giới hạn bằng allowlist. AuditLog vẫn là luồng lưu trữ riêng và có thể ghi IP/User-Agent cơ bản theo tiêu chí AUD-AC-03.
- Đã giảm định danh không cần thiết trong log/output: bỏ Notification eventKey và email/Account ID khỏi provisioning success output. UUID Product Image vẫn giữ ở log worker để liên kết job/history, không phải dữ liệu cá nhân; không ghi storage path.
- Đã thêm 2 test mới vào nhóm regression hiện có: AI health error response sanitization và Security Event log metadata sanitization. Đã mở rộng Notification event writer test để xác nhận không lộ error message/credential/eventKey. Tổng số test dự kiến tăng từ 143 lên 145; đây là số dự kiến, chưa được xác nhận chạy local.
- **NFR-AC-12: code audit đã xử lý các phát hiện hiện có, nhưng chưa được nghiệm thu/đóng** cho đến khi local regression xác nhận toàn bộ source/test mới. NFR-AC-10 cũng cần xác nhận nhóm AI health test.
- Lệnh xác nhận sau khi pull: `npm run test:ai-visual-search`, `npm run test:notifications`, rồi `npm run test:backend`. Kỳ vọng 16 nhóm và 145 test nếu không có test khác được thêm/bỏ; cần căn cứ output thực tế để kết luận.
- Không chạy migration/reset, không thao tác Official DB, không xóa file local và không merge vào `main`.


### Sửa assertion kiểm thử Security Event logging – 23/12/2026

- Người dùng chạy `npm run test:notifications`: 19/20 test PASS; test mới `security event logs constrain untrusted error names and codes` FAIL tại assertion đọc `entry[1].errorName`.
- Đối chiếu trực tiếp service và test cho thấy đây là lỗi của test: Security Event recorder có thêm log cảnh báo cố định khi AuditLog không được persist; log này chỉ có message, không cần metadata object. Test cũ áp dụng assertion metadata cho mọi log entry nên truy cập nhầm `undefined`, trong khi hai nhánh dependency error đã được xử lý bằng metadata an toàn.
- Đã sửa test lọc các log entry thực sự có metadata object, xác nhận đúng 6 entry metadata từ 5 lỗi AuditLog và 1 lỗi notification writer đều có `errorName=Error`, `errorCode=UNKNOWN`; vẫn kiểm tra toàn bộ log không chứa secret hoặc private error message.
- Commit: `02ff2a81fd1f76f06f0f2ab30e57cba46317ff25` (`test(notifications): handle safe logs without metadata`).
- Chưa có kết quả chạy lại trên máy local. Cần pull feature branch và chạy lại `npm run test:notifications`; nếu PASS thì tiếp tục `npm run test:ai-visual-search` và `npm run test:backend`. NFR-AC-12 và NFR-AC-10 vẫn chưa đóng cho đến khi regression xác nhận.
- Chỉ sửa assertion test và tài liệu tiến độ; không thay đổi runtime nghiệp vụ, Prisma Schema/migration hoặc dữ liệu DB. Không reset DB, không thao tác Official DB, không xóa file local và không merge vào `main`.


### Xác nhận Backend Full Regression sau đợt hardening Technical Logging – 23/12/2026

- Người dùng xác nhận chạy `npm run test:backend` thành công sau khi pull commit sửa assertion Security Event logging.
- Kết quả thực tế: **16/16 nhóm, 145/145 tests PASS**, không có test fail/cancel/skip.
- Chi tiết theo nhóm: AI Visual Search 4; Catalog 17; Auth 9; Admin Product 36; Admin Inventory 4; Admin Order 6; Customer Checkout 7; Customer Order 7; Customer Cart 5; Customer Profile 7; Admin Customer 5; Admin Dashboard 5; Coupons 6; Notifications 20; Audit Logs 4; Admin Settings 3.
- Kết quả xác nhận hai kiểm thử mới: AI Health không phản chiếu lỗi dependency chứa URL/credential; Security Event logging giới hạn metadata lỗi và không lộ nội dung exception. Notification writer regression cũng PASS trong nhóm Notifications.
- **NFR-AC-10:** đã có bằng chứng test AI Health error response (503, thông điệp tổng quát), kết hợp error middleware/API error tests và AI Visual Search HTTP E2E. Có thể đánh dấu đạt ở phạm vi Backend code/test; kiểm thử xuyên Frontend và môi trường triển khai vẫn thuộc Giai đoạn 7.
- **NFR-AC-12:** regression mới PASS; kết hợp code audit callsites logger/console, chuẩn hóa error metadata, loại bỏ raw error message/stack/credential/storage key và giảm dữ liệu định danh thừa trong output. Đánh dấu đạt ở phạm vi Backend source/scripts đã rà soát; tiếp tục giữ checklist kiểm tra cấu hình log thực tế khi triển khai.
- Tổng test Backend hiện xác nhận là 145, tăng từ 143 do 2 test bổ sung (AI Health và Security Event logging). Không dùng số lượng test làm bằng chứng thay thế truy vết Acceptance Criteria.
- Việc tiếp theo của Giai đoạn 4: hoàn tất ma trận truy vết Backend Acceptance Criteria đến API/module/test evidence; kiểm tra topology cookie/CSRF/CORS/reverse proxy theo demo local; đối chiếu migration status trên Development DB bằng wrapper an toàn khi cần. Không kéo tiêu chí Frontend (Giai đoạn 5), tích hợp toàn hệ thống (Giai đoạn 7) hoặc backup/restore vận hành (Giai đoạn 8) vào phạm vi nghiệm thu riêng Backend.
- Không thay đổi schema/migration hoặc dữ liệu DB trong đợt xác nhận này; không reset DB, không thao tác Official DB, không xóa file local và không merge vào `main`.


### Cập nhật rà soát nghiệm thu Backend (23/12/2026)

- Đã tạo `docs/backend-acceptance-traceability.md` để nối nhóm Acceptance Criteria với module/API, test suite và bằng chứng thực thi. Ma trận phân biệt rõ PASS ở cấp suite, PARTIAL, OPEN và các tiêu chí DEFERRED sang Giai đoạn 5/7/8; không tuyên bố mọi AC đều có assertion riêng.
- Đã xác định các khoảng trống cần xử lý trước khi đóng Giai đoạn 4: CUS-AC-50–58 (Customer self-delete), COD-AC-01–06, các nhánh Order delivery-failure/COD chưa có bằng chứng E2E đầy đủ, NFR-AC-06 (30-second deadline chưa bao trùm DB threshold lookup và chưa có timeout test deterministic), NFR-AC-07 (chưa secret-scan toàn Git history).
- Rà soát cấu hình demo local: cookie HttpOnly/SameSite=Lax/Secure=false ở development/HTTP; CORS allowlist theo FRONTEND_URL và credentials; CSRF kiểm tra Origin/Referer và session-bound token bằng timingSafeEqual. Không cần trust proxy trong topology localhost trực tiếp.
- Đã làm rõ `backend/.env.example` là template production placeholder, không thể kết nối nhầm database nếu chưa thay placeholder; demo local chỉ dùng `backend/.env.development.example` → `backend/.env.development` với `nnkb_dev_user` và `nnkb_football_shop_dev`. README đã được đồng bộ.
- Prisma evidence gần nhất vẫn là 6 migrations up-to-date trên Development DB. Không chạy migration/reset trong đợt cập nhật tài liệu này; không truy cập Official DB.
- Giai đoạn 4 chưa được đóng cho đến khi các mục OPEN/PARTIAL trong ma trận được giải quyết hoặc có biên bản chuyển đúng giai đoạn. Regression 145/145 là bằng chứng test suite, không thay thế việc xác minh từng tiêu chí chưa có test cụ thể.

### Bổ sung sau khi kiểm tra sâu Acceptance Criteria và timeout AI (23/12/2026)

- Đã kiểm tra trực tiếp `backend/src/modules/customers/customer.routes.js` và `customer.service.js`: Customer self-delete có endpoint `DELETE /api/v1/customers/me`, yêu cầu CSRF + current password, khóa Account trong transaction, chặn khi còn Order Pending Confirmation/Confirmed/Shipping, xóa session cùng transaction và xóa account/data phụ thuộc. `test/customer-profile-address.http.e2e.test.js` đã kiểm tra wrong password, active-order guard, transaction rollback, xóa dữ liệu, thu hồi tất cả session và đăng ký lại email; vì vậy CUS-AC-50–58 được nâng từ OPEN lên PASS – suite.
- Đã kiểm tra `admin-order.routes.js`, `admin-order.service.js` và `test/admin-order.http.e2e.test.js`: test 6/6 bao gồm Admin confirm, ship, ghi nhận 3 lần delivery failure, từ chối lần thứ tư, cancel sau đủ 3 lần kèm hoàn kho/Coupon, deliver và COD payment từ snapshot; xác nhận duplicate COD bị từ chối. Ma trận đã cập nhật ORDER-AC-17–37 và ADM-AC-08–10/68–72 thành PASS – suite; COD-AC-01–06 có bằng chứng happy path + duplicate.
- Phát hiện NFR-AC-06: trước đây việc đọc `AI_VISUAL_SEARCH_SIMILARITY_THRESHOLD` diễn ra ngoài transaction timeout của vector search. Đã sửa `getVisualSearchSimilarityThreshold(client)` nhận Prisma transaction client; Visual Search hiện thiết lập PostgreSQL `statement_timeout`, đọc threshold và truy vấn pgvector trong cùng transaction có `maxWait`/`timeout` tính theo deadline còn lại.
- Đã thêm `backend/src/modules/ai/visual-search.service.test.js` với 2 test: threshold lookup nằm trong transaction có giới hạn thời gian; nếu deadline gần hết thì không mở transaction. Đã đăng ký test mới vào `test:ai-visual-search` và `test:backend`.
- **Chưa có kết quả chạy local cho thay đổi timeout mới.** Baseline 145/145 PASS được xác nhận trước các commit sửa timeout và thêm 2 test; sau khi pull, số lượng regression dự kiến tăng lên 147 tests nếu các nhóm còn lại không đổi. Chỉ đánh dấu NFR-AC-06 PASS sau khi người dùng chạy test và cung cấp output.

### Bổ sung kiểm thử âm cho Order/COD (23/12/2026)

- Đã bổ sung vào `test/admin-order.http.e2e.test.js` kiểm tra Admin không thể hủy Order Shipping trước khi đủ 3 lần giao thất bại (`DELIVERY_FAILURE_COUNT_INVALID`), trạng thái vẫn giữ SHIPPING.
- Đã bổ sung kiểm tra không thể xác nhận thu COD khi Order còn SHIPPING (`COD_PAYMENT_NOT_ELIGIBLE`); không tạo CODPayment và paymentStatus vẫn UNPAID.
- Đây là hai assertion mới trong E2E hiện có, không tăng số lượng test case của suite; `npm run test:admin-order` cần được chạy lại trên Dev DB để xác nhận. Ma trận đánh dấu hai nhóm AC này PARTIAL cho đến khi có kết quả mới.

### Kiểm tra snapshot cấu hình bí mật (23/12/2026)

- Đã liệt kê tree của branch và rà soát 5 file env template đang được track: root `.env.example`, `ai-service/.env.example`, `backend/.env.development.example`, `backend/.env.example`, `frontend/.env.example`. Các giá trị credential/key là placeholder; `backend/.env.example` hiện dùng URL placeholder không thể kết nối trực tiếp.
- `.gitignore` có `.env`, `.env.*`, chỉ mở lại `.env.example` và `backend/.env.development.example`; các file env thực tế bị ignore.
- Đây chỉ là rà soát snapshot hiện tại, không phải full Git history secret scan. NFR-AC-07 vẫn OPEN cho đến khi chạy secret scanner trên toàn lịch sử Git.

### Sửa lỗi test AI Visual Search sau lần chạy local (23/12/2026)

- Người dùng chạy `npm run test:ai-visual-search`: 4/6 PASS, 2 unit tests lỗi ngay ở `t.mock.method(prisma, '$transaction', ...)` vì Prisma client import không expose method theo cách Node Test MockTracker yêu cầu; chưa phải lỗi logic deadline.
- Đã sửa `searchProductsByImage(queryEmbedding, deadlineAt, database = prisma)` để inject database client; production vẫn dùng Prisma singleton mặc định, test dùng database stub độc lập, không mock global Prisma.
- Viết lại 2 unit tests để xác nhận threshold lookup và vector query chạy trong cùng transaction, transaction options có giới hạn, và deadline hết thì không mở transaction. Không thay đổi HTTP contract hay cấu hình DB.
- Đã đăng ký test mới trong runner; chờ người dùng pull và chạy lại `npm run test:ai-visual-search`; sau đó mới chạy Admin Order và full backend regression.


### Xác nhận Full Backend Regression sau sửa deadline AI (23/12/2026)

- Người dùng đã chạy `npm run test:backend` trên nhánh `feature/admin-customer-management` và cung cấp output đầy đủ.
- Kết quả: **16/16 nhóm, 147/147 tests PASS, 0 failed**. AI Visual Search 6/6, Catalog 17/17, Auth 9/9, Admin Product 36/36, Admin Inventory 4/4, Admin Order 6/6, Customer Checkout 7/7, Customer Order 7/7, Customer Cart 5/5, Customer Profile 7/7, Admin Customer 5/5, Admin Dashboard 5/5, Coupons 6/6, Notifications 20/20, Audit Logs 4/4 và Admin Settings 3/3.
- Hai unit tests deadline Visual Search đã PASS: threshold được đọc bên trong transaction có giới hạn thời gian; deadline đã hết thì không mở transaction.
- Hai negative assertions mới trong Admin Order E2E cũng đã chạy trong suite 6/6: chặn cancel khi chưa đủ delivery failures và chặn xác nhận COD khi Order còn SHIPPING.
- Các log `AI_SERVICE_AUTH_ERROR`, `P2003` và `AI_REQUEST_ABORTED` là log từ các tình huống lỗi được test mô phỏng; toàn bộ test vẫn PASS.
- NFR-AC-06 có thể chuyển sang PASS cho bằng chứng Backend test/unit transaction hiện có; chưa có wall-clock E2E chứng minh toàn bộ request bị giới hạn đúng 30 giây nếu tiêu chí yêu cầu kiểm tra ở mức đó.
- NFR-AC-07 vẫn OPEN: cần full Git history secret scan. Các checkpoint P3.4 và Development DB migration status vẫn cần rà soát cuối trước khi đóng Giai đoạn 4.


### Checkpoint Development Database cuối Giai đoạn 4 (23/12/2026)

- Người dùng chạy `npm run prisma:dev:status` và xác nhận Prisma nhận diện **6 migrations**; kết quả cuối: **Database schema is up to date!**
- Development DB được xác nhận đúng identity `localhost:5433/nnkb_football_shop_dev`; shadow DB `localhost:5433/nnkb_football_shop_dev_shadow` được reset theo cơ chế kiểm tra migration của Prisma.
- Không có thao tác reset Development DB hoặc Official DB. Giữ Prisma/Prisma Client 7.10.1; thông báo Prisma 8.0.0-rc.46 chỉ là bản cập nhật tùy chọn, không nâng cấp trong giai đoạn nghiệm thu.
- P3.4 image lifecycle có các test thuộc Admin Product suite; full regression vừa xác nhận Admin Product 36/36 PASS.
- Việc còn mở để kết luận Giai đoạn 4: NFR-AC-07 – quét secret trên toàn bộ Git history. Không tuyên bố PASS chỉ dựa trên rà soát env templates.


### Secret scan toàn bộ Git history – NFR-AC-07 (23/12/2026)

- Người dùng cài Gitleaks **8.30.1** qua WinGet và chạy trực tiếp executable do PowerShell chưa nhận PATH alias.
- Lệnh quét: `gitleaks git --log-opts="--all" --redact --report-format json --report-path "$env:TEMP\nnkb-gitleaks-report.json" .` (thực tế report path do người dùng chạy là `$env:TEMP\nnbk-gitleaks-report.json`? Kiểm tra lại: tên chính xác là `nnkb-gitleaks-report.json`).
- Kết quả người dùng cung cấp: **823 commits scanned**, khoảng **2.59 MB** được quét, **`no leaks found`**.
- **NFR-AC-07: PASS – Gitleaks Git history scan** trong phạm vi refs có sẵn tại thời điểm chạy (`--all`). Báo cáo JSON nằm trong thư mục TEMP cục bộ, không đưa vào repository.
- Giới hạn: đây là kết quả theo bộ quy tắc Gitleaks và refs local có sẵn; không phải chứng nhận an toàn tuyệt đối hay xác minh các refs chưa được fetch.

## 8. Cập nhật Giai đoạn 5 – Frontend Foundation (23/12/2026)

### F5.1 – Nền tảng Frontend

- Đã xác nhận nhánh triển khai `feature/frontend-foundation` bắt đầu từ commit tích hợp Backend `3813d770ee5e3113ba9247987fffce1ca1cf19e4`; nhánh `main` không bị thay đổi.
- Đã chốt React Router DOM 7.18.8 làm thư viện định tuyến, giữ nguyên React 19, Vite 8, JavaScript và Bootstrap 5.
- Đã bổ sung định tuyến cho trang công khai, đăng nhập Customer, đăng nhập Admin, khu vực Customer được bảo vệ và khu vực Admin được bảo vệ theo Role.
- Đã đưa khôi phục phiên qua `GET /v1/auth/me`, đăng nhập, đăng xuất và kiểm tra Role vào Auth Provider dùng chung.
- Route được bảo vệ giữ lại đường dẫn người dùng định truy cập để điều hướng sau đăng nhập; tài khoản sai Role được chuyển về khu vực phù hợp. Backend vẫn là nguồn xác thực và phân quyền cuối cùng.
- Giữ nguyên Product Workspace hiện có, bao gồm tìm kiếm, lọc, sắp xếp, phân trang, tùy chỉnh cột và phím tắt; điều chỉnh dependency Hook để không dùng refresh counter như dependency giả trong callback.
- Bổ sung Public Layout và Customer Layout mức nền tảng. Trang tài khoản Customer hiện chỉ là điểm vào có bảo vệ session; chưa triển khai hồ sơ, địa chỉ, giỏ hàng hoặc đơn hàng.
- API client bổ sung cơ chế gộp yêu cầu lấy CSRF token đồng thời, tránh nhiều request khởi tạo token trùng nhau; tiếp tục dùng cookie session và `credentials: include`.
- **Chưa xác nhận lint/build sau thay đổi.** Cần chạy `npm run lint` và `npm run build` tại máy phát triển trước khi đánh dấu F5.1 hoàn thành.
- Dependency `react-router-dom@7.18.8` đã được cài tại working tree local. Package manifest được cập nhật trong thay đổi F5.1; lockfile local do npm tạo phải được giữ nguyên và đưa vào đồng bộ tại máy phát triển.
- Không truy cập Database, không chạy migration/reset, không thay đổi Backend hoặc AI Service trong F5.1.


### Cập nhật thiết kế giao diện Frontend – 23/12/2026

- Đã triển khai đợt thiết kế lại giao diện trên branch `feature/frontend-foundation`, không thay đổi `main` và không sửa hợp đồng API/luồng xác thực.
- Định hướng thị giác: **Football Editorial / NNKB Football Culture**; bảng màu xanh đen – xanh neon – nền giấy sáng, typography đậm, bố cục tạp chí thể thao và responsive.
- Đã thiết kế lại trang chủ: announcement bar, navigation, hero, collection cards, brand manifesto, lợi ích dịch vụ và footer.
- Đã thiết kế lại màn hình Customer/Admin Login, Customer Account; cập nhật title/theme metadata.
- Giữ nguyên ProductWorkspace, API client, Router, session restore và role guards.
- Commit: `352a3ae51cee49636e2d8346a23b9deafbd9b097` – `feat(frontend): redesign NNKB storefront experience`.
- **Chưa xác nhận lint/build hoặc kiểm thử trình duyệt local**; cần chạy `npm run lint` và `npm run build` trong thư mục `frontend` trước khi nghiệm thu.
- Lưu ý: các thẻ collection hiện là lối dẫn đến đăng nhập; chưa hiển thị sản phẩm thật vì Public Product Listing API chưa được tích hợp vào màn hình này.


## Cập nhật Frontend – 12SPORT (23/12/2026)
- Theo yêu cầu mới, thương hiệu hiển thị được đổi thành **12SPORT**; tên repository, mã dự án và kiến trúc kỹ thuật vẫn giữ NNKB-Football-Shop.
- Bắt đầu thử nghiệm hướng thiết kế Premium Football Performance dựa trên prompt tham khảo: nền đen #0B0B0B, panel #151515, card #222222, đỏ #E53935, chữ trắng/xám và typography Manrope.
- Đã cập nhật nhận diện ở Public Header, trang chủ, nội dung thương hiệu, Customer Account, Footer và metadata trình duyệt.
- Hero được chuyển thông điệp sang “BUILT FOR THE GAME.”; các khu vực collection, manifesto, benefits, login và customer shell được đồng bộ dark/red.
- Giữ React + Vite + JavaScript + Bootstrap 5, React Router, Auth/CSRF và Admin Product Workspace hiện có; không thay đổi Backend/API.
- Đây là lát cắt thiết kế đầu tiên (Homepage/brand foundation), chưa phải toàn bộ Frontend. Product listing/detail, Cart/Checkout, Customer profile/order/address và responsive QA tiếp tục ở các bước sau.
- Chưa chạy lint/build hoặc browser QA trong môi trường local của người dùng; cần xác minh sau khi pull branch.


### Ticker strip 12SPORT – 23/12/2026

- Chuyển ticker thông điệp thương hiệu sang cấu trúc hai nhóm nội dung giống nhau để tạo vòng chạy liên tục, không bị khoảng trống khi lặp.
- Căn đều khoảng cách giữa thông điệp và ký hiệu; tạm dừng khi rê chuột, đồng thời tôn trọng thiết lập `prefers-reduced-motion` của thiết bị.
- Chỉ thay đổi giao diện Frontend; không ảnh hưởng API, Auth hoặc Backend.


### Điều chỉnh ticker – chuyển động liên tục (23/12/2026)

- Sửa ticker để luôn chạy marquee vô hạn với tốc độ tuyến tính; bỏ cơ chế dừng khi hover và bỏ CSS tắt animation theo `prefers-reduced-motion`, tránh trường hợp ticker đứng yên do con trỏ hoặc thiết lập hệ điều hành.
- Dùng `translate3d` và giữ hai nhóm nội dung lặp cùng cấu trúc để vòng lặp liền mạch.


### Điều chỉnh Public Header và nhận diện logo – 23/12/2026

- Gỡ liên kết **Quản trị** khỏi Public Header; route `/admin/login`, Admin Login và phân quyền Admin vẫn được giữ nguyên.
- Đổi nhãn nút **Tài khoản** thành **Đăng nhập**, giữ nguyên đích `/login`.
- Loại bỏ biểu tượng chữ **N** nền đỏ khỏi các vị trí nhận diện thương hiệu (Public Header, Footer, Login và Admin sidebar); giữ tên chữ **12SPORT** cùng dòng mô tả thương hiệu.
- Chỉ thay đổi JSX giao diện và tài liệu tiến độ; không thay đổi API, session, CSRF hoặc role guard.


### Bắt đầu thiết kế lại Admin – 23/12/2026

- Rà soát Admin hiện tại trên `feature/frontend-foundation`: phạm vi giao diện đã có là Admin Login và Product Workspace; Product Workspace đang dùng sidebar navy và bảng sáng, chưa có bộ khung điều hướng cho các phân hệ Admin khác.
- Bắt đầu chuyển Admin sang hướng **12SPORT Control**: nền đen, panel than, đường viền xám, điểm nhấn đỏ; typography Manrope; sidebar và topbar theo phong cách back-office.
- Đợt đầu tập trung làm mới Admin shell, sidebar, breadcrumb, trang Quản lý sản phẩm, thẻ thông tin danh sách, toolbar, bảng và responsive mobile.
- Giữ nguyên logic lấy danh sách sản phẩm, tìm kiếm, lọc trạng thái, sắp xếp, phân trang, tùy chỉnh cột, phím tắt, Auth/session, CSRF và role guard. Không thêm dữ liệu giả, không hiển thị nút tạo sản phẩm chưa có xử lý.
- Không thay đổi Backend, API contract, Database hoặc nhánh `main`.
- Chưa xác nhận lint/build hoặc kiểm thử giao diện trên trình duyệt local; cần chạy `npm run lint` và `npm run build` trong `frontend` sau khi pull.


### Admin Dashboard kết nối API thật – 23/12/2026

- Bổ sung hàm Frontend `getAdminDashboard` gọi `GET /api/v1/admin/dashboard` qua request client hiện có, giữ cookie session và xử lý lỗi thống nhất.
- Bổ sung trang Tổng quan Admin: chọn 7 ngày / 6 tháng; KPI doanh thu và đơn theo thống kê, biến thể hoạt động, cảnh báo tồn kho; biểu đồ doanh thu; top sản phẩm; phân bổ trạng thái đơn.
- Dữ liệu lấy trực tiếp từ `admin-dashboard.service.js`; không tạo số liệu giả. Có trạng thái tải, lỗi và làm mới.
- Thêm điều hướng Tổng quan và Sản phẩm trong sidebar; route Dashboard nằm trong `RequireAuth roles=['ADMIN']`.
- Giữ nguyên API và logic Product Workspace; không sửa Backend/Database.
- Chưa chạy lint/build hoặc browser E2E tại máy local. Cần xác minh sau khi pull.


### Điều chỉnh nút Làm mới trang Admin Dashboard – 23/12/2026

- Nút Làm mới phản ánh trạng thái request: khóa khi dữ liệu đang tải, đổi nhãn thành “Đang làm mới…” và xoay biểu tượng.
- Giữ nguyên API `GET /api/v1/admin/dashboard`, bộ lọc kỳ thống kê và cơ chế hủy request cũ bằng AbortController; sau khi request kết thúc hoặc lỗi, nút tự hoạt động lại.
- Chỉ thay đổi trải nghiệm tương tác và CSS Frontend; không sửa Backend, API contract hoặc Database.
- Chưa chạy lint/build hoặc kiểm thử trình duyệt local; cần xác minh tại máy phát triển sau khi pull.


### Đồng bộ nút Làm mới giữa Admin Dashboard và Sản phẩm – 23/12/2026

- Chuẩn hóa nút Làm mới trên trang Tổng quan dùng cùng markup, class CSS và hành vi với nút trên trang Sản phẩm.
- Cả hai trang cùng có chiều rộng tối thiểu, icon xoay khi tải, nhãn “Đang làm mới…”, trạng thái disabled và `aria-busy` trong thời gian request.
- Không thay đổi bộ lọc, API, logic tải dữ liệu hoặc các chức năng khác của hai trang.
- Chưa chạy lint/build hoặc browser QA tại máy local; cần xác minh sau khi pull.


### Khắc phục giật khi chuyển Admin và khóa thao tác Làm mới – 23/12/2026

- Bổ sung cache dữ liệu Frontend trong bộ nhớ cho danh sách sản phẩm theo bộ lọc/phân trang và Dashboard theo kỳ thống kê; khi quay lại trang đã tải, giao diện hiển thị dữ liệu đã có ngay thay vì chờ request rồi dựng lại toàn bộ nội dung.
- Giới hạn cache danh sách sản phẩm tối đa 20 bộ lọc gần nhất để tránh tăng bộ nhớ không kiểm soát.
- Khi danh sách sản phẩm đang tải lại, giữ nguyên các dòng dữ liệu hiện có; chỉ dùng trạng thái “Đang tải” khi chưa có dữ liệu, tránh bảng co lại rồi bung ra gây giật bố cục.
- Thêm khóa đồng bộ bằng useRef cho nút Làm mới trên cả Dashboard và Sản phẩm. Khóa được đặt ngay trong click handler, trước khi React render; các lần nhấn tiếp theo bị bỏ qua cho đến khi request hoàn tất.
- Nút vẫn dùng chung markup/CSS, disabled và aria-busy; lỗi request cũng kết thúc trạng thái làm mới và mở khóa nút.
- Không thay đổi API, Backend, Database, Auth hoặc phân quyền. Dữ liệu cache chỉ tồn tại trong phiên tab hiện tại; người dùng có thể chủ động tải mới bằng nút Làm mới.
- Chưa chạy lint/build hoặc browser QA tại máy local; cần xác minh sau khi pull.


### Chuẩn hóa nút Làm mới thành component dùng chung – 23/12/2026

- Tạo component AdminRefreshButton dùng chung cho Dashboard và Quản lý sản phẩm; component tự khóa đồng bộ ngay khi click, chuyển sang disabled và nhãn “Đang làm mới…” cho đến khi tác vụ tải dữ liệu kết thúc.
- Component quản lý khóa click riêng bằng useRef, nên các lần nhấn liên tiếp bị chặn ngay cả trước khi React cập nhật giao diện; trạng thái được mở lại khi tác vụ hoàn tất.
- Cố định kích thước nút ở cả hai trang (136px), không đổi chiều rộng khi nhãn chuyển từ “Làm mới” sang “Đang làm mới…”.
- Cố định select kỳ thống kê Dashboard ở 170px và ngăn flex co giãn nút/select khi trạng thái loading thay đổi; trên màn hình nhỏ các control giữ kích thước xác định và tự xuống dòng nếu thiếu chỗ.
- Không thay đổi API/Backend/Database. Chưa chạy lint/build/browser QA tại máy local.


### Sửa triệt để khóa nút Làm mới Dashboard – 23/12/2026

- Sửa component dùng chung AdminRefreshButton: không còn tự nhả khóa chỉ vì nhận trạng thái loading=false ở lần render/effect ban đầu; chỉ mở khóa sau khi đã quan sát thấy tác vụ chuyển từ đang tải sang hoàn tất.
- Đồng bộ vòng đời tải Dashboard với trang Sản phẩm: dùng cùng khoảng chờ 250ms, cleanup timer và abort request khi component đổi kỳ hoặc unmount; khóa được giữ trong suốt khoảng chờ và request.
- Giữ khóa đồng bộ ở handler cấp trang và khóa tức thời trong component, ngăn nhiều lần click trước khi React kịp render.
- Không thay đổi API/Backend/Database. Chưa chạy lint/build/browser QA tại máy local.


### Admin Catalog Management – Danh mục và Đội bóng (23/12/2026)

- Bổ sung màn hình quản trị dùng chung cho Category và Team tại `/admin/catalog`, tích hợp vào sidebar Admin.
- Kết nối API Admin hiện có: danh sách có tìm kiếm/lọc trạng thái/phân trang; tạo mới; cập nhật tên/mô tả; bật/tắt ACTIVE/INACTIVE.
- Các thao tác ghi sử dụng CSRF token và session hiện tại; giữ nguyên Backend, API contract, Database và phân quyền ADMIN.
- Có trạng thái loading, lỗi API, danh sách rỗng, trạng thái lưu và hộp thoại tạo/sửa; không sử dụng dữ liệu giả.
- Chưa triển khai Season trong lát cắt này; sẽ bổ sung sau khi rà soát riêng hợp đồng Season API.
- Chưa chạy lint/build hoặc browser QA tại máy local; cần xác minh sau khi pull.


### Chuẩn hóa nút làm mới Admin thành phần dùng chung (23/12/2026)

- Sửa màn hình Danh mục/Đội bóng để dùng đúng component `AdminRefreshButton` dùng chung, giống Tổng quan và Sản phẩm; loại bỏ nút làm mới tự viết riêng tại trang Catalog.
- Catalog áp dụng khóa đồng bộ trong lúc request đang chạy, bật trạng thái loading ngay khi nhấn, bỏ qua click lặp và chỉ mở khóa sau khi request hoàn tất.
- Quy ước cho các màn hình Admin mới: bắt buộc dùng `<AdminRefreshButton loading={loading} onRefresh={handleRefresh} />`; không tạo nút refresh riêng. Component dùng chung quản lý trạng thái khóa/disabled/nhãn/icon; trang chỉ cung cấp callback làm mới dữ liệu.
- Đã kiểm tra cấu trúc nguồn và các call-site trên branch; chưa chạy lint/build hoặc browser QA trên máy local.

### Đồng bộ sidebar giữa các trang Admin – 23/12/2026

- Tách sidebar Admin thành component dùng chung AdminSidebar, được sử dụng trên Tổng quan, Sản phẩm và Danh mục/Đội bóng.
- Cả ba trang luôn hiển thị đầy đủ ba mục điều hướng: Tổng quan, Sản phẩm, Danh mục & Đội bóng; không còn khai báo menu riêng gây thiếu hoặc trùng mục.
- Trạng thái active được xác định theo URL hiện tại; khi chuyển trang chỉ đổi mục được tô sáng, không làm biến mất các mục còn lại.
- Không thay đổi route, API, Backend, Database, xác thực hoặc phân quyền.
- Chưa chạy lint/build hoặc browser QA tại máy local; cần xác minh sau khi pull.


### Admin Catalog – Quản lý mùa giải (23/12/2026)

- Mở rộng màn hình `/admin/catalog` với tab Mùa giải, bên cạnh Danh mục áo và Đội bóng.
- Kết nối các endpoint Admin Season đã có: `GET/POST /api/v1/admin/seasons`, `PATCH /:seasonId` và `PATCH /:seasonId/status`; giữ nguyên session, CSRF và phân quyền ADMIN.
- Danh sách hỗ trợ tìm kiếm, lọc trạng thái, phân trang, hiển thị khoảng năm và trạng thái; hỗ trợ tạo/sửa tên, mô tả, năm bắt đầu và năm kết thúc, bật/tắt ACTIVE/INACTIVE.
- Frontend kiểm tra năm hợp lệ và bảo đảm năm kết thúc không nhỏ hơn năm bắt đầu trước khi gửi; Backend vẫn là nguồn xác thực cuối cùng.
- Tái sử dụng API client, AdminSidebar, AdminRefreshButton, bảng, hộp thoại và trạng thái giao diện sẵn có. Không thay đổi Backend, API contract, Database hoặc migration.
- Chưa chạy lint/build hoặc browser QA trên máy local; cần xác minh sau khi pull.


### Admin Inventory – Quản lý kho hàng (23/12/2026)

- Bổ sung màn hình `/admin/inventory` và mục Kho hàng trong sidebar dùng chung.
- Tab Tồn kho hiện tại kết nối `GET /api/v1/admin/inventory`: tìm kiếm theo tên/mã sản phẩm, lọc kích cỡ, trạng thái sản phẩm/biến thể, hàng sắp hết và hết hàng; hiển thị số lượng tồn, ngưỡng cảnh báo, phân trang.
- Cho phép điều chỉnh số lượng tồn của biến thể qua endpoint hiện có `PATCH /api/v1/admin/products/:productId/variants/:variantId/stock`; gửi số tồn mục tiêu, yêu cầu số nguyên không âm, sử dụng CSRF/session. Backend ghi nhận loại MANUAL và lưu lịch sử theo logic hiện có.
- Tab Lịch sử điều chỉnh kết nối `GET /api/v1/admin/inventory/adjustments`, lọc theo nguồn biến động và khoảng ngày; hiển thị số lượng trước/sau, chênh lệch, sản phẩm, kích cỡ và mã đơn liên quan.
- Các tab dùng chung AdminSidebar và AdminRefreshButton; giữ nguyên Backend, API contract, Database, migration và phân quyền ADMIN.
- Chưa chạy lint/build hoặc browser QA trên máy local; cần xác minh sau khi pull.


### Fix Admin Dashboard – Thiếu helper định dạng doanh thu (23/12/2026)

- Bổ sung `formatCompactNumber()` dùng `Intl.NumberFormat` với locale `vi-VN` và compact notation; dùng chung cho KPI doanh thu và biểu đồ doanh thu.
- Khắc phục lỗi runtime `ReferenceError: formatCompactNumber is not defined` khiến `AdminDashboardWorkspace` crash và giao diện quản trị có thể trắng/đen.
- Chỉ thay đổi frontend helper và tiến độ; không thay đổi Backend/API/Database.
- Cần pull commit, chạy lint/build và tải lại trang để xác minh trên local.


### Admin Orders – Quản lý đơn hàng (23/12/2026)

- Bổ sung màn hình \`/admin/orders\` và mục Đơn hàng trong sidebar dùng chung.
- Danh sách kết nối \`GET /api/v1/admin/orders\`: tìm kiếm mã đơn/tên/email/số điện thoại khách hàng; lọc trạng thái đơn, trạng thái thanh toán, khoảng ngày; sắp xếp và phân trang.
- Chi tiết kết nối \`GET /api/v1/admin/orders/:orderId\`, hiển thị người nhận, khách hàng, snapshot sản phẩm/kích cỡ/số lượng/giá, tổng tiền/giảm giá/vận chuyển, lịch sử trạng thái và các lần giao thất bại.
- Tích hợp các mutation hiện có với CSRF/session: xác nhận, từ chối (bắt buộc lý do), bàn giao vận chuyển, xác nhận giao thành công, ghi nhận giao thất bại (bắt buộc lý do), hủy sau đủ ba lần giao thất bại (bắt buộc lý do), xác nhận thu COD sau khi giao thành công.
- Chỉ hiển thị thao tác phù hợp với trạng thái đơn; Backend tiếp tục xác thực và thực hiện transaction/hoàn kho/Coupon/thống kê/notification theo nghiệp vụ hiện có.
- Sử dụng AdminSidebar và AdminRefreshButton dùng chung; không sửa Backend, API contract, Database, migration hoặc quyền ADMIN.
- Chưa chạy lint/build hoặc browser QA tại máy local; cần xác minh sau khi pull.


### Admin Customers – Quản lý khách hàng (23/12/2026)

- Bổ sung màn hình \`/admin/customers\` và mục Khách hàng trong AdminSidebar dùng chung.
- Danh sách kết nối \`GET /api/v1/admin/customers\`: tìm kiếm tên/email/số điện thoại, lọc ACTIVE/LOCKED, sắp xếp mới nhất/cũ nhất và phân trang 10.
- Hồ sơ kết nối \`GET /api/v1/admin/customers/:customerId\`: thông tin liên hệ, ngày tham gia, địa chỉ giao hàng (địa chỉ mặc định trước), tổng đơn, phân bổ trạng thái đơn và doanh thu/số đơn DELIVERED.
- Lịch sử đơn kết nối \`GET /api/v1/admin/customers/:customerId/orders\`, hỗ trợ lọc trạng thái đơn/thanh toán và phân trang; hiển thị mã đơn, ngày đặt, số sản phẩm và tổng tiền.
- Tích hợp khóa/mở khóa qua \`PATCH /api/v1/admin/customers/:customerId/status\` với CSRF/session. Khóa bắt buộc lý do (tối đa 500 ký tự); Backend thu hồi Session, ghi AuditLog và phát đúng một Customer Notification theo nghiệp vụ hiện có. Mở khóa không yêu cầu lý do.
- Không cung cấp chỉnh sửa hồ sơ, đặt lại mật khẩu hoặc xóa khách hàng; giữ nguyên Backend, API contract, Database, migration và quyền ADMIN.
- Dùng AdminSidebar và AdminRefreshButton dùng chung. Chưa chạy lint/build hoặc browser QA tại máy local; cần xác minh sau khi pull.

### Admin Coupons – Quản lý mã giảm giá (23/12/2026)

- Bổ sung màn hình `/admin/coupons` và mục Mã giảm giá trong AdminSidebar dùng chung.
- Kết nối các endpoint Admin Coupon hiện có: danh sách có tìm kiếm theo mã, lọc trạng thái/loại giảm, sắp xếp theo hạn dùng hoặc ngày tạo, phân trang; xem chi tiết; tạo mới; chỉnh sửa; bật/tắt trạng thái.
- Form tạo/sửa hỗ trợ mã, mô tả, loại giảm (phần trăm/số tiền), giá trị giảm, đơn tối thiểu, mức giảm tối đa, thời gian hiệu lực và giới hạn lượt dùng. Mã được chuẩn hóa chữ hoa; khi sửa không cho đổi code theo đúng API contract.
- Frontend kiểm tra dữ liệu cơ bản trước khi gửi; Backend vẫn là nguồn xác thực cuối cùng đối với mã trùng, ngày hiệu lực, phần trăm tối đa, giới hạn lượt dùng so với usedCount và điều kiện kích hoạt lại.
- Các thao tác ghi sử dụng CSRF/session hiện tại; tái sử dụng AdminSidebar, AdminRefreshButton, bảng, phân trang và dialog chung. Không thay đổi Backend, API contract, Database, migration hoặc quyền ADMIN.
- Chưa chạy lint/build hoặc browser QA tại máy local; cần xác minh sau khi pull.

### Admin Audit Log – Nhật ký hoạt động (23/12/2026)

- Bổ sung màn hình `/admin/audit-logs` và mục Nhật ký hoạt động trong AdminSidebar dùng chung.
- Kết nối API Admin AuditLog: danh sách phân trang (10/15 bản ghi), lọc theo mã hành động, loại đối tượng, kết quả, từ khóa sản phẩm và khoảng ngày; xem chi tiết bản ghi bất biến.
- Chi tiết hiển thị người thực hiện, thời gian, đối tượng, kết quả, lý do, dữ liệu cũ/mới và metadata; dữ liệu JSON được trình bày dạng chỉ đọc.
- Tích hợp xuất XLSX theo đúng bộ lọc đang áp dụng; tải trực tiếp stream từ Backend, Backend tiếp tục ghi nhận sự kiện xuất và ngăn nhiều export đồng thời trên cùng Session.
- Tìm kiếm tên/mã sản phẩm và nhãn sản phẩm do Backend hỗ trợ; không gửi yêu cầu sửa/xóa AuditLog. Các request đọc giữ session hiện tại; không thay đổi Backend, API contract, Database, migration hoặc phân quyền ADMIN.
- Chưa chạy lint/build hoặc browser QA tại máy local; cần xác minh sau khi pull.

### Admin Settings – Cài đặt hệ thống (23/12/2026)

- Bổ sung màn hình `/admin/settings` và mục Cài đặt trong AdminSidebar dùng chung.
- Kết nối `GET/PATCH /api/v1/admin/settings` để đọc/cập nhật phí vận chuyển mặc định và ngưỡng cảnh báo tồn kho.
- Phí vận chuyển được giải thích rõ chỉ áp dụng cho đơn hàng tạo mới; snapshot đơn đã tồn tại không bị thay đổi. Backend hiện không hỗ trợ xóa cấu hình phí đã lưu nên Frontend không giả lập thao tác xóa.
- Kiểm tra số nguyên không âm và giới hạn an toàn trước khi gửi; Backend tiếp tục xác thực, transaction hóa cập nhật và ghi AuditLog khi có thay đổi. Request ghi dùng CSRF/session hiện tại.
- Có trạng thái tải, lỗi, lưu, thông báo cập nhật/no-op và nút làm mới dùng chung. Không thay đổi Backend, API contract, Database, migration hoặc phân quyền ADMIN.
- Chưa chạy lint/build hoặc browser QA tại máy local; cần xác minh sau khi pull.

### Admin Products – Hoàn thiện quản lý sản phẩm (23/12/2026)

- Mở rộng `/admin/products` với bộ lọc theo trạng thái, danh mục, đội bóng, mùa giải và loại áo; giữ tìm kiếm, sắp xếp, phân trang, tùy chỉnh cột và cache danh sách.
- Bổ sung tạo sản phẩm với metadata, 1–20 biến thể kích cỡ và tồn kho ban đầu, tối thiểu một ảnh chính; upload JPG/PNG theo giới hạn Backend. ProductCode tiếp tục do Backend sinh.
- Bổ sung chỉnh sửa metadata theo đúng field thay đổi, thêm/xóa ảnh, chọn ảnh chính; không gửi lại các tham chiếu danh mục/đội bóng/mùa giải không đổi để tránh từ chối dữ liệu cũ đã INACTIVE.
- Bổ sung quản lý biến thể hiện có: điều chỉnh tồn kho qua API InventoryAdjustment, bật/tắt trạng thái; không tự tạo/xóa kích cỡ vì Backend chưa cung cấp mutation tương ứng.
- Bổ sung trạng thái Product, sao chép một sản phẩm, sao chép hàng loạt và xóa hàng loạt. UI nêu rõ bản sao mặc định INACTIVE/tồn kho 0; xóa có thể bị từ chối nếu có lịch sử Order hoặc Inventory.
- Bổ sung lịch sử embedding và retry cho ảnh FAILED đủ điều kiện; giữ nguyên quy trình xử lý embedding và storage phía Backend.
- Bổ sung import XLSX/JSON/XML (tối đa 10 MB), tải file JSON lỗi từng dòng; export XLSX theo bộ lọc (Backend giới hạn 5.000 sản phẩm/lần). Thông báo rõ import khởi tạo tồn kho biến thể bằng 0.
- Dùng API/CSRF/session và quyền ADMIN hiện có; không thay đổi Backend, API contract, Database hoặc migration.
- Chưa chạy lint/build hoặc browser QA tại máy local; cần xác minh sau khi pull.



### Admin Products – Tổ chức lại khu vực heading actions (23/12/2026)

- Sắp xếp lại cụm thao tác đầu trang Quản lý sản phẩm theo hai cấp: thao tác chính (Làm mới, Thêm sản phẩm) và công cụ dữ liệu (chọn định dạng, Xuất file, Nhập dữ liệu).
- Gom nhóm nhập/xuất trong một vùng công cụ riêng, thêm nhãn phân khu và phân cấp nút để thao tác chính nổi bật hơn.
- Tối ưu responsive: tự xuống dòng ở màn hình trung bình, chuyển công cụ nhập/xuất thành bố cục dọc trên mobile và tránh tràn ở màn hình hẹp.
- Chỉ thay đổi markup và CSS của khu vực heading actions; giữ nguyên handler, state, API, định dạng XLSX/JSON/XML và luồng import hiện tại.
- Chưa chạy lint/build hoặc browser QA tại máy local; cần pull và xác minh hiển thị trên desktop/mobile.


### Admin Audit Logs – Đồng bộ bố cục nút xuất file (23/12/2026)

- Tổ chức lại heading actions của trang Nhật ký hoạt động theo cùng ngôn ngữ giao diện với trang Quản lý sản phẩm.
- Đặt nút Làm mới độc lập; gom nút Xuất Excel trong một vùng công cụ có nhãn XUẤT DỮ LIỆU.
- Bổ sung responsive cho tablet/mobile, giữ nguyên trạng thái exporting, handler exportLogs và API xuất nhật ký.
- Chỉ thay đổi JSX/CSS và tài liệu tiến độ; chưa chạy lint/build hoặc browser QA tại máy local.


### Admin Audit Logs – Bổ sung xuất JSON/XML (23/12/2026)

- Bổ sung lựa chọn định dạng XLSX, JSON và XML tại heading của trang Nhật ký hoạt động.
- Mở rộng API export bằng query `format=xlsx|json|xml`; mặc định XLSX để tương thích ngược.
- Backend stream JSON/XML từ cùng snapshot và bộ lọc AuditLog; XML escape nội dung, object fields được serialize JSON; giữ audit event export và giới hạn đồng thời hiện có.
- E2E regression XLSX hiện có được giữ nguyên; cần bổ sung/chạy kiểm thử HTTP JSON/XML tại local cùng `npm run test:admin-audit-log` và `npm run test:backend`, sau đó lint/build frontend.


### Admin Products – Đánh dấu tên sản phẩm được sao chép (23/12/2026)

- Khi sao chép một sản phẩm hoặc sao chép hàng loạt, tên bản sao được tạo với hậu tố `_COPY` ở cuối để dễ phân biệt với sản phẩm gốc.
- Giữ nguyên trạng thái mặc định INACTIVE, tồn kho 0, biến thể, metadata và cơ chế nhân bản ảnh độc lập; chỉ thay đổi tên của bản sao.
- Bảo đảm hậu tố `_COPY` vẫn được giữ nếu tên gốc đạt giới hạn 200 ký tự bằng cách giới hạn phần tên trước hậu tố.
- Cập nhật HTTP E2E assertion cho tên sản phẩm sau khi copy. Chưa chạy kiểm thử tại máy local; cần pull và chạy `npm run test:admin-product-copy` (nếu script được khai báo) hoặc runner tương ứng, sau đó `npm run test:backend`.

### Giai đoạn 5 – Chuẩn bị dữ liệu DEMO cho trang quản trị (23/12/2026)

- Bổ sung lệnh `npm run seed:admin-demo`, chạy thông qua `run-development-task.js` để nạp và xác thực cấu hình Development DB trước khi khởi tạo Prisma. Script chỉ chạy với định danh `localhost:5433/nnkb_football_shop_dev`; không chạy trên database chính.
- Seed có thể chạy lại: dùng các mã sản phẩm, email khách hàng, tên danh mục/đội bóng và khóa idempotency có tiền tố DEMO; không xóa dữ liệu người dùng và không tạo trùng đơn khi chạy lại.
- Dữ liệu dự kiến gồm 3 Category, 3 Team, 3 Season, 5 sản phẩm, biến thể nhiều mức tồn kho, 3 khách hàng/địa chỉ và 7 đơn hàng bao phủ đủ 6 trạng thái (có 2 đơn DELIVERED: một gần đây, một khoảng 2 tháng trước). Đơn có OrderItem, OrderStatusHistory, InventoryAdjustment và CODPayment phù hợp trạng thái.
- Bổ sung BusinessStatistic cho doanh thu gần đây, doanh thu lịch sử và sản phẩm bán chạy để Dashboard hiển thị số liệu theo cơ chế thống kê hiện có.
- Đã thêm mã nguồn seed và đăng ký script/task trên nhánh `feature/admin-demo-data`. Chưa chạy được seed trên Development DB của máy người dùng; cần kiểm thử thực tế sau khi pull. Không thay đổi schema hoặc migration.

### 2026-12-24 – Sửa delegate CODPayment trong seed dữ liệu DEMO
- Đối chiếu `schema.prisma` xác nhận model tên `CODPayment`; Prisma Client tạo delegate `cODPayment` (hạ chữ cái đầu, giữ nguyên các chữ hoa tiếp theo).
- Sửa preflight delegate và lệnh tạo COD payment trong `backend/scripts/seed-admin-demo.js` từ `codPayment` thành `cODPayment`.
- Chưa xác nhận seed thành công trên máy phát triển; cần chạy lại `npm run seed:admin-demo` sau khi pull commit.
- Rà soát thêm tính toàn vẹn dữ liệu: đọc tồn kho mới nhất trong transaction trước mỗi đơn để tránh dùng số tồn cũ; chỉ tạo thống kê mẫu khi khóa duy nhất chưa tồn tại, không ghi đè số liệu thật.

### 2026-12-24 – Căn chiều rộng khung Checkout trong Cài đặt
- Bỏ giới hạn `max-width: 900px` của `.settings-panel`; đặt `width: 100%; max-width: none` để khung Checkout/Vận chuyển rộng bằng khung thống kê phía trên trong cùng vùng nội dung.
- Chỉ thay đổi CSS trình bày, không ảnh hưởng API hoặc dữ liệu cài đặt.

### 2026-12-24 – Giai đoạn 5 Frontend: bắt đầu giao diện khách hàng / Shop
- Chuyển trọng tâm sau khi hoàn thiện phạm vi giao diện Admin sang storefront khách hàng 12SPORT.
- Hoàn thiện trang Shop tại `/shop`: lấy danh sách sản phẩm đang ACTIVE từ Public Product API; đồng bộ danh mục, đội bóng, mùa giải; tìm kiếm theo từ khóa/mã sản phẩm; lọc loại áo; sắp xếp theo mới nhất/giá/tên; phân trang 12 sản phẩm.
- Bổ sung trạng thái tải, lỗi, danh sách trống, ảnh sản phẩm chính và responsive desktop/mobile. Điều hướng từ Header và CTA trang chủ sang Shop.
- Bổ sung API client công khai dùng endpoint `GET /v1/products`, `GET /v1/categories`, `GET /v1/teams`, `GET /v1/seasons`; không thay đổi Backend/API contract.
- Chưa xác minh lint/build hoặc chạy trình duyệt trên máy local; bước tiếp theo là kiểm tra UI với Development DB đã seed DEMO, sau đó triển khai Product Detail.


### 2026-12-24 – Shop: bổ sung ảnh nền mờ cho khu vực giới thiệu

- Bổ sung ảnh sân vận động làm nền cho `.shop-intro`, sử dụng lớp phủ tối và hiệu ứng blur nhẹ để tạo chiều sâu nhưng vẫn ưu tiên độ tương phản của tiêu đề và mô tả.
- Giữ nguyên cấu trúc JSX, nội dung, bố cục desktop/mobile và toàn bộ luồng tải dữ liệu Shop; không thay đổi API.
- Chưa chạy lint/build hoặc browser QA tại máy local; cần kiểm tra độ rõ chữ và vị trí ảnh trên desktop/mobile sau khi pull.


### 2026-12-24 – Giai đoạn 5 Frontend: triển khai trang chi tiết sản phẩm

- Bổ sung route công khai `/products/:productId` và API client `GET /v1/products/:productId`, sử dụng đúng Public Product API hiện có; không thay đổi Backend hoặc API contract.
- Trang chi tiết hiển thị ảnh sản phẩm và gallery thumbnail, mã sản phẩm, tên, giá, đội bóng/danh mục, loại áo, mùa giải và mô tả; danh sách kích cỡ lấy từ các Variant ACTIVE do Backend trả về.
- Bổ sung chọn size, điều chỉnh số lượng (1–99) và thêm vào giỏ qua `POST /v1/cart/items` với CSRF; yêu cầu đăng nhập CUSTOMER. Backend tiếp tục chịu trách nhiệm xác thực trạng thái Variant/Product và xử lý tồn kho; giao diện không tự suy đoán tồn kho vì Public Product API không trả stockQuantity.
- Chuyển thẻ sản phẩm ở Shop và sản phẩm liên quan thành liên kết tới trang chi tiết; bổ sung sản phẩm liên quan theo đội bóng hoặc danh mục khi có dữ liệu tham chiếu.
- Bổ sung trạng thái tải/lỗi/không tìm thấy, phản hồi thêm giỏ thành công/thất bại và CSS responsive desktop/mobile theo nhận diện 12SPORT.
- Chưa chạy lint/build hoặc browser QA tại máy local; cần pull nhánh, kiểm tra với Development DB và xác minh luồng thêm giỏ bằng tài khoản CUSTOMER.


### 2026-12-24 – Frontend: chuẩn hóa thứ tự kích cỡ sản phẩm

- Chuẩn hóa thứ tự hiển thị và lựa chọn mặc định ở trang chi tiết sản phẩm theo S → M → L → XL, không phụ thuộc thứ tự Variant Backend trả về.
- Các kích cỡ khác (nếu có) được đưa xuống sau nhóm kích cỡ chuẩn và sắp xếp theo tên; không thay đổi dữ liệu Variant, tồn kho hoặc API.
- Chưa chạy lint/build hoặc browser QA tại máy local; cần pull nhánh và kiểm tra trực quan trang chi tiết sản phẩm.


### 2026-12-24 – Frontend: sửa vị trí cuộn và khung hiển thị Product Detail

- Bổ sung xử lý cuộn về đầu trang mỗi khi pathname thay đổi, tránh giữ lại scroll position của Shop khi điều hướng sang trang chi tiết khiến phần đầu ảnh và thông tin bị khuất dưới Header sticky.
- Căn giữa hai cột ảnh/thông tin; điều chỉnh chiều cao vùng ảnh theo viewport desktop/tablet để ảnh sản phẩm nằm gọn trong khung nhìn, vẫn giữ object-fit: contain để không cắt ảnh.
- Trên mobile, vùng ảnh tiếp tục co giãn theo tỷ lệ nội dung, không khóa chiều cao desktop.
- Không thay đổi API, dữ liệu sản phẩm, chọn kích cỡ hoặc luồng giỏ hàng. Chưa chạy lint/build/browser QA tại máy local; cần pull và kiểm tra điều hướng từ Shop ở desktop/mobile.

### 2026-12-24 – Giai đoạn 5 Frontend: giao diện AI Visual Search cho khách hàng

- Bổ sung khu vực tìm kiếm sản phẩm bằng hình ảnh ngay trên Shop, dùng đúng POST /v1/ai/visual-search với multipart field image; Frontend chỉ gọi Backend, không gọi AI Service trực tiếp.
- Hỗ trợ chọn ảnh JPG/JPEG/PNG tối đa 10 MB, xem trước, xóa/thay ảnh và chụp ảnh qua camera trên thiết bị hỗ trợ; chỉ gửi request khi người dùng nhấn nút Tìm kiếm.
- Hiển thị trạng thái đang xử lý, lỗi định dạng/dung lượng, lỗi giới hạn lượt hoặc AI timeout; giữ ảnh đầu vào khi request thất bại và không tự động retry.
- Hiển thị các sản phẩm Backend trả về dưới dạng Product Cards, không hiển thị similarity score; nhấn card mở trang chi tiết. Kết quả mới thay thế kết quả cũ; không có kết quả thì hiển thị trạng thái rỗng.
- Không lưu ảnh hoặc lịch sử tìm kiếm; không thay đổi Backend, AI Service, Database hay API contract. Chưa chạy lint/build/browser QA tại máy local; cần kiểm tra upload/camera, giới hạn 10 MB, Guest/Customer và các trạng thái API sau khi pull.

### 2026-12-24 – AI Visual Search: chẩn đoán đối chiếu embedding dữ liệu Development

- Bổ sung `npm run diagnose:visual-search` (read-only): bắt buộc xác nhận đúng `localhost:5433/nnkb_football_shop_dev`, xác minh database/user sau kết nối, đọc tối đa 200 ảnh sản phẩm ACTIVE và so sánh embedding đang lưu với embedding tạo lại từ đúng file ảnh trên storage qua AI Service.
- Báo cáo trạng thái embedding, model name, ảnh primary, timestamp, cosine stored-vs-fresh; không cập nhật/xóa vector, không chạy migration, không thay đổi cấu hình.
- Mở rộng `ai-service/evaluate_visual_search.py` với threshold sweep (TP/FP/FN/TN, precision, recall, false-positive-rate) cho bộ fixture hiện có; chỉ mang tính chẩn đoán, không tự chọn hoặc phê duyệt threshold vì fixture còn nhỏ và đang có overlap.
- Chưa chạy được diagnostic trên Development DB của người dùng trong phiên này. Sau khi pull, cần chạy diagnostic để xác định dữ liệu embedding có khớp file ảnh gốc trước khi quyết định thay model hoặc preprocessing.


### 2026-12-24 – Sửa lỗi thêm ảnh đầu tiên cho sản phẩm chưa có ảnh

- Xác định DEMO-005 chưa có bản ghi nào trong `product_images`; luồng cập nhật ảnh đang yêu cầu đúng một ảnh chính hiện tại nên từ chối upload đầu tiên với `PRODUCT_PRIMARY_IMAGE_INVALID`.
- Điều chỉnh Backend cho phép ngoại lệ có kiểm soát khi sản phẩm chưa có ảnh và request đồng thời chỉ định ảnh upload làm ảnh chính; ảnh đầu tiên được đặt làm current primary ngay trong transaction (embedding vẫn PENDING), tương tự luồng tạo sản phẩm mới. Nhờ đó invariant luôn có đúng một ảnh chính và ảnh vẫn có thể retry embedding nếu xử lý thất bại.
- Giữ nguyên kiểm tra nghiêm ngặt với sản phẩm đã có ảnh, không cho phép tiếp tục nếu dữ liệu có nhiều ảnh chính hoặc thiếu ảnh chính bất thường.
- Bổ sung HTTP E2E cho trường hợp tạo sản phẩm không có ảnh rồi PATCH upload ảnh đầu tiên; xác nhận ảnh được đặt `isPrimary=true`, `pendingIsPrimary=null`, `embeddingStatus=PENDING`. Test được đưa vào runner `npm run test:admin-product` hiện có.
- Chưa chạy test trên Development DB trong môi trường local của người dùng; cần pull nhánh sửa lỗi và chạy `npm run test:admin-product`.


- Sau lượt chạy kiểm thử đầu tiên, điều chỉnh payload của HTTP E2E PATCH theo đúng hợp đồng `imageMetadata` của API cập nhật ảnh (chỉ `clientId`, không gửi `displayOrder`; trường này chỉ thuộc API tạo sản phẩm). Không thay đổi API production.


### 2026-12-24 – HTTP E2E: chấp nhận trạng thái embedding bất đồng bộ

- Điều chỉnh assertion của test upload ảnh đầu tiên: tại thời điểm đọc lại bản ghi, `embeddingStatus` có thể là `PENDING` hoặc `PROCESSING` vì worker embedding được kích hoạt bất đồng bộ ngay sau khi upload.
- Test vẫn bắt buộc xác nhận chỉ có một ảnh, ảnh đó là current primary (`isPrimary=true`), không có cờ pending-primary (`pendingIsPrimary=null`); không nới lỏng invariant ảnh chính hoặc thay đổi logic Backend.
- Lượt chạy trước đạt 36/37; chưa có kết quả chạy lại sau điều chỉnh này. Cần chạy lại `npm run test:admin-product` trên Development DB.


### 2026-12-24 – Xác nhận kiểm thử sửa lỗi upload ảnh đầu tiên

- Người dùng xác nhận chạy `npm run test:admin-product` trên Development DB thành công: **37/37 tests PASS**.
- HTTP E2E xác nhận sản phẩm chưa có ảnh có thể PATCH upload ảnh đầu tiên; ảnh được lưu làm current primary (`isPrimary=true`), `pendingIsPrimary=null`. Trạng thái embedding chấp nhận `PENDING` hoặc `PROCESSING` do worker chạy bất đồng bộ.
- PR #17 được kiểm tra trên GitHub: nhánh đích `feature/frontend-foundation`, không có conflict (`mergeable=true`, `mergeable_state=clean`). Không có check-run CI được báo cáo cho commit HEAD; kết quả 37/37 là kiểm thử local do người dùng xác nhận.
- Phạm vi PR chỉ gồm Backend image service, HTTP E2E và tài liệu tiến độ; không thay đổi schema, migration hoặc `main`. Chưa merge PR.


### 2026-12-24 – Giai đoạn 5 Frontend: triển khai giao diện Giỏ hàng Customer

- Hoàn thiện giao diện Giỏ hàng trên nhánh `feature/frontend-foundation`, đặt trong vùng bảo vệ CUSTOMER và bổ sung điều hướng Giỏ hàng/Tài khoản ở Customer header.
- Kết nối các endpoint Backend hiện có: `GET /v1/cart`, `PATCH /v1/cart/items/:cartItemId`, `DELETE /v1/cart/items/:cartItemId`, `DELETE /v1/cart`; các thao tác ghi gửi CSRF token qua API client.
- Hiển thị danh sách sản phẩm, kích cỡ, số lượng, đơn giá, thành tiền, tạm tính; hỗ trợ tăng/giảm số lượng (1–99), xóa từng sản phẩm, xóa toàn bộ giỏ hàng, trạng thái rỗng/đang tải/lỗi và cảnh báo mặt hàng không còn khả dụng hoặc vượt tồn kho.
- Không thay đổi Backend, Database, API contract hoặc lưu dữ liệu giỏ hàng ở LocalStorage. Checkout chưa được triển khai trong bước này; nút đặt hàng được giữ ở trạng thái disabled để tránh điều hướng tới luồng chưa có giao diện.
- Chưa chạy lint/build hoặc browser QA trong môi trường local của người dùng; cần pull nhánh, chạy kiểm tra Frontend và xác nhận các thao tác với Customer session trên Development.


### 2026-12-24 – Điều chỉnh thứ tự ưu tiên Giai đoạn 5: tạm hoãn hoàn thiện AI Visual Search

- Theo thống nhất, tạm dừng nghiên cứu/mở rộng dữ liệu và hiệu chuẩn chất lượng AI Visual Search để ưu tiên hoàn thiện các giao diện Frontend còn lại.
- Các việc cần quay lại sau: mở rộng dữ liệu áo bóng đá nhiều mùa giải/đội bóng/loại áo; kiểm tra nguồn và quyền sử dụng ảnh; xây dựng query có nhãn ground-truth; đánh giá riêng nhận diện loại ảnh, truy hồi đúng sản phẩm/season/variant và khả năng từ chối khi catalog không có kết quả phù hợp.
- Dataset Jersey Recognizer chỉ là nguồn tham khảo/ứng viên đánh giá, chưa tích hợp và chưa được xác minh đủ nhãn mùa giải/phiên bản. Giữ nguyên model, threshold, trọng số CLIP/HSV và API hiện tại trong thời gian ưu tiên giao diện.
- Sau khi hoàn thiện các màn hình mua sắm, tài khoản và quản trị cần thiết, quay lại xử lý các hạng mục AI nêu trên.


### 2026-12-24 – Điều chỉnh nút thao tác tại trang Giỏ hàng và Chi tiết sản phẩm

- Khôi phục nút tại trang Giỏ hàng thành “TIẾP TỤC ĐẶT HÀNG · SẮP HOÀN THIỆN”; nút vẫn disabled vì luồng Checkout chưa được triển khai, không tự điều hướng khách hàng về Shop.
- Nút thao tác trên trang Chi tiết sản phẩm sử dụng hành động “THÊM VÀO GIỎ HÀNG”, không tạo đơn hàng trực tiếp. Với Customer đã đăng nhập, thao tác gọi API thêm sản phẩm vào Customer Cart.
- Lưu ý: Guest Cart (lưu LocalStorage, xem/cập nhật/xóa và đồng bộ sau đăng nhập) vẫn là hạng mục cần triển khai riêng; hiện tại khách chưa đăng nhập chưa thể thêm sản phẩm bằng luồng Guest Cart.
- Chưa chạy lint/build hoặc browser QA sau thay đổi.

### 2026-12-24 – Giai đoạn 5 Frontend: triển khai Guest Cart và đồng bộ sau đăng nhập

- Bổ sung `frontend/src/services/guest-cart.js`: Guest Cart phiên bản hóa trong `localStorage`, gộp cùng Variant, tăng/giảm số lượng 1–99, xóa từng dòng/xóa toàn bộ; lưu snapshot tên sản phẩm, mã, size, giá, ảnh và trạng thái/tồn kho tại thời điểm thêm.
- Trang chi tiết sản phẩm cho phép Guest thêm vào giỏ mà không cần đăng nhập; Customer tiếp tục dùng API Customer Cart; Admin không được dùng giỏ hàng.
- Chuyển route `/cart` ra khỏi `RequireAuth`, hiển thị cùng giao diện cho Guest và Customer. Guest có thể xem/sửa/xóa giỏ hàng; số lượng vượt tồn kho vẫn được giữ và hiển thị cảnh báo, không tự giảm.
- Guest nhấn “TIẾP TỤC ĐẶT HÀNG” sẽ thấy thông báo yêu cầu đăng nhập và liên kết đăng nhập do người dùng chủ động bấm; không tự chuyển trang. Nút Customer vẫn giữ trạng thái “SẮP HOÀN THIỆN”/disabled như phạm vi Checkout hiện tại.
- Bổ sung `POST /v1/cart/sync` ở API client với `Idempotency-Key`; sau khi Customer đăng nhập hoặc khôi phục Session, Frontend gửi các dòng Guest Cart lên Backend. Chỉ xóa LocalStorage sau response thành công; nếu lỗi thì giữ dữ liệu và thông báo để thử lại. Warning từ Backend khi bỏ qua Variant không hợp lệ được thông báo cho người dùng.
- Không thay đổi Backend API, Database, Prisma schema hoặc migration cho luồng đồng bộ; sử dụng đúng hợp đồng `/cart/sync` đã có.
- Bổ sung `npm run provision:customer-test` cho môi trường Development: chỉ cho phép database `localhost:5433/nnkb_football_shop_dev`, yêu cầu xác nhận chính xác database và nhập mật khẩu ẩn hai lần; tạo hoặc đặt lại tài khoản `customer.test@nnkb.test` với role CUSTOMER/ACTIVE, thu hồi Session cũ khi đặt lại. Không in hoặc lưu mật khẩu vào repository.
- Chưa chạy lint/build, Backend command hoặc browser QA trong môi trường local của người dùng; cần pull nhánh, kiểm tra Frontend và chạy lệnh provision để khôi phục tài khoản Customer test với mật khẩu mới do người dùng tự đặt.

### 2026-12-24 – Giai đoạn 5 Frontend: đồng bộ Public Header, Customer Header và trang chủ

- Gộp nội dung “Dịch vụ” (chọn áo dễ dàng, mua sắm thuận tiện, cộng đồng) vào chính section “Câu chuyện”; xóa section benefits riêng và bỏ anchor Dịch vụ khỏi điều hướng.
- Public Header sắp xếp “Cửa hàng – Giỏ hàng – Câu chuyện”; Giỏ hàng là liên kết điều hướng thông thường, không còn dùng kiểu nút nổi bật như Đăng nhập.
- Khi Customer đăng nhập, dùng chung Public Header: “Cửa hàng – Giỏ hàng – Tài khoản”; phần CTA bên phải hiển thị tên Customer và dẫn đến trang Tài khoản. Bỏ nút Đăng xuất khỏi Header.
- Đưa thao tác Đăng xuất vào trang Tài khoản; đăng xuất xong quay về /home.
- Chuyển trang chủ chính thức sang /home; / chuyển hướng về /home; logo, breadcrumb, liên kết trở về cửa hàng và wildcard fallback được cập nhật.
- Đăng nhập Customer thành công (hoặc mở trang đăng nhập khi đã có Customer session) chuyển đến /home; luồng Admin vẫn chuyển đến /admin.
- Tái sử dụng PublicLayout cho trang Tài khoản Customer để header không thay đổi giữa các trang.
- Chưa chạy lint/build hoặc browser QA local; cần pull nhánh và kiểm tra responsive/header, điều hướng / → /home, login/logout.


### 2026-12-24 – Đồng bộ màu hover Header và nút Đăng xuất theo nhận diện 12SPORT

- Sửa màu hover các liên kết trên Public/Customer Header từ xanh lá sang đỏ thương hiệu (`--sport-red`).
- Sửa viền, chữ và trạng thái hover của nút Đăng xuất trong trang Tài khoản từ xanh lá sang đỏ/trắng; không thay đổi hành vi đăng xuất hoặc điều hướng.
- Chỉ điều chỉnh CSS, không thay đổi JSX, API hay dữ liệu. Chưa chạy lint/build hoặc browser QA local.


### 2026-12-24 – Bỏ hiệu ứng hover tên tài khoản trên Header

- Ghi đè trạng thái `:hover` và `:focus-visible` của liên kết tên tài khoản để giữ nguyên nền đỏ/chữ trắng như trạng thái bình thường, không đổi màu khi rê chuột.
- Không ảnh hưởng hiệu ứng hover đỏ của các mục điều hướng Store/Cart/Account hoặc hành vi mở trang Tài khoản.
- Chỉ thay đổi CSS; chưa chạy lint/build hoặc browser QA local.


### 2026-12-24 – Giai đoạn 5 Frontend: hoàn thiện giao diện Tài khoản khách hàng

- Thay trang giới thiệu tài khoản tĩnh bằng khu vực Customer Account có ba mục: thông tin cá nhân, địa chỉ giao hàng và đơn hàng của tôi; giữ nguyên Customer authentication và Public Header.
- Kết nối hồ sơ qua `GET/PATCH /v1/customers/me`; cho phép cập nhật họ tên và số điện thoại, giữ email đăng nhập ở chế độ chỉ đọc.
- Kết nối quản lý địa chỉ qua các endpoint Customer hiện có: danh sách, thêm, sửa, xóa; hỗ trợ đặt địa chỉ mặc định và hiển thị giới hạn tối đa 5 địa chỉ. Không thay đổi quy tắc Backend về địa chỉ đang được đơn hàng sử dụng.
- Kết nối lịch sử đơn hàng qua `GET /v1/orders`, lọc trạng thái và phân trang; xem chi tiết, tiến trình trạng thái và hủy đơn chỉ khi Backend trả `canCancel=true`, yêu cầu nhập lý do và xác nhận trước khi gửi.
- Bổ sung API client có CSRF cho các thao tác ghi; giao diện responsive desktop/mobile theo bảng màu đen – trắng – đỏ của 12SPORT.
- Không thay đổi Backend, Database, Prisma schema, migration hoặc API contract. Chưa chạy lint/build và browser QA; cần pull nhánh, chạy kiểm tra Frontend và kiểm thử hồ sơ/địa chỉ/đơn hàng với Customer session trên Development DB.


### 2026-12-24 – Sửa lỗi ESLint React Hooks sau khi hoàn thiện Customer Account

- Đã xử lý các lỗi `react-hooks/set-state-in-effect`: bỏ cập nhật loading/error đồng bộ trong effect ở Admin Product Editor, Shop, Product Detail và Cart; chuyển trạng thái tải chi tiết sản phẩm sang nhận diện theo `loadedProductId`; thông báo đồng bộ giỏ hàng được hiển thị từ state/context thay vì effect trung gian.
- Điều chỉnh Shop reset trang 1 ngay trong các thao tác thay đổi bộ lọc/sắp xếp/từ khóa, bỏ effect riêng chỉ để reset page.
- Điều chỉnh Admin Customers: chuẩn hóa dependency của callback tải đơn hàng theo `selectedCustomerId` và trì hoãn tác vụ tải từ effect; bổ sung đầy đủ dependency cho effect cache danh sách sản phẩm Admin.
- Điều chỉnh Customer Account: tải hồ sơ qua tác vụ được lên lịch sau effect; tải lịch sử đơn hàng trực tiếp từ thao tác chọn tab/lọc trạng thái, không dùng effect để gọi hàm cập nhật state.
- Không tắt ESLint rules, không thay đổi Backend/API/Database và không thay đổi quy tắc nghiệp vụ.
- Đã cập nhật mã nguồn trên nhánh `feature/frontend-foundation`. Chưa thể chạy `npm run lint` hoặc `npm run build` trong môi trường máy người dùng; cần chạy lại hai lệnh này sau khi pull để xác nhận số lỗi/cảnh báo thực tế.


### 2026-12-24 – Khắc phục lỗi ESLint còn lại ở Guest Cart
- Điều chỉnh effect tải Guest Cart trong `frontend/src/App.jsx`: chuyển thao tác đọc `localStorage` và cập nhật state sang callback được lên lịch bằng `window.setTimeout`, đồng thời cleanup timer khi effect bị hủy/chạy lại.
- Giữ nguyên luồng Customer Cart (đọc qua API), Guest Cart (đọc snapshot localStorage), xử lý lỗi lưu trữ và trạng thái loading.
- Không tắt rule ESLint và không thay đổi API/backend.
- Đã push thay đổi lên `feature/frontend-foundation`; cần chạy lại `npm run lint` và `npm run build` tại máy local để xác nhận.


### 2026-12-24 – Frontend: kiểm tra số điện thoại và bổ sung thông báo trên Customer Header

- Trang Tài khoản kiểm tra số điện thoại theo đúng hợp đồng Backend: đúng 10 chữ số, bắt đầu bằng 0; số điện thoại ở hồ sơ được phép để trống, số điện thoại người nhận tại địa chỉ là bắt buộc.
- Khi nhập sai hoặc lưu dữ liệu không hợp lệ, hiển thị lỗi ngay dưới trường số điện thoại với ví dụ định dạng hợp lệ; viền trường chuyển sang màu đỏ và tự cập nhật lỗi khi người dùng sửa.
- Customer Header bỏ mục điều hướng “Tài khoản” trùng lặp; tên đăng nhập/tên khách hàng vẫn là liên kết mở trang /account.
- Thay nút tài khoản bằng nút “Thông báo”; tích hợp API Notification Customer sẵn có để hiển thị 5 thông báo mới nhất, số lượng chưa đọc, đánh dấu từng thông báo đã đọc và đánh dấu tất cả đã đọc. Phạm vi này không thêm WebSocket/push notification.
- Chưa chạy lint/build hoặc browser QA trên máy local; cần pull nhánh và kiểm thử định dạng điện thoại, dropdown thông báo, số lượng chưa đọc và thao tác đánh dấu đã đọc.


### 2026-12-24 – Frontend: sắp xếp Header và hiển thị số lượng Cart/Notification

- Sắp xếp điều hướng Customer theo thứ tự: Cửa hàng → Giỏ hàng → Thông báo → tên đăng nhập. Tên đăng nhập là điểm nhấn ở phía phải; nút Thông báo được thu gọn, giảm cỡ chữ, bỏ nền/viền nổi bật.
- Badge tại Giỏ hàng hiển thị tổng số đơn vị sản phẩm (tổng quantity), giới hạn hiển thị 99+; badge Thông báo hiển thị số thông báo chưa đọc.
- Cart badge lấy dữ liệu từ Customer Cart API hoặc Guest Cart localStorage tùy trạng thái đăng nhập; cập nhật qua sự kiện nội bộ sau khi thêm, đổi số lượng, xóa, làm trống hoặc đồng bộ giỏ hàng. Có lắng nghe storage event để đồng bộ giữa các tab.
- Bỏ liên kết “Tiếp tục khám phá” trong khung ORDER SUMMARY; giữ nguyên liên kết tiếp tục mua sắm ở phần đầu trang giỏ hàng và các CTA ở trạng thái giỏ trống.
- Chưa chạy lint/build/browser QA sau thay đổi; cần xác minh số lượng trên Header khi thao tác Cart ở cả Guest và Customer, badge Notification sau khi tải trang và đánh dấu đã đọc.


### 2026-12-24 – Frontend: badge Header dạng superscript và seed thông báo Customer test

- Chuyển số lượng Cart và Notification thành badge nhỏ nằm góc trên bên phải nhãn điều hướng; Cart hiển thị tổng quantity, Notification hiển thị số chưa đọc.
- Hover/focus mục Thông báo đổi màu chữ sang đỏ 12SPORT, không dùng nền/viền nổi bật.
- Bổ sung script `backend/scripts/seed-customer-test-notifications.js` và npm command `seed:customer-test-notifications` để tạo tối đa 2 thông báo mẫu cho `customer.test@nnkb.test`. Script chỉ chấp nhận DB dev `localhost:5433/nnkb_football_shop_dev`, kiểm tra đúng tài khoản CUSTOMER, yêu cầu nhập xác nhận database chính xác và dùng eventKey cố định để chạy lại không tạo trùng.
- Chưa thực thi seed trên máy người dùng vì phiên làm việc hiện tại không có kết nối trực tiếp tới PostgreSQL local. Cần chạy lệnh seed trong môi trường backend local; script sẽ báo số bản ghi thực sự được tạo.
- Chưa chạy lint/build/backend runtime sau các thay đổi này.


### 2026-12-24 – Giai đoạn 5 Frontend: triển khai Checkout Customer và đặt hàng COD

- Bổ sung trang Checkout /checkout, chỉ cho phép tài khoản CUSTOMER truy cập; kết nối từ nút “TIẾP TỤC ĐẶT HÀNG” tại Customer Cart. Guest vẫn giữ nguyên giỏ hàng và được yêu cầu đăng nhập trước khi đặt hàng.
- Checkout tải độc lập Customer Cart, danh sách địa chỉ giao hàng và cấu hình phí vận chuyển; tự chọn địa chỉ mặc định (nếu có), cho phép đổi địa chỉ và dẫn đến trang Tài khoản để quản lý địa chỉ.
- Bổ sung API public GET /v1/checkout/config chỉ trả phí vận chuyển hiện hành từ system_configurations.shipping_fee; không tự giả định phí bằng 0. Nếu cấu hình thiếu/sai, Backend trả lỗi SHIPPING_FEE_UNAVAILABLE và Frontend không cho tạo đơn.
- Mở rộng Customer Cart response với cartItemUpdatedAt lấy từ CartItem.updatedAt, phục vụ optimistic concurrency của API tạo đơn. Checkout gửi đồng thời cartItemId và timestamp này theo đúng schema hiện có; không xóa toàn bộ giỏ hàng một cách mù quáng.
- Bổ sung API client cho xác thực coupon (POST /v1/coupons/validate) và tạo đơn (POST /v1/orders). Giao diện hỗ trợ nhập/bỏ mã giảm giá, hiển thị tạm tính/giảm giá/phí vận chuyển/tổng thanh toán và phương thức COD.
- Khi xác nhận, Frontend gửi expectedUnitPrice, expectedShippingFee, địa chỉ, coupon và từng dòng giỏ hàng kèm timestamp; dùng Idempotency-Key ổn định cho lần retry cùng payload để tránh tạo đơn trùng khi response bị mất. Backend tiếp tục chịu trách nhiệm kiểm tra giá/tồn kho/coupon/phí ship và trừ tồn kho trong transaction.
- Sau khi tạo đơn thành công, hiển thị mã đơn hàng, trạng thái chờ xác nhận và phương thức COD; phát sự kiện cập nhật badge giỏ hàng.
- Không thay đổi Prisma schema, migration, quy tắc tính giá, logic trừ tồn kho hoặc API tạo đơn hiện có. Bổ sung assertion vào HTTP E2E hiện có: Customer Cart trả cartItemUpdatedAt hợp lệ và public checkout config trả đúng phí ship đã cấu hình. Chưa chạy npm run lint, npm run build, npm run test:customer-cart, npm run test:customer-checkout hoặc browser QA trên Development DB của người dùng; cần pull nhánh và chạy các lệnh này để xác nhận.


### 2026-12-24 – Điều chỉnh nhãn COD và khoảng trắng trang đặt hàng thành công

- Đổi nhãn trạng thái ở ô phương thức thanh toán từ “ĐÃ CHỌN” thành “COD”; giữ nền đỏ, chữ trắng và định dạng nhãn nhỏ.
- Bổ sung footer 12SPORT cho màn hình đặt hàng thành công để đồng nhất với trang Checkout thông thường.
- Chuyển màn hình thành công thành bố cục flex theo chiều dọc, đặt footer ở cuối vùng nội dung; giảm khoảng cách dưới thẻ xác nhận để tránh khoảng trắng dư ở cuối trang.
- Chỉ thay đổi Frontend JSX/CSS và tài liệu tiến độ; không thay đổi API, Backend hoặc Database. Chưa chạy lint/build/browser QA trong môi trường local.


### 2026-12-24 – Khôi phục giao diện phương thức thanh toán COD

- Khôi phục nhãn trạng thái “ĐÃ CHỌN” ở phía bên phải phương thức thanh toán, bỏ nền đỏ của nhãn như thiết kế trước đó.
- Thay ký hiệu tiền tệ “₫” trong ô vuông đỏ bên trái bằng chữ “COD” màu trắng; điều chỉnh kích thước ô vuông và cỡ chữ để chữ hiển thị cân đối.
- Giữ nguyên bố cục thẻ thanh toán, viền đỏ, tiêu đề và mô tả phương thức COD.
- Chỉ thay đổi Frontend và tài liệu tiến độ; chưa chạy lint/build/browser QA local.


### 2026-12-24 – Chuẩn hóa Footer dùng chung cho trang Checkout

- Tách Footer 12SPORT thành component dùng chung `frontend/src/components/StoreFooter.jsx`; thay các đoạn Footer viết lặp ở trang chủ, Shop, Cart và Checkout bằng cùng component.
- Trang Checkout thường và màn hình đặt hàng thành công cùng sử dụng component Footer chung, bảo đảm nội dung, cấu trúc và kiểu hiển thị không bị lệch giữa các trạng thái.
- Điều chỉnh Footer trong Checkout tràn đủ chiều rộng khung trang (full-bleed), khắc phục tình trạng Footer trên màn hình thành công bị ngắn do padding ngang của vùng Checkout.
- Không thay đổi API, Backend, Database hoặc nghiệp vụ đặt hàng. Chưa chạy lint/build và browser QA local.


### 2026-12-24 – Đồng bộ chiều rộng Footer trên toàn bộ trang

- Khắc phục sai lệch chiều rộng do trước đó chỉ áp dụng bù padding riêng cho Checkout, khiến Footer dùng chung hiển thị khác nhau tùy wrapper của từng trang.
- Chuyển quy tắc full-width vào selector chung `.store-footer`: Footer dùng cùng chiều rộng viewport trên mọi trang, không phụ thuộc container/padding của Home, Shop, Cart hay Checkout; bỏ override chỉ dành cho Checkout.
- Không thay đổi nội dung component Footer hoặc nghiệp vụ. Chưa chạy lint/build và browser QA local.


### 2026-12-24 – Frontend: bổ sung bảng kích cỡ tại trang Chi tiết sản phẩm

- Thêm liên kết “XEM BẢNG KÍCH CỠ” ngay bên dưới các nút chọn size tại trang Chi tiết sản phẩm.
- Khi nhấn, mở hộp thoại bảng size S/M/L/XL với các thông số tham khảo: chiều cao, vòng ngực cơ thể, ngang áo khi đặt phẳng và chiều dài áo; hỗ trợ cuộn ngang trên màn hình nhỏ.
- Bảng được tạo theo chuẩn tham khảo chung cho áo bóng đá, không lấy từ thông số riêng của nhà sản xuất. Hiển thị lưu ý về khác biệt form và sai số đo.
- Hộp thoại có nút đóng, nút “ĐÃ HIỂU” và đóng khi nhấn vùng nền bên ngoài. Không thay đổi dữ liệu sản phẩm, Variant, tồn kho, API hoặc quy trình thêm vào giỏ.
- Chưa chạy lint/build hoặc browser QA local; cần kiểm tra giao diện desktop/mobile và đối chiếu số đo thực tế với từng mẫu áo nếu có thông số nhà sản xuất.

### 2026-12-24 – Frontend: chuyển thông tin đội bóng và loại áo vào nhóm thông tin mùa giải

- Bỏ hai nhãn đội bóng và loại áo khỏi hàng đầu phía trên mã sản phẩm.
- Đưa thông tin đội bóng, loại áo và mùa giải vào cùng một nhóm metadata bên dưới giá sản phẩm; mỗi thông tin hiển thị thành một hàng nhãn – giá trị thống nhất.
- Giữ nguyên dữ liệu lấy từ API, nhãn loại áo, mô tả sản phẩm, bảng kích cỡ và toàn bộ hành vi mua hàng.
- Chưa chạy lint/build hoặc browser QA local.

### 2026-12-24 – Giai đoạn 5 Frontend: triển khai giao diện đăng ký Customer

- Bổ sung trang /register theo nhận diện 12SPORT đen – trắng – đỏ; gồm họ tên, email, số điện thoại tùy chọn, mật khẩu và xác nhận mật khẩu.
- Kết nối POST /v1/auth/register theo API contract hiện có; Backend tạo tài khoản CUSTOMER và tự thiết lập Session. Không tạo API hoặc thay đổi Backend/Database.
- Kiểm tra phía giao diện: họ tên 1–100 ký tự; số điện thoại nếu nhập phải gồm 10 chữ số bắt đầu bằng 0; mật khẩu tối thiểu 8 ký tự, có chữ và số; xác nhận mật khẩu phải trùng.
- Sau đăng ký thành công, tự đăng nhập và chuyển về /home; nếu Guest Cart đang có dữ liệu thì dùng luồng đồng bộ hiện có, chỉ xóa Guest Cart khi Backend xác nhận thành công.
- Bổ sung liên kết qua lại giữa trang Đăng nhập và Đăng ký; giữ nguyên luồng đăng nhập Admin.
- Chưa chạy lint/build hoặc browser QA local; cần kiểm tra đăng ký hợp lệ, email trùng, validation lỗi và đồng bộ Guest Cart.

### 2026-12-24 – UX: bảo đảm lỗi đăng ký luôn hiển thị và chống gửi lặp

- Chuyển thông báo lỗi đăng ký sang banner cố định phía trên viewport; người dùng vẫn nhìn thấy dù đã cuộn form xuống cuối trang.
- Banner dùng role=alert, aria-live=assertive, có tiêu đề và nội dung lỗi rõ ràng; khi lỗi xuất hiện, trang tự cuộn lên đầu và focus thông báo.
- Khóa đồng bộ thao tác submit ngay khi bắt đầu gửi yêu cầu, kết hợp trạng thái busy để chặn nhấn lặp; nút chuyển trạng thái “ĐANG TẠO TÀI KHOẢN…” và bị vô hiệu hóa trong lúc xử lý.
- Không thay đổi quy tắc validation hoặc API đăng ký.
- Chưa chạy lint/build hoặc browser QA local.

### 2026-12-24 – UI: đồng bộ kiểu chữ mục Thông báo trên Header

- Đồng bộ màu chữ, font kế thừa, cỡ chữ, độ đậm và letter-spacing của nút Thông báo với các liên kết Cửa hàng/Giỏ hàng.
- Loại bỏ màu xám nhạt gây cảm giác chữ bị mờ; đặt opacity rõ ràng và giữ màu chữ nhất quán ở desktop/mobile.
- Giữ nguyên badge số thông báo, trạng thái hover/focus màu đỏ và chức năng dropdown.
- Chưa chạy lint/build hoặc browser QA local.

### 2026-12-24 – UX: hiển thị lỗi đăng ký ngay dưới trường nhập tương ứng

- Bỏ banner lỗi cố định ở đầu màn hình đối với form đăng ký.
- Validation họ tên, email, số điện thoại, mật khẩu và xác nhận mật khẩu hiển thị ngay bên dưới input tương ứng; input lỗi được viền đỏ và liên kết với thông báo bằng aria-describedby/aria-invalid.
- Lỗi trả về từ API được gắn vào trường tương ứng theo nội dung lỗi; lỗi không xác định trường hiển thị trong vùng thông báo chung phía trên form.
- Khi submit dữ liệu sai, focus vào trường lỗi đầu tiên; sửa trường nào thì xóa lỗi của trường đó.
- Giữ khóa chống gửi lặp và trạng thái nút đang xử lý.
- Chưa chạy lint/build hoặc browser QA local.

### 2026-12-24 – UI: giãn ngang liên kết quay lại và nhãn đầu form đăng nhập/đăng ký

- Giữ liên kết `auth-back` và nhãn `auth-overline` trên cùng một hàng; chuyển khoảng cách sang chiều ngang bằng margin-right.
- Bỏ khoảng cách dọc gây đẩy nhãn xuống dòng; áp dụng cho cả trang Đăng nhập và Đăng ký, vẫn cho phép tự xuống dòng khi màn hình quá hẹp.
- Chưa chạy lint/build hoặc browser QA local.


### 2026-12-24 – Frontend: thống nhất Collection cards, nhận diện 12SPORT và responsive storefront

- Chuyển cả ba Collection cards CLUB LEGENDS, MATCH DAY và TRAINING MINDSET về cùng đích `/shop`; không còn điều hướng khách chưa đăng nhập sang trang Login khi chọn bộ sưu tập.
- Đồng bộ các bề mặt trang chủ với nhận diện 12SPORT đen – trắng – đỏ: nền tối, chữ trắng/xám, điểm nhấn đỏ; thay các điểm nhấn xanh lá còn sót lại ở Hero, Collections, Story/Manifesto, Benefits và Footer bằng đỏ thương hiệu.
- Bổ sung/chuẩn hóa responsive cho storefront: Hero chuyển một cột trên tablet/mobile; Collection chuyển hai cột ở tablet và một cột trên điện thoại; Manifesto/Story xếp dọc; Footer xếp cột; Public Header chuyển thành hai hàng trên màn hình nhỏ để tránh tràn điều hướng và tên tài khoản.
- Bổ sung tinh chỉnh cho màn hình rất hẹp (390px trở xuống), gồm khoảng cách điều hướng, kích thước chữ, CTA và chiều cao Collection card.
- Không thay đổi API, Backend, Database, dữ liệu sản phẩm, luồng xác thực hoặc nghiệp vụ mua hàng.
- Đã cập nhật trên nhánh `feature/frontend-foundation`. Chưa chạy `npm run lint`, `npm run build` và chưa kiểm thử trực quan trên các viewport thật; cần xác nhận tại máy local sau khi pull.


### 2026-12-24 – Frontend: sửa React lint tại luồng lỗi đăng ký

- Sửa `react-hooks/set-state-in-effect` trong `CustomerRegisterPage`: không còn gọi `setFieldErrors`/`setFormError` đồng bộ từ effect để ánh xạ lỗi API.
- Lỗi API hiện được phân loại thành lỗi trường hoặc lỗi biểu mẫu bằng giá trị dẫn xuất trực tiếp khi render; không tạo thêm lượt cập nhật state sau effect.
- Khi người dùng sửa một trường, component yêu cầu component cha xóa lỗi API cũ và đồng thời xóa lỗi validation cục bộ của trường đó; giữ nguyên hiển thị lỗi ngay dưới trường tương ứng.
- Giữ nguyên khóa chống gửi form trùng và quy tắc validation hiện tại.
- Chưa thể chạy ESLint/build trong môi trường GitHub; cần chạy lại `npm run lint` và `npm run build` tại máy local sau khi pull.


### 2026-12-24 – UI: thu gọn nút Đăng nhập trên Header trang chủ

- Giảm padding nút Đăng nhập ở Public Header từ kích thước lớn mặc định xuống 8px 12px trên desktop; giảm gap giữa chữ và biểu tượng để nút gọn hơn.
- Trên mobile dùng padding 7px 9px để cân đối với Header hai hàng.
- Chỉ áp dụng cho nút Đăng nhập của khách; không thay đổi kích thước liên kết tên tài khoản của khách hàng đã đăng nhập.
- Giữ nguyên màu đỏ, kiểu chữ, hover và chức năng điều hướng.
- Chưa chạy lint/build hoặc browser QA local.

### 2026-12-24 – UI: loại bỏ dấu nhận diện Manifesto khỏi Story

- Xóa phần tử `manifesto-mark` hiển thị ký hiệu “N.” khỏi khu vực Story/Manifesto trên trang chủ.
- Điều chỉnh lưới Story để nội dung chính và thông tin thương hiệu bên cạnh sử dụng không gian hợp lý, không giữ lại cột trống của dấu đã xóa.
- Cập nhật bố cục responsive cho tablet/mobile; giữ nguyên tiêu đề, nội dung giới thiệu, các lợi ích và liên kết khám phá bộ sưu tập.
- Không thay đổi API, Backend, Database hoặc nghiệp vụ mua hàng.
- Chưa chạy lint/build hoặc browser QA local.


### 2026-12-24 – Tích hợp AI Visual Search PR #18, #19 và #20 vào main

- Đối chiếu các nhánh PR với main trước khi tích hợp; không merge snapshot nhánh cũ vì các nhánh PR được tạo từ base đã lùi xa main. Chỉ đưa các thay đổi AI liên quan vào tree hiện tại, giữ nguyên các module Backend/Frontend mới hơn.
- PR #18: bổ sung `npm run evaluate:visual-search`, công cụ read-only đánh giá retrieval trên Development DB; xác nhận đúng database/user và yêu cầu nhập chính xác danh tính DB trước khi đọc embeddings.
- PR #19: bổ sung HSV histogram 19 bins; rerank candidate bằng 70% CLIP + 30% màu, tối đa 60 ảnh candidate, gộp theo Product, lọc score gap 0.16 và trả tối đa 3 Product. Không tự đổi CLIP threshold.
- PR #20: bổ sung zero-shot jersey relevance margin từ CLIP text prompts; Backend chỉ truy vấn catalog khi margin đạt ngưỡng thử nghiệm 0.05. Margin là cosine-similarity difference, không phải xác suất. Bổ sung `npm run evaluate:visual-search:fixtures` để đánh giá positive, hard-negative và unrelated fixture trên Development DB; cập nhật Python evaluator với query-level maximum catalog score, TP/FP/FN/TN, recall và false-positive-rate theo threshold sweep.
- Bổ sung unit test cho phân biệt màu và jersey gate; cập nhật HTTP E2E dùng PNG hợp lệ, kiểm tra ảnh không phải áo và reset IP quota trong phạm vi test. Mở rộng `test:ai-visual-search` để chạy color test.
- Cập nhật API Design và README nhãn fixture. Không thay đổi Prisma schema, migration, dữ liệu hoặc threshold cấu hình. Cần chạy lại Backend AI tests, Python evaluator và fixture evaluator trên môi trường local/GPU sau khi pull; chưa tuyên bố các kiểm thử mới đã PASS.
- Python fixture discovery tương thích ngược: ưu tiên `positive/out-of-catalog` và `positive/not-jersey` nếu có; nếu chưa có thì tự dùng bộ fixture đã commit `positive/hard-negative` và `positive/unrelated`, không bắt buộc người dùng bổ sung ảnh mới.


### 2026-12-24 – Product: hoàn thiện các chức năng quản lý còn thiếu

- Thêm trường `unit` (đơn vị tính, mặc định `Cái`) qua migration `20261224130000_product_unit`; có trong thêm, sửa, xem, sao chép và Import/Export XLSX/JSON/XML. Import thiếu `unit` thì dùng mặc định.
- Tìm kiếm Admin tìm thêm theo mô tả, không phân biệt hoa/thường và dấu.
- Thêm hộp thoại Xem chi tiết, nút Xóa từng dòng và các cột Ảnh, Số lượng, Đơn vị, Mô tả, Ngày tạo.
- Thêm phím tắt `Alt + N/E/V/D/Q/C/I/X/S/H` và `Esc`. Phím tắt không chạy khi đang nhập liệu, trừ `Alt + S` và `Esc` trong biểu mẫu sản phẩm.
- Sửa lỗi xuất XML làm mất chữ hoa và chữ số do regex lọc ký tự điều khiển viết sai; bổ sung test xuất rồi nhập lại.
- Đã chạy: ESLint, build Frontend, `npm run test:admin-product` (38/38) và kiểm tra trên Chrome headless. Chưa chạy `npm run test:backend` đầy đủ.
- Sau khi pull: chạy `npm run prisma:dev:generate` và áp dụng migration mới.
