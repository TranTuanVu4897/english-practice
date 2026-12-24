# Chuyển PDF thành bộ từ vựng

Công cụ `tools/pdf_vocab.py` chạy local và không gửi tài liệu ra dịch vụ ngoài. Cần Python cùng thư viện trong `tools/requirements-pdf.txt`. OCR tùy chọn cần Tesseract có ngôn ngữ `eng` trên PATH. Công cụ không tự nhận kết quả OCR là nội dung đã duyệt.

## Thực hiện

```powershell
python -m pip install -r tools/requirements-pdf.txt
python tools/pdf_vocab.py inspect source.pdf --document-id grade2-term1-2026 --pages 3-5,12-16 --out .scratch/pdf-work
# Thêm --ocr nếu đã cài Tesseract.
```

Lệnh tạo ảnh trang, text layer, danh sách OCR ứng viên, `inspection.json` và bản nháp `reviewed.json`. Không ghi đè bản review cũ khi render lại. Trang tính từ đầu PDF, bắt đầu bằng 1.

Người duyệt đọc ảnh trang, xác định nhãn và vùng hình; chỉ thêm mục thuộc WORDS. Mỗi mục cần `external_id` ổn định, `term`, `meaning_vi`, `course`, `unit`, `accepted_answers`, `review_status`; thêm `source_page`, `source_bbox` và `image_bbox` khi có. Tọa độ `[left,top,right,bottom]` chuẩn hóa 0–1. Bỏ chữ nhãn khỏi `image_bbox`. Không đoán nội dung ảnh mờ. Đặt `pending` khi chưa chắc; `rejected` khi loại.

```json
{
  "external_id": "ff2-unit1-item001",
  "term": "example",
  "meaning_vi": "ví dụ — thay bằng mục đã đối chiếu PDF",
  "course": "Family and Friends 2",
  "unit": "Unit 1",
  "accepted_answers": [],
  "source_page": 3,
  "source_bbox": [0.1, 0.2, 0.3, 0.25],
  "image_bbox": [0.1, 0.1, 0.3, 0.19],
  "ipa_uk": null,
  "ipa_us": null,
  "review_status": "pending"
}
```

Nghĩa Việt, IPA, audio không có sẵn trong PDF phải ghi nhận là dữ liệu bổ sung có nguồn riêng. Giữ null cho IPA chưa kiểm tra. Không gắn nhãn chuẩn cho giọng đọc máy chưa duyệt.

```powershell
python tools/pdf_vocab.py crop .scratch/pdf-work/reviewed.json --work .scratch/pdf-work
python tools/pdf_vocab.py validate .scratch/pdf-work/reviewed.json --assets .scratch/pdf-work --require-images
python tools/pdf_vocab.py package .scratch/pdf-work/reviewed.json --work .scratch/pdf-work --out .scratch/import-package
```

Đầu ra gồm `import.json` có wrapper `{manifest,vocabulary}`, `manifest.json`, `vocabulary.json`, assets, `review.csv`, `coverage.json`, ZIP. Gói chỉ chứa mục approved. Báo cáo ghi riêng pending/rejected, trang chưa có mục, số Unit; không tuyên bố trích xuất đủ chỉ vì có một mục trên mỗi trang.

`source_document_id` đại diện tài liệu qua các phiên bản; `external_id` đại diện từng mục, không dùng term làm ID. Đổi `package_id` khi tạo phiên bản mới. Khi PDF thay đổi, so sánh với nguồn cũ để giữ ID phù hợp, không phát sinh ID ngẫu nhiên cho mọi dòng.

Website MVP nhận `import.json`; ảnh relative đi kèm được giữ làm tham chiếu chờ ghép ảnh. Hãy đưa ảnh vào kho media và cập nhật qua CRUD trước khi sử dụng cho bài nhìn hình nếu bản web chưa hỗ trợ nhập ZIP. Không biến đường dẫn local thành URL public tự động.

## Trạng thái nguồn hiện tại

**Cập nhật 22/12/2026:** đã tải và chuyển nguồn thành 190 mục từ/cụm từ, 190 hình, đủ 15 Unit. Xem `content/grade2-term1-2026-2027/` và `docs/source-integration-2026-12-22.md`. Các lỗi tải nêu trong đoạn lịch sử dưới đây đã được xử lý. Gói ZIP ảnh hiện đã được ứng dụng hỗ trợ; không cần ghép từng ảnh thủ công.

PDF đính kèm đã đọc cấu trúc 19 trang qua Library; tải bytes về workspace gặp lỗi kết nối. Chưa thực hiện OCR/cắt hình hoặc xác nhận bộ từ của PDF đó. Dữ liệu demo trong app là nội dung minh họa riêng, không phải bộ từ đã trích từ trường.

Các trang mục tiêu: Family and Friends 2 tại trang 3–5 (7 Unit), Oxford Discover 2 tại trang 12–16 (8 Unit). Khi có file local, chạy quy trình trên và đối chiếu trực quan toàn bộ mục trước khi nhập.
