# Design brief 12SPORT

Áp dụng cho cả cửa hàng và trang quản trị. Giá trị màu, cỡ chữ, bo góc, đổ bóng nằm ở một nơi duy nhất: `frontend/src/styles/theme.css`. Component dùng chung nằm trong `frontend/src/components/ui/`.

## 1. Ý tưởng

Tối giản kiểu trang báo: chữ lớn căn trái, nhiều khoảng trắng, đường kẻ mảnh thay cho khung và bóng. Ảnh áo là thứ duy nhất có màu mạnh trên trang.

Tên 12SPORT gợi tới người hâm mộ, "cầu thủ thứ 12". Lời viết trên trang chủ và hình áo số 12 (dùng khi sản phẩm chưa có ảnh) đi từ ý này.

Không dùng logo, ảnh, chữ hay mã của thương hiệu khác.

## 2. Màu

| Vai trò | Biến | Mã | Dùng cho |
|---|---|---|---|
| Nền | `background` | `#ffffff` | Nền mọi trang |
| Nền phụ | `muted` | `#f3f5f1` | Khung ảnh, ô tóm tắt tiền, đầu bảng |
| Nền khi rê chuột | `accent` | `#e9ede7` | Mục menu, hàng đang chọn |
| Chữ chính | `foreground` | `#17201b` | Chữ, nút chính, vòng focus |
| Chữ phụ | `muted-foreground` | `#59635c` | Ghi chú, nhãn phụ |
| Màu nhấn | `brand` | `#0b7a41` | Số 12 trong logo, mục đang xem, chấm báo chưa đọc, cột biểu đồ |
| Đường kẻ | `border` | `#dde2db` | Kẻ ngang, viền khung |
| Viền ô nhập | `input` | `#7f8981` | Viền ô nhập và nút viền |

- Màu nhấn là xanh sân cỏ, không phải đỏ như bản cũ, vì đỏ dành riêng cho lỗi và thao tác xóa.
- Mỗi màn hình chỉ có một nút nền đậm. Màu nhấn không dùng làm nền nút.
- Trạng thái dùng bốn màu: xanh (tốt), vàng nâu (cần chú ý), đỏ (lỗi, hủy), xanh dương (đang chạy). Luôn có chữ đi kèm.
- Tương phản chữ và nền từ 4.5:1 trở lên, viền ô nhập từ 3:1.

## 3. Chữ

- Font hệ thống: Segoe UI trên Windows, San Francisco trên máy Apple, Roboto trên Android. Đủ dấu tiếng Việt, không phải tải thêm file.
- Thang cỡ chữ (px, cỡ/chiều cao dòng): 12/16, 14/20, 16/24, 18/28, 22/30, 28/36, 36/44, 48/56, 64/72. Không dùng cỡ khác.
- Hai độ đậm: 400 cho nội dung, 600 cho tiêu đề, giá và nút. Từ 28px trở lên thu khoảng cách chữ 0.02em.
- Viết hoa chữ đầu câu. Không viết hoa cả dòng, vì dấu tiếng Việt khó đọc khi viết hoa.
- Cột số căn phải và dùng chữ số đều nhau.
- Đoạn văn rộng tối đa 65 ký tự.

## 4. Khoảng cách

- Bội số của 4px: 4, 8, 12, 16, 24, 32, 48, 64, 96.
- Trong một nhóm 8 đến 16, giữa các nhóm 24 đến 32, giữa các phần của trang 64 đến 96.

## 5. Bo góc và đổ bóng

- Ảnh, khung, bảng: góc vuông. Nút, ô nhập, menu, hộp thoại: 2px. Hình tròn chỉ dùng cho chấm trạng thái và số đếm.
- Phần nằm trên trang không có bóng. Chỉ lớp nổi (menu, hộp thoại, thông báo) có một kiểu bóng `shadow-float`.

## 6. Quy định riêng cho cửa hàng

- Rộng tối đa 1440px, lề 16px (điện thoại), 32px (máy tính bảng), 48px (máy tính).
- Chữ nội dung 16px. Tiêu đề trang 36 đến 64px. Nút và ô nhập cao 48px.
- Lưới sản phẩm: 2 cột trên điện thoại, 3 cột từ 768px, 4 cột từ 1024px. Ảnh tỉ lệ 4:5.
- Thẻ sản phẩm gồm ảnh, tên, đội và giá. Không viền, không nút trên thẻ.
- Trang sản phẩm: ảnh bên trái, thông tin bên phải và bám theo khi cuộn.
- Menu dùng chữ thay cho biểu tượng khi đủ chỗ.

## 7. Quy định riêng cho admin

- Dùng hết chiều rộng màn hình, lề 16px hoặc 32px. Menu bên trái rộng 224px, thu gọn còn 64px.
- Chữ nội dung 14px, tiêu đề trang 28px. Nút và ô nhập cao 40px, trong hàng của bảng cao 32px.
- Thứ tự một trang danh sách: tiêu đề và nút chính, bộ lọc, bảng, phân trang.
- Bảng chỉ có đường kẻ ngang. Bảng rộng thì tự cuộn ngang trong khung, cột thao tác luôn nhìn thấy.
- Xem và sửa một bản ghi mở trong hộp thoại hoặc ngăn bên phải, không rời danh sách.

## 8. Component và trạng thái

| Nhóm | File |
|---|---|
| Nút, liên kết | `button`, `text-link` |
| Ô nhập | `field`, `input`, `textarea`, `native-select`, `checkbox`, `choice`, `quantity-stepper` |
| Thẻ, bảng | `card`, `table`, `definition-list`, `tab-bar`, `pager`, `badge`, `price` |
| Lớp nổi | `dialog`, `confirm-dialog`, `sheet`, `dropdown-menu`, `tooltip` |
| Thông báo và trạng thái | `alert`, `sonner`, `empty-state`, `error-state`, `skeleton` |

- Trang không tự viết CSS riêng cho nút, ô nhập, bảng hay hộp thoại.
- Mỗi chỗ tải dữ liệu có đủ ba trạng thái: đang tải (khung xương), trống (một câu và một việc làm tiếp), lỗi (nói cái gì hỏng và nút thử lại).
- Thao tác thành công báo ở góc màn hình. Lỗi hiện ngay cạnh chỗ gây lỗi.
- Xóa và thao tác không hoàn tác được phải hỏi lại, nút xác nhận ghi đúng việc sẽ làm.

## 9. Dùng được cho mọi người

- Mọi việc làm được bằng bàn phím. Vòng focus dày 2px, màu chữ chính.
- Mỗi ô nhập có nhãn, lỗi được nối với ô nhập.
- Vùng bấm tối thiểu 40px, trên điện thoại ở cửa hàng tối thiểu 44px.
- Người dùng tắt hiệu ứng chuyển động trong máy thì trang không chuyển động.
