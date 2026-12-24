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



### Giai ─æoß║ín 5 ΓÇô ─Éiß╗üu chß╗ënh bß╗Ö lß╗ìc kho v├á chuß║⌐n h├│a nhß║¡p tiß╗ün (23/12/2026)

- Trang Admin Inventory khi bß║¡t bß╗Ö lß╗ìc ΓÇ£Sß║»p hß║┐tΓÇ¥ chß╗ë lß║Ñy biß║┐n thß╗â c├│ tß╗ôn kho tß╗½ 1 ─æß║┐n 4 (stockQuantity > 0 v├á < 5); biß║┐n thß╗â tß╗ôn kho 0 thuß╗Öc bß╗Ö lß╗ìc ΓÇ£Hß║┐t h├ángΓÇ¥, kh├┤ng bß╗ï t├¡nh tr├╣ng v├áo ΓÇ£Sß║»p hß║┐tΓÇ¥. ─Éiß╗üu kiß╗çn ─æ╞░ß╗úc ├íp dß╗Ñng ß╗ƒ truy vß║Ñn Backend tr╞░ß╗¢c khi ─æß║┐m v├á ph├ón trang.
- Bß╗ò sung HTTP E2E kiß╗âm tra c├íc bi├¬n tß╗ôn kho 0, 1, 2, 4, 5 v├á 20.
- Chuß║⌐n h├│a c├íc ├┤ nhß║¡p tiß╗ün tr├¬n Admin Product, Coupon v├á Settings theo bß╗Öi sß╗æ 1.000 VND bß║▒ng b╞░ß╗¢c nhß║¡p 1000 v├á kiß╗âm tra tr╞░ß╗¢c khi gß╗¡i; tr╞░ß╗¥ng giß║úm gi├í theo phß║ºn tr─âm vß║½n d├╣ng b╞░ß╗¢c 1%.
- Kh├┤ng thay ─æß╗òi schema, migration, API payload hoß║╖c gi├í trß╗ï tiß╗ün ─æ├ú l╞░u; cß║ºn chß║íy npm run test:admin-inventory, kiß╗âm tra lint/build v├á x├íc nhß║¡n thao t├íc tr├¬n tr├¼nh duyß╗çt local.
### Giai ─æoß║ín 5 ΓÇô Ho├án thiß╗çn xuß║Ñt dß╗» liß╗çu JSON/XML v├á giß║úi th├¡ch cß║Ñu tr├║c dß╗» liß╗çu (23/12/2026)

- ─Éß╗æi chiß║┐u lß║íi `admin-product-import.controller.js`, `admin-product-import.service.js`, `product-data-format.js`, `xlsx-stream.js` v├á API Design: Backend vß╗æn ─æ├ú c├│ parser Import XLSX/JSON/XML v├á exporter XLSX/JSON/XML; thiß║┐u s├│t l├á giao diß╗çn chß╗ë cß╗æ ─æß╗ïnh format XLSX.
- Bß╗ò sung lß╗▒a chß╗ìn ─æß╗ïnh dß║íng xuß║Ñt XLSX/JSON/XML tß║íi trang Admin Products; giß╗» nguy├¬n bß╗Ö lß╗ìc, thß╗⌐ tß╗▒ sß║»p xß║┐p, giß╗¢i hß║ín 5.000 sß║ún phß║⌐m v├á x├íc thß╗▒c Admin hiß╗çn c├│.
- L├ám r├╡ mapping cß╗Öt AΓÇôM cß╗ºa file XLSX v├á cß║Ñu tr├║c JSON/XML trong phß║ºn giß║úi th├¡ch gß╗¡i ng╞░ß╗¥i d├╣ng. Import vß║½n giß╗¢i hß║ín 10 MB/5.000 bß║ún ghi; ProductCode/status/stock tß╗½ file chß╗ë tham khß║úo, sß║ún phß║⌐m/biß║┐n thß╗â nhß║¡p mß╗¢i ACTIVE v├á tß╗ôn kho 0.
- Kh├┤ng thay ─æß╗òi schema, migration, hoß║╖c ch├¡nh s├ích x├│a dß╗» liß╗çu sß║ún phß║⌐m c├│ lß╗ïch sß╗¡ ─æ╞ín h├áng/kho.

### Giai ─æoß║ín 5 ΓÇô Khß║»c phß╗Ñc giß╗¢i hß║ín quß║ún trß╗ï sß║ún phß║⌐m v├á c├ái ─æß║╖t (23/12/2026)

- ─Éß╗æi chiß║┐u `docs/backend-acceptance-traceability.md`, `docs/design/api-design.md`, `docs/design/data-model.md` v├á m├ú nguß╗ôn. X├íc nhß║¡n hai giß╗¢i hß║ín Admin: thiß║┐u thao t├íc th├¬m/x├│a ProductVariant sau khi tß║ío Product v├á thiß║┐u thao t├íc x├│a cß║Ñu h├¼nh `shipping_fee`.
- Bß╗ò sung API Admin tß║ío Variant (size uppercase, stock khß╗ƒi tß║ío 0, tß╗æi ─æa 20 biß║┐n thß╗â) v├á x├│a Variant c├│ ─æiß╗üu kiß╗çn. Backend kh├│a Product/Variant trong transaction; kh├┤ng x├│a biß║┐n thß╗â cuß╗æi c├╣ng, biß║┐n thß╗â c├▓n tß╗ôn kho hoß║╖c c├│ tham chiß║┐u OrderItem/CartItem/InventoryAdjustment. Biß║┐n thß╗â c├│ lß╗ïch sß╗¡ phß║úi chuyß╗ân INACTIVE ─æß╗â bß║úo to├án dß╗» liß╗çu. Ghi AuditLog cho thao t├íc tß║ío/x├│a.
- Bß╗ò sung `DELETE /api/v1/admin/settings/shipping-fee` c├│ ADMIN + CSRF, advisory lock, x├│a cß║Ñu h├¼nh v├á ghi AuditLog; ph├¡ vß║¡n chuyß╗ân snapshot cß╗ºa ─æ╞ín h├áng ─æ├ú tß║ío kh├┤ng thay ─æß╗òi. X├│a khi ch╞░a c├│ cß║Ñu h├¼nh l├á idempotent.
- Nß╗æi hai chß╗⌐c n─âng v├áo Admin Product editor v├á Admin Settings. Kh├┤ng thay ─æß╗òi Prisma schema/migration hoß║╖c hß╗úp ─æß╗ông Checkout/Order hiß╗çn c├│.
- ─É├ú bß╗ò sung validation tests cho tß║ío Variant. Cß║ºn chß║íy `npm run test:admin-product`, `npm run test:admin-settings`, `npm run test:backend`, lint/build v├á browser QA tr├¬n local tr╞░ß╗¢c khi nghiß╗çm thu. Ch╞░a c├│ kß║┐t quß║ú chß║íy local tß║íi thß╗¥i ─æiß╗âm commit.

# TIß║╛N ─Éß╗ÿ Dß╗░ ├üN ΓÇô NNKB FOOTBALL SHOP
### Frontend ΓÇô Khß║»c phß╗Ñc lß╗ùi khß╗ƒi tß║ío AuthProvider (23/12/2026)

- Sß╗¡a named import bß╗ï thiß║┐u `getCurrentAccount` trong `frontend/src/App.jsx`. H├ám ─æ├ú ─æ╞░ß╗úc export sß║╡n tß╗½ `frontend/src/services/api.js` v├á d├╣ng endpoint `GET /v1/auth/me`; lß╗ùi chß╗ë nß║▒m ß╗ƒ import ph├¡a Frontend.
- Kh├┤ng thay ─æß╗òi logic x├íc thß╗▒c, session, CSRF, API contract, Backend hoß║╖c Database.
- ─É├ú ─æß╗æi chiß║┐u import vß╗¢i export nguß╗ôn; ch╞░a chß║íy lint/build hoß║╖c browser QA tß║íi m├íy local.


## 1. Th├┤ng tin dß╗▒ ├ín

- **T├¬n dß╗▒ ├ín:** Website quß║ún l├╜ v├á kinh doanh ├ío b├│ng ─æ├í t├¡ch hß╗úp AI
- **M├ú dß╗▒ ├ín:** NNKB-Football-Shop
- **Loß║íi dß╗▒ ├ín:** Website th╞░╞íng mß║íi ─æiß╗çn tß╗¡
- **Sß╗æ l╞░ß╗úng th├ánh vi├¬n:** 3
- **Trß║íng th├íi hiß╗çn tß║íi:** Giai ─æoß║ín 1, 2 v├á 3 ─æ├ú ho├án th├ánh. Backend Full Regression ng├áy 23/12/2026: 16/16 nh├│m, 147/147 tests PASS; Development DB: 6 migrations, schema up to date; Gitleaks 8.30.1 qu├⌐t 823 commits vß╗¢i `--all` v├á b├ío `no leaks found`. NFR-AC-07 ─æ├ú c├│ bß║▒ng chß╗⌐ng scan lß╗ïch sß╗¡ Git PASS. Giai ─æoß║ín 4 ─æ├ú ─æß║ít c├íc checkpoint Backend ─æ├ú liß╗çt k├¬; c├íc giß╗¢i hß║ín/deferred thuß╗Öc Giai ─æoß║ín 5/7/8 vß║½n ─æ╞░ß╗úc giß╗» ri├¬ng trong `docs/backend-acceptance-traceability.md`.
- **Giai ─æoß║ín hiß╗çn tß║íi:** Giai ─æoß║ín 4 ΓÇô C├íc checkpoint Backend cuß╗æi ─æ├ú ─æß║ít: Full Regression 147/147, Development DB up to date v├á Git history secret scan kh├┤ng ph├ít hiß╗çn leak. Chuyß╗ân sang b╞░ß╗¢c tß╗òng kß║┐t/nghiß╗çm thu Giai ─æoß║ín 4; Giai ─æoß║ín 5 ΓÇô Frontend tiß║┐p tß╗Ñc ─æß╗Öc lß║¡p v├á ch╞░a xem l├á ho├án th├ánh.

## 2. C├┤ng nghß╗ç ─æ├ú thß╗æng nhß║Ñt

| Th├ánh phß║ºn | C├┤ng nghß╗ç |
|---|---|
| Giao diß╗çn ng╞░ß╗¥i d├╣ng | React + Vite + Bootstrap 5 |
| Backend | Node.js + Express.js |
| Ng├┤n ngß╗» lß║¡p tr├¼nh | JavaScript |
| C╞í sß╗ƒ dß╗» liß╗çu | PostgreSQL |
| ORM | Prisma |
| Dß╗ïch vß╗Ñ AI | Python + FastAPI |
| M├┤ h├¼nh AI | OpenAI CLIP pretrained ViT-B/32, embedding 512 chiß╗üu |
| T├¼m kiß║┐m vector | pgvector |
| X├íc thß╗▒c | express-session + bcrypt |
| Kiß╗âu API | REST API ΓÇô `/api/v1` |
| Kiß║┐n tr├║c | Modular Monolith kß║┐t hß╗úp dß╗ïch vß╗Ñ AI ri├¬ng biß╗çt |

## 3. Phß║ím vi dß╗▒ ├ín

### 3.1. C├íc chß╗⌐c n─âng thuß╗Öc phß║ím vi thß╗▒c hiß╗çn
- ─É─âng k├╜, ─æ─âng nhß║¡p, ─æ─âng xuß║Ñt v├á quß║ún l├╜ t├ái khoß║ún.
- Ph├ón quyß╗ün Admin v├á Customer.
- Quß║ún l├╜ Category, Team v├á Season.
- Quß║ún l├╜ sß║ún phß║⌐m, h├¼nh ß║únh v├á biß║┐n thß╗â k├¡ch th╞░ß╗¢c.
- Quß║ún l├╜ ─æß║ºy ─æß╗º 11 chß╗⌐c n─âng Product Management ─æ├ú thß╗æng nhß║Ñt.
- Quß║ún l├╜ tß╗ôn kho.
- Hiß╗ân thß╗ï, t├¼m kiß║┐m v├á lß╗ìc sß║ún phß║⌐m.
- Quß║ún l├╜ giß╗Å h├áng Guest v├á Customer.
- Quß║ún l├╜ ─æ╞ín h├áng v├á hß╗ºy ─æ╞ín theo ─æiß╗üu kiß╗çn.
- Thanh to├ín COD.
- Quß║ún l├╜ Coupon.
- Quß║ún l├╜ kh├ích h├áng, bao gß╗ôm Admin xem th├┤ng tin v├á kh├│a/mß╗ƒ kh├│a t├ái khoß║ún; Customer tß╗▒ quß║ún l├╜ hß╗ô s╞í v├á y├¬u cß║ºu x├│a t├ái khoß║ún khi ─æß╗º ─æiß╗üu kiß╗çn.
- Dashboard thß╗æng k├¬ kinh doanh.
- T├¼m kiß║┐m sß║ún phß║⌐m bß║▒ng h├¼nh ß║únh t├¡ch hß╗úp AI.

### 3.2. C├íc chß╗⌐c n─âng kh├┤ng thß╗▒c hiß╗çn trong phi├¬n bß║ún MVP

- T├¡ch hß╗úp thanh to├ín trß╗▒c tuyß║┐n thß╗▒c tß║┐.
- Tß╗▒ huß║Ñn luyß╗çn m├┤ h├¼nh AI tß╗½ ─æß║ºu.
- X├íc minh t├¡nh ch├¡nh h├úng cß╗ºa sß║ún phß║⌐m.
- Hß╗ù trß╗ú nhiß╗üu cß╗¡a h├áng hoß║╖c nhiß╗üu ng╞░ß╗¥i b├ín.
- T├¡ch hß╗úp API vß║¡n chuyß╗ân thß╗▒c tß║┐.
- Ph├ít triß╗ân ß╗⌐ng dß╗Ñng di ─æß╗Öng ri├¬ng.
- Chatbot t╞░ vß║Ñn v├á t├¼m kiß║┐m bß║▒ng giß╗ìng n├│i.
- Qu├¬n/kh├┤i phß╗Ñc mß║¡t khß║⌐u Customer.
- Admin ─æß║╖t lß║íi mß║¡t khß║⌐u Customer.
- ß║ónh ─æß║íi diß╗çn Customer.

## 4. Ph├ón c├┤ng c├┤ng viß╗çc

| Th├ánh vi├¬n | Nhiß╗çm vß╗Ñ ch├¡nh |
|---|---|
| Th├ánh vi├¬n 1 | Backend Core, x├íc thß╗▒c, ng╞░ß╗¥i d├╣ng, hß╗ô s╞í c├í nh├ón, ─æß╗ïa chß╗ë v├á ph├ón quyß╗ün |
| Th├ánh vi├¬n 2 | Danh mß╗Ñc, ─æß╗Öi b├│ng, m├╣a giß║úi, quß║ún l├╜ sß║ún phß║⌐m v├á quß║ún l├╜ tß╗ôn kho |
| Th├ánh vi├¬n 3 | Giß╗Å h├áng, ─æ╞ín h├áng, COD, m├ú giß║úm gi├í, dashboard v├á t├¼m kiß║┐m h├¼nh ß║únh AI |

C├íc th├ánh vi├¬n phß╗æi hß╗úp trong qu├í tr├¼nh t├¡ch hß╗úp hß╗ç thß╗æng, xß╗¡ l├╜ quy tr├¼nh ─æß║╖t h├áng v├á kiß╗âm thß╗¡ tß╗òng thß╗â.

## 5. Tiß║┐n ─æß╗Ö thß╗▒c hiß╗çn dß╗▒ ├ín

### Giai ─æoß║ín 1 ΓÇô Ph├ón t├¡ch y├¬u cß║ºu hß╗ç thß╗æng

| B╞░ß╗¢c | Nß╗Öi dung c├┤ng viß╗çc | Trß║íng th├íi |
|---|---|---|
| 1.1 | X├íc ─æß╗ïnh mß╗Ñc ti├¬u, vß║Ñn ─æß╗ü v├á phß║ím vi dß╗▒ ├ín | Ho├án th├ánh |
| 1.2 | X├íc ─æß╗ïnh Actor, vai tr├▓ v├á quyß╗ün hß║ín | Ho├án th├ánh |
| 1.3 | Ph├ón t├¡ch tß╗òng quan chß╗⌐c n─âng hß╗ç thß╗æng | Ho├án th├ánh |
| 1.4 | Ph├ón t├¡ch chi tiß║┐t chß╗⌐c n─âng Admin | Ho├án th├ánh |
| 1.5 | Ph├ón t├¡ch chi tiß║┐t chß╗⌐c n─âng Customer | Ho├án th├ánh |
| 1.6 | Ph├ón t├¡ch 11 chß╗⌐c n─âng quß║ún l├╜ sß║ún phß║⌐m | Ho├án th├ánh |
| 1.7 | Ph├ón t├¡ch giß╗Å h├áng, ─æ╞ín h├áng, thanh to├ín v├á tß╗ôn kho | Ho├án th├ánh ph├ón t├¡ch v├á ─æß╗ông bß╗Ö t├ái liß╗çu |
| 1.8 | Ph├ón t├¡ch chß╗⌐c n─âng t├¼m kiß║┐m sß║ún phß║⌐m bß║▒ng h├¼nh ß║únh AI | Ho├án th├ánh ph├ón t├¡ch v├á ─æß╗ông bß╗Ö y├¬u cß║ºu nß╗ün tß║úng |
| 1.9 | X├íc ─æß╗ïnh y├¬u cß║ºu phi chß╗⌐c n─âng | Ho├án th├ánh ph├ón t├¡ch v├á thß╗æng nhß║Ñt NFR |
| 1.10 | X├óy dß╗▒ng Use Case v├á ─æß║╖c tß║ú chi tiß║┐t | Ho├án th├ánh |
| 1.11 | X├óy dß╗▒ng ti├¬u ch├¡ nghiß╗çm thu | Ho├án th├ánh |
| 1.12 | Tß╗òng hß╗úp, r├á so├ít v├á ho├án thiß╗çn Giai ─æoß║ín 1 | Ho├án th├ánh |

### Giai ─æoß║ín 2 ΓÇô Thiß║┐t kß║┐ hß╗ç thß╗æng

**Trß║íng th├íi:** Ho├án th├ánh ΓÇô Step 2.6: Thiß║┐t kß║┐ API. ─Éß║╖c tß║ú ─æ├ú ─æ╞░ß╗úc r├á so├ít ch├⌐o, ─æß╗ông bß╗Ö v├á merge v├áo main qua PR #6.

**Lß╗Ö tr├¼nh v├á ─æß║ºu ra dß╗▒ kiß║┐n:**
- Step 2.1ΓÇô2.2: C├íc nß╗Öi dung thiß║┐t kß║┐ nß╗ün tß║úng v├á m├┤ h├¼nh dß╗» liß╗çu theo kß║┐ hoß║ích Giai ─æoß║ín 2; trß║íng th├íi chi tiß║┐t ─æ╞░ß╗úc ─æß╗æi chiß║┐u vß╗¢i lß╗ïch sß╗¡ t├ái liß╗çu thiß║┐t kß║┐.
- Step 2.3: Thiß║┐t kß║┐ ERD Logic.
- Step 2.4: Thiß║┐t kß║┐ Physical ERD.
- Step 2.5: Ho├án thiß╗çn v├á r├á so├ít t├ái liß╗çu Physical ERD.
- Step 2.6: Thiß║┐t kß║┐ API cho Frontend ΓÇô Backend v├á Backend ΓÇô AI Service (─æ├ú ho├án thiß╗çn ─æß║╖c tß║ú endpoint/hß╗úp ─æß╗ông, truy vß║┐t Use Case, kiß╗âm to├ín kß╗╣ thuß║¡t v├á r├á so├ít ch├⌐o; PR #6 ─æ├ú merge v├áo main).
- C├íc b╞░ß╗¢c thiß║┐t kß║┐ tiß║┐p theo: thiß║┐t kß║┐ giao diß╗çn ng╞░ß╗¥i d├╣ng v├á luß╗ông xß╗¡ l├╜ nghiß╗çp vß╗Ñ; x├íc ─æß╗ïnh thß╗⌐ tß╗▒ v├á m├ú b╞░ß╗¢c sau khi ho├án tß║Ñt phß║ím vi API.

**─Éß║ºu ra ch├¡nh:** Bß╗Ö t├ái liß╗çu thiß║┐t kß║┐ kiß║┐n tr├║c, dß╗» liß╗çu, API, giao diß╗çn v├á luß╗ông xß╗¡ l├╜; l├ám c╞í sß╗ƒ cho giai ─æoß║ín thiß║┐t lß║¡p v├á ph├ít triß╗ân.

### Cß║¡p nhß║¡t kiß╗âm to├ín kß╗╣ thuß║¡t Step 2.6 (14/12/2026)

- ─É├ú thß╗æng nhß║Ñt Session d├╣ng express-session vß╗¢i PostgreSQL session store; cookie HttpOnly/SameSite=Lax/Secure theo HTTPS; CSRF synchronizer token, Origin/Referer validation v├á CORS allowlist. Session store l├á bß║úng kß╗╣ thuß║¡t, kh├┤ng phß║úi Entity nghiß╗çp vß╗Ñ.
- ─É├ú thß╗æng nhß║Ñt l╞░u file MVP tr├¬n persistent volume cß╗ºa Backend, upload qua staging, kiß╗âm tra MIME/magic bytes; giß╗» ß║únh c┼⌐ ─æß║┐n khi embedding ß║únh thay thß║┐ th├ánh c├┤ng.
- ─É├ú chß╗æt ProductCode theo PostgreSQL Sequence dß║íng SP- + 6 chß╗» sß╗æ; OrderCode dß║íng DH- + 6 chß╗» sß╗æ. Sequence c├│ thß╗â c├│ khoß║úng trß╗æng.
- ─É├ú chß╗æt giao tiß║┐p NodeΓÇôFastAPI qua mß║íng nß╗Öi bß╗Ö, shared secret; FastAPI kh├┤ng truy cß║¡p Database.
- ─É├ú chß╗æt OpenAI CLIP pretrained ViT-B/32, embedding 512 chiß╗üu; pgvector vector(512), HNSW cosine index. Kh├┤ng huß║Ñn luyß╗çn lß║íi model trong MVP.
- ─É├ú thß╗æng nhß║Ñt Prisma l├á ORM ch├¡nh; c├íc CHECK, partial unique index, composite FK, Sequence v├á pgvector/HNSW ─æ╞░ß╗úc quß║ún l├╜ bß║▒ng SQL migration trong Prisma Migrate.
- ─É├ú bß╗ò sung nguy├¬n tß║»c concurrency cho tß╗ôn kho, Coupon, idempotency, DeliveryFailure, chuyß╗ân DELIVERED, thß╗æng k├¬ v├á ho├án kho/Coupon.
- C├íc quyß║┐t ─æß╗ïnh kß╗╣ thuß║¡t ─æ├ú ─æ╞░ß╗úc ─æß╗ông bß╗Ö v├áo API Design, Data Model v├á Architecture tr├¬n branch docs/step-2-6-api-sync, PR #6. ─É├óy l├á ─æß║╖c tß║ú thiß║┐t kß║┐, ch╞░a triß╗ân khai code.
- ─É├ú chß╗æt `shirtType` l├á ph├ón loß║íi mß║½u/mß╗Ñc ─æ├¡ch ├ío vß╗¢i c├íc gi├í trß╗ï HOME, AWAY, THIRD, GOALKEEPER, TRAINING; kh├┤ng d├╣ng tr╞░ß╗¥ng n├áy cho phi├¬n bß║ún Fan/Player. Gi├í trß╗ï ─æ╞░ß╗úc ─æß╗ông bß╗Ö v├áo Functional Requirements, API Design v├á Data Model.
- ─Éß╗út r├á so├ít ch├⌐o ─æ├ú sß╗¡a c├íc nß╗Öi dung lß╗çch quyß║┐t ─æß╗ïnh: thß╗æng nhß║Ñt Product chß╗ë c├│ ACTIVE/INACTIVE (kß╗â cß║ú sao ch├⌐p v├á AI Visual Search); ─æiß╗üu kiß╗çn x├│a cß╗⌐ng Product phß║úi ─æß╗ông thß╗¥i ch╞░a tß╗½ng ─æ╞░ß╗úc OrderItem tham chiß║┐u v├á kh├┤ng c├│ InventoryAdjustment; AI rate limit Guest theo IP, Customer theo t├ái khoß║ún k├¿m IP; loß║íi bß╗Å quy tß║»c Coupon bß╗ï chß║╖n khi Order c├│ sß║ún phß║⌐m giß║úm gi├í v├¼ MVP kh├┤ng c├│ gi├í sale.
- **Kß║┐t quß║ú:** kh├┤ng c├▓n Open Point nghiß╗çp vß╗Ñ/kß╗╣ thuß║¡t ─æ├ú biß║┐t trong phß║ím vi Step 2.6. Phi├¬n bß║ún Prisma sß║╜ ─æ╞░ß╗úc kh├│a khi thiß║┐t lß║¡p m├┤i tr╞░ß╗¥ng ß╗ƒ Giai ─æoß║ín 3 v├¼ kh├┤ng ß║únh h╞░ß╗ƒng hß╗úp ─æß╗ông API hoß║╖c m├┤ h├¼nh dß╗» liß╗çu logic.

### Giai ─æoß║ín 3 ΓÇô Thiß║┐t lß║¡p m├┤i tr╞░ß╗¥ng v├á cß║Ñu tr├║c dß╗▒ ├ín

**Trß║íng th├íi:** Ho├án th├ánh thiß║┐t lß║¡p m├┤i tr╞░ß╗¥ng nß╗ün tß║úng v├á kiß╗âm tra kß║┐t nß╗æi giß╗»a c├íc th├ánh phß║ºn.

| B╞░ß╗¢c | Nß╗Öi dung | Trß║íng th├íi ||---|---|---|
| 3.1 | Kiß╗âm tra v├á thß╗æng nhß║Ñt m├┤i tr╞░ß╗¥ng ph├ít triß╗ân | Ho├án th├ánh |
| 3.2 | Thiß║┐t kß║┐ cß║Ñu tr├║c th╞░ mß╗Ñc dß╗▒ ├ín | Ho├án th├ánh |
| 3.3 | Khß╗ƒi tß║ío Frontend React + Vite + Bootstrap 5 | Ho├án th├ánh |
| 3.4 | Khß╗ƒi tß║ío Backend Node.js + Express.js | Ho├án th├ánh |
| 3.5 | Thiß║┐t lß║¡p PostgreSQL, pgvector v├á Prisma 7 | Ho├án th├ánh |
| 3.6 | Khß╗ƒi tß║ío AI Service Python + FastAPI | Ho├án th├ánh |
| 3.7 | Thiß║┐t lß║¡p giao tiß║┐p Backend ΓÇô AI Service | Ho├án th├ánh |
| 3.8 | ─Éß╗ông bß╗Ö cß║Ñu h├¼nh m├┤i tr╞░ß╗¥ng, t├ái liß╗çu v├á Git | Ho├án th├ánh |

**Kß║┐t quß║ú ─æ├ú ─æß║ít ─æ╞░ß╗úc:**
- ─É├ú thß╗æng nhß║Ñt m├┤i tr╞░ß╗¥ng ph├ít triß╗ân: Node.js 22, Python 3.11, Docker v├á Docker Compose.
- ─É├ú tß║ío cß║Ñu tr├║c th╞░ mß╗Ñc Frontend, Backend v├á AI Service.
- Frontend React + Vite + Bootstrap 5 ─æ├ú khß╗ƒi chß║íy th├ánh c├┤ng.
- Backend Node.js + Express.js ─æ├ú khß╗ƒi chß║íy v├á cung cß║Ñp API health check.
- PostgreSQL 17 chß║íy bß║▒ng Docker Compose; extension pgvector ─æ├ú ─æ╞░ß╗úc c├ái ─æß║╖t.
- Prisma 7 ─æ├ú ─æ╞░ß╗úc cß║Ñu h├¼nh, validate v├á generate Prisma Client.
- Backend ─æ├ú kß║┐t nß╗æi PostgreSQL th├ánh c├┤ng.
- AI Service FastAPI ─æ├ú khß╗ƒi chß║íy v├á cung cß║Ñp API health check.
- Backend ─æ├ú gß╗ìi AI Service qua HTTP th├ánh c├┤ng.
- ─É├ú tß║ío c├íc file `.env.example`, cß║Ñu h├¼nh `.gitignore` v├á cß║¡p nhß║¡t h╞░ß╗¢ng dß║½n thiß║┐t lß║¡p trong README.

**Giß╗¢i hß║ín phß║ím vi Giai ─æoß║ín 3:**
- Ch╞░a tß║ío c├íc bß║úng nghiß╗çp vß╗Ñ trong Database; schema sß║╜ ─æ╞░ß╗úc triß╗ân khai ß╗ƒ Giai ─æoß║ín 4 theo Data Model ─æ├ú duyß╗çt.
- Ch╞░a triß╗ân khai API nghiß╗çp vß╗Ñ v├á giao diß╗çn chß╗⌐c n─âng ho├án chß╗ënh.
- Ch╞░a t├¡ch hß╗úp CLIP v├áo luß╗ông xß╗¡ l├╜ AI thß╗▒c tß║┐.
- AI Service kh├┤ng ─æ╞░ß╗úc kß║┐t nß╗æi trß╗▒c tiß║┐p PostgreSQL; Backend l├á th├ánh phß║ºn duy nhß║Ñt truy cß║¡p Database.

**─Éß║ºu ra:** M├┤i tr╞░ß╗¥ng ph├ít triß╗ân v├á cß║Ñu tr├║c dß╗▒ ├ín ─æ├ú ─æ╞░ß╗úc thiß║┐t lß║¡p; c├íc th├ánh phß║ºn nß╗ün tß║úng khß╗ƒi ─æß╗Öng v├á giao tiß║┐p th├ánh c├┤ng. Chuyß╗ân sang Giai ─æoß║ín 4 ΓÇô Ph├ít triß╗ân Backend.

### Giai ─æoß║ín 4 ΓÇô Ph├ít triß╗ân Backend

**Trß║íng th├íi:** C├íc module Backend nghiß╗çp vß╗Ñ ch├¡nh ─æ├ú triß╗ân khai; Full Regression mß╗¢i nhß║Ñt 16/16 nh├│m, 147/147 tests PASS theo kß║┐t quß║ú ng╞░ß╗¥i d├╣ng x├íc nhß║¡n ng├áy 23/12/2026. ─Éang xß╗¡ l├╜ c├íc mß╗Ñc OPEN/PARTIAL cß╗ºa ma trß║¡n `docs/backend-acceptance-traceability.md`; kh├┤ng d├╣ng trß║íng th├íi Frontend ─æß╗â ─æ├ính gi├í Giai ─æoß║ín 4.

| B╞░ß╗¢c | Nß╗Öi dung | Trß║íng th├íi |
|---|---|---|
| 4.1 | Thiß║┐t lß║¡p Prisma Schema, SQL migrations v├á cß║Ñu tr├║c dß╗» liß╗çu Backend | Ho├án th├ánh phß║ºn triß╗ân khai nß╗ün tß║úng; tiß║┐p tß╗Ñc kiß╗âm thß╗¡ khi ph├ít triß╗ân module |
| 4.2 | T├¡ch hß╗úp AI Visual Search giß╗»a Backend, AI Service v├á pgvector | ─É├ú triß╗ân khai v├á chß║íy thß╗¡ API th├ánh c├┤ng trong m├┤i tr╞░ß╗¥ng ph├ít triß╗ân |
| 4.3 | Cß║Ñu h├¼nh express-session vß╗¢i PostgreSQL session store | Ho├án th├ánh v├á ─æ├ú kiß╗âm tra l╞░u Session, cookie v├á kh├┤i phß╗Ñc Session sau khi tß║úi lß║íi trang |
| 4.4 | X├óy dß╗▒ng Auth Module v├á Admin Profile theo API Design | ─É├ú triß╗ân khai; `npm run test:auth` PASS 9/9 tests, gß╗ôm Customer lifecycle, ─æß╗òi mß║¡t khß║⌐u/thu hß╗ôi Session, Customer LOCKED, Admin Profile/AuditLog, single Admin session v├á hai request ─æ─âng nhß║¡p Admin thß╗▒c sß╗▒ ─æß╗ông thß╗¥i (chß╗ë mß╗Öt session c├▓n hiß╗çu lß╗▒c) |
| 4.5 | X├óy dß╗▒ng Catalog dependency APIs (Category, Team, Season) | ─É├ú triß╗ân khai public GET v├á Admin endpoints, schema/migrations, backfill; unit/DB integration v├á HTTP E2E ─æß╗üu PASS (Catalog suite 17/17 tests) |
| 4.6 | X├óy dß╗▒ng Public Product API v├á Admin Product API | ─É├ú triß╗ân khai; c├íc kiß╗âm tra thß╗º c├┤ng P1 Public Product API ─æ├ú PASS; Admin Product API ─æ├ú ─æ╞░ß╗úc triß╗ân khai |
| 4.7 | L╞░u trß╗» ß║únh sß║ún phß║⌐m, CLIP embedding lifecycle v├á P3.4 Admin Product Image API | ─É├ú triß╗ân khai; unit/integration tests v├á HTTP E2E P3.4 ─æ├ú PASS; Dev DB schema/migrations ─æ├ú ─æß╗ông bß╗Ö |
| 4.8 | Admin Product Stock/Status v├á Admin Inventory Read APIs | Stock/Status ─æ├ú merge qua PR #11; Inventory list/adjustment history ─æ├ú merge qua PR #12 sau khi `npm run test:admin-inventory` PASS 4/4 tr├¬n Dev DB |
| 4.9 | Admin Customer Management APIs | ─É├ú triß╗ân khai list/detail/order history/lock-unlock; `npm run test:admin-customer` PASS 5/5 tr├¬n Dev DB |
| 4.10 | Admin Dashboard API | Read API v├á t├¡ch hß╗úp Checkout/Order Lifecycle writers ─æ├ú PASS trong Full Regression: Dashboard 5/5, Checkout 7/7, Admin Order 6/6 |
| 4.11 | Customer Cart, Checkout, Order Lifecycle, Inventory, COD v├á Coupon | ─É├ú triß╗ân khai; Checkout E2E x├íc nhß║¡n idempotency, 3 Customer cß║ính tranh tß╗ôn kho giß╗¢i hß║ín, coupon tranh l╞░ß╗út cuß╗æi v├á replay kh├┤ng ti├¬u thß╗Ñ l╞░ß╗út tr├╣ng; Checkout 7/7, Order 7/7, Cart 5/5 PASS trong Full Regression |
| 4.12 | Customer Account, Profile, Address v├á Admin Customer Management | ─É├ú triß╗ân khai; Auth 9/9 (bao gß╗ôm hai Admin login ─æß╗ông thß╗¥i, chß╗ë mß╗Öt session c├▓n hiß╗çu lß╗▒c), Customer Profile 7/7 v├á Admin Customer 5/5 PASS trong Full Regression |
| 4.13 | Admin/Customer Notification APIs v├á event producers | API CRUD/list/filter/read/delete, event retry/idempotency, Admin operational/security alerts v├á overdue-order scheduler ─æ├ú ─æ╞░ß╗úc kiß╗âm thß╗¡; Notifications 20/20 PASS trong Full Regression |
| 4.14 | AuditLog API, immutable history v├á XLSX export | ─É├ú triß╗ân khai; retry writer, immutable history, lß╗ìc/ph├ón trang v├á XLSX export; Audit Logs 4/4 PASS trong Full Regression |
| 4.15 | Admin Settings, shipping fee v├á low-stock threshold | ─É├ú triß╗ân khai; AuditLog post-commit v├á cß║¡p nhß║¡t shipping fee/low-stock threshold; Admin Settings 3/3 PASS trong Full Regression |
| 4.16 | Product Create/Update/Status/Stock, Bulk Delete/Copy, Import/Export | ─É├ú triß╗ân khai; AuditLog post-commit, cß║únh b├ío tß╗ôn kho, bulk delete/copy v├á Import/Export XLSX/JSON/XML; Admin Product 36/36 PASS trong Full Regression |

**Kß║┐t quß║ú ─æ├ú x├íc nhß║¡n ─æß║┐n thß╗¥i ─æiß╗âm cß║¡p nhß║¡t:**
- Prisma Schema ─æ├ú validate v├á Prisma Client ─æ├ú generate th├ánh c├┤ng. Dev DB ─æ├ú ├íp dß╗Ñng 6 migrations, bao gß╗ôm migration `connect-pg-simple` session store v├á migration `pending_is_primary`; `prisma:dev:status` x├íc nhß║¡n schema up to date. C├íc thay ─æß╗òi n├áy chß╗ë ├íp dß╗Ñng tr├¬n Dev DB `nnkb_football_shop_dev`; kh├┤ng thao t├íc tr├¬n official DB.
- Backend sß╗¡ dß╗Ñng Prisma Client vß╗¢i PostgreSQL adapter; c├íc cß║Ñu tr├║c PostgreSQL ─æß║╖c th├╣ tiß║┐p tß╗Ñc ─æ╞░ß╗úc quß║ún l├╜ bß║▒ng SQL migration.
- AI Service ─æ├ú c├│ CLIP model loader, embedding service v├á API tß║ío embedding; Backend c├│ luß╗ông Visual Search gß╗ìi AI Service v├á truy vß║Ñn vector.
- ─É├ú kiß╗âm tra thß╗¡ endpoint AI Visual Search vß╗¢i ß║únh hß╗úp lß╗ç v├á nhß║¡n response th├ánh c├┤ng.
- ─É├ú cß║Ñu h├¼nh `express-session` + `connect-pg-simple`, d├╣ng bß║úng kß╗╣ thuß║¡t `user_sessions`; ─æ├ú x├íc nhß║¡n bß║úng ─æ╞░ß╗úc tß║ío v├á Session ─æ╞░ß╗úc kh├┤i phß╗Ñc sau khi tß║úi lß║íi trang.
- Auth v├á Admin Profile ─æ├ú c├│ Register/Login/Logout/me/CSRF/password/profile, validation Zod, ph├ón quyß╗ün tß╗½ Account hiß╗çn tß║íi, thu hß╗ôi Session v├á AuditLog khi ─æß╗òi t├¬n Admin.
- Public GET Category/Team/Season chß╗ë trß║ú bß║ún ghi ACTIVE, kh├┤ng y├¬u cß║ºu ─æ─âng nhß║¡p. Admin Category/Team/Season c├│ list/detail/create/update/status routes sau middleware authenticate + ADMIN authorization; mutation routes c├│ CSRF v├á Zod validation. Category/Team chuß║⌐n h├│a t├¬n tß║íi Backend; unique conflicts trß║ú 409. Season kiß╗âm tra n─âm khi create/patch v├á c├│ DB CHECK constraint.
- Backfill Category/Team chß║íy bß║▒ng c├╣ng helper JavaScript; migration ─æ╞░ß╗úc t├ích th├ánh giai ─æoß║ín cß╗Öt nullable, backfill, rß╗ôi NOT NULL/UNIQUE/CHECK. Kh├┤ng d├╣ng `unaccent`; DB hiß╗çn kh├┤ng c├│ extension n├áy.
- Catalog test suite: normalization/validation/backfill collision, Category duplicate v├á rename, Team concurrent create, Season year validation/CHECK ─æß╗üu ─æ├ú chß║íy th├ánh c├┤ng tr├¬n PostgreSQL local. C├íc bß║ún ghi test ─æ╞░ß╗úc dß╗ìn; Catalog tables hiß╗çn rß╗ùng.
- Unit tests Auth/CSRF, import/syntax checks, health endpoint v├á smoke test v├▓ng ─æß╗¥i Session PostgreSQL ─æ├ú chß║íy th├ánh c├┤ng; advisory lock ─æ╞░ß╗úc kiß╗âm tra giß╗» trong suß╗æt callback bß║▒ng mß╗Öt kß║┐t nß╗æi PostgreSQL ─æß╗Öc lß║¡p.
- Catalog HTTP E2E ─æ├ú ─æ╞░ß╗úc bß╗ò sung v├á chß║íy th├ánh c├┤ng qua `npm run test:catalog`: 17/17 tests PASS, bao gß╗ôm public Guest GET v├á c├íc luß╗ông Admin Category/Team/Season c├│ Session, ADMIN authorization, CSRF, validation, CRUD/status v├á kiß╗âm tra response/error. Test chß║íy qua Development Guard tr├¬n Dev DB.
- Auth HTTP E2E ─æ├ú ─æ╞░ß╗úc bß╗ò sung v├á merge qua PR #10 (`0b14c34`): `npm run test:auth` PASS 9/9 tests, gß╗ôm ─æ─âng k├╜/─æ─âng nhß║¡p Customer, duplicate email, sai mß║¡t khß║⌐u, `/auth/me`, ─æß╗òi mß║¡t khß║⌐u v├á thu hß╗ôi Session, Customer LOCKED, Admin profile/AuditLog, single Admin session v├á logout. Test chß║íy qua Development Guard tr├¬n Dev DB; kh├┤ng thay ─æß╗òi production auth logic hoß║╖c Prisma schema.
- Kiß╗âm thß╗¡ thß╗º c├┤ng Auth Customer bß║▒ng Thunder Client: GET CSRF th├ánh c├┤ng; ─æ─âng k├╜ trß║ú 201 v├á tß╗▒ ─æß╗Öng ─æ─âng nhß║¡p; `/auth/me` trß║ú ─æ├║ng Customer; PostgreSQL x├íc nhß║¡n Session chß╗⌐a `accountId` t╞░╞íng ß╗⌐ng v├á kh├┤ng c├│ `password`/`passwordHash`; ─æ─âng nhß║¡p th├ánh c├┤ng; logout trß║ú 204 v├á `/auth/me` sau logout trß║ú 401.
- ─É─âng nhß║¡p vß╗¢i mß║¡t khß║⌐u sai v├á email kh├┤ng tß╗ôn tß║íi ─æß╗üu trß║ú 401 vß╗¢i c├╣ng `INVALID_CREDENTIALS` v├á th├┤ng b├ío chung.
- ─É├ú bß╗ò sung middleware nß╗ün tß║úng cho xß╗¡ l├╜ lß╗ùi, upload/kiß╗âm tra ß║únh, rate limit v├á concurrency cß╗ºa Visual Search.
- Public Product API ─æ├ú ─æ╞░ß╗úc kiß╗âm tra thß╗º c├┤ng: danh s├ích, t├¼m kiß║┐m keyword kh├┤ng ph├ón biß╗çt dß║Ñu, chi tiß║┐t, ß║⌐n sß║ún phß║⌐m INACTIVE bß║▒ng 404, lß╗ìc gi├í, shirtType, sß║»p xß║┐p v├á validation errors ─æß╗üu PASS. Admin Product API ─æ├ú ─æ╞░ß╗úc triß╗ân khai.
- P3.1 persistent image storage v├á P3.2 BackendΓÇôAI Service embedding integration ─æ├ú ─æ╞░ß╗úc triß╗ân khai. Backend gß╗ìi AI Service th├ánh c├┤ng; `/api/ai/health` x├íc nhß║¡n kß║┐t nß╗æi Backend ΓåÆ AI Service. AI Service kh├┤ng truy cß║¡p Database.
- P3.3.1 ─æ├ú ─æ├ính gi├í CLIP tr├¬n tß║¡p ß║únh thß╗¡ nghiß╗çm nhß╗Å. ─Éiß╗âm t╞░╞íng ─æß╗ông giß╗»a mß╗Öt sß╗æ nh├│m ß║únh c├▓n chß╗ông lß║Ñn; ch╞░a chß╗æt threshold ch├¡nh thß╗⌐c, cß║ºn tiß║┐p tß╗Ñc ─æ├ính gi├í khi c├│ dß╗» liß╗çu ph├╣ hß╗úp h╞ín.
- P3.3.2 Product Image embedding lifecycle core ─æ├ú c├│ c╞í chß║┐ reserve/process/complete/fail/retry v├á startup recovery; hiß╗çn giß║ú ─æß╗ïnh chß╗ë chß║íy mß╗Öt Backend instance, ch╞░a c├│ distributed worker lease.
- P3.4 Admin Product Image API ─æ├ú ho├án tß║Ñt c├íc luß╗ông list images, embedding history, upload ß║únh mß╗¢i, tß║ío embedding, thay ß║únh, ─æß╗òi ß║únh primary v├á x├│a ß║únh phß╗Ñ. HTTP E2E thß╗▒c hiß╗çn bß║▒ng Thunder Client; fixture test ─æ├ú ─æ╞░ß╗úc dß╗ìn sau kiß╗âm thß╗¡.
- Admin Product Stock/Status ─æ├ú ─æ╞░ß╗úc merge qua PR #11: ─æiß╗üu chß╗ënh stock v├á ghi InventoryAdjustment trong transaction; cß║¡p nhß║¡t trß║íng th├íi Product/Variant c├│ kh├│a v├á kiß╗âm tra phß╗Ñ thuß╗Öc. C├íc kiß╗âm thß╗¡ ng╞░ß╗¥i d├╣ng ─æ├ú chß║íy tr╞░ß╗¢c ─æ├│: `npm run test:admin-product` 4/4 v├á CSRF 4/4 PASS.
- Admin Inventory Read APIs ─æ├ú triß╗ân khai `GET /api/v1/admin/inventory` v├á `GET /api/v1/admin/inventory/adjustments` theo API Design ┬º19.9. Danh s├ích hß╗ù trß╗ú ph├ón trang, keyword, Product/size/status, low-stock/out-of-stock v├á trß║ú global `lowStockThreshold`; lß╗ïch sß╗¡ chß╗ë trß║ú field c├│ trong Data Model, k├¿m th├┤ng tin Product/Variant ─æß╗â hiß╗ân thß╗ï. GET routes nß║▒m sau Admin authentication/authorization; kh├┤ng thay ─æß╗òi schema/migration.
- `npm run test:admin-inventory` ─æ├ú chß║íy tr├¬n Dev DB qua Development Guard v├á PASS 4/4 tests (21/12/2026): 3 validation tests v├á 1 HTTP E2E bao gß╗ôm Guest 401, Customer 403, Admin 200, lß╗ìc tß╗ôn kho, biß║┐n thß╗â INACTIVE, lß╗ïch sß╗¡ ─æiß╗üu chß╗ënh, validation v├á cleanup. Hai lß╗ùi ban ─æß║ºu vß╗ü boolean query mß║╖c ─æß╗ïnh v├á dß╗» liß╗çu test bß╗ï ph├ón trang ─æ├ú ─æ╞░ß╗úc sß╗¡a; kß║┐t quß║ú cuß╗æi c├╣ng 4 PASS, 0 FAIL.
- Hai migration mß╗¢i ─æ├ú ─æ╞░ß╗úc ├íp dß╗Ñng tr├¬n Dev DB: `20261219092000_connect_pg_simple_sessions` v├á `20261219093000_product_image_pending_primary`. Prisma Client v7.10.1 ─æ├ú generate; `npm run prisma:dev:validate` v├á `npm run prisma:dev:status` ─æß╗üu PASS; 6 migrations ß╗ƒ trß║íng th├íi up to date.
- Bß╗Ö kiß╗âm thß╗¡ P3.4 ─æ├ú x├íc nhß║¡n 48 checks PASS, 0 FAIL: image validation 8, AI embedding client 3, image storage 14, lifecycle 10, repository 4 v├á lifecycle integration 9. ─É├óy l├á kß║┐t quß║ú cß╗ºa c├íc test suite P3.4, kh├┤ng ─æß╗ông ngh─⌐a to├án bß╗Ö Backend ─æ├ú ─æ╞░ß╗úc kiß╗âm thß╗¡ ho├án chß╗ënh.

**Phß║ím vi ch╞░a ho├án th├ánh:**
- C├íc luß╗ông Customer LOCKED, ─æß╗òi mß║¡t khß║⌐u, Admin Profile/AuditLog, ─æ─âng nhß║¡p Admin thß╗⌐ hai thu hß╗ôi Session tr╞░ß╗¢c v├á hai request ─æ─âng nhß║¡p Admin thß╗▒c sß╗▒ ─æß╗ông thß╗¥i ─æ├ú ─æ╞░ß╗úc kiß╗âm tra trong Auth HTTP E2E. Hai request concurrent ─æß╗üu trß║ú ─æ─âng nhß║¡p th├ánh c├┤ng, sau ─æ├│ x├íc nhß║¡n ─æ├║ng mß╗Öt session c├▓n hiß╗çu lß╗▒c v├á session c├▓n lß║íi bß╗ï thu hß╗ôi.
- Kiß╗âm thß╗¡ hai request ─æ─âng nhß║¡p Admin thß╗▒c sß╗▒ ─æß╗ông thß╗¥i ─æ├ú ─æ╞░ß╗úc x├íc nhß║¡n trong Auth HTTP E2E. C├íc kiß╗âm thß╗¡ t├¡ch hß╗úp/bß║úo mß║¡t/concurrency xuy├¬n to├án bß╗Ö FrontendΓÇôBackendΓÇôAI vß║½n thuß╗Öc Giai ─æoß║ín 7; kh├┤ng phß║úi khoß║úng trß╗æng cß╗ºa ri├¬ng Backend Giai ─æoß║ín 4.
- C├íc module Inventory, Order, COD, Coupon, Customer Management, Dashboard, Notification v├á AuditLog ─æ├ú ─æ╞░ß╗úc triß╗ân khai v├á c├│ HTTP E2E/validation coverage trong Full Regression 145/145. Kiß╗âm thß╗¡ chuy├¬n s├óu xuy├¬n FrontendΓÇôBackendΓÇôAI v├á kiß╗âm thß╗¡ bß║úo mß║¡t/concurrency to├án hß╗ç thß╗æng ─æ╞░ß╗úc tiß║┐p tß╗Ñc ß╗ƒ Giai ─æoß║ín 7.
- Giai ─æoß║ín 5 ΓÇô Frontend ─æ├ú khß╗ƒi ─æß╗Öng ─æß╗Öc lß║¡p; phß║ºn Admin Login/Product Workspace ─æ╞░ß╗úc theo d├╡i ß╗ƒ Giai ─æoß║ín 5 v├á kh├┤ng l├ám thay ─æß╗òi phß║ím vi nghiß╗çm thu Backend Giai ─æoß║ín 4. Giai ─æoß║ín 6 c├│ mß╗Öt phß║ºn nß╗ün tß║úng AI (CLIP, embedding v├á lifecycle) ─æ╞░ß╗úc triß╗ân khai song song trong Giai ─æoß║ín 4; chß║Ñt l╞░ß╗úng threshold v├á kiß╗âm thß╗¡ AI tß╗òng thß╗â vß║½n cß║ºn tiß║┐p tß╗Ñc.
- Ch╞░a ho├án th├ánh kiß╗âm thß╗¡ t├¡ch hß╗úp, kiß╗âm thß╗¡ bß║úo mß║¡t v├á kiß╗âm thß╗¡ concurrency to├án hß╗ç thß╗æng.

**─Éß╗ïnh h╞░ß╗¢ng thß╗▒c hiß╗çn tiß║┐p theo:**
- Duy tr├¼ Catalog v├á Auth regression tests khi ph├ít triß╗ân c├íc module phß╗Ñ thuß╗Öc; kh├┤ng cß║ºn chß║íy lß║íi chß╗ë ─æß╗â x├íc nhß║¡n c├íc kß║┐t quß║ú ─æ├ú PASS.
- Tiß║┐p tß╗Ñc triß╗ân khai c├íc module Backend c├▓n lß║íi theo thß╗⌐ tß╗▒ v├á checkpoint cß╗ºa dß╗▒ ├ín; kh├┤ng mß╗ƒ rß╗Öng hoß║╖c thay ─æß╗òi c├íc quy tß║»c nghiß╗çp vß╗Ñ ─æ├ú thß╗æng nhß║Ñt.
- Kh├┤ng tß╗▒ ├╜ mß╗ƒ rß╗Öng 11 chß╗⌐c n─âng Product Management hoß║╖c thay ─æß╗òi quy tß║»c nghiß╗çp vß╗Ñ ─æ├ú chß╗æt. Nß║┐u API Design hoß║╖c Schema c├│ ─æiß╗âm ch╞░a ─æß╗º r├╡, n├¬u vß║Ñn ─æß╗ü v├á ─æß╗ü xuß║Ñt tr╞░ß╗¢c khi sß╗¡a.
- Bß╗ò sung kiß╗âm thß╗¡ hai request ─æ─âng nhß║¡p Admin ─æß╗ông thß╗¥i trong kß║┐ hoß║ích kiß╗âm thß╗¡ Auth/integration; kh├┤ng ─æ├ính dß║Ñu PASS tr╞░ß╗¢c khi thß╗▒c thi.
- Tiß║┐p tß╗Ñc kiß╗âm thß╗¡ theo tß╗½ng module sau khi triß╗ân khai, kh├┤ng cß║ºn chß║╖n tiß║┐n ─æß╗Ö ph├ít triß╗ân chß╗ë v├¼ c├íc kiß╗âm thß╗¡ chuy├¬n s├óu Auth c├▓n lß║íi.

**─Éß║ºu ra dß╗▒ kiß║┐n:** Backend REST API ─æ├íp ß╗⌐ng Functional Requirements v├á Use Case ─æ├ú thß╗æng nhß║Ñt.

### Giai ─æoß║ín 5 ΓÇô Ph├ít triß╗ân Frontend

**─Éß╗ïnh h╞░ß╗¢ng thß╗▒c hiß╗çn:**
- X├óy dß╗▒ng giao diß╗çn React + Vite + Bootstrap 5 theo thiß║┐t kß║┐ UI ─æ├ú duyß╗çt.
- Ph├ít triß╗ân c├íc trang c├┤ng khai, x├íc thß╗▒c, Customer v├á Admin.
- T├¡ch hß╗úp Frontend vß╗¢i Backend REST API.
- Xß╗¡ l├╜ trß║íng th├íi loading, empty, validation, lß╗ùi API v├á th├┤ng b├ío.
- Bß║úo ─æß║úm giao diß╗çn ph├╣ hß╗úp vß╗¢i luß╗ông nghiß╗çp vß╗Ñ v├á quyß╗ün cß╗ºa tß╗½ng vai tr├▓.

**─Éß║ºu ra dß╗▒ kiß║┐n:** Giao diß╗çn website c├│ thß╗â sß╗¡ dß╗Ñng v├á t├¡ch hß╗úp vß╗¢i Backend.

### Giai ─æoß║ín 6 ΓÇô Ph├ít triß╗ân dß╗ïch vß╗Ñ AI

**Trß║íng th├íi:** Mß╗Öt phß║ºn nß╗ün tß║úng AI ─æ├ú ─æ╞░ß╗úc triß╗ân khai song song trong Giai ─æoß║ín 4, gß╗ôm CLIP embedding API, Backend integration v├á Product Image embedding lifecycle. Viß╗çc ─æ├ính gi├í chß║Ñt l╞░ß╗úng t├¼m kiß║┐m, chß╗æt threshold v├á kiß╗âm thß╗¡ AI tß╗òng thß╗â vß║½n tiß║┐p tß╗Ñc ß╗ƒ c├íc giai ─æoß║ín sau.

**─Éß╗ïnh h╞░ß╗¢ng thß╗▒c hiß╗çn:**
- X├óy dß╗▒ng AI Service bß║▒ng Python + FastAPI.
- T├¡ch hß╗úp CLIP pretrained ─æß╗â tß║ío embedding ß║únh.
- T├¡ch hß╗úp xß╗¡ l├╜ vector v├á t├¼m kiß║┐m t╞░╞íng ─æß╗ông th├┤ng qua luß╗ông Backend ─æ├ú thiß║┐t kß║┐.
- Hß╗ù trß╗ú JPG/JPEG/PNG, upload ß║únh v├á chß╗Ñp ß║únh trß╗▒c tiß║┐p tß╗½ thiß║┐t bß╗ï khi ─æ╞░ß╗úc hß╗ù trß╗ú.
- Xß╗¡ l├╜ timeout, giß╗¢i hß║ín t├íc vß╗Ñ ─æß╗ông thß╗¥i, lß╗ùi embedding v├á c╞í chß║┐ Admin retry theo quy tß║»c ─æ├ú chß╗æt.

**─Éß║ºu ra dß╗▒ kiß║┐n:** AI Service hoß║ít ─æß╗Öng ─æß╗Öc lß║¡p v├á giao tiß║┐p vß╗¢i Backend theo hß╗úp ─æß╗ông API.

### Giai ─æoß║ín 7 ΓÇô T├¡ch hß╗úp v├á kiß╗âm thß╗¡

**─Éß╗ïnh h╞░ß╗¢ng thß╗▒c hiß╗çn:**
- T├¡ch hß╗úp Frontend, Backend, Database v├á AI Service.
- Kiß╗âm thß╗¡ chß╗⌐c n─âng theo Acceptance Criteria.
- Kiß╗âm thß╗¡ luß╗ông nghiß╗çp vß╗Ñ xuy├¬n suß╗æt, ph├ón quyß╗ün v├á bß║úo mß║¡t.
- Kiß╗âm thß╗¡ transaction, tß╗ôn kho ─æß╗ông thß╗¥i, tß║ío Order, Coupon v├á idempotency.
- Kiß╗âm thß╗¡ AI Visual Search, timeout v├á xß╗¡ l├╜ lß╗ùi.
- Kiß╗âm thß╗¡ hiß╗çu n─âng, tß║úi v├á khß║ú n─âng t╞░╞íng th├¡ch theo NFR.
- Sß╗¡a lß╗ùi v├á r├á so├ít hß╗ôi quy tr╞░ß╗¢c khi nghiß╗çm thu.

**─Éß║ºu ra dß╗▒ kiß║┐n:** Hß╗ç thß╗æng t├¡ch hß╗úp ho├án chß╗ënh, c├│ kß║┐t quß║ú kiß╗âm thß╗¡ v├á ─æ├íp ß╗⌐ng ti├¬u ch├¡ nghiß╗çm thu MVP.

### Giai ─æoß║ín 8 ΓÇô Triß╗ân khai v├á ho├án thiß╗çn t├ái liß╗çu

**─Éß╗ïnh h╞░ß╗¢ng thß╗▒c hiß╗çn:**
- Chuß║⌐n bß╗ï m├┤i tr╞░ß╗¥ng triß╗ân khai ph├╣ hß╗úp vß╗¢i phß║ím vi ─æß╗ô ├ín.
- Cß║Ñu h├¼nh biß║┐n m├┤i tr╞░ß╗¥ng, Database, Backend, Frontend v├á AI Service.
- Kiß╗âm tra quy tr├¼nh khß╗ƒi chß║íy, cß║Ñu h├¼nh v├á sao l╞░u/kh├┤i phß╗Ñc cß║ºn thiß║┐t.
- Ho├án thiß╗çn h╞░ß╗¢ng dß║½n c├ái ─æß║╖t, sß╗¡ dß╗Ñng v├á quß║ún trß╗ï.
- Ho├án thiß╗çn b├ío c├ío, t├ái liß╗çu kß╗╣ thuß║¡t, h├¼nh ß║únh minh hß╗ìa v├á nß╗Öi dung tr├¼nh diß╗àn.
- R├á so├ít phi├¬n bß║ún b├án giao v├á x├íc nhß║¡n phß║ím vi MVP.

**─Éß║ºu ra dß╗▒ kiß║┐n:** Phi├¬n bß║ún MVP c├│ thß╗â triß╗ân khai, tr├¼nh diß╗àn v├á b├án giao c├╣ng bß╗Ö t├ái liß╗çu dß╗▒ ├ín.

## 6. C├íc quy tß║»c nghiß╗çp vß╗Ñ ─æ├ú thß╗æng nhß║Ñt
| M├ú | Quy tß║»c |
|---|---|
| ASM-01 | Hß╗ç thß╗æng chß╗ë phß╗Ñc vß╗Ñ mß╗Öt cß╗¡a h├áng duy nhß║Ñt. |
| ASM-02 | Kh├ích h├áng phß║úi ─æ─âng nhß║¡p tr╞░ß╗¢c khi ─æß║╖t h├áng. |
| ASM-03 | Quy tr├¼nh giao h├áng chß╗ë m├┤ phß╗Ång ─æß╗â phß╗Ñc vß╗Ñ tr├¼nh diß╗àn. |
| ASM-04 | C├íc k├¡ch th╞░ß╗¢c cß╗ºa c├╣ng mß╗Öt sß║ún phß║⌐m sß╗¡ dß╗Ñng chung mß╗Öt mß╗⌐c gi├í. |
| ASM-05 | Ph├¡ vß║¡n chuyß╗ân l├á khoß║ún ph├¡ cß╗æ ─æß╗ïnh do Admin cß║Ñu h├¼nh. |
| ASM-06 | T├ái khoß║ún Admin ban ─æß║ºu ─æ╞░ß╗úc tß║ío thß╗º c├┤ng khi thiß║┐t lß║¡p hß╗ç thß╗æng. |
| ASM-07 | Guest ─æ╞░ß╗úc th├¬m sß║ún phß║⌐m v├áo giß╗Å h├áng v├á l╞░u tß║ím bß║▒ng localStorage. |
| ASM-08 | Khi Guest ─æ─âng nhß║¡p hoß║╖c ─æ─âng k├╜, giß╗Å h├áng tß║ím ─æ╞░ß╗úc ─æß╗ông bß╗Ö vß╗¢i giß╗Å h├áng Customer. |
| ASM-09 | M├ú sß║ún phß║⌐m do hß╗ç thß╗æng tß╗▒ ─æß╗Öng sinh, duy nhß║Ñt v├á kh├┤ng cho ph├⌐p Admin chß╗ënh sß╗¡a. |

C├íc quy tß║»c nghiß╗çp vß╗Ñ Step 1.7 vß╗ü Cart, ─æß╗ông bß╗Ö Guest Cart, Checkout, ORDER-40, Order lifecycle, Inventory, COD v├á Coupon ─æ├ú ─æ╞░ß╗úc ph├ón t├¡ch; nß╗Öi dung ─æ╞░ß╗úc tß╗òng hß╗úp tß║íi requirements.md, y├¬u cß║ºu chß╗⌐c n─âng tß║íi functional-requirements.md v├á ti├¬u ch├¡ nghiß╗çm thu tß║íi acceptance-criteria.md.

## 7. C├íc quyß║┐t ─æß╗ïnh ─æ├ú chß╗æt
### Step 1.2 ΓÇô Actor, Role v├á quyß╗ün
- C├│ 3 Actors: Guest, Customer v├á Admin.
- Chß╗ë c├│ 2 Roles trong database: Admin v├á Customer.
- T├ái khoß║ún Admin ban ─æß║ºu ─æ╞░ß╗úc tß║ío thß╗º c├┤ng.
- Kh├┤ng cho ph├⌐p ─æ─âng k├╜ c├┤ng khai vß╗¢i quyß╗ün Admin.
- Guest ─æ╞░ß╗úc th├¬m sß║ún phß║⌐m v├áo giß╗Å h├áng bß║▒ng localStorage.
- Khi ─æ─âng nhß║¡p/─æ─âng k├╜, giß╗Å Guest ─æ╞░ß╗úc ─æß╗ông bß╗Ö vß╗¢i giß╗Å Customer.
- Phß║úi ─æ─âng nhß║¡p tr╞░ß╗¢c khi ho├án tß║Ñt ─æß║╖t h├áng.
- Backend x├íc minh quyß╗ün truy cß║¡p, sß║ún phß║⌐m, biß║┐n thß╗â, gi├í v├á tß╗ôn kho.

### Step 1.3 ΓÇô Tß╗òng quan module
- C├│ 10 module nghiß╗çp vß╗Ñ ch├¡nh.
- Backend d├╣ng Modular Monolith vß╗¢i Node.js + Express.js.
- AI Service d├╣ng Python + FastAPI v├á triß╗ân khai ri├¬ng.
- Kh├┤ng t├ích 10 module th├ánh 10 ß╗⌐ng dß╗Ñng Backend ─æß╗Öc lß║¡p.
- T├¼m kiß║┐m th╞░ß╗¥ng theo t├¬n sß║ún phß║⌐m, ─æß╗Öi b├│ng, m├╣a giß║úi, danh mß╗Ñc; bß╗Ö lß╗ìc gß╗ôm danh mß╗Ñc, ─æß╗Öi b├│ng, m├╣a giß║úi, loß║íi ├ío, size v├á khoß║úng gi├í.
- AI Visual Search t├¼m sß║ún phß║⌐m c├│ h├¼nh ß║únh t╞░╞íng ─æß╗ông; kh├┤ng c├│ chatbot hoß║╖c voice search trong MVP.
- Dashboard gß╗ôm 6 nh├│m: tß╗òng doanh thu, tß╗òng sß╗æ ─æ╞ín, ─æ╞ín theo trß║íng th├íi, sß║ún phß║⌐m b├ín chß║íy, tß╗ôn kho thß║Ñp, doanh thu theo thß╗¥i gian.
- Th├ánh vi├¬n 1 phß╗Ñ tr├ích Authentication & User; Th├ánh vi├¬n 2 phß╗Ñ tr├ích Catalog, Product, Inventory; Th├ánh vi├¬n 3 phß╗Ñ tr├ích Cart, Order/COD, Coupon, Dashboard, AI; Customer Management do Th├ánh vi├¬n 1 v├á 3 phß╗æi hß╗úp.

### Step 1.4 ΓÇô Ph├ón t├¡ch Admin
- Category, Team v├á Season ─æang ─æ╞░ß╗úc sß╗¡ dß╗Ñng kh├┤ng ─æ╞░ß╗úc x├│a cß╗⌐ng; Admin c├│ thß╗â ngß╗½ng sß╗¡ dß╗Ñng.
- Ng╞░ß╗íng cß║únh b├ío tß╗ôn kho mß║╖c ─æß╗ïnh: Γëñ 5 sß║ún phß║⌐m cho mß╗ùi biß║┐n thß╗â k├¡ch th╞░ß╗¢c; Admin c├│ thß╗â thay ─æß╗òi.
- Admin chß╗ë cß║¡p nhß║¡t trß║íng th├íi ─æ╞ín theo luß╗ông hß╗úp lß╗ç.
- COD c├│ hai trß║íng th├íi thanh to├ín: Ch╞░a thanh to├ín v├á ─É├ú thanh to├ín.
- Admin c├│ thß╗â kh├│a/mß╗ƒ kh├│a t├ái khoß║ún Customer theo ─æiß╗üu kiß╗çn ─æ├ú thß╗æng nhß║Ñt; Customer bß╗ï kh├│a kh├┤ng thß╗â ─æ─âng nhß║¡p hoß║╖c quß║ún l├╜ t├ái khoß║ún, nh╞░ng dß╗» liß╗çu/giß╗Å h├áng ─æ╞░ß╗úc giß╗» v├á c├íc ─æ╞ín ─æ├ú tß║ío vß║½n ─æ╞░ß╗úc Admin xß╗¡ l├╜.
- Kh├┤ng chuyß╗ân ─æ╞ín ─æ├ú giao (Delivered) trß╗ƒ lß║íi trß║íng th├íi ─æang xß╗¡ l├╜.
- Admin c├│ thß╗â cß║¡p nhß║¡t ph├¡ vß║¡n chuyß╗ân; ─æ╞ín c┼⌐ giß╗» ph├¡ ─æ├ú l╞░u tß║íi thß╗¥i ─æiß╗âm tß║ío ─æ╞ín.

### CUS-01 ΓÇô Quß║ún l├╜ t├ái khoß║ún Customer
- ─É─âng k├╜ th├ánh c├┤ng tß╗▒ ─æß╗Öng ─æ─âng nhß║¡p.
- Kh├┤ng hß╗ù trß╗ú qu├¬n/kh├┤i phß╗Ñc mß║¡t khß║⌐u trong MVP.
- Email ─æ─âng nhß║¡p kh├┤ng thay ─æß╗òi trong MVP.
- Sß╗æ ─æiß╗çn thoß║íi kh├┤ng bß║»t buß╗Öc trong hß╗ô s╞í c├í nh├ón.
- Kh├┤ng hß╗ù trß╗ú ß║únh ─æß║íi diß╗çn Customer.
- ─Éß╗òi mß║¡t khß║⌐u y├¬u cß║ºu x├íc minh mß║¡t khß║⌐u hiß╗çn tß║íi.
- Sau khi ─æß╗òi mß║¡t khß║⌐u, hß╗ºy session kh├íc v├á giß╗» session hiß╗çn tß║íi.
- Hß╗ì t├¬n bß║»t buß╗Öc khi ─æ─âng k├╜.
- Mß║¡t khß║⌐u tß╗æi thiß╗âu 8 k├╜ tß╗▒, c├│ ├¡t nhß║Ñt mß╗Öt chß╗» c├íi v├á mß╗Öt chß╗» sß╗æ.
- Admin kh├┤ng c├│ chß╗⌐c n─âng ─æß║╖t lß║íi mß║¡t khß║⌐u Customer, chß╗ënh sß╗¡a hß╗ô s╞í hoß║╖c x├│a t├ái khoß║ún Customer.
- Customer ─æ╞░ß╗úc tß╗▒ y├¬u cß║ºu x├│a t├ái khoß║ún khi x├íc minh mß║¡t khß║⌐u hiß╗çn tß║íi v├á kh├┤ng c├│ ─æ╞ín Pending Confirmation, Confirmed hoß║╖c Shipping; dß╗» liß╗çu lß╗ïch sß╗¡ ─æ╞ín h├áng v├á dß╗» liß╗çu li├¬n quan bß╗ï x├│a theo transaction, c├▓n sß╗æ liß╗çu kinh doanh tß╗òng hß╗úp kh├┤ng ─æß╗ïnh danh ─æ╞░ß╗úc giß╗» lß║íi.
- Hß╗ô s╞í c├í nh├ón v├á ─æß╗ïa chß╗ë giao h├áng chi tiß║┐t thuß╗Öc CUS-02.

### CUS-02 ΓÇô Quß║ún l├╜ hß╗ô s╞í c├í nh├ón v├á ─æß╗ïa chß╗ë giao h├áng
**Phß║ím vi chß╗⌐c n─âng:**
- Xem hß╗ô s╞í c├í nh├ón.
- Cß║¡p nhß║¡t hß╗ô s╞í c├í nh├ón.
- Xem danh s├ích ─æß╗ïa chß╗ë giao h├áng.
- Th├¬m ─æß╗ïa chß╗ë giao h├áng.
- Chß╗ënh sß╗¡a ─æß╗ïa chß╗ë giao h├áng.
- X├│a ─æß╗ïa chß╗ë giao h├áng.
- Thiß║┐t lß║¡p ─æß╗ïa chß╗ë giao h├áng mß║╖c ─æß╗ïnh.


### Step 1.7 ΓÇô Cart, Checkout, Order, Inventory, COD v├á Coupon
- Customer Cart l╞░u ß╗ƒ Backend; Guest Cart l╞░u localStorage v├á ─æß╗ông bß╗Ö idempotent sau ─æ─âng nhß║¡p/─æ─âng k├╜.
- Cart kh├┤ng giß╗» chß╗ù tß╗ôn kho; chß╗ë x├│a Cart Line thuß╗Öc Order tß║ío th├ánh c├┤ng.
- Khi Customer nhß║Ñn ΓÇ£─Éß║╖t h├ángΓÇ¥, Frontend tß║ío Request tß╗½ bß╗Ö dß╗» liß╗çu ─æ├ú x├íc nhß║¡n v├á giß╗» nguy├¬n Request trong suß╗æt qu├í tr├¼nh gß╗¡i/xß╗¡ l├╜. Backend vß║½n ─æß╗æi chiß║┐u gi├í, ph├¡ vß║¡n chuyß╗ân v├á Coupon tß║íi thß╗¥i ─æiß╗âm tiß║┐p nhß║¡n; nß║┐u kh├┤ng hß╗úp lß╗ç th├¼ tß╗½ chß╗æi to├án bß╗Ö Request v├á giß╗» Cart. Sau khi Order tß║ío th├ánh c├┤ng, dß╗» liß╗çu snapshot cß╗ºa Order kh├┤ng bß╗ï thay ─æß╗òi bß╗ƒi cß║¡p nhß║¡t sau ─æ├│.
- Backend vß║½n kiß╗âm tra tß╗ôn kho thß╗▒c tß║┐ v├á giß╗¢i hß║ín Coupon trong transaction. Nß║┐u kh├┤ng ─æß╗º ─æiß╗üu kiß╗çn, tß╗½ chß╗æi to├án bß╗Ö Request, kh├┤ng tß║ío Order mß╗Öt phß║ºn, kh├┤ng tß╗▒ ─æß╗òi tß╗òng tiß╗ün v├á giß╗» Cart.
- Tß║ío Order, trß╗½ tß╗ôn kho v├á ghi nhß║¡n l╞░ß╗út Coupon phß║úi nguy├¬n tß╗¡; Request ─æß║╖t h├áng d├╣ng Idempotency Key.
- Order l╞░u snapshot sß║ún phß║⌐m, Variant, Quantity, gi├í, ph├¡ ship, Coupon/Discount v├á th├┤ng tin giao h├áng.
- Luß╗ông Order: Pending Confirmation ΓåÆ Confirmed/Rejected/Cancelled; Confirmed ΓåÆ Shipping ΓåÆ Delivered. Admin c├│ 24 giß╗¥ xß╗¡ l├╜; qu├í hß║ín kh├┤ng tß╗▒ ─æß╗Öng hß╗ºy/tß╗½ chß╗æi.
- COD bß║»t ─æß║ºu Unpaid; Admin chß╗ë x├íc nhß║¡n ─æ├ú thu tiß╗ün khi Order Delivered v├á Unpaid, kh├┤ng nhß║¡p sß╗æ tiß╗ün; hß╗ç thß╗æng tß╗▒ ghi nhß║¡n theo tß╗òng tiß╗ün COD trong snapshot Order.
- Coupon tß╗æi ─æa mß╗Öt m├ú/Order; l╞░ß╗út sß╗¡ dß╗Ñng kiß╗âm so├ít trong transaction v├á kh├┤i phß╗Ñc ─æ├║ng mß╗Öt lß║ºn khi hß╗ºy/tß╗½ chß╗æi.
- Chi tiß║┐t CART-01..19, SYNC-01..09, PRICE-01..10, ORDER-01..40, INV-01..12, COD-01..06 v├á COUPON-01..20 ─æ╞░ß╗úc l╞░u tß║íi docs/requirements.md.

### Step 1.6 ΓÇô Quß║ún l├╜ sß║ún phß║⌐m
- C├│ 11 chß╗⌐c n─âng quß║ún l├╜ sß║ún phß║⌐m ─æ├ú ─æ╞░ß╗úc ph├ón t├¡ch v├á thß╗æng nhß║Ñt.
- M├ú sß║ún phß║⌐m tß╗▒ ─æß╗Öng sinh, duy nhß║Ñt v├á kh├┤ng thß╗â chß╗ënh sß╗¡a thß╗º c├┤ng.
- Gi├í sß║ún phß║⌐m ├íp dß╗Ñng chung cho tß║Ñt cß║ú k├¡ch th╞░ß╗¢c.
- Kh├┤ng x├│a sß║ún phß║⌐m ─æ├ú ph├ít sinh trong ─æ╞ín h├áng.
- Sß║ún phß║⌐m sao ch├⌐p c├│ tß╗ôn kho bß║▒ng 0 v├á mß║╖c ─æß╗ïnh ß╗ƒ trß║íng th├íi INACTIVE (ß║¿n).
- Sao ch├⌐p nhiß╗üu sß║ún phß║⌐m cho ph├⌐p xß╗¡ l├╜ c├íc sß║ún phß║⌐m hß╗úp lß╗ç ngay cß║ú khi c├│ sß║ún phß║⌐m kh├┤ng thß╗â sao ch├⌐p.
- Import hß╗ù trß╗ú .xlsx, .json v├á .xml.
- Import kiß╗âm tra ─æß╗Öc lß║¡p tß╗½ng bß║ún ghi; bß║ún ghi hß╗úp lß╗ç ─æ╞░ß╗úc l╞░u, bß║ún ghi lß╗ùi ─æ╞░ß╗úc b├ío c├ío ri├¬ng.
- Sß║ún phß║⌐m Import c├│ m├ú tß╗▒ sinh v├á tß╗ôn kho ban ─æß║ºu bß║▒ng 0.
- Admin ─æ╞░ß╗úc t├╣y chß╗ënh ß║⌐n/hiß╗çn cß╗Öt bß║úng, kh├┤i phß╗Ñc cß║Ñu h├¼nh mß║╖c ─æß╗ïnh v├á l╞░u cß║Ñu h├¼nh.
- Hß╗ç thß╗æng hß╗ù trß╗ú c├íc ph├¡m tß║»t CRUD ─æ├ú thß╗æng nhß║Ñt, chß╗ë hoß║ít ─æß╗Öng tß║íi trang quß║ún l├╜ sß║ún phß║⌐m v├á kh├┤ng k├¡ch hoß║ít khi nhß║¡p liß╗çu.
Chi tiß║┐t tß╗½ng chß╗⌐c n─âng v├á ph├¡m tß║»t ─æ╞░ß╗úc quß║ún l├╜ tß║íi functional-requirements.md, use-case.md v├á acceptance-criteria.md.

**C├íc quy tß║»c nghiß╗çp vß╗Ñ ─æ├ú thß╗æng nhß║Ñt:**
- Mß╗ùi Customer ─æ╞░ß╗úc l╞░u tß╗æi ─æa 5 ─æß╗ïa chß╗ë giao h├áng.
- Mß╗ùi Customer c├│ tß╗æi ─æa mß╗Öt ─æß╗ïa chß╗ë mß║╖c ─æß╗ïnh.
- ─Éß╗ïa chß╗ë ─æß║ºu ti├¬n ─æ╞░ß╗úc th├¬m tß╗▒ ─æß╗Öng trß╗ƒ th├ánh ─æß╗ïa chß╗ë mß║╖c ─æß╗ïnh.
- Khi th├¬m ─æß╗ïa chß╗ë tiß║┐p theo, Customer ─æ╞░ß╗úc lß╗▒a chß╗ìn ─æß║╖t ─æß╗ïa chß╗ë mß╗¢i l├ám mß║╖c ─æß╗ïnh.
- Danh s├ích ─æß╗ïa chß╗ë ─æ╞░ß╗úc sß║»p xß║┐p theo thß╗¥i gian tß║ío t─âng dß║ºn.
- Khi x├│a ─æß╗ïa chß╗ë mß║╖c ─æß╗ïnh v├á vß║½n c├▓n ─æß╗ïa chß╗ë kh├íc, hß╗ç thß╗æng chß╗ìn ─æß╗ïa chß╗ë ─æ╞░ß╗úc tß║ío sß╗¢m nhß║Ñt trong danh s├ích c├▓n lß║íi l├ám mß║╖c ─æß╗ïnh.
- Hß╗ô s╞í c├í nh├ón cho ph├⌐p bß╗Å trß╗æng sß╗æ ─æiß╗çn thoß║íi.
- Khi th├¬m ─æß╗ïa chß╗ë, t├¬n v├á sß╗æ ─æiß╗çn thoß║íi ng╞░ß╗¥i nhß║¡n l├á bß║»t buß╗Öc.
- Th├┤ng tin ng╞░ß╗¥i nhß║¡n mß║╖c ─æß╗ïnh lß║Ñy tß╗½ hß╗ô s╞í c├í nh├ón nß║┐u c├│, nh╞░ng Customer ─æ╞░ß╗úc ph├⌐p chß╗ënh sß╗¡a ri├¬ng cho tß╗½ng ─æß╗ïa chß╗ë.
- Sß╗æ ─æiß╗çn thoß║íi chß╗ë chß║Ñp nhß║¡n ─æß╗ïnh dß║íng sß╗æ ─æiß╗çn thoß║íi Viß╗çt Nam.
- Kh├┤ng cho ph├⌐p x├│a ─æß╗ïa chß╗ë ─æang ─æ╞░ß╗úc sß╗¡ dß╗Ñng trong ─æ╞ín h├áng ch╞░a ho├án tß║Ñt.
- Th├┤ng tin giao h├áng ─æ├ú ─æ╞░ß╗úc l╞░u trong ─æ╞ín h├áng kh├┤ng thay ─æß╗òi khi Customer chß╗ënh sß╗¡a hoß║╖c x├│a ─æß╗ïa chß╗ë sau ─æ├│.
- Customer chß╗ë ─æ╞░ß╗úc quß║ún l├╜ hß╗ô s╞í v├á ─æß╗ïa chß╗ë giao h├áng cß╗ºa ch├¡nh m├¼nh.

**Phß║ím vi ph├ón t├¡ch CUS-02:** Kh├┤ng bao gß╗ôm thiß║┐t kß║┐ database, API hoß║╖c triß╗ân khai code.

## 8. T├ái liß╗çu dß╗▒ ├ín
- `docs/requirements.md`
- `docs/functional-requirements.md`
- `docs/use-case.md`
- `docs/non-functional-requirements.md`
- `docs/acceptance-criteria.md`- `docs/design/architecture.md`
- `docs/design/erd-logic.md`
- `docs/design/data-model.md`
- `docs/design/api-design.md`
- `PROJECT_PROGRESS.md`

## 9. Nguy├¬n tß║»c thß╗▒c hiß╗çn
- Kh├┤ng bß║»t ─æß║ºu lß║¡p tr├¼nh tr╞░ß╗¢c khi ho├án th├ánh v├á ph├¬ duyß╗çt c├íc giai ─æoß║ín ph├ón t├¡ch/thiß║┐t kß║┐ t╞░╞íng ß╗⌐ng.
- Kh├┤ng tß╗▒ ├╜ thay ─æß╗òi kiß║┐n tr├║c hoß║╖c c├┤ng nghß╗ç ─æ├ú thß╗æng nhß║Ñt khi ch╞░a ─æ├ính gi├í ß║únh h╞░ß╗ƒng v├á ─æ╞░ß╗úc chß║Ñp thuß║¡n.
- Cß║ú 11 chß╗⌐c n─âng quß║ún l├╜ sß║ún phß║⌐m phß║úi hoß║ít ─æß╗Öng thß╗▒c tß║┐, kh├┤ng chß╗ë l├á giao diß╗çn minh hß╗ìa.
- Viß╗çc tß║ío ─æ╞ín h├áng v├á cß║¡p nhß║¡t tß╗ôn kho phß║úi ─æß║úm bß║úo t├¡nh nhß║Ñt qu├ín dß╗» liß╗çu.
- Chi tiß║┐t sß║ún phß║⌐m, k├¡ch th╞░ß╗¢c v├á gi├í b├ín tß║íi thß╗¥i ─æiß╗âm ─æß║╖t h├áng phß║úi ─æ╞░ß╗úc l╞░u lß║íi trong ─æ╞ín h├áng.
- AI Visual Product Search chß╗ë t├¼m sß║ún phß║⌐m c├│ h├¼nh ß║únh t╞░╞íng ─æß╗ông, kh├┤ng x├íc minh h├áng ch├¡nh h├úng.
- Mß╗ùi b╞░ß╗¢c phß║úi ─æ╞░ß╗úc r├á so├ít v├á x├íc nhß║¡n tr╞░ß╗¢c khi chuyß╗ân b╞░ß╗¢c tiß║┐p theo.

## 10. C├┤ng viß╗çc hiß╗çn tß║íi
- [x] Tß║ío th╞░ mß╗Ñc gß╗æc dß╗▒ ├ín v├á th╞░ mß╗Ñc `docs/`.
- [x] Ho├án th├ánh Step 1.1ΓÇô1.12 ΓÇô Ph├ón t├¡ch y├¬u cß║ºu hß╗ç thß╗æng v├á ─æß╗ông bß╗Ö t├ái liß╗çu.
- [x] Ho├án th├ánh Step 2.1 ΓÇô Thiß║┐t kß║┐ kiß║┐n tr├║c hß╗ç thß╗æng.
- [x] Ho├án th├ánh Step 2.3 ΓÇô Thiß║┐t kß║┐ ERD Logic.
- [x] Ho├án th├ánh Step 2.4 ΓÇô Thiß║┐t kß║┐ Physical ERD v├á Data Model.
- [x] Ho├án th├ánh Step 2.6 ΓÇô Thiß║┐t kß║┐ API; ─æß║╖c tß║ú ─æ├ú ─æ╞░ß╗úc r├á so├ít v├á merge v├áo `main`.
- [x] Ho├án th├ánh Giai ─æoß║ín 3.1 ΓÇô Kiß╗âm tra m├┤i tr╞░ß╗¥ng ph├ít triß╗ân.
- [x] Ho├án th├ánh Giai ─æoß║ín 3.2 ΓÇô Thiß║┐t kß║┐ cß║Ñu tr├║c th╞░ mß╗Ñc dß╗▒ ├ín.
- [x] Ho├án th├ánh Giai ─æoß║ín 3.3 ΓÇô Khß╗ƒi tß║ío Frontend React + Vite + Bootstrap 5.
- [x] Ho├án th├ánh Giai ─æoß║ín 3.4 ΓÇô Khß╗ƒi tß║ío Backend Node.js + Express.js.
- [x] Ho├án th├ánh Giai ─æoß║ín 3.5 ΓÇô Thiß║┐t lß║¡p PostgreSQL, pgvector v├á Prisma 7.
- [x] Ho├án th├ánh Giai ─æoß║ín 3.6 ΓÇô Khß╗ƒi tß║ío AI Service Python + FastAPI.
- [x] Ho├án th├ánh Giai ─æoß║ín 3.7 ΓÇô Kß║┐t nß╗æi Backend vß╗¢i AI Service.
- [x] Ho├án th├ánh Giai ─æoß║ín 3.8 ΓÇô ─Éß╗ông bß╗Ö cß║Ñu h├¼nh m├┤i tr╞░ß╗¥ng, README v├á Git.
- [x] Bß║»t ─æß║ºu Giai ─æoß║ín 4 ΓÇô Ph├ít triß╗ân Backend theo t├ái liß╗çu thiß║┐t kß║┐ ─æ├ú duyß╗çt.
- [x] Ho├án th├ánh phß║ºn nß╗ün tß║úng Step 4.1ΓÇô4.3 v├á triß╗ân khai Auth Module/Admin Profile ß╗ƒ Step 4.4.
- [x] Kiß╗âm thß╗¡ thß╗º c├┤ng c├íc luß╗ông Auth Customer c╞í bß║ún: ─æ─âng k├╜/tß╗▒ ─æß╗Öng ─æ─âng nhß║¡p, Session, ─æ─âng nhß║¡p, ─æ─âng xuß║Ñt, sai mß║¡t khß║⌐u v├á email kh├┤ng tß╗ôn tß║íi.
- [x] Ho├án thiß╗çn P3.4 Admin Product Image API: Prisma validate/generate, 6 migrations tr├¬n Dev DB, unit/integration tests v├á HTTP E2E ─æß╗üu PASS.
- [x] Triß╗ân khai Public Product API v├á Admin Product API; c├íc kiß╗âm tra thß╗º c├┤ng P1 Public Product API ─æ├ú PASS.
- [x] Ho├án th├ánh Catalog HTTP E2E: `npm run test:catalog` ΓÇô 17/17 tests PASS.
- [x] Ho├án th├ánh Auth HTTP E2E: `npm run test:auth` ΓÇô 9/9 tests PASS; merge PR #10 v├áo `main` (merge commit `0b14c34`).
- [x] Ho├án th├ánh Admin Product Stock/Status v├á merge PR #11 v├áo `main`.
- [x] Ho├án th├ánh Admin Inventory Read APIs; `npm run test:admin-inventory` ΓÇô 4/4 tests PASS tr├¬n Dev DB; chß╗¥ PR review/merge.
- [ ] Kiß╗âm thß╗¡ hai request ─æ─âng nhß║¡p Admin thß╗▒c sß╗▒ ─æß╗ông thß╗¥i v├á ho├án tß║Ñt kiß╗âm thß╗¡ t├¡ch hß╗úp/bß║úo mß║¡t/concurrency to├án hß╗ç thß╗æng.
## 11. Kß║┐t quß║ú r├á so├ít cuß╗æi Giai ─æoß║ín 1
- ─É├ú ─æß╗æi chiß║┐u ch├⌐o `requirements.md`, `functional-requirements.md`, `non-functional-requirements.md`, `use-case.md` v├á `acceptance-criteria.md`.
- ─É├ú sß╗¡a c├íc diß╗àn ─æß║ít ch╞░a ─æß╗ông bß╗Ö vß╗ü Request ─æß║╖t h├áng, kiß╗âm tra gi├í/ph├¡ vß║¡n chuyß╗ân tß║íi thß╗¥i ─æiß╗âm Backend tiß║┐p nhß║¡n v├á ─æiß╗üu chß╗ënh tß╗ôn kho.
- ─É├ú loß║íi bß╗Å c├íc c├óu/bullet tr├╣ng lß║╖p, cß║¡p nhß║¡t ghi ch├║ lß╗ùi thß╗¥i v├á ─æß╗ông bß╗Ö trß║íng th├íi tiß║┐n ─æß╗Ö.
- Kh├┤ng ph├ít hiß╗çn m├óu thuß║½n nghiß╗çp vß╗Ñ trß╗ìng yß║┐u c├▓n mß╗ƒ trong phß║ím vi Giai ─æoß║ín 1.
- Quy tß║»c t├¡nh chi tiß║┐t c├íc chß╗ë sß╗æ Dashboard ─æ╞░ß╗úc chuyß╗ân sang thiß║┐t kß║┐ Giai ─æoß║ín 2; ─æ├óy l├á nß╗Öi dung cß║ºn ─æß║╖c tß║ú tiß║┐p, kh├┤ng phß║úi lß╗ùi ─æß╗ông bß╗Ö cß╗ºa Giai ─æoß║ín 1.


## 12. Lß╗ïch sß╗¡ cß║¡p nhß║¡t Step 1.8 ΓÇô AI Visual Search (04/12/2026)

> C├íc mß╗Ñc 12ΓÇô15 l├á nhß║¡t k├╜ theo thß╗¥i ─æiß╗âm; trß║íng th├íi trong tß╗½ng mß╗Ñc phß║ún ├ính thß╗¥i ─æiß╗âm ghi nhß║¡n, kh├┤ng phß║úi trß║íng th├íi hiß╗çn tß║íi. Trß║íng th├íi hiß╗çn tß║íi xem mß╗Ñc 5.
- ─É├ú ho├án tß║Ñt r├á so├ít v├á thß╗æng nhß║Ñt phß║ím vi nghiß╗çp vß╗Ñ AI Visual Search: ─æß║ºu v├áo ß║únh, t├¼m kiß║┐m/kß║┐t quß║ú, rate limit, timeout, trß║íng th├íi UI, kiß║┐n tr├║c Backend ΓÇô AI Service.
- ─É├ú thß╗æng nhß║Ñt quß║ún l├╜ embedding theo tß╗½ng ProductImage; mß╗ƒ rß╗Öng UC-A05 ─æß╗â xem trß║íng th├íi, lß╗ìc, xem lß╗ïch sß╗¡, retry v├á nhß║¡n th├┤ng b├ío.
- M├┤ h├¼nh dß╗» liß╗çu AI ß╗ƒ mß╗⌐c y├¬u cß║ºu giß╗» 3 bß║úng: ProductImage, ProductImageEmbedding, EmbeddingHistory; kh├┤ng tß║ío EmbeddingTask, bß║úng phi├¬n bß║ún embedding hoß║╖c bß║úng thß╗æng k├¬ AI.
- ─É├ú thß╗æng nhß║Ñt AuditLog l├á nhß║¡t k├╜ quß║ún trß╗ï chung to├án website, t├ích biß╗çt EmbeddingHistory v├á ├íp dß╗Ñng phß║ím vi MVP ─æ├ú thu gß╗ìn.
- ─É├ú thß╗æng nhß║Ñt mß╗ùi sß║ún phß║⌐m chß╗ë c├│ mß╗Öt thao t├íc thay ß║únh ─æang xß╗¡ l├╜ tß║íi mß╗Öt thß╗¥i ─æiß╗âm; giß╗» embedding c┼⌐ ─æß║┐n khi embedding mß╗¢i th├ánh c├┤ng.
- T├ái liß╗çu y├¬u cß║ºu, y├¬u cß║ºu chß╗⌐c n─âng, Use Case v├á ti├¬u ch├¡ kiß╗âm tra s╞í bß╗Ö ─æ├ú ─æ╞░ß╗úc bß╗ò sung nß╗Öi dung Step 1.8. C├íc r├áng buß╗Öc NFR AI ─æ╞░ß╗úc giß╗» nguy├¬n v├á NFR tß╗òng thß╗â ─æ├ú ho├án th├ánh tß║íi Step 1.9.
- **Trß║íng th├íi tß║íi ng├áy 04/12/2026:** Ho├án th├ánh ph├ón t├¡ch nghiß╗çp vß╗Ñ Step 1.8 v├á ─æß╗ông bß╗Ö y├¬u cß║ºu nß╗ün tß║úng; c├íc b╞░ß╗¢c 1.10ΓÇô1.12 khi ─æ├│ ch╞░a ho├án tß║Ñt.
- **L╞░u ├╜ tß║íi thß╗¥i ─æiß╗âm ghi nhß║¡n:** UC-A17 ─æ├ú ─æ╞░ß╗úc x├íc ─æß╗ïnh l├á m├ú Use Case ch├¡nh thß╗⌐c; Use Case v├á Acceptance Criteria tiß║┐p tß╗Ñc ─æ╞░ß╗úc ho├án thiß╗çn ß╗ƒ c├íc b╞░ß╗¢c sau.


## 13. Cß║¡p nhß║¡t Step 1.9 ΓÇô Y├¬u cß║ºu phi chß╗⌐c n─âng (04/12/2026)
- ─É├ú thß╗æng nhß║Ñt 11 nh├│m NFR tß╗òng thß╗â: Performance, Load & Concurrency, Security, Data Integrity, Reliability, Compatibility, Usability, Maintainability & Testability, Backup & Recovery, Logging & Monitoring, Deployment & Configuration.
- C├│ 42 y├¬u cß║ºu NFR tß╗òng thß╗â mß╗¢i; tiß║┐p tß╗Ñc giß╗» c├íc y├¬u cß║ºu NFR Customer Account, AI Visual Search v├á AuditLog ─æ├ú thß╗æng nhß║Ñt tr╞░ß╗¢c ─æ├│.
- Mß╗Ñc ti├¬u tß║úi kiß╗âm thß╗¡ MVP: 20 ng╞░ß╗¥i d├╣ng ─æß╗ông thß╗¥i, 10 y├¬u cß║ºu th├┤ng th╞░ß╗¥ng ─æß╗ông thß╗¥i, 3 y├¬u cß║ºu tß║ío ─æ╞ín ─æß╗ông thß╗¥i v├á tß╗æi ─æa 2 t├íc vß╗Ñ AI Visual Search ─æß╗ông thß╗¥i.
- ─É├ú thß╗æng nhß║Ñt cho ph├⌐p Docker/Docker Compose ß╗ƒ mß╗⌐c c╞í bß║ún; kh├┤ng bß║»t buß╗Öc container h├│a to├án bß╗Ö hß╗ç thß╗æng.
- ─É├ú thß╗æng nhß║Ñt nguy├¬n tß║»c ─æo l╞░ß╗¥ng: chß╗ë ti├¬u ─æß╗ïnh l╞░ß╗úng ─æ╞░ß╗úc kiß╗âm thß╗¡ bß║▒ng sß╗æ liß╗çu; y├¬u cß║ºu ─æß╗ïnh t├¡nh ─æ╞░ß╗úc ─æ├ính gi├í bß║▒ng checklist hoß║╖c kiß╗âm tra t├ái liß╗çu.
- ─É├ú thß╗æng nhß║Ñt kh├┤ng bß╗ò sung Operational Log ri├¬ng, gi├ím s├ít thß╗¥i gian thß╗▒c phß╗⌐c tß║íp, Kubernetes, CI/CD n├óng cao hoß║╖c c╞í chß║┐ vß║¡n h├ánh v╞░ß╗út phß║ím vi MVP.
- **Trß║íng th├íi tß║íi ng├áy 04/12/2026:** Step 1.9 ho├án th├ánh; Step 1.10ΓÇô1.12 khi ─æ├│ ch╞░a ho├án tß║Ñt.


## 14. Cß║¡p nhß║¡t r├á so├ít ch├⌐o Step 1.10 ΓÇô COD (04/12/2026)
- ─É├ú thß╗æng nhß║Ñt UC-A11: Admin chß╗ë nhß║Ñn **X├íc nhß║¡n ─æ├ú thu tiß╗ün**, kh├┤ng nhß║¡p sß╗æ tiß╗ün thß╗▒c thu.
- Hß╗ç thß╗æng lß║Ñy sß╗æ tiß╗ün ghi nhß║¡n tß╗▒ ─æß╗Öng tß╗½ tß╗òng tiß╗ün COD trong snapshot Order; chß╗ë cho ph├⌐p x├íc nhß║¡n khi Order Delivered v├á Unpaid.
- Mß╗ùi Order chß╗ë c├│ mß╗Öt lß║ºn ghi nhß║¡n th├ánh c├┤ng; thao t├íc x├íc nhß║¡n phß║úi idempotent v├á l╞░u Admin thß╗▒c hiß╗çn c├╣ng thß╗¥i ─æiß╗âm.
- ─É├ú ─æß╗ông bß╗Ö quy tß║»c n├áy trong requirements.md, functional-requirements.md, use-case.md v├á acceptance-criteria.md.
- non-functional-requirements.md ─æ╞░ß╗úc r├á so├ít; kh├┤ng c├│ NFR nghiß╗çp vß╗Ñ COD ri├¬ng cß║ºn thay ─æß╗òi, chß╗ë bß╗ò sung tham chiß║┐u tß╗¢i FR-COD v├á UC-A11.
- **Trß║íng th├íi tß║íi ng├áy 04/12/2026:** Step 1.10 ─æang ─æ╞░ß╗úc r├á so├ít ch├⌐o.


## 15. Cß║¡p nhß║¡t r├á so├ít ch├⌐o Step 1.10 ΓÇô Quyß║┐t ─æß╗ïnh Use Case, bß║úo mß║¡t v├á NFR (06/12/2026)
- ─É├ú thß╗æng nhß║Ñt UC-C01 bao gß╗ôm Customer tß╗▒ quß║ún l├╜ hß╗ô s╞í v├á y├¬u cß║ºu x├│a t├ái khoß║ún; kh├┤ng tß║ío Use Case x├│a t├ái khoß║ún ri├¬ng.
- ─É├ú thß╗æng nhß║Ñt UC-A13 bao gß╗ôm Admin xem th├┤ng tin, lß╗ïch sß╗¡ mua h├áng v├á kh├│a/mß╗ƒ kh├│a Customer. Admin kh├┤ng ─æ╞░ß╗úc chß╗ënh sß╗¡a hß╗ô s╞í, ─æß║╖t lß║íi mß║¡t khß║⌐u hoß║╖c tß╗▒ x├│a t├ái khoß║ún Customer.
- Customer bß╗ï kh├│a kh├┤ng thß╗â ─æ─âng nhß║¡p, ─æß║╖t h├áng hoß║╖c quß║ún l├╜ hß╗ô s╞í, ─æß╗ïa chß╗ë, giß╗Å h├áng, t├ái khoß║ún v├á th├┤ng b├ío; dß╗» liß╗çu/giß╗Å h├áng ─æ╞░ß╗úc giß╗», ─æ╞ín h├áng ─æ├ú tß║ío vß║½n ─æ╞░ß╗úc Admin tiß║┐p tß╗Ñc xß╗¡ l├╜. Kh├│a t├ái khoß║ún y├¬u cß║ºu l├╜ do v├á x├íc nhß║¡n; mß╗ƒ kh├│a y├¬u cß║ºu x├íc nhß║¡n. Cß║ú hai sß╗▒ kiß╗çn ─æ╞░ß╗úc ghi AuditLog v├á tß║ío In-app Notification theo quy tß║»c ─æ├ú thß╗æng nhß║Ñt.
- Customer chß╗ë ─æ╞░ß╗úc tß╗▒ x├│a t├ái khoß║ún khi t├ái khoß║ún Active, x├íc minh mß║¡t khß║⌐u hiß╗çn tß║íi v├á kh├┤ng c├│ ─æ╞ín Pending Confirmation, Confirmed hoß║╖c Shipping. X├│a Customer v├á dß╗» liß╗çu li├¬n quan trong mß╗Öt transaction; thu hß╗ôi to├án bß╗Ö session. Giß╗» sß╗æ liß╗çu kinh doanh tß╗òng hß╗úp kh├┤ng ─æß╗ïnh danh; kh├┤ng kh├┤i phß╗Ñc t├ái khoß║ún sau khi x├│a.
- Notification d├╣ng chung mß╗Öt hß╗ç thß╗æng In-app cho Order v├á Account; c├│ retry v├á chß╗æng tr├╣ng, kh├┤ng l├ám rollback giao dß╗ïch nghiß╗çp vß╗Ñ. Admin c├│ giao diß╗çn xem v├á quß║ún l├╜ Notification ri├¬ng cß╗ºa Admin; Customer chß╗ë truy cß║¡p Notification cß╗ºa ch├¡nh m├¼nh.
- ─É├ú r├á so├ít ch├⌐o nh├│m NFR: cß║¡p nhß║¡t bß║úo mß║¡t x├íc thß╗▒c/ph├ón quyß╗ün/x├│a t├ái khoß║ún, t├¡nh nguy├¬n tß╗¡ dß╗» liß╗çu, xß╗¡ l├╜ lß╗ùi Notification, kiß╗âm thß╗¡ tranh chß║Ñp tß╗ôn kho v├á sao l╞░u PostgreSQL hß║▒ng ng├áy, giß╗» tß╗æi thiß╗âu 7 bß║ún sao l╞░u gß║ºn nhß║Ñt.
- C├íc nß╗Öi dung NFR vß╗ü bß║úo tr├¼, khß║ú n─âng sß╗¡ dß╗Ñng, t╞░╞íng th├¡ch v├á triß╗ân khai ─æ├ú ─æ╞░ß╗úc bao phß╗º bß╗ƒi c├íc NFR hiß╗çn c├│; kh├┤ng tß║ío y├¬u cß║ºu hoß║╖c m├ú NFR/AC tr├╣ng lß║╖p.
- **Trß║íng th├íi tß║íi ng├áy 06/12/2026:** Step 1.10 ─æang r├á so├ít ch├⌐o; c├íc quyß║┐t ─æß╗ïnh ─æ├ú thß╗æng nhß║Ñt cß║ºn ─æ╞░ß╗úc ─æß╗ông bß╗Ö v├áo FR, UC, AC v├á requirements. Viß╗çc ─æß╗ông bß╗Ö v├á ho├án tß║Ñt Step 1.10ΓÇô1.11 sau ─æ├│ ─æ├ú ─æ╞░ß╗úc thß╗▒c hiß╗çn; hiß╗çn chß╗ë c├▓n Step 1.12.

## 16. Tß╗òng kß║┐t Giai ─æoß║ín 1 ΓÇô Ph├ón t├¡ch y├¬u cß║ºu (09/12/2026)

### 16.1. Mß╗Ñc ti├¬u v├á phß║ím vi
X├óy dß╗▒ng website th╞░╞íng mß║íi ─æiß╗çn tß╗¡ cho mß╗Öt cß╗¡a h├áng ├ío b├│ng ─æ├í, hß╗ù trß╗ú quß║ún l├╜ hoß║ít ─æß╗Öng b├ín h├áng v├á t├¡ch hß╗úp AI Visual Product Search. MVP kh├┤ng phß║úi nß╗ün tß║úng nhiß╗üu ng╞░ß╗¥i b├ín; kh├┤ng t├¡ch hß╗úp thanh to├ín trß╗▒c tuyß║┐n hoß║╖c ─æ╞ín vß╗ï vß║¡n chuyß╗ân thß╗▒c tß║┐.

### 16.2. Actors v├á nh├│m chß╗⌐c n─âng
- **Guest:** xem/t├¼m kiß║┐m sß║ún phß║⌐m, d├╣ng AI Visual Search, quß║ún l├╜ giß╗Å tß║ím, ─æ─âng k├╜ v├á ─æ─âng nhß║¡p.
- **Customer:** c├íc chß╗⌐c n─âng c├┤ng khai, quß║ún l├╜ t├ái khoß║ún/hß╗ô s╞í/─æß╗ïa chß╗ë, giß╗Å h├áng, Coupon, Checkout, Order, COD v├á th├┤ng b├ío c├í nh├ón.
- **Admin:** quß║ún l├╜ t├ái khoß║ún Admin, danh mß╗Ñc, sß║ún phß║⌐m (11 chß╗⌐c n─âng), tß╗ôn kho, Order/COD, Coupon, Customer, ph├¡ vß║¡n chuyß╗ân, Dashboard, AuditLog v├á th├┤ng b├ío Admin.
- Database chß╗ë c├│ hai Role l├á `Admin` v├á `Customer`; Guest l├á trß║íng th├íi truy cß║¡p ch╞░a x├íc thß╗▒c.

### 16.3. Quy tß║»c nghiß╗çp vß╗Ñ trß╗ìng t├óm
- Customer phß║úi ─æ─âng nhß║¡p ─æß╗â ─æß║╖t h├áng; Customer Cart l╞░u Backend, Guest Cart l╞░u localStorage v├á ─æ╞░ß╗úc ─æß╗ông bß╗Ö idempotent sau ─æ─âng nhß║¡p/─æ─âng k├╜.
- Khi nhß║Ñn ΓÇ£─Éß║╖t h├ángΓÇ¥, Frontend tß║ío Request tß╗½ dß╗» liß╗çu Customer ─æ├ú x├íc nhß║¡n v├á kh├┤ng ghi ─æ├¿ Request trong l├║c gß╗¡i. Backend kiß╗âm tra gi├í sß║ún phß║⌐m, ph├¡ vß║¡n chuyß╗ân v├á Coupon tß║íi thß╗¥i ─æiß╗âm tiß║┐p nhß║¡n; kiß╗âm tra tß╗ôn kho/l╞░ß╗út Coupon trong transaction. Nß║┐u kh├┤ng hß╗úp lß╗ç, tß╗½ chß╗æi to├án bß╗Ö Request v├á giß╗» Cart.
- Khi tß║ío Order th├ánh c├┤ng, snapshot sß║ún phß║⌐m, biß║┐n thß╗â, sß╗æ l╞░ß╗úng, gi├í, ph├¡ vß║¡n chuyß╗ân, Coupon/Discount v├á th├┤ng tin giao h├áng ─æ╞░ß╗úc cß╗æ ─æß╗ïnh. Tß║ío Order, trß╗½ kho v├á ghi nhß║¡n Coupon phß║úi nguy├¬n tß╗¡.
- Order c├│ luß╗ông trß║íng th├íi v├á ─æiß╗üu kiß╗çn hß╗ºy ─æ├ú thß╗æng nhß║Ñt; COD l├á ph╞░╞íng thß╗⌐c thanh to├ín duy nhß║Ñt, Admin x├íc nhß║¡n ─æ├ú thu tiß╗ün sau khi Order Delivered. Giao h├áng ─æ╞░ß╗úc m├┤ phß╗Ång v├á cß║¡p nhß║¡t thß╗º c├┤ng.
- Tß╗ôn kho quß║ún l├╜ theo Variant, kh├┤ng ├óm; t─âng/giß║úm bß║▒ng ─æiß╗üu chß╗ënh c├│ lß╗ïch sß╗¡, kh├┤ng c├│ module nhß║¡p h├áng ri├¬ng trong MVP.
- Customer chß╗ë ─æ╞░ß╗úc y├¬u cß║ºu x├│a t├ái khoß║ún khi ─æ├íp ß╗⌐ng ─æiß╗üu kiß╗çn; dß╗» liß╗çu giao dß╗ïch gß║»n vß╗¢i t├ái khoß║ún bß╗ï x├│a, chß╗ë giß╗» sß╗æ liß╗çu kinh doanh tß╗òng hß╗úp kh├┤ng ─æß╗ïnh danh.

### 16.4. AI v├á c├┤ng nghß╗ç
- Frontend: React, Vite, Bootstrap 5.
- Backend: Node.js, Express.js, JavaScript, Prisma; kiß║┐n tr├║c Modular Monolith.
- Database: PostgreSQL v├á pgvector.
- AI Service: Python, FastAPI, CLIP pretrained; kh├┤ng tß╗▒ huß║Ñn luyß╗çn m├┤ h├¼nh tß╗½ ─æß║ºu.
- AI Visual Search t├¼m sß║ún phß║⌐m c├│ h├¼nh ß║únh t╞░╞íng ─æß╗ông, kh├┤ng x├íc minh h├áng ch├¡nh h├úng.

### 16.5. Y├¬u cß║ºu phi chß╗⌐c n─âng v├á t├ái liß╗çu b├án giao
NFR bao phß╗º hiß╗çu n─âng, tß║úi/─æß╗ông thß╗¥i, bß║úo mß║¡t, to├án vß║╣n dß╗» liß╗çu, ─æß╗Ö tin cß║¡y, t╞░╞íng th├¡ch, khß║ú n─âng sß╗¡ dß╗Ñng, bß║úo tr├¼/kiß╗âm thß╗¡, sao l╞░u/kh├┤i phß╗Ñc, logging/monitoring v├á triß╗ân khai. Mß╗Ñc ti├¬u tß║úi kiß╗âm thß╗¡ MVP ─æ├ú ─æ╞░ß╗úc x├íc ─æß╗ïnh; Docker/Docker Compose chß╗ë ß╗ƒ mß╗⌐c c╞í bß║ún, kh├┤ng y├¬u cß║ºu hß║í tß║ºng vß║¡n h├ánh n├óng cao.

Bß╗Ö t├ái liß╗çu Giai ─æoß║ín 1 gß╗ôm `requirements.md`, `functional-requirements.md`, `non-functional-requirements.md`, `use-case.md`, `acceptance-criteria.md`, c├╣ng `PROJECT_PROGRESS.md` v├á `README.md`.

### 16.6. B╞░ß╗¢c tiß║┐p theo
Giai ─æoß║ín 2 sß║╜ ─æß║╖c tß║ú kiß║┐n tr├║c, m├┤ h├¼nh dß╗» liß╗çu, API, giao diß╗çn v├á luß╗ông xß╗¡ l├╜. Cß║ºn chß╗æt quy tß║»c t├¡nh to├ín chi tiß║┐t cho s├íu nh├│m Dashboard trong thiß║┐t kß║┐ Dashboard; kh├┤ng tß╗▒ suy diß╗àn hoß║╖c mß╗ƒ rß╗Öng phß║ím vi MVP tr╞░ß╗¢c khi ph├ón t├¡ch.

### Cß║¡p nhß║¡t Order ΓÇô Admin tß╗½ chß╗æi ─æ╞ín v├á ho├án tß╗ôn kho (21/12/2026)

- ─É├ú tß║ío branch `feature/admin-order-stock-lifecycle` tß╗½ `main` sau merge PR #12.
- ─É├ú triß╗ân khai endpoint `POST /api/v1/admin/orders/:orderId/reject`, chß╗ë cho ph├⌐p Order ß╗ƒ trß║íng th├íi `PENDING_CONFIRMATION`; y├¬u cß║ºu reason.
- Trong c├╣ng transaction, Backend kh├│a Order, kh├│a c├íc ProductVariant theo thß╗⌐ tß╗▒ ID ß╗òn ─æß╗ïnh, ho├án sß╗æ l╞░ß╗úng theo OrderItem, ghi InventoryAdjustment vß╗¢i sourceType `ORDER_REJECTED`, giß║úm Coupon.usedCount nß║┐u Order sß╗¡ dß╗Ñng Coupon, cß║¡p nhß║¡t Order th├ánh `REJECTED` v├á ghi OrderStatusHistory.
- Viß╗çc kh├│a Order bß║úo ─æß║úm request reject ─æß╗ông thß╗¥i/lß║╖p kh├┤ng ho├án kho hoß║╖c Coupon hai lß║ºn. AuditLog v├á Customer Notification ─æ╞░ß╗úc ghi sau transaction; lß╗ùi ghi c├íc event n├áy kh├┤ng rollback nghiß╗çp vß╗Ñ ─æ├ú ho├án tß║Ñt.
- ─É├ú bß╗ò sung validation unit tests, HTTP E2E test, Development Guard task `npm run test:admin-order`; test bao phß╗º quyß╗ün truy cß║¡p, reason, ho├án kho, ho├án Coupon, InventoryAdjustment, OrderStatusHistory v├á retry kh├┤ng ho├án lß║╖p.
- **Trß║íng th├íi kiß╗âm thß╗¡:** ng╞░ß╗¥i d├╣ng ─æ├ú chß║íy `npm run test:admin-order` tr├¬n Dev DB v├á x├íc nhß║¡n **4/4 tests PASS** (3 validation unit tests + 1 HTTP E2E). E2E x├íc nhß║¡n response `totalAmount` ─æ╞░ß╗úc serialize th├ánh chuß╗ùi thß║¡p ph├ón ─æß╗â t╞░╞íng th├¡ch Prisma BigInt. Ch╞░a c├│ schema/migration mß╗¢i.
- **Quy tß║»c tß╗ôn kho ─æ├ú ─æß╗æi chiß║┐u vß╗¢i API Design:** stock ─æ╞░ß╗úc trß╗½ ngay trong transaction tß║ío Order; v├¼ vß║¡y Order ß╗ƒ trß║íng th├íi `PENDING_CONFIRMATION` ─æ├ú giß╗» phß║ºn tß╗ôn kho t╞░╞íng ß╗⌐ng. Reject chß╗ë ho├án ─æ├║ng sß╗æ l╞░ß╗úng ─æ├ú trß╗½ v├á ho├án Coupon.usedCount ─æ├║ng mß╗Öt lß║ºn. Fixture E2E cß╗ºa reject biß╗âu diß╗àn tß╗ôn kho sau khi Order ─æ╞░ß╗úc tß║ío.
- **Phß║ím vi c├▓n lß║íi:** tß║ío Order tß╗½ Cart (trß╗½ kho v├á t─âng Coupon.usedCount trong transaction), Customer Order APIs, Admin confirm/ship/deliver, DeliveryFailure v├á hß╗ºy sau 3 lß║ºn giao thß║Ñt bß║íi. C├íc phß║ºn n├áy ch╞░a ─æ╞░ß╗úc ─æ├ính dß║Ñu ho├án th├ánh.

### Cß║¡p nhß║¡t Checkout ΓÇô Customer tß║ío Order tß╗½ Cart (21/12/2026)

- ─É├ú mß╗ƒ branch stacked `feature/customer-checkout` dß╗▒a tr├¬n `feature/admin-order-stock-lifecycle`; giß╗» PR #13 ─æß╗Öc lß║¡p, ch╞░a merge.
- ─É├ú triß╗ân khai `POST /api/v1/orders` cho Customer ─æ├ú ─æ─âng nhß║¡p, c├│ authenticate + CUSTOMER authorization + CSRF v├á header `Idempotency-Key`.
- Request ─æ╞░ß╗úc validate theo API Design: Address, danh s├ích Variant/quantity/expectedUnitPrice, CartItem snapshot t├╣y chß╗ìn, Coupon tß╗æi ─æa mß╗Öt m├ú v├á expectedShippingFee. Variant tr├╣ng, quantity/gi├í/ph├¡ kh├┤ng hß╗úp lß╗ç v├á CartItem snapshot thiß║┐u cß║╖p field bß╗ï tß╗½ chß╗æi.
- Service chuß║⌐n h├│a payload v├á SHA-256 requestHash; c├╣ng Customer/key/hash trß║ú Order ─æ├ú tß║ío, key/hash kh├íc trß║ú 409. UNIQUE trong Prisma schema l├á lß╗¢p bß║úo vß╗ç request ─æß╗ông thß╗¥i; P2002 ─æ╞░ß╗úc xß╗¡ l├╜ bß║▒ng c├ích ─æß╗ìc lß║íi Order ─æ├ú tß║ío.
- Trong transaction, Backend kiß╗âm tra Address ownership, ph├¡ vß║¡n chuyß╗ân tß╗½ SystemConfiguration `shipping_fee`, kh├│a Variant theo ID ß╗òn ─æß╗ïnh, kiß╗âm tra Product/Variant ACTIVE, gi├í hiß╗çn h├ánh v├á tß╗ôn kho; kiß╗âm tra Coupon ACTIVE/thß╗¥i hß║ín/minimum/usage limit, t├¡nh discount v├á tß╗òng tiß╗ün ß╗ƒ Backend.
- Transaction tß║ío Order/OrderItem c├╣ng snapshot giao h├áng/sß║ún phß║⌐m/gi├í, trß╗½ stock, ghi InventoryAdjustment `ORDER_CREATED`, t─âng Coupon.usedCount, tß║ío OrderStatusHistory ─æß║ºu ti├¬n, t─âng DAILY_ORDER_COUNT v├á chß╗ë x├│a CartItem nß║┐u id + updatedAt vß║½n khß╗¢p. Mß╗ìi lß╗ùi nghiß╗çp vß╗Ñ rollback to├án bß╗Ö.
- Response tiß╗ün BigInt ─æ╞░ß╗úc serialize th├ánh chuß╗ùi thß║¡p ph├ón. Customer Notification ─æ╞░ß╗úc ghi sau commit v├á kh├┤ng l├ám rollback Order nß║┐u event phß╗Ñ thß║Ñt bß║íi.
- ─É├ú th├¬m validation unit tests, HTTP E2E test v├á Development Guard task `npm run test:customer-checkout`. E2E dß╗▒ kiß║┐n kiß╗âm tra price mismatch kh├┤ng tß║ío Order, tß║ío Order th├ánh c├┤ng, idempotent replay kh├┤ng tß║ío/trß╗½ kho lß║ºn hai v├á cleanup fixture.
- **Trß║íng th├íi kiß╗âm thß╗¡:** ng╞░ß╗¥i d├╣ng ─æ├ú chß║íy `npm run test:customer-checkout` tr├¬n Dev DB qua Development Guard v├á x├íc nhß║¡n **5/5 tests PASS** (4 validation unit tests + 1 HTTP E2E). E2E x├íc nhß║¡n price mismatch, tß║ío Order th├ánh c├┤ng, idempotent replay v├á trß╗½ tß╗ôn kho/ghi InventoryAdjustment ─æ├║ng mß╗Öt lß║ºn. Kh├┤ng c├│ test fail/skip; ch╞░a c├│ schema/migration mß╗¢i.
- **Kß║┐t quß║ú chß║íy Dev DB:** c├íc luß╗ông checkout trong HTTP E2E ─æ├ú chß║íy th├ánh c├┤ng, bao gß╗ôm raw query kh├│a Variant, cß║Ñu h├¼nh ph├¡ vß║¡n chuyß╗ân, kiß╗âm tra gi├í, tß║ío Order, trß╗½ kho v├á idempotent replay. C├íc t├¼nh huß╗æng Coupon ─æa dß║íng, tranh chß║Ñp concurrency mß╗ƒ rß╗Öng v├á CartItem conditional delete vß║½n cß║ºn ─æ╞░ß╗úc bß╗ò sung kiß╗âm thß╗¡ chuy├¬n s├óu; kh├┤ng xem 5/5 hiß╗çn tß║íi l├á kiß╗âm thß╗¡ to├án diß╗çn.

### Cß║¡p nhß║¡t Customer Order APIs ΓÇô ─æß╗ìc ─æ╞ín h├áng v├á hß╗ºy ─æ╞ín (22/12/2026)

- ─É├ú ─æß╗ông bß╗Ö local `main` tß╗¢i merge commit PR #13 (`5d98602`), cß║¡p nhß║¡t `feature/customer-checkout` tß╗¢i `0da6711` v├á merge `main` v├áo nh├ính checkout bß║▒ng merge commit local `92ad657`.
- ─É├ú bß╗ò sung c├íc endpoint Customer:
  - `GET /api/v1/orders`: danh s├ích ─æ╞ín h├áng cß╗ºa Customer hiß╗çn tß║íi, ph├ón trang v├á lß╗ìc theo trß║íng th├íi ─æ╞ín/trß║íng th├íi thanh to├ín.
  - `GET /api/v1/orders/:orderId`: chi tiß║┐t ─æ╞ín h├áng theo quyß╗ün sß╗ƒ hß╗»u, gß╗ôm snapshot OrderItem, COD payment, DeliveryFailure v├á cß╗¥ `canCancel`.
  - `GET /api/v1/orders/:orderId/status-history`: lß╗ïch sß╗¡ trß║íng th├íi, kh├┤ng trß║ú `changedByAccountId`.
  - `POST /api/v1/orders/:orderId/cancel`: chß╗ë hß╗ºy ─æ╞ín `PENDING_CONFIRMATION`; kh├│a Order v├á Variant, ho├án tß╗ôn kho, ghi InventoryAdjustment `ORDER_CANCELLED`, ho├án Coupon.usedCount nß║┐u c├│, cß║¡p nhß║¡t trß║íng th├íi v├á lß╗ïch sß╗¡ trong c├╣ng transaction. AuditLog/Notification chß║íy sau commit.
- C├íc route d├╣ng Session authentication, role CUSTOMER; c├íc thao t├íc POST c├│ CSRF. Query, orderId v├á l├╜ do hß╗ºy ─æ╞░ß╗úc validate bß║▒ng Zod.
- ─É├ú th├¬m validation tests v├á HTTP E2E cho ph├ón quyß╗ün, quyß╗ün sß╗ƒ hß╗»u, snapshot, lß╗ïch sß╗¡, hß╗ºy ─æ╞ín v├á chß╗æng ho├án kho lß║╖p; ─æ─âng k├╜ Development Guard task `npm run test:customer-order`.
- ─É├ú chß╗ënh serialization tiß╗ün BigInt sang chuß╗ùi, tr├ính trß║ú `changedByAccountId` v├á chß║╖n overflow sß╗æ l╞░ß╗úng tß╗ôn kho khi ho├án.
- **Trß║íng th├íi kiß╗âm thß╗¡:** ch╞░a chß║íy tr├¬n m├íy local/Dev DB. Cß║ºn ng╞░ß╗¥i d├╣ng cß║¡p nhß║¡t nh├ính checkout v├á chß║íy `npm run test:customer-order`; chß╗ë ─æ├ính dß║Ñu PASS sau khi nhß║¡n kß║┐t quß║ú thß╗▒c tß║┐.
- Kh├┤ng thay ─æß╗òi Prisma schema hoß║╖c tß║ío migration trong phß║ºn Customer Order APIs n├áy. PR #14 tiß║┐p tß╗Ñc ß╗ƒ trß║íng th├íi Draft.

#### Kß║┐t quß║ú kiß╗âm thß╗¡ Customer Order APIs (22/12/2026)

- Ng╞░ß╗¥i d├╣ng ─æ├ú cß║¡p nhß║¡t local branch bß║▒ng `git pull --no-rebase origin feature/customer-checkout`; Git merge th├ánh c├┤ng, kh├┤ng c├│ conflict.
- ─É├ú chß║íy `npm run test:customer-order` qua Development Guard tr├¬n Dev DB: **7/7 PASS**, 0 fail, 0 skipped. Bao gß╗ôm 6 validation tests (4 checkout validation + 2 customer order validation) v├á 1 HTTP E2E cho ownership/read/cancel, ho├án kho v├á chß╗æng ho├án lß║╖p.
- ─É├ú chß║íy `npm run test:customer-checkout` qua Development Guard: **7/7 PASS**, 0 fail, 0 skipped. Bao gß╗ôm 6 validation tests (4 checkout validation + 2 customer order validation) v├á 1 HTTP E2E checkout tß║ío Order, kiß╗âm tra gi├í v├á trß╗½ tß╗ôn kho.
- ─É├óy l├á kß║┐t quß║ú test thß╗▒c tß║┐ do ng╞░ß╗¥i d├╣ng x├íc nhß║¡n; ch╞░a bao gß╗ôm kiß╗âm thß╗¡ stress concurrency hoß║╖c to├án bß╗Ö biß║┐n thß╗â Coupon/Cart conditional delete.


### Bß╗ò sung kiß╗âm thß╗¡ Checkout concurrency v├áo nh├ính Customer Checkout (22/12/2026)

- ─É├ú ─æ╞░a c├íc t├¼nh huß╗æng kiß╗âm thß╗¡ concurrency tß╗½ nh├ính t├¡ch hß╗úp v├áo HTTP E2E cß╗ºa nh├ính `feature/customer-checkout`, ─æß╗â PR #14 c├│ thß╗â ─æ╞░ß╗úc kiß╗âm chß╗⌐ng ─æß╗Öc lß║¡p m├á kh├┤ng phß╗Ñ thuß╗Öc nh├ính Admin Order Lifecycle.
- Bß╗ò sung hai Customer ─æß╗ông thß╗¥i mua ─æ╞ín vß╗ï h├áng cuß╗æi cß╗ºa c├╣ng Variant: kß╗│ vß╗ìng mß╗Öt Checkout th├ánh c├┤ng (201), mß╗Öt request bß╗ï tß╗½ chß╗æi (409), tß╗ôn kho bß║▒ng 0 v├á chß╗ë c├│ mß╗Öt InventoryAdjustment `ORDER_CREATED`.
- Bß╗ò sung hai Customer ─æß╗ông thß╗¥i d├╣ng c├╣ng Coupon c├│ `usageLimit = 1`: kß╗│ vß╗ìng mß╗Öt Checkout th├ánh c├┤ng (201), request c├▓n lß║íi bß╗ï tß╗½ chß╗æi vß╗¢i `COUPON_INVALID`, `usedCount = 1`, chß╗ë c├│ mß╗Öt Order d├╣ng Coupon v├á mß╗Öt InventoryAdjustment cho Order th├ánh c├┤ng.
- **Trß║íng th├íi:** m├ú kiß╗âm thß╗¡ ─æ├ú ─æ╞░ß╗úc commit tr├¬n `feature/customer-checkout` tß║íi `97c5b6a`; ch╞░a x├íc nhß║¡n tr├¬n m├íy local cß╗ºa ng╞░ß╗¥i d├╣ng. Cß║ºn pull nh├ính n├áy v├á chß║íy `npm run test:customer-checkout` trong th╞░ mß╗Ñc `backend` qua Development Guard tr╞░ß╗¢c khi ─æ├ính dß║Ñu PASS.
- Kh├┤ng thay ─æß╗òi production logic, Prisma schema hoß║╖c migration; PR #14 vß║½n Draft v├á ch╞░a merge.### X├íc nhß║¡n ─æß╗ông bß╗Ö v├á kiß╗âm thß╗¡ Checkout/Customer Order (22/12/2026)

- Local branch v├á remote `feature/customer-checkout` ─æ├ú ─æß╗ông bß╗Ö tß║íi commit merge `79bd2e2`; GitHub compare vß╗¢i `main` x├íc nhß║¡n `ahead_by=34`, `behind_by=0`. Kh├┤ng c├│ tracked changes ch╞░a commit ß╗ƒ local; c├íc file untracked c├í nh├ón ─æ╞░ß╗úc giß╗» nguy├¬n.
- Ng╞░ß╗¥i d├╣ng ─æ├ú chß║íy `npm run test:customer-checkout`: **7/7 PASS**, 0 fail, 0 skipped (6 validation tests + 1 HTTP E2E). ─É├ú kiß╗âm tra m├ú E2E tr├¬n branch: HTTP E2E bao gß╗ôm concurrent requests c├╣ng Customer/Idempotency-Key (200/201, mß╗Öt Order v├á mß╗Öt lß║ºn trß╗½ kho), hai Customer tranh ─æ╞ín vß╗ï tß╗ôn kho cuß╗æi (201/409), v├á hai Customer tranh l╞░ß╗út d├╣ng Coupon cuß╗æi (201/422, usedCount=1).
- Ng╞░ß╗¥i d├╣ng ─æ├ú chß║íy `npm run test:customer-order`: **7/7 PASS**, 0 fail, 0 skipped (6 validation tests + 1 HTTP E2E), bao gß╗ôm quyß╗ün sß╗ƒ hß╗»u, ─æß╗ìc ─æ╞ín h├áng/lß╗ïch sß╗¡ v├á hß╗ºy ─æ╞ín, ho├án kho ─æ├║ng mß╗Öt lß║ºn.
- Nh╞░ vß║¡y c├íc b├ái kiß╗âm thß╗¡ concurrency ─æ╞░ß╗úc thß╗▒c thi b├¬n trong HTTP E2E, d├╣ runner hiß╗ân thß╗ï mß╗Öt test E2E tß╗òng hß╗úp chß╗⌐ kh├┤ng t├ích th├ánh test case ri├¬ng.
- Kh├┤ng c├│ thay ─æß╗òi Prisma schema/migration trong phß║ím vi Checkout/Customer Order.
- PR #14 vß║½n Open/Draft, ch╞░a merge. Compare x├íc nhß║¡n kh├┤ng c├▓n commit n├áo cß╗ºa `main` bß╗ï thiß║┐u. GitHub fetch PR mß╗¢i nhß║Ñt b├ío mergeable=true; trß║íng th├íi mergeability c├│ thß╗â cß║¡p nhß║¡t trß╗à giß╗»a c├íc API.


### Triß╗ân khai Customer Cart API ΓÇô 22/12/2026

- Tß║ío nh├ính ri├¬ng `feature/customer-cart` tß╗½ `feature/customer-checkout`; kh├┤ng thay ─æß╗òi `main`, kh├┤ng t├íc ─æß╗Öng nh├ính kiß╗âm thß╗¡ `test/order-lifecycle-integration` v├á kh├┤ng merge PR #14.
- ─É├ú bß╗ò sung Customer Cart module:
  - `GET /api/v1/cart`: ─æß╗ìc Cart cß╗ºa Customer hiß╗çn tß║íi; kh├┤ng trß║ú stock quantity.
  - `POST /api/v1/cart/items`: th├¬m Variant hoß║╖c cß╗Öng quantity nß║┐u d├▓ng ─æ├ú tß╗ôn tß║íi.
  - `PATCH /api/v1/cart/items/:cartItemId`: cß║¡p nhß║¡t quantity, kiß╗âm tra ownership.
  - `DELETE /api/v1/cart/items/:cartItemId` v├á `DELETE /api/v1/cart`: x├│a d├▓ng hoß║╖c to├án bß╗Ö CartItem, giß╗» Cart.
  - `POST /api/v1/cart/sync`: merge Guest Cart; gß╗Öp Variant tr├╣ng, chuß║⌐n h├│a thß╗⌐ tß╗▒, SHA-256 requestHash, Idempotency-Key v├á responseSnapshot; c├╣ng key/hash replay kh├┤ng merge lß║ºn hai, c├╣ng key kh├íc hash trß║ú 409.
- Cart giß╗» d├▓ng v╞░ß╗út tß╗ôn kho v├á trß║ú `canCheckout`, `warningCode`, `warningMessage`; kh├┤ng tß╗½ chß╗æi chß╗ë v├¼ quantity lß╗¢n h╞ín stock. Product/Variant kh├┤ng ACTIVE bß╗ï tß╗½ chß╗æi khi th├¬m thß╗º c├┤ng hoß║╖c ─æ╞░ß╗úc bß╗Å qua k├¿m warning khi Guest Cart sync.
- C├íc route y├¬u cß║ºu Session CUSTOMER; mutation c├│ CSRF. ─É├ú th├¬m Zod validation, structured error handling v├á Development Guard task `npm run test:customer-cart`.
- ─É├ú bß╗ò sung 4 validation tests v├á 1 HTTP E2E bao phß╗º Guest 401, ─æß╗ìc Cart rß╗ùng, add/update, cß║únh b├ío thiß║┐u tß╗ôn kho, sync/replay/idempotency conflict, delete item v├á clear Cart.
- **Trß║íng th├íi kiß╗âm thß╗¡:** ch╞░a chß║íy tr├¬n m├íy local/Dev DB. Ch╞░a ─æ├ính dß║Ñu PASS; cß║ºn pull nh├ính v├á chß║íy `npm run test:customer-cart` qua Development Guard. Ch╞░a thay ─æß╗òi Prisma schema/migration.


#### X├íc nhß║¡n Customer Cart ΓÇô 22/12/2026

- Ng╞░ß╗¥i d├╣ng ─æ├ú chß║íy `npm run test:customer-cart` qua Development Guard tr├¬n nh├ính `feature/customer-cart`.
- **Kß║┐t quß║ú x├íc nhß║¡n: PASS 5/5 tests, FAIL 0, CANCELLED 0, SKIPPED 0, TODO 0; thß╗¥i gian 1.227 gi├óy.**
- 4 validation tests v├á 1 HTTP E2E PASS. HTTP E2E x├íc nhß║¡n Session CUSTOMER, Guest 401, ─æß╗ìc Cart, add/update, warning tß╗ôn kho, Guest Cart sync, replay idempotency, conflict 409, delete item v├á clear Cart.
- **Kß║┐t luß║¡n:** Customer Cart API foundation ─æ├ú ─æ╞░ß╗úc kiß╗âm thß╗¡ HTTP E2E th├ánh c├┤ng tr├¬n Development DB. Kh├┤ng thay ─æß╗òi Prisma schema/migration.


### Triß╗ân khai Customer Profile v├á Address API ΓÇô 22/12/2026

- Tß║ío nh├ính `feature/customer-profile-address` tß╗½ nh├ính ─æ├ú c├│ Customer Cart; kh├┤ng thay ─æß╗òi `main`, kh├┤ng merge PR #14.
- Bß╗ò sung:
  - `GET/PATCH /api/v1/customers/me`: ─æß╗ìc/cß║¡p nhß║¡t fullName v├á phone; kh├┤ng expose passwordHash, email kh├┤ng ─æ╞░ß╗úc sß╗¡a qua endpoint n├áy.
  - `GET/POST /api/v1/customers/me/addresses`: liß╗çt k├¬/tß║ío ─æß╗ïa chß╗ë, tß╗æi ─æa 5 ─æß╗ïa chß╗ë/customer; ─æß╗ïa chß╗ë ─æß║ºu ti├¬n tß╗▒ ─æß╗Öng default.
  - `PATCH/DELETE /api/v1/customers/me/addresses/:addressId`: kiß╗âm tra ownership; chuyß╗ân default trong transaction; khi x├│a default chß╗ìn ─æß╗ïa chß╗ë c├▓n lß║íi c┼⌐ nhß║Ñt.
  - Tß╗½ chß╗æi x├│a Address ─æ╞░ß╗úc Order PENDING_CONFIRMATION, CONFIRMED hoß║╖c SHIPPING tham chiß║┐u bß║▒ng 409 ADDRESS_IN_USE.
- Tß║Ñt cß║ú route y├¬u cß║ºu Session CUSTOMER; mutation c├│ CSRF; Zod validation v├á structured API error handling.
- ─É├ú bß╗ò sung 5 validation tests v├á 1 HTTP E2E kiß╗âm tra Guest 401, profile update, kh├┤ng lß╗Ö passwordHash, address default, ownership, delete/default fallback v├á giß╗¢i hß║ín 5 ─æß╗ïa chß╗ë.
- ─É├ú cß║¡p nhß║¡t API Design v├á th├¬m Development Guard task `npm run test:customer-profile`.
- **Trß║íng th├íi kiß╗âm thß╗¡:** ch╞░a chß║íy tr├¬n m├íy local/Dev DB. Ch╞░a ─æ├ính dß║Ñu PASS; chß╗¥ ng╞░ß╗¥i d├╣ng pull nh├ính v├á chß║íy task qua Development Guard. Kh├┤ng thay ─æß╗òi Prisma schema/migration.


#### Sß╗¡a lß╗ùi kiß╗âm thß╗¡ Customer Profile/Address ΓÇô 22/12/2026

- Lß║ºn chß║íy ─æß║ºu ti├¬n cß╗ºa ng╞░ß╗¥i d├╣ng: 5/5 validation tests PASS; HTTP E2E FAIL tß║íi b╞░ß╗¢c tß║ío ─æß╗ïa chß╗ë do Prisma y├¬u cß║ºu quan hß╗ç bß║»t buß╗Öc `Address.customer` nh╞░ng payload `prisma.address.create()` ch╞░a connect Customer.
- ─É├ú sß╗¡a `createCustomerAddress()` bß║▒ng nested relation `customer: { connect: { id: customerId } }`, vß║½n giß╗» transaction kh├│a Account, giß╗¢i hß║ín 5 ─æß╗ïa chß╗ë v├á quy tß║»c default; kh├┤ng sß╗¡a schema/migration.
- Commit sß╗¡a lß╗ùi: `0b307db` (`fix(customers): connect owner when creating address`).
- **Trß║íng th├íi:** chß╗¥ ng╞░ß╗¥i d├╣ng pull commit v├á chß║íy lß║íi `npm run test:customer-profile`; ch╞░a ─æ├ính dß║Ñu E2E PASS.


#### Sß╗¡a lß╗ùi kiß╗âm thß╗¡ x├│a Customer Address ΓÇô 22/12/2026

- Sau khi sß╗¡a quan hß╗ç Customer khi tß║ío Address, lß║ºn chß║íy tiß║┐p theo tiß║┐p tß╗Ñc ─æß║ít 5/5 validation tests; HTTP E2E ─æi s├óu h╞ín tß╗¢i thao t├íc x├│a ─æß╗ïa chß╗ë v├á ph├ít hiß╗çn truy vß║Ñn Order d├╣ng nhß║ºm field `addressId`.
- Prisma model `Order` l╞░u ─æß╗ïa chß╗ë nguß╗ôn tß║íi `sourceAddressId`; ─æ├ú sß╗¡a ─æiß╗üu kiß╗çn kiß╗âm tra Order ─æang tham chiß║┐u Address th├ánh `where: { sourceAddressId: addressId, status: { in: activeOrderStatuses } }`.
- Commit sß╗¡a lß╗ùi: `18c33b5` (`fix(customers): query order source address field`). Kh├┤ng thay ─æß╗òi schema/migration.
- **Trß║íng th├íi:** chß╗¥ ng╞░ß╗¥i d├╣ng pull v├á chß║íy lß║íi `npm run test:customer-profile`; HTTP E2E ch╞░a ─æ╞░ß╗úc x├íc nhß║¡n PASS.

#### X├íc nhß║¡n kiß╗âm thß╗¡ Customer Profile v├á Address ΓÇô 22/12/2026

- Ng╞░ß╗¥i d├╣ng ─æ├ú cß║¡p nhß║¡t nh├ính `feature/customer-profile-address` sau commit sß╗¡a truy vß║Ñn `Order.sourceAddressId` v├á chß║íy lß║íi `npm run test:customer-profile` qua Development Guard tr├¬n Development DB.
- **Kß║┐t quß║ú x├íc nhß║¡n: PASS 6/6 tests, FAIL 0.** Bao gß╗ôm 5 validation tests v├á 1 HTTP E2E; HTTP E2E ─æ├ú ─æi qua c├íc luß╗ông ─æß╗ìc/cß║¡p nhß║¡t Customer Profile, tß║ío/cß║¡p nhß║¡t/x├│a Address, kiß╗âm tra ownership, default address, giß╗¢i hß║ín 5 ─æß╗ïa chß╗ë v├á chß║╖n x├│a ─æß╗ïa chß╗ë ─æang ─æ╞░ß╗úc Order hß╗úp lß╗ç tham chiß║┐u.
- Hai lß╗ùi E2E li├¬n tiß║┐p ─æ├ú ─æ╞░ß╗úc xß╗¡ l├╜: tß║ío Address thiß║┐u nested relation `customer.connect`; truy vß║Ñn Order d├╣ng sai field `addressId` thay v├¼ `sourceAddressId`.
- **Kß║┐t luß║¡n:** Customer Profile/Address API ─æ├ú v╞░ß╗út qua bß╗Ö kiß╗âm thß╗¡ hiß╗çn c├│ tr├¬n Development DB. Customer Cart suite tr╞░ß╗¢c ─æ├│ c┼⌐ng ─æ├ú PASS 5/5 tr├¬n nh├ính nß╗ün. Kh├┤ng ph├ít sinh thay ─æß╗òi Prisma schema hoß║╖c migration.
- Nh├ính `feature/customer-profile-address` vß║½n ─æß╗Öc lß║¡p; kh├┤ng merge v├áo `main`. PR #14 (Customer Checkout/Order) vß║½n Draft/Open v├á kh├┤ng bß╗ï thay ─æß╗òi.

### Triß╗ân khai Customer tß╗▒ y├¬u cß║ºu x├│a t├ái khoß║ún ΓÇô 22/12/2026

- Bß╗ò sung `DELETE /api/v1/customers/me`; y├¬u cß║ºu Session CUSTOMER, CSRF v├á body `{ currentPassword }`.
- Backend kh├│a Account bß║▒ng `SELECT ... FOR UPDATE`, x├íc minh mß║¡t khß║⌐u hiß╗çn tß║íi bß║▒ng bcrypt trong transaction; nß║┐u c├▓n Order `PENDING_CONFIRMATION`, `CONFIRMED` hoß║╖c `SHIPPING`, trß║ú 409 `CUSTOMER_HAS_ACTIVE_ORDERS`.
- Khi ─æß╗º ─æiß╗üu kiß╗çn, x├│a to├án bß╗Ö Session cß╗ºa Customer v├á Account trong c├╣ng transaction. C├íc dß╗» liß╗çu phß╗Ñ thuß╗Öc ─æ╞░ß╗úc xß╗¡ l├╜ theo FK CASCADE/SET NULL hiß╗çn c├│; BusinessStatistic kh├┤ng gß║»n FK Account v├á kh├┤ng bß╗ï x├│a. Response 204 v├á clear cookie Session.
- ─É├ú bß╗ò sung Zod schema, controller, route, validation test v├á mß╗ƒ rß╗Öng HTTP E2E ─æß╗â kiß╗âm tra chß║╖n active order, sai mß║¡t khß║⌐u, x├│a th├ánh c├┤ng v├á thu hß╗ôi Session.
- ─É├ú cß║¡p nhß║¡t hß╗úp ─æß╗ông trong `docs/design/api-design.md`.
- **Trß║íng th├íi kiß╗âm thß╗¡:** m├ú ─æ├ú ─æ╞░ß╗úc cß║¡p nhß║¡t v├áo Development Guard task `npm run test:customer-profile`; ng╞░ß╗¥i d├╣ng ch╞░a chß║íy lß║íi sau phß║ºn bß╗ò sung. Kß╗│ vß╗ìng 6 validation tests + 1 HTTP E2E = **7/7 PASS**. Chß╗ë ghi nhß║¡n ho├án th├ánh sau khi c├│ kß║┐t quß║ú thß╗▒c tß║┐.
- Kh├┤ng thay ─æß╗òi Prisma schema hoß║╖c migration. Kh├┤ng merge nh├ính v├áo `main`.


### Triß╗ân khai Admin Customer Management ΓÇô 22/12/2026

- Tß║ío nh├ính `feature/admin-customer-management` tß╗½ `feature/customer-profile-address`; giß╗» nguy├¬n `main` v├á c├íc PR ─æang mß╗ƒ.
- Bß╗ò sung c├íc API Admin:
  - `GET /api/v1/admin/customers`: t├¼m theo hß╗ì t├¬n/email/sß╗æ ─æiß╗çn thoß║íi; lß╗ìc ACTIVE/LOCKED; ph├ón trang 10/15; sß║»p xß║┐p mß╗¢i/c┼⌐.
  - `GET /api/v1/admin/customers/:customerId`: th├┤ng tin hß╗ô s╞í, Address, sß╗æ l╞░ß╗úng Order theo trß║íng th├íi v├á tß╗òng tiß╗ün Order DELIVERED.
  - `GET /api/v1/admin/customers/:customerId/orders`: lß╗ïch sß╗¡ Order c├│ ph├ón trang/lß╗ìc trß║íng th├íi; tiß╗ün BigInt trß║ú d╞░ß╗¢i dß║íng chuß╗ùi.
  - `PATCH /api/v1/admin/customers/:customerId/status`: kh├│a/mß╗ƒ kh├│a; kh├│a bß║»t buß╗Öc reason; mutation c├│ CSRF.
- Lock/unlock kh├│a Account row v├á thß╗▒c hiß╗çn cß║¡p nhß║¡t trß║íng th├íi, thu hß╗ôi to├án bß╗Ö Session, ghi AuditLog v├á tß║ío Customer Account Notification trong c├╣ng transaction. Gß╗¡i lß║íi trß║íng th├íi hiß╗çn tß║íi kh├┤ng tß║ío event lß║╖p; eventKey d├╣ng UUID ─æß╗â hß╗ù trß╗ú nhiß╗üu chu kß╗│ kh├│a/mß╗ƒ kh├│a. Kh├┤ng tß║ío Admin Notification.
- Chß╗ë truy vß║Ñn Account role CUSTOMER; kh├┤ng trß║ú passwordHash/session; Admin kh├┤ng ─æ╞░ß╗úc sß╗¡a hß╗ô s╞í, reset mß║¡t khß║⌐u hoß║╖c x├│a t├ái khoß║ún Customer.
- ─É├ú bß╗ò sung Zod validation, validation tests, HTTP E2E (Guest 401, Customer 403, Admin list/detail/order history, CSRF, lock/unlock, session revocation, AuditLog/Notification v├á idempotent same-status), Development Guard task `npm run test:admin-customer`; ─æ├ú cß║¡p nhß║¡t API Design.
- Kh├┤ng thay ─æß╗òi Prisma schema hoß║╖c migration.
- **Trß║íng th├íi kiß╗âm thß╗¡:** ch╞░a chß║íy tr├¬n m├íy local/Dev DB; ch╞░a ─æ├ính dß║Ñu PASS. Ng╞░ß╗¥i d├╣ng cß║ºn pull nh├ính v├á chß║íy `npm run test:admin-customer` tß╗½ th╞░ mß╗Ñc `backend`. Nß║┐u c├│ lß╗ùi, tiß║┐p tß╗Ñc sß╗¡a tr├¬n c├╣ng nh├ính.


#### X├íc nhß║¡n kiß╗âm thß╗¡ hß╗ôi quy Customer Profile/Address/Account Deletion ΓÇô 22/12/2026

- Ng╞░ß╗¥i d├╣ng ─æ├ú chß║íy `npm run test:customer-profile` tr├¬n nh├ính l├ám viß╗çc Admin Customer Management qua Development Guard.
- Kß║┐t quß║ú x├íc nhß║¡n: **7/7 PASS**, 0 fail, 0 skipped. Bao gß╗ôm 6 validation tests v├á 1 HTTP E2E cho profile, address, giß╗¢i hß║ín/default/ownership v├á x├│a t├ái khoß║ún c├│ x├íc minh mß║¡t khß║⌐u, chß║╖n active Order, thu hß╗ôi Session.
- Kß║┐t luß║¡n: Customer Profile/Address/Account Deletion tiß║┐p tß╗Ñc hoß║ít ─æß╗Öng sau khi kß║┐ thß╗½a v├áo nh├ính Admin Customer Management.


#### X├íc nhß║¡n kiß╗âm thß╗¡ Admin Customer Management ΓÇô 22/12/2026

- Ng╞░ß╗¥i d├╣ng ─æ├ú chß║íy `npm run test:admin-customer` qua Development Guard tr├¬n Development DB.
- Kß║┐t quß║ú x├íc nhß║¡n: **PASS 5/5**, kh├┤ng c├│ lß╗ùi. Bß╗Ö test bao gß╗ôm validation v├á HTTP E2E cho ph├ón quyß╗ün, t├¼m kiß║┐m/danh s├ích, chi tiß║┐t Customer, lß╗ïch sß╗¡ Order, CSRF, kh├│a/mß╗ƒ kh├│a, thu hß╗ôi Session, AuditLog/Notification v├á t├¡nh idempotent khi gß╗¡i lß║íi trß║íng th├íi.
- Kß║┐t luß║¡n: Admin Customer Management ─æ├ú v╞░ß╗út qua bß╗Ö kiß╗âm thß╗¡ local hiß╗çn c├│. Kh├┤ng thay ─æß╗òi Prisma schema hoß║╖c migration.


### Triß╗ân khai Admin Dashboard API ΓÇô 22/12/2026

- Bß╗ò sung `GET /api/v1/admin/dashboard` sau Admin authentication/authorization; query hß╗ù trß╗ú `period=day|month`, `from` v├á `to` YYYY-MM-DD, bß║»t buß╗Öc truyß╗ün ─æß╗º cß║╖p ng├áy, kiß╗âm tra ng├áy lß╗ïch hß╗úp lß╗ç v├á giß╗¢i hß║ín khoß║úng thß╗¥i gian.
- Dashboard trß║ú trend doanh thu/─æ╞ín theo ng├áy hoß║╖c th├íng tß╗½ BusinessStatistic; Top 5 Product theo DAILY_PRODUCT_SALES; tß╗ôn kho Variant ACTIVE thuß╗Öc Product ACTIVE vß╗¢i ng╞░ß╗íng low_stock_threshold (mß║╖c ─æß╗ïnh 5); sß╗æ Order hiß╗çn tß║íi theo tß╗½ng trß║íng th├íi.
- Doanh thu v├á tiß╗ün thß╗æng k├¬ trß║ú chuß╗ùi sß╗æ nguy├¬n ─æß╗â bß║úo to├án BigInt. Top Product d├╣ng dimensionLabelSnapshot, kh├┤ng phß╗Ñ thuß╗Öc Product c├▓n tß╗ôn tß║íi; bucket ng├áy/th├íng li├¬n tß╗Ñc kß╗â cß║ú bucket kh├┤ng c├│ dß╗» liß╗çu.
- ─É├ú bß╗ò sung Zod validation tests v├á HTTP E2E bao phß╗º Guest 401, Customer 403, Admin dashboard, trend, Top Product, status summary, date validation v├á monthly bucket; Development Guard task `npm run test:admin-dashboard`.
- ─É├ú cß║¡p nhß║¡t API Design. Kh├┤ng thay ─æß╗òi Prisma schema/migration.
- **Trß║íng th├íi kiß╗âm thß╗¡:** ch╞░a chß║íy tr├¬n local/Dev DB; ch╞░a ─æ├ính dß║Ñu PASS. Ng╞░ß╗¥i d├╣ng cß║ºn chß║íy `npm run test:admin-dashboard` qua Development Guard.
- **Phß╗Ñ thuß╗Öc thß╗æng k├¬ (─æ├ú triß╗ân khai tr├¬n nh├ính hiß╗çn tß║íi):** Checkout ghi DAILY_ORDER_COUNT trong transaction tß║ío Order; Admin Order Lifecycle ghi DAILY_REVENUE v├á DAILY_PRODUCT_SALES c├╣ng transaction chuyß╗ân SHIPPING ΓåÆ DELIVERED. Cß║ºn chß║íy hß╗ôi quy `test:customer-checkout`, `test:admin-order`, `test:admin-dashboard` ─æß╗â x├íc nhß║¡n t├¡ch hß╗úp thß╗▒c tß║┐ tr├¬n Development DB.


#### Sß╗¡a lß╗ùi kiß╗âm thß╗¡ Admin Dashboard ΓÇô 22/12/2026

- Ng╞░ß╗¥i d├╣ng ─æ├ú chß║íy `npm run test:admin-dashboard`: 4/5 tests PASS; HTTP E2E fail tß║íi assertion ng├áy lß╗ïch kh├┤ng hß╗úp lß╗ç do test kß╗│ vß╗ìng HTTP 422 trong khi `validateQuery()` cß╗ºa backend ─æang quy ─æß╗ïnh query validation errors trß║ú HTTP 400 (`BAD_REQUEST`). ─É├óy l├á kh├íc biß╗çt giß╗»a kß╗│ vß╗ìng test v├á hß╗úp ─æß╗ông middleware hiß╗çn h├ánh, kh├┤ng phß║úi lß╗ùi truy vß║Ñn Dashboard.
- ─É├ú sß╗¡a assertion cß╗ºa HTTP E2E vß╗ü 400 ─æß╗â thß╗æng nhß║Ñt vß╗¢i `validateQuery()`; kh├┤ng thay ─æß╗òi h├ánh vi API hoß║╖c middleware d├╣ng chung.
- ─É├ú c├┤ lß║¡p BusinessStatistic fixtures: ng├áy test ─æ╞░ß╗úc tß║ío ─æß╗Öng theo UUID v├á cleanup chß╗ë x├│a c├íc d├▓ng c├│ `dimensionLabelSnapshot` chß╗⌐a suffix ri├¬ng cß╗ºa test, thay v├¼ x├│a to├án bß╗Ö thß╗æng k├¬ trong mß╗Öt khoß║úng ng├áy cß╗æ ─æß╗ïnh. ─Éiß╗üu n├áy tr├ính x├│a nhß║ºm dß╗» liß╗çu thß╗æng k├¬ kh├íc trong Development DB.
- Commit sß╗¡a: `6935a3c` (`test(admin): align dashboard query validation and isolate fixtures`).
- **Trß║íng th├íi:** ─æ├ú push l├¬n `feature/admin-customer-management`; chß╗¥ ng╞░ß╗¥i d├╣ng pull v├á chß║íy lß║íi `npm run test:admin-dashboard`. Ch╞░a ghi nhß║¡n PASS cho ─æß║┐n khi c├│ kß║┐t quß║ú chß║íy thß╗▒c tß║┐.


#### X├íc nhß║¡n kiß╗âm thß╗¡ Admin Dashboard ΓÇô 22/12/2026

- Ng╞░ß╗¥i d├╣ng ─æ├ú cß║¡p nhß║¡t nh├ính `feature/admin-customer-management` v├á chß║íy lß║íi `npm run test:admin-dashboard` qua Development Guard tr├¬n Development DB.
- **Kß║┐t quß║ú x├íc nhß║¡n: PASS 5/5 tests, FAIL 0, CANCELLED 0, SKIPPED 0, TODO 0.** Bß╗æn validation tests v├á mß╗Öt HTTP E2E ─æß╗üu PASS.
- HTTP E2E x├íc nhß║¡n quyß╗ün truy cß║¡p Dashboard, dß╗» liß╗çu trend theo kß╗│, Top Product ─æ├ú giao, tß╗òng quan tß╗ôn kho, sß╗æ l╞░ß╗úng Order theo trß║íng th├íi v├á validation date range/monthly bucket.
- Lß╗ùi assertion tr╞░ß╗¢c ─æ├│ ─æ├ú ─æ╞░ß╗úc xß╗¡ l├╜ bß║▒ng c├ích thß╗æng nhß║Ñt kß╗│ vß╗ìng HTTP 400 theo `validateQuery()`; fixture BusinessStatistic ─æ├ú ─æ╞░ß╗úc c├┤ lß║¡p theo suffix ri├¬ng ─æß╗â cleanup kh├┤ng x├│a dß╗» liß╗çu thß╗æng k├¬ ngo├ái test.
- **Kß║┐t luß║¡n:** Admin Dashboard read API ─æ├ú v╞░ß╗út qua bß╗Ö kiß╗âm thß╗¡ hiß╗çn c├│ tr├¬n Development DB. Phß║ºn writer tß╗½ Checkout v├á Order DELIVERED ─æ╞░ß╗úc t├¡ch hß╗úp sau ─æ├│ v├á ─æ├ú ─æ╞░ß╗úc x├íc nhß║¡n bß║▒ng kiß╗âm thß╗¡ hß╗ôi quy tß║íi mß╗Ñc b├¬n d╞░ß╗¢i.
- Kh├┤ng thay ─æß╗òi Prisma schema hoß║╖c migration trong ─æß╗út sß╗¡a test n├áy.


### T├¡ch hß╗úp Admin Order Lifecycle v├á BusinessStatistic writers v├áo nh├ính Dashboard (22/12/2026)

- Tiß║┐p tß╗Ñc trß╗▒c tiß║┐p tr├¬n nh├ính `feature/admin-customer-management`; kh├┤ng merge hoß║╖c thay ─æß╗òi `main`.
- T├¡ch hß╗úp c├íc endpoint Admin Order Lifecycle v├áo `admin-order.routes.js` v├á controller:
  - `POST /api/v1/admin/orders/:orderId/confirm`: PENDING_CONFIRMATION ΓåÆ CONFIRMED.
  - `POST /api/v1/admin/orders/:orderId/ship`: CONFIRMED ΓåÆ SHIPPING.
  - `POST /api/v1/admin/orders/:orderId/delivery-failures`: ghi nhß║¡n tß╗æi ─æa ba lß║ºn giao thß║Ñt bß║íi.
  - `POST /api/v1/admin/orders/:orderId/cancel`: chß╗ë hß╗ºy ─æ╞ín SHIPPING sau ─æ├║ng ba lß║ºn thß║Ñt bß║íi; ho├án tß╗ôn kho v├á Coupon trong transaction.
  - `POST /api/v1/admin/orders/:orderId/deliver`: SHIPPING ΓåÆ DELIVERED.
  - `POST /api/v1/admin/orders/:orderId/confirm-payment`: chß╗ë x├íc nhß║¡n COD khi DELIVERED + UNPAID.
- Checkout hiß╗çn c├│ ghi `DAILY_ORDER_COUNT` c├╣ng transaction tß║ío Order. Luß╗ông DELIVERED ─æ╞░ß╗úc t├¡ch hß╗úp ghi `DAILY_REVENUE` theo `Order.totalAmount` v├á `DAILY_PRODUCT_SALES` theo tß╗òng sß╗æ l╞░ß╗úng tß╗½ng Product, c├╣ng transaction cß║¡p nhß║¡t trß║íng th├íi Order v├á OrderStatusHistory.
- Chß╗æng ghi tr├╣ng: Order ─æ╞░ß╗úc kh├│a bß║▒ng `SELECT ... FOR UPDATE`; chß╗ë cho ph├⌐p chuyß╗ân tß╗½ SHIPPING sang DELIVERED mß╗Öt lß║ºn. Nß║┐u transaction thß║Ñt bß║íi, thay ─æß╗òi trß║íng th├íi v├á c├íc BusinessStatistic c├╣ng rollback.
- T├¡ch hß╗úp bß╗Ö validation v├á HTTP E2E Admin Order Lifecycle, bao gß╗ôm quyß╗ün truy cß║¡p, reject/ho├án kho/Coupon, confirm ΓåÆ ship ΓåÆ ba delivery failures ΓåÆ cancel, deliver/thß╗æng k├¬ v├á COD payment.
- ─É├ú ─æß╗ông bß╗Ö m├ú nguß╗ôn tß╗½ nh├ính `feature/admin-order-lifecycle` theo tß╗½ng file v├áo nh├ính hiß╗çn tß║íi; kh├┤ng merge to├án bß╗Ö branch v├á kh├┤ng ─æ╞░a c├íc thay ─æß╗òi kh├┤ng li├¬n quan v├áo.
- C├íc file t├¡ch hß╗úp: `admin-order.service.js`, `admin-order.controller.js`, `admin-order.routes.js`, `admin-order.validation.js`, `admin-order.validation.test.js`, `admin-order.http.e2e.test.js`.
- Kh├┤ng thay ─æß╗òi Prisma schema/migration; kh├┤ng thay ─æß╗òi `main`.
- **Kß║┐t quß║ú kiß╗âm thß╗¡ t├¡ch hß╗úp do ng╞░ß╗¥i d├╣ng x├íc nhß║¡n (22/12/2026):**
  - `npm run test:admin-dashboard`: **5/5 PASS**, 0 fail/cancelled/skipped/todo.
  - `npm run test:customer-checkout`: **7/7 PASS**, 0 fail/cancelled/skipped/todo.
  - `npm run test:admin-order`: **4/4 PASS**, 0 fail/cancelled/skipped/todo.
  - Tß╗òng cß╗Öng **16/16 test PASS** tr├¬n Development DB sau khi pull commit t├¡ch hß╗úp.
  - Admin Order E2E ─æ╞░ß╗úc viß║┐t th├ánh mß╗Öt test tß╗òng hß╗úp; b├¬n trong test c├│ thß╗▒c thi confirm ΓåÆ ship ΓåÆ ba delivery failures ΓåÆ cancel, sau ─æ├│ mß╗Öt ─æ╞ín ri├¬ng ─æi qua deliver ΓåÆ kiß╗âm tra DAILY_REVENUE/DAILY_PRODUCT_SALES ΓåÆ confirm-payment COD. V├¼ vß║¡y sß╗æ l╞░ß╗úng 4 test hiß╗ân thß╗ï kh├┤ng c├│ ngh─⌐a chß╗ë kiß╗âm tra Reject.
- **Kß║┐t luß║¡n:** t├¡ch hß╗úp Checkout writer `DAILY_ORDER_COUNT`, Admin Order Lifecycle v├á Dashboard readers/writers ─æ├ú v╞░ß╗út qua ba bß╗Ö kiß╗âm thß╗¡ hß╗ôi quy hiß╗çn c├│ tr├¬n Development DB. Kh├┤ng thay ─æß╗òi Prisma schema/migration.


#### X├íc nhß║¡n kiß╗âm thß╗¡ hß╗ôi quy t├¡ch hß╗úp Checkout, Admin Order Lifecycle v├á Dashboard ΓÇô 22/12/2026

- Ng╞░ß╗¥i d├╣ng ─æ├ú pull cß║¡p nhß║¡t mß╗¢i nhß║Ñt cß╗ºa `feature/admin-customer-management` v├á chß║íy ─æß╗º ba Development Guard tasks tr├¬n Development DB.
- Kß║┐t quß║ú: `test:admin-dashboard` **5/5 PASS**; `test:customer-checkout` **7/7 PASS**; `test:admin-order` **4/4 PASS**. Tß╗òng cß╗Öng **16/16 PASS**, kh├┤ng c├│ fail/cancelled/skipped/todo.
- Admin Order HTTP E2E l├á mß╗Öt test tß╗òng hß╗úp. Trong c├╣ng test, hß╗ç thß╗æng ─æ├ú x├íc nhß║¡n Reject/ho├án kho/Coupon; Confirm ΓåÆ Ship ΓåÆ ghi ba lß║ºn giao thß║Ñt bß║íi ΓåÆ Cancel v├á ho├án kho; mß╗Öt ─æ╞ín kh├íc chuyß╗ân DELIVERED, ghi DAILY_REVENUE v├á DAILY_PRODUCT_SALES, sau ─æ├│ x├íc nhß║¡n COD payment. V├¼ thß║┐ output 4/4 vß║½n bao gß╗ôm c├íc b╞░ß╗¢c lifecycle ─æ╞░ß╗úc assert b├¬n trong test E2E.
- Checkout E2E x├íc nhß║¡n tß║ío Order v├á trß╗½ tß╗ôn kho/idempotency theo c├íc assertion hiß╗çn c├│; Dashboard E2E x├íc nhß║¡n ─æß╗ìc trend, Top Product ─æ├ú giao, tß╗ôn kho, trß║íng th├íi ─æ╞ín v├á validation.
- **Kß║┐t luß║¡n:** t├¡ch hß╗úp BusinessStatistic writers v├á Dashboard readers ─æ├ú v╞░ß╗út qua kiß╗âm thß╗¡ hß╗ôi quy hiß╗çn c├│ tr├¬n Development DB. Ch╞░a c├│ thay ─æß╗òi Prisma schema/migration; `main` kh├┤ng bß╗ï thay ─æß╗òi hoß║╖c merge.


### X├íc nhß║¡n kiß╗âm thß╗¡ hß╗ôi quy c├íc module Customer v├á Admin ΓÇô 22/12/2026

- Ng╞░ß╗¥i d├╣ng x├íc nhß║¡n to├án bß╗Ö s├íu Development Guard tasks ─æ╞░ß╗úc y├¬u cß║ºu trong ─æß╗út hß╗ôi quy ─æß╗üu chß║íy ho├án tß║Ñt v├á PASS tr├¬n Development DB:
  - `npm run test:customer-cart`: **5/5 PASS**.
  - `npm run test:customer-order`: **7/7 PASS**.
  - `npm run test:customer-profile`: **7/7 PASS**.
  - `npm run test:admin-customer`: **5/5 PASS**.
  - `npm run test:admin-inventory`: **4/4 PASS**.
  - `npm run test:admin-product`: **4/4 PASS**.
- Tß╗òng cß╗Öng **32/32 tests PASS** theo kß║┐t quß║ú c├íc suite; kh├┤ng ghi nhß║¡n lß╗ùi trong x├íc nhß║¡n cß╗ºa ng╞░ß╗¥i d├╣ng.
- **Kß║┐t luß║¡n:** Customer Cart, Customer Order, Customer Profile/Address/Account Deletion, Admin Customer Management, Admin Inventory Read v├á Admin Product Stock/Status ─æ├ú v╞░ß╗út qua ─æß╗út kiß╗âm thß╗¡ hß╗ôi quy sau khi t├¡ch hß╗úp v├áo nh├ính `feature/admin-customer-management`.
- Ch╞░a thay ─æß╗òi Prisma schema/migration v├á kh├┤ng merge v├áo `main`.


### Admin Order List & Detail API ΓÇô triß╗ân khai ban ─æß║ºu (22/12/2026)

- ─É├ú bß╗ò sung `GET /api/v1/admin/orders` v├á `GET /api/v1/admin/orders/:orderId` theo API Design tr├¬n nh├ính `feature/admin-customer-management`.
- Danh s├ích hß╗ù trß╗ú ph├ón trang (page/limit), t├¼m theo OrderCode v├á th├┤ng tin Customer, lß╗ìc status/paymentStatus/khoß║úng ng├áy, sß║»p xß║┐p createdAt/totalAmount/orderCode.
- Chi tiß║┐t trß║ú Customer, OrderItems snapshot, ─æß╗ïa chß╗ë nhß║¡n h├áng snapshot, Coupon snapshot, CODPayment, OrderStatusHistory v├á DeliveryFailure.
- BigInt cß╗ºa subtotal/discountAmount/shippingFee/totalAmount/lineTotal/COD amount ─æ╞░ß╗úc serialize th├ánh chuß╗ùi; loß║íi bß╗Å idempotencyKey/requestHash v├á c├íc ID t├ái khoß║ún Admin nß╗Öi bß╗Ö khß╗Åi response chi tiß║┐t.
- ─É├ú bß╗ò sung validation cho query list v├á test validation; HTTP E2E bß╗ò sung kiß╗âm tra Guest 401, Customer 403, Admin list/detail 200, snapshot/BigInt serialization v├á kh├┤ng lß╗Ö idempotencyKey/requestHash; ─æ├ú ─æß╗ông bß╗Ö API Design.
- **Trß║íng th├íi kiß╗âm thß╗¡:** Test mß╗¢i ─æ├ú ─æ╞░ß╗úc bß╗ò sung nh╞░ng ch╞░a x├íc nhß║¡n chß║íy tr├¬n Dev DB/HTTP E2E; cß║ºn chß║íy `npm run test:admin-order` sau khi pull commit mß╗¢i (nh├ính n├áy kh├┤ng khai b├ío script `test:order-regression`; script ─æ├│ thuß╗Öc nh├ính test ri├¬ng). Ch╞░a c├│ thay ─æß╗òi Prisma Schema/migration; kh├┤ng thao t├íc Official DB; kh├┤ng merge v├áo main.


#### Sß╗¡a HTTP method trong Admin Order E2E ΓÇô 22/12/2026

- Ng╞░ß╗¥i d├╣ng chß║íy `npm run test:admin-order`: 5 validation tests PASS; HTTP E2E lß╗ùi khi parse response HTML th├ánh JSON.
- ─É├ú truy nguy├¬n nguy├¬n nh├ón: helper `request()` trong `backend/test/admin-order.http.e2e.test.js` mß║╖c ─æß╗ïnh gß╗¡i POST cho mß╗ìi endpoint, trong khi c├íc b╞░ß╗¢c kiß╗âm tra Admin Order list/detail cß║ºn GET. C├íc request GET sai method n├¬n kh├┤ng ─æi v├áo route ─æß╗ìc dß╗» liß╗çu v├á nhß║¡n HTML response.
- ─É├ú sß╗¡a helper nhß║¡n tham sß╗æ `method` t├╣y chß╗ìn (mß║╖c ─æß╗ïnh POST ─æß╗â giß╗» nguy├¬n c├íc request lifecycle) v├á chuyß╗ân n─âm request ─æß╗ìc danh s├ích/chi tiß║┐t/kiß╗âm tra quyß╗ün sang GET.
- Commit sß╗¡a: `26993e7623dcb75ddbe5db867a398b3bd7851a00` (`test(orders): use GET for admin order read endpoints`).
- **Trß║íng th├íi:** ─æ├ú push l├¬n `feature/admin-customer-management`; cß║ºn pull commit mß╗¢i v├á chß║íy lß║íi `npm run test:admin-order` tr├¬n Development DB ─æß╗â x├íc nhß║¡n to├án bß╗Ö HTTP E2E. Ch╞░a ghi nhß║¡n PASS sau bß║ún sß╗¡a n├áy. Kh├┤ng thay ─æß╗òi API runtime, Prisma schema/migration hoß║╖c `main`.


#### X├íc nhß║¡n Admin Order List & Detail HTTP E2E ΓÇô 22/12/2026

- Ng╞░ß╗¥i d├╣ng ─æ├ú pull commit sß╗¡a HTTP method v├á chß║íy lß║íi `npm run test:admin-order` qua Development Guard tr├¬n Development DB.
- **Kß║┐t quß║ú x├íc nhß║¡n: 6/6 tests PASS, FAIL 0, CANCELLED 0, SKIPPED 0, TODO 0.** Bao gß╗ôm n─âm validation tests v├á mß╗Öt HTTP E2E tß╗òng hß╗úp.
- HTTP E2E ─æ├ú v╞░ß╗út qua c├íc assertion Guest 401, Customer 403, Admin list/detail 200, t├¼m kiß║┐m/ph├ón trang, Order snapshot, BigInt serialization, ß║⌐n idempotencyKey/requestHash, Reject/ho├án kho/Coupon, chß╗æng ho├án kho hai lß║ºn, Confirm ΓåÆ Ship ΓåÆ delivery failures ΓåÆ Cancel, Deliver ΓåÆ cß║¡p nhß║¡t BusinessStatistic v├á x├íc nhß║¡n COD payment.
- **Kß║┐t luß║¡n:** Admin Order List & Detail API c├╣ng Admin Order Lifecycle ─æ├ú v╞░ß╗út qua suite hiß╗çn c├│ tr├¬n Development DB. Kh├┤ng thay ─æß╗òi Prisma schema/migration; kh├┤ng merge v├áo `main`.


## Cß║¡p nhß║¡t Giai ─æoß║ín 4 ΓÇô Coupon Management (22/12/2026)

- Bß║»t ─æß║ºu triß╗ân khai tr├¬n nh├ính feature/admin-customer-management; kh├┤ng merge v├áo main.
- ─É├ú x├íc nhß║¡n Prisma Schema hiß╗çn c├│ Coupon, CouponStatus, DiscountType, c├íc tr╞░ß╗¥ng BigInt v├á quan hß╗ç Order; phß║ím vi API hiß╗çn tß║íi kh├┤ng y├¬u cß║ºu thay ─æß╗òi schema hoß║╖c migration.
- ─É├ú bß╗ò sung module backend/src/modules/coupons: validation Zod, service, controller v├á route groups cho public, Customer v├á Admin.
- Endpoint ─æ├ú mount: GET /api/v1/coupons, POST /api/v1/coupons/validate, Admin CRUD/status tß║íi /api/v1/admin/coupons.
- Coupon validate lß║Ñy Customer tß╗½ Session v├á Cart tß╗½ Database; tß╗▒ t├¡nh subtotal theo gi├í hiß╗çn tß║íi, kh├┤ng nhß║¡n customerId/subtotal tß╗½ Client, kh├┤ng reserve v├á kh├┤ng t─âng usedCount.
- Admin create/list/detail/update/status; chuß║⌐n h├│a code uppercase, BigInt serialize th├ánh chuß╗ùi, kh├│a Coupon row khi update/status v├á kh├┤ng cho hß║í usageLimit d╞░ß╗¢i usedCount.
- ─É├ú th├¬m npm run test:coupons v├á unit tests cho validation request schemas. ─É├ú ─æß╗ông bß╗Ö chi tiß║┐t hß╗úp ─æß╗ông Coupon v├áo docs/design/api-design.md.
- **Ch╞░a x├íc nhß║¡n kiß╗âm thß╗¡ runtime/HTTP E2E** v├¼ cß║ºn chß║íy trong m├┤i tr╞░ß╗¥ng local Development Guard; ch╞░a ghi nhß║¡n PASS. B╞░ß╗¢c tiß║┐p theo l├á chß║íy npm run test:coupons, bß╗ò sung HTTP E2E cho public/customer/admin, xß╗¡ l├╜ lß╗ùi ph├ít hiß╗çn v├á cß║¡p nhß║¡t kß║┐t quß║ú. Kh├┤ng thao t├íc official DB; kh├┤ng tß║ío migration.

#### Coupon Management ΓÇô kiß╗âm thß╗¡ validation v├á bß╗ò sung HTTP E2E (22/12/2026)

- Ng╞░ß╗¥i d├╣ng ─æ├ú chß║íy `npm run test:coupons` tr├¬n Development Guard; kß║┐t quß║ú **5/5 PASS**, 0 fail/cancelled/skipped/todo. ─É├óy l├á bß╗Ö kiß╗âm thß╗¡ Zod request schemas, ch╞░a phß║úi kiß╗âm thß╗¡ API/Database.
- Trong qu├í tr├¼nh chuß║⌐n bß╗ï HTTP E2E, r├á so├ít route ph├ít hiß╗çn `coupon.routes.js` ─æang d├╣ng `authenticate` v├á `authorize` nh╞░ng thiß║┐u import hai middleware. ─É├ú bß╗ò sung import; ─æ├óy l├á lß╗ùi c├│ thß╗â l├ám module Coupon kh├┤ng khß╗ƒi tß║ío ─æ╞░ß╗úc khi load routes.
- Bß╗ò sung `backend/test/coupon.http.e2e.test.js` ─æß╗â kiß╗âm tra public list, Guest 401, Customer 403 khi gß╗ìi Admin, Admin tß║ío/list/detail/update/status, Customer validate y├¬u cß║ºu CSRF v├á trß║ú CART_EMPTY khi ch╞░a c├│ Cart.
- ─É╞░a HTTP E2E v├áo Development Guard task `npm run test:coupons`; ─æß╗ông thß╗¥i bß╗ò sung ─æ╞░ß╗¥ng dß║½n `/api/v1/coupons` v├áo nh├│m structured API error ─æß╗â lß╗ùi kh├┤ng dß╗▒ kiß║┐n c├│ response JSON thß╗æng nhß║Ñt.
- Fixture Coupon ─æ╞░ß╗úc cleanup theo code duy nhß║Ñt cß╗ºa test, kß╗â cß║ú khi assertion lß╗ùi tr╞░ß╗¢c khi nhß║¡n ID.
- C├íc cß║¡p nhß║¡t ─æ├ú push tuß║ºn tß╗▒ l├¬n `feature/admin-customer-management`; **HTTP E2E ch╞░a ─æ╞░ß╗úc chß║íy tr├¬n m├íy local/Dev DB, ch╞░a ghi nhß║¡n PASS**. Cß║ºn pull commit mß╗¢i nhß║Ñt v├á chß║íy lß║íi `npm run test:coupons`; nß║┐u c├│ lß╗ùi sß║╜ tiß║┐p tß╗Ñc sß╗¡a tr├¬n c├╣ng nh├ính.
- Kh├┤ng thay ─æß╗òi Prisma Schema/migration, kh├┤ng thao t├íc Official DB v├á kh├┤ng merge v├áo `main`.


#### Sß╗¡a assertion chuß║⌐n h├│a Coupon code trong HTTP E2E ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng chß║íy `npm run test:coupons`: 5/5 validation tests PASS; HTTP E2E ph├ít hiß╗çn assertion so s├ính `coupon.code` vß╗¢i `payload.code` nguy├¬n bß║ún.
- API ─æ├ú chuß║⌐n h├│a Coupon code th├ánh chß╗» hoa theo thiß║┐t kß║┐; test tß║ío code c├│ suffix UUID chß╗⌐a chß╗» th╞░ß╗¥ng n├¬n kß╗│ vß╗ìng ban ─æß║ºu kh├┤ng ph├╣ hß╗úp vß╗¢i hß╗úp ─æß╗ông API. ─É├óy l├á lß╗ùi assertion trong test, kh├┤ng phß║úi lß╗ùi xß╗¡ l├╜ Coupon.
- ─É├ú sß╗¡a HTTP E2E so s├ính `coupon.code` vß╗¢i `payload.code.toUpperCase()`; kh├┤ng thay ─æß╗òi runtime API, DB hoß║╖c schema.
- Commit sß╗¡a: `14df53dbea5da249752e5792cb88ac42221db7dc` (`test(coupons): expect normalized uppercase code`).
- **Trß║íng th├íi:** ─æ├ú push l├¬n `feature/admin-customer-management`; chß╗¥ ng╞░ß╗¥i d├╣ng pull v├á chß║íy lß║íi `npm run test:coupons`. HTTP E2E ch╞░a ─æ╞░ß╗úc x├íc nhß║¡n PASS sau bß║ún sß╗¡a.
- Kh├┤ng thao t├íc Official DB, kh├┤ng tß║ío migration v├á kh├┤ng merge v├áo `main`.


#### X├íc nhß║¡n kiß╗âm thß╗¡ Coupon Management ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng ─æ├ú pull bß║ún sß╗¡a assertion chuß║⌐n h├│a Coupon code v├á chß║íy lß║íi `npm run test:coupons` qua Development Guard tr├¬n Development DB.
- **Kß║┐t quß║ú x├íc nhß║¡n: 6/6 tests PASS, FAIL 0, CANCELLED 0, SKIPPED 0, TODO 0.**
- N─âm validation tests v├á HTTP E2E tß╗òng hß╗úp ─æß╗üu PASS. HTTP E2E x├íc nhß║¡n public coupon list, Guest 401, Customer 403 khi truy cß║¡p Admin, Admin create/list/detail/update/status, CSRF cho Admin mutation v├á Customer validate, c├╣ng CART_EMPTY khi Customer ch╞░a c├│ Cart.
- Lß╗ùi tr╞░ß╗¢c ─æ├│ chß╗ë nß║▒m ß╗ƒ kß╗│ vß╗ìng test ch╞░a chuyß╗ân code sang uppercase; ─æ├ú sß╗¡a assertion theo hß╗úp ─æß╗ông API. Kh├┤ng thay ─æß╗òi runtime API hoß║╖c Prisma Schema/migration.
- **Kß║┐t luß║¡n:** Coupon validation v├á c├íc API public/Customer/Admin ─æ├ú v╞░ß╗út qua bß╗Ö kiß╗âm thß╗¡ hiß╗çn c├│ tr├¬n Development DB. Cß║ºn tiß║┐p tß╗Ñc kiß╗âm thß╗¡ t├¡ch hß╗úp Coupon vß╗¢i Checkout v├á Order lifecycle trong ─æß╗út regression tß╗òng thß╗â.
- Kh├┤ng thao t├íc Official DB v├á kh├┤ng merge v├áo `main`.


### Bß╗ò sung kiß╗âm thß╗¡ t├¡ch hß╗úp Coupon ΓÇô Checkout v├á Order Cancellation (23/12/2026)

- R├á so├ít m├ú nguß╗ôn x├íc nhß║¡n Checkout kh├│a Coupon row bß║▒ng `SELECT ... FOR UPDATE`, kiß╗âm tra trß║íng th├íi/thß╗¥i hß║ín/usageLimit, t├¡nh lß║íi mß╗⌐c giß║úm theo subtotal server-side v├á t─âng `usedCount` trong c├╣ng transaction tß║ío Order/trß╗½ tß╗ôn kho. Request replay ─æ╞░ß╗úc tra cß╗⌐u theo cß║╖p Customer + Idempotency-Key v├á requestHash tr╞░ß╗¢c khi chß║íy nghiß╗çp vß╗Ñ, n├¬n kh├┤ng ─æ╞░ß╗úc ti├¬u thß╗Ñ Coupon lß║ºn nß╗»a.
- Bß╗ò sung Checkout HTTP E2E: hai request ─æß╗ông thß╗¥i c├╣ng Idempotency-Key c├│ Coupon phß║úi chß╗ë tß║ío mß╗Öt Order, trß║ú mß╗Öt response tß║ío mß╗¢i v├á mß╗Öt response replay, chß╗ë t─âng `usedCount` mß╗Öt lß║ºn v├á chß╗ë ghi mß╗Öt InventoryAdjustment.
- Bß╗ò sung Customer Order HTTP E2E: ─æ╞ín c├│ Coupon khi Customer hß╗ºy PENDING_CONFIRMATION phß║úi ho├án `usedCount` vß╗ü ─æ├║ng gi├í trß╗ï tr╞░ß╗¢c ─æ├│; request hß╗ºy lß║╖p lß║íi phß║úi bß╗ï tß╗½ chß╗æi v├á kh├┤ng ho├án tß╗ôn kho/Coupon lß║ºn hai.
- Bß╗ò sung Admin Order HTTP E2E: ─æ╞ín c├│ Coupon ─æi qua CONFIRMED ΓåÆ SHIPPING ΓåÆ ba lß║ºn giao thß║Ñt bß║íi ΓåÆ CANCELLED phß║úi ho├án `usedCount` ─æ├║ng mß╗Öt lß║ºn; lß║ºn gß╗ìi cancel lß║╖p lß║íi phß║úi bß╗ï tß╗½ chß╗æi, kh├┤ng thay ─æß╗òi tß╗ôn kho/Coupon/InventoryAdjustment.
- C├íc fixture mß╗¢i d├╣ng code UUID ri├¬ng v├á ─æ╞░ß╗úc cleanup theo ID; kh├┤ng thay ─æß╗òi runtime API, Prisma Schema hoß║╖c migration.
- C├íc commit test ─æ├ú push tuß║ºn tß╗▒ l├¬n `feature/admin-customer-management`:
  - `e1d67605bb2374fbd8c265a6b67642e71401e5ac` ΓÇô Customer cancellation restores Coupon usage.
  - `be4a649614cefff75e837e298d89384e1da5e8ad` ΓÇô Admin cancellation restores Coupon usage once.
  - `3b2cb6e8bca1d4eafdeb21882d0c861c63f8faa1` ΓÇô Checkout Coupon idempotency replay.
- **Trß║íng th├íi:** mß╗¢i bß╗ò sung test, ch╞░a x├íc nhß║¡n chß║íy tr├¬n m├íy local/Development DB. Sau khi pull cß║ºn chß║íy `npm run test:customer-checkout`, `npm run test:customer-order`, `npm run test:admin-order`; chß╗ë ─æ├ính dß║Ñu PASS khi nhß║¡n ─æ╞░ß╗úc output thß╗▒c tß║┐.
- Kh├┤ng thao t├íc Official DB, kh├┤ng tß║ío migration v├á kh├┤ng merge v├áo `main`.


### X├íc nhß║¡n chß║íy kiß╗âm thß╗¡ Coupon Lifecycle tr├¬n Development DB (23/12/2026)

Ng╞░ß╗¥i d├╣ng ─æ├ú chß║íy lß║íi ba bß╗Ö HTTP E2E sau khi pull c├íc commit bß╗ò sung v├á x├íc nhß║¡n tß║Ñt cß║ú ─æß╗üu PASS:

- `npm run test:customer-checkout`: **7/7 PASS** ΓÇô bao gß╗ôm Checkout d├╣ng Coupon v├á idempotency replay kh├┤ng ti├¬u thß╗Ñ Coupon lß║ºn hai.
- `npm run test:customer-order`: **7/7 PASS** ΓÇô bao gß╗ôm Customer hß╗ºy ─æ╞ín c├│ Coupon, ho├án l╞░ß╗út sß╗¡ dß╗Ñng ─æ├║ng mß╗Öt lß║ºn v├á chß╗æng hß╗ºy lß║╖p.
- `npm run test:admin-order`: **6/6 PASS** ΓÇô bao gß╗ôm Admin hß╗ºy ─æ╞ín sau ba lß║ºn giao thß║Ñt bß║íi, ho├án l╞░ß╗út sß╗¡ dß╗Ñng Coupon ─æ├║ng mß╗Öt lß║ºn v├á chß╗æng xß╗¡ l├╜ lß║╖p.
- Tß╗òng cß╗Öng ─æß╗út x├íc nhß║¡n n├áy: **20/20 test PASS**.- C├íc kiß╗âm thß╗¡ ─æ╞░ß╗úc x├íc nhß║¡n tr├¬n m├┤i tr╞░ß╗¥ng Development theo Development Guard; kh├┤ng thao t├íc Official DB, kh├┤ng thay ─æß╗òi Prisma Schema/migration v├á kh├┤ng merge v├áo `main`.
- Coupon Lifecycle qua Checkout ΓåÆ Customer Cancel ΓåÆ Admin Cancel hiß╗çn ─æ├ú c├│ kiß╗âm thß╗¡ E2E ─æ╞░ß╗úc ng╞░ß╗¥i d├╣ng x├íc nhß║¡n PASS.


### Bß╗ò sung lß╗çnh Backend Full Regression c├│ Development Guard (23/12/2026)

- ─É├ú bß╗ò sung lß╗çnh `npm run test:backend` ─æß╗â chß║íy tuß║ºn tß╗▒ to├án bß╗Ö 12 nh├│m kiß╗âm thß╗¡ backend hiß╗çn c├│: Catalog, Auth, Admin Product, Admin Inventory, Admin Order, Customer Checkout, Customer Order, Customer Cart, Customer Profile, Admin Customer, Admin Dashboard v├á Coupons.
- Runner chß╗ë nß║íp Development Environment mß╗Öt lß║ºn, sau ─æ├│ chß║íy tß╗½ng nh├│m bß║▒ng Node test runner; dß╗½ng ngay khi mß╗Öt nh├│m c├│ lß╗ùi v├á trß║ú exit code kh├íc 0. Chß║íy tuß║ºn tß╗▒ ─æß╗â tr├ính c├íc HTTP E2E fixtures tranh chß║Ñp t├ái nguy├¬n/port khi thß╗▒c thi song song.
- Lß╗çnh ─æi qua `scripts/run-development-task.js`, do ─æ├│ vß║½n sß╗¡ dß╗Ñng Development Guard; kh├┤ng gß╗ìi Prisma trß╗▒c tiß║┐p v├á kh├┤ng thay ─æß╗òi c╞í chß║┐ bß║úo vß╗ç Official DB.
- C├íc commit:
  - `5f38703` ΓÇô th├¬m orchestration task v├áo Development Guard runner.
  - `e0a8eb0` ΓÇô expose script `test:backend` trong package.json.
  - Commit kß║┐ tiß║┐p ΓÇô chß╗ënh ─æß╗ïnh dß║íng log cß╗ºa runner.
- **Trß║íng th├íi:** mß╗¢i bß╗ò sung, ch╞░a x├íc nhß║¡n chß║íy to├án bß╗Ö tr├¬n m├íy local. Cß║ºn pull nh├ính v├á chß║íy `npm run test:backend`; nß║┐u nh├│m n├áo fail, runner sß║╜ dß╗½ng tß║íi nh├│m ─æ├│ ─æß╗â sß╗¡a v├á chß║íy lß║íi.
- Kh├┤ng thay ─æß╗òi API runtime, Prisma Schema/migration, kh├┤ng thao t├íc Official DB v├á kh├┤ng merge v├áo `main`.


### X├íc nhß║¡n Backend Full Regression ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng x├íc nhß║¡n ─æ├ú cß║Ñu h├¼nh biß║┐n m├┤i tr╞░ß╗¥ng kiß╗âm thß╗¡ Admin cß║ºn thiß║┐t v├á chß║íy ho├án tß║Ñt lß╗çnh `npm run test:backend` tr├¬n Development DB qua Development Guard.
- **Kß║┐t quß║ú: cß║ú 12/12 nh├│m kiß╗âm thß╗¡ Backend Full Regression ─æß╗üu PASS**, kh├┤ng c├▓n nh├│m n├áo chß║╖n runner:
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
- ─É├óy l├á lß║ºn x├íc nhß║¡n chß║íy hß╗ôi quy tß╗òng hß╗úp to├án bß╗Ö c├íc nh├│m backend ─æ├ú ─æ╞░ß╗úc ─æ─âng k├╜ trong `test:backend`; kß║┐t quß║ú x├íc nhß║¡n dß╗▒a tr├¬n th├┤ng b├ío ho├án tß║Ñt cß╗ºa ng╞░ß╗¥i d├╣ng.
- Sß╗▒ cß╗æ tr╞░ß╗¢c ─æ├│ ß╗ƒ Catalog HTTP E2E do thiß║┐u `NNKB_E2E_ADMIN_PASSWORD` trong m├┤i tr╞░ß╗¥ng tiß║┐n tr├¼nh test, kh├┤ng phß║úi lß╗ùi nghiß╗çp vß╗Ñ/API. Sau khi cß║Ñu h├¼nh biß║┐n m├┤i tr╞░ß╗¥ng, ng╞░ß╗¥i d├╣ng x├íc nhß║¡n to├án bß╗Ö c├íc nh├│m ─æß╗üu PASS.
- **Kß║┐t luß║¡n:** Backend Full Regression ─æ├ú PASS tr├¬n Development DB. Tiß║┐p tß╗Ñc giai ─æoß║ín audit tß╗òng thß╗â v├á r├á so├ít ti├¬u ch├¡ b├án giao; ch╞░a tß╗▒ ─æß╗Öng kß║┐t luß║¡n to├án bß╗Ö Giai ─æoß║ín 4 ho├án tß║Ñt chß╗ë dß╗▒a tr├¬n test runner.
- Kh├┤ng thao t├íc Official DB, kh├┤ng thay ─æß╗òi Prisma Schema/migration v├á kh├┤ng merge v├áo `main`. Nh├ính l├ám viß╗çc vß║½n l├á `feature/admin-customer-management`.


### Backend Audit tß╗òng thß╗â ΓÇô ─Éß╗út 1: Security v├á transaction (23/12/2026)

- R├á so├ít trß╗▒c tiß║┐p m├ú nguß╗ôn tr├¬n nh├ính `feature/admin-customer-management`: Express app/server, Auth/Session, CORS, CSRF, authentication/authorization, validation/error middleware v├á route groups cß╗ºa Auth, Admin, Customer, Cart, Order, Coupon, AI.
- X├íc nhß║¡n route Admin ─æ╞░ß╗úc bß║úo vß╗ç tß║¡p trung bß║▒ng `authenticate` + `authorize('ADMIN')`; route Customer y├¬u cß║ºu ─æ├║ng role; c├íc mutation nghiß╗çp vß╗Ñ c├│ CSRF protection. Login c├│ rate limit; ─æ─âng nhß║¡p Admin thu hß╗ôi c├íc Admin session c┼⌐ trong advisory lock.
- R├á so├ít luß╗ông Auth: session regeneration khi login/register, session save tr╞░ß╗¢c response, password change thu hß╗ôi session kh├íc; account bß╗ï LOCKED hoß║╖c kh├┤ng c├▓n ACTIVE sß║╜ bß╗ï tß╗½ chß╗æi v├á session bß╗ï destroy khi authenticate.
- R├á so├ít luß╗ông Checkout/Order: variant ─æ╞░ß╗úc kh├│a theo thß╗⌐ tß╗▒ ID tr╞░ß╗¢c khi trß╗½ kho; Coupon ─æ╞░ß╗úc kh├│a row tr╞░ß╗¢c khi kiß╗âm tra usage v├á t─âng usedCount; idempotency key + requestHash chß╗æng tß║ío ─æ╞ín/ti├¬u thß╗Ñ Coupon tr├╣ng; Customer/Admin cancellation kh├│a Order v├á cß║¡p nhß║¡t tß╗ôn kho, InventoryAdjustment, Coupon usage, Order status/history trong c├╣ng transaction.
- R├á so├ít Admin delivery failure: Order ─æ╞░ß╗úc kh├│a tr╞░ß╗¢c khi ─æß║┐m/tß║ío DeliveryFailure, ng─ân c├íc request ─æß╗ông thß╗¥i v╞░ß╗út ng╞░ß╗íng nghiß╗çp vß╗Ñ; deliver cß║¡p nhß║¡t thß╗æng k├¬ v├á trß║íng th├íi ─æ╞ín trong c├╣ng transaction.
- R├á so├ít Cart sync d├╣ng Serializable transaction v├á idempotency snapshot; c├íc thao t├íc Address kh├│a Account row ─æß╗â tuß║ºn tß╗▒ h├│a thay ─æß╗òi default address/giß╗¢i hß║ín sß╗æ ─æß╗ïa chß╗ë.
- R├á so├ít upload AI: giß╗¢i hß║ín file 10 MB, chß╗ë nhß║¡n JPEG/PNG, kiß╗âm tra magic bytes bß║▒ng file-type, rate limit/concurrency middleware v├á deadline 30 gi├óy.
- **Kß║┐t quß║ú ─æß╗út 1:** ch╞░a x├íc nhß║¡n lß╗ùi bß║úo mß║¡t nghi├¬m trß╗ìng hoß║╖c lß╗ùi transaction c├│ thß╗â t├íi hiß╗çn tß╗½ c├íc phß║ºn ─æ├ú r├á so├ít; ch╞░a sß╗¡a runtime code ─æß╗â tr├ính thay ─æß╗òi kh├┤ng c├│ c─ân cß╗⌐.
- **─Éiß╗âm cß║ºn x├íc minh ß╗ƒ ─æß╗út tiß║┐p theo:** x├│a t├ái khoß║ún Customer hiß╗çn chß║╖n ─æ╞ín ─æang hoß║ít ─æß╗Öng, nh╞░ng quan hß╗ç Account ΓåÆ Order trong Prisma d├╣ng `onDelete: Cascade`; v├¼ vß║¡y c├íc ─æ╞ín lß╗ïch sß╗¡ c├│ thß╗â bß╗ï x├│a c├╣ng t├ái khoß║ún. Cß║ºn ─æß╗æi chiß║┐u y├¬u cß║ºu nghiß╗çp vß╗Ñ/ch├¡nh s├ích l╞░u trß╗» tr╞░ß╗¢c khi kß║┐t luß║¡n ─æ├óy l├á h├ánh vi mong muß╗æn hay cß║ºn thay ─æß╗òi.
- Tiß║┐p tß╗Ñc audit: Admin Product/Inventory/Catalog, AI service boundary, response data exposure, database indexes/constraints, API Design ─æß╗æi chiß║┐u implementation, production configuration v├á test gaps. Ch╞░a kß║┐t luß║¡n ho├án tß║Ñt Giai ─æoß║ín 4; kh├┤ng merge v├áo `main`.


### Backend Audit tß╗òng thß╗â ΓÇô ─Éß╗út 2: API contract, database v├á production configuration (23/12/2026)

- ─Éß╗æi chiß║┐u c├íc phß║ºn ch├¡nh cß╗ºa `docs/design/api-design.md` vß╗¢i route mounting v├á service implementation: Auth, Public Catalog/Product, Customer Profile/Address, Cart/Sync, Coupon, Customer Checkout/Order, Admin Order/COD, Product/Image, Inventory, Customer Management, Dashboard v├á AI Visual Search.
- X├íc minh ─æiß╗âm nghi vß║Ñn Account ΓåÆ Order: `api-design.md` mß╗Ñc 3 ghi r├╡ x├│a Customer sß║╜ x├│a dß╗» liß╗çu phß╗Ñ thuß╗Öc theo FK CASCADE/SET NULL, ─æß╗ông thß╗¥i giß╗» Admin Notification/AuditLog/BusinessStatistic. V├¼ vß║¡y quan hß╗ç `Order.customer onDelete: Cascade` hiß╗çn tß║íi l├á quyß║┐t ─æß╗ïnh nghiß╗çp vß╗Ñ ─æ├ú ─æ╞░ß╗úc t├ái liß╗çu h├│a, **kh├┤ng xem l├á defect** trong audit n├áy.
- ─Éß╗æi chiß║┐u c├íc luß╗ông API ─æ├ú kiß╗âm tra vß╗¢i contract: Backend lß║Ñy actor/customer tß╗½ Session; Order/Cart/Coupon kh├┤ng tin customerId hoß║╖c subtotal tß╗½ Client; response public Coupon kh├┤ng lß╗Ö usedCount/usageLimit; Visual Search bß╗Å similarity khß╗Åi response; Admin Order kh├┤ng trß║ú idempotencyKey/requestHash hoß║╖c ID Admin nß╗Öi bß╗Ö; Product detail kh├┤ng trß║ú embedding/pending storage key th├┤.
- R├á so├ít DB schema li├¬n quan: UNIQUE customerId + idempotencyKey cho Order/CartSyncRequest; unique ProductVariant theo productId + size; FK OrderItem giß╗» Product/Variant ─æ╞░ß╗úc tham chiß║┐u; FK InventoryAdjustment giß╗» Variant v├á Admin; c├íc index theo customer/status/createdAt v├á variant/createdAt c├│ mß║╖t trong Prisma schema. Cß║ºn tiß║┐p tß╗Ñc ─æß╗æi chiß║┐u migration SQL thß╗▒c tß║┐ ─æß╗â x├íc nhß║¡n drift/schema constraints.
- R├á so├ít production startup: chß║╖n khß╗ƒi ─æß╗Öng nß║┐u thiß║┐u DATABASE_URL, SESSION_SECRET hoß║╖c FRONTEND_URL; production bß║¡t secure cookie; CORS chß╗ë cho ph├⌐p frontend origin ─æ├ú cß║Ñu h├¼nh; static product upload chß╗ë expose th╞░ mß╗Ñc products v├á tß╗½ chß╗æi dotfiles/index.
- **─Éiß╗âm vß║¡n h├ánh cß║ºn kiß╗âm tra tr╞░ß╗¢c triß╗ân khai production:** nß║┐u backend ─æß║╖t sau reverse proxy HTTPS, cß║ºn x├íc nhß║¡n cß║Ñu h├¼nh Express `trust proxy`/cookie secure ph├╣ hß╗úp vß╗¢i topology thß╗▒c tß║┐; hiß╗çn ch╞░a thß║Ñy cß║Ñu h├¼nh `trust proxy` trong app. Kh├┤ng tß╗▒ bß║¡t trust proxy khi ch╞░a biß║┐t proxy topology v├¼ cß║Ñu h├¼nh sai c├│ thß╗â ß║únh h╞░ß╗ƒng trust boundary.
- **Khoß║úng trß╗æng ─æß╗æi chiß║┐u acceptance criteria:** t├ái liß╗çu nghiß╗çm thu c├▓n c├│ c├íc nh├│m chß╗⌐c n─âng nh╞░ Notification/AuditLog, cß║Ñu h├¼nh shipping fee/low-stock threshold, product import/export/copy/bulk actions v├á mß╗Öt sß╗æ chß╗⌐c n─âng Admin mß╗ƒ rß╗Öng. Cß║ºn lß║¡p ma trß║¡n AC ΓåÆ API/implementation/test ─æß╗â x├íc ─æß╗ïnh nh├│m n├áo thuß╗Öc phß║ím vi Backend MVP ─æ├ú triß╗ân khai, nh├│m n├áo c├▓n thiß║┐u; kh├┤ng coi viß╗çc c├│ m├┤ tß║ú trong AC l├á bß║▒ng chß╗⌐ng endpoint ─æ├ú tß╗ôn tß║íi.
- **NFR ch╞░a c├│ bß║▒ng chß╗⌐ng nghiß╗çm thu tß╗½ regression hiß╗çn tß║íi:** mß╗Ñc ti├¬u API latency 2s/3s v├á tß║úi ─æß╗ông thß╗¥i 20 ng╞░ß╗¥i d├╣ng/10 request/3 checkout cß║ºn kß║┐t quß║ú ─æo ri├¬ng; bß╗Ö `test:backend` hiß╗çn l├á regression chß╗⌐c n─âng, kh├┤ng thay thß║┐ load/performance test.
- **Kß║┐t quß║ú ─æß╗út 2:** ch╞░a ph├ít hiß╗çn lß╗ùi contract nghi├¬m trß╗ìng trong c├íc nh├│m API ─æ├ú ─æß╗æi chiß║┐u. Ch╞░a thay ─æß╗òi runtime code; tiß║┐p tß╗Ñc kiß╗âm tra migration/schema, endpoint inventory c├▓n lß║íi, AI service v├á ma trß║¡n acceptance tr╞░ß╗¢c khi chß╗æt b├ío c├ío.


### Backend Audit tß╗òng thß╗â ΓÇô ─Éß╗út 3: X├íc nhß║¡n khoß║úng trß╗æng API theo API Design (23/12/2026)

- ─É├ú ─æß╗æi chiß║┐u trß╗▒c tiß║┐p mß╗Ñc 11 `docs/design/api-design.md` vß╗¢i `backend/src/routes/index.js`, `backend/src/modules/admin/admin.routes.js` v├á `backend/src/modules/customers/customer.routes.js`.
- **Khoß║úng trß╗æng ─æ├ú x├íc nhß║¡n ΓÇô Notification API ch╞░a ─æ╞░ß╗úc triß╗ân khai:** API Design quy ─æß╗ïnh 6 endpoint Admin Notification v├á 6 endpoint Customer Notification (list/detail/read/read-all/delete/bulk-delete), nh╞░ng hiß╗çn kh├┤ng c├│ Notification module v├á kh├┤ng c├│ route mount t╞░╞íng ß╗⌐ng. Bß║úng `notifications` ─æ├ú tß╗ôn tß║íi trong initial migration/schema, do ─æ├│ ─æ├óy l├á thiß║┐u phß║ºn API/service, kh├┤ng phß║úi thiß║┐u m├┤ h├¼nh dß╗» liß╗çu.
- **Khoß║úng trß╗æng ─æ├ú x├íc nhß║¡n ΓÇô Admin AuditLog API ch╞░a ─æ╞░ß╗úc triß╗ân khai:** API Design quy ─æß╗ïnh GET list/detail/export Excel; hiß╗çn Admin routes kh├┤ng mount AuditLog module. Bß║úng `audit_logs` ─æ├ú c├│ trong schema/migration. Cß║ºn triß╗ân khai theo hß╗úp ─æß╗ông immutable/audit export ─æ├ú m├┤ tß║ú, hoß║╖c ─æ├ính dß║Ñu r├╡ ngo├ái phß║ím vi release nß║┐u c├│ quyß║┐t ─æß╗ïnh thay ─æß╗òi phß║ím vi.
- **Khoß║úng trß╗æng cß║ºn ─æß╗æi chiß║┐u tiß║┐p:** API Design mß╗Ñc 9 v├á Acceptance Criteria ADM-AC-07 y├¬u cß║ºu quß║ún l├╜ low-stock threshold/shipping fee; module system-config hiß╗çn chß╗ë c├│ service ─æß╗ìc `AI_VISUAL_SEARCH_SIMILARITY_THRESHOLD`, ch╞░a thß║Ñy route Admin cß║Ñu h├¼nh threshold kho/shipping fee. Tiß║┐p tß╗Ñc kiß╗âm tra data model v├á y├¬u cß║ºu chß╗⌐c n─âng ─æß╗â x├íc ─æß╗ïnh endpoint/hß║íng mß╗Ñc n├áo thuß╗Öc backend release hiß╗çn tß║íi.
- **NFR load/performance:** Regression 12 nh├│m ─æ├ú PASS theo x├íc nhß║¡n ng╞░ß╗¥i d├╣ng nh╞░ng ch╞░a chß╗⌐ng minh NFR-PER-01/02 v├á NFR-LOAD-01/02/03; cß║ºn kß║┐ hoß║ích ─æo ri├¬ng, kh├┤ng ─æ├ính ─æß╗ông unit/integration/E2E vß╗¢i load test.
- **Migration audit:** ─æ├ú ─æß╗ìc c├íc migration init, catalog constraints, connect-pg-simple v├á pending-primary; initial migration c├│ CHECK stock kh├┤ng ├óm, coupon usedCount hß╗úp lß╗ç, unique primary image, unique PROCESSING embedding history, HNSW vector index v├á composite FK bß║úo ─æß║úm OrderItem.variant thuß╗Öc ─æ├║ng Product. Migration session c├│ kiß╗âm tra cß║Ñu tr├║c bß║úng hiß╗çn hß╗»u tr╞░ß╗¢c khi chß║Ñp nhß║¡n; ch╞░a thß║Ñy drift ─æ├ú x├íc nhß║¡n tß╗½ file migration.
- **Kß║┐t luß║¡n tß║ím thß╗¥i:** Backend regression hiß╗çn tß║íi pass nh╞░ng Backend ch╞░a ─æß╗º ─æiß╗üu kiß╗çn nghiß╗çm thu ─æß║ºy ─æß╗º theo to├án bß╗Ö API Design/Acceptance Criteria do Notification v├á AuditLog APIs ch╞░a c├│. Kh├┤ng tß╗▒ ├╜ thu hß║╣p y├¬u cß║ºu hoß║╖c bß╗Å qua c├íc khoß║úng trß╗æng n├áy. Ch╞░a merge v├áo `main`.


### Backend Audit tß╗òng thß╗â ΓÇô ─Éß╗út 4: Triß╗ân khai Notification API (23/12/2026)

- Bß║»t ─æß║ºu triß╗ân khai Notification API tr├¬n nh├ính `feature/admin-customer-management`, kh├┤ng thay ─æß╗òi Prisma Schema/migration v├á kh├┤ng merge v├áo `main`.
- Tß║ío module d├╣ng chung `backend/src/modules/notifications/` gß╗ôm validation, service, controller v├á routes; mount cho Admin tß║íi `/admin/notifications` v├á Customer tß║íi `/customers/me/notifications`.
- Ho├án th├ánh c├íc endpoint list/detail/mark-read/read-all/delete/bulk-delete cho cß║ú hai role. Mß╗ìi truy vß║Ñn v├á mutation ─æß╗üu scope theo ─æß╗ông thß╗¥i `recipientAccountId = req.account.id` v├á `recipientRole = req.account.role`, tr├ính ─æß╗ìc hoß║╖c x├│a th├┤ng b├ío cß╗ºa t├ái khoß║ún kh├íc.
- List hß╗ù trß╗ú ph├ón trang, lß╗ìc theo type/isRead v├á trß║ú unreadCount; chß╗ë detail/mark-read/read-all mß╗¢i cß║¡p nhß║¡t trß║íng th├íi ─æß╗ìc. Bulk delete trß║ú deletedCount/notDeletedCount ─æß╗â thß╗â hiß╗çn partial success.
- Mark-read chß╗ë cß║¡p nhß║¡t bß║ún ghi ch╞░a ─æß╗ìc, giß╗» nguy├¬n readAt gß╗æc khi request lß║╖p lß║íi. Kh├┤ng ph├ít sinh AuditLog cho thao t├íc ─æß╗ìc/lß╗ìc/x├│a Notification v├¼ API Design kh├┤ng y├¬u cß║ºu audit c├íc thao t├íc n├áy.
- **Trß║íng th├íi:** m├ú nguß╗ôn ─æ├ú ─æ╞░ß╗úc ghi l├¬n GitHub; ch╞░a chß║íy ─æ╞░ß╗úc test/runtime tr├¬n Development DB trong m├┤i tr╞░ß╗¥ng n├áy. Cß║ºn bß╗ò sung HTTP E2E cho Admin/Customer, kiß╗âm tra ownership, CSRF, filter/pagination, detail-read v├á bulk partial success tr╞░ß╗¢c khi xem hß║íng mß╗Ñc ho├án tß║Ñt.
- AuditLog API/export Excel, System Configuration v├á load/performance tests vß║½n c├▓n trong danh s├ích c├┤ng viß╗çc. Kh├┤ng tuy├¬n bß╗æ Backend ─æ├ú ─æß╗º ─æiß╗üu kiß╗çn nghiß╗çm thu Giai ─æoß║ín 4.


### Backend Audit tß╗òng thß╗â ΓÇô ─Éß╗út 4: Notification API v├á AuditLog API (23/12/2026)

- Triß╗ân khai Notification module d├╣ng chung cho Admin v├á Customer tß║íi `backend/src/modules/notifications/`; mount ─æß╗º 6 endpoint cho mß╗ùi role: list/detail/mark-read/read-all/delete/bulk-delete.
- Notification ─æ╞░ß╗úc scope bß║»t buß╗Öc theo cß║ú `recipientAccountId` v├á `recipientRole` lß║Ñy tß╗½ Session. List c├│ ph├ón trang/filter type/isRead/unreadCount, kh├┤ng tß╗▒ mark-read; detail v├á endpoint mark-read chß╗ë cß║¡p nhß║¡t bß║ún ghi ch╞░a ─æß╗ìc, giß╗» nguy├¬n readAt khi gß╗ìi lß║╖p. Bulk delete trß║ú deletedCount/notDeletedCount; request tß╗½ chß╗æi ID tr├╣ng ─æß╗â tr├ính thß╗æng k├¬ partial sai. Mutation y├¬u cß║ºu CSRF.
- Bß╗ò sung Notification validation tests v├á HTTP E2E cho role/ownership, filter/pagination, list kh├┤ng mark-read, detail mark-read, idempotent mark-read, read-all, CSRF, delete v├á bulk partial success. ─É─âng k├╜ `test:notifications` trong `test:backend`.
- Triß╗ân khai Admin AuditLog module tß║íi `backend/src/modules/audit-logs/`: GET list, GET detail v├á GET export. List/detail trß║ú ─æ├║ng c├íc field snapshot theo Data Model; sort createdAt DESC + ID DESC; filter page/limit 10 hoß║╖c 15, action/result/entityType/keyword/from/to. Keyword Product name/code v├á entity label ─æ╞░ß╗úc t├¼m partial match kh├┤ng ph├ón biß╗çt hoa/th╞░ß╗¥ng v├á dß║Ñu tiß║┐ng Viß╗çt bß║▒ng PostgreSQL translate/strpos; query kh├┤ng diß╗àn giß║úi k├╜ tß╗▒ wildcard tß╗½ ng╞░ß╗¥i d├╣ng.
- AuditLog chß╗ë c├│ read/export endpoints; kh├┤ng c├│ PATCH/DELETE. Admin authorization ─æ╞░ß╗úc ├íp dß╗Ñng bß╗ƒi route group; thao t├íc ─æß╗ìc AuditLog kh├┤ng tß║ío AuditLog mß╗¢i.
- Export tß║ío workbook XLSX trß╗▒c tiß║┐p bß║▒ng streaming ZIP/XML thuß║ºn Node.js, kh├┤ng th├¬m dependency v├á kh├┤ng ghi file tß║ím. Stream worksheet theo batch 500 bß║ún ghi; filter ├íp dß╗Ñng cho to├án bß╗Ö tß║¡p, kh├┤ng giß╗¢i hß║ín page; snapshot cutoff theo thß╗¥i ─æiß╗âm nhß║¡n request; t├¬n file UTC+7; cß╗Öt ─æ├║ng hß╗úp ─æß╗ông; escape XML, giß╗¢i hß║ín ─æß╗Ö d├ái cell v├á chß╗æng formula injection. Chß║╖n export tr├╣ng trong c├╣ng Session Admin.
- Sau khi response stream kß║┐t th├║c, hß╗ç thß╗æng ghi AuditLog cho export vß╗¢i sß╗æ l╞░ß╗úng record, filter v├á kß║┐t quß║ú; retry tß╗æi ─æa 3 lß║ºn, hß║┐t retry ghi Technical Log v├á kh├┤ng l├ám rollback file ─æ├ú gß╗¡i. Record export ─æ╞░ß╗úc tß║ío sau stream n├¬n kh├┤ng xuß║Ñt hiß╗çn trong file.
- Bß╗ò sung validation tests v├á HTTP E2E cho AuditLog list/detail, role authorization, kh├┤ng audit thao t├íc ─æß╗ìc, XLSX ZIP/worksheet content, filename v├á AuditLog event sau export. ─É─âng k├╜ `test:audit-logs` trong `test:backend`.
- **Trß║íng th├íi kiß╗âm thß╗¡:** ─æ├ú th├¬m hai nh├│m v├áo runner nh╞░ng ch╞░a thß╗▒c thi tr├¬n Development DB trong m├┤i tr╞░ß╗¥ng l├ám viß╗çc hiß╗çn tß║íi. Kh├┤ng tuy├¬n bß╗æ c├íc test mß╗¢i PASS cho ─æß║┐n khi chß║íy th├ánh c├┤ng tß║íi m├íy ng╞░ß╗¥i d├╣ng. Bß╗Ö `test:backend` sß║╜ t─âng tß╗½ 12 l├¬n 14 nh├│m sau cß║¡p nhß║¡t n├áy.
- **Kh├┤ng thay ─æß╗òi Prisma Schema/migration, kh├┤ng th├¬m th╞░ viß╗çn Excel, kh├┤ng thao t├íc Official DB v├á kh├┤ng merge v├áo `main`.**
- Viß╗çc c├▓n lß║íi: chß║íy 2 nh├│m test mß╗¢i v├á full regression; xß╗¡ l├╜ lß╗ùi ph├ít sinh; tiß║┐p tß╗Ñc ─æß╗æi chiß║┐u System Configuration (shipping fee/low-stock threshold) v├á NFR load/performance tr╞░ß╗¢c khi chß╗æt Giai ─æoß║ín 4.


### Backend Audit tß╗òng thß╗â ΓÇô ─Éß╗út 5: Admin System Settings (23/12/2026)

- ─Éß╗æi chiß║┐u API Design mß╗Ñc 9/20.10 v├á Data Model mß╗Ñc 8.1: Admin Settings gß╗ôm `shipping_fee` v├á `low_stock_threshold`; gi├í trß╗ï kh├┤ng ├óm; c├│ thß╗â PATCH mß╗Öt hoß║╖c cß║ú hai; shipping fee chß╗ë ├íp dß╗Ñng Order mß╗¢i; low-stock threshold ├íp dß╗Ñng ph├ón loß║íi tß╗ôn kho tß╗½ thß╗¥i ─æiß╗âm thay ─æß╗òi.
- Triß╗ân khai `GET/PATCH /api/v1/admin/settings` qua module `backend/src/modules/system-config/admin-settings.*`, bß║úo vß╗ç bß║▒ng Admin authentication/authorization v├á CSRF cho PATCH.
- GET ─æß╗ìc hai SystemConfiguration keys; lowStockThreshold mß║╖c ─æß╗ïnh 5 theo Data Model. Kh├┤ng tß╗▒ ─æß║╖t mß╗Öt gi├í trß╗ï shippingFee kh├┤ng c├│ trong y├¬u cß║ºu: nß║┐u key ch╞░a ─æ╞░ß╗úc cß║Ñu h├¼nh, response trß║ú `shippingFee: null` ─æß╗â Admin c├│ thß╗â thiß║┐t lß║¡p qua PATCH; Checkout hiß╗çn tß║íi vß║½n tß╗½ chß╗æi tß║ío Order khi shipping_fee thiß║┐u/sai cß║Ñu h├¼nh.
- PATCH nhß║¡n mß╗Öt hoß║╖c cß║ú hai field; kiß╗âm tra sß╗æ nguy├¬n kh├┤ng ├óm v├á giß╗¢i hß║ín kiß╗âu an to├án; d├╣ng transaction + advisory transaction lock theo configKey ─æß╗â tuß║ºn tß╗▒ h├│a cß║¡p nhß║¡t; l╞░u updatedByAdminId; tß║ío mß╗Öt AuditLog tß╗òng hß╗úp trong c├╣ng transaction khi c├│ thay ─æß╗òi; kh├┤ng cß║¡p nhß║¡t/audit nß║┐u gß╗¡i lß║íi c├╣ng gi├í trß╗ï.
- Bß╗ò sung validation test v├á HTTP E2E: authorization, GET defaults, update cß║ú hai keys, idempotent update kh├┤ng tß║ío AuditLog tr├╣ng, CSRF v├á validation. Test c├│ snapshot/restore SystemConfiguration tr╞░ß╗¢c/sau ─æß╗â kh├┤ng ─æß╗â lß║íi thay ─æß╗òi m├┤i tr╞░ß╗¥ng Development.
- ─É─âng k├╜ `test:admin-settings` trong `test:backend`. Bß╗Ö runner hiß╗çn dß╗▒ kiß║┐n c├│ 15 nh├│m (12 nh├│m tr╞░ß╗¢c ─æ├│ + Notification + AuditLog + Admin Settings).
- **Trß║íng th├íi kiß╗âm thß╗¡:** ch╞░a thß╗▒c thi c├íc nh├│m mß╗¢i tr├¬n Development DB trong m├┤i tr╞░ß╗¥ng n├áy; c├íc test chß╗ë ─æ╞░ß╗úc xem l├á ─æ├ú viß║┐t, ch╞░a ─æ╞░ß╗úc x├íc nhß║¡n PASS. Ng╞░ß╗¥i d├╣ng cß║ºn pull nh├ính v├á chß║íy c├íc lß╗çnh test ri├¬ng c├╣ng full regression ─æß╗â x├íc nhß║¡n.
- **Kh├┤ng thay ─æß╗òi Prisma Schema/migration, kh├┤ng th├¬m dependency, kh├┤ng thao t├íc Official DB v├á kh├┤ng merge v├áo `main`.**
- Viß╗çc c├▓n lß║íi sau kiß╗âm thß╗¡: r├á so├ít NFR load/performance v├á ho├án thiß╗çn ma trß║¡n Acceptance Criteria; xß╗¡ l├╜ c├íc lß╗ùi test/runtime ph├ít sinh tr╞░ß╗¢c khi chß╗æt Giai ─æoß║ín 4.

### Sß╗¡a lß╗ùi kiß╗âm thß╗¡ Admin Settings ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng chß║íy `npm run test:admin-settings`: validation PASS 2/2; HTTP E2E thß║Ñt bß║íi ß╗ƒ thao t├íc cß║¡p nhß║¡t vß╗¢i HTTP 500.
- Nguy├¬n nh├ón: service gß╗ìi `pg_advisory_xact_lock()` (kiß╗âu PostgreSQL `void`) bß║▒ng Prisma `$queryRaw()`; PostgreSQL adapter kh├┤ng deserialize ─æ╞░ß╗úc kiß╗âu trß║ú vß╗ü n├áy.
- ─É├ú sß╗¡a sang `$executeRaw()`, giß╗» nguy├¬n advisory transaction lock v├á transaction boundary. C├ích gß╗ìi ph├╣ hß╗úp vß╗¢i precedent ─æang c├│ trong `backend/scripts/provision-admin.js`.
- Commit sß╗¡a lß╗ùi: `b2f1589599581228da599813ed41912fb2540a68` (`fix(settings): execute advisory lock without deserializing void`).
- **Trß║íng th├íi:** ─æ├ú sß╗¡a tr├¬n `feature/admin-customer-management`; cß║ºn ng╞░ß╗¥i d├╣ng pull v├á chß║íy lß║íi `npm run test:admin-settings`. Ch╞░a x├íc nhß║¡n HTTP E2E PASS v├á ch╞░a chß║íy full regression 15 nh├│m.
- Kh├┤ng thay ─æß╗òi schema/migration, kh├┤ng thao t├íc Official DB v├á kh├┤ng merge v├áo `main`.

### ─Éiß╗üu chß╗ënh validation Admin Settings ΓÇô 23/12/2026

- Sau khi sß╗¡a advisory lock, ng╞░ß╗¥i d├╣ng chß║íy lß║íi `npm run test:admin-settings`: phß║ºn GET/PATCH v├á audit ─æ├ú ─æi qua; test dß╗½ng ß╗ƒ tr╞░ß╗¥ng hß╗úp `lowStockThreshold: 1.5`, API trß║ú 400 trong khi hß╗úp ─æß╗ông test y├¬u cß║ºu 422.
- Nguy├¬n nh├ón: Zod `.int()` ph├ít sinh issue `invalid_type`, v├á middleware validation ph├ón loß║íi `invalid_type` l├á request malformed (400). Gi├í trß╗ï sß╗æ thß║¡p ph├ón l├á gi├í trß╗ï c├│ kiß╗âu number hß╗úp lß╗ç nh╞░ng kh├┤ng thß╗Åa quy tß║»c nghiß╗çp vß╗Ñ sß╗æ nguy├¬n, do ─æ├│ cß║ºn 422.
- ─É├ú thay `.int()` bß║▒ng custom integer refinement sau c├íc kiß╗âm tra min/max, giß╗» nguy├¬n giß╗¢i hß║ín sß╗æ v├á ─æß╗â fractional values ─æ╞░ß╗úc ph├ón loß║íi th├ánh 422. Kh├┤ng thay ─æß╗òi middleware d├╣ng chung, tr├ính ß║únh h╞░ß╗ƒng hß╗úp ─æß╗ông validation c├íc module kh├íc.
- C├íc commit li├¬n quan: `3c62766`, `e34c0a7`, `fab74c3` (commit mß╗¢i nhß║Ñt chß╗⌐a thß╗⌐ tß╗▒ schema chain ─æ├ú chß╗ënh ─æ├║ng).
- **Trß║íng th├íi:** cß║ºn pull v├á chß║íy lß║íi `npm run test:admin-settings`; ch╞░a x├íc nhß║¡n PASS. Nß║┐u PASS, chß║íy full regression 15 nh├│m.
- Kh├┤ng thay ─æß╗òi schema/migration, kh├┤ng thao t├íc Official DB v├á kh├┤ng merge v├áo `main`.


### X├íc nhß║¡n Backend Full Regression ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng ─æ├ú chß║íy lß║íi `npm run test:backend` sau khi cß║¡p nhß║¡t nh├ính `feature/admin-customer-management` v├á x├íc nhß║¡n **to├án bß╗Ö 15/15 nh├│m kiß╗âm thß╗¡ ─æß╗üu PASS**, bao gß╗ôm Catalog, Auth, Admin Product, Admin Inventory, Admin Order, Customer Checkout, Customer Order, Customer Cart, Customer Profile, Admin Customer, Admin Dashboard, Coupons, Notifications, Audit Logs v├á Admin Settings.
- Nh╞░ vß║¡y c├íc lß╗ùi Admin Settings li├¬n quan advisory lock v├á ph├ón loß║íi validation ─æ├ú ─æ╞░ß╗úc x├íc nhß║¡n khß║»c phß╗Ñc qua full regression; kh├┤ng c├▓n nh├│m test backend n├áo thß║Ñt bß║íi trong runner hiß╗çn tß║íi.
- Kß║┐t quß║ú n├áy x├íc nhß║¡n regression chß╗⌐c n─âng/unit/integration/HTTP E2E ─æ╞░ß╗úc ─æ─âng k├╜ trong runner tr├¬n Development DB; kh├┤ng thay thß║┐ kiß╗âm thß╗¡ tß║úi/hiß╗çu n─âng v├á kh├┤ng tß╗▒ chß╗⌐ng minh to├án bß╗Ö Acceptance Criteria ─æ├ú ─æ╞░ß╗úc ─æ├íp ß╗⌐ng.
- Tiß║┐p tß╗Ñc Backend Audit: lß║¡p ma trß║¡n Acceptance Criteria Γåö API Γåö implementation Γåö test; x├íc minh c├íc hß║íng mß╗Ñc Product Management mß╗ƒ rß╗Öng v├á NFR latency/concurrency; kiß╗âm tra migration/schema thß╗▒c tß║┐ tr├¬n Development DB v├á chuß║⌐n bß╗ï ─æiß╗üu kiß╗çn nghiß╗çm thu.
- Kh├┤ng thao t├íc Official DB, kh├┤ng thay ─æß╗òi Prisma Schema/migration trong ─æß╗út x├íc nhß║¡n n├áy v├á kh├┤ng merge v├áo `main`. Nh├ính l├ám viß╗çc vß║½n l├á `feature/admin-customer-management`.


### ─Éß╗æi chiß║┐u Admin Product Acceptance Criteria ΓÇô ph├ít hiß╗çn khoß║úng trß╗æng API (23/12/2026)

- ─É├ú ─æß╗ìc trß╗▒c tiß║┐p `docs/acceptance-criteria.md` (ADM-AC-16 ─æß║┐n ADM-AC-35), `docs/design/api-design.md` (mß╗Ñc 8) v├á route/controller hiß╗çn tß║íi tr├¬n `feature/admin-customer-management`.
- `backend/src/modules/products/admin-product.routes.js` hiß╗çn c├│ GET danh s├ích, GET chi tiß║┐t, PATCH metadata, PATCH Product/Variant status, PATCH stock v├á c├íc GET/POST embedding image lifecycle; ch╞░a mount c├íc route tß║ío Product (`POST /admin/products`), bulk-delete, copy mß╗Öt Product, bulk-copy, import v├á export nh╞░ API Design.
- V├¼ vß║¡y, d├╣ regression hiß╗çn tß║íi PASS, c├íc ti├¬u ch├¡ ADM-AC-17 ─æß║┐n ADM-AC-19 (tß║ío Product v├á kiß╗âm tra create/update), ADM-AC-21 (bulk delete), ADM-AC-25 ─æß║┐n ADM-AC-32 (copy/import/export) ch╞░a c├│ bß║▒ng chß╗⌐ng API t╞░╞íng ß╗⌐ng trong module route hiß╗çn tß║íi. ADM-AC-16/20/23/24 ─æ├ú c├│ mß╗Öt phß║ºn API list/detail/search nh╞░ng cß║ºn ─æß╗æi chiß║┐u ─æß║ºy ─æß╗º c├íc quy tß║»c page size, filter v├á response.
- ADM-AC-33 ─æß║┐n ADM-AC-35 (ß║⌐n/hiß╗çn/l╞░u cß╗Öt, ph├¡m tß║»t v├á h╞░ß╗¢ng dß║½n ph├¡m tß║»t) l├á tr├ích nhiß╗çm Frontend; ch╞░a thß╗â nghiß╗çm thu ß╗ƒ giai ─æoß║ín Backend.
- **Kß║┐t luß║¡n:** 15/15 regression PASS chß╗ë x├íc nhß║¡n phß║ím vi test ─æ├ú ─æ─âng k├╜, kh├┤ng ─æß╗ông ngh─⌐a to├án bß╗Ö Admin Product Management 11 chß╗⌐c n─âng ─æ├ú ho├án tß║Ñt. Cß║ºn triß╗ân khai v├á kiß╗âm thß╗¡ c├íc API c├▓n thiß║┐u theo API Design tr╞░ß╗¢c khi chß╗æt Backend acceptance.
- Ch╞░a sß╗¡a runtime code trong b╞░ß╗¢c ─æß╗æi chiß║┐u n├áy; kh├┤ng thay ─æß╗òi schema/migration, kh├┤ng thao t├íc Official DB v├á kh├┤ng merge v├áo `main`.


### Triß╗ân khai Admin Product Bulk Delete ΓÇô 23/12/2026

- Bß╗ò sung `POST /api/v1/admin/products/bulk-delete` tr├¬n nh├ính `feature/admin-customer-management`.
- Validation: nhß║¡n danh s├ích 1ΓÇô100 Product UUID, tß╗½ chß╗æi ID tr├╣ng v├á field ngo├ái hß╗úp ─æß╗ông; route y├¬u cß║ºu ADMIN th├┤ng qua Admin router v├á CSRF.
- Xß╗¡ l├╜ tß╗½ng Product trong transaction ri├¬ng ─æß╗â hß╗ù trß╗ú partial success. Kh├│a Product row; tß╗½ chß╗æi hard-delete nß║┐u Product ─æ├ú c├│ OrderItem hoß║╖c bß║Ñt kß╗│ Variant n├áo c├│ InventoryAdjustment. Product ─æß╗º ─æiß╗üu kiß╗çn sß║╜ x├│a CartItem li├¬n quan tr╞░ß╗¢c, sau ─æ├│ x├│a Product.
- Lß║Ñy ß║únh tr╞░ß╗¢c khi x├│a v├á gß╗ìi lifecycle cleanup sau commit ─æß╗â abort embedding jobs v├á dß╗ìn file ß║únh; lß╗ùi dß╗ìn file ─æ╞░ß╗úc ghi log kß╗╣ thuß║¡t, kh├┤ng b├ío x├│a DB thß║Ñt bß║íi khi Product ─æ├ú x├│a.
- Ghi mß╗Öt AuditLog tß╗òng hß╗úp cho cß║ú request vß╗¢i sß╗æ l╞░ß╗úng y├¬u cß║ºu/x├│a/thß║Ñt bß║íi v├á chi tiß║┐t kß║┐t quß║ú; partial failure ─æ╞░ß╗úc ─æ├ính dß║Ñu AuditResult FAILURE.
- Th├¬m unit validation v├á HTTP E2E bao phß╗º quyß╗ün truy cß║¡p, CSRF, payload lß╗ùi, partial success, bß║úo vß╗ç lß╗ïch sß╗¡ tß╗ôn kho, Product kh├┤ng tß╗ôn tß║íi, x├│a CartItem v├á AuditLog tß╗òng hß╗úp. ─É├ú ─æ─âng k├╜ E2E mß╗¢i v├áo `test:admin-product`.
- **Ch╞░a c├│ kß║┐t quß║ú chß║íy test sau commit**; cß║ºn ng╞░ß╗¥i d├╣ng pull nh├ính v├á chß║íy `npm run test:admin-product` trong Backend Development tr╞░ß╗¢c khi xem t├¡nh n─âng n├áy l├á PASS.
- Ch╞░a thay ─æß╗òi Prisma Schema/migration, kh├┤ng thao t├íc Official DB v├á kh├┤ng merge v├áo `main`.


### Triß╗ân khai Admin Product Create ΓÇô 23/12/2026

- Bß╗ò sung `POST /api/v1/admin/products` d├╣ng multipart/form-data, CSRF, ADMIN authorization kß║┐ thß╗½a tß╗½ Admin router v├á middleware upload ß║únh hiß╗çn c├│.
- Validation metadata: t├¬n, m├┤ tß║ú t├╣y chß╗ìn, Category/Team UUID, Season t├╣y chß╗ìn, shirtType, gi├í VND sß╗æ nguy├¬n, danh s├ích size/stock; tß╗½ chß╗æi size tr├╣ng kh├┤ng ph├ón biß╗çt hoa th╞░ß╗¥ng, stock/price ├óm hoß║╖c kh├┤ng nguy├¬n, field ngo├ái hß╗úp ─æß╗ông.
- Bß║»t buß╗Öc ├¡t nhß║Ñt mß╗Öt ß║únh JPG/JPEG/PNG hß╗úp lß╗ç; tß╗æi ─æa 10 file theo giß╗¢i hß║ín middleware 10 MiB/file. Hß╗ù trß╗ú metadata thß╗⌐ tß╗▒ v├á ß║únh ch├¡nh; nß║┐u kh├┤ng gß╗¡i metadata th├¼ ß║únh ─æß║ºu ti├¬n ─æ╞░ß╗úc chß╗ìn l├ám ß║únh ch├¡nh.
- Transaction kiß╗âm tra Category/Team ACTIVE v├á Season ACTIVE nß║┐u c├│; tß║ío Product vß╗¢i ProductCode tß╗½ DB sequence, Product/Variant ACTIVE, size chuß║⌐n h├│a uppercase; tß║ío ProductImage PENDING; tß║ío InventoryAdjustment MANUAL cho tß╗½ng Variant c├│ stock ban ─æß║ºu > 0; ghi AuditLog `ADMIN_PRODUCT_CREATED`.
- Sau commit ─æß╗ìc snapshot Product/Variant/Image rß╗ôi l├¬n lß╗ïch embedding bß║Ñt ─æß╗ông bß╗Ö. Lß╗ùi l├¬n lß╗ïch trß║ú 503 v├á Technical Log nh╞░ng kh├┤ng rollback Product ─æ├ú commit. Nß║┐u transaction thß║Ñt bß║íi, dß╗ìn file ß║únh ─æ├ú finalize.
- Bß╗ò sung unit validation cho metadata v├á multipart image, HTTP E2E tß║ío Product c├│ 2 size, stock ban ─æß║ºu, ß║únh ch├¡nh, ProductCode sinh tß╗▒ ─æß╗Öng v├á AuditLog. ─É├ú ─æ─âng k├╜ v├áo `test:admin-product`.
- **Ch╞░a c├│ kß║┐t quß║ú chß║íy test sau c├íc thay ─æß╗òi n├áy**. Cß║ºn chß║íy `npm run test:admin-product` tr╞░ß╗¢c; chß╗ë khi PASS mß╗¢i chß║íy lß║íi `npm run test:backend`.
- Kß║┐t hß╗úp vß╗¢i Bulk Delete ß╗ƒ mß╗Ñc tr╞░ß╗¢c, hai API mß╗¢i hiß╗çn ─æang chß╗¥ x├íc nhß║¡n kiß╗âm thß╗¡ tr├¬n Development DB. Kh├┤ng thay ─æß╗òi Prisma Schema/migration, kh├┤ng thao t├íc Official DB v├á kh├┤ng merge `main`.


### Sß╗¡a fixture Admin Product Bulk Delete E2E ΓÇô 23/12/2026

- Lß║ºn chß║íy ─æß║ºu `npm run test:admin-product`: 16/17 PASS, 1 FAIL tß║íi b╞░ß╗¢c chuß║⌐n bß╗ï fixture InventoryAdjustment trong `admin-product-bulk-delete.http.e2e.test.js`.
- Nguy├¬n nh├ón: fixture tß║ío InventoryAdjustment vß╗¢i `quantityBefore = quantityAfter = 0`, vi phß║ím CHECK constraint `chk_inventory_adjustments_quantities_different`. ─É├óy l├á lß╗ùi dß╗» liß╗çu test, kh├┤ng phß║úi lß╗ùi endpoint bulk-delete.
- ─É├ú sß╗¡a fixture: cß║¡p nhß║¡t Variant tß╗ôn kho l├¬n 1, sau ─æ├│ tß║ío MANUAL adjustment tß╗½ 0 l├¬n 1. Giß╗» nguy├¬n mß╗Ñc ─æ├¡ch kiß╗âm thß╗¡ Product c├│ lß╗ïch sß╗¡ ─æiß╗üu chß╗ënh tß╗ôn kho phß║úi bß╗ï bß║úo vß╗ç khi bulk-delete.
- Commit sß╗¡a test: `da6326a`. **Ch╞░a c├│ kß║┐t quß║ú chß║íy lß║íi**, cß║ºn pull v├á chß║íy lß║íi `npm run test:admin-product`.


### X├íc nhß║¡n Admin Product Create/Bulk Delete v├á Full Backend Regression ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng ─æ├ú chß║íy `npm run test:admin-product` sau khi cß║¡p nhß║¡t fixture Bulk Delete: 16/17 test PASS, c├▓n 1 test thß║Ñt bß║íi do dß╗» liß╗çu fixture InventoryAdjustment c├│ quantityBefore v├á quantityAfter c├╣ng bß║▒ng 0, vi phß║ím CHECK constraint `chk_inventory_adjustments_quantities_different`.
- ─É├ú sß╗¡a fixture trong HTTP E2E: thiß║┐t lß║¡p tß╗ôn kho Variant tß╗½ 0 l├¬n 1 v├á tß║ío InventoryAdjustment MANUAL vß╗¢i quantityBefore = 0, quantityAfter = 1. ─É├óy l├á lß╗ùi chuß║⌐n bß╗ï dß╗» liß╗çu test, kh├┤ng phß║úi lß╗ùi nghiß╗çp vß╗Ñ cß╗ºa API Bulk Delete.
- Sau ─æ├│ ng╞░ß╗¥i d├╣ng x├íc nhß║¡n `npm run test:admin-product` ─æ├ú chß║íy lß║íi th├ánh c├┤ng (cß║ú 17 test PASS; bao gß╗ôm Product Create, Bulk Delete, validation v├á Admin Product HTTP E2E).
- Ng╞░ß╗¥i d├╣ng tiß║┐p tß╗Ñc x├íc nhß║¡n `npm run test:backend`: **to├án bß╗Ö 15/15 nh├│m regression PASS** tr├¬n Development DB qua Development Guard. C├íc nh├│m bao gß╗ôm Catalog, Auth, Admin Product, Admin Inventory, Admin Order, Customer Checkout, Customer Order, Customer Cart, Customer Profile, Admin Customer, Admin Dashboard, Coupons, Notifications, Audit Logs v├á Admin Settings.
- Kß║┐t quß║ú x├íc nhß║¡n c├íc test unit/validation, integration v├á HTTP E2E hiß╗çn c├│ trong runner ─æß╗üu PASS; kh├┤ng thay thß║┐ kiß╗âm thß╗¡ tß║úi/hiß╗çu n─âng (mß╗Ñc ti├¬u NFR 20 ng╞░ß╗¥i d├╣ng ─æß╗ông thß╗¥i), kiß╗âm thß╗¡ Admin login song song, kiß╗âm thß╗¡ backup/recovery hoß║╖c x├íc nhß║¡n to├án bß╗Ö Acceptance Criteria.
- Tiß║┐p tß╗Ñc ho├án thiß╗çn c├íc ti├¬u ch├¡ Admin Product Management c├▓n thiß║┐u theo API Design: Copy Product, Bulk Copy, Import/Export; sau ─æ├│ chuyß╗ân sang ─æß╗æi chiß║┐u Frontend criteria ADM-AC-33ΓÇô35 v├á ma trß║¡n Acceptance Criteria to├án hß╗ç thß╗æng.
- Kh├┤ng thay ─æß╗òi Prisma Schema/migration trong ─æß╗út sß╗¡a fixture; kh├┤ng thao t├íc Official DB v├á kh├┤ng merge v├áo `main`. Nh├ính l├ám viß╗çc vß║½n l├á `feature/admin-customer-management`.


### Triß╗ân khai Admin Product Copy v├á Bulk Copy ΓÇô 23/12/2026

- Bß║»t ─æß║ºu triß╗ân khai hai endpoint theo API Design tr├¬n `feature/admin-customer-management`:
  - `POST /api/v1/admin/products/:productId/copy`
  - `POST /api/v1/admin/products/bulk-copy`
- Copy tß║ío Product mß╗¢i ─æß╗â Database tß╗▒ sinh ProductCode; sao ch├⌐p metadata (name, description, Category, Team, Season, shirtType, price) v├á danh s├ích size Variant; stock cß╗ºa Variant ─æß║╖t 0; Product v├á Variant ─æß║╖t INACTIVE ─æß╗â kh├┤ng ─æ╞░ß╗úc b├ín tr╞░ß╗¢c khi Admin kiß╗âm tra/k├¡ch hoß║ít.
- Bulk Copy nhß║¡n 1ΓÇô100 Product UUID duy nhß║Ñt, xß╗¡ l├╜ mß╗ùi nguß╗ôn trong transaction ri├¬ng ─æß╗â c├│ partial success; trß║ú danh s├ích copied/failed v├á summary. Single Copy v├á Bulk Copy y├¬u cß║ºu CSRF, quyß╗ün ADMIN kß║┐ thß╗½a tß╗½ Admin route group.
- Single Copy ghi AuditLog trong c├╣ng transaction tß║ío Product. Bulk Copy ghi mß╗Öt AuditLog tß╗òng hß╗úp sau khi xß╗¡ l├╜.
- C├íc commit triß╗ân khai: `b13c442` (service), `4834d57` (controller), `0355b99` (validation), `c27d4a9` v├á `08a822c` (routes).
- **Ch╞░a c├│ validation/HTTP E2E tests mß╗¢i v├á ch╞░a chß║íy runtime test.** Cß║ºn bß╗ò sung kiß╗âm thß╗¡ source kh├┤ng tß╗ôn tß║íi, metadata/variant copy, stock 0, trß║íng th├íi INACTIVE, CSRF/authorization, duplicate IDs, partial success v├á AuditLog.
- **Giß╗¢i hß║ín cß║ºn ho├án thiß╗çn:** bß║ún copy hiß╗çn tß║íi ch╞░a sao ch├⌐p ProductImage. Kh├┤ng t├íi sß╗¡ dß╗Ñng trß╗▒c tiß║┐p URL file nguß╗ôn v├¼ c├│ thß╗â khiß║┐n thao t├íc x├│a sß║ún phß║⌐m nguß╗ôn x├│a nhß║ºm ß║únh ─æang ─æ╞░ß╗úc sß║ún phß║⌐m copy tham chiß║┐u. Cß║ºn bß╗ò sung c╞í chß║┐ nh├ón bß║ún file vß║¡t l├╜ an to├án v├á tß║ío ProductImage/embedding lifecycle tr╞░ß╗¢c khi coi Copy ho├án tß║Ñt.
- Kh├┤ng thay ─æß╗òi Prisma Schema/migration, kh├┤ng thao t├íc Official DB v├á kh├┤ng merge v├áo `main`.


### Ho├án thiß╗çn Admin Product Copy/Bulk Copy ΓÇô nh├ón bß║ún ß║únh v├á bß╗ò sung E2E (23/12/2026)

- N├óng cß║Ñp `copyAdminProduct` v├á `bulkCopyAdminProducts`: ─æß╗ìc tß╗½ng ß║únh hiß╗çn tß║íi cß╗ºa Product nguß╗ôn bß║▒ng storage key ─æ├ú validate; tß║ío file mß╗¢i vß╗¢i UUID mß╗¢i trong `storage/products`; kh├┤ng d├╣ng chung URL/file vß╗¢i Product nguß╗ôn.
- Transaction kh├│a Product nguß╗ôn, ─æß╗ìc lß║íi metadata/Variant/ProductImage v├á x├íc nhß║¡n danh s├ích ß║únh kh├┤ng ─æß╗òi so vß╗¢i snapshot d├╣ng ─æß╗â chuß║⌐n bß╗ï file. Nß║┐u Product/ß║únh nguß╗ôn ─æ├ú bß╗ï x├│a hoß║╖c thay ─æß╗òi trong l├║c chuß║⌐n bß╗ï, transaction bß╗ï tß╗½ chß╗æi v├á file ß║únh bß║ún sao ─æ╞░ß╗úc dß╗ìn.
- Tß║ío ProductImage mß╗¢i cho Product copy vß╗¢i URL ─æß╗Öc lß║¡p, giß╗» isPrimary/displayOrder; embeddingStatus bß║»t ─æß║ºu PENDING v├á mß╗ùi ß║únh ─æ╞░ß╗úc ─æ─âng k├╜ qua `startNewImageEmbedding` sau commit. Kh├┤ng copy pending replacement URL; chß╗ë nh├ón bß║ún ß║únh ─æang l├á ß║únh hiß╗çn h├ánh.
- Nß║┐u t├íc vß╗Ñ embedding kh├┤ng ─æ╞░ß╗úc ─æ─âng k├╜, Product ─æ├ú commit vß║½n ─æ╞░ß╗úc b├ío l├á ─æ├ú copy; tr╞░ß╗¥ng `embeddingScheduling` trß║ú `PARTIAL_FAILURE` ─æß╗â tr├ính b├ío nhß║ºm bß║ún copy thß║Ñt bß║íi v├á tß║ío bß║ún tr├╣ng khi ng╞░ß╗¥i d├╣ng retry. Bulk Copy vß║½n xß╗¡ l├╜ tß╗½ng Product ri├¬ng v├á tß╗òng hß╗úp AuditLog.
- Bß╗ò sung validation test Bulk Copy: 1ΓÇô100 UUID duy nhß║Ñt, tß╗½ chß╗æi danh s├ích rß╗ùng, tr├╣ng ID, UUID lß╗ùi, field thß╗½a v├á qu├í 100 phß║ºn tß╗¡.
- Bß╗ò sung `backend/test/admin-product-copy.http.e2e.test.js`: kiß╗âm tra Admin/Customer/Guest, CSRF, metadata v├á Variant copy, ProductCode mß╗¢i, trß║íng th├íi INACTIVE, stock 0, ProductImage URL/file ─æß╗Öc lß║¡p v├á nß╗Öi dung file giß╗æng nguß╗ôn, embedding PENDING, AuditLog, Bulk Copy partial success v├á duplicate ID.
- ─É─âng k├╜ E2E mß╗¢i trong task `test:admin-product`.
- C├íc commit phß║ºn ho├án thiß╗çn Copy/Bulk Copy: `9c7b7ae`, `3e57178`, `17123d5`, `23b17ce`, `4eee52d`, `1de11e1`.
- **Trß║íng th├íi kiß╗âm thß╗¡:** ch╞░a thß╗â chß║íy Node/Prisma tr├¬n Development DB tß╗½ phi├¬n l├ám viß╗çc n├áy. C├íc test mß╗¢i chß╗ë ─æ╞░ß╗úc th├¬m v├áo source, ch╞░a ─æ╞░ß╗úc x├íc nhß║¡n PASS. Sau khi pull nh├ính, bß║»t buß╗Öc chß║íy `npm run test:admin-product`; nß║┐u PASS mß╗¢i chß║íy `npm run test:backend`.
- Kh├┤ng thay ─æß╗òi Prisma Schema/migration, kh├┤ng thao t├íc Official DB, kh├┤ng x├│a dß╗» liß╗çu/file cß╗Ñc bß╗Ö v├á kh├┤ng merge v├áo `main`.

- **Cß║¡p nhß║¡t sau r├á so├ít source:** response Product Copy ─æ├ú include `embeddingStatus` cß╗ºa ß║únh; E2E kh├┤ng giß║ú ─æß╗ïnh worker embedding bß║Ñt ─æß╗ông bß╗Ö lu├┤n dß╗½ng ß╗ƒ PENDING m├á chß║Ñp nhß║¡n c├íc trß║íng th├íi hß╗úp lß╗ç trong lifecycle. Commits bß╗ò sung: `e9ba919`, `468ca68`. Latest branch commit tß║íi thß╗¥i ─æiß╗âm ghi nhß║¡n: `468ca68`.


### Admin Product Import/Export ΓÇô triß╗ân khai Backend (23/12/2026)

- Th├¬m `POST /api/v1/admin/products/import` vß╗¢i multipart field `file`; hß╗ù trß╗ú XLSX/JSON/XML, giß╗¢i hß║ín upload 10 MB v├á 5.000 bß║ún ghi.
- Parser JSON nhß║¡n mß║úng hoß║╖c object `{ products: [] }`; XML nhß║¡n `<products><product>ΓÇª</product></products>` v├á tß╗½ chß╗æi DTD/ENTITY; XLSX ─æß╗ìc worksheet ─æß║ºu ti├¬n theo cß║Ñu tr├║c sheet1/sharedStrings, c├│ giß╗¢i hß║ín giß║úi n├⌐n v├á kiß╗âm tra ─æ╞░ß╗¥ng dß║½n entry ZIP.
- Mß╗ùi bß║ún ghi validate ─æß╗Öc lß║¡p v├á tß║ío trong transaction ri├¬ng. Category/Team/Season phß║úi ACTIVE; ProductCode lu├┤n do Database sinh, trß║íng th├íi Product/Variant ACTIVE, mß╗ìi stock khß╗ƒi tß║ío bß║▒ng 0 d├╣ file c├│ gß╗¡i stock/status c┼⌐. Kh├┤ng tß║ío InventoryAdjustment cho tß╗ôn kho 0. C├│ AuditLog cho tß╗½ng Product tß║ío th├ánh c├┤ng.
- Import response gß╗ôm tß╗òng sß╗æ bß║ún ghi, th├ánh c├┤ng/thß║Ñt bß║íi, l├╜ do theo tß╗½ng row v├á nß╗Öi dung JSON ─æß╗â Frontend tß║úi tß╗çp c├íc bß║ún ghi lß╗ùi rß╗ôi chß╗ënh sß╗¡a/import lß║íi.
- Th├¬m `GET /api/v1/admin/products/export` hß╗ù trß╗ú keyword/status/category/team/season/shirtType v├á sortBy/sortOrder; format XLSX/JSON/XML (mß║╖c ─æß╗ïnh XLSX), giß╗¢i hß║ín 5.000 Product/file.
- Export XLSX sß╗¡ dß╗Ñng streaming ZIP/XML writer ─æ╞░ß╗úc t├íi sß╗¡ dß╗Ñng tß╗½ module AuditLog; JSON c├│ dß║íng `{ products: [] }`; XML c├│ nested variants. Dß╗» liß╗çu Export kh├┤ng chß╗⌐a ß║únh; Import c┼⌐ng kh├┤ng tß║ío ß║únh, cß║ºn bß╗ò sung ß║únh qua API Product sau khi nhß║¡p.
- Kh├┤ng th├¬m package, kh├┤ng ─æß╗òi Prisma Schema/migration, kh├┤ng tß║ío ImportHistory; c├íc API kß║┐ thß╗½a Admin authentication, Import y├¬u cß║ºu CSRF.
- Bß╗ò sung unit tests cho schema, JSON/XML/XLSX parser v├á XLSX round-trip; bß╗ò sung HTTP E2E cho authorization/CSRF, import partial success, ProductCode mß╗¢i, stock 0 v├á export 3 ─æß╗ïnh dß║íng. ─É─âng k├╜ trong `test:admin-product`.
- Cß║¡p nhß║¡t API Design m├┤ tß║ú hß╗úp ─æß╗ông Import/Export v├á giß╗¢i hß║ín.
- **Trß║íng th├íi kiß╗âm thß╗¡:** code v├á test mß╗¢i ─æ├ú ─æ╞░ß╗úc push l├¬n branch nh╞░ng ch╞░a chß║íy tr├¬n Development DB. Kß║┐t quß║ú PASS tr╞░ß╗¢c ─æ├│ cß╗ºa user kh├┤ng bao gß╗ôm c├íc thay ─æß╗òi Import/Export n├áy. Sau khi pull, chß║íy `npm run test:admin-product`, rß╗ôi `npm run test:backend`; kiß╗âm tra th├¬m `npm run test:audit-logs` nß║┐u muß╗æn khoanh v├╣ng regression cß╗ºa XLSX writer.
- Ch╞░a merge v├áo `main`; kh├┤ng thao t├íc Official DB hoß║╖c dß╗» liß╗çu cß╗Ñc bß╗Ö.

- R├á so├ít bß╗ò sung: giß╗¢i hß║ín sß╗æ ZIP entries cß╗ºa XLSX v├á tß╗òng k├¡ch th╞░ß╗¢c XML giß║úi n├⌐n, chß╗ë giß║úi n├⌐n worksheet/sharedStrings cß║ºn thiß║┐t; sanitize control characters khi xuß║Ñt XML; giß╗» thß╗⌐ tß╗▒ Export theo sort cß╗ºa SQL. Latest code commit: `0d7ce33`. C├íc test mß╗¢i vß║½n ─æang chß╗¥ chß║íy ß╗ƒ Development.

### X├íc nhß║¡n Backend Regression v├á khß╗ƒi tß║ío Frontend Admin ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng x├íc nhß║¡n **tß║Ñt cß║ú kß║┐t quß║ú kiß╗âm thß╗¡ vß╗½a chß║íy ─æß╗üu PASS**, sau y├¬u cß║ºu chß║íy `npm run test:admin-product` v├á `npm run test:backend`. Ghi nhß║¡n kß║┐t quß║ú mß╗¢i nhß║Ñt: Admin Product suite PASS v├á Backend full regression PASS (15/15 nh├│m). Kß║┐t quß║ú n├áy bao gß╗ôm c├íc thay ─æß╗òi Copy/Bulk Copy v├á Import/Export ─æ├ú ─æ╞░ß╗úc ─æ─âng k├╜ trong Admin Product test runner.
- Chuyß╗ân sang Frontend v├¼ `frontend/src/App.jsx` tr╞░ß╗¢c ─æ├│ chß╗ë l├á trang placeholder, ch╞░a c├│ giao diß╗çn quß║ún trß╗ï c├│ thß╗â sß╗¡ dß╗Ñng.
- ─É├ú triß╗ân khai nß╗ün tß║úng frontend tr├¬n c├╣ng nh├ính:
  - `frontend/src/services/api.js`: API client d├╣ng `credentials: include`, xß╗¡ l├╜ envelope success/error, lß║Ñy CSRF token v├á gß╗¡i `X-CSRF-Token` cho login/logout mutation; API base lß║Ñy tß╗½ `VITE_API_BASE_URL`, mß║╖c ─æß╗ïnh `http://localhost:5000/api`.
  - `frontend/src/App.jsx`: kh├┤i phß╗Ñc phi├¬n qua `GET /v1/auth/me`, ─æ─âng nhß║¡p qua CSRF + `POST /v1/auth/login`, chß╗ë cho ph├⌐p t├ái khoß║ún ADMIN v├áo workspace, ─æ─âng xuß║Ñt qua API; trang quß║ún l├╜ sß║ún phß║⌐m gß╗ìi `GET /v1/admin/products`.
  - Bß║úng sß║ún phß║⌐m hß╗ù trß╗ú keyword, status filter, sort field/order, page size 10/15, pagination v├á trß║íng th├íi loading/error/empty.
  - Bß╗Ö chß╗ìn ß║⌐n/hiß╗çn cß╗Öt l╞░u preference bß║▒ng localStorage; ph├¡m tß║»t `/` hoß║╖c Ctrl+K t├¼m kiß║┐m, `?` mß╗ƒ trß╗ú gi├║p v├á Esc ─æ├│ng trß╗ú gi├║p/menu. ─É├óy l├á b╞░ß╗¢c triß╗ân khai ban ─æß║ºu cho ADM-AC-33ΓÇô35, ch╞░a thay thß║┐ nghiß╗çm thu ─æß║ºy ─æß╗º theo Acceptance Criteria.
  - `App.css`, `index.css`, `index.html` ─æ╞░ß╗úc thay tß╗½ giao diß╗çn Vite placeholder sang Admin workspace responsive, metadata tiß║┐ng Viß╗çt.
- C├íc commit Frontend hiß╗çn tß║íi: `d5ff456` (API client), `ecbe235` (App/login/product workspace), `f4354ba` (styles), `0792695` (global CSS), `6595795` (HTML metadata). Latest branch commit: `6595795095c296e28571163f99dccd9983b4f940`.
- **Trß║íng th├íi kiß╗âm thß╗¡ Frontend: CH╞»A CHß║áY trong m├┤i tr╞░ß╗¥ng local**. Cß║ºn ng╞░ß╗¥i d├╣ng pull nh├ính rß╗ôi chß║íy `cd frontend; npm run lint; npm run build`. Sau ─æ├│ kiß╗âm tra t├¡ch hß╗úp thß║¡t vß╗¢i Backend ─æang chß║íy tß║íi `http://localhost:5000` v├á `FRONTEND_URL=http://localhost:5173` (hoß║╖c cß║Ñu h├¼nh URL t╞░╞íng ß╗⌐ng).
- Phß║ím vi hiß╗çn tß║íi ch╞░a c├│ Product detail/create/edit, image management UI, import/export UI, bulk actions hoß║╖c c├íc trang quß║ún trß╗ï kh├íc; n├║t ΓÇ£Th├¬m sß║ún phß║⌐mΓÇ¥ ─æang disabled c├│ chß╗º ─æ├¡ch, kh├┤ng giß║ú lß║¡p chß╗⌐c n─âng ch╞░a triß╗ân khai.
- Kh├┤ng th├¬m dependency, kh├┤ng ─æß╗òi Prisma Schema/migration, kh├┤ng thao t├íc Official DB, kh├┤ng x├│a dß╗» liß╗çu/file cß╗Ñc bß╗Ö v├á kh├┤ng merge v├áo `main`.


### Ho├án thiß╗çn Backend Acceptance ΓÇô 23/12/2026 (─æang chß╗¥ kiß╗âm thß╗¡)

- X├íc ─æß╗ïnh lß║íi ranh giß╗¢i giai ─æoß║ín: Frontend thuß╗Öc **Giai ─æoß║ín 5**, kh├┤ng phß║úi ─æiß╗üu kiß╗çn ho├án th├ánh Giai ─æoß║ín 4. C├íc commit Frontend Admin ─æ├ú c├│ ß╗ƒ c├╣ng nh├ính chß╗ë ─æ╞░ß╗úc theo d├╡i trong mß╗Ñc Giai ─æoß║ín 5.
- Bß╗ò sung notification-events.service.js: Notification c├│ retry 3 lß║ºn, delay t─âng dß║ºn, idempotency theo eventKey; AuditLog c├│ retry 3 lß║ºn v├á kh├┤ng throw l├ám rollback nghiß╗çp vß╗Ñ ─æ├ú commit.
- Bß╗ò sung Admin Notification producers: ─æ╞ín h├áng mß╗¢i, ─æ╞ín Pending Confirmation qu├í 24 giß╗¥ (scheduler qu├⌐t 15 ph├║t/lß║ºn), tß╗ôn kho vß╗½a chuyß╗ân xuß╗æng ng╞░ß╗íng thß║Ñp/hß║┐t h├áng, embedding ß║únh thß║Ñt bß║íi, lß╗ùi chß╗⌐c n─âng quan trß╗ìng ─æß║ít 3 lß║ºn/5 ph├║t v├á cß║únh b├ío bß║úo mß║¡t theo 5 lß║ºn/10 ph├║t.
- Bß╗ò sung Security AuditLog cho Admin login th├ánh c├┤ng/thß║Ñt bß║íi v├á truy cß║¡p Admin tr├íi quyß╗ün; kh├┤ng kh├│a Admin tß╗▒ ─æß╗Öng. Incident ─æ╞░ß╗úc deduplicate v├á reset khi ghi nhß║¡n recovery th├ánh c├┤ng.
- Customer Notification hß╗ù trß╗ú lß╗ìc theo nh├│m Order/Account; Admin/Customer notification list mß║╖c ─æß╗ïnh 10 item/trang.
- T├ích AuditLog/Notification ra sau transaction trong Customer lock/unlock, Admin Profile, Admin Settings, Product create/update/status/stock, Product import/copy/bulk-copy/bulk-delete v├á c├íc luß╗ông Order li├¬n quan; lß╗ùi ghi AuditLog kh├┤ng rollback nghiß╗çp vß╗Ñ ─æ├ú commit.
- Bß╗ò sung unit tests cho Notification/AuditLog retry, security alert thresholds, recovery/deduplication, overdue-order scheduler v├á embedding failure callback.
- Bß╗ò sung Auth HTTP E2E cho hai request Admin login thß╗▒c sß╗▒ ─æß╗ông thß╗¥i; bß╗ò sung Checkout HTTP E2E cho ba Customer ─æß║╖t h├áng cß║ính tranh vß╗¢i tß╗ôn kho giß╗¢i hß║ín (2 th├ánh c├┤ng, 1 thß║Ñt bß║íi, kh├┤ng oversell).
- Bß╗ò sung npm run test:nfr-load: ─æo 20 request ─æß╗ông thß╗¥i, 10 request th├┤ng th╞░ß╗¥ng ─æß╗ông thß╗¥i v├á latency Admin Dashboard tr├¬n Development DB. ─É├óy l├á smoke test cß╗Ñc bß╗Ö; ch╞░a c├│ kß║┐t quß║ú ─æo.
- **Kiß╗âm thß╗¡ sau c├íc thay ─æß╗òi trong mß╗Ñc n├áy CH╞»A ─É╞»ß╗óC CHß║áY.** Kß║┐t quß║ú 15/15 nh├│m PASS tr╞░ß╗¢c ─æ├│ kh├┤ng bao gß╗ôm c├íc thay ─æß╗òi mß╗¢i n├áy.
- Cß║ºn chß║íy tr├¬n Backend Development: npm run test:notifications; npm run test:auth; npm run test:admin-product; npm run test:customer-checkout; npm run test:admin-settings; npm run test:backend; npm run test:nfr-load.
- **Khoß║úng viß╗çc kh├┤ng thuß╗Öc phß║ím vi Backend API Giai ─æoß║ín 4:** automated PostgreSQL backup/restore v├á th├┤ng b├ío nh├│m Backup ─æ╞░ß╗úc ho├án thiß╗çn c├╣ng quy tr├¼nh vß║¡n h├ánh tß║íi Giai ─æoß║ín 8; kiß╗âm thß╗¡ t├¡ch hß╗úp xuy├¬n Frontend/Backend/AI v├á nghiß╗çm thu NFR to├án hß╗ç thß╗æng thuß╗Öc Giai ─æoß║ín 7. API Design kh├┤ng ─æß╗ïnh ngh─⌐a Backup API/BackupLog/BackupHistory.
- Kh├┤ng thay ─æß╗òi Prisma Schema/migration, kh├┤ng thao t├íc Official DB, kh├┤ng x├│a dß╗» liß╗çu/file cß╗Ñc bß╗Ö v├á kh├┤ng merge v├áo main.

### X├íc nhß║¡n Regression Backend v├á NFR Load Smoke ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng ─æ├ú x├íc nhß║¡n to├án bß╗Ö lß╗çnh hß╗ôi quy Backend sau ─æß╗út ho├án thiß╗çn cuß╗æi ─æß╗üu PASS: `npm run test:backend`, bao gß╗ôm 15/15 nh├│m regression.
- Ng╞░ß╗¥i d├╣ng chß║íy `npm run test:nfr-load` tr├¬n local Development DB v├á x├íc nhß║¡n PASS: 1/1 test; 20 ng╞░ß╗¥i d├╣ng m├┤ phß╗Ång, 10 request ─æß╗ông thß╗¥i; public API max 236,6 ms, nh├│m 10 request max 81,3 ms, Admin Dashboard max 30,2 ms; tß╗òng thß╗¥i gian test 1.671,8 ms.
- C├íc sß╗æ liß╗çu tr├¬n l├á **load smoke test cß╗Ñc bß╗Ö**, kh├┤ng thay thß║┐ kiß╗âm thß╗¡ tß║úi production hoß║╖c b├ái kiß╗âm thß╗¡ sß╗⌐c chß╗ïu tß║úi k├⌐o d├ái.
- Kß║┐t quß║ú n├áy x├íc nhß║¡n regression v├á NFR smoke test thuß╗Öc Backend ─æ├ú ─æß║ít tß║íi m├┤i tr╞░ß╗¥ng local Development DB. Ch╞░a tuy├¬n bß╗æ nghiß╗çm thu to├án bß╗Ö Giai ─æoß║ín 4 cho ─æß║┐n khi ho├án tß║Ñt r├á so├ít cuß╗æi: x├íc nhß║¡n migration status/schema tr├¬n ─æ├║ng Development DB, kiß╗âm tra cß║Ñu h├¼nh session cookie/CSRF/CORS v├á reverse proxy theo m├┤i tr╞░ß╗¥ng triß╗ân khai, r├á so├ít c├íc Acceptance Criteria c├▓n lß║íi v├á cß║¡p nhß║¡t ma trß║¡n truy vß║┐t.- Backup/restore vß║¡n h├ánh thuß╗Öc Giai ─æoß║ín 8; kiß╗âm thß╗¡ t├¡ch hß╗úp FrontendΓÇôBackendΓÇôAI v├á nghiß╗çm thu NFR to├án hß╗ç thß╗æng thuß╗Öc Giai ─æoß║ín 7. Frontend thuß╗Öc Giai ─æoß║ín 5 v├á kh├┤ng phß║úi ─æiß╗üu kiß╗çn ─æß╗â chß╗æt ri├¬ng Backend Giai ─æoß║ín 4.
- Kh├┤ng thao t├íc Official DB, kh├┤ng thay ─æß╗òi schema/migration trong cß║¡p nhß║¡t tiß║┐n ─æß╗Ö n├áy, kh├┤ng x├│a dß╗» liß╗çu/file cß╗Ñc bß╗Ö v├á kh├┤ng merge v├áo `main`.


### X├íc nhß║¡n Prisma Migration Status v├á r├á so├ít cß║Ñu h├¼nh bß║úo mß║¡t ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng chß║íy `npm run prisma:dev:status` qua Development Guard v├á nhß║¡p ch├¡nh x├íc identity `localhost:5433/nnkb_football_shop_dev`; Prisma x├íc nhß║¡n t├¼m thß║Ñy 6 migrations v├á `Database schema is up to date!`. Shadow database ─æ╞░ß╗úc reset theo thiß║┐t kß║┐ cß╗ºa lß╗çnh status; kh├┤ng c├│ thao t├íc l├¬n Official DB.
- ─É├ú r├á so├ít source tr├¬n branch `feature/admin-customer-management`:
  - Session d├╣ng PostgreSQL store; cookie c├│ `HttpOnly=true`, `SameSite=Lax`, `Secure=true` khi `NODE_ENV=production`, thß╗¥i hß║ín 24 giß╗¥.
  - CORS chß╗ë phß║ún hß╗ôi origin khß╗¢p `FRONTEND_URL`, bß║¡t credentials; production bß║»t buß╗Öc khai b├ío FRONTEND_URL hß╗úp lß╗ç.
  - CSRF y├¬u cß║ºu Origin hoß║╖c Referer khß╗¢p frontend origin, ─æß╗ông thß╗¥i so s├ính synchronizer token bß║▒ng `timingSafeEqual`.
  - Production startup y├¬u cß║ºu `DATABASE_URL`, `SESSION_SECRET`, `FRONTEND_URL`; development startup nß║íp ri├¬ng `backend/.env.development` v├á kiß╗âm tra ─æ├║ng DB/role Development.
- ─Éiß╗âm cß║ºn chß╗æt tr╞░ß╗¢c triß╗ân khai thß║¡t: source `app.js` ch╞░a cß║Ñu h├¼nh Express `trust proxy`. Nß║┐u TLS kß║┐t th├║c ß╗ƒ reverse proxy/load balancer, cß║ºn x├íc ─æß╗ïnh topology v├á sß╗æ proxy tin cß║¡y ─æß╗â cß║Ñu h├¼nh ch├¡nh x├íc; kh├┤ng tß╗▒ ─æß║╖t gi├í trß╗ï `trust proxy` khi ch╞░a biß║┐t hß║í tß║ºng. Nß║┐u chß║íy HTTPS trß╗▒c tiß║┐p tß║íi Node, rß╗ºi ro n├áy kh├┤ng ├íp dß╗Ñng theo c├╣ng c├ích.
- Cß║ºn x├íc nhß║¡n Frontend v├á Backend ─æ╞░ß╗úc triß╗ân khai c├╣ng site hay kh├íc site. Cookie hiß╗çn d├╣ng `SameSite=Lax`; nß║┐u kh├íc site, cß║Ñu h├¼nh cookie/CORS/CSRF cß║ºn ─æ╞░ß╗úc thiß║┐t kß║┐ lß║íi ─æß╗ông bß╗Ö (kh├┤ng tß╗▒ chuyß╗ân sang `SameSite=None` khi ch╞░a c├│ HTTPS v├á topology r├╡ r├áng).
- `backend/.env.example` ─æ╞░ß╗úc README m├┤ tß║ú l├á cß║Ñu h├¼nh cho `backend/.env` production; development phß║úi d├╣ng ri├¬ng `backend/.env.development.example`. V├¼ vß║¡y kh├┤ng ─æß╗òi template n├áy sang DB Development mß╗Öt c├ích m├╣ qu├íng; phß║úi tiß║┐p tß╗Ñc giß╗» quy tß║»c kh├┤ng sao ch├⌐p URL Official DB sang m├┤i tr╞░ß╗¥ng development.
- **Trß║íng th├íi Giai ─æoß║ín 4:** regression 15/15 PASS; NFR load smoke PASS; Prisma migration status PASS (6 migrations). Ch╞░a ─æ├ính dß║Ñu ho├án th├ánh cho ─æß║┐n khi chß╗æt topology reverse proxy/cookie, ho├án tß║Ñt truy vß║┐t Acceptance Criteria Backend v├á ghi r├╡ c├íc ti├¬u ch├¡ thuß╗Öc Giai ─æoß║ín 5/7/8 ─æ╞░ß╗úc loß║íi khß╗Åi nghiß╗çm thu ri├¬ng Giai ─æoß║ín 4.
- Kh├┤ng thay ─æß╗òi source nghiß╗çp vß╗Ñ hoß║╖c Prisma Schema/migration trong lß║ºn cß║¡p nhß║¡t n├áy; kh├┤ng thao t├íc Official DB, kh├┤ng x├│a dß╗» liß╗çu/file cß╗Ñc bß╗Ö v├á kh├┤ng merge v├áo `main`.


### ─Éß╗ông bß╗Ö README v├á x├íc nhß║¡n phß║ím vi demo local ΓÇô 23/12/2026

- L├ám r├╡ m├┤i tr╞░ß╗¥ng demo cß╗ºa nh├│m l├á chß║íy local tr├¬n c├╣ng m├íy: Frontend `localhost:5173`, Backend `localhost:5000`, AI Service `localhost:8000`, PostgreSQL/pgvector qua Docker tß║íi cß╗òng host `5433`. Kh├┤ng cß║ºn hosting/t├¬n miß╗ün c├┤ng khai cho buß╗òi demo tr├¬n m├íy nh├│m.
- R├á so├ít source cß║Ñu h├¼nh:
  - Session cookie: `HttpOnly=true`, `SameSite=Lax`, `Secure` phß╗Ñ thuß╗Öc `NODE_ENV`; v├¼ demo d├╣ng HTTP local v├á kh├┤ng chß║íy production mode n├¬n cookie `Secure=false`.
  - CORS chß╗ë cho ph├⌐p origin khß╗¢p `FRONTEND_URL`, bß║¡t credentials; mß║╖c ─æß╗ïnh development origin l├á `http://localhost:5173`.
  - CSRF vß║½n ─æ╞░ß╗úc ├íp dß╗Ñng cho request thay ─æß╗òi dß╗» liß╗çu; kh├┤ng tß║»t CSRF khi demo.
  - Backend lß║»ng nghe cß╗òng `PORT`, mß║╖c ─æß╗ïnh 5000; AI Service theo h╞░ß╗¢ng dß║½n README chß║íy cß╗òng 8000.
  - Kh├┤ng cß║ºn `trust proxy` khi truy cß║¡p trß╗▒c tiß║┐p localhost, kh├┤ng qua reverse proxy/TLS termination.
- Cß║¡p nhß║¡t mß╗Ñc 8 README ─æß╗â thay nß╗Öi dung trß║íng th├íi Backend/Auth c┼⌐ ─æ├ú lß╗ùi thß╗¥i bß║▒ng danh s├ích ph├ón hß╗ç hiß╗çn c├│, kß║┐t quß║ú regression 15/15, NFR load smoke, migration status v├á phß║ím vi nghiß╗çm thu c├▓n lß║íi.
- ─É├ú ─æß╗ìc `docs/acceptance-criteria.md`: c├│ ti├¬u ch├¡ Admin, Customer, Inventory, AI Visual Search v├á NFR; cß║ºn ph├ón loß║íi Backend API so vß╗¢i UI/Frontend, t├¡ch hß╗úp to├án hß╗ç thß╗æng v├á vß║¡n h├ánh backup/restore. Kh├┤ng ─æ├ính dß║Ñu c├íc ti├¬u ch├¡ UI hoß║╖c Stage 7/8 l├á thiß║┐u s├│t cß╗ºa ri├¬ng Backend Giai ─æoß║ín 4.
- Commit README: `ea38251ef4d9195cc06b814f674e4226071417b8` (`docs(readme): refresh backend and local demo status`).
- Ch╞░a thay ─æß╗òi source nghiß╗çp vß╗Ñ, schema/migration hoß║╖c dß╗» liß╗çu; kh├┤ng truy cß║¡p Official DB; kh├┤ng merge v├áo `main`.
- C├┤ng viß╗çc tiß║┐p theo: lß║¡p ma trß║¡n truy vß║┐t ti├¬u ch├¡ Backend Giai ─æoß║ín 4 tß╗½ Acceptance Criteria ─æß║┐n module/API/test evidence; x├íc minh tß╗½ng ti├¬u ch├¡ c├▓n thiß║┐u thay v├¼ suy luß║¡n ho├án th├ánh chß╗ë tß╗½ tß╗òng sß╗æ test suite.


### Ho├án thiß╗çn AI Visual Search ΓÇô giß╗¢i hß║ín l╞░ß╗út theo Customer v├á IP ΓÇô 23/12/2026

- ─Éß╗æi chiß║┐u `AI-AC-12` vß╗¢i source ph├ít hiß╗çn tr╞░ß╗¢c thay ─æß╗òi: Visual Search ─æ├ú c├│ IP rate limit 5 request/ph├║t v├á concurrency limit 2, nh╞░ng route ch╞░a nß║íp Session/Customer n├¬n ch╞░a ├íp dß╗Ñng quota ─æß╗Öc lß║¡p theo t├ái khoß║ún Customer.
- ─É├ú triß╗ân khai tr├¬n nh├ính `feature/admin-customer-management`:
  - Th├¬m `optional-authenticate.middleware.js`: Guest kh├┤ng c├│ Session tiß║┐p tß╗Ñc truy cß║¡p public endpoint; request c├│ Session ─æ╞░ß╗úc x├íc thß╗▒c qua middleware hiß╗çn h├ánh v├á nß║íp `req.account`, ─æß╗ông thß╗¥i vß║½n ├íp dß╗Ñng quy tß║»c t├ái khoß║ún bß╗ï kh├│a/Session kh├┤ng hß╗úp lß╗ç.
  - Giß╗» IP limiter 5 request/ph├║t cho mß╗ìi caller.
  - Th├¬m Customer account limiter 5 request/ph├║t, key theo account ID; chß╗ë ├íp dß╗Ñng cho role CUSTOMER. Admin/Guest kh├┤ng bß╗ï ├íp quota account.
  - Gß║»n thß╗⌐ tß╗▒ middleware: IP limiter ΓåÆ optional authentication ΓåÆ Customer account limiter ΓåÆ concurrency limiter ΓåÆ upload/validation/controller. Nh╞░ vß║¡y IP quota ─æ╞░ß╗úc kiß╗âm tra tr╞░ß╗¢c khi truy vß║Ñn Account.
  - Bß╗ò sung unit test cho quota ─æß╗Öc lß║¡p theo Customer (mß╗Öt Customer bß╗ï 429 ß╗ƒ request thß╗⌐ 6, Customer kh├íc vß║½n c├│ quota ri├¬ng, Guest/Admin kh├┤ng chß╗ïu account quota) v├á giß╗¢i hß║ín concurrency tß╗æi ─æa 2, giß║úi ph├│ng slot idempotent tr├¬n finish/close.
  - ─É─âng k├╜ task `test:ai-visual-search` v├á ─æ╞░a v├áo `test:backend` (dß╗▒ kiß║┐n t─âng tß╗½ 15 l├¬n 16 nh├│m regression sau khi chß║íy x├íc nhß║¡n).
  - Cß║¡p nhß║¡t API Design m├┤ tß║ú IP quota v├á account quota ─æß╗Öc lß║¡p.
- C├íc commit triß╗ân khai:
  - `2e76620471e5abca411d4b6e04e13d1d682b101b` optional authentication middleware.
  - `e2dcd360d4021e6edf121a7a2dec3d05a6b88b99` account rate limiter.
  - `fb7e1fb74f907213cbf1b9319cd7ce67727a370c` route middleware order.
  - `a04b928667c8f37af907c7ce2cd7b95008472833` regression task registration.
  - `4f9ea815fd7718182d254449c1c2b9b3b6c81703` Customer quota unit test.
  - `4c92f89f9001bc9166ab9d07e0fd423b7de6cabe` npm script.
  - `8c9aea77ac374e20b8919ff8dbcce5e6bc96d6ed` concurrency unit test.
  - `6d4aeb978adf049baffe5525c9f0420bddc6ae58` API Design.
- **Trß║íng th├íi x├íc minh:** code v├á test ─æ├ú ─æ╞░ß╗úc th├¬m nh╞░ng ch╞░a chß║íy trong m├┤i tr╞░ß╗¥ng local cß╗ºa ng╞░ß╗¥i d├╣ng. Ch╞░a ghi nhß║¡n PASS cho task mß╗¢i hoß║╖c regression tß╗òng thß╗â sau thay ─æß╗òi.
- Kh├┤ng thay ─æß╗òi Prisma Schema/migration, kh├┤ng thao t├íc dß╗» liß╗çu Database, kh├┤ng truy cß║¡p Official DB v├á kh├┤ng merge v├áo `main`.


### X├íc nhß║¡n AI Visual Search rate limit v├á Backend Regression 16/16 ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng ─æ├ú chß║íy lß║íi `npm run test:backend` tr├¬n Development local v├á x├íc nhß║¡n **tß║Ñt cß║ú ─æß╗üu PASS** sau khi th├¬m `test:ai-visual-search` v├áo regression runner.
- Regression runner hiß╗çn gß╗ôm 16 nh├│m: AI Visual Search, Catalog, Auth, Admin Product, Admin Inventory, Admin Order, Customer Checkout, Customer Order, Customer Cart, Customer Profile, Admin Customer, Admin Dashboard, Coupons, Notifications, Audit Logs v├á Admin Settings.
- Kß║┐t quß║ú x├íc nhß║¡n mß╗¢i bao gß╗ôm unit test quota Visual Search 5 request/ph├║t theo IP cho mß╗ìi caller, quota ─æß╗Öc lß║¡p 5 request/ph├║t theo Customer account, v├á concurrency tß╗æi ─æa 2. Guest/Admin kh├┤ng chß╗ïu account quota; mß╗ùi Customer c├│ quota ri├¬ng.
- README ─æ├ú ─æ╞░ß╗úc ─æß╗ông bß╗Ö tß╗½ 15/15 l├¬n 16/16 nh├│m regression.
- Kh├┤ng c├│ thay ─æß╗òi Prisma Schema/migration; kh├┤ng cß║ºn reset database. Kh├┤ng thao t├íc Official DB, kh├┤ng x├│a dß╗» liß╗çu/file local v├á kh├┤ng merge v├áo `main`.
- Tiß║┐p tß╗Ñc r├á so├ít Acceptance Criteria Backend theo module v├á bß║▒ng chß╗⌐ng API/E2E; PASS cß╗ºa regression kh├┤ng tß╗▒ ─æß╗Öng ─æß╗ông ngh─⌐a mß╗ìi ti├¬u ch├¡ nghiß╗çm thu ─æ├ú ─æ╞░ß╗úc chß╗⌐ng minh.


### R├á so├ít ORDER-AC-36 ΓÇô bß╗ò sung ng╞░ß╗¥i thß╗▒c hiß╗çn giao thß║Ñt bß║íi ΓÇô 23/12/2026

- ─Éß╗æi chiß║┐u `ORDER-AC-36` vß╗¢i API Customer Order ph├ít hiß╗çn GET `/api/v1/orders/:orderId` ─æ├ú trß║ú `reason` v├á `attemptedAt` trong DeliveryFailure nh╞░ng thiß║┐u t├¬n Admin thß╗▒c hiß╗çn, d├╣ bß║úng `delivery_failures` ─æ├ú c├│ `admin_id` v├á quan hß╗ç Prisma `admin`.
- Sß╗¡a `customer-order.service.js` ─æß╗â select quan hß╗ç Admin v├á trß║ú `admin.fullName` trong tß╗½ng DeliveryFailure; kh├┤ng cß║ºn th├¬m cß╗Öt, migration hoß║╖c thay ─æß╗òi schema.
- Bß╗ò sung HTTP E2E trong `test/customer-order.http.e2e.test.js`: tß║ío DeliveryFailure gß║»n Admin fixture, gß╗ìi Customer Order detail v├á assert reason, thß╗¥i ─æiß╗âm, t├¬n Admin. Cleanup fixture theo thß╗⌐ tß╗▒ an to├án.
- Cß║¡p nhß║¡t API Design m├┤ tß║ú ─æß║ºy ─æß╗º tr╞░ß╗¥ng Admin trong DeliveryFailure.
- **Trß║íng th├íi kiß╗âm thß╗¡:** ng╞░ß╗¥i d├╣ng ─æ├ú x├íc nhß║¡n `npm run test:backend` PASS to├án bß╗Ö sau khi bß╗ò sung HTTP E2E n├áy. V├¼ `test:customer-order` nß║▒m trong danh s├ích regressionTaskNames, b├ái kiß╗âm thß╗¡ ORDER-AC-36 ─æ├ú ─æ╞░ß╗úc thß╗▒c thi trong lß║ºn regression mß╗¢i nhß║Ñt. Kh├┤ng ghi nhß║¡n lß╗ùi.
- Kh├┤ng thay ─æß╗òi Prisma Schema/migration; kh├┤ng thao t├íc Official DB, kh├┤ng x├│a dß╗» liß╗çu/file local v├á kh├┤ng merge v├áo `main`.

### X├íc nhß║¡n Backend Regression sau bß╗ò sung Customer Order E2E ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng x├íc nhß║¡n chß║íy `npm run test:backend` tr├¬n Development local: **to├án bß╗Ö 16/16 nh├│m regression PASS**, kh├┤ng c├│ nh├│m thß║Ñt bß║íi.
- Regression runner gß╗ìi `test:customer-order`; task n├áy bao gß╗ôm validation tests v├á `test/customer-order.http.e2e.test.js`. Do ─æ├│ HTTP E2E mß╗¢i cho `ORDER-AC-36` (DeliveryFailure reason, attemptedAt v├á t├¬n Admin thß╗▒c hiß╗çn) ─æ├ú ─æ╞░ß╗úc chß║íy trong l╞░ß╗út regression n├áy.
- Auth HTTP E2E c┼⌐ng PASS trong l╞░ß╗út regression mß╗¢i nhß║Ñt. Tr╞░ß╗¢c ─æ├│ ─æ├ú c├│ mß╗Öt lß║ºn chß║íy ─æ╞ín lß║╗ thß║Ñt bß║íi ß╗ƒ assertion hai Admin login ─æß╗ông thß╗¥i (kß╗│ vß╗ìng 1 session hoß║ít ─æß╗Öng, quan s├ít 2), nh╞░ng lß║ºn chß║íy `test:auth` tiß║┐p theo PASS 9/9 v├á full regression mß╗¢i nhß║Ñt PASS. Ch╞░a ─æß╗º bß║▒ng chß╗⌐ng ─æß╗â kß║┐t luß║¡n nguy├¬n nh├ón gß╗æc ─æ├ú ─æ╞░ß╗úc loß║íi bß╗Å; tiß║┐p tß╗Ñc theo d├╡i nß║┐u lß╗ùi t├íi diß╗àn.
- Kh├┤ng thay ─æß╗òi Prisma Schema/migration; kh├┤ng cß║ºn reset Development DB. Kh├┤ng truy cß║¡p Official DB, kh├┤ng x├│a dß╗» liß╗çu/file local v├á kh├┤ng merge v├áo `main`.
- **Trß║íng th├íi tiß║┐p theo:** tiß║┐p tß╗Ñc kiß╗âm to├ín truy vß║┐t Acceptance Criteria Backend v├á ─æß╗æi chiß║┐u cß║Ñu h├¼nh demo local. Regression PASS l├á bß║▒ng chß╗⌐ng thß╗▒c thi test, kh├┤ng thay thß║┐ viß╗çc r├á so├ít ─æß╗Ö bao phß╗º tß╗½ng AC.

### Mß╗ƒ rß╗Öng truy vß║┐t CUS-AC-50..58 ΓÇô Customer tß╗▒ x├│a t├ái khoß║ún ΓÇô 23/12/2026

- Kiß╗âm tra `customer.service.js`, `customer.routes.js` v├á HTTP E2E hiß╗çn c├│: luß╗ông tß╗▒ x├│a ─æ├ú c├│ kiß╗âm tra Customer ─æang Active qua `authenticate`, x├íc minh mß║¡t khß║⌐u, chß║╖n Order Pending Confirmation/Confirmed/Shipping, transaction x├│a Account v├á thu hß╗ôi session, nh╞░ng bß║▒ng chß╗⌐ng E2E ch╞░a bao phß╗º ─æß║ºy ─æß╗º rollback, ─æ─âng k├╜ lß║íi email, dß╗» liß╗çu giao dß╗ïch phß╗Ñ thuß╗Öc v├á bß║úo to├án thß╗æng k├¬ tß╗òng hß╗úp.
- Mß╗ƒ rß╗Öng `backend/test/customer-profile-address.http.e2e.test.js` ─æß╗â kiß╗âm tra:
  - Customer LOCKED kh├┤ng thß╗â gß╗ìi API tß╗▒ x├│a; session bß╗ï thu hß╗ôi.
  - Nhiß╗üu session cß╗ºa Customer ─æ╞░ß╗úc giß╗» nguy├¬n khi transaction x├│a thß║Ñt bß║íi v├á ─æß╗üu bß╗ï thu hß╗ôi khi x├│a th├ánh c├┤ng.
  - D├╣ng mß╗Öt quan hß╗ç `SystemConfiguration.updatedByAdminId` c├│ FK RESTRICT l├ám ─æiß╗üu kiß╗çn g├óy lß╗ùi ß╗ƒ b╞░ß╗¢c x├│a Account; x├íc nhß║¡n transaction rollback giß╗» Account, Address, Order, OrderItem, Cart, CartSyncRequest v├á session.
  - Khi x├│a th├ánh c├┤ng, x├íc nhß║¡n cascade x├│a Address, Cart/CartItem, CartSyncRequest, Order lß╗ïch sß╗¡, OrderItem, OrderStatusHistory, CODPayment, DeliveryFailure v├á Notification Customer.
  - X├íc nhß║¡n BusinessStatistic tß╗òng hß╗úp vß║½n tß╗ôn tß║íi; thao t├íc x├│a th├ánh c├┤ng kh├┤ng tß║ío AuditLog hoß║╖c Notification Admin.
  - Session c┼⌐ kh├┤ng thß╗â gß╗ìi API sau khi x├│a; Guest c├│ thß╗â ─æ─âng k├╜ lß║íi bß║▒ng email c┼⌐ v├á nhß║¡n Account ID mß╗¢i.
- File kiß╗âm thß╗¡ ─æ├ú ─æ╞░ß╗úc cß║¡p nhß║¡t tr├¬n branch `feature/admin-customer-management`; task `test:customer-profile` hiß╗çn ─æ├ú ─æ╞░ß╗úc ─æ─âng k├╜ trong `test:backend`, n├¬n full regression sß║╜ thß╗▒c thi c├íc kiß╗âm tra mß╗¢i.
- **Trß║íng th├íi x├íc minh:** Ng╞░ß╗¥i d├╣ng ─æ├ú chß║íy `npm run test:customer-profile` tr├¬n Development local v├á x├íc nhß║¡n **7/7 PASS**. Log P2003 l├á lß╗ùi FK RESTRICT c├│ chß╗º ─æ├¡ch; test tß╗òng thß╗â th├ánh c├┤ng. Ch╞░a chß║íy lß║íi full regression sau phß║ºn bß╗ò sung AI Visual Search E2E mß╗¢i nhß║Ñt.
- Kh├┤ng thao t├íc Official DB, kh├┤ng x├│a dß╗» liß╗çu/file local v├á kh├┤ng merge v├áo `main`.

- **Sß╗¡a lß╗ùi sau l╞░ß╗út kiß╗âm thß╗¡ ─æß║ºu ti├¬n:** test gß╗ìi nhß║ºm Prisma delegate `prisma.codPayment`; model `CODPayment` ─æ╞░ß╗úc Prisma Client expose d╞░ß╗¢i t├¬n `prisma.cODPayment`. ─É├ú sß╗¡a tß║íi commit `5a9a967`. Sau khi pull ─æß║┐n `3c26776`, ng╞░ß╗¥i d├╣ng x├íc nhß║¡n `npm run test:customer-profile` PASS 7/7; P2003 l├á lß╗ùi FK c├│ chß╗º ─æ├¡ch v├á test ─æ├ú x├íc nhß║¡n rollback th├ánh c├┤ng.


### Bß╗ò sung AI Visual Search HTTP E2E ΓÇô 23/12/2026

- Sau khi Customer Profile tß╗▒ x├│a t├ái khoß║ún ─æ├ú PASS 7/7, tiß║┐p tß╗Ñc r├á so├ít AI Visual Search v├á x├íc ─æß╗ïnh regression tr╞░ß╗¢c mß╗¢i chß╗⌐ng minh quota/concurrency middleware; ch╞░a c├│ HTTP E2E cho upload ß║únh, gß╗ìi AI Service v├á truy vß║Ñn pgvector.
- Bß╗ò sung backend/test/ai-visual-search.http.e2e.test.js:
  - Khß╗ƒi tß║ío AI Service giß║ú lß║¡p trong test, x├íc minh endpoint nß╗Öi bß╗Ö v├á X-Internal-Service-Key; trß║ú embedding CLIP 512 chiß╗üu.
  - Tß║ío fixture Product/ProductImage v├á vector embedding trong Development DB; gß╗¡i multipart image qua API HTTP v├á x├íc nhß║¡n Guest/Customer ─æß╗üu nhß║¡n ─æ├║ng Product match tß╗½ pgvector.
  - Kiß╗âm tra AI Service trß║ú lß╗ùi 503 ─æ╞░ß╗úc Backend xß╗¡ l├╜ th├ánh lß╗ùi HTTP 500 tß╗òng qu├ít; ß║únh sai ─æß╗ïnh dß║íng v├á request thiß║┐u file bß╗ï tß╗½ chß╗æi tr╞░ß╗¢c khi gß╗ìi AI.
  - Cleanup fixture Account/Product/Category/Team/session; kh├┤ng thay ─æß╗òi cß║Ñu h├¼nh threshold hiß╗çn c├│.
- ─É─âng k├╜ HTTP E2E v├áo task test:ai-visual-search, do ─æ├│ ─æ╞░ß╗úc chß║íy c├╣ng npm run test:backend.
- Trß║íng th├íi: mß╗¢i bß╗ò sung source kiß╗âm thß╗¡; CH╞»A x├íc nhß║¡n chß║íy tr├¬n Development local. Ch╞░a thay ─æß╗òi nghiß╗çp vß╗Ñ API, Prisma Schema/migration hoß║╖c cß║Ñu h├¼nh m├┤i tr╞░ß╗¥ng; kh├┤ng reset DB v├á kh├┤ng truy cß║¡p Official DB.
- Kh├┤ng x├│a file/dß╗» liß╗çu local v├á kh├┤ng merge v├áo main.

- **─Éiß╗üu chß╗ënh sau l╞░ß╗út chß║íy local ─æß║ºu ti├¬n:** Development DB kh├┤ng c├│ row `AI_VISUAL_SEARCH_SIMILARITY_THRESHOLD`; Backend y├¬u cß║ºu cß║Ñu h├¼nh n├áy v├á trß║ú lß╗ùi khi thiß║┐u. E2E fixture nay tß║ío tß║ím gi├í trß╗ï kiß╗âm thß╗¡ `0.5` chß╗ë khi ch╞░a tß╗ôn tß║íi, giß╗» nguy├¬n row c├│ sß║╡n v├á chß╗ë x├│a row do ch├¡nh test tß║ío. ─É├óy l├á fixture dß╗» liß╗çu trong Development DB, kh├┤ng thay ─æß╗òi nghiß╗çp vß╗Ñ hoß║╖c cß║Ñu h├¼nh m├┤i tr╞░ß╗¥ng. ─É├ú cß║¡p nhß║¡t trong commit `3a40d27`; cß║ºn chß║íy lß║íi `npm run test:ai-visual-search` ─æß╗â x├íc minh.


### Sß╗¡a fixture AI Visual Search HTTP E2E ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng chß║íy `npm run test:ai-visual-search`: hai unit tests rate limit/concurrency PASS; HTTP E2E dß╗½ng ß╗ƒ INSERT vector vß╗¢i PostgreSQL error `23502` do c├óu SQL th├┤ kh├┤ng truyß╗ün cß╗Öt `id` bß║»t buß╗Öc cß╗ºa `product_image_embeddings`.
- ─Éß╗æi chiß║┐u Prisma Schema v├á integration test P3.3.2 x├íc nhß║¡n bß║úng y├¬u cß║ºu UUID `id` v├á `updated_at`; Prisma `@default(uuid())` kh├┤ng tß╗▒ ├íp dß╗Ñng cho SQL th├┤.
- ─É├ú sß╗¡a fixture HTTP E2E ─æß╗â truyß╗ün `randomUUID()` v├áo `id`, ─æß╗ông thß╗¥i ─æß║╖t `updated_at = NOW()`, theo ─æ├║ng mß║½u INSERT cß╗ºa integration test hiß╗çn c├│. Kh├┤ng sß╗¡a API runtime, schema/migration hoß║╖c dß╗» liß╗çu ngo├ái fixture.
- Commit sß╗¡a: `0f4a496ab70df98a61a5920e381059ed73f63985` (`test(ai): provide required embedding UUID in visual search E2E`).
- **Trß║íng th├íi:** ─æ├ú push l├¬n `feature/admin-customer-management`; ch╞░a x├íc nhß║¡n chß║íy lß║íi. Sau khi pull, chß║íy `npm run test:ai-visual-search`; nß║┐u PASS tiß║┐p tß╗Ñc `npm run test:backend` v├á `npm run test:nfr-load`.
- Kh├┤ng reset DB, kh├┤ng thao t├íc Official DB, kh├┤ng x├│a file local v├á kh├┤ng merge v├áo `main`.

### X├íc nhß║¡n AI Visual Search HTTP E2E v├á Backend Regression ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng x├íc nhß║¡n chß║íy `npm run test:ai-visual-search`: **3/3 tests PASS**, gß╗ôm:
  - Customer account rate limit 5 request/ph├║t ─æß╗Öc lß║¡p.
  - Concurrency giß╗¢i hß║ín tß╗æi ─æa 2 request v├á giß║úi ph├│ng slot ─æ├║ng mß╗Öt lß║ºn.
  - HTTP E2E Guest/Customer upload ß║únh, gß╗ìi AI Service giß║ú lß║¡p, nhß║¡n embedding 512 chiß╗üu, truy vß║Ñn pgvector v├á x├íc minh kß║┐t quß║ú; kiß╗âm tra cß║ú lß╗ùi AI Service, ß║únh kh├┤ng hß╗úp lß╗ç v├á thiß║┐u file.
- L╞░ß╗út chß║íy ─æß║ºu gß║╖p lß╗ùi fixture SQL thiß║┐u UUID `id` trong `product_image_embeddings`; ─æ├ú bß╗ò sung `randomUUID()` v├á `updated_at = NOW()`. L╞░ß╗út chß║íy tiß║┐p theo PASS ho├án to├án.
- Log `AI_SERVICE_AUTH_ERROR` trong E2E l├á lß╗ùi x├íc thß╗▒c AI Service ─æ╞░ß╗úc test cß╗æ ├╜ m├┤ phß╗Ång; test x├íc nhß║¡n Backend xß╗¡ l├╜ lß╗ùi ─æ├║ng v├á vß║½n PASS.
- Sau ─æ├│ ng╞░ß╗¥i d├╣ng x├íc nhß║¡n **`npm run test:backend` PASS to├án bß╗Ö**, bao gß╗ôm nh├│m AI Visual Search mß╗¢i v├á c├íc nh├│m regression c├▓n lß║íi (16/16 nh├│m).
- Kh├┤ng thay ─æß╗òi Prisma Schema/migration; kh├┤ng y├¬u cß║ºu reset DB. Kh├┤ng thao t├íc Official DB, kh├┤ng x├│a file local v├á kh├┤ng merge v├áo `main`.
- Viß╗çc c├▓n lß║íi tr╞░ß╗¢c nghiß╗çm thu Backend: chß║íy lß║íi NFR load smoke sau thay ─æß╗òi mß╗¢i; thiß║┐t lß║¡p/kiß╗âm tra cß║Ñu h├¼nh threshold vß║¡n h├ánh thß╗▒c tß║┐ cho AI Visual Search (fixture E2E chß╗ë tß║ío gi├í trß╗ï tß║ím khi thiß║┐u, kh├┤ng thay thß║┐ cß║Ñu h├¼nh demo); tiß║┐p tß╗Ñc ma trß║¡n truy vß║┐t Acceptance Criteria Backend.

### X├íc nhß║¡n NFR Load Smoke sau AI Visual Search E2E ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng chß║íy `npm run test:nfr-load` tr├¬n local Development DB v├á x├íc nhß║¡n **1/1 test PASS**.
- Kß╗ïch bß║ún ghi nhß║¡n 20 ng╞░ß╗¥i d├╣ng m├┤ phß╗Ång, 10 request th├┤ng th╞░ß╗¥ng ─æß╗ông thß╗¥i; public API max **363 ms**, nh├│m 10 request max **109,7 ms**, Admin Dashboard max **40,8 ms**; tß╗òng thß╗¥i gian test **2.185,2 ms**.
- ─É├óy l├á load smoke test cß╗Ñc bß╗Ö vß╗¢i tß║úi m├┤ phß╗Ång giß╗¢i hß║ín, kh├┤ng phß║úi chß╗⌐ng nhß║¡n tß║úi production hoß║╖c kiß╗âm thß╗¡ tß║úi k├⌐o d├ái.
- Kß║┐t quß║ú n├áy bß╗ò sung bß║▒ng chß╗⌐ng sau khi th├¬m AI Visual Search HTTP E2E; Backend regression tr╞░ß╗¢c ─æ├│ c┼⌐ng ─æ├ú ─æ╞░ß╗úc ng╞░ß╗¥i d├╣ng x├íc nhß║¡n PASS to├án bß╗Ö 16/16 nh├│m.
- Kh├┤ng thay ─æß╗òi source nghiß╗çp vß╗Ñ, Prisma Schema/migration hoß║╖c dß╗» liß╗çu; kh├┤ng reset DB, kh├┤ng thao t├íc Official DB, kh├┤ng x├│a file local v├á kh├┤ng merge v├áo `main`.
- Viß╗çc c├▓n lß║íi: thiß║┐t lß║¡p/kiß╗âm tra cß║Ñu h├¼nh threshold vß║¡n h├ánh thß╗▒c tß║┐ cho AI Visual Search v├á ho├án thiß╗çn ma trß║¡n truy vß║┐t Acceptance Criteria Backend.

### ─É├¡nh ch├¡nh r├á so├ít cß║Ñu h├¼nh AI Visual Search ΓÇô 23/12/2026

- R├á so├ít lß║íi lß╗ïch sß╗¡ l├ám viß╗çc ng├áy 16/12/2026 x├íc nhß║¡n ng╞░ß╗¥i d├╣ng ─æ├ú tß║ío cß║Ñu h├¼nh Development DB: `AI_VISUAL_SEARCH_SIMILARITY_THRESHOLD = 0.25`, m├┤ tß║ú ΓÇ£Minimum cosine similarity threshold for AI visual search.ΓÇ¥
- Code hiß╗çn tß║íi ─æ├ú c├│ ─æß║ºy ─æß╗º ─æ╞░ß╗¥ng ─æß╗ìc v├á ├íp dß╗Ñng threshold: `system-config.service.js` ─æß╗ìc/validate SystemConfiguration; `ai.service.js` expose `getVisualSearchThreshold()`; `visual-search.service.js` lß╗ìc cosine similarity theo threshold.
- `backend/check-config.mjs` l├á script kiß╗âm tra cß║Ñu h├¼nh threshold hiß╗çn c├│.
- Admin Settings `GET/PATCH /admin/settings` ─æ├ú tß╗ôn tß║íi, nh╞░ng chß╗ë quß║ún l├╜ `shippingFee` v├á `lowStockThreshold`; ch╞░a cung cß║Ñp API chß╗ënh AI threshold. API Design mß╗Ñc 20.10 hiß╗çn m├┤ tß║ú ─æ├║ng hai field n├áy.
- E2E test chß╗ë tß║ío tß║ím threshold 0.5 khi DB test kh├┤ng c├│ key, bß║úo to├án cß║Ñu h├¼nh c├│ sß║╡n v├á chß╗ë x├│a fixture do test tß║ío. ─É├óy kh├┤ng phß║úi bß║▒ng chß╗⌐ng cß║Ñu h├¼nh Development DB thß╗▒c tß║┐ ─æang thiß║┐u.
- ─É├¡nh ch├¡nh trß║íng th├íi: kh├┤ng cß║ºn triß╗ân khai lß║íi threshold service hoß║╖c mß║╖c ─æß╗ïnh threshold. Viß╗çc c├▓n lß║íi tr╞░ß╗¢c khi kß║┐t luß║¡n runtime config l├á x├íc minh key/value hiß╗çn ─æang c├│ trong Development DB bß║▒ng `npm run check-config` (script `backend/check-config.mjs`). Mß╗ƒ rß╗Öng Admin Settings ─æß╗â chß╗ënh threshold l├á t├¡nh n─âng mß╗¢i, kh├┤ng phß║úi lß╗ùi thiß║┐u c╞í chß║┐ AI Visual Search hiß╗çn tß║íi.

### Kh├┤i phß╗Ñc c├┤ng cß╗Ñ provision AI Visual Search threshold ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng chß║íy `node check-config.mjs` v├á x├íc nhß║¡n Development DB thiß║┐u `AI_VISUAL_SEARCH_SIMILARITY_THRESHOLD`; runtime config ch╞░a ─æ╞░ß╗úc provision trong DB hiß╗çn tß║íi.
- Bß╗ò sung `backend/scripts/ensure-visual-search-threshold.js` v├á npm script `config:visual-search:ensure`.
- Script chß╗ë chß║Ñp nhß║¡n ─æ├║ng Development DB identity `localhost:5433/nnkb_football_shop_dev`, y├¬u cß║ºu nhß║¡p x├íc nhß║¡n ch├¡nh x├íc tr╞░ß╗¢c khi thao t├íc; kh├┤ng chß║íy migration/reset.
- Nß║┐u key ch╞░a tß╗ôn tß║íi, script tß║ío cß║Ñu h├¼nh vß╗¢i gi├í trß╗ï ─æ├ú thß╗æng nhß║Ñt tr╞░ß╗¢c ─æ├óy `0.25`; nß║┐u key ─æ├ú tß╗ôn tß║íi, giß╗» nguy├¬n gi├í trß╗ï, kh├┤ng ghi ─æ├¿.
- Kh├┤ng thay ─æß╗òi Prisma schema/migration; kh├┤ng truy cß║¡p Official DB; kh├┤ng merge v├áo main.
- Chß╗¥ ng╞░ß╗¥i d├╣ng pull branch v├á chß║íy script provision, sau ─æ├│ x├íc minh bß║▒ng `node check-config.mjs`.

### X├íc minh cß║Ñu h├¼nh AI Visual Search tr├¬n Development DB ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng ─æ├ú chß║íy `npm run config:visual-search:ensure`; script x├íc nhß║¡n ─æ├║ng identity `localhost:5433/nnkb_football_shop_dev` v├á tß║ío `AI_VISUAL_SEARCH_SIMILARITY_THRESHOLD = 0.25`.
- Ng╞░ß╗¥i d├╣ng tiß║┐p tß╗Ñc chß║íy `node check-config.mjs`; kß║┐t quß║ú x├íc nhß║¡n `AI Visual Search threshold: 0.25`.
- Runtime config AI Visual Search hiß╗çn ─æ├ú ─æ╞░ß╗úc provision v├á x├íc minh tr├¬n Development DB. Kh├┤ng cß║ºn migration hoß║╖c thay ─æß╗òi schema.
- C├┤ng cß╗Ñ provision c├│ t├¡nh idempotent theo h╞░ß╗¢ng bß║úo to├án: nß║┐u key ─æ├ú tß╗ôn tß║íi th├¼ kh├┤ng ghi ─æ├¿.
- Kh├┤ng t├íc ─æß╗Öng Official DB; ch╞░a merge v├áo main.


### X├íc nhß║¡n AI Visual Search vß╗¢i threshold Development thß╗▒c tß║┐ ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng ─æ├ú chß║íy lß║íi `npm run test:ai-visual-search` sau khi provision v├á x├íc minh `AI_VISUAL_SEARCH_SIMILARITY_THRESHOLD = 0.25` tr├¬n Development DB.
- **Kß║┐t quß║ú: 3/3 tests PASS**:
  - Customer account rate limit ─æß╗Öc lß║¡p 5 request/ph├║t.
  - Concurrency tß╗æi ─æa 2 request v├á giß║úi ph├│ng slot ─æ├║ng mß╗Öt lß║ºn.
  - HTTP E2E Guest/Customer upload ß║únh, tß║ío embedding, truy vß║Ñn vector v├á xß╗¡ l├╜ c├íc tr╞░ß╗¥ng hß╗úp AI Service lß╗ùi, ß║únh kh├┤ng hß╗úp lß╗ç, thiß║┐u file.
- E2E c├│ log `AI_SERVICE_AUTH_ERROR` v├¼ test chß╗º ─æß╗Öng m├┤ phß╗Ång AI Service authentication/configuration failure; assertion xß╗¡ l├╜ lß╗ùi th├ánh c├┤ng, kh├┤ng phß║úi lß╗ùi runtime c├▓n tß╗ôn tß║íi.
- Nh╞░ vß║¡y AI Visual Search ─æ├ú c├│ bß║▒ng chß╗⌐ng kiß╗âm thß╗¡ tr├¬n cß║Ñu h├¼nh Development thß╗▒c tß║┐ `0.25`; kh├┤ng chß╗ë dß╗▒a v├áo threshold fixture tß║ím cß╗ºa test.
- Kh├┤ng thay ─æß╗òi source nghiß╗çp vß╗Ñ, Prisma Schema/migration hoß║╖c dß╗» liß╗çu cß║Ñu h├¼nh; kh├┤ng reset DB, kh├┤ng truy cß║¡p Official DB v├á kh├┤ng merge v├áo `main`.
- Tiß║┐p tß╗Ñc Stage 4: truy vß║┐t Acceptance Criteria Backend theo module/API/test evidence, r├á so├ít c├íc NFR c├▓n lß║íi v├á x├íc minh lß║íi Prisma migration status tr╞░ß╗¢c khi chß╗æt nghiß╗çm thu.


### Truy vß║┐t NFR Backend ΓÇô hiß╗çu n─âng, giao dß╗ïch v├á AI ΓÇô 23/12/2026

- ─É├ú ─æß╗æi chiß║┐u `docs/acceptance-criteria.md` mß╗Ñc 7 vß╗¢i test v├á source Backend tr├¬n branch hiß╗çn tß║íi; ghi nhß║¡n bß║▒ng chß╗⌐ng cho nh├│m NFR-AC-01..06:
  - **NFR-AC-01:** `test:nfr-load` m├┤ phß╗Ång 20 request Product ─æß╗ông thß╗¥i; lß║ºn chß║íy local ─æ╞░ß╗úc ng╞░ß╗¥i d├╣ng x├íc nhß║¡n public API max 363 ms, d╞░ß╗¢i ng╞░ß╗íng 2 gi├óy.
  - **NFR-AC-02:** c├╣ng b├ái smoke gß╗ìi Admin Dashboard; lß║ºn chß║íy local ghi nhß║¡n 40,8 ms, d╞░ß╗¢i ng╞░ß╗íng 3 gi├óy.
  - **NFR-AC-03:** smoke test x├íc nhß║¡n 20 request ─æß╗ông thß╗¥i v├á 10 request th├┤ng th╞░ß╗¥ng ─æß╗ông thß╗¥i ─æß╗üu trß║ú HTTP 200; nh├│m 10 request c├│ max 109,7 ms.
  - **NFR-AC-04:** `customer-checkout.http.e2e.test.js` tß║ío 3 Customer gß╗¡i 3 request ─æß║╖t h├áng ─æß╗ông thß╗¥i cho Variant chß╗ë c├▓n 2 ─æ╞ín vß╗ï; kß║┐t quß║ú 2 ─æ╞ín th├ánh c├┤ng/1 request bß╗ï tß╗½ chß╗æi, tß╗ôn kho vß╗ü 0, c├│ ─æ├║ng 2 InventoryAdjustment. ─É├óy l├á bß║▒ng chß╗⌐ng chß╗æng oversell v├á tß╗ôn kho ├óm.
  - **NFR-AC-05:** Visual Search concurrency middleware giß╗¢i hß║ín tß╗æi ─æa 2 request ─æang xß╗¡ l├╜; unit test t╞░╞íng ß╗⌐ng PASS trong `test:ai-visual-search`. C├íc request mua sß║»m th├┤ng th╞░ß╗¥ng ─æ╞░ß╗úc kiß╗âm tra ri├¬ng trong NFR load smoke.
  - **NFR-AC-06:** Backend Visual Search c├│ deadline 30 gi├óy, AbortController hß╗ºy request khi hß║┐t hß║ín/ngß║»t kß║┐t nß╗æi; AI embedding HTTP client c┼⌐ng c├│ timeout 30 gi├óy. HTTP E2E v├á rate-limit/concurrency tests PASS; timeout thß╗▒c tß║┐ 30 gi├óy ch╞░a ─æ╞░ß╗úc m├┤ phß╗Ång chß╗¥ ─æß╗º 30 gi├óy trong l╞░ß╗út test hiß╗çn tß║íi.
- **Giß╗¢i hß║ín bß║▒ng chß╗⌐ng:** NFR load smoke l├á kiß╗âm thß╗¡ cß╗Ñc bß╗Ö tr├¬n Development DB, kh├┤ng phß║úi kiß╗âm thß╗¡ tß║úi production hoß║╖c tß║úi k├⌐o d├ái. NFR-AC-01..03 c├│ sß╗æ ─æo ─æß╗ïnh l╞░ß╗úng; NFR-AC-04..06 c├│ bß║▒ng chß╗⌐ng E2E/source, nh╞░ng ch╞░a phß║úi kiß╗âm thß╗¡ tß║úi chuy├¬n s├óu cho mß╗ìi kß╗ïch bß║ún.
- Tiß║┐p tß╗Ñc audit c├íc ti├¬u ch├¡ Backend c├▓n lß║íi: bß║úo mß║¡t/cß║Ñu h├¼nh/logging (NFR-AC-07..12), kiß║┐n tr├║c/khß║ú n─âng kiß╗âm thß╗¡ v├á h╞░ß╗¢ng dß║½n triß╗ân khai (NFR-AC-18..19, 21..22). NFR giao diß╗çn 13..17 thuß╗Öc kiß╗âm thß╗¡ Frontend; h╞░ß╗¢ng dß║½n backup/restore NFR-AC-20 thuß╗Öc vß║¡n h├ánh Giai ─æoß║ín 8.
- Kh├┤ng thay ─æß╗òi source nghiß╗çp vß╗Ñ, Prisma Schema/migration hoß║╖c dß╗» liß╗çu; kh├┤ng truy cß║¡p Official DB v├á kh├┤ng merge v├áo `main`.


### Bß╗ò sung kiß╗âm chß╗⌐ng NFR-AC-11 ΓÇô AI Service lß╗ùi kh├┤ng ß║únh h╞░ß╗ƒng mua sß║»m ΓÇô 23/12/2026

- R├á so├ít AI Visual Search HTTP E2E cho thß║Ñy test ─æ├ú m├┤ phß╗Ång AI Service trß║ú HTTP 503 v├á x├íc nhß║¡n Backend trß║ú lß╗ùi tß╗òng qu├ít, nh╞░ng ch╞░a kiß╗âm tra API mua sß║»m th├┤ng th╞░ß╗¥ng ngay sau t├¼nh huß╗æng ─æ├│.
- Bß╗ò sung v├áo `backend/test/ai-visual-search.http.e2e.test.js`: sau khi AI Service giß║ú lß║¡p lß╗ùi, test gß╗ìi `GET /api/v1/products?page=1&limit=10` v├á y├¬u cß║ºu HTTP 200.
- Thay ─æß╗òi chß╗ë bß╗ò sung regression assertion, kh├┤ng sß╗¡a API runtime, kh├┤ng thay Prisma Schema/migration v├á kh├┤ng thay dß╗» liß╗çu/configuration.
- **Trß║íng th├íi:** ─æ├ú commit l├¬n `feature/admin-customer-management`; chß╗¥ ng╞░ß╗¥i d├╣ng pull v├á chß║íy `npm run test:ai-visual-search` ─æß╗â x├íc nhß║¡n.
- Kh├┤ng truy cß║¡p Official DB, kh├┤ng x├│a file local v├á kh├┤ng merge v├áo `main`.


### X├íc nhß║¡n regression NFR-AC-11 sau sß╗▒ cß╗æ AI Service ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng ─æ├ú pull thay ─æß╗òi `64b8b1a` v├á chß║íy lß║íi `npm run test:ai-visual-search` tr├¬n local Development environment.
- **Kß║┐t quß║ú: 3/3 tests PASS**; trong HTTP E2E, sau khi m├┤ phß╗Ång AI Service lß╗ùi, `GET /api/v1/products?page=1&limit=10` vß║½n trß║ú HTTP 200.
- Log `AI_SERVICE_AUTH_ERROR` l├á nh├ính lß╗ùi ─æ╞░ß╗úc E2E m├┤ phß╗Ång c├│ chß╗º ─æ├¡ch; test x├íc nhß║¡n Backend xß╗¡ l├╜ lß╗ùi ─æ├║ng v├á Public Product API vß║½n hoß║ít ─æß╗Öng.
- NFR-AC-11 c├│ th├¬m regression evidence; kh├┤ng thay ─æß╗òi runtime API, Prisma Schema/migration hoß║╖c dß╗» liß╗çu/configuration. Kh├┤ng reset DB, kh├┤ng truy cß║¡p Official DB, kh├┤ng merge `main`.


### Kiß╗âm to├ín NFR-AC-07..12 v├á gia cß╗æ Technical Logging ΓÇô 23/12/2026

- **NFR-AC-07 ΓÇô Secrets/config:** r├á so├ít `.gitignore` v├á v├¡ dß╗Ñ cß║Ñu h├¼nh. `.env`, `.env.*` bß╗ï ignore; chß╗ë cho ph├⌐p commit `.env.example` v├á `backend/.env.development.example`. V├¡ dß╗Ñ chß╗ë chß╗⌐a placeholder, kh├┤ng chß╗⌐a gi├í trß╗ï b├¡ mß║¡t thß╗▒c tß║┐. ─É├óy l├á kiß╗âm tra cß║Ñu h├¼nh v├á nß╗Öi dung tracked files, kh├┤ng thay thß║┐ secret scanning to├án bß╗Ö lß╗ïch sß╗¡ Git.
- **NFR-AC-08 ΓÇô Backend authorization:** c├│ E2E Auth/Admin AuditLog kiß╗âm tra Guest 401, Customer gß╗ìi Admin API 403, Admin hß╗úp lß╗ç 200; middleware x├íc thß╗▒c session/role chß║íy ß╗ƒ Backend. CSRF unit test kiß╗âm tra origin, token thiß║┐u/sai v├á token hß╗úp lß╗ç.
- **NFR-AC-09 ΓÇô Transaction integrity:** checkout E2E kiß╗âm tra idempotency v├á 3 Customer cß║ính tranh 2 ─æ╞ín vß╗ï tß╗ôn kho (2 th├ánh c├┤ng, 1 tß╗½ chß╗æi, tß╗ôn kho vß╗ü 0); c├íc E2E Order/Admin Customer/Product tiß║┐p tß╗Ñc kiß╗âm tra rollback/atomicity trong c├íc nghiß╗çp vß╗Ñ t╞░╞íng ß╗⌐ng. Cß║ºn giß╗» regression suite xanh ─æß╗â bß║úo to├án bß║▒ng chß╗⌐ng.
- **NFR-AC-10 ΓÇô Error response:** error middleware trß║ú envelope lß╗ùi tß╗òng qu├ít cho API; kh├┤ng ─æ╞░a stack trace hoß║╖c nß╗Öi dung lß╗ùi nß╗Öi bß╗Ö v├áo response. C├│ test cho lß╗ùi server v├á JSON malformed; Visual Search E2E x├íc nhß║¡n lß╗ùi upstream kh├┤ng trß║ú partial results.
- **NFR-AC-11:** ─æ├ú x├íc nhß║¡n ß╗ƒ mß╗Ñc regression tr╞░ß╗¢c ─æ├│: sau AI Service giß║ú lß║¡p lß╗ùi, Public Product API vß║½n HTTP 200.
- **NFR-AC-12 ΓÇô Technical Logging:** r├á so├ít ph├ít hiß╗çn mß╗Öt sß╗æ n╞íi log trß╗▒c tiß║┐p object Error hoß║╖c ─æß╗ïnh danh t├ái khoß║ún. ─É├ú thay bß║▒ng metadata giß╗¢i hß║ín `errorName`, `errorCode`, `status` hoß║╖c th├┤ng ─æiß╗çp cß╗æ ─æß╗ïnh tß║íi:
  - `backend/src/modules/ai/ai.controller.js`
  - `backend/src/config/session.js`
  - `backend/src/server.js`
  - `backend/src/modules/audit-logs/audit-log.service.js`
  - `backend/src/modules/notifications/security-events.service.js`
  Nhß╗»ng thay ─æß╗òi n├áy tr├ính ghi stack/raw error v├á accountId v├áo c├íc log ─æ├ú r├á so├ít. C├íc log kh├íc trong notification/image services vß╗æn ─æ├ú giß╗¢i hß║ín tr╞░ß╗¥ng lß╗ùi; vß║½n cß║ºn tiß║┐p tß╗Ñc r├á so├ít c├íc log trong scripts v├á c├íc module c├▓n lß║íi.
- **Trß║íng th├íi:** thay ─æß╗òi logging ─æ├ú commit tr├¬n `feature/admin-customer-management`; chß╗¥ chß║íy regression local. NFR-AC-07..11 c├│ bß║▒ng chß╗⌐ng source/test nh╞░ m├┤ tß║ú; NFR-AC-12 ─æ╞░ß╗úc gia cß╗æ nh╞░ng ch╞░a tuy├¬n bß╗æ ho├án tß║Ñt audit to├án repo.
- Kh├┤ng thay ─æß╗òi Prisma Schema/migration hoß║╖c dß╗» liß╗çu DB; kh├┤ng reset DB, kh├┤ng truy cß║¡p Official DB v├á kh├┤ng merge `main`.

### X├íc nhß║¡n NFR Load Smoke sau Backend Regression ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng ─æ├ú chß║íy `npm run test:nfr-load` tr├¬n local Development DB sau ─æß╗út thay ─æß╗òi Technical Logging.
- **Kß║┐t quß║ú: 1/1 test PASS**, kh├┤ng c├│ test thß║Ñt bß║íi.
- Sß╗æ liß╗çu lß║ºn chß║íy:
  - 20 ng╞░ß╗¥i d├╣ng m├┤ phß╗Ång ─æß╗ông thß╗¥i.
  - 10 request th├┤ng th╞░ß╗¥ng ─æß╗ông thß╗¥i.
  - Public API max: **493 ms**.
  - Nh├│m 10 request max: **126,5 ms**.
  - Admin Dashboard max: **36,8 ms**.
- C├íc sß╗æ ─æo vß║½n thß║Ñp h╞ín ng╞░ß╗íng NFR-AC-01 (2 gi├óy) v├á NFR-AC-02 (3 gi├óy) ─æ├ú n├¬u trong bß╗Ö ti├¬u ch├¡; NFR-AC-03 ghi nhß║¡n c├íc request ─æß╗ông thß╗¥i ho├án tß║Ñt th├ánh c├┤ng.
- Kß║┐t hß╗úp vß╗¢i l╞░ß╗út x├íc nhß║¡n ngay tr╞░ß╗¢c ─æ├│: `npm run test:backend` PASS to├án bß╗Ö **16/16 nh├│m, 143/143 tests**. Nh╞░ vß║¡y regression Backend v├á NFR load smoke sau ─æß╗út chß╗ënh sß╗¡a logging ─æß╗üu ─æ├ú PASS.
- Giß╗¢i hß║ín: ─æ├óy l├á load smoke cß╗Ñc bß╗Ö tr├¬n Development DB vß╗¢i tß║úi m├┤ phß╗Ång giß╗¢i hß║ín, kh├┤ng phß║úi kiß╗âm thß╗¡ tß║úi production hoß║╖c kiß╗âm thß╗¡ tß║úi k├⌐o d├ái.
- Ch╞░a kß║┐t luß║¡n NFR-AC-12 ho├án tß║Ñt audit to├án repo; vß║½n cß║ºn r├á so├ít logging ß╗ƒ scripts/modules c├▓n lß║íi, xß╗¡ l├╜/─æ├ính gi├í cß║únh b├ío `client.query()` khi client ─æang chß║íy query, v├á tiß║┐p tß╗Ñc ma trß║¡n truy vß║┐t Acceptance Criteria/NFR c├▓n mß╗ƒ.
- Kh├┤ng chß║íy migration/reset, kh├┤ng thao t├íc Official DB, kh├┤ng x├│a file local v├á kh├┤ng merge v├áo `main`.

## Khß║»c phß╗Ñc cß║únh b├ío pg client.query trong Admin Product Bulk Delete ΓÇô 23/12/2026

- ─É├ú truy vß║┐t `NODE_OPTIONS=--trace-deprecation`: stack ─æi qua `PgTransaction.performIO/queryRaw` cß╗ºa `@prisma/adapter-pg`, kh├┤ng trß╗Å tß╗¢i lß╗çnh `client.query()` do ß╗⌐ng dß╗Ñng tß╗▒ gß╗ìi.
- Nguy├¬n nh├ón cß╗Ñ thß╗â ß╗ƒ `bulkDeleteAdminProducts`: trong interactive transaction, mß╗Öt `tx.product.findUnique()` chß╗ìn ─æß╗ông thß╗¥i ba quan hß╗ç `variants`, `orderItems`, `images`. Prisma Client engine fan-out c├íc relation query ─æß╗ông thß╗¥i tr├¬n c├╣ng mß╗Öt PostgreSQL transaction client; `pg` cß║únh b├ío khi client ─æang thß╗▒c thi query tr╞░ß╗¢c ─æ├│.
- Workaround ß╗⌐ng dß╗Ñng: t├ích truy vß║Ñn Product, InventoryAdjustment, OrderItem v├á ProductImage th├ánh c├íc lß╗çnh Prisma ri├¬ng, `await` tuß║ºn tß╗▒ trong c├╣ng transaction; kh├┤ng c├▓n nested relation selection trong transaction n├áy. Giß╗» nguy├¬n row lock, kiß╗âm tra lß╗ïch sß╗¡ Order/Inventory, lß║Ñy ß║únh v├á quy tr├¼nh delete/cleanup/audit; kh├┤ng ─æß╗òi schema hoß║╖c migration.
- ─É├óy l├á workaround cho lß╗ùi concurrency trong Prisma PostgreSQL driver adapter, kh├┤ng phß║úi lß╗ùi dß╗» liß╗çu hoß║╖c lß╗ùi kiß╗âm thß╗¡. Upstream Prisma ─æ├ú c├│ b├ío c├ío c├╣ng stack v├á h╞░ß╗¢ng sß╗¡a bß║▒ng serialization ß╗ƒ adapter; phi├¬n bß║ún project ─æang d├╣ng 7.10.1 ch╞░a c├│ fix ─æ├│.
- Cß║ºn x├íc nhß║¡n tß║íi m├íy ph├ít triß╗ân bß║▒ng `$env:NODE_OPTIONS="--trace-deprecation"; npm run test:admin-product`, sau ─æ├│ chß║íy `npm run test:backend`. Kß╗│ vß╗ìng 36/36 Admin Product v├á to├án bß╗Ö backend regression PASS, kh├┤ng c├▓n cß║únh b├ío n├áy.
- Ch╞░a chß║íy migration/reset; kh├┤ng truy cß║¡p Official DB; kh├┤ng merge v├áo `main`.

## X├íc nhß║¡n Backend Regression sau workaround pg adapter ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng ─æ├ú cß║¡p nhß║¡t nh├ính v├á chß║íy lß║íi `npm run test:backend`.
- Kß║┐t quß║ú: **16/16 nh├│m, 143/143 tests PASS**, kh├┤ng c├│ test fail/cancel/skip.
- Nh├│m Admin Product: **36/36 PASS**; b├ái HTTP E2E bulk delete ho├án tß║Ñt th├ánh c├┤ng.
- Trong output `test:backend` ─æ╞░ß╗úc gß╗¡i, kh├┤ng thß║Ñy `DeprecationWarning: Calling client.query()` xuß║Ñt hiß╗çn tß║íi nh├│m Admin Product hoß║╖c c├íc nh├│m kh├íc.
- ─É├óy l├á bß║▒ng chß╗⌐ng regression sau thay ─æß╗òi; ─æß╗â khß║│ng ─æß╗ïnh cß║únh b├ío ─æ├ú ─æ╞░ß╗úc loß║íi bß╗Å trong ─æiß╗üu kiß╗çn truy vß║┐t deprecation, vß║½n n├¬n chß║íy ri├¬ng `$env:NODE_OPTIONS="--trace-deprecation"; npm run test:admin-product` v├á kiß╗âm tra output.
- C├íc log `AI_SERVICE_AUTH_ERROR`, `P2003`, lß╗ùi embedding v├á notification persistence thuß╗Öc c├íc nh├ính lß╗ùi ─æ╞░ß╗úc test c├│ chß╗º ─æ├¡ch; kh├┤ng l├ám thay ─æß╗òi kß║┐t quß║ú PASS.
- Kh├┤ng chß║íy migration/reset; kh├┤ng thao t├íc Official DB; kh├┤ng merge v├áo `main`.



### X├íc nhß║¡n dß╗⌐t ─æiß╗âm cß║únh b├ío pg client.query bß║▒ng deprecation trace ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng ─æ├ú chß║íy ─æ├║ng tr├¼nh tß╗▒ PowerShell: ─æß║╖t `$env:NODE_OPTIONS="--trace-deprecation"`, chß║íy `npm run test:admin-product`, sau ─æ├│ x├│a biß║┐n m├┤i tr╞░ß╗¥ng bß║▒ng `Remove-Item Env:NODE_OPTIONS`.
- **Kß║┐t quß║ú: 36/36 Admin Product tests PASS**, fail/cancel/skip ─æß╗üu bß║▒ng 0.
- Output c├│ bß║¡t deprecation trace kh├┤ng xuß║Ñt hiß╗çn `DeprecationWarning: Calling client.query() when the client is already executing a query` v├á kh├┤ng c├│ stack trace deprecation.
- X├íc nhß║¡n workaround trong `bulkDeleteAdminProducts()` ─æ├ú loß║íi bß╗Å cß║únh b├ío ß╗ƒ kß╗ïch bß║ún t├íi hiß╗çn Admin Product. C├íc log `AI_SERVICE_UNAVAILABLE` v├á `P2003` l├á log tß╗½ c├íc nh├ính lß╗ùi ─æ╞░ß╗úc kiß╗âm thß╗¡ c├│ chß╗º ─æ├¡ch; to├án bß╗Ö test vß║½n PASS.
- **─É├│ng hß║íng mß╗Ñc ─æiß╗üu tra cß║únh b├ío pg adapter**; kh├┤ng cß║ºn thay ─æß╗òi dependency hoß║╖c tß║»t warning.
- Regression nß╗ün tr╞░ß╗¢c ─æ├│: `npm run test:backend` 16/16 nh├│m, 143/143 PASS; l╞░ß╗út Admin Product c├│ trace ri├¬ng hiß╗çn tß║íi 36/36 PASS.
- Kh├┤ng thay ─æß╗òi Prisma Schema/migration hoß║╖c dß╗» liß╗çu DB; kh├┤ng reset DB, kh├┤ng thao t├íc Official DB v├á kh├┤ng merge v├áo `main`.
- Tiß║┐p tß╗Ñc Giai ─æoß║ín 4 vß╗¢i c├íc hß║íng mß╗Ñc c├▓n mß╗ƒ: ho├án thiß╗çn audit NFR-AC-12 logging to├án repo, truy vß║┐t Backend Acceptance Criteria v├á r├á so├ít c├íc NFR-AC c├▓n lß║íi tr╞░ß╗¢c khi lß║¡p bi├¬n bß║ún nghiß╗çm thu.


### R├á so├ít NFR-AC-18..22 v├á ho├án thiß╗çn cß║Ñu h├¼nh AI Service ΓÇô 23/12/2026

- ─Éß╗æi chiß║┐u trß╗▒c tiß║┐p mß╗Ñc 7 trong `docs/acceptance-criteria.md` vß╗¢i t├ái liß╗çu kiß║┐n tr├║c, README, package scripts v├á cß║Ñu h├¼nh runtime:
  - **NFR-AC-18 ΓÇô Cß║Ñu tr├║c/ranh giß╗¢i kiß║┐n tr├║c:** c├│ `docs/design/architecture.md` m├┤ tß║ú Frontend React/Vite, Backend Express Modular Monolith, PostgreSQL/pgvector v├á AI Service FastAPI; x├íc ─æß╗ïnh Backend l├á ─æß║ºu mß╗æi nghiß╗çp vß╗Ñ v├á th├ánh phß║ºn duy nhß║Ñt truy cß║¡p Database. README v├á cß║Ñu tr├║c th╞░ mß╗Ñc phß║ún ├ính c├╣ng ranh giß╗¢i. C├│ bß║▒ng chß╗⌐ng t├ái liß╗çu/source; ch╞░a phß║úi kiß╗âm to├ín dependency to├án bß╗Ö module.
  - **NFR-AC-19 ΓÇô Kiß╗âm thß╗¡ ─æß╗Öc lß║¡p:** `backend/package.json` c├│ c├íc script test theo nh├│m cho Auth, Inventory, Checkout, Order, AI Visual Search v├á c├íc ph├ón hß╗ç Backend kh├íc; `npm run test:backend` ─æ├ú ─æ╞░ß╗úc ng╞░ß╗¥i d├╣ng x├íc nhß║¡n 16/16 nh├│m, 143/143 tests PASS. Bß║▒ng chß╗⌐ng kiß╗âm thß╗¡ Backend ─æß╗Öc lß║¡p c├│; phß║ím vi ti├¬u ch├¡ NFR n├áy kh├┤ng ─æ╞░ß╗úc d├╣ng ─æß╗â kß║┐t luß║¡n kiß╗âm thß╗¡ Frontend ─æ├ú ho├án tß║Ñt.
  - **NFR-AC-21 ΓÇô H╞░ß╗¢ng dß║½n c├ái ─æß║╖t/chß║íy:** README c├│ h╞░ß╗¢ng dß║½n Docker Compose/PostgreSQL, Backend, AI Service, Frontend, biß║┐n m├┤i tr╞░ß╗¥ng v├á endpoint health. R├á so├ít ph├ít hiß╗çn thiß║┐u h╞░ß╗¢ng dß║½n tß║ío/cß║Ñu h├¼nh kh├│a nß╗Öi bß╗Ö AI Service; ─æ├ú bß╗ò sung h╞░ß╗¢ng dß║½n ß╗ƒ README.
  - **NFR-AC-22 ΓÇô Th├┤ng b├ío thiß║┐u cß║Ñu h├¼nh/phß╗Ñ thuß╗Öc:** Backend production startup kiß╗âm tra c├íc biß║┐n bß║»t buß╗Öc `DATABASE_URL`, `SESSION_SECRET`, `FRONTEND_URL`; Development Guard b├ío r├╡ khi thiß║┐u file/cß║Ñu h├¼nh hoß║╖c sai Development DB identity. AI embedding API trß║ú lß╗ùi 503 nß║┐u thiß║┐u `INTERNAL_SERVICE_KEY`, 401 nß║┐u kh├│a kh├┤ng hß╗úp lß╗ç; Backend trß║ú m├ú lß╗ùi tß╗òng qu├ít x├íc ─æß╗ïnh AI Service config/auth. Tuy nhi├¬n c├ích nß║íp env tr╞░ß╗¢c ─æ├óy dß╗▒a v├áo working directory, trong khi README khß╗ƒi chß║íy Uvicorn tß╗½ project root; ─æ├óy l├á ─æiß╗âm cß║Ñu h├¼nh cß║ºn sß╗¡a ─æß╗â th├┤ng b├ío/kiß╗âm tra hoß║ít ─æß╗Öng ß╗òn ─æß╗ïnh.
- ─É├ú sß╗¡a:
  - `ai-service/.env.example`: bß╗ò sung `INTERNAL_SERVICE_KEY` placeholder; file local `ai-service/.env` ─æ╞░ß╗úc `.gitignore` loß║íi trß╗½ bß╗ƒi quy tß║»c `.env`.
  - `ai-service/app/main.py`: nß║íp `ai-service/.env` theo ─æ╞░ß╗¥ng dß║½n tuyß╗çt ─æß╗æi t├¡nh tß╗½ file m├ú nguß╗ôn, kh├┤ng phß╗Ñ thuß╗Öc working directory.
  - `README.md`: h╞░ß╗¢ng dß║½n tß║ío `ai-service/.env` v├á d├╣ng c├╣ng mß╗Öt gi├í trß╗ï local giß╗»a `INTERNAL_SERVICE_KEY` cß╗ºa AI Service v├á `AI_SERVICE_INTERNAL_KEY` cß╗ºa Backend; n├¬u r├╡ HTTP 503 khi thiß║┐u kh├│a v├á HTTP 401 khi kh├│a kh├┤ng khß╗¢p.
- **Trß║íng th├íi:** NFR-AC-18/19/21 c├│ bß║▒ng chß╗⌐ng t├ái liß╗çu/source/test n├¬u tr├¬n. NFR-AC-22 ─æ├ú ─æ╞░ß╗úc gia cß╗æ vß╗ü t├ái liß╗çu v├á c├ích nß║íp cß║Ñu h├¼nh nh╞░ng cß║ºn ng╞░ß╗¥i d├╣ng pull v├á x├íc minh khß╗ƒi ─æß╗Öng AI Service + gß╗ìi embedding thß╗▒c tß║┐ tr╞░ß╗¢c khi ─æ├│ng ti├¬u ch├¡. NFR-AC-12 technical logging vß║½n c├▓n mß╗ƒ, chß╗¥ audit to├án repo.
- Kh├┤ng thay ─æß╗òi Prisma Schema/migration hoß║╖c dß╗» liß╗çu DB; kh├┤ng reset DB, kh├┤ng thao t├íc Official DB v├á kh├┤ng merge v├áo `main`.


### X├íc nhß║¡n NFR-AC-22 ΓÇô kiß╗âm thß╗¡ embedding thß╗▒c tß║┐ qua Backend ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng ─æ├ú pull commit `9962531`, tß║ío `ai-service/.env` tß╗½ `.env.example` nß║┐u ch╞░a tß╗ôn tß║íi v├á x├íc minh an to├án rß║▒ng `AI_SERVICE_INTERNAL_KEY` trong `backend/.env.development` tr├╣ng ch├¡nh x├íc vß╗¢i `INTERNAL_SERVICE_KEY` trong `ai-service/.env`; kh├┤ng hiß╗ân thß╗ï gi├í trß╗ï b├¡ mß║¡t trong output.
- AI Service ─æ╞░ß╗úc khß╗ƒi ─æß╗Öng tß╗½ th╞░ mß╗Ñc gß╗æc bß║▒ng Uvicorn; log x├íc nhß║¡n model `openai/clip-vit-base-patch32` tß║úi th├ánh c├┤ng tr├¬n CUDA v├á application startup ho├án tß║Ñt. `GET /api/health` trß║ú `success=True`, `status=healthy`.
- Backend ─æ╞░ß╗úc khß╗ƒi ─æß╗Öng tr├¬n cß╗òng 5000; `GET /api/ai/health` trß║ú `success=True`, th├┤ng b├ío Backend kß║┐t nß╗æi AI Service th├ánh c├┤ng.
- Kiß╗âm thß╗¡ t├¡ch hß╗úp embedding thß║¡t: ng╞░ß╗¥i d├╣ng gß╗¡i ß║únh `ai-service/test_image.jpg` tß╗¢i `POST /api/v1/ai/visual-search` qua Backend. API trß║ú HTTP 200, `success=true`, `No matching products found.`, `products=[]`. ─Éiß╗üu n├áy chß╗⌐ng minh ß║únh ─æ├ú ─æi qua luß╗ông upload/validation, Backend gß╗ìi AI Service bß║▒ng internal key, AI Service tß║ío embedding CLIP hß╗úp lß╗ç v├á Backend ho├án tß║Ñt truy vß║Ñn vector; danh s├ích rß╗ùng chß╗ë cho biß║┐t ch╞░a c├│ sß║ún phß║⌐m ph├╣ hß╗úp trong dß╗» liß╗çu hiß╗çn tß║íi, kh├┤ng phß║úi lß╗ùi.
- **Kß║┐t luß║¡n:** NFR-AC-22 ─æ├ú c├│ bß║▒ng chß╗⌐ng local cho cß║Ñu h├¼nh kh├│a, khß╗ƒi ─æß╗Öng AI Service, health check hai chiß╗üu v├á y├¬u cß║ºu embedding thß╗▒c tß║┐. ─É├│ng phß║ºn x├íc minh cß║Ñu h├¼nh/khß║ú n─âng giao tiß║┐p BackendΓÇôAI Service cß╗ºa NFR-AC-22.
- Giß╗¢i hß║ín: lß║ºn gß╗ìi n├áy ch╞░a chß╗⌐ng minh chß║Ñt l╞░ß╗úng t├¼m kiß║┐m/─æß╗Ö ch├¡nh x├íc semantic v├¼ kh├┤ng c├│ sß║ún phß║⌐m t╞░╞íng ─æß╗ông trong dß╗» liß╗çu; ti├¬u ch├¡ chß║Ñt l╞░ß╗úng AI cß║ºn ─æ╞░ß╗úc ─æ├ính gi├í ri├¬ng bß║▒ng bß╗Ö fixture/─æ├ính gi├í ─æ├ú c├│.
- Kh├┤ng thay ─æß╗òi source runtime, Prisma Schema/migration hoß║╖c dß╗» liß╗çu DB; kh├┤ng reset DB, kh├┤ng truy cß║¡p Official DB v├á kh├┤ng merge v├áo `main`.


### Tiß║┐p tß╗Ñc audit NFR-AC-12 ΓÇô chuß║⌐n h├│a log trong script chß║⌐n ─æo├ín ΓÇô 23/12/2026

- Tiß║┐p tß╗Ñc r├á so├ít m├ú nguß╗ôn tr├¬n branch `feature/admin-customer-management`, tß║¡p trung c├íc ─æ╞░ß╗¥ng log lß╗ùi ngo├ái request lifecycle.
- Ph├ít hiß╗çn ba ─æiß╗âm chß║⌐n ─æo├ín c├▓n in trß╗▒c tiß║┐p ─æß╗æi t╞░ß╗úng lß╗ùi, c├│ khß║ú n─âng ─æ╞░a th├┤ng tin nß╗Öi bß╗Ö tß╗½ Prisma/PostgreSQL ra terminal:
  - `backend/check-config.mjs` ΓÇô lß╗ùi ─æß╗ìc cß║Ñu h├¼nh ng╞░ß╗íng AI Visual Search.
  - `backend/check-visual-search-data.mjs` ΓÇô lß╗ùi truy vß║Ñn thß╗æng k├¬ dß╗» liß╗çu Visual Search.
  - `backend/src/config/test-db.js` ΓÇô lß╗ùi kiß╗âm tra kß║┐t nß╗æi PostgreSQL.
- ─É├ú sß╗¡a cß║ú ba: chß╗ë ghi th├┤ng ─æiß╗çp cß╗æ ─æß╗ïnh c├╣ng `errorName` v├á `errorCode` ─æ├ú giß╗¢i hß║ín kiß╗âu; kh├┤ng in stack, message nguy├¬n bß║ún, connection string, query params hoß║╖c ─æß╗æi t╞░ß╗úng lß╗ùi ─æß║ºy ─æß╗º. Script kiß╗âm tra DB c┼⌐ng bß╗Å in kß║┐t quß║ú query kh├┤ng cß║ºn thiß║┐t.
- ─É├ú r├á so├ít lß║íi c├íc ─æiß╗âm log quan trß╗ìng ─æ├ú biß║┐t trong Backend: error middleware chß╗ë ghi metadata an to├án; AI Visual Search chß╗ë ghi t├¬n lß╗ùi/m├ú lß╗ùi/status; session pool v├á shutdown chß╗ë ghi t├¬n lß╗ùi/m├ú lß╗ùi; notification/security event writer chß╗ë ghi metadata giß╗¢i hß║ín. Product image lifecycle vß║½n ghi storage key c├╣ng m├ú/t├¬n lß╗ùi ─æß╗â ─æiß╗üu tra cleanup; cß║ºn ─æ├ính gi├í th├¬m storage key c├│ ─æ╞░ß╗úc xem l├á dß╗» liß╗çu nß╗Öi bß╗Ö cß║ºn che trong m├┤i tr╞░ß╗¥ng triß╗ân khai hay kh├┤ng.
- **Trß║íng th├íi NFR-AC-12: ─æang xß╗¡ l├╜, ch╞░a ─æ├│ng.** ─É├ú xß╗¡ l├╜ ba ─æiß╗âm lß╗Ö raw error trong script chß║⌐n ─æo├ín; vß║½n cß║ºn ho├án tß║Ñt r├á so├ít to├án bß╗Ö scripts/modules v├á kiß╗âm tra c├íc log c├│ thß╗â chß╗⌐a dß╗» liß╗çu c├í nh├ón hoß║╖c b├¡ mß║¡t, sau ─æ├│ chß║íy regression tß║íi m├íy ph├ít triß╗ân.
- C├íc thay ─æß╗òi chß╗ë li├¬n quan logging/diagnostic output; kh├┤ng thay ─æß╗òi nghiß╗çp vß╗Ñ, Prisma Schema/migration hoß║╖c dß╗» liß╗çu DB. Kh├┤ng chß║íy migration/reset, kh├┤ng truy cß║¡p Official DB, kh├┤ng x├│a file local v├á kh├┤ng merge v├áo `main`.
### Tiß║┐p tß╗Ñc audit NFR-AC-12 ΓÇô chuß║⌐n h├│a Product Image failure metadata v├á production startup ΓÇô 23/12/2026

- Truy vß║┐t luß╗ông Product Image Embedding tß╗½ lifecycle service ─æß║┐n Admin Notification v├á ph├ít hiß╗çn tr╞░ß╗¥ng errorCode ─æang nhß║¡n chuß╗ùi th├┤ng b├ío ─æ├ú format (Embedding processing failed (CODE).) thay v├¼ m├ú lß╗ùi thuß║ºn. D├╣ nß╗Öi dung ─æ├ú ─æ╞░ß╗úc giß╗¢i hß║ín an to├án, c├ích ─æß║╖t t├¬n n├áy l├ám sai hß╗úp ─æß╗ông metadata v├á khiß║┐n th├┤ng b├ío Admin ghi ΓÇ£M├ú lß╗ùiΓÇ¥ k├¿m cß║ú c├óu m├┤ tß║ú.
- ─É├ú t├ích r├╡ hai gi├í trß╗ï:
  - getSafeFailureCode(error) chß╗ë trß║ú m├ú theo allowlist h├¼nh dß║íng [A-Z0-9_]{1,80}, fallback EMBEDDING_PROCESSING_FAILED.
  - getSafeFailureMessage(error) d├╣ng c├óu th├┤ng b├ío cß╗æ ─æß╗ïnh ─æß╗â l╞░u trß║íng th├íi thß║Ñt bß║íi trong EmbeddingHistory.
  - Callback notification v├á log warning nhß║¡n m├ú lß╗ùi thuß║ºn, kh├┤ng nhß║¡n c├óu m├┤ tß║ú.
- R├á so├ít backend/scripts/run-production.js: ph├ít hiß╗çn catch startup in trß╗▒c tiß║┐p error.message, c├│ thß╗â l├ám lß╗Ö chi tiß║┐t cß║Ñu h├¼nh/kß║┐t nß╗æi tß╗½ lß╗ùi khß╗ƒi ─æß╗Öng. ─É├ú thay bß║▒ng th├┤ng ─æiß╗çp cß╗æ ─æß╗ïnh c├╣ng errorName v├á errorCode ─æ├ú giß╗¢i hß║ín; kh├┤ng in raw message hoß║╖c stack.
- **Trß║íng th├íi NFR-AC-12:** ─æ├ú xß╗¡ l├╜ th├¬m hai ─æiß╗âm logging/diagnostic. Ch╞░a ─æ├│ng ti├¬u ch├¡ v├¼ cß║ºn tiß║┐p tß╗Ñc audit to├án bß╗Ö callsites, ─æß║╖c biß╗çt c├íc log chß╗⌐a storage key, request/account metadata v├á lß╗ùi ─æ╞░ß╗úc chuyß╗ân tiß║┐p tß╗½ dependency.
- C├íc thay ─æß╗òi kh├┤ng sß╗¡a nghiß╗çp vß╗Ñ, schema/migration hoß║╖c dß╗» liß╗çu DB. Ch╞░a chß║íy migration/reset, kh├┤ng thao t├íc Official DB v├á kh├┤ng merge v├áo main.
### Mß╗ƒ rß╗Öng audit NFR-AC-12 ΓÇô launcher Backend/Prisma development ΓÇô 23/12/2026

- R├á so├ít th├¬m c├íc entrypoint `run-development.js`, `run-development-task.js` v├á `prisma-development.js`; cß║ú ba ─æß╗üu in trß╗▒c tiß║┐p `error.message` khi khß╗ƒi ─æß╗Öng hoß║╖c x├íc thß╗▒c m├┤i tr╞░ß╗¥ng thß║Ñt bß║íi.
- ─É├ú chuß║⌐n h├│a cß║ú ba entrypoint: th├┤ng b├ío cß╗æ ─æß╗ïnh, chß╗ë k├¿m `errorName` v├á `errorCode` qua c├╣ng quy tß║»c allowlist `[A-Z0-9_]{1,80}`; kh├┤ng ─æ╞░a raw error message/stack v├áo terminal.
- Giß╗» nguy├¬n Development Guard, x├íc nhß║¡n ─æ├║ng database identity, x├íc nhß║¡n reset v├á c├ích gß╗ìi Prisma CLI; thay ─æß╗òi chß╗ë t├íc ─æß╗Öng diagnostic output.
- NFR-AC-12 vß║½n mß╗ƒ: tiß║┐p tß╗Ñc r├á so├ít c├íc logger c├▓n lß║íi trong request middleware, server shutdown, service nghiß╗çp vß╗Ñ v├á scripts kiß╗âm thß╗¡/chß║⌐n ─æo├ín; sau ─æ├│ cß║ºn chß║íy test ph├╣ hß╗úp tr├¬n m├íy local.
### R├á so├ít tiß║┐p error middleware ΓÇô 23/12/2026

- Kiß╗âm tra `error.middleware.js`: c├íc log kh├┤ng in raw error object/message; tuy nhi├¬n `errorCode` cß╗ºa monitoring failure v├á unhandled error mß╗¢i chß╗ë kiß╗âm tra kiß╗âu string, ch╞░a giß╗¢i hß║ín ─æß╗ïnh dß║íng.
- ─É├ú bß╗ò sung allowlist `[A-Z0-9_]{1,80}` cho cß║ú hai nh├ính; gi├í trß╗ï kh├┤ng hß╗úp lß╗ç chuyß╗ân th├ánh `UNKNOWN`. AppError response vß║½n giß╗» nguy├¬n hß╗úp ─æß╗ông API, kh├┤ng thay ─æß╗òi status/code/message trß║ú cho client.
- `server.js` ─æ├ú ─æ╞░ß╗úc kiß╗âm tra: shutdown logs chß╗ë ghi errorName/errorCode, kh├┤ng ghi raw error object/message. Tiß║┐p tß╗Ñc audit c├íc script test/seed v├á module nghiß╗çp vß╗Ñ c├▓n lß║íi tr╞░ß╗¢c khi kß║┐t luß║¡n NFR-AC-12.

### Sß╗¡a sai lß╗çch Product Image errorCode trong log ΓÇô 23/12/2026

- Sau khi x├íc nhß║¡n local HEAD v├á origin c├╣ng ß╗ƒ commit `d567a99`, truy vß║┐t trß╗▒c tiß║┐p `product-image-embedding.lifecycle.js` cho thß║Ñy callback Admin Notification ─æ├ú d├╣ng m├ú lß╗ùi thuß║ºn, nh╞░ng nh├ính `logger.warn('Product image embedding failed.')` vß║½n gß╗ìi nhß║ºm `getSafeFailureMessage(error)`.
- Sß╗¡a log warning d├╣ng `getSafeFailureCode(error)`; c├óu m├┤ tß║ú cß╗æ ─æß╗ïnh tiß║┐p tß╗Ñc chß╗ë d├╣ng cho `EmbeddingHistory.errorMessage`.
- Bß╗ò sung assertion trong lifecycle test ─æß╗â x├íc nhß║¡n log metadata chß╗⌐a m├ú `AI_SERVICE_UNAVAILABLE` thuß║ºn, kh├┤ng chß╗⌐a chuß╗ùi m├┤ tß║ú ─æ├ú format.
- ─É├óy l├á lß╗ùi c├▓n s├│t trong mß╗Öt callsite, kh├┤ng phß║úi do local branch ch╞░a pull. NFR-AC-12 vß║½n mß╗ƒ cho ─æß║┐n khi audit to├án bß╗Ö callsites/scripts v├á ng╞░ß╗¥i d├╣ng chß║íy test x├íc nhß║¡n.
- Chß╗ë thay ─æß╗òi logging v├á test; kh├┤ng thay ─æß╗òi nghiß╗çp vß╗Ñ, Prisma Schema/migration hoß║╖c dß╗» liß╗çu DB. Kh├┤ng reset DB, kh├┤ng thao t├íc Official DB, kh├┤ng x├│a file local v├á kh├┤ng merge v├áo `main`.


### Tiß║┐p tß╗Ñc audit NFR-AC-12 ΓÇô script fixture, seed v├á catalog backfill ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng ─æ├ú chß║íy lß║íi `npm run test:backend` sau khi cß║¡p nhß║¡t nh├ính; **16/16 nh├│m, 143/143 tests PASS**, kh├┤ng fail/cancel/skip. Admin Product 36/36 PASS v├á log Product Image ─æ├ú hiß╗ân thß╗ï m├ú thuß║ºn `AI_REQUEST_ABORTED`, x├íc nhß║¡n lß╗ùi format errorCode ─æ├ú ─æ╞░ß╗úc sß╗¡a.
- Audit th├¬m c├íc entrypoint chß║íy thß╗º c├┤ng v├á ph├ít hiß╗çn ba catch block c├▓n in raw `error.message`: `backend/scripts/prepare-product-image-e2e.js`, `backend/scripts/seed-p1-products.js` v├á `backend/src/modules/catalog/backfill-normalized-names.js`.
- ─É├ú chuß║⌐n h├│a output lß╗ùi cß╗ºa ba script: th├┤ng ─æiß╗çp cß╗æ ─æß╗ïnh, chß╗ë ghi `errorName` v├á `errorCode` qua allowlist `[A-Z0-9_]{1,80}`; cleanup failure cß╗ºa fixture c┼⌐ng kh├┤ng in raw message.
- C├íc thay ─æß╗òi ch╞░a ─æ╞░ß╗úc ng╞░ß╗¥i d├╣ng chß║íy kiß╗âm thß╗¡; NFR-AC-12 tiß║┐p tß╗Ñc mß╗ƒ. Cß║ºn kiß╗âm tra tiß║┐p c├íc script provisioning/diagnostic, c├íc log chß╗⌐a storage key hoß║╖c ─æß╗ïnh danh v├á c├íc error message ─æ╞░ß╗úc ─æ╞░a ra health response.
- Kh├┤ng thay ─æß╗òi nghiß╗çp vß╗Ñ, Prisma Schema/migration hoß║╖c dß╗» liß╗çu DB. Kh├┤ng chß║íy migration/reset, kh├┤ng thao t├íc Official DB, kh├┤ng x├│a file local v├á kh├┤ng merge v├áo `main`.


### Giß║úm metadata nß╗Öi bß╗Ö trong Product Image cleanup logs ΓÇô 23/12/2026

- Tiß║┐p tß╗Ñc r├á so├ít Product Image lifecycle: hai log cleanup/reference-check c├▓n ghi trß╗▒c tiß║┐p `storageKey`, tß╗⌐c ─æ╞░ß╗¥ng dß║½n nß╗Öi bß╗Ö trong v├╣ng l╞░u trß╗» ß║únh.
- ─É├ú bß╗Å storage key khß╗Åi hai log; giß╗» th├┤ng ─æiß╗çp cß╗æ ─æß╗ïnh v├á `errorName` ─æß╗â chß║⌐n ─æo├ín loß║íi lß╗ùi m├á kh├┤ng ph├ít t├ín internal storage path.
- NFR-AC-12 vß║½n mß╗ƒ cho ─æß║┐n khi ng╞░ß╗¥i d├╣ng cß║¡p nhß║¡t branch v├á chß║íy regression sau c├íc thay ─æß╗òi logging mß╗¢i, ─æß╗ông thß╗¥i ho├án tß║Ñt r├á so├ít c├íc script/entrypoint c├▓n lß║íi.


### Tiß║┐p tß╗Ñc audit NFR-AC-10/12 ΓÇô ß║⌐n lß╗ùi dependency khß╗Åi AI health response ΓÇô 23/12/2026

- R├á so├ít endpoint `GET /api/ai/health` ph├ít hiß╗çn `checkAIService()` gh├⌐p trß╗▒c tiß║┐p `error.message` tß╗½ Axios v├áo Error mß╗¢i v├á controller trß║ú nguy├¬n th├┤ng b├ío ─æ├│ cho client. Khi AI Service mß║Ñt kß║┐t nß╗æi, nß╗Öi dung c├│ thß╗â tiß║┐t lß╗Ö URL/host hoß║╖c chi tiß║┐t transport nß╗Öi bß╗Ö.
- ─É├ú sß╗¡a `backend/src/modules/ai/ai.service.js`: lß╗ùi dependency ─æ╞░ß╗úc chuyß╗ân th├ánh `AppError(503, AI_SERVICE_UNAVAILABLE, ...)` vß╗¢i th├┤ng ─æiß╗çp cß╗æ ─æß╗ïnh; kh├┤ng giß╗» hoß║╖c ghi lß║íi raw error message.
- ─É├ú sß╗¡a `backend/src/modules/ai/ai.controller.js`: health endpoint lu├┤n trß║ú th├┤ng b├ío tß╗òng qu├ít `AI Service is unavailable.` khi dependency lß╗ùi; kh├┤ng phß║ún chiß║┐u message tß╗½ exception.
- Ph├ón loß║íi: xß╗¡ l├╜ trß╗▒c tiß║┐p NFR-AC-10 (kh├┤ng tiß║┐t lß╗Ö chi tiß║┐t nß╗Öi bß╗Ö trong response) v├á giß║úm rß╗ºi ro log/diagnostic theo NFR-AC-12. Ch╞░a ─æ├│ng hai ti├¬u ch├¡ cho ─æß║┐n khi r├á so├ít to├án repo v├á kiß╗âm thß╗¡ nh├ính AI health lß╗ùi.
- Kh├┤ng thay ─æß╗òi API success payload, nghiß╗çp vß╗Ñ Visual Search, schema/migration hoß║╖c dß╗» liß╗çu DB. Kh├┤ng reset DB, kh├┤ng thao t├íc Official DB, kh├┤ng x├│a file local v├á kh├┤ng merge v├áo `main`.


### Mß╗ƒ rß╗Öng audit NFR-AC-12 ΓÇô chuß║⌐n h├│a error metadata ß╗ƒ Notification v├á Admin Provisioning ΓÇô 23/12/2026

- Kiß╗âm tra trß╗▒c tiß║┐p c├íc callsite log c├▓n lß║íi trong Notification/AuditLog writers, Security Event recorder v├á script cß║Ñp t├ái khoß║ún Admin.
- Ph├ít hiß╗çn `notification-events.service.js` chß╗ë kiß╗âm tra kiß╗âu string ─æß╗æi vß╗¢i `errorCode`, c├▓n `security-events.service.js` c┼⌐ng ghi trß╗▒c tiß║┐p `error.code`; c├íc gi├í trß╗ï bß║Ñt th╞░ß╗¥ng c├│ thß╗â mang nß╗Öi dung ngo├ái ─æß╗ïnh dß║íng m├ú lß╗ùi. ─É├ú giß╗¢i hß║ín error code theo `[A-Z0-9_]{1,80}`, t├¬n lß╗ùi theo `[A-Za-z][A-Za-z0-9_]{0,63}`, fallback an to├án.
- Trong `provision-admin.js`, c├íc m├ú lß╗ùi tß╗½ nh├ính lß╗ùi kh├┤ng dß╗▒ kiß║┐n v├á lß╗ùi Prisma disconnect ─æ╞░ß╗úc in trß╗▒c tiß║┐p. ─É├ú bß╗ò sung helper lß╗ìc m├ú lß╗ùi v├á ├íp dß╗Ñng cho cß║ú hai ─æ╞░ß╗¥ng output. C├íc ProvisioningError do ß╗⌐ng dß╗Ñng tß╗▒ tß║ío vß║½n giß╗» th├┤ng b├ío h╞░ß╗¢ng dß║½n c├│ kiß╗âm so├ít; output th├ánh c├┤ng vß║½n cung cß║Ñp th├┤ng tin t├ái khoß║ún cho ng╞░ß╗¥i vß║¡n h├ánh CLI.
- ─É├ú r├á so├ít c├íc log ß╗ƒ Product Image service/lifecycle: kh├┤ng thß║Ñy raw error message, stack hoß║╖c storage key ß╗ƒ c├íc callsite ─æ├ú kiß╗âm tra; metadata cleanup chß╗ë gß╗ôm error code/name v├á ID phß╗Ñc vß╗Ñ ─æß╗æi so├ít.
- C├íc thay ─æß╗òi ch╞░a ─æ╞░ß╗úc chß║íy test tr├¬n m├íy local. NFR-AC-12 tiß║┐p tß╗Ñc mß╗ƒ cho ─æß║┐n khi ho├án tß║Ñt audit v├á chß║íy regression li├¬n quan.
- Kh├┤ng thay ─æß╗òi nghiß╗çp vß╗Ñ, Prisma Schema/migration hoß║╖c dß╗» liß╗çu DB; kh├┤ng reset DB, kh├┤ng thao t├íc Official DB, kh├┤ng x├│a file local v├á kh├┤ng merge v├áo `main`.


### Tiß║┐p tß╗Ñc hardening NFR-AC-12 ΓÇô middleware, shutdown v├á Product Image metadata ΓÇô 23/12/2026

- Mß╗ƒ rß╗Öng kiß╗âm tra metadata ß╗ƒ error middleware: chuß║⌐n h├│a cß║ú `errorName` v├á `errorCode` theo allowlist tr╞░ß╗¢c khi ghi log, bao gß╗ôm AppError, lß╗ùi monitoring v├á lß╗ùi kh├┤ng xß╗¡ l├╜. API error envelope v├á th├┤ng ─æiß╗çp nghiß╗çp vß╗Ñ kh├┤ng bß╗ï thay ─æß╗òi.
- R├á so├ít shutdown flow cß╗ºa Backend: thay c├íc tr╞░ß╗¥ng error name/code lß║Ñy trß╗▒c tiß║┐p tß╗½ dependency bß║▒ng helper lß╗ìc metadata; worker shutdown kh├┤ng c├▓n ghi trß╗▒c tiß║┐p t├¬n lß╗ùi t├╣y ├╜.
- R├á so├ít Product Image Admin service v├á embedding lifecycle: giß╗¢i hß║ín t├¬n lß╗ùi trong cleanup/scheduling/worker logs; giß╗» m├ú lß╗ùi ─æ├ú chuß║⌐n h├│a v├á UUID cß║ºn thiß║┐t ─æß╗â li├¬n kß║┐t lß╗ïch sß╗¡ xß╗¡ l├╜; kh├┤ng ghi storage key hoß║╖c raw message/stack.
- Notification event logs ─æ├ú bß╗Å eventKey nß╗Öi bß╗Ö (c├│ thß╗â chß╗⌐a ID t├ái khoß║ún/─æß╗æi t╞░ß╗úng), giß╗» type/action, entity type, attempt v├á metadata lß╗ùi ─æ├ú lß╗ìc. Notification/AuditLog error metadata v├á Security Event error metadata ─æß╗üu giß╗¢i hß║ín t├¬n/m├ú lß╗ùi.
- Bß╗ò sung `backend/src/modules/ai/ai.controller.test.js` ─æß╗â kiß╗âm tra khi Axios n├⌐m lß╗ùi chß╗⌐a URL nß╗Öi bß╗Ö v├á chuß╗ùi giß║ú lß║¡p credential, endpoint AI health vß║½n trß║ú 503 vß╗¢i th├┤ng ─æiß╗çp tß╗òng qu├ít; th├¬m test n├áy v├áo nh├│m `test:ai-visual-search` ─æß╗â chß║íy trong full backend regression.
- C├íc thay ─æß╗òi source/test vß╗½a n├¬u ch╞░a ─æ╞░ß╗úc chß║íy tr├¬n m├íy local. NFR-AC-10/12 ch╞░a ─æ├│ng cho ─æß║┐n khi ng╞░ß╗¥i d├╣ng pull branch, chß║íy nh├│m AI v├á full regression; tiß║┐p tß╗Ñc r├á so├ít c├íc callsite c├▓n lß║íi tr╞░ß╗¢c nghiß╗çm thu.
- Kh├┤ng thay ─æß╗òi Prisma Schema/migration hoß║╖c dß╗» liß╗çu DB; kh├┤ng chß║íy migration/reset, kh├┤ng thao t├íc Official DB, kh├┤ng x├│a file local v├á kh├┤ng merge v├áo `main`.


### R├á so├ít tiß║┐p c├íc script E2E/chß║⌐n ─æo├ín Backend ΓÇô 23/12/2026

- Mß╗ƒ rß╗Öng t├¼m kiß║┐m c├íc callsite `console.*` v├á `logger.*` trong Backend, ─æß╗æi chiß║┐u nß╗Öi dung thß╗▒c tß║┐ tr├¬n ─æ├║ng feature branch.
- ─É├ú thay diagnostic message c├│ thß╗â chß╗⌐a nß╗Öi dung tß╗½ dependency bß║▒ng metadata giß╗¢i hß║ín trong c├íc script `team-http-e2e.js`, `season-http-e2e.js` v├á `test-product-image-embedding.integration.js`; kh├┤ng c├▓n in nguy├¬n `error.message` hoß║╖c chuß╗ùi lß╗ùi ─æ├ú lß╗ìc ch╞░a ─æß║ºy ─æß╗º.
- Chuß║⌐n h├│a th├¬m lß╗ùi trong `prepare-product-image-e2e.js` v├á `seed-p1-products.js`; t├¬n lß╗ùi v├á m├ú lß╗ùi ─æß╗üu qua allowlist.
- C├íc script `ai-embedding.test.js`, `image-storage.test.js` v├á `test-visual-search.mjs` ─æ├ú ─æ╞░ß╗úc r├á so├ít/sß╗¡a ─æß╗â kh├┤ng in raw error message hoß║╖c error object khi thß║Ñt bß║íi.
- Session PostgreSQL pool v├á Admin login advisory-lock logs ─æ├ú d├╣ng metadata t├¬n/m├ú lß╗ùi c├│ giß╗¢i hß║ín. Security Event recorder ─æ├ú chuß║⌐n h├│a cß║ú hai nh├ính lß╗ùi AuditLog v├á notification writer.
- Nhß╗»ng output chß║⌐n ─æo├ín vß║½n giß╗» kß║┐t quß║ú PASS/FAIL, m├ú HTTP, m├ú lß╗ùi an to├án v├á ─æß╗ïnh danh fixture cß║ºn thiß║┐t; kh├┤ng ghi connection string, stack trace, credential hoß║╖c nß╗Öi dung exception t├╣y ├╜.
- NFR-AC-12 vß║½n ch╞░a ─æ├│ng: source/test mß╗¢i ch╞░a ─æ╞░ß╗úc chß║íy local; tiß║┐p tß╗Ñc r├á so├ít callsites c├▓n lß║íi v├á sau ─æ├│ y├¬u cß║ºu x├íc nhß║¡n regression.
- Kh├┤ng thay ─æß╗òi nghiß╗çp vß╗Ñ, Prisma Schema/migration hoß║╖c dß╗» liß╗çu DB; kh├┤ng chß║íy migration/reset, kh├┤ng thao t├íc Official DB, kh├┤ng x├│a file local v├á kh├┤ng merge v├áo `main`.


### Bß╗ò sung kiß╗âm thß╗¡ bß║úo vß╗ç Technical Logging ΓÇô 23/12/2026

- Mß╗ƒ rß╗Öng `notification-events.service.test.js`: m├┤ phß╗Ång dependency trß║ú vß╗ü error name/code c├│ newline, chuß╗ùi credential v├á connection string; x├íc nhß║¡n logger chß╗ë nhß║¡n fallback `Error`/`UNKNOWN`, kh├┤ng lß╗Ö message v├á kh├┤ng ghi eventKey.
- Mß╗ƒ rß╗Öng `security-events.service.test.js`: m├┤ phß╗Ång AuditLog/Notification writer n├⌐m lß╗ùi chß╗⌐a dß╗» liß╗çu giß║ú lß║¡p nhß║íy cß║úm; x├íc nhß║¡n cß║ú hai nh├ính log ─æß╗üu giß╗¢i hß║ín error name/code v├á kh├┤ng ph├ít t├ín nß╗Öi dung exception.
- C├íc test mß╗¢i ─æ╞░ß╗úc ─æß║╖t trong hai file vß╗æn ─æ├ú thuß╗Öc nh├│m `test:notifications`, kh├┤ng cß║ºn th├¬m script mß╗¢i.
- Kß║┐t quß║ú kiß╗âm thß╗¡ local ch╞░a c├│; cß║ºn pull branch v├á chß║íy `npm run test:notifications`, `npm run test:ai-visual-search`, sau ─æ├│ `npm run test:backend` ─æß╗â x├íc nhß║¡n to├án bß╗Ö thay ─æß╗òi.
- NFR-AC-12 vß║½n mß╗ƒ cho ─æß║┐n khi x├íc nhß║¡n test v├á ho├án tß║Ñt ma trß║¡n r├á so├ít to├án repo.


### Ho├án thiß╗çn v├▓ng r├á so├ít metadata c├íc entrypoint v├á diagnostic scripts ΓÇô 23/12/2026

- Kiß╗âm tra lß║íi c├íc helper metadata ß╗ƒ `run-development.js`, `run-development-task.js`, `run-production.js`, `prisma-development.js`, `backfill-normalized-names.js`, `prepare-product-image-e2e.js`, `seed-p1-products.js`, `check-config.mjs`, `check-visual-search-data.mjs` v├á `config/test-db.js`.
- Chuß║⌐n h├│a `errorName` theo `[A-Za-z][A-Za-z0-9_]{0,63}` v├á `errorCode` theo `[A-Z0-9_]{1,80}`; metadata kh├┤ng hß╗úp lß╗ç chuyß╗ân vß╗ü gi├í trß╗ï fallback. Kh├┤ng log raw error message, stack hoß║╖c error object.
- ─É├ú ─æß╗æi chiß║┐u c├íc ─æiß╗âm `console.error` c├▓n lß║íi ─æ╞░ß╗úc t├¼m thß║Ñy qua code search: error middleware, AI controller, session pool, Backend shutdown, Product Image lifecycle/Admin service, Notification/Security event writers v├á c├íc script E2E/chß║⌐n ─æo├ín. C├íc callsite ─æ├ú kiß╗âm tra chß╗ë ghi th├┤ng ─æiß╗çp cß╗æ ─æß╗ïnh v├á metadata giß╗¢i hß║ín; c├íc test file d├╣ng error message cho assertion kh├┤ng ph├ít ra nß╗Öi dung ─æ├│ nh╞░ log.
- C├íc thao t├íc vß╗½a thß╗▒c hiß╗çn l├á source/test/documentation commits tr├¬n feature branch. Ch╞░a c├│ x├íc nhß║¡n chß║íy local sau to├án bß╗Ö ─æß╗út chß╗ënh sß╗¡a; NFR-AC-12 ch╞░a ─æ╞░ß╗úc ─æ├│ng.
- Tiß║┐p tß╗Ñc cß║ºn: kiß╗âm tra diff/t├¡nh nhß║Ñt qu├ín cuß╗æi, cß║¡p nhß║¡t branch tß║íi m├íy ph├ít triß╗ân v├á chß║íy c├íc nh├│m test li├¬n quan c├╣ng full regression; sau ─æ├│ mß╗¢i lß║¡p kß║┐t luß║¡n nghiß╗çm thu NFR-AC-12.
- Kh├┤ng thay ─æß╗òi Prisma Schema/migration hoß║╖c dß╗» liß╗çu DB; kh├┤ng chß║íy migration/reset, kh├┤ng thao t├íc Official DB, kh├┤ng x├│a file local v├á kh├┤ng merge v├áo `main`.


### Giß║úm dß╗» liß╗çu ─æß╗ïnh danh trong output cß║Ñp Admin ΓÇô 23/12/2026

- R├á so├ít NFR-AC-12 ß╗ƒ script provisioning: output th├ánh c├┤ng tr╞░ß╗¢c ─æ├óy in email v├á UUID cß╗ºa Admin vß╗½a tß║ío. ─É├óy l├á th├┤ng tin ─æß╗ïnh danh kh├┤ng cß║ºn thiß║┐t cho x├íc nhß║¡n thao t├íc.
- ─É├ú ─æß╗òi th├┤ng b├ío th├ánh c├┤ng chß╗ë x├íc nhß║¡n role, trß║íng th├íi v├á Database identity; kh├┤ng in email hoß║╖c Account ID. Th├┤ng tin n├áy vß║½n c├│ thß╗â ─æ╞░ß╗úc kiß╗âm tra qua luß╗ông ─æ─âng nhß║¡p/tra cß╗⌐u Admin c├│ ph├ón quyß╗ün.
- C├íc lß╗ùi provisioning do ß╗⌐ng dß╗Ñng chß╗º ─æß╗Öng tß║ío vß║½n trß║ú h╞░ß╗¢ng dß║½n cß╗Ñ thß╗â; lß╗ùi ngo├ái dß╗▒ kiß║┐n chß╗ë hiß╗ân thß╗ï m├ú lß╗ùi ─æ├ú lß╗ìc.
- NFR-AC-12 tiß║┐p tß╗Ñc chß╗¥ x├íc nhß║¡n test local sau to├án bß╗Ö ─æß╗út hardening.


### Trß║íng th├íi b├án giao kiß╗âm thß╗¡ sau ─æß╗út audit logging ΓÇô 23/12/2026

- ─É├ú r├á so├ít c├íc callsite log kß╗╣ thuß║¡t Backend ─æ╞░ß╗úc t├¼m thß║Ñy trong source, middleware, services, runtime scripts, E2E/diagnostic scripts v├á notification/security writers. C├íc ─æ╞░ß╗¥ng log ─æ├ú kiß╗âm tra kh├┤ng ghi mß║¡t khß║⌐u, token, Session ID, API Key, raw error message, stack trace, connection string hoß║╖c storage key; metadata lß╗ùi ─æ╞░ß╗úc giß╗¢i hß║ín bß║▒ng allowlist. AuditLog vß║½n l├á luß╗ông l╞░u trß╗» ri├¬ng v├á c├│ thß╗â ghi IP/User-Agent c╞í bß║ún theo ti├¬u ch├¡ AUD-AC-03.
- ─É├ú giß║úm ─æß╗ïnh danh kh├┤ng cß║ºn thiß║┐t trong log/output: bß╗Å Notification eventKey v├á email/Account ID khß╗Åi provisioning success output. UUID Product Image vß║½n giß╗» ß╗ƒ log worker ─æß╗â li├¬n kß║┐t job/history, kh├┤ng phß║úi dß╗» liß╗çu c├í nh├ón; kh├┤ng ghi storage path.
- ─É├ú th├¬m 2 test mß╗¢i v├áo nh├│m regression hiß╗çn c├│: AI health error response sanitization v├á Security Event log metadata sanitization. ─É├ú mß╗ƒ rß╗Öng Notification event writer test ─æß╗â x├íc nhß║¡n kh├┤ng lß╗Ö error message/credential/eventKey. Tß╗òng sß╗æ test dß╗▒ kiß║┐n t─âng tß╗½ 143 l├¬n 145; ─æ├óy l├á sß╗æ dß╗▒ kiß║┐n, ch╞░a ─æ╞░ß╗úc x├íc nhß║¡n chß║íy local.
- **NFR-AC-12: code audit ─æ├ú xß╗¡ l├╜ c├íc ph├ít hiß╗çn hiß╗çn c├│, nh╞░ng ch╞░a ─æ╞░ß╗úc nghiß╗çm thu/─æ├│ng** cho ─æß║┐n khi local regression x├íc nhß║¡n to├án bß╗Ö source/test mß╗¢i. NFR-AC-10 c┼⌐ng cß║ºn x├íc nhß║¡n nh├│m AI health test.
- Lß╗çnh x├íc nhß║¡n sau khi pull: `npm run test:ai-visual-search`, `npm run test:notifications`, rß╗ôi `npm run test:backend`. Kß╗│ vß╗ìng 16 nh├│m v├á 145 test nß║┐u kh├┤ng c├│ test kh├íc ─æ╞░ß╗úc th├¬m/bß╗Å; cß║ºn c─ân cß╗⌐ output thß╗▒c tß║┐ ─æß╗â kß║┐t luß║¡n.
- Kh├┤ng chß║íy migration/reset, kh├┤ng thao t├íc Official DB, kh├┤ng x├│a file local v├á kh├┤ng merge v├áo `main`.


### Sß╗¡a assertion kiß╗âm thß╗¡ Security Event logging ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng chß║íy `npm run test:notifications`: 19/20 test PASS; test mß╗¢i `security event logs constrain untrusted error names and codes` FAIL tß║íi assertion ─æß╗ìc `entry[1].errorName`.
- ─Éß╗æi chiß║┐u trß╗▒c tiß║┐p service v├á test cho thß║Ñy ─æ├óy l├á lß╗ùi cß╗ºa test: Security Event recorder c├│ th├¬m log cß║únh b├ío cß╗æ ─æß╗ïnh khi AuditLog kh├┤ng ─æ╞░ß╗úc persist; log n├áy chß╗ë c├│ message, kh├┤ng cß║ºn metadata object. Test c┼⌐ ├íp dß╗Ñng assertion metadata cho mß╗ìi log entry n├¬n truy cß║¡p nhß║ºm `undefined`, trong khi hai nh├ính dependency error ─æ├ú ─æ╞░ß╗úc xß╗¡ l├╜ bß║▒ng metadata an to├án.
- ─É├ú sß╗¡a test lß╗ìc c├íc log entry thß╗▒c sß╗▒ c├│ metadata object, x├íc nhß║¡n ─æ├║ng 6 entry metadata tß╗½ 5 lß╗ùi AuditLog v├á 1 lß╗ùi notification writer ─æß╗üu c├│ `errorName=Error`, `errorCode=UNKNOWN`; vß║½n kiß╗âm tra to├án bß╗Ö log kh├┤ng chß╗⌐a secret hoß║╖c private error message.
- Commit: `02ff2a81fd1f76f06f0f2ab30e57cba46317ff25` (`test(notifications): handle safe logs without metadata`).
- Ch╞░a c├│ kß║┐t quß║ú chß║íy lß║íi tr├¬n m├íy local. Cß║ºn pull feature branch v├á chß║íy lß║íi `npm run test:notifications`; nß║┐u PASS th├¼ tiß║┐p tß╗Ñc `npm run test:ai-visual-search` v├á `npm run test:backend`. NFR-AC-12 v├á NFR-AC-10 vß║½n ch╞░a ─æ├│ng cho ─æß║┐n khi regression x├íc nhß║¡n.
- Chß╗ë sß╗¡a assertion test v├á t├ái liß╗çu tiß║┐n ─æß╗Ö; kh├┤ng thay ─æß╗òi runtime nghiß╗çp vß╗Ñ, Prisma Schema/migration hoß║╖c dß╗» liß╗çu DB. Kh├┤ng reset DB, kh├┤ng thao t├íc Official DB, kh├┤ng x├│a file local v├á kh├┤ng merge v├áo `main`.


### X├íc nhß║¡n Backend Full Regression sau ─æß╗út hardening Technical Logging ΓÇô 23/12/2026

- Ng╞░ß╗¥i d├╣ng x├íc nhß║¡n chß║íy `npm run test:backend` th├ánh c├┤ng sau khi pull commit sß╗¡a assertion Security Event logging.
- Kß║┐t quß║ú thß╗▒c tß║┐: **16/16 nh├│m, 145/145 tests PASS**, kh├┤ng c├│ test fail/cancel/skip.
- Chi tiß║┐t theo nh├│m: AI Visual Search 4; Catalog 17; Auth 9; Admin Product 36; Admin Inventory 4; Admin Order 6; Customer Checkout 7; Customer Order 7; Customer Cart 5; Customer Profile 7; Admin Customer 5; Admin Dashboard 5; Coupons 6; Notifications 20; Audit Logs 4; Admin Settings 3.
- Kß║┐t quß║ú x├íc nhß║¡n hai kiß╗âm thß╗¡ mß╗¢i: AI Health kh├┤ng phß║ún chiß║┐u lß╗ùi dependency chß╗⌐a URL/credential; Security Event logging giß╗¢i hß║ín metadata lß╗ùi v├á kh├┤ng lß╗Ö nß╗Öi dung exception. Notification writer regression c┼⌐ng PASS trong nh├│m Notifications.
- **NFR-AC-10:** ─æ├ú c├│ bß║▒ng chß╗⌐ng test AI Health error response (503, th├┤ng ─æiß╗çp tß╗òng qu├ít), kß║┐t hß╗úp error middleware/API error tests v├á AI Visual Search HTTP E2E. C├│ thß╗â ─æ├ính dß║Ñu ─æß║ít ß╗ƒ phß║ím vi Backend code/test; kiß╗âm thß╗¡ xuy├¬n Frontend v├á m├┤i tr╞░ß╗¥ng triß╗ân khai vß║½n thuß╗Öc Giai ─æoß║ín 7.
- **NFR-AC-12:** regression mß╗¢i PASS; kß║┐t hß╗úp code audit callsites logger/console, chuß║⌐n h├│a error metadata, loß║íi bß╗Å raw error message/stack/credential/storage key v├á giß║úm dß╗» liß╗çu ─æß╗ïnh danh thß╗½a trong output. ─É├ính dß║Ñu ─æß║ít ß╗ƒ phß║ím vi Backend source/scripts ─æ├ú r├á so├ít; tiß║┐p tß╗Ñc giß╗» checklist kiß╗âm tra cß║Ñu h├¼nh log thß╗▒c tß║┐ khi triß╗ân khai.
- Tß╗òng test Backend hiß╗çn x├íc nhß║¡n l├á 145, t─âng tß╗½ 143 do 2 test bß╗ò sung (AI Health v├á Security Event logging). Kh├┤ng d├╣ng sß╗æ l╞░ß╗úng test l├ám bß║▒ng chß╗⌐ng thay thß║┐ truy vß║┐t Acceptance Criteria.
- Viß╗çc tiß║┐p theo cß╗ºa Giai ─æoß║ín 4: ho├án tß║Ñt ma trß║¡n truy vß║┐t Backend Acceptance Criteria ─æß║┐n API/module/test evidence; kiß╗âm tra topology cookie/CSRF/CORS/reverse proxy theo demo local; ─æß╗æi chiß║┐u migration status tr├¬n Development DB bß║▒ng wrapper an to├án khi cß║ºn. Kh├┤ng k├⌐o ti├¬u ch├¡ Frontend (Giai ─æoß║ín 5), t├¡ch hß╗úp to├án hß╗ç thß╗æng (Giai ─æoß║ín 7) hoß║╖c backup/restore vß║¡n h├ánh (Giai ─æoß║ín 8) v├áo phß║ím vi nghiß╗çm thu ri├¬ng Backend.
- Kh├┤ng thay ─æß╗òi schema/migration hoß║╖c dß╗» liß╗çu DB trong ─æß╗út x├íc nhß║¡n n├áy; kh├┤ng reset DB, kh├┤ng thao t├íc Official DB, kh├┤ng x├│a file local v├á kh├┤ng merge v├áo `main`.


### Cß║¡p nhß║¡t r├á so├ít nghiß╗çm thu Backend (23/12/2026)

- ─É├ú tß║ío `docs/backend-acceptance-traceability.md` ─æß╗â nß╗æi nh├│m Acceptance Criteria vß╗¢i module/API, test suite v├á bß║▒ng chß╗⌐ng thß╗▒c thi. Ma trß║¡n ph├ón biß╗çt r├╡ PASS ß╗ƒ cß║Ñp suite, PARTIAL, OPEN v├á c├íc ti├¬u ch├¡ DEFERRED sang Giai ─æoß║ín 5/7/8; kh├┤ng tuy├¬n bß╗æ mß╗ìi AC ─æß╗üu c├│ assertion ri├¬ng.
- ─É├ú x├íc ─æß╗ïnh c├íc khoß║úng trß╗æng cß║ºn xß╗¡ l├╜ tr╞░ß╗¢c khi ─æ├│ng Giai ─æoß║ín 4: CUS-AC-50ΓÇô58 (Customer self-delete), COD-AC-01ΓÇô06, c├íc nh├ính Order delivery-failure/COD ch╞░a c├│ bß║▒ng chß╗⌐ng E2E ─æß║ºy ─æß╗º, NFR-AC-06 (30-second deadline ch╞░a bao tr├╣m DB threshold lookup v├á ch╞░a c├│ timeout test deterministic), NFR-AC-07 (ch╞░a secret-scan to├án Git history).
- R├á so├ít cß║Ñu h├¼nh demo local: cookie HttpOnly/SameSite=Lax/Secure=false ß╗ƒ development/HTTP; CORS allowlist theo FRONTEND_URL v├á credentials; CSRF kiß╗âm tra Origin/Referer v├á session-bound token bß║▒ng timingSafeEqual. Kh├┤ng cß║ºn trust proxy trong topology localhost trß╗▒c tiß║┐p.
- ─É├ú l├ám r├╡ `backend/.env.example` l├á template production placeholder, kh├┤ng thß╗â kß║┐t nß╗æi nhß║ºm database nß║┐u ch╞░a thay placeholder; demo local chß╗ë d├╣ng `backend/.env.development.example` ΓåÆ `backend/.env.development` vß╗¢i `nnkb_dev_user` v├á `nnkb_football_shop_dev`. README ─æ├ú ─æ╞░ß╗úc ─æß╗ông bß╗Ö.
- Prisma evidence gß║ºn nhß║Ñt vß║½n l├á 6 migrations up-to-date tr├¬n Development DB. Kh├┤ng chß║íy migration/reset trong ─æß╗út cß║¡p nhß║¡t t├ái liß╗çu n├áy; kh├┤ng truy cß║¡p Official DB.
- Giai ─æoß║ín 4 ch╞░a ─æ╞░ß╗úc ─æ├│ng cho ─æß║┐n khi c├íc mß╗Ñc OPEN/PARTIAL trong ma trß║¡n ─æ╞░ß╗úc giß║úi quyß║┐t hoß║╖c c├│ bi├¬n bß║ún chuyß╗ân ─æ├║ng giai ─æoß║ín. Regression 145/145 l├á bß║▒ng chß╗⌐ng test suite, kh├┤ng thay thß║┐ viß╗çc x├íc minh tß╗½ng ti├¬u ch├¡ ch╞░a c├│ test cß╗Ñ thß╗â.

### Bß╗ò sung sau khi kiß╗âm tra s├óu Acceptance Criteria v├á timeout AI (23/12/2026)

- ─É├ú kiß╗âm tra trß╗▒c tiß║┐p `backend/src/modules/customers/customer.routes.js` v├á `customer.service.js`: Customer self-delete c├│ endpoint `DELETE /api/v1/customers/me`, y├¬u cß║ºu CSRF + current password, kh├│a Account trong transaction, chß║╖n khi c├▓n Order Pending Confirmation/Confirmed/Shipping, x├│a session c├╣ng transaction v├á x├│a account/data phß╗Ñ thuß╗Öc. `test/customer-profile-address.http.e2e.test.js` ─æ├ú kiß╗âm tra wrong password, active-order guard, transaction rollback, x├│a dß╗» liß╗çu, thu hß╗ôi tß║Ñt cß║ú session v├á ─æ─âng k├╜ lß║íi email; v├¼ vß║¡y CUS-AC-50ΓÇô58 ─æ╞░ß╗úc n├óng tß╗½ OPEN l├¬n PASS ΓÇô suite.
- ─É├ú kiß╗âm tra `admin-order.routes.js`, `admin-order.service.js` v├á `test/admin-order.http.e2e.test.js`: test 6/6 bao gß╗ôm Admin confirm, ship, ghi nhß║¡n 3 lß║ºn delivery failure, tß╗½ chß╗æi lß║ºn thß╗⌐ t╞░, cancel sau ─æß╗º 3 lß║ºn k├¿m ho├án kho/Coupon, deliver v├á COD payment tß╗½ snapshot; x├íc nhß║¡n duplicate COD bß╗ï tß╗½ chß╗æi. Ma trß║¡n ─æ├ú cß║¡p nhß║¡t ORDER-AC-17ΓÇô37 v├á ADM-AC-08ΓÇô10/68ΓÇô72 th├ánh PASS ΓÇô suite; COD-AC-01ΓÇô06 c├│ bß║▒ng chß╗⌐ng happy path + duplicate.
- Ph├ít hiß╗çn NFR-AC-06: tr╞░ß╗¢c ─æ├óy viß╗çc ─æß╗ìc `AI_VISUAL_SEARCH_SIMILARITY_THRESHOLD` diß╗àn ra ngo├ái transaction timeout cß╗ºa vector search. ─É├ú sß╗¡a `getVisualSearchSimilarityThreshold(client)` nhß║¡n Prisma transaction client; Visual Search hiß╗çn thiß║┐t lß║¡p PostgreSQL `statement_timeout`, ─æß╗ìc threshold v├á truy vß║Ñn pgvector trong c├╣ng transaction c├│ `maxWait`/`timeout` t├¡nh theo deadline c├▓n lß║íi.
- ─É├ú th├¬m `backend/src/modules/ai/visual-search.service.test.js` vß╗¢i 2 test: threshold lookup nß║▒m trong transaction c├│ giß╗¢i hß║ín thß╗¥i gian; nß║┐u deadline gß║ºn hß║┐t th├¼ kh├┤ng mß╗ƒ transaction. ─É├ú ─æ─âng k├╜ test mß╗¢i v├áo `test:ai-visual-search` v├á `test:backend`.
- **Ch╞░a c├│ kß║┐t quß║ú chß║íy local cho thay ─æß╗òi timeout mß╗¢i.** Baseline 145/145 PASS ─æ╞░ß╗úc x├íc nhß║¡n tr╞░ß╗¢c c├íc commit sß╗¡a timeout v├á th├¬m 2 test; sau khi pull, sß╗æ l╞░ß╗úng regression dß╗▒ kiß║┐n t─âng l├¬n 147 tests nß║┐u c├íc nh├│m c├▓n lß║íi kh├┤ng ─æß╗òi. Chß╗ë ─æ├ính dß║Ñu NFR-AC-06 PASS sau khi ng╞░ß╗¥i d├╣ng chß║íy test v├á cung cß║Ñp output.

### Bß╗ò sung kiß╗âm thß╗¡ ├óm cho Order/COD (23/12/2026)

- ─É├ú bß╗ò sung v├áo `test/admin-order.http.e2e.test.js` kiß╗âm tra Admin kh├┤ng thß╗â hß╗ºy Order Shipping tr╞░ß╗¢c khi ─æß╗º 3 lß║ºn giao thß║Ñt bß║íi (`DELIVERY_FAILURE_COUNT_INVALID`), trß║íng th├íi vß║½n giß╗» SHIPPING.
- ─É├ú bß╗ò sung kiß╗âm tra kh├┤ng thß╗â x├íc nhß║¡n thu COD khi Order c├▓n SHIPPING (`COD_PAYMENT_NOT_ELIGIBLE`); kh├┤ng tß║ío CODPayment v├á paymentStatus vß║½n UNPAID.
- ─É├óy l├á hai assertion mß╗¢i trong E2E hiß╗çn c├│, kh├┤ng t─âng sß╗æ l╞░ß╗úng test case cß╗ºa suite; `npm run test:admin-order` cß║ºn ─æ╞░ß╗úc chß║íy lß║íi tr├¬n Dev DB ─æß╗â x├íc nhß║¡n. Ma trß║¡n ─æ├ính dß║Ñu hai nh├│m AC n├áy PARTIAL cho ─æß║┐n khi c├│ kß║┐t quß║ú mß╗¢i.

### Kiß╗âm tra snapshot cß║Ñu h├¼nh b├¡ mß║¡t (23/12/2026)

- ─É├ú liß╗çt k├¬ tree cß╗ºa branch v├á r├á so├ít 5 file env template ─æang ─æ╞░ß╗úc track: root `.env.example`, `ai-service/.env.example`, `backend/.env.development.example`, `backend/.env.example`, `frontend/.env.example`. C├íc gi├í trß╗ï credential/key l├á placeholder; `backend/.env.example` hiß╗çn d├╣ng URL placeholder kh├┤ng thß╗â kß║┐t nß╗æi trß╗▒c tiß║┐p.
- `.gitignore` c├│ `.env`, `.env.*`, chß╗ë mß╗ƒ lß║íi `.env.example` v├á `backend/.env.development.example`; c├íc file env thß╗▒c tß║┐ bß╗ï ignore.
- ─É├óy chß╗ë l├á r├á so├ít snapshot hiß╗çn tß║íi, kh├┤ng phß║úi full Git history secret scan. NFR-AC-07 vß║½n OPEN cho ─æß║┐n khi chß║íy secret scanner tr├¬n to├án lß╗ïch sß╗¡ Git.

### Sß╗¡a lß╗ùi test AI Visual Search sau lß║ºn chß║íy local (23/12/2026)

- Ng╞░ß╗¥i d├╣ng chß║íy `npm run test:ai-visual-search`: 4/6 PASS, 2 unit tests lß╗ùi ngay ß╗ƒ `t.mock.method(prisma, '$transaction', ...)` v├¼ Prisma client import kh├┤ng expose method theo c├ích Node Test MockTracker y├¬u cß║ºu; ch╞░a phß║úi lß╗ùi logic deadline.
- ─É├ú sß╗¡a `searchProductsByImage(queryEmbedding, deadlineAt, database = prisma)` ─æß╗â inject database client; production vß║½n d├╣ng Prisma singleton mß║╖c ─æß╗ïnh, test d├╣ng database stub ─æß╗Öc lß║¡p, kh├┤ng mock global Prisma.
- Viß║┐t lß║íi 2 unit tests ─æß╗â x├íc nhß║¡n threshold lookup v├á vector query chß║íy trong c├╣ng transaction, transaction options c├│ giß╗¢i hß║ín, v├á deadline hß║┐t th├¼ kh├┤ng mß╗ƒ transaction. Kh├┤ng thay ─æß╗òi HTTP contract hay cß║Ñu h├¼nh DB.
- ─É├ú ─æ─âng k├╜ test mß╗¢i trong runner; chß╗¥ ng╞░ß╗¥i d├╣ng pull v├á chß║íy lß║íi `npm run test:ai-visual-search`; sau ─æ├│ mß╗¢i chß║íy Admin Order v├á full backend regression.


### X├íc nhß║¡n Full Backend Regression sau sß╗¡a deadline AI (23/12/2026)

- Ng╞░ß╗¥i d├╣ng ─æ├ú chß║íy `npm run test:backend` tr├¬n nh├ính `feature/admin-customer-management` v├á cung cß║Ñp output ─æß║ºy ─æß╗º.
- Kß║┐t quß║ú: **16/16 nh├│m, 147/147 tests PASS, 0 failed**. AI Visual Search 6/6, Catalog 17/17, Auth 9/9, Admin Product 36/36, Admin Inventory 4/4, Admin Order 6/6, Customer Checkout 7/7, Customer Order 7/7, Customer Cart 5/5, Customer Profile 7/7, Admin Customer 5/5, Admin Dashboard 5/5, Coupons 6/6, Notifications 20/20, Audit Logs 4/4 v├á Admin Settings 3/3.
- Hai unit tests deadline Visual Search ─æ├ú PASS: threshold ─æ╞░ß╗úc ─æß╗ìc b├¬n trong transaction c├│ giß╗¢i hß║ín thß╗¥i gian; deadline ─æ├ú hß║┐t th├¼ kh├┤ng mß╗ƒ transaction.
- Hai negative assertions mß╗¢i trong Admin Order E2E c┼⌐ng ─æ├ú chß║íy trong suite 6/6: chß║╖n cancel khi ch╞░a ─æß╗º delivery failures v├á chß║╖n x├íc nhß║¡n COD khi Order c├▓n SHIPPING.
- C├íc log `AI_SERVICE_AUTH_ERROR`, `P2003` v├á `AI_REQUEST_ABORTED` l├á log tß╗½ c├íc t├¼nh huß╗æng lß╗ùi ─æ╞░ß╗úc test m├┤ phß╗Ång; to├án bß╗Ö test vß║½n PASS.
- NFR-AC-06 c├│ thß╗â chuyß╗ân sang PASS cho bß║▒ng chß╗⌐ng Backend test/unit transaction hiß╗çn c├│; ch╞░a c├│ wall-clock E2E chß╗⌐ng minh to├án bß╗Ö request bß╗ï giß╗¢i hß║ín ─æ├║ng 30 gi├óy nß║┐u ti├¬u ch├¡ y├¬u cß║ºu kiß╗âm tra ß╗ƒ mß╗⌐c ─æ├│.
- NFR-AC-07 vß║½n OPEN: cß║ºn full Git history secret scan. C├íc checkpoint P3.4 v├á Development DB migration status vß║½n cß║ºn r├á so├ít cuß╗æi tr╞░ß╗¢c khi ─æ├│ng Giai ─æoß║ín 4.


### Checkpoint Development Database cuß╗æi Giai ─æoß║ín 4 (23/12/2026)

- Ng╞░ß╗¥i d├╣ng chß║íy `npm run prisma:dev:status` v├á x├íc nhß║¡n Prisma nhß║¡n diß╗çn **6 migrations**; kß║┐t quß║ú cuß╗æi: **Database schema is up to date!**
- Development DB ─æ╞░ß╗úc x├íc nhß║¡n ─æ├║ng identity `localhost:5433/nnkb_football_shop_dev`; shadow DB `localhost:5433/nnkb_football_shop_dev_shadow` ─æ╞░ß╗úc reset theo c╞í chß║┐ kiß╗âm tra migration cß╗ºa Prisma.
- Kh├┤ng c├│ thao t├íc reset Development DB hoß║╖c Official DB. Giß╗» Prisma/Prisma Client 7.10.1; th├┤ng b├ío Prisma 8.0.0-rc.46 chß╗ë l├á bß║ún cß║¡p nhß║¡t t├╣y chß╗ìn, kh├┤ng n├óng cß║Ñp trong giai ─æoß║ín nghiß╗çm thu.
- P3.4 image lifecycle c├│ c├íc test thuß╗Öc Admin Product suite; full regression vß╗½a x├íc nhß║¡n Admin Product 36/36 PASS.
- Viß╗çc c├▓n mß╗ƒ ─æß╗â kß║┐t luß║¡n Giai ─æoß║ín 4: NFR-AC-07 ΓÇô qu├⌐t secret tr├¬n to├án bß╗Ö Git history. Kh├┤ng tuy├¬n bß╗æ PASS chß╗ë dß╗▒a tr├¬n r├á so├ít env templates.


### Secret scan to├án bß╗Ö Git history ΓÇô NFR-AC-07 (23/12/2026)

- Ng╞░ß╗¥i d├╣ng c├ái Gitleaks **8.30.1** qua WinGet v├á chß║íy trß╗▒c tiß║┐p executable do PowerShell ch╞░a nhß║¡n PATH alias.
- Lß╗çnh qu├⌐t: `gitleaks git --log-opts="--all" --redact --report-format json --report-path "$env:TEMP\nnkb-gitleaks-report.json" .` (thß╗▒c tß║┐ report path do ng╞░ß╗¥i d├╣ng chß║íy l├á `$env:TEMP\nnbk-gitleaks-report.json`? Kiß╗âm tra lß║íi: t├¬n ch├¡nh x├íc l├á `nnkb-gitleaks-report.json`).
- Kß║┐t quß║ú ng╞░ß╗¥i d├╣ng cung cß║Ñp: **823 commits scanned**, khoß║úng **2.59 MB** ─æ╞░ß╗úc qu├⌐t, **`no leaks found`**.
- **NFR-AC-07: PASS ΓÇô Gitleaks Git history scan** trong phß║ím vi refs c├│ sß║╡n tß║íi thß╗¥i ─æiß╗âm chß║íy (`--all`). B├ío c├ío JSON nß║▒m trong th╞░ mß╗Ñc TEMP cß╗Ñc bß╗Ö, kh├┤ng ─æ╞░a v├áo repository.
- Giß╗¢i hß║ín: ─æ├óy l├á kß║┐t quß║ú theo bß╗Ö quy tß║»c Gitleaks v├á refs local c├│ sß║╡n; kh├┤ng phß║úi chß╗⌐ng nhß║¡n an to├án tuyß╗çt ─æß╗æi hay x├íc minh c├íc refs ch╞░a ─æ╞░ß╗úc fetch.

## 8. Cß║¡p nhß║¡t Giai ─æoß║ín 5 ΓÇô Frontend Foundation (23/12/2026)

### F5.1 ΓÇô Nß╗ün tß║úng Frontend

- ─É├ú x├íc nhß║¡n nh├ính triß╗ân khai `feature/frontend-foundation` bß║»t ─æß║ºu tß╗½ commit t├¡ch hß╗úp Backend `3813d770ee5e3113ba9247987fffce1ca1cf19e4`; nh├ính `main` kh├┤ng bß╗ï thay ─æß╗òi.
- ─É├ú chß╗æt React Router DOM 7.18.8 l├ám th╞░ viß╗çn ─æß╗ïnh tuyß║┐n, giß╗» nguy├¬n React 19, Vite 8, JavaScript v├á Bootstrap 5.
- ─É├ú bß╗ò sung ─æß╗ïnh tuyß║┐n cho trang c├┤ng khai, ─æ─âng nhß║¡p Customer, ─æ─âng nhß║¡p Admin, khu vß╗▒c Customer ─æ╞░ß╗úc bß║úo vß╗ç v├á khu vß╗▒c Admin ─æ╞░ß╗úc bß║úo vß╗ç theo Role.
- ─É├ú ─æ╞░a kh├┤i phß╗Ñc phi├¬n qua `GET /v1/auth/me`, ─æ─âng nhß║¡p, ─æ─âng xuß║Ñt v├á kiß╗âm tra Role v├áo Auth Provider d├╣ng chung.
- Route ─æ╞░ß╗úc bß║úo vß╗ç giß╗» lß║íi ─æ╞░ß╗¥ng dß║½n ng╞░ß╗¥i d├╣ng ─æß╗ïnh truy cß║¡p ─æß╗â ─æiß╗üu h╞░ß╗¢ng sau ─æ─âng nhß║¡p; t├ái khoß║ún sai Role ─æ╞░ß╗úc chuyß╗ân vß╗ü khu vß╗▒c ph├╣ hß╗úp. Backend vß║½n l├á nguß╗ôn x├íc thß╗▒c v├á ph├ón quyß╗ün cuß╗æi c├╣ng.
- Giß╗» nguy├¬n Product Workspace hiß╗çn c├│, bao gß╗ôm t├¼m kiß║┐m, lß╗ìc, sß║»p xß║┐p, ph├ón trang, t├╣y chß╗ënh cß╗Öt v├á ph├¡m tß║»t; ─æiß╗üu chß╗ënh dependency Hook ─æß╗â kh├┤ng d├╣ng refresh counter nh╞░ dependency giß║ú trong callback.
- Bß╗ò sung Public Layout v├á Customer Layout mß╗⌐c nß╗ün tß║úng. Trang t├ái khoß║ún Customer hiß╗çn chß╗ë l├á ─æiß╗âm v├áo c├│ bß║úo vß╗ç session; ch╞░a triß╗ân khai hß╗ô s╞í, ─æß╗ïa chß╗ë, giß╗Å h├áng hoß║╖c ─æ╞ín h├áng.
- API client bß╗ò sung c╞í chß║┐ gß╗Öp y├¬u cß║ºu lß║Ñy CSRF token ─æß╗ông thß╗¥i, tr├ính nhiß╗üu request khß╗ƒi tß║ío token tr├╣ng nhau; tiß║┐p tß╗Ñc d├╣ng cookie session v├á `credentials: include`.
- **Ch╞░a x├íc nhß║¡n lint/build sau thay ─æß╗òi.** Cß║ºn chß║íy `npm run lint` v├á `npm run build` tß║íi m├íy ph├ít triß╗ân tr╞░ß╗¢c khi ─æ├ính dß║Ñu F5.1 ho├án th├ánh.
- Dependency `react-router-dom@7.18.8` ─æ├ú ─æ╞░ß╗úc c├ái tß║íi working tree local. Package manifest ─æ╞░ß╗úc cß║¡p nhß║¡t trong thay ─æß╗òi F5.1; lockfile local do npm tß║ío phß║úi ─æ╞░ß╗úc giß╗» nguy├¬n v├á ─æ╞░a v├áo ─æß╗ông bß╗Ö tß║íi m├íy ph├ít triß╗ân.
- Kh├┤ng truy cß║¡p Database, kh├┤ng chß║íy migration/reset, kh├┤ng thay ─æß╗òi Backend hoß║╖c AI Service trong F5.1.


### Cß║¡p nhß║¡t thiß║┐t kß║┐ giao diß╗çn Frontend ΓÇô 23/12/2026

- ─É├ú triß╗ân khai ─æß╗út thiß║┐t kß║┐ lß║íi giao diß╗çn tr├¬n branch `feature/frontend-foundation`, kh├┤ng thay ─æß╗òi `main` v├á kh├┤ng sß╗¡a hß╗úp ─æß╗ông API/luß╗ông x├íc thß╗▒c.
- ─Éß╗ïnh h╞░ß╗¢ng thß╗ï gi├íc: **Football Editorial / NNKB Football Culture**; bß║úng m├áu xanh ─æen ΓÇô xanh neon ΓÇô nß╗ün giß║Ñy s├íng, typography ─æß║¡m, bß╗æ cß╗Ñc tß║íp ch├¡ thß╗â thao v├á responsive.
- ─É├ú thiß║┐t kß║┐ lß║íi trang chß╗º: announcement bar, navigation, hero, collection cards, brand manifesto, lß╗úi ├¡ch dß╗ïch vß╗Ñ v├á footer.
- ─É├ú thiß║┐t kß║┐ lß║íi m├án h├¼nh Customer/Admin Login, Customer Account; cß║¡p nhß║¡t title/theme metadata.
- Giß╗» nguy├¬n ProductWorkspace, API client, Router, session restore v├á role guards.
- Commit: `352a3ae51cee49636e2d8346a23b9deafbd9b097` ΓÇô `feat(frontend): redesign NNKB storefront experience`.
- **Ch╞░a x├íc nhß║¡n lint/build hoß║╖c kiß╗âm thß╗¡ tr├¼nh duyß╗çt local**; cß║ºn chß║íy `npm run lint` v├á `npm run build` trong th╞░ mß╗Ñc `frontend` tr╞░ß╗¢c khi nghiß╗çm thu.
- L╞░u ├╜: c├íc thß║╗ collection hiß╗çn l├á lß╗æi dß║½n ─æß║┐n ─æ─âng nhß║¡p; ch╞░a hiß╗ân thß╗ï sß║ún phß║⌐m thß║¡t v├¼ Public Product Listing API ch╞░a ─æ╞░ß╗úc t├¡ch hß╗úp v├áo m├án h├¼nh n├áy.


## Cß║¡p nhß║¡t Frontend ΓÇô 12SPORT (23/12/2026)
- Theo y├¬u cß║ºu mß╗¢i, th╞░╞íng hiß╗çu hiß╗ân thß╗ï ─æ╞░ß╗úc ─æß╗òi th├ánh **12SPORT**; t├¬n repository, m├ú dß╗▒ ├ín v├á kiß║┐n tr├║c kß╗╣ thuß║¡t vß║½n giß╗» NNKB-Football-Shop.
- Bß║»t ─æß║ºu thß╗¡ nghiß╗çm h╞░ß╗¢ng thiß║┐t kß║┐ Premium Football Performance dß╗▒a tr├¬n prompt tham khß║úo: nß╗ün ─æen #0B0B0B, panel #151515, card #222222, ─æß╗Å #E53935, chß╗» trß║»ng/x├ím v├á typography Manrope.
- ─É├ú cß║¡p nhß║¡t nhß║¡n diß╗çn ß╗ƒ Public Header, trang chß╗º, nß╗Öi dung th╞░╞íng hiß╗çu, Customer Account, Footer v├á metadata tr├¼nh duyß╗çt.
- Hero ─æ╞░ß╗úc chuyß╗ân th├┤ng ─æiß╗çp sang ΓÇ£BUILT FOR THE GAME.ΓÇ¥; c├íc khu vß╗▒c collection, manifesto, benefits, login v├á customer shell ─æ╞░ß╗úc ─æß╗ông bß╗Ö dark/red.
- Giß╗» React + Vite + JavaScript + Bootstrap 5, React Router, Auth/CSRF v├á Admin Product Workspace hiß╗çn c├│; kh├┤ng thay ─æß╗òi Backend/API.
- ─É├óy l├á l├ít cß║»t thiß║┐t kß║┐ ─æß║ºu ti├¬n (Homepage/brand foundation), ch╞░a phß║úi to├án bß╗Ö Frontend. Product listing/detail, Cart/Checkout, Customer profile/order/address v├á responsive QA tiß║┐p tß╗Ñc ß╗ƒ c├íc b╞░ß╗¢c sau.
- Ch╞░a chß║íy lint/build hoß║╖c browser QA trong m├┤i tr╞░ß╗¥ng local cß╗ºa ng╞░ß╗¥i d├╣ng; cß║ºn x├íc minh sau khi pull branch.


### Ticker strip 12SPORT ΓÇô 23/12/2026

- Chuyß╗ân ticker th├┤ng ─æiß╗çp th╞░╞íng hiß╗çu sang cß║Ñu tr├║c hai nh├│m nß╗Öi dung giß╗æng nhau ─æß╗â tß║ío v├▓ng chß║íy li├¬n tß╗Ñc, kh├┤ng bß╗ï khoß║úng trß╗æng khi lß║╖p.
- C─ân ─æß╗üu khoß║úng c├ích giß╗»a th├┤ng ─æiß╗çp v├á k├╜ hiß╗çu; tß║ím dß╗½ng khi r├¬ chuß╗Öt, ─æß╗ông thß╗¥i t├┤n trß╗ìng thiß║┐t lß║¡p `prefers-reduced-motion` cß╗ºa thiß║┐t bß╗ï.
- Chß╗ë thay ─æß╗òi giao diß╗çn Frontend; kh├┤ng ß║únh h╞░ß╗ƒng API, Auth hoß║╖c Backend.


### ─Éiß╗üu chß╗ënh ticker ΓÇô chuyß╗ân ─æß╗Öng li├¬n tß╗Ñc (23/12/2026)

- Sß╗¡a ticker ─æß╗â lu├┤n chß║íy marquee v├┤ hß║ín vß╗¢i tß╗æc ─æß╗Ö tuyß║┐n t├¡nh; bß╗Å c╞í chß║┐ dß╗½ng khi hover v├á bß╗Å CSS tß║»t animation theo `prefers-reduced-motion`, tr├ính tr╞░ß╗¥ng hß╗úp ticker ─æß╗⌐ng y├¬n do con trß╗Å hoß║╖c thiß║┐t lß║¡p hß╗ç ─æiß╗üu h├ánh.
- D├╣ng `translate3d` v├á giß╗» hai nh├│m nß╗Öi dung lß║╖p c├╣ng cß║Ñu tr├║c ─æß╗â v├▓ng lß║╖p liß╗ün mß║ích.


### ─Éiß╗üu chß╗ënh Public Header v├á nhß║¡n diß╗çn logo ΓÇô 23/12/2026

- Gß╗í li├¬n kß║┐t **Quß║ún trß╗ï** khß╗Åi Public Header; route `/admin/login`, Admin Login v├á ph├ón quyß╗ün Admin vß║½n ─æ╞░ß╗úc giß╗» nguy├¬n.
- ─Éß╗òi nh├ún n├║t **T├ái khoß║ún** th├ánh **─É─âng nhß║¡p**, giß╗» nguy├¬n ─æ├¡ch `/login`.
- Loß║íi bß╗Å biß╗âu t╞░ß╗úng chß╗» **N** nß╗ün ─æß╗Å khß╗Åi c├íc vß╗ï tr├¡ nhß║¡n diß╗çn th╞░╞íng hiß╗çu (Public Header, Footer, Login v├á Admin sidebar); giß╗» t├¬n chß╗» **12SPORT** c├╣ng d├▓ng m├┤ tß║ú th╞░╞íng hiß╗çu.
- Chß╗ë thay ─æß╗òi JSX giao diß╗çn v├á t├ái liß╗çu tiß║┐n ─æß╗Ö; kh├┤ng thay ─æß╗òi API, session, CSRF hoß║╖c role guard.


### Bß║»t ─æß║ºu thiß║┐t kß║┐ lß║íi Admin ΓÇô 23/12/2026

- R├á so├ít Admin hiß╗çn tß║íi tr├¬n `feature/frontend-foundation`: phß║ím vi giao diß╗çn ─æ├ú c├│ l├á Admin Login v├á Product Workspace; Product Workspace ─æang d├╣ng sidebar navy v├á bß║úng s├íng, ch╞░a c├│ bß╗Ö khung ─æiß╗üu h╞░ß╗¢ng cho c├íc ph├ón hß╗ç Admin kh├íc.
- Bß║»t ─æß║ºu chuyß╗ân Admin sang h╞░ß╗¢ng **12SPORT Control**: nß╗ün ─æen, panel than, ─æ╞░ß╗¥ng viß╗ün x├ím, ─æiß╗âm nhß║Ñn ─æß╗Å; typography Manrope; sidebar v├á topbar theo phong c├ích back-office.
- ─Éß╗út ─æß║ºu tß║¡p trung l├ám mß╗¢i Admin shell, sidebar, breadcrumb, trang Quß║ún l├╜ sß║ún phß║⌐m, thß║╗ th├┤ng tin danh s├ích, toolbar, bß║úng v├á responsive mobile.
- Giß╗» nguy├¬n logic lß║Ñy danh s├ích sß║ún phß║⌐m, t├¼m kiß║┐m, lß╗ìc trß║íng th├íi, sß║»p xß║┐p, ph├ón trang, t├╣y chß╗ënh cß╗Öt, ph├¡m tß║»t, Auth/session, CSRF v├á role guard. Kh├┤ng th├¬m dß╗» liß╗çu giß║ú, kh├┤ng hiß╗ân thß╗ï n├║t tß║ío sß║ún phß║⌐m ch╞░a c├│ xß╗¡ l├╜.
- Kh├┤ng thay ─æß╗òi Backend, API contract, Database hoß║╖c nh├ính `main`.
- Ch╞░a x├íc nhß║¡n lint/build hoß║╖c kiß╗âm thß╗¡ giao diß╗çn tr├¬n tr├¼nh duyß╗çt local; cß║ºn chß║íy `npm run lint` v├á `npm run build` trong `frontend` sau khi pull.


### Admin Dashboard kß║┐t nß╗æi API thß║¡t ΓÇô 23/12/2026

- Bß╗ò sung h├ám Frontend `getAdminDashboard` gß╗ìi `GET /api/v1/admin/dashboard` qua request client hiß╗çn c├│, giß╗» cookie session v├á xß╗¡ l├╜ lß╗ùi thß╗æng nhß║Ñt.
- Bß╗ò sung trang Tß╗òng quan Admin: chß╗ìn 7 ng├áy / 6 th├íng; KPI doanh thu v├á ─æ╞ín theo thß╗æng k├¬, biß║┐n thß╗â hoß║ít ─æß╗Öng, cß║únh b├ío tß╗ôn kho; biß╗âu ─æß╗ô doanh thu; top sß║ún phß║⌐m; ph├ón bß╗ò trß║íng th├íi ─æ╞ín.
- Dß╗» liß╗çu lß║Ñy trß╗▒c tiß║┐p tß╗½ `admin-dashboard.service.js`; kh├┤ng tß║ío sß╗æ liß╗çu giß║ú. C├│ trß║íng th├íi tß║úi, lß╗ùi v├á l├ám mß╗¢i.
- Th├¬m ─æiß╗üu h╞░ß╗¢ng Tß╗òng quan v├á Sß║ún phß║⌐m trong sidebar; route Dashboard nß║▒m trong `RequireAuth roles=['ADMIN']`.
- Giß╗» nguy├¬n API v├á logic Product Workspace; kh├┤ng sß╗¡a Backend/Database.
- Ch╞░a chß║íy lint/build hoß║╖c browser E2E tß║íi m├íy local. Cß║ºn x├íc minh sau khi pull.


### ─Éiß╗üu chß╗ënh n├║t L├ám mß╗¢i trang Admin Dashboard ΓÇô 23/12/2026

- N├║t L├ám mß╗¢i phß║ún ├ính trß║íng th├íi request: kh├│a khi dß╗» liß╗çu ─æang tß║úi, ─æß╗òi nh├ún th├ánh ΓÇ£─Éang l├ám mß╗¢iΓÇªΓÇ¥ v├á xoay biß╗âu t╞░ß╗úng.
- Giß╗» nguy├¬n API `GET /api/v1/admin/dashboard`, bß╗Ö lß╗ìc kß╗│ thß╗æng k├¬ v├á c╞í chß║┐ hß╗ºy request c┼⌐ bß║▒ng AbortController; sau khi request kß║┐t th├║c hoß║╖c lß╗ùi, n├║t tß╗▒ hoß║ít ─æß╗Öng lß║íi.
- Chß╗ë thay ─æß╗òi trß║úi nghiß╗çm t╞░╞íng t├íc v├á CSS Frontend; kh├┤ng sß╗¡a Backend, API contract hoß║╖c Database.
- Ch╞░a chß║íy lint/build hoß║╖c kiß╗âm thß╗¡ tr├¼nh duyß╗çt local; cß║ºn x├íc minh tß║íi m├íy ph├ít triß╗ân sau khi pull.


### ─Éß╗ông bß╗Ö n├║t L├ám mß╗¢i giß╗»a Admin Dashboard v├á Sß║ún phß║⌐m ΓÇô 23/12/2026

- Chuß║⌐n h├│a n├║t L├ám mß╗¢i tr├¬n trang Tß╗òng quan d├╣ng c├╣ng markup, class CSS v├á h├ánh vi vß╗¢i n├║t tr├¬n trang Sß║ún phß║⌐m.
- Cß║ú hai trang c├╣ng c├│ chiß╗üu rß╗Öng tß╗æi thiß╗âu, icon xoay khi tß║úi, nh├ún ΓÇ£─Éang l├ám mß╗¢iΓÇªΓÇ¥, trß║íng th├íi disabled v├á `aria-busy` trong thß╗¥i gian request.
- Kh├┤ng thay ─æß╗òi bß╗Ö lß╗ìc, API, logic tß║úi dß╗» liß╗çu hoß║╖c c├íc chß╗⌐c n─âng kh├íc cß╗ºa hai trang.
- Ch╞░a chß║íy lint/build hoß║╖c browser QA tß║íi m├íy local; cß║ºn x├íc minh sau khi pull.


### Khß║»c phß╗Ñc giß║¡t khi chuyß╗ân Admin v├á kh├│a thao t├íc L├ám mß╗¢i ΓÇô 23/12/2026

- Bß╗ò sung cache dß╗» liß╗çu Frontend trong bß╗Ö nhß╗¢ cho danh s├ích sß║ún phß║⌐m theo bß╗Ö lß╗ìc/ph├ón trang v├á Dashboard theo kß╗│ thß╗æng k├¬; khi quay lß║íi trang ─æ├ú tß║úi, giao diß╗çn hiß╗ân thß╗ï dß╗» liß╗çu ─æ├ú c├│ ngay thay v├¼ chß╗¥ request rß╗ôi dß╗▒ng lß║íi to├án bß╗Ö nß╗Öi dung.
- Giß╗¢i hß║ín cache danh s├ích sß║ún phß║⌐m tß╗æi ─æa 20 bß╗Ö lß╗ìc gß║ºn nhß║Ñt ─æß╗â tr├ính t─âng bß╗Ö nhß╗¢ kh├┤ng kiß╗âm so├ít.
- Khi danh s├ích sß║ún phß║⌐m ─æang tß║úi lß║íi, giß╗» nguy├¬n c├íc d├▓ng dß╗» liß╗çu hiß╗çn c├│; chß╗ë d├╣ng trß║íng th├íi ΓÇ£─Éang tß║úiΓÇ¥ khi ch╞░a c├│ dß╗» liß╗çu, tr├ính bß║úng co lß║íi rß╗ôi bung ra g├óy giß║¡t bß╗æ cß╗Ñc.
- Th├¬m kh├│a ─æß╗ông bß╗Ö bß║▒ng useRef cho n├║t L├ám mß╗¢i tr├¬n cß║ú Dashboard v├á Sß║ún phß║⌐m. Kh├│a ─æ╞░ß╗úc ─æß║╖t ngay trong click handler, tr╞░ß╗¢c khi React render; c├íc lß║ºn nhß║Ñn tiß║┐p theo bß╗ï bß╗Å qua cho ─æß║┐n khi request ho├án tß║Ñt.
- N├║t vß║½n d├╣ng chung markup/CSS, disabled v├á aria-busy; lß╗ùi request c┼⌐ng kß║┐t th├║c trß║íng th├íi l├ám mß╗¢i v├á mß╗ƒ kh├│a n├║t.
- Kh├┤ng thay ─æß╗òi API, Backend, Database, Auth hoß║╖c ph├ón quyß╗ün. Dß╗» liß╗çu cache chß╗ë tß╗ôn tß║íi trong phi├¬n tab hiß╗çn tß║íi; ng╞░ß╗¥i d├╣ng c├│ thß╗â chß╗º ─æß╗Öng tß║úi mß╗¢i bß║▒ng n├║t L├ám mß╗¢i.
- Ch╞░a chß║íy lint/build hoß║╖c browser QA tß║íi m├íy local; cß║ºn x├íc minh sau khi pull.


### Chuß║⌐n h├│a n├║t L├ám mß╗¢i th├ánh component d├╣ng chung ΓÇô 23/12/2026

- Tß║ío component AdminRefreshButton d├╣ng chung cho Dashboard v├á Quß║ún l├╜ sß║ún phß║⌐m; component tß╗▒ kh├│a ─æß╗ông bß╗Ö ngay khi click, chuyß╗ân sang disabled v├á nh├ún ΓÇ£─Éang l├ám mß╗¢iΓÇªΓÇ¥ cho ─æß║┐n khi t├íc vß╗Ñ tß║úi dß╗» liß╗çu kß║┐t th├║c.
- Component quß║ún l├╜ kh├│a click ri├¬ng bß║▒ng useRef, n├¬n c├íc lß║ºn nhß║Ñn li├¬n tiß║┐p bß╗ï chß║╖n ngay cß║ú tr╞░ß╗¢c khi React cß║¡p nhß║¡t giao diß╗çn; trß║íng th├íi ─æ╞░ß╗úc mß╗ƒ lß║íi khi t├íc vß╗Ñ ho├án tß║Ñt.
- Cß╗æ ─æß╗ïnh k├¡ch th╞░ß╗¢c n├║t ß╗ƒ cß║ú hai trang (136px), kh├┤ng ─æß╗òi chiß╗üu rß╗Öng khi nh├ún chuyß╗ân tß╗½ ΓÇ£L├ám mß╗¢iΓÇ¥ sang ΓÇ£─Éang l├ám mß╗¢iΓÇªΓÇ¥.
- Cß╗æ ─æß╗ïnh select kß╗│ thß╗æng k├¬ Dashboard ß╗ƒ 170px v├á ng─ân flex co gi├ún n├║t/select khi trß║íng th├íi loading thay ─æß╗òi; tr├¬n m├án h├¼nh nhß╗Å c├íc control giß╗» k├¡ch th╞░ß╗¢c x├íc ─æß╗ïnh v├á tß╗▒ xuß╗æng d├▓ng nß║┐u thiß║┐u chß╗ù.
- Kh├┤ng thay ─æß╗òi API/Backend/Database. Ch╞░a chß║íy lint/build/browser QA tß║íi m├íy local.


### Sß╗¡a triß╗çt ─æß╗â kh├│a n├║t L├ám mß╗¢i Dashboard ΓÇô 23/12/2026

- Sß╗¡a component d├╣ng chung AdminRefreshButton: kh├┤ng c├▓n tß╗▒ nhß║ú kh├│a chß╗ë v├¼ nhß║¡n trß║íng th├íi loading=false ß╗ƒ lß║ºn render/effect ban ─æß║ºu; chß╗ë mß╗ƒ kh├│a sau khi ─æ├ú quan s├ít thß║Ñy t├íc vß╗Ñ chuyß╗ân tß╗½ ─æang tß║úi sang ho├án tß║Ñt.
- ─Éß╗ông bß╗Ö v├▓ng ─æß╗¥i tß║úi Dashboard vß╗¢i trang Sß║ún phß║⌐m: d├╣ng c├╣ng khoß║úng chß╗¥ 250ms, cleanup timer v├á abort request khi component ─æß╗òi kß╗│ hoß║╖c unmount; kh├│a ─æ╞░ß╗úc giß╗» trong suß╗æt khoß║úng chß╗¥ v├á request.
- Giß╗» kh├│a ─æß╗ông bß╗Ö ß╗ƒ handler cß║Ñp trang v├á kh├│a tß╗⌐c thß╗¥i trong component, ng─ân nhiß╗üu lß║ºn click tr╞░ß╗¢c khi React kß╗ïp render.
- Kh├┤ng thay ─æß╗òi API/Backend/Database. Ch╞░a chß║íy lint/build/browser QA tß║íi m├íy local.


### Admin Catalog Management ΓÇô Danh mß╗Ñc v├á ─Éß╗Öi b├│ng (23/12/2026)

- Bß╗ò sung m├án h├¼nh quß║ún trß╗ï d├╣ng chung cho Category v├á Team tß║íi `/admin/catalog`, t├¡ch hß╗úp v├áo sidebar Admin.
- Kß║┐t nß╗æi API Admin hiß╗çn c├│: danh s├ích c├│ t├¼m kiß║┐m/lß╗ìc trß║íng th├íi/ph├ón trang; tß║ío mß╗¢i; cß║¡p nhß║¡t t├¬n/m├┤ tß║ú; bß║¡t/tß║»t ACTIVE/INACTIVE.
- C├íc thao t├íc ghi sß╗¡ dß╗Ñng CSRF token v├á session hiß╗çn tß║íi; giß╗» nguy├¬n Backend, API contract, Database v├á ph├ón quyß╗ün ADMIN.
- C├│ trß║íng th├íi loading, lß╗ùi API, danh s├ích rß╗ùng, trß║íng th├íi l╞░u v├á hß╗Öp thoß║íi tß║ío/sß╗¡a; kh├┤ng sß╗¡ dß╗Ñng dß╗» liß╗çu giß║ú.
- Ch╞░a triß╗ân khai Season trong l├ít cß║»t n├áy; sß║╜ bß╗ò sung sau khi r├á so├ít ri├¬ng hß╗úp ─æß╗ông Season API.
- Ch╞░a chß║íy lint/build hoß║╖c browser QA tß║íi m├íy local; cß║ºn x├íc minh sau khi pull.


### Chuß║⌐n h├│a n├║t l├ám mß╗¢i Admin th├ánh phß║ºn d├╣ng chung (23/12/2026)

- Sß╗¡a m├án h├¼nh Danh mß╗Ñc/─Éß╗Öi b├│ng ─æß╗â d├╣ng ─æ├║ng component `AdminRefreshButton` d├╣ng chung, giß╗æng Tß╗òng quan v├á Sß║ún phß║⌐m; loß║íi bß╗Å n├║t l├ám mß╗¢i tß╗▒ viß║┐t ri├¬ng tß║íi trang Catalog.
- Catalog ├íp dß╗Ñng kh├│a ─æß╗ông bß╗Ö trong l├║c request ─æang chß║íy, bß║¡t trß║íng th├íi loading ngay khi nhß║Ñn, bß╗Å qua click lß║╖p v├á chß╗ë mß╗ƒ kh├│a sau khi request ho├án tß║Ñt.
- Quy ╞░ß╗¢c cho c├íc m├án h├¼nh Admin mß╗¢i: bß║»t buß╗Öc d├╣ng `<AdminRefreshButton loading={loading} onRefresh={handleRefresh} />`; kh├┤ng tß║ío n├║t refresh ri├¬ng. Component d├╣ng chung quß║ún l├╜ trß║íng th├íi kh├│a/disabled/nh├ún/icon; trang chß╗ë cung cß║Ñp callback l├ám mß╗¢i dß╗» liß╗çu.
- ─É├ú kiß╗âm tra cß║Ñu tr├║c nguß╗ôn v├á c├íc call-site tr├¬n branch; ch╞░a chß║íy lint/build hoß║╖c browser QA tr├¬n m├íy local.

### ─Éß╗ông bß╗Ö sidebar giß╗»a c├íc trang Admin ΓÇô 23/12/2026

- T├ích sidebar Admin th├ánh component d├╣ng chung AdminSidebar, ─æ╞░ß╗úc sß╗¡ dß╗Ñng tr├¬n Tß╗òng quan, Sß║ún phß║⌐m v├á Danh mß╗Ñc/─Éß╗Öi b├│ng.
- Cß║ú ba trang lu├┤n hiß╗ân thß╗ï ─æß║ºy ─æß╗º ba mß╗Ñc ─æiß╗üu h╞░ß╗¢ng: Tß╗òng quan, Sß║ún phß║⌐m, Danh mß╗Ñc & ─Éß╗Öi b├│ng; kh├┤ng c├▓n khai b├ío menu ri├¬ng g├óy thiß║┐u hoß║╖c tr├╣ng mß╗Ñc.
- Trß║íng th├íi active ─æ╞░ß╗úc x├íc ─æß╗ïnh theo URL hiß╗çn tß║íi; khi chuyß╗ân trang chß╗ë ─æß╗òi mß╗Ñc ─æ╞░ß╗úc t├┤ s├íng, kh├┤ng l├ám biß║┐n mß║Ñt c├íc mß╗Ñc c├▓n lß║íi.
- Kh├┤ng thay ─æß╗òi route, API, Backend, Database, x├íc thß╗▒c hoß║╖c ph├ón quyß╗ün.
- Ch╞░a chß║íy lint/build hoß║╖c browser QA tß║íi m├íy local; cß║ºn x├íc minh sau khi pull.


### Admin Catalog ΓÇô Quß║ún l├╜ m├╣a giß║úi (23/12/2026)

- Mß╗ƒ rß╗Öng m├án h├¼nh `/admin/catalog` vß╗¢i tab M├╣a giß║úi, b├¬n cß║ính Danh mß╗Ñc ├ío v├á ─Éß╗Öi b├│ng.
- Kß║┐t nß╗æi c├íc endpoint Admin Season ─æ├ú c├│: `GET/POST /api/v1/admin/seasons`, `PATCH /:seasonId` v├á `PATCH /:seasonId/status`; giß╗» nguy├¬n session, CSRF v├á ph├ón quyß╗ün ADMIN.
- Danh s├ích hß╗ù trß╗ú t├¼m kiß║┐m, lß╗ìc trß║íng th├íi, ph├ón trang, hiß╗ân thß╗ï khoß║úng n─âm v├á trß║íng th├íi; hß╗ù trß╗ú tß║ío/sß╗¡a t├¬n, m├┤ tß║ú, n─âm bß║»t ─æß║ºu v├á n─âm kß║┐t th├║c, bß║¡t/tß║»t ACTIVE/INACTIVE.
- Frontend kiß╗âm tra n─âm hß╗úp lß╗ç v├á bß║úo ─æß║úm n─âm kß║┐t th├║c kh├┤ng nhß╗Å h╞ín n─âm bß║»t ─æß║ºu tr╞░ß╗¢c khi gß╗¡i; Backend vß║½n l├á nguß╗ôn x├íc thß╗▒c cuß╗æi c├╣ng.
- T├íi sß╗¡ dß╗Ñng API client, AdminSidebar, AdminRefreshButton, bß║úng, hß╗Öp thoß║íi v├á trß║íng th├íi giao diß╗çn sß║╡n c├│. Kh├┤ng thay ─æß╗òi Backend, API contract, Database hoß║╖c migration.
- Ch╞░a chß║íy lint/build hoß║╖c browser QA tr├¬n m├íy local; cß║ºn x├íc minh sau khi pull.


### Admin Inventory ΓÇô Quß║ún l├╜ kho h├áng (23/12/2026)

- Bß╗ò sung m├án h├¼nh `/admin/inventory` v├á mß╗Ñc Kho h├áng trong sidebar d├╣ng chung.
- Tab Tß╗ôn kho hiß╗çn tß║íi kß║┐t nß╗æi `GET /api/v1/admin/inventory`: t├¼m kiß║┐m theo t├¬n/m├ú sß║ún phß║⌐m, lß╗ìc k├¡ch cß╗í, trß║íng th├íi sß║ún phß║⌐m/biß║┐n thß╗â, h├áng sß║»p hß║┐t v├á hß║┐t h├áng; hiß╗ân thß╗ï sß╗æ l╞░ß╗úng tß╗ôn, ng╞░ß╗íng cß║únh b├ío, ph├ón trang.
- Cho ph├⌐p ─æiß╗üu chß╗ënh sß╗æ l╞░ß╗úng tß╗ôn cß╗ºa biß║┐n thß╗â qua endpoint hiß╗çn c├│ `PATCH /api/v1/admin/products/:productId/variants/:variantId/stock`; gß╗¡i sß╗æ tß╗ôn mß╗Ñc ti├¬u, y├¬u cß║ºu sß╗æ nguy├¬n kh├┤ng ├óm, sß╗¡ dß╗Ñng CSRF/session. Backend ghi nhß║¡n loß║íi MANUAL v├á l╞░u lß╗ïch sß╗¡ theo logic hiß╗çn c├│.
- Tab Lß╗ïch sß╗¡ ─æiß╗üu chß╗ënh kß║┐t nß╗æi `GET /api/v1/admin/inventory/adjustments`, lß╗ìc theo nguß╗ôn biß║┐n ─æß╗Öng v├á khoß║úng ng├áy; hiß╗ân thß╗ï sß╗æ l╞░ß╗úng tr╞░ß╗¢c/sau, ch├¬nh lß╗çch, sß║ún phß║⌐m, k├¡ch cß╗í v├á m├ú ─æ╞ín li├¬n quan.
- C├íc tab d├╣ng chung AdminSidebar v├á AdminRefreshButton; giß╗» nguy├¬n Backend, API contract, Database, migration v├á ph├ón quyß╗ün ADMIN.
- Ch╞░a chß║íy lint/build hoß║╖c browser QA tr├¬n m├íy local; cß║ºn x├íc minh sau khi pull.


### Fix Admin Dashboard ΓÇô Thiß║┐u helper ─æß╗ïnh dß║íng doanh thu (23/12/2026)

- Bß╗ò sung `formatCompactNumber()` d├╣ng `Intl.NumberFormat` vß╗¢i locale `vi-VN` v├á compact notation; d├╣ng chung cho KPI doanh thu v├á biß╗âu ─æß╗ô doanh thu.
- Khß║»c phß╗Ñc lß╗ùi runtime `ReferenceError: formatCompactNumber is not defined` khiß║┐n `AdminDashboardWorkspace` crash v├á giao diß╗çn quß║ún trß╗ï c├│ thß╗â trß║»ng/─æen.
- Chß╗ë thay ─æß╗òi frontend helper v├á tiß║┐n ─æß╗Ö; kh├┤ng thay ─æß╗òi Backend/API/Database.
- Cß║ºn pull commit, chß║íy lint/build v├á tß║úi lß║íi trang ─æß╗â x├íc minh tr├¬n local.


### Admin Orders ΓÇô Quß║ún l├╜ ─æ╞ín h├áng (23/12/2026)

- Bß╗ò sung m├án h├¼nh \`/admin/orders\` v├á mß╗Ñc ─É╞ín h├áng trong sidebar d├╣ng chung.
- Danh s├ích kß║┐t nß╗æi \`GET /api/v1/admin/orders\`: t├¼m kiß║┐m m├ú ─æ╞ín/t├¬n/email/sß╗æ ─æiß╗çn thoß║íi kh├ích h├áng; lß╗ìc trß║íng th├íi ─æ╞ín, trß║íng th├íi thanh to├ín, khoß║úng ng├áy; sß║»p xß║┐p v├á ph├ón trang.
- Chi tiß║┐t kß║┐t nß╗æi \`GET /api/v1/admin/orders/:orderId\`, hiß╗ân thß╗ï ng╞░ß╗¥i nhß║¡n, kh├ích h├áng, snapshot sß║ún phß║⌐m/k├¡ch cß╗í/sß╗æ l╞░ß╗úng/gi├í, tß╗òng tiß╗ün/giß║úm gi├í/vß║¡n chuyß╗ân, lß╗ïch sß╗¡ trß║íng th├íi v├á c├íc lß║ºn giao thß║Ñt bß║íi.
- T├¡ch hß╗úp c├íc mutation hiß╗çn c├│ vß╗¢i CSRF/session: x├íc nhß║¡n, tß╗½ chß╗æi (bß║»t buß╗Öc l├╜ do), b├án giao vß║¡n chuyß╗ân, x├íc nhß║¡n giao th├ánh c├┤ng, ghi nhß║¡n giao thß║Ñt bß║íi (bß║»t buß╗Öc l├╜ do), hß╗ºy sau ─æß╗º ba lß║ºn giao thß║Ñt bß║íi (bß║»t buß╗Öc l├╜ do), x├íc nhß║¡n thu COD sau khi giao th├ánh c├┤ng.
- Chß╗ë hiß╗ân thß╗ï thao t├íc ph├╣ hß╗úp vß╗¢i trß║íng th├íi ─æ╞ín; Backend tiß║┐p tß╗Ñc x├íc thß╗▒c v├á thß╗▒c hiß╗çn transaction/ho├án kho/Coupon/thß╗æng k├¬/notification theo nghiß╗çp vß╗Ñ hiß╗çn c├│.
- Sß╗¡ dß╗Ñng AdminSidebar v├á AdminRefreshButton d├╣ng chung; kh├┤ng sß╗¡a Backend, API contract, Database, migration hoß║╖c quyß╗ün ADMIN.
- Ch╞░a chß║íy lint/build hoß║╖c browser QA tß║íi m├íy local; cß║ºn x├íc minh sau khi pull.


### Admin Customers ΓÇô Quß║ún l├╜ kh├ích h├áng (23/12/2026)

- Bß╗ò sung m├án h├¼nh \`/admin/customers\` v├á mß╗Ñc Kh├ích h├áng trong AdminSidebar d├╣ng chung.
- Danh s├ích kß║┐t nß╗æi \`GET /api/v1/admin/customers\`: t├¼m kiß║┐m t├¬n/email/sß╗æ ─æiß╗çn thoß║íi, lß╗ìc ACTIVE/LOCKED, sß║»p xß║┐p mß╗¢i nhß║Ñt/c┼⌐ nhß║Ñt v├á ph├ón trang 10.
- Hß╗ô s╞í kß║┐t nß╗æi \`GET /api/v1/admin/customers/:customerId\`: th├┤ng tin li├¬n hß╗ç, ng├áy tham gia, ─æß╗ïa chß╗ë giao h├áng (─æß╗ïa chß╗ë mß║╖c ─æß╗ïnh tr╞░ß╗¢c), tß╗òng ─æ╞ín, ph├ón bß╗ò trß║íng th├íi ─æ╞ín v├á doanh thu/sß╗æ ─æ╞ín DELIVERED.
- Lß╗ïch sß╗¡ ─æ╞ín kß║┐t nß╗æi \`GET /api/v1/admin/customers/:customerId/orders\`, hß╗ù trß╗ú lß╗ìc trß║íng th├íi ─æ╞ín/thanh to├ín v├á ph├ón trang; hiß╗ân thß╗ï m├ú ─æ╞ín, ng├áy ─æß║╖t, sß╗æ sß║ún phß║⌐m v├á tß╗òng tiß╗ün.
- T├¡ch hß╗úp kh├│a/mß╗ƒ kh├│a qua \`PATCH /api/v1/admin/customers/:customerId/status\` vß╗¢i CSRF/session. Kh├│a bß║»t buß╗Öc l├╜ do (tß╗æi ─æa 500 k├╜ tß╗▒); Backend thu hß╗ôi Session, ghi AuditLog v├á ph├ít ─æ├║ng mß╗Öt Customer Notification theo nghiß╗çp vß╗Ñ hiß╗çn c├│. Mß╗ƒ kh├│a kh├┤ng y├¬u cß║ºu l├╜ do.
- Kh├┤ng cung cß║Ñp chß╗ënh sß╗¡a hß╗ô s╞í, ─æß║╖t lß║íi mß║¡t khß║⌐u hoß║╖c x├│a kh├ích h├áng; giß╗» nguy├¬n Backend, API contract, Database, migration v├á quyß╗ün ADMIN.
- D├╣ng AdminSidebar v├á AdminRefreshButton d├╣ng chung. Ch╞░a chß║íy lint/build hoß║╖c browser QA tß║íi m├íy local; cß║ºn x├íc minh sau khi pull.

### Admin Coupons ΓÇô Quß║ún l├╜ m├ú giß║úm gi├í (23/12/2026)

- Bß╗ò sung m├án h├¼nh `/admin/coupons` v├á mß╗Ñc M├ú giß║úm gi├í trong AdminSidebar d├╣ng chung.
- Kß║┐t nß╗æi c├íc endpoint Admin Coupon hiß╗çn c├│: danh s├ích c├│ t├¼m kiß║┐m theo m├ú, lß╗ìc trß║íng th├íi/loß║íi giß║úm, sß║»p xß║┐p theo hß║ín d├╣ng hoß║╖c ng├áy tß║ío, ph├ón trang; xem chi tiß║┐t; tß║ío mß╗¢i; chß╗ënh sß╗¡a; bß║¡t/tß║»t trß║íng th├íi.
- Form tß║ío/sß╗¡a hß╗ù trß╗ú m├ú, m├┤ tß║ú, loß║íi giß║úm (phß║ºn tr─âm/sß╗æ tiß╗ün), gi├í trß╗ï giß║úm, ─æ╞ín tß╗æi thiß╗âu, mß╗⌐c giß║úm tß╗æi ─æa, thß╗¥i gian hiß╗çu lß╗▒c v├á giß╗¢i hß║ín l╞░ß╗út d├╣ng. M├ú ─æ╞░ß╗úc chuß║⌐n h├│a chß╗» hoa; khi sß╗¡a kh├┤ng cho ─æß╗òi code theo ─æ├║ng API contract.
- Frontend kiß╗âm tra dß╗» liß╗çu c╞í bß║ún tr╞░ß╗¢c khi gß╗¡i; Backend vß║½n l├á nguß╗ôn x├íc thß╗▒c cuß╗æi c├╣ng ─æß╗æi vß╗¢i m├ú tr├╣ng, ng├áy hiß╗çu lß╗▒c, phß║ºn tr─âm tß╗æi ─æa, giß╗¢i hß║ín l╞░ß╗út d├╣ng so vß╗¢i usedCount v├á ─æiß╗üu kiß╗çn k├¡ch hoß║ít lß║íi.
- C├íc thao t├íc ghi sß╗¡ dß╗Ñng CSRF/session hiß╗çn tß║íi; t├íi sß╗¡ dß╗Ñng AdminSidebar, AdminRefreshButton, bß║úng, ph├ón trang v├á dialog chung. Kh├┤ng thay ─æß╗òi Backend, API contract, Database, migration hoß║╖c quyß╗ün ADMIN.
- Ch╞░a chß║íy lint/build hoß║╖c browser QA tß║íi m├íy local; cß║ºn x├íc minh sau khi pull.

### Admin Audit Log ΓÇô Nhß║¡t k├╜ hoß║ít ─æß╗Öng (23/12/2026)

- Bß╗ò sung m├án h├¼nh `/admin/audit-logs` v├á mß╗Ñc Nhß║¡t k├╜ hoß║ít ─æß╗Öng trong AdminSidebar d├╣ng chung.
- Kß║┐t nß╗æi API Admin AuditLog: danh s├ích ph├ón trang (10/15 bß║ún ghi), lß╗ìc theo m├ú h├ánh ─æß╗Öng, loß║íi ─æß╗æi t╞░ß╗úng, kß║┐t quß║ú, tß╗½ kh├│a sß║ún phß║⌐m v├á khoß║úng ng├áy; xem chi tiß║┐t bß║ún ghi bß║Ñt biß║┐n.
- Chi tiß║┐t hiß╗ân thß╗ï ng╞░ß╗¥i thß╗▒c hiß╗çn, thß╗¥i gian, ─æß╗æi t╞░ß╗úng, kß║┐t quß║ú, l├╜ do, dß╗» liß╗çu c┼⌐/mß╗¢i v├á metadata; dß╗» liß╗çu JSON ─æ╞░ß╗úc tr├¼nh b├áy dß║íng chß╗ë ─æß╗ìc.
- T├¡ch hß╗úp xuß║Ñt XLSX theo ─æ├║ng bß╗Ö lß╗ìc ─æang ├íp dß╗Ñng; tß║úi trß╗▒c tiß║┐p stream tß╗½ Backend, Backend tiß║┐p tß╗Ñc ghi nhß║¡n sß╗▒ kiß╗çn xuß║Ñt v├á ng─ân nhiß╗üu export ─æß╗ông thß╗¥i tr├¬n c├╣ng Session.
- T├¼m kiß║┐m t├¬n/m├ú sß║ún phß║⌐m v├á nh├ún sß║ún phß║⌐m do Backend hß╗ù trß╗ú; kh├┤ng gß╗¡i y├¬u cß║ºu sß╗¡a/x├│a AuditLog. C├íc request ─æß╗ìc giß╗» session hiß╗çn tß║íi; kh├┤ng thay ─æß╗òi Backend, API contract, Database, migration hoß║╖c ph├ón quyß╗ün ADMIN.
- Ch╞░a chß║íy lint/build hoß║╖c browser QA tß║íi m├íy local; cß║ºn x├íc minh sau khi pull.

### Admin Settings ΓÇô C├ái ─æß║╖t hß╗ç thß╗æng (23/12/2026)

- Bß╗ò sung m├án h├¼nh `/admin/settings` v├á mß╗Ñc C├ái ─æß║╖t trong AdminSidebar d├╣ng chung.
- Kß║┐t nß╗æi `GET/PATCH /api/v1/admin/settings` ─æß╗â ─æß╗ìc/cß║¡p nhß║¡t ph├¡ vß║¡n chuyß╗ân mß║╖c ─æß╗ïnh v├á ng╞░ß╗íng cß║únh b├ío tß╗ôn kho.
- Ph├¡ vß║¡n chuyß╗ân ─æ╞░ß╗úc giß║úi th├¡ch r├╡ chß╗ë ├íp dß╗Ñng cho ─æ╞ín h├áng tß║ío mß╗¢i; snapshot ─æ╞ín ─æ├ú tß╗ôn tß║íi kh├┤ng bß╗ï thay ─æß╗òi. Backend hiß╗çn kh├┤ng hß╗ù trß╗ú x├│a cß║Ñu h├¼nh ph├¡ ─æ├ú l╞░u n├¬n Frontend kh├┤ng giß║ú lß║¡p thao t├íc x├│a.
- Kiß╗âm tra sß╗æ nguy├¬n kh├┤ng ├óm v├á giß╗¢i hß║ín an to├án tr╞░ß╗¢c khi gß╗¡i; Backend tiß║┐p tß╗Ñc x├íc thß╗▒c, transaction h├│a cß║¡p nhß║¡t v├á ghi AuditLog khi c├│ thay ─æß╗òi. Request ghi d├╣ng CSRF/session hiß╗çn tß║íi.
- C├│ trß║íng th├íi tß║úi, lß╗ùi, l╞░u, th├┤ng b├ío cß║¡p nhß║¡t/no-op v├á n├║t l├ám mß╗¢i d├╣ng chung. Kh├┤ng thay ─æß╗òi Backend, API contract, Database, migration hoß║╖c ph├ón quyß╗ün ADMIN.
- Ch╞░a chß║íy lint/build hoß║╖c browser QA tß║íi m├íy local; cß║ºn x├íc minh sau khi pull.

### Admin Products ΓÇô Ho├án thiß╗çn quß║ún l├╜ sß║ún phß║⌐m (23/12/2026)

- Mß╗ƒ rß╗Öng `/admin/products` vß╗¢i bß╗Ö lß╗ìc theo trß║íng th├íi, danh mß╗Ñc, ─æß╗Öi b├│ng, m├╣a giß║úi v├á loß║íi ├ío; giß╗» t├¼m kiß║┐m, sß║»p xß║┐p, ph├ón trang, t├╣y chß╗ënh cß╗Öt v├á cache danh s├ích.
- Bß╗ò sung tß║ío sß║ún phß║⌐m vß╗¢i metadata, 1ΓÇô20 biß║┐n thß╗â k├¡ch cß╗í v├á tß╗ôn kho ban ─æß║ºu, tß╗æi thiß╗âu mß╗Öt ß║únh ch├¡nh; upload JPG/PNG theo giß╗¢i hß║ín Backend. ProductCode tiß║┐p tß╗Ñc do Backend sinh.
- Bß╗ò sung chß╗ënh sß╗¡a metadata theo ─æ├║ng field thay ─æß╗òi, th├¬m/x├│a ß║únh, chß╗ìn ß║únh ch├¡nh; kh├┤ng gß╗¡i lß║íi c├íc tham chiß║┐u danh mß╗Ñc/─æß╗Öi b├│ng/m├╣a giß║úi kh├┤ng ─æß╗òi ─æß╗â tr├ính tß╗½ chß╗æi dß╗» liß╗çu c┼⌐ ─æ├ú INACTIVE.
- Bß╗ò sung quß║ún l├╜ biß║┐n thß╗â hiß╗çn c├│: ─æiß╗üu chß╗ënh tß╗ôn kho qua API InventoryAdjustment, bß║¡t/tß║»t trß║íng th├íi; kh├┤ng tß╗▒ tß║ío/x├│a k├¡ch cß╗í v├¼ Backend ch╞░a cung cß║Ñp mutation t╞░╞íng ß╗⌐ng.
- Bß╗ò sung trß║íng th├íi Product, sao ch├⌐p mß╗Öt sß║ún phß║⌐m, sao ch├⌐p h├áng loß║ít v├á x├│a h├áng loß║ít. UI n├¬u r├╡ bß║ún sao mß║╖c ─æß╗ïnh INACTIVE/tß╗ôn kho 0; x├│a c├│ thß╗â bß╗ï tß╗½ chß╗æi nß║┐u c├│ lß╗ïch sß╗¡ Order hoß║╖c Inventory.
- Bß╗ò sung lß╗ïch sß╗¡ embedding v├á retry cho ß║únh FAILED ─æß╗º ─æiß╗üu kiß╗çn; giß╗» nguy├¬n quy tr├¼nh xß╗¡ l├╜ embedding v├á storage ph├¡a Backend.
- Bß╗ò sung import XLSX/JSON/XML (tß╗æi ─æa 10 MB), tß║úi file JSON lß╗ùi tß╗½ng d├▓ng; export XLSX theo bß╗Ö lß╗ìc (Backend giß╗¢i hß║ín 5.000 sß║ún phß║⌐m/lß║ºn). Th├┤ng b├ío r├╡ import khß╗ƒi tß║ío tß╗ôn kho biß║┐n thß╗â bß║▒ng 0.
- D├╣ng API/CSRF/session v├á quyß╗ün ADMIN hiß╗çn c├│; kh├┤ng thay ─æß╗òi Backend, API contract, Database hoß║╖c migration.
- Ch╞░a chß║íy lint/build hoß║╖c browser QA tß║íi m├íy local; cß║ºn x├íc minh sau khi pull.



### Admin Products ΓÇô Tß╗ò chß╗⌐c lß║íi khu vß╗▒c heading actions (23/12/2026)

- Sß║»p xß║┐p lß║íi cß╗Ñm thao t├íc ─æß║ºu trang Quß║ún l├╜ sß║ún phß║⌐m theo hai cß║Ñp: thao t├íc ch├¡nh (L├ám mß╗¢i, Th├¬m sß║ún phß║⌐m) v├á c├┤ng cß╗Ñ dß╗» liß╗çu (chß╗ìn ─æß╗ïnh dß║íng, Xuß║Ñt file, Nhß║¡p dß╗» liß╗çu).
- Gom nh├│m nhß║¡p/xuß║Ñt trong mß╗Öt v├╣ng c├┤ng cß╗Ñ ri├¬ng, th├¬m nh├ún ph├ón khu v├á ph├ón cß║Ñp n├║t ─æß╗â thao t├íc ch├¡nh nß╗òi bß║¡t h╞ín.
- Tß╗æi ╞░u responsive: tß╗▒ xuß╗æng d├▓ng ß╗ƒ m├án h├¼nh trung b├¼nh, chuyß╗ân c├┤ng cß╗Ñ nhß║¡p/xuß║Ñt th├ánh bß╗æ cß╗Ñc dß╗ìc tr├¬n mobile v├á tr├ính tr├án ß╗ƒ m├án h├¼nh hß║╣p.
- Chß╗ë thay ─æß╗òi markup v├á CSS cß╗ºa khu vß╗▒c heading actions; giß╗» nguy├¬n handler, state, API, ─æß╗ïnh dß║íng XLSX/JSON/XML v├á luß╗ông import hiß╗çn tß║íi.
- Ch╞░a chß║íy lint/build hoß║╖c browser QA tß║íi m├íy local; cß║ºn pull v├á x├íc minh hiß╗ân thß╗ï tr├¬n desktop/mobile.


### Admin Audit Logs ΓÇô ─Éß╗ông bß╗Ö bß╗æ cß╗Ñc n├║t xuß║Ñt file (23/12/2026)

- Tß╗ò chß╗⌐c lß║íi heading actions cß╗ºa trang Nhß║¡t k├╜ hoß║ít ─æß╗Öng theo c├╣ng ng├┤n ngß╗» giao diß╗çn vß╗¢i trang Quß║ún l├╜ sß║ún phß║⌐m.
- ─Éß║╖t n├║t L├ám mß╗¢i ─æß╗Öc lß║¡p; gom n├║t Xuß║Ñt Excel trong mß╗Öt v├╣ng c├┤ng cß╗Ñ c├│ nh├ún XUß║ñT Dß╗« LIß╗åU.
- Bß╗ò sung responsive cho tablet/mobile, giß╗» nguy├¬n trß║íng th├íi exporting, handler exportLogs v├á API xuß║Ñt nhß║¡t k├╜.
- Chß╗ë thay ─æß╗òi JSX/CSS v├á t├ái liß╗çu tiß║┐n ─æß╗Ö; ch╞░a chß║íy lint/build hoß║╖c browser QA tß║íi m├íy local.


### Admin Audit Logs ΓÇô Bß╗ò sung xuß║Ñt JSON/XML (23/12/2026)

- Bß╗ò sung lß╗▒a chß╗ìn ─æß╗ïnh dß║íng XLSX, JSON v├á XML tß║íi heading cß╗ºa trang Nhß║¡t k├╜ hoß║ít ─æß╗Öng.
- Mß╗ƒ rß╗Öng API export bß║▒ng query `format=xlsx|json|xml`; mß║╖c ─æß╗ïnh XLSX ─æß╗â t╞░╞íng th├¡ch ng╞░ß╗úc.
- Backend stream JSON/XML tß╗½ c├╣ng snapshot v├á bß╗Ö lß╗ìc AuditLog; XML escape nß╗Öi dung, object fields ─æ╞░ß╗úc serialize JSON; giß╗» audit event export v├á giß╗¢i hß║ín ─æß╗ông thß╗¥i hiß╗çn c├│.
- E2E regression XLSX hiß╗çn c├│ ─æ╞░ß╗úc giß╗» nguy├¬n; cß║ºn bß╗ò sung/chß║íy kiß╗âm thß╗¡ HTTP JSON/XML tß║íi local c├╣ng `npm run test:admin-audit-log` v├á `npm run test:backend`, sau ─æ├│ lint/build frontend.


### Admin Products ΓÇô ─É├ính dß║Ñu t├¬n sß║ún phß║⌐m ─æ╞░ß╗úc sao ch├⌐p (23/12/2026)

- Khi sao ch├⌐p mß╗Öt sß║ún phß║⌐m hoß║╖c sao ch├⌐p h├áng loß║ít, t├¬n bß║ún sao ─æ╞░ß╗úc tß║ío vß╗¢i hß║¡u tß╗æ `_COPY` ß╗ƒ cuß╗æi ─æß╗â dß╗à ph├ón biß╗çt vß╗¢i sß║ún phß║⌐m gß╗æc.
- Giß╗» nguy├¬n trß║íng th├íi mß║╖c ─æß╗ïnh INACTIVE, tß╗ôn kho 0, biß║┐n thß╗â, metadata v├á c╞í chß║┐ nh├ón bß║ún ß║únh ─æß╗Öc lß║¡p; chß╗ë thay ─æß╗òi t├¬n cß╗ºa bß║ún sao.
- Bß║úo ─æß║úm hß║¡u tß╗æ `_COPY` vß║½n ─æ╞░ß╗úc giß╗» nß║┐u t├¬n gß╗æc ─æß║ít giß╗¢i hß║ín 200 k├╜ tß╗▒ bß║▒ng c├ích giß╗¢i hß║ín phß║ºn t├¬n tr╞░ß╗¢c hß║¡u tß╗æ.
- Cß║¡p nhß║¡t HTTP E2E assertion cho t├¬n sß║ún phß║⌐m sau khi copy. Ch╞░a chß║íy kiß╗âm thß╗¡ tß║íi m├íy local; cß║ºn pull v├á chß║íy `npm run test:admin-product-copy` (nß║┐u script ─æ╞░ß╗úc khai b├ío) hoß║╖c runner t╞░╞íng ß╗⌐ng, sau ─æ├│ `npm run test:backend`.

### Giai ─æoß║ín 5 ΓÇô Chuß║⌐n bß╗ï dß╗» liß╗çu DEMO cho trang quß║ún trß╗ï (23/12/2026)

- Bß╗ò sung lß╗çnh `npm run seed:admin-demo`, chß║íy th├┤ng qua `run-development-task.js` ─æß╗â nß║íp v├á x├íc thß╗▒c cß║Ñu h├¼nh Development DB tr╞░ß╗¢c khi khß╗ƒi tß║ío Prisma. Script chß╗ë chß║íy vß╗¢i ─æß╗ïnh danh `localhost:5433/nnkb_football_shop_dev`; kh├┤ng chß║íy tr├¬n database ch├¡nh.
- Seed c├│ thß╗â chß║íy lß║íi: d├╣ng c├íc m├ú sß║ún phß║⌐m, email kh├ích h├áng, t├¬n danh mß╗Ñc/─æß╗Öi b├│ng v├á kh├│a idempotency c├│ tiß╗ün tß╗æ DEMO; kh├┤ng x├│a dß╗» liß╗çu ng╞░ß╗¥i d├╣ng v├á kh├┤ng tß║ío tr├╣ng ─æ╞ín khi chß║íy lß║íi.
- Dß╗» liß╗çu dß╗▒ kiß║┐n gß╗ôm 3 Category, 3 Team, 3 Season, 5 sß║ún phß║⌐m, biß║┐n thß╗â nhiß╗üu mß╗⌐c tß╗ôn kho, 3 kh├ích h├áng/─æß╗ïa chß╗ë v├á 7 ─æ╞ín h├áng bao phß╗º ─æß╗º 6 trß║íng th├íi (c├│ 2 ─æ╞ín DELIVERED: mß╗Öt gß║ºn ─æ├óy, mß╗Öt khoß║úng 2 th├íng tr╞░ß╗¢c). ─É╞ín c├│ OrderItem, OrderStatusHistory, InventoryAdjustment v├á CODPayment ph├╣ hß╗úp trß║íng th├íi.
- Bß╗ò sung BusinessStatistic cho doanh thu gß║ºn ─æ├óy, doanh thu lß╗ïch sß╗¡ v├á sß║ún phß║⌐m b├ín chß║íy ─æß╗â Dashboard hiß╗ân thß╗ï sß╗æ liß╗çu theo c╞í chß║┐ thß╗æng k├¬ hiß╗çn c├│.
- ─É├ú th├¬m m├ú nguß╗ôn seed v├á ─æ─âng k├╜ script/task tr├¬n nh├ính `feature/admin-demo-data`. Ch╞░a chß║íy ─æ╞░ß╗úc seed tr├¬n Development DB cß╗ºa m├íy ng╞░ß╗¥i d├╣ng; cß║ºn kiß╗âm thß╗¡ thß╗▒c tß║┐ sau khi pull. Kh├┤ng thay ─æß╗òi schema hoß║╖c migration.

### 2026-12-24 ΓÇô Sß╗¡a delegate CODPayment trong seed dß╗» liß╗çu DEMO
- ─Éß╗æi chiß║┐u `schema.prisma` x├íc nhß║¡n model t├¬n `CODPayment`; Prisma Client tß║ío delegate `cODPayment` (hß║í chß╗» c├íi ─æß║ºu, giß╗» nguy├¬n c├íc chß╗» hoa tiß║┐p theo).
- Sß╗¡a preflight delegate v├á lß╗çnh tß║ío COD payment trong `backend/scripts/seed-admin-demo.js` tß╗½ `codPayment` th├ánh `cODPayment`.
- Ch╞░a x├íc nhß║¡n seed th├ánh c├┤ng tr├¬n m├íy ph├ít triß╗ân; cß║ºn chß║íy lß║íi `npm run seed:admin-demo` sau khi pull commit.
- R├á so├ít th├¬m t├¡nh to├án vß║╣n dß╗» liß╗çu: ─æß╗ìc tß╗ôn kho mß╗¢i nhß║Ñt trong transaction tr╞░ß╗¢c mß╗ùi ─æ╞ín ─æß╗â tr├ính d├╣ng sß╗æ tß╗ôn c┼⌐; chß╗ë tß║ío thß╗æng k├¬ mß║½u khi kh├│a duy nhß║Ñt ch╞░a tß╗ôn tß║íi, kh├┤ng ghi ─æ├¿ sß╗æ liß╗çu thß║¡t.

### 2026-12-24 ΓÇô C─ân chiß╗üu rß╗Öng khung Checkout trong C├ái ─æß║╖t
- Bß╗Å giß╗¢i hß║ín `max-width: 900px` cß╗ºa `.settings-panel`; ─æß║╖t `width: 100%; max-width: none` ─æß╗â khung Checkout/Vß║¡n chuyß╗ân rß╗Öng bß║▒ng khung thß╗æng k├¬ ph├¡a tr├¬n trong c├╣ng v├╣ng nß╗Öi dung.
- Chß╗ë thay ─æß╗òi CSS tr├¼nh b├áy, kh├┤ng ß║únh h╞░ß╗ƒng API hoß║╖c dß╗» liß╗çu c├ái ─æß║╖t.

### 2026-12-24 ΓÇô Giai ─æoß║ín 5 Frontend: bß║»t ─æß║ºu giao diß╗çn kh├ích h├áng / Shop
- Chuyß╗ân trß╗ìng t├óm sau khi ho├án thiß╗çn phß║ím vi giao diß╗çn Admin sang storefront kh├ích h├áng 12SPORT.
- Ho├án thiß╗çn trang Shop tß║íi `/shop`: lß║Ñy danh s├ích sß║ún phß║⌐m ─æang ACTIVE tß╗½ Public Product API; ─æß╗ông bß╗Ö danh mß╗Ñc, ─æß╗Öi b├│ng, m├╣a giß║úi; t├¼m kiß║┐m theo tß╗½ kh├│a/m├ú sß║ún phß║⌐m; lß╗ìc loß║íi ├ío; sß║»p xß║┐p theo mß╗¢i nhß║Ñt/gi├í/t├¬n; ph├ón trang 12 sß║ún phß║⌐m.
- Bß╗ò sung trß║íng th├íi tß║úi, lß╗ùi, danh s├ích trß╗æng, ß║únh sß║ún phß║⌐m ch├¡nh v├á responsive desktop/mobile. ─Éiß╗üu h╞░ß╗¢ng tß╗½ Header v├á CTA trang chß╗º sang Shop.
- Bß╗ò sung API client c├┤ng khai d├╣ng endpoint `GET /v1/products`, `GET /v1/categories`, `GET /v1/teams`, `GET /v1/seasons`; kh├┤ng thay ─æß╗òi Backend/API contract.
- Ch╞░a x├íc minh lint/build hoß║╖c chß║íy tr├¼nh duyß╗çt tr├¬n m├íy local; b╞░ß╗¢c tiß║┐p theo l├á kiß╗âm tra UI vß╗¢i Development DB ─æ├ú seed DEMO, sau ─æ├│ triß╗ân khai Product Detail.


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
