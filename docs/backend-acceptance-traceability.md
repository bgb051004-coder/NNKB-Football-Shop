# Ma trận truy vết nghiệm thu Backend – Giai đoạn 4

> Cập nhật: 23/12/2026  
> Nhánh kiểm tra: `feature/admin-customer-management`  
> Phạm vi: Backend API, nghiệp vụ, bảo mật, transaction, persistence và kiểm thử tự động.  
> Tài liệu yêu cầu gốc: [acceptance-criteria.md](acceptance-criteria.md).

## 1. Cách đọc trạng thái

| Trạng thái | Ý nghĩa |
|---|---|
| **PASS – suite** | Nhóm kiểm thử tương ứng đã nằm trong `npm run test:backend` và có kết quả tổng thể 147/147 PASS (16/16 nhóm) do người dùng xác nhận ngày 23/12/2026. Đây là bằng chứng ở cấp test suite, không có nghĩa mọi câu chữ trong dải AC đều đã có một assertion riêng. |
| **PARTIAL – Backend** | Backend đã có API/test cho phần nghiệp vụ; tiêu chí giao diện hoặc tình huống chưa có bằng chứng độc lập vẫn để mở cho giai đoạn tương ứng. |
| **OPEN – cần xác minh** | Chưa có bằng chứng kiểm thử cụ thể trong regression hiện tại; không tự đánh dấu đạt chỉ vì có module cùng tên. |
| **DEFERRED – giai đoạn khác** | Thuộc Frontend (Giai đoạn 5), tích hợp toàn hệ thống (Giai đoạn 7) hoặc vận hành backup/restore (Giai đoạn 8), không dùng làm lỗi hoàn thành Backend Giai đoạn 4. |

## 2. Truy vết Acceptance Criteria chức năng

