# STYLE NOTES – 12SPORT v2

Mô tả phong cách bằng lời, dùng chung cho cả phương án A và B (xem `PROJECT_PROGRESS.md` mục 2.1). Không chứa và không chép code từ dự án khác. Giá trị cụ thể (mã màu, biến CSS) sẽ đặt trong một file theme duy nhất ở Giai đoạn 3.

## 1. Tinh thần chung

- Sáng, phẳng, ít chi tiết trang trí. Ảnh áo là phần nổi bật nhất, giao diện lùi về sau.
- Mỗi màn hình có một hành động chính, nhìn vào là thấy ngay.
- Trang khách thoáng, chữ lớn hơn; trang quản trị gọn, nhiều dữ liệu trên một màn hình.

## 2. Bố cục

- **Cửa hàng:** nội dung căn giữa, có chiều rộng tối đa. Header gồm logo, tìm kiếm, danh mục, giỏ, tài khoản; trên điện thoại thu vào menu.
- **Chi tiết sản phẩm:** ảnh bên trái, thông tin và nút mua bên phải; điện thoại xếp thành một cột.
- **Giỏ và thanh toán:** nội dung bên trái, tóm tắt tiền bên phải và bám theo khi cuộn.
- **Quản trị:** thanh bên thu gọn được, thanh trên có đường dẫn và chuông thông báo. Bảng nằm trong khung, bộ lọc ở trên, phân trang ở dưới.
- Kiểm tra ở ba bề rộng: 375px, 768px, 1280px. Trang không cuộn ngang; bảng rộng thì tự cuộn trong khung.

## 3. Màu

- Nền trắng, vùng phụ xám rất nhạt, chữ gần đen, chữ phụ xám đậm, đường kẻ xám nhạt.
- **Một màu nhấn duy nhất:** đỏ 12SPORT, dùng cho logo, mục đang chọn và điểm cần chú ý. Không tô mảng lớn.
- Nút chính nền gần đen, chữ trắng. Nút phụ nền trắng có viền. Nút xóa dùng tông đỏ của trạng thái lỗi.
- Màu trạng thái chỉ dùng cho trạng thái: xanh là tốt, vàng là chờ, xám là ngừng, đỏ là lỗi. Luôn kèm chữ, không chỉ dựa vào màu.
- Tương phản chữ và nền đạt mức AA.

## 4. Chữ, khoảng cách, bo góc

- Font Inter hoặc font hệ thống, hiển thị đủ dấu tiếng Việt. Tiêu đề chừa đủ chiều cao dòng để dấu không đè nhau.
- Thang cỡ chữ cố định, không đặt cỡ lẻ theo từng trang. Hạn chế viết hoa toàn bộ.
- Khoảng cách theo bội số của 4px. Các khối trong một nhóm gần nhau hơn các nhóm khác nhau.
- Khung, thẻ và hộp thoại bo 12px; nút và ô nhập bo nhỏ hơn; nhãn trạng thái bo tròn hẳn.
- Bóng đổ rất nhẹ, chỉ dùng cho phần nổi như menu và hộp thoại; thẻ thường dùng viền mảnh.

## 5. Trạng thái

- **Đang tải:** khung xám mờ đúng hình dạng nội dung sắp hiện, không làm nhảy bố cục. Nút đang gửi bị khóa và đổi chữ.
- **Trống:** một câu nói rõ vì sao trống và một nút đi tiếp, ví dụ "Xóa bộ lọc" hoặc "Xem cửa hàng".
- **Lỗi:** nói điều gì hỏng và cách xử lý, có nút thử lại, giữ nguyên dữ liệu đã nhập. Lỗi ô nhập hiện ngay dưới ô đó.
- **Thành công:** thông báo ngắn ở góc, tự ẩn; việc quan trọng như đặt hàng có trang kết quả riêng.
- **Hết hàng:** vẫn thấy sản phẩm hoặc size nhưng không bấm được, có chữ "Hết hàng". Sắp hết ghi "Chỉ còn N".
- **Xóa hoặc hủy:** luôn có hộp thoại xác nhận nêu rõ đối tượng bị tác động.

## 6. Dùng bằng bàn phím và trình đọc màn hình

- Viền focus nhìn rõ, thứ tự Tab hợp lý, Esc đóng hộp thoại và trả focus về nút đã mở.
- Mọi ô nhập có nhãn; nút chỉ có biểu tượng phải có tên đọc được.
