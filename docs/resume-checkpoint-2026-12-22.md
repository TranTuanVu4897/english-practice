# Tiếp tục nhập nguồn PDF — 22/12/2026

> ĐÃ GIẢI QUYẾT: các trở ngại thực thi nêu bên dưới đã được gỡ. PDF đã chuyển thành 190 mục và 190 hình; xem source-integration-2026-12-22.md và QA-report.md cho trạng thái mới. Ghi chú dưới đây được giữ làm lịch sử khôi phục.

Nguồn mới đã được xác nhận bằng Library read: `libfile_f850fff22bd081918783d1aa0f4aed07`, backing file `file_000000001ff08211a96fa0ba97aad8d7`, 19 trang, 3.904.944 bytes. Cùng tên tài liệu trước; dùng source_document_id ổn định `grade2-term1-2026-2027`, không dùng Library ID làm định danh từng từ.

## Đã ghi vào dự án trong lượt này

- `content/source-reference.json`: nguồn, phạm vi trang và trạng thái chưa trích xuất.
- `tools/profiles/grade2-term1-2026-2027.json`: 2 giáo trình, 15 Unit, số trang PDF bắt đầu bằng 1 và ID Unit không trùng giữa giáo trình.
- `tools/pdf_vocab.py`: nhận `--profile` để chọn trang mục tiêu, kiểm tra số trang và giữ hướng dẫn giáo trình trong inspection report. Profile không tự duyệt chữ/hình.
- `tests/archive.test.ts`: agent TEST bổ sung fixture ZIP cho preflight; chưa chạy trong lượt này.

## Khi thực thi hoạt động trở lại

```powershell
python tools/pdf_vocab.py inspect source.pdf --document-id grade2-term1-2026-2027 --profile tools/profiles/grade2-term1-2026-2027.json --out .scratch/pdf-work
# Thêm --ocr khi Tesseract đã cài; dùng Python runtime có đủ requirements-pdf.txt.
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vitest/vitest.mjs run tests/domain.test.ts tests/archive.test.ts --config tests/vitest.sandbox.config.mts --configLoader native
python -m unittest discover -s tests -p 'test_pdf*.py' -v
```

Sau render: đối chiếu toàn bộ vùng WORDS, điền reviewed.json, crop hình không lộ nhãn, validate và package. Chưa có danh sách từ được duyệt hoặc ảnh cắt từ nguồn mới. Không thay bộ demo bằng từ suy đoán. IPA/audio không được xem là có trong nguồn chỉ vì đã OCR được chữ.

## Giới hạn hiện tại

Lệnh exec bị chặn trước khi tạo process: `managed networking requires the elevated Windows sandbox backend`. Apply_patch vẫn ghi tệp được. Library đọc được text nguồn nhưng các nhãn từ trong ảnh chưa trích được; việc prepare_materialize chỉ trả thông tin chuyển giao, chưa có bytes local được xác minh. Không gọi đó là tải PDF thành công.

Các kết quả 40 bài Vitest domain, 10 bài Node regression, 15 bài Python và kiểm tra giao diện ở lượt trước không chứng minh các thay đổi mới đã qua test. Phải chạy lại khi môi trường ổn định. Bản archive preflight mới và profile mới chưa được xác nhận bằng thực thi.

Lưu ý kiểm tra tiếp: IPA UK trống cần cùng fallback “Chưa có IPA” như US; chỉ sửa sau khi đọc được đoạn mã hiện tại. File script npm test:e2e trước đây có thể vẫn trỏ tới cấu hình Playwright chưa tồn tại; đối chiếu package.json với tests/browser-smoke.mjs trước khi sửa.