| Nhóm AC | Phạm vi Backend cần nghiệm thu | Mã kiểm thử / bằng chứng | Trạng thái và giới hạn |
|---|---|---|---|
| ADM-AC-01, 02, 36, 73–76 | Admin authentication, role enforcement, single Admin session, profile/password | `npm run test:auth` – 9/9; `test/auth.http.e2e.test.js`; `test/csrf.test.js` | **PASS – suite**. E2E xác nhận hai Admin login đồng thời, chỉ một session còn hiệu lực. |
| ADM-AC-03 | Category, Team, Season và ràng buộc danh mục | `npm run test:catalog` – 17/17; `test/catalog.integration.test.js`; `test/catalog.http.e2e.test.js` | **PASS – suite**. |
| ADM-AC-04, 16–20, 22–32 | Product CRUD, detail, validation, image, variant, bulk delete/copy, import/export | `npm run test:admin-product` – 36/36 trong regression; các file `test/admin-product*.http.e2e.test.js`; validation và embedding lifecycle tests | **PASS – Backend suite**. Các thao tác checkbox, xác nhận và trình bày bảng thuộc UI cần kiểm tra ở Giai đoạn 5. |
| ADM-AC-21, 33–35 | Chọn nhiều dòng, ẩn/hiện cột, lưu tùy chọn cột, keyboard shortcuts | API Product có test ở `test:admin-product`; không có browser/UI test trong regression Backend | **DEFERRED – Giai đoạn 5** đối với tương tác giao diện; không tuyên bố UI đã đạt. |
| ADM-AC-05, 06, 07 | Điều chỉnh stock, cảnh báo low-stock và ngưỡng cấu hình | `npm run test:admin-product` – 36/36; `npm run test:admin-inventory` – 4/4; `npm run test:admin-settings` – 3/3; `npm run test:notifications` – 20/20 | **PASS – suite** cho API/logic được kiểm thử. |
| ADM-AC-08–10, 68–72 | Admin Order list/filter, confirm/reject/ship/deliver, delivery-failure và COD | Baseline `npm run test:admin-order` – 6/6; E2E bao phủ list/detail, confirm, ship, ba lần giao thất bại, chặn lần thứ tư, cancel/restore, deliver và confirm COD. Negative assertions mới đã PASS trong `npm run test:backend`: chặn cancel trước đủ 3 lần fail và chặn COD khi Order còn SHIPPING. | **PASS – suite**. Hai negative assertions mới đã chạy thành công; UI hiển thị và thao tác xác nhận thuộc Giai đoạn 5. |
| ADM-AC-11 | Admin Coupon lifecycle | `npm run test:coupons` – 6/6; `test/coupon.http.e2e.test.js` | **PASS – suite** cho API/logic Coupon được kiểm thử. |
| ADM-AC-12, 15, 37–40 | Admin Customer list/detail/order history/lock-unlock, thu hồi session và event | `npm run test:admin-customer` – 5/5; `test/admin-customer.http.e2e.test.js`; Notifications 20/20 | **PASS – suite** cho luồng Admin Customer được kiểm thử. |
| ADM-AC-13 | Dashboard 6 nhóm số liệu | `npm run test:admin-dashboard` – 5/5; `test/admin-dashboard.http.e2e.test.js` | **PASS – suite**. |
| ADM-AC-14 | Shipping fee và low-stock threshold settings | `npm run test:admin-settings` – 3/3; `test/admin-settings.http.e2e.test.js` | **PASS – suite**. |
| ADM-AC-41–67 | Admin/Customer notifications, ownership, read/delete/filter, retry/idempotency và security events | `npm run test:notifications` – 20/20; `test/notification.http.e2e.test.js`; notification/security-event service tests | **PASS – suite** cho các hành vi đã được test. Backup producer/scheduler vận hành được tách sang Giai đoạn 8. |
| CUS-AC-01–20 | Customer registration/login/logout, password policy, session revoke, locked account | `npm run test:auth` – 9/9; `test/auth.http.e2e.test.js`; `test/auth-validation.test.js` | **PASS – suite** cho Auth lifecycle. |
| CUS-AC-21–49 | Customer profile, phone, address CRUD, ownership, default address, address limit | `npm run test:customer-profile` – 7/7; `test/customer-profile-address.http.e2e.test.js` | **PASS – suite** cho profile/address APIs. |
| CUS-AC-50–58 | Customer self-delete, xác minh mật khẩu, chặn theo trạng thái Order, transaction all-or-nothing, xóa session và cho phép đăng ký lại email | `npm run test:customer-profile` – 7/7; `test/customer-profile-address.http.e2e.test.js` kiểm tra sai mật khẩu, active-order guard, rollback khi FK restrict chặn xóa, xóa dữ liệu liên quan, thu hồi mọi session, giữ thống kê tổng hợp và re-register email | **PASS – suite**. Luồng self-delete nằm trong HTTP E2E Customer Profile, dù không tách thành test file riêng. |
| CUS-AC-59–67 | Customer notification sau Order/Account event, quyền sở hữu và idempotency | `npm run test:notifications` – 20/20; `test/notification.http.e2e.test.js` | **PASS – suite** cho các event và API notification có trong test. |
| CART-AC-01–16 | Guest/Customer Cart, merge/idempotency, quantity, ownership, checkout snapshot và clear cart | `npm run test:customer-cart` – 5/5; `test/customer-cart.http.e2e.test.js` | **PASS – suite** cho Cart API được kiểm thử; UI localStorage/merge interaction cần E2E trình duyệt ở giai đoạn tích hợp. |
| ORDER-AC-01–16 | Checkout, price/fee/coupon validation, idempotency, transaction và stock deduction | `npm run test:customer-checkout` – 7/7; `test/customer-checkout.http.e2e.test.js` | **PASS – suite**. Đã có cạnh tranh tồn kho giới hạn và replay idempotency. |
| ORDER-AC-17–37 | Customer/Admin Order lifecycle, cancel/reject, confirm/ship/deliver, delivery attempts, stock/coupon restoration và history | Baseline `npm run test:customer-order` – 7/7 và `npm run test:admin-order` – 6/6; Admin E2E có ba lần delivery failure, chặn lần thứ tư, cancel sau 3 lần và restore stock/Coupon. Negative check cancel trước đủ 3 lần đã PASS trong full regression. | **PASS – suite**. Customer Order 7/7 và Admin Order 6/6 trong full regression. |
| INV-AC-01–11 | Stock invariants, adjustment history, concurrency và stock restoration | `npm run test:admin-inventory` – 4/4; `npm run test:customer-checkout` – 7/7; `npm run test:admin-order` – 6/6 | **PASS – suite** cho điều chỉnh kho, checkout race và Admin rejection restore. |
| COD-AC-01–06 | COD state độc lập, chỉ xác nhận khi Delivered/Unpaid, số tiền lấy từ snapshot và chống xác nhận trùng | Admin Order E2E kiểm tra Order Delivered/Unpaid, amount bằng total snapshot, Paid, duplicate rejection và negative check từ chối xác nhận khi Order còn SHIPPING. | **PASS – suite**. Admin Order 6/6 trong full regression. |
| COUPON-AC-01–12 | Coupon validation, usage limits, concurrency, restore khi Order hủy/từ chối | `npm run test:coupons` – 6/6; `npm run test:customer-checkout` – 7/7; `npm run test:admin-order` – 6/6 | **PASS – suite** cho Admin Coupon, checkout race và restore khi reject được kiểm thử. |
| AI-AC-01, 02, 05–08, 12, 15, 16, 18 | Backend image validation, Guest/Customer quota, concurrency cap, timeout/error isolation, result filtering và temporary resource cleanup | `npm run test:backend` – AI Visual Search 6/6; đã thay mock Prisma toàn cục bằng database stub inject qua tham số tùy chọn; hai unit tests deadline đều PASS. | **PASS – Backend tests** cho validation, quota/concurrency và deadline-bounded transaction. Chưa có full 30-second wall-clock E2E nếu cần chứng minh giới hạn thời gian ở cấp request thực tế. |
| AI-AC-03, 04, 09–11, 13, 14, 17 | Camera/upload preview, button/loading states, Product Cards, empty state và thay ảnh tìm kiếm | Không thuộc Backend API regression | **DEFERRED – Giai đoạn 5/7**. |
| AI-AC-19–31 | Product image embedding lifecycle, retry, recovery, race protection, history, notification and access control | P3.4 tests trước đó: image validation 8, AI client 3, storage 14, lifecycle 10, repository 4, lifecycle integration 9 (48 checks); `test:admin-product` còn chạy lifecycle unit test | **PARTIAL – Backend**. Cần chạy lại nhóm kiểm thử P3.4 khi nghiệm thu cuối nếu code liên quan thay đổi; không gộp 48 checks lịch sử vào 147 regression tests. |
| AUD-AC-01–24 | AuditLog creation, immutable read, filter/pagination, XLSX streaming/export, safe logging and retry | `npm run test:audit-logs` – 4/4; `test/admin-audit-log.http.e2e.test.js`; `npm run test:notifications` – 20/20 cho security-event logging | **PASS – suite** cho AuditLog API/export và logging behavior đã test. |

