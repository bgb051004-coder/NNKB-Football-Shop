# SETUP GUIDE – 12SPORT / NNKB Football Shop

Hướng dẫn dành cho thành viên mới để cài đặt và chạy dự án trên **máy Windows cá nhân** bằng PowerShell.

> **Nguyên tắc quan trọng:** Mỗi thành viên có một Development Database riêng trên máy của mình. Không kết nối Backend vào Official Database, không dùng chung mật khẩu file môi trường, và không đưa file môi trường chứa bí mật lên GitHub.

## 1. Tổng quan hệ thống

| Thành phần | Công nghệ | Địa chỉ local |
|---|---|---|
| Frontend | React, Vite, Bootstrap 5 | http://localhost:5173 |
| Backend | Node.js 22, Express, Prisma 7 | http://localhost:5000 |
| AI Service | Python 3.11, FastAPI, CLIP | http://localhost:8000 |
| Database | PostgreSQL 17 + pgvector (Docker) | localhost:5433 |

Kiến trúc: Backend là thành phần duy nhất truy cập PostgreSQL. AI Service chỉ nhận yêu cầu HTTP từ Backend, không kết nối Database trực tiếp.

## 2. Chuẩn bị công cụ

Cài đặt các công cụ sau trước khi clone dự án:

1. **Git for Windows** – https://git-scm.com/download/win
2. **Node.js 22.x (khuyến nghị 22.13.0)** – https://nodejs.org/
3. **Python 3.11.x** – https://www.python.org/downloads/
4. **Docker Desktop** – https://www.docker.com/products/docker-desktop/
5. **Visual Studio Code** – https://code.visualstudio.com/

Sau khi cài, mở PowerShell và kiểm tra:

~~~powershell
git --version
node --version
npm --version
py -3.11 --version
docker --version
docker compose version
~~~

Nếu lệnh py -3.11 không hoạt động, kiểm tra lại Python Launcher và cài Python 3.11.

## 3. Lấy mã nguồn từ GitHub Private Repository

Chủ dự án cần mời GitHub username của thành viên vào repository Private và thành viên phải chấp nhận lời mời.

Clone repository:

~~~powershell
git clone https://github.com/bgb051004-coder/NNKB-Football-Shop.git
cd NNKB-Football-Shop
~~~

Kiểm tra nhánh:

~~~powershell
git branch --show-current
git status
~~~

Lần đầu clone nên ở nhánh main. Nếu GitHub yêu cầu xác thực, đăng nhập bằng Git Credential Manager hoặc phương thức GitHub được hỗ trợ; không dùng mật khẩu tài khoản GitHub làm mật khẩu Git.

## 4. Tạo PostgreSQL 17 + pgvector bằng Docker

### 4.1. Tạo cấu hình Docker local

Đứng tại thư mục gốc dự án:

~~~powershell
Copy-Item .env.example .env
~~~

Mở file .env vừa tạo và thay POSTGRES_PASSWORD bằng mật khẩu local mạnh, riêng của máy thành viên. File này chỉ dùng để khởi tạo PostgreSQL container local; **không dùng thông tin trong file này làm DATABASE_URL của Backend**.

Khởi động PostgreSQL:

~~~powershell
docker compose up -d
docker compose ps
~~~

Đợi container nnkb_postgres ở trạng thái healthy. Docker Compose ánh xạ cổng host 5433 vào cổng PostgreSQL 5432 trong container.

### 4.2. Tạo role và hai Development Database riêng

Dự án yêu cầu đúng các danh tính sau:

| Mục đích | Database | Role |
|---|---|---|
| Backend development | nnkb_football_shop_dev | nnkb_dev_user |
| Prisma shadow database | nnkb_football_shop_dev_shadow | nnkb_dev_user |

Mở PostgreSQL shell bằng tài khoản khởi tạo container local:

~~~powershell
docker exec -it nnkb_postgres psql -U nnkb_user -d nnkb_football_shop
~~~

Trong màn hình psql, chạy SQL dưới đây. Thay YOUR_LOCAL_DEV_PASSWORD bằng mật khẩu riêng của thành viên; dùng cùng mật khẩu này trong hai URL ở bước 5.

