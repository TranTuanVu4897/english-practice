# Bốn chế độ chơi bổ sung — 23/12/2026

Ứng dụng có chín chế độ. Đợt này thêm nghe chọn hình, Bingo, phân loại và tìm đồ vật; giữ bộ từ và tiến độ cũ.

## Cách chơi và dữ liệu

| Chế độ | Hành vi | Điều kiện |
|---|---|---|
| Nghe và chọn hình | Chọn UK/US, bấm loa, nghe hết rồi chọn hình; được nghe lại và thử lại | Audio phụ huynh hoặc giọng đúng locale trên thiết bị; ít nhất hai hình khác nhau |
| Bingo từ vựng | Bảng 2×2 hoặc 3×3; nghe hoặc chọn rõ chế độ nhìn chữ; đánh dấu đúng một lượt gọi; thắng theo hàng, cột hoặc chéo | Tối thiểu bốn từ/hình khác nhau; không đánh dấu lặp, không tự chuyển khi chưa trả lời đúng |
| Phân loại vào giỏ | Chọn một nhóm được chấp nhận cho từ/hình | Dùng nhãn cụ thể trong `game-content.ts` hoặc `categories` do phụ huynh nhập; không suy từ course/Unit |
| Tìm đồ vật trong tranh | Đọc yêu cầu rồi chạm đồ vật, hoặc dùng Tab và Enter/Space | Một tranh căn phòng có clock, picture, chair, table; chỉ gọi các từ thuộc bộ đang chọn, bỏ từ đã ẩn |

Nhãn mặc định gồm school, home, food, animals, transport, body, feelings và activities. Phụ huynh sửa nhãn trong form từ vựng; hỗ trợ nhiều nhãn và nhãn riêng. Danh sách trống tường minh bỏ nhãn mặc định. Không phải cả 190 mục đều đã có nhãn; từ chưa có nhãn không được đưa vào phân loại.

Tranh `public/images/scenes/cozy-room.png` được tạo riêng cho ứng dụng, đã đối chiếu bốn đồ vật và các vùng chạm; không phải ảnh trích từ PDF trường. Vùng chạm dùng tọa độ phần trăm, giữ vị trí khi đổi kích thước. Bộ tranh hiện chỉ có một cảnh, có thể bổ sung cảnh khác sau.

## Ghi kết quả và phần thưởng

Bốn chế độ ghi loại trò, cách trả lời, số lựa chọn, lần thử và `practice: true`. Chúng không đổi mức tự viết hoặc lịch ôn của hai kỹ năng cũ. Phần thưởng vẫn chỉ ghi một lần cho mỗi bé/buổi; metadata mới đọc được qua lưu thiết bị và kiểm tra snapshot.

Giọng đọc đã chọn được giữ trong một lượt nghe. Đáp án chỉ mở sau sự kiện kết thúc phát âm, không dựa vào việc gọi `play()` thành công. Replay, đổi từ/giọng hoặc rời màn hình hủy lượt phát cũ; callback cũ không mở đáp án mới. Thiếu giọng, phát lỗi hoặc hết thời gian chờ không ghi sai hay trao thưởng. Bingo nhìn chữ là chế độ tường minh, ghi riêng với Bingo nghe.

Nghe chọn hình và Bingo chờ đủ hình tải xong. Hình lỗi khóa câu và hướng dẫn chọn trò khác. Tìm đồ vật cũng chờ tranh tải xong. Chưa có bộ audio từ điển UK/US được xác nhận; giọng thiết bị không được coi là thay thế cho bộ phiên âm chuẩn còn thiếu.

## Bảo toàn dữ liệu khi quản lý từ

Thêm/sửa/ẩn từ và nhập bộ từ chờ giao dịch IndexedDB hoàn tất trước khi báo thành công. Trong lúc ghi, giao diện được khóa thao tác; cập nhật bộ từ giữ các trường workspace hiện hành. Bản xem trước nhập gắn với bộ từ lúc đọc file; nếu dữ liệu thay đổi trước xác nhận thì yêu cầu chọn file lại, không dùng bản xem trước cũ để ghi đè. Kết quả đọc file cũ hơn cũng không thay thế kết quả mới hơn.

Chữ ký nội dung giữ nguyên tám trường cũ khi chưa có `categories`, tránh phát sinh xung đột giả khi nhập lại dữ liệu từ phiên bản trước. Nhãn được khai báo tường minh được bảo toàn qua JSON và snapshot.

## Kiểm chứng

187 ca Vitest, gồm kiểm tra gói PDF thật, đã đạt sau tích hợp. Các ca mới kiểm tra Bingo, nhãn và snapshot, hình học vùng chạm, tách kết quả luyện tập, và bộ điều khiển phát âm với môi trường giả lập. Đây không phải kiểm chứng chất lượng ngữ âm.

Đã thử thủ công qua trình duyệt trên origin riêng: phân loại năm câu, thắng Bingo, tìm hai đồ vật của Unit 1, chọn giọng Mỹ và chỉ mở đáp án sau khi đọc xong, thiếu giọng UK khóa đáp án, giữ lựa chọn US sang câu tiếp theo, nhãn còn sau tải lại và ảnh lỗi vẫn khóa đáp án sau phát âm. Tranh không cuộn ngang tại các kích thước điện thoại/máy tính bảng/laptop đã thử; các vùng chạm trên màn 360 px lớn hơn 48 px.

Chưa kiểm tra trên thiết bị iOS/Android vật lý hoặc đánh giá mức độ dễ chơi với trẻ. Supabase trực tiếp và triển khai public vẫn là phần riêng. Báo cáo đầy đủ tại [QA-report.md](../QA-report.md).