## 3. Truy vết Non-functional Acceptance Criteria

| NFR AC | Kết quả hiện có | Trạng thái |
|---|---|---|
| NFR-AC-01 | Local load smoke: API thông thường tối đa 493 ms trong bộ đo gần nhất; dưới ngưỡng 2 giây. | **PASS – local smoke** |
| NFR-AC-02 | Admin Dashboard tối đa 36,8 ms trong bộ đo gần nhất; dưới ngưỡng 3 giây. | **PASS – local smoke** |
| NFR-AC-03 | Smoke test mô phỏng 20 users và 10 request thông thường đồng thời; request thành công, độ trễ tối đa 126,5 ms trong bộ đo đã ghi. | **PASS – local smoke** |
| NFR-AC-04 | 3 Customer cạnh tranh tồn kho 2: đúng 2 checkout thành công, 1 thất bại; không oversell; kiểm tra adjustment/transaction. | **PASS – HTTP E2E** |
| NFR-AC-05 | AI Visual Search giới hạn tối đa 2 request đang xử lý; test concurrency và slot release. | **PASS – test** |
| NFR-AC-06 | Đã chuyển việc đọc threshold vào cùng Prisma transaction với vector search; transaction maxWait/timeout và PostgreSQL statement_timeout được tính từ thời gian deadline còn lại. Đã thêm 2 unit tests kiểm tra threshold lookup nằm trong transaction có giới hạn và không mở transaction khi deadline đã hết. | **PASS – Backend unit/regression tests**. Full regression 147/147 xác nhận hai test deadline mới; chưa có full 30-second wall-clock E2E nếu cần kiểm chứng riêng thời gian request end-to-end. |
| NFR-AC-07 | Gitleaks 8.30.1 chạy `git` scan với `--log-opts="--all" --redact`; người dùng xác nhận 823 commits scanned (~2.59 MB), kết quả `no leaks found`. Báo cáo JSON lưu cục bộ trong TEMP, không commit. | **PASS – Git history secret scan** trong phạm vi refs local có sẵn tại thời điểm chạy; không phải bảo đảm tuyệt đối hoặc kiểm tra refs chưa fetch. |
| NFR-AC-08 | Auth, role middleware, Admin/Customer/Guest authorization và CSRF Origin/Referer/token có test. | **PASS – Backend tests** |
| NFR-AC-09 | Checkout idempotency, stock race, coupon race, Order reject/restore transaction và DB constraints có test. | **PASS – test theo luồng đã liệt kê** |
| NFR-AC-10 | Error envelope, generic AI Health 503 và sanitized error/log metadata có regression test. | **PASS – Backend tests** |
| NFR-AC-11 | AI failure isolation đã có test/code path; cần giữ trong regression khi thay đổi AI client/controller. | **PASS – Backend evidence** |
| NFR-AC-12 | Logging hardening, Security Event và Notification tests không cho phép log raw exception details/secrets. | **PASS – Backend code/tests**; deployment log retention/rotation chưa thuộc bằng chứng local. |
| NFR-AC-13–17 | Browser compatibility, responsive layout, camera permission, interaction feedback và form usability. | **DEFERRED – Giai đoạn 5/7** |
| NFR-AC-18 | Architecture mô tả ranh giới Frontend, Backend, PostgreSQL/pgvector và AI Service; chỉ Backend truy cập DB. | **PASS – tài liệu/code review**; chưa thay thế full dependency/security audit. |
| NFR-AC-19 | Có test scripts độc lập theo domain và `npm run test:backend` chạy 16 nhóm. | **PASS – testability**. Full regression gần nhất: 16/16 nhóm, 147/147 tests PASS. |
| NFR-AC-20 | Backup/restore PostgreSQL thực tế và retention. | **DEFERRED – Giai đoạn 8** |
| NFR-AC-21 | README có hướng dẫn Docker, Backend, AI Service, Frontend, env và health endpoints. | **PASS – tài liệu**; cần xác minh lại sau khi cập nhật env example. |
| NFR-AC-22 | Development Guard/startup validation và sanitized startup errors có test. | **PASS – Backend tests** |