~~~sql
CREATE ROLE nnkb_dev_user
  WITH LOGIN
  PASSWORD 'YOUR_LOCAL_DEV_PASSWORD'
  NOSUPERUSER
  NOCREATEDB
  NOCREATEROLE;

CREATE DATABASE nnkb_football_shop_dev
  OWNER nnkb_dev_user;

CREATE DATABASE nnkb_football_shop_dev_shadow
  OWNER nnkb_dev_user;
~~~

Thoát psql:

~~~sql
\q
~~~

**Cài extension pgvector cho cả hai database** bằng quyền quản trị PostgreSQL local. Chạy hai lệnh sau trong PowerShell:

~~~powershell
docker exec nnkb_postgres psql -U nnkb_user -d nnkb_football_shop_dev -c "CREATE EXTENSION IF NOT EXISTS vector;"
docker exec nnkb_postgres psql -U nnkb_user -d nnkb_football_shop_dev_shadow -c "CREATE EXTENSION IF NOT EXISTS vector;"
~~~

Việc tạo extension trước giúp role development không cần quyền SUPERUSER hoặc CREATEDB. Không cấp các quyền này cho nnkb_dev_user.

> Chỉ thực hiện phần tạo role/database trên một PostgreSQL container local mới. Nếu role hoặc database đã tồn tại, không chạy lặp các câu lệnh CREATE; hãy kiểm tra cấu hình hiện có hoặc hỏi người phụ trách dự án. Không xóa Docker volume để xử lý lỗi.

## 5. Cấu hình Backend

Mở terminal tại thư mục gốc:

~~~powershell
Copy-Item .\backend\.env.development.example .\backend\.env.development
~~~

Mở backend/.env.development và cấu hình các giá trị sau:

~~~dotenv
PORT=5000
NODE_ENV=development
DATABASE_URL="postgresql://nnkb_dev_user:YOUR_LOCAL_DEV_PASSWORD@localhost:5433/nnkb_football_shop_dev"
SHADOW_DATABASE_URL="postgresql://nnkb_dev_user:YOUR_LOCAL_DEV_PASSWORD@localhost:5433/nnkb_football_shop_dev_shadow"
SESSION_SECRET=YOUR_OWN_LONG_RANDOM_LOCAL_SECRET
AI_SERVICE_URL=http://localhost:8000
AI_SERVICE_INTERNAL_KEY=YOUR_SHARED_LOCAL_AI_KEY
FRONTEND_URL=http://localhost:5173
ADMIN_PROVISION_ALLOWED_DATABASES=["localhost:5433/nnkb_football_shop_dev"]
~~~

Thay các giá trị mẫu bằng bí mật riêng của máy:

- YOUR_LOCAL_DEV_PASSWORD: đúng mật khẩu đã đặt khi tạo role nnkb_dev_user.
- SESSION_SECRET: chuỗi ngẫu nhiên dài, không dùng lại mật khẩu PostgreSQL.
- YOUR_SHARED_LOCAL_AI_KEY: khóa bí mật tự tạo cho máy này; sẽ dùng **cùng giá trị** cho INTERNAL_SERVICE_KEY trong ai-service/.env.

Giữ nguyên tên biến, cổng, database và allowlist như mẫu. Không đổi DATABASE_URL sang nnkb_football_shop, nnkb_user, database trên máy khác hoặc Official Database.

Cài dependencies và chuẩn bị Prisma:

~~~powershell
cd backend
npm ci
npm run prisma:dev:validate
npm run prisma:dev:generate
~~~

Các lệnh Prisma development sẽ yêu cầu nhập chính xác danh tính:

~~~text
localhost:5433/nnkb_football_shop_dev
~~~

### 5.1. Chạy migration lần đầu

Sau khi đã tạo cả Development Database và shadow database ở bước 4:

~~~powershell
npm run prisma:dev:migrate
npm run prisma:dev:status
~~~

Mỗi lệnh sẽ yêu cầu xác nhận lại danh tính database. Khi chạy migration, công cụ cũng thông báo shadow database sẽ được reset; đây là database phụ dành riêng cho Prisma, không lưu dữ liệu cần giữ.

Chỉ chạy migration trên database development đúng danh tính. **Không chạy npm run prisma:dev:reset** trong quy trình cài đặt thông thường.

## 6. Tạo tài khoản Admin local đầu tiên

Mỗi thành viên có database riêng nên cần tạo Admin đầu tiên trên database local của mình.

