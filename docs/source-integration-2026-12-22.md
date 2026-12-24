# Bộ từ PDF và trạng thái MVP — 22/12/2026

> Cập nhật sau đợt UX: ứng dụng hiện có năm trò (thêm xếp chữ và lật cặp), màn chuẩn bị trước lượt chơi và phần thưởng mầm xanh. 122 ca Vitest và build đạt; đã kiểm tra thủ công trình duyệt. Xem [kế hoạch đã triển khai](ke-hoach-tro-choi-than-thien-tre-em.md) và [QA-report.md](../QA-report.md) cho trạng thái mới; phần ba chế độ bên dưới mô tả mốc trước đợt nâng cấp này.

Môi trường chạy lệnh đã hoạt động lại. Đã tải PDF mới đúng Library ID `libfile_f850fff22bd081918783d1aa0f4aed07`, xác minh metadata và render các trang 3–5, 12–16.

## Nội dung đã nhập

| Giáo trình | Mục từ theo Unit | Tổng |
|---|---|---:|
| Family and Friends 2 | 11, 11, 10, 6, 11, 10, 11 | 70 |
| Oxford Discover 2 | 15, 15, 15, 15, 15, 15, 15, 15 | 120 |

Tổng 190 mục từ/cụm từ theo 15 Unit. Một nhãn có thể có mặt trong nhiều Unit; số này không phải 190 từ khác nhau tuyệt đối. Từng mục có ID nguồn ổn định, trang nguồn và tọa độ crop. Hai giáo trình có Unit cùng số nhưng course_id/unit_id riêng.

190 ảnh đã được đối chiếu trực quan trên 5 contact sheet. Phần nhãn đáp án ngoài ảnh đã được bỏ; các sơ đồ cơ thể được cắt cận cảnh đúng vùng chỉ dẫn. Ảnh e-mail đã bỏ phần thanh công cụ có chữ đáp án. Một số hình gốc như báo và thiệp có chữ nội tại của vật thể. Không có hình tổng hợp thay ảnh nguồn.

Nghĩa tiếng Việt là phần dịch bổ sung, có provenance riêng. PDF không cung cấp IPA/audio từng từ: tất cả IPA giữ null; giao diện báo thiếu. Giọng thiết bị được ghi là fallback, không phải audio từ điển đã duyệt.

## Tệp và cách tái tạo

- `content/grade2-term1-2026-2027/reviewed.json`: dữ liệu và tọa độ đã duyệt.
- `content/grade2-term1-2026-2027/import.json`: hợp đồng gói ZIP với đường dẫn assets tương đối.
- `public/data/grade2-term1-2026-2027.json`: web seed.
- `public/images/source/grade2-term1-2026-2027/`: 190 JPEG, tổng khoảng 2,6 MB.
- `coverage.json`, `review.csv`: đối chiếu độ phủ.

```powershell
python tools/pdf_vocab.py inspect source.pdf --document-id grade2-term1-2026-2027 --profile tools/profiles/grade2-term1-2026-2027.json --out .scratch/pdf-work
Copy-Item content/grade2-term1-2026-2027/reviewed.json .scratch/pdf-work/reviewed.json
python tools/pdf_vocab.py crop .scratch/pdf-work/reviewed.json --work .scratch/pdf-work
python tools/optimize_pdf_assets.py .scratch/pdf-work/reviewed.json --work .scratch/pdf-work
python tools/pdf_vocab.py validate .scratch/pdf-work/reviewed.json --assets .scratch/pdf-work --require-images
python tools/pdf_vocab.py package .scratch/pdf-work/reviewed.json --work .scratch/pdf-work --out .scratch/import-package
```

Đối chiếu `source_sha256` trước khi tái dùng tọa độ. Nếu PDF đổi bố cục, phải render và duyệt crop lại. Lần chuyển đổi này dùng đọc/đối chiếu hình trực quan; không ghi nhận là đã chạy Tesseract.

## Ứng dụng

MVP có 3 chế độ học, 5 mức nhập chữ, nhiều hồ sơ, CRUD, JSON/ZIP, lịch ôn và tiến độ riêng theo kỹ năng. Cài mới dùng 190 mục từ nguồn. Nút bổ sung bộ trường cho dữ liệu cũ giữ chỉnh sửa, trạng thái ẩn và tiến độ. Đã chuyển phần lưu workspace sang IndexedDB để gói nhiều hình không bị giới hạn localStorage; dữ liệu cũ chỉ xóa sau khi chuyển thành công, các lần lưu được xếp thứ tự và giao diện báo đúng trạng thái.

Kiểm tra mới nhất nằm trong QA-report.md. Build Vite bình thường đã chạy được. Browser E2E còn bị lỗi profile/transport trên máy; không coi các kịch bản chưa chạy là đã đạt.

## Phần chưa hoàn thành của kế hoạch đầy đủ

Kiểm tra cuối: 87 ca Vitest, 20 ca Python, TypeScript và build production đạt. Preview local chạy tại http://127.0.0.1:5173. Chưa tạo được commit: `git add` bị từ chối tạo `.git/index.lock` do thư mục Git không có quyền ghi trong môi trường. Mã nguồn vẫn nằm nguyên trong workspace để tiếp tục sau khi quyền này được khôi phục.

Chưa có Supabase project/remote GitHub/Vercel project đích. Backend cloud hiện chỉ là parent snapshot pilot, chưa có schema event chuẩn hóa, chấm điểm server, learner pairing hoặc xử lý cập nhật cạnh tranh nhiều máy. RLS mới review tĩnh. IPA/audio UK/US có nguồn xác nhận, PWA/thiết bị thật, offline đầy đủ và personal skill cài trong tài khoản vẫn thuộc bước tiếp theo. PDF gốc, thông tin chuyển giao và dữ liệu học riêng không được đưa vào Git.