## 4. Cấu hình và Database – bằng chứng hiện có

### Demo localhost
- Frontend: `http://localhost:5173`; Backend: `http://localhost:5000`; AI Service: `http://localhost:8000`; PostgreSQL host port: `5433`.
- Session: `HttpOnly=true`, `SameSite=Lax`, `Secure=false` trong development HTTP, `maxAge=24h`.
- CORS: chỉ cho phép origin lấy từ `FRONTEND_URL`, `credentials=true`.
- CSRF: yêu cầu Origin hoặc Referer có origin đúng; kiểm tra `X-CSRF-Token` theo session bằng `timingSafeEqual`.
- Không cấu hình `trust proxy` cho demo localhost trực tiếp. Khi triển khai HTTPS sau reverse proxy phải rà soát riêng cookie Secure và proxy trust theo hạ tầng thực tế.

### Prisma / PostgreSQL
- Bằng chứng gần nhất do người dùng xác nhận: `npm run prisma:dev:status` tìm thấy 6 migrations và Development DB báo schema up to date.
- Identity được phép: `localhost:5433/nnkb_football_shop_dev`, user `nnkb_dev_user`; shadow: `localhost:5433/nnkb_football_shop_dev_shadow`.
- Không chạy lại migration/reset hoặc truy vấn ghi trong đợt rà soát tài liệu này. Official DB `nnkb_football_shop` / `nnkb_user` nằm ngoài phạm vi và không được chạm tới.