Đang ở thư mục backend, chạy:

~~~powershell
npm run provision:admin -- --confirm-admin-provision
~~~

Làm theo hướng dẫn trong terminal:

1. Xác nhận đúng database localhost:5433/nnkb_football_shop_dev.
2. Nhập họ tên và email Admin.
3. Nhập mật khẩu hai lần theo yêu cầu (ký tự được ẩn).

Mật khẩu phải có tối thiểu 8 ký tự, gồm chữ và số. Script chỉ tạo Admin đầu tiên; nếu database đã có Admin thì script sẽ dừng. Không dùng script này để nâng quyền Customer hoặc tạo Admin thứ hai.

## 7. Cài đặt và chạy AI Service

Mở **terminal PowerShell mới** tại thư mục gốc dự án:

~~~powershell
Copy-Item .\ai-service\.env.example .\ai-service\.env
~~~

Mở ai-service/.env và đặt INTERNAL_SERVICE_KEY bằng chính xác giá trị AI_SERVICE_INTERNAL_KEY trong backend/.env.development.

Tạo virtual environment và cài thư viện:

~~~powershell
py -3.11 -m venv ai-service/.venv
.\ai-service\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r ai-service/requirements.txt
~~~

Nếu PowerShell chặn kích hoạt virtual environment, chỉ mở quyền cho phiên terminal hiện tại:

~~~powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\ai-service\.venv\Scripts\Activate.ps1
~~~

Chạy AI Service từ thư mục gốc dự án:

~~~powershell
python -m uvicorn app.main:app --reload --app-dir .\ai-service --host 127.0.0.1 --port 8000
~~~

Lần chạy đầu, AI Service có thể tải model CLIP pretrained openai/clip-vit-base-patch32 từ Hugging Face; cần Internet và có thể mất thời gian. Model tạo embedding 512 chiều. Có GPU NVIDIA tương thích thì có thể tăng tốc; GPU không phải điều kiện để chạy các phần còn lại của website, nhưng xử lý ảnh trên CPU sẽ chậm hơn.

Không đóng terminal AI Service khi muốn sử dụng AI Visual Search hoặc tạo embedding ảnh sản phẩm.

## 8. Cài đặt và chạy Frontend

Mở **terminal PowerShell mới** tại thư mục gốc:

~~~powershell
cd frontend
npm ci
npm run dev
~~~

Mở địa chỉ Vite hiển thị trong terminal, mặc định:

http://localhost:5173

## 9. Chạy toàn bộ hệ thống

Khi cài đặt hoàn tất, cần giữ các dịch vụ sau hoạt động đồng thời:

| Terminal / dịch vụ | Lệnh hoặc trạng thái |
|---|---|
| PostgreSQL | docker compose up -d |
| AI Service | python -m uvicorn app.main:app --reload --app-dir .\ai-service --host 127.0.0.1 --port 8000 |
| Backend | cd backend; npm run dev |
| Frontend | cd frontend; npm run dev |

Backend chạy tại http://localhost:5000. Frontend gọi Backend qua API base path /api.

### 9.1. Kiểm tra health

Mở PowerShell terminal khác và chạy:

~~~powershell
Invoke-RestMethod http://localhost:8000/api/health
Invoke-RestMethod http://localhost:5000/api/health
Invoke-RestMethod http://localhost:5000/api/ai/health
~~~

Kết quả mong đợi:

- AI Service health trả về success = True, trạng thái healthy.
- Backend health trả về phản hồi thành công.
- Backend AI health thành công khi AI Service đang chạy và hai internal key khớp nhau.

Các địa chỉ kiểm tra trên trình duyệt:

- Frontend: http://localhost:5173
- Backend health: http://localhost:5000/api/health
- AI Service health: http://localhost:8000/api/health
- AI Service docs: http://localhost:8000/docs

## 10. Kiểm tra chức năng lần đầu

1. Mở Frontend và đăng nhập bằng Admin vừa tạo.
2. Tạo dữ liệu danh mục cần thiết (Category, Team, Season) trước khi tạo sản phẩm.
3. Tạo sản phẩm, biến thể size và tồn kho; thêm ảnh sản phẩm.
4. Để AI Service hoạt động trong lúc tải ảnh để quy trình tạo embedding có thể gọi AI.
5. Đăng ký một tài khoản Customer riêng để thử cửa hàng, giỏ hàng và đặt đơn COD.

