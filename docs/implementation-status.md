# Trạng thái triển khai — 21/12/2026

> Cập nhật 22/12/2026: môi trường đã chạy lại, bộ PDF 190 mục/190 hình/15 Unit đã được chuyển đổi và tích hợp. Phần lưu thiết bị đã chuyển sang IndexedDB. Xem trạng thái mới tại [source-integration-2026-12-22.md](source-integration-2026-12-22.md) và QA-report.md. Các mô tả lỗi kết nối trong ghi chú dưới đây là lịch sử của mốc trước.

## Phân công

- Agent DEV: giao diện, domain logic, persistence, tích hợp Supabase và cấu hình chạy.
- Agent TEST: kiểm thử độc lập, báo lỗi, kiểm tra hồi quy và báo cáo QA.
- Điều phối: công cụ PDF, hợp đồng nhập liệu, CI, tài liệu triển khai và tích hợp.

## Mốc đầu tiên

Mục tiêu là bản ứng dụng local có thể dùng thử toàn bộ luồng: hồ sơ trẻ, ba chế độ học, quản lý từ, nhập dữ liệu và xem tiến độ. React + TypeScript + Vite thay Next.js trong mốc này vì npm registry bị chặn và Next.js không có trong cache. Không ghi nhận việc đổi công nghệ này như hoàn thành toàn bộ bản kế hoạch.

## Công cụ PDF

Đã có CLI inspect/render, OCR ứng viên qua Tesseract tùy chọn, review bằng JSON, crop, validate và export gói. Bộ kiểm thử độc lập gồm 15 ca đã chạy thành công, trong đó có PDF thật được tạo làm fixture để render/crop/package. OCR engine chưa có trên máy nên nhánh OCR chưa được kiểm tra với Tesseract thật.

PDF do người dùng cung cấp: đã xác định cấu trúc qua Library nhưng tải bytes local lỗi kết nối. Chưa chuyển được tài liệu này thành bộ từ đã duyệt. Dữ liệu demo không được coi là từ vựng của trường. Tài liệu quy trình hiện ở docs/pdf-vocabulary-workflow.md; personal skill chưa được cài đặt.

## Các phần còn cần môi trường hoặc giai đoạn tiếp theo

- Chọn Supabase project: connector hiện trả danh sách rỗng. Không dùng project Quizlearn của công việc khác làm đích.
- Cung cấp repo GitHub và Vercel project đích để publish. Chưa push/deploy ra ngoài.
- Kiểm thử RLS thực với hai tài khoản sau khi có Supabase test target; static SQL review chưa đủ để xác nhận.
- Backend chuẩn hóa event/skill/session, server grading và learner pairing bảo đảm quyền riêng như plan. Parent snapshot sync, nếu bật trong mốc đầu, là chức năng thử nghiệm và không hỗ trợ cập nhật cạnh tranh nhiều máy.
- Thuật toán chọn bài đúng tỷ lệ 60/25/15, rollback import theo job và content revision hoàn chỉnh; ghi rõ phần nào mới ở mức cơ bản trong QA.
- Âm thanh UK/US được cấp phép/duyệt, IPA kiểm chứng, đối chiếu đầy đủ bộ PDF.
- Cài PWA và thử cảm ứng/âm thanh trên iOS/Android thật; offline và hàng đợi đồng bộ hoàn chỉnh.

Kết quả kiểm thử ứng dụng và giới hạn đã phát hiện được cập nhật độc lập trong QA-report.md. Không đưa PDF, tệp chuyển giao, secrets hoặc dữ liệu học riêng vào Git.