## 5. Kết luận nghiệm thu Backend tại thời điểm cập nhật

**Các checkpoint Backend đã đạt; sẵn sàng tổng kết nghiệm thu Giai đoạn 4.** Full regression ngày 23/12/2026 đạt **16/16 nhóm, 147/147 tests PASS**. Hai test deadline Visual Search, hai negative assertions trong Admin Order và P3.4 image lifecycle tests trong Admin Product suite đều đã chạy thành công. Development DB có 6 migrations và schema up to date. NFR-AC-07 đã PASS sau khi Gitleaks 8.30.1 quét 823 commits (~2.59 MB) với `--all` và trả về `no leaks found`.

Các giới hạn cần giữ đúng phạm vi: NFR-AC-06 có Backend unit/regression evidence nhưng chưa có full 30-second wall-clock E2E; UI/browser thuộc Giai đoạn 5/7; backup/restore và backup notification vận hành thuộc Giai đoạn 8. Những mục này không được diễn giải thành bằng chứng đã hoàn tất nếu chưa kiểm thử ở giai đoạn tương ứng.


### Cập nhật bằng chứng regression 147/147 (23/12/2026)

Người dùng đã xác nhận `npm run test:backend` PASS toàn bộ: 16/16 nhóm, 147/147 tests, 0 failed. AI Visual Search 6/6 (bao gồm hai deadline unit tests), Admin Order 6/6 (bao gồm hai negative assertions mới), các nhóm còn lại đều PASS theo output regression. Các log lỗi xuất hiện trong một số E2E là tình huống được mô phỏng và không làm test thất bại. NFR-AC-06 được nâng lên PASS cho bằng chứng Backend unit/regression; chưa tuyên bố có wall-clock 30-second E2E. NFR-AC-07 vẫn OPEN cho tới khi có full Git history secret scan.


### Checkpoint Development DB và P3.4 (23/12/2026)

- `npm run prisma:dev:status`: Prisma nhận diện 6 migrations và trả về `Database schema is up to date!` trên `localhost:5433/nnkb_football_shop_dev`; shadow database đúng là `nnkb_football_shop_dev_shadow` và được reset theo cơ chế Prisma.
- P3.4 image lifecycle tests thuộc Admin Product suite; kết quả full regression do người dùng cung cấp: Admin Product **36/36 PASS**.
- Giữ Prisma 7.10.1; không nâng cấp lên Prisma 8.0.0-rc.46 trong checkpoint nghiệm thu.
- NFR-AC-07 vẫn OPEN cho tới khi hoàn thành secret scan toàn bộ Git history.


### Bằng chứng Gitleaks – NFR-AC-07 (23/12/2026)

- Phiên bản: **Gitleaks 8.30.1**.
- Phạm vi lệnh: `gitleaks git --log-opts="--all" --redact ... .`.
- Kết quả terminal do người dùng cung cấp: **823 commits scanned**, khoảng **2,586,237 bytes (2.59 MB)**, **`no leaks found`**.
- Kết luận: **PASS** cho secret scan lịch sử Git trong phạm vi refs local có sẵn (`--all`) tại thời điểm chạy. Báo cáo JSON được lưu trong TEMP cục bộ, không đưa lên Git.
- Giới hạn: Gitleaks không phải chứng nhận an toàn tuyệt đối; refs remotes/branches chưa fetch không nằm trong phạm vi scan local.