Database local mới không tự có dữ liệu sản phẩm demo. Mỗi thành viên tự tạo dữ liệu thử nghiệm trên database của mình; dữ liệu đó không tự đồng bộ qua GitHub sang máy thành viên khác.

## 11. Cập nhật mã nguồn từ main

Trước khi cập nhật, lưu hoặc commit công việc đang làm:

~~~powershell
git status
~~~

Nếu đang ở nhánh main và working tree sạch:

~~~powershell
git switch main
git pull --ff-only origin main
~~~

Nếu đang làm trên feature branch, commit/stash công việc trước và làm theo quy trình branch/PR của nhóm; không kéo trực tiếp thay đổi vào khi còn file đang sửa dở.

Sau khi pull:

- Nếu backend/package-lock.json thay đổi: chạy npm ci trong backend.
- Nếu frontend/package-lock.json thay đổi: chạy npm ci trong frontend.
- Nếu ai-service/requirements.txt thay đổi: kích hoạt virtual environment rồi cài lại pip install -r requirements.txt.
- Nếu có migration mới: đọc thông báo cập nhật của nhóm, sau đó chạy npm run prisma:dev:migrate trong backend và xác nhận đúng danh tính Development Database.

Không ghi đè các file môi trường local khi pull.

## 12. Bảo mật và an toàn dữ liệu

- Không commit .env, backend/.env.development, ai-service/.env, mật khẩu, session secret hoặc internal service key.
- Không gửi file env thật vào nhóm chat hoặc đưa lên GitHub.
- Không kết nối Backend vào Official Database hoặc database của thành viên khác.
- Không cấp SUPERUSER, CREATEDB hoặc CREATEROLE cho nnkb_dev_user.
- Không chạy npm run prisma:dev:reset nếu chưa được người phụ trách yêu cầu rõ ràng và đã xác nhận dữ liệu có thể xóa.
- Không chạy docker compose down -v: tùy chọn -v xóa Docker volume và dữ liệu PostgreSQL local.
- docker compose down có thể dừng container nhưng giữ volume; lần sau dùng docker compose up -d để chạy lại.

## 13. Xử lý lỗi thường gặp

| Hiện tượng | Cách kiểm tra |
|---|---|
| Git clone báo Repository not found / 404 | Kiểm tra đã accept lời mời collaborator và đăng nhập đúng GitHub account chưa. |
| Docker không chạy | Mở Docker Desktop, đợi Engine sẵn sàng rồi chạy lại docker compose up -d. |
| Cổng 5433 đã được sử dụng | Kiểm tra tiến trình/container PostgreSQL khác; không tự ý đổi cổng vì Development Database guard yêu cầu localhost:5433. |
| Backend báo sai Development Database identity | Kiểm tra backend/.env.development: host, port, tên database và username phải đúng như hướng dẫn. |
| Backend báo password authentication failed | Kiểm tra mật khẩu role nnkb_dev_user có khớp mật khẩu trong cả hai URL không. |
| Prisma migrate báo thiếu shadow database | Tạo nnkb_football_shop_dev_shadow, kiểm tra SHADOW_DATABASE_URL và quyền owner của nnkb_dev_user. |
| Prisma báo thiếu vector extension | Tạo extension vector trên cả Development Database và shadow database bằng lệnh ở bước 4.2. |
| Backend không kết nối được AI Service | Kiểm tra AI Service đang chạy tại cổng 8000 và AI_SERVICE_INTERNAL_KEY khớp INTERNAL_SERVICE_KEY. |
| AI Service khởi động lâu | Lần đầu cần tải model CLIP; kiểm tra kết nối Internet và chờ log tải model hoàn tất. |
| PowerShell không kích hoạt venv | Dùng lệnh ExecutionPolicy phạm vi Process tại bước 7; không cần thay đổi chính sách toàn máy. |

Nếu gặp lỗi khác, gửi nội dung lỗi và bước đang thực hiện cho người phụ trách; không tự reset database hoặc xóa Docker volume để thử sửa.

---

**Tài liệu liên quan:** README.md, PROJECT_PROGRESS.md, docs/design/architecture.md, docs/design/api-design.md.
