# STYLE NOTES – 12SPORT

Tham khảo `saleor-dashboard` (trang quản trị) và Shopify `dawn` (trang chi tiết sản phẩm), đọc ngày 24/12/2026.
CSS trong `src/styles/store-theme.css` là tự viết, không chép code từ hai repo.
Phạm vi: **mọi trang**. Biến màu nằm ở `:root` trong `store-theme.css`; `App.css` dùng lại các biến đó.
Ảnh nền ở đầu trang cửa hàng, đăng nhập và thẻ bộ sưu tập được giữ tối để chữ trắng dễ đọc.
**[Repo]** = đọc được trong mã nguồn. **[Chọn]** = giá trị nhóm tự chọn theo tinh thần đó.

## 1. Bảng màu

Repo không chứa mã màu nền/chữ cụ thể: Saleor lấy từ gói `macaw-ui-next`, Dawn lấy từ cấu hình theme.

| Biến | Giá trị [Chọn] | Dùng cho |
|---|---|---|
| `--t-bg` / `--t-subtle` | `#ffffff` / `#f7f7f8` | Nền chính / thanh bên, đầu bảng, khung ảnh |
| `--t-line` / `--t-line-strong` | `#e4e4e8` / `#c9c9d0` | Đường kẻ / viền nút và ô nhập |
| `--t-text` / `--t-muted` | `#1c1c21` / `#63636e` | Chữ chính / chữ phụ |
| `--t-accent` | `#1c1c21` | Nút chính, kích cỡ đang chọn |
| `--t-brand` | `#d32f2c` | Đỏ 12SPORT, chỉ dùng làm điểm nhấn |
| `--t-success` / `--t-danger` | `#00705f` / `#b3261e` | Đang bán, thành công / xóa, lỗi |

- **[Repo] Saleor:** trạng thái tốt dùng xanh ngọc, trung tính dùng xám, lỗi dùng đỏ (`src/misc.ts`).
- **[Repo] Dawn:** màu đi theo cặp nền/chữ, badge có viền rất nhạt.

## 2. Khoảng cách và bo góc

- **[Repo] Saleor:** cỡ chữ gốc khoảng 13px, thẻ không viền nổi, badge bo tròn 32px và cao 24–32px.
- **[Repo] Dawn:** nội dung căn giữa theo chiều rộng tối đa, nút và ô số lượng cao khoảng 45px.
- **[Chọn]** Bội số của 4px; bo góc 6–8px cho nút và ô nhập, 12px cho khung và hộp thoại, 999px cho badge.
- **[Chọn]** Chữ quản trị 12–14px, trang bán hàng 13–15px, tên sản phẩm 26–38px.

## 3. Danh sách sản phẩm (theo Saleor)

- **Đầu trang:** tiêu đề bên trái; xuất, nhập và nút "Thêm sản phẩm" bên phải.
- **Tab lọc:** Saleor dùng bộ lọc lưu sẵn, có mục "All products". Ở đây là 3 tab: Tất cả, Đang bán, Ngừng bán.
- **Tìm kiếm:** ô tìm kiếm nằm trên bảng, chiếm hết chiều ngang; bộ lọc khác ở hàng dưới.
- **Bảng:** nền phẳng, kẻ ngang mảnh, bấm tên để mở chi tiết, chọn cột hiển thị.
- **Thao tác:** chọn nhiều dòng thì hiện thanh thao tác hàng loạt; mỗi dòng có "Sửa" và menu "⋯".
- **Badge:** viên thuốc nền nhạt, chữ đậm cùng tông.

## 4. Chi tiết sản phẩm và giỏ hàng (theo Dawn)

- **2 cột:** ảnh lớn bên trái, thông tin bên phải và bám theo khi cuộn. Dưới 700px chuyển thành 1 cột.
- **Thứ tự cột thông tin:** đội bóng, tên, giá, kích cỡ, số lượng, nút mua, mô tả.
- **Kích cỡ:** nút dạng viên thuốc; đang chọn thì nền đen, chữ trắng.
- **Nút mua:** một nút đặc, rộng hết cột.
- **Mô tả và thông tin áo:** mục gập/mở, ngăn bằng đường kẻ mảnh.
- **Sau khi thêm vào giỏ:** hiện thông báo tại chỗ kèm liên kết "Xem giỏ hàng".
- **Ngăn giỏ trượt bên phải:** chưa làm. Nếu làm: danh sách ở giữa, tổng tiền và nút đặt hàng cố định ở cuối.

## 5. License

- `saleor-dashboard`: BSD 3-Clause. Được dùng lại code nếu giữ thông báo bản quyền.
- `dawn`: license riêng của Shopify, chỉ cho dùng để làm theme tích hợp với Shopify. **Không chép code vào dự án.**
