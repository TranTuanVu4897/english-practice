# Little English

Ứng dụng luyện từ vựng tiếng Anh cho học sinh tiểu học, chạy trên trình duyệt máy tính, điện thoại và máy tính bảng. Mốc local ngày 22/12/2026 đã tích hợp 190 mục từ/cụm từ và 190 hình từ PDF ôn tập lớp 2, chia thành 15 Unit của Family and Friends 2 và Oxford Discover 2.

## Chạy dự án

Yêu cầu Node.js 22.12+ hoặc 24 LTS.

```powershell
npm.cmd ci
npm.cmd run dev
```

Mở URL Vite hiển thị, mặc định http://127.0.0.1:5173. Kiểm tra và build:

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

Nếu sandbox không cho khởi tạo esbuild, dùng cấu hình kiểm thử riêng:

```powershell
node node_modules/vitest/vitest.mjs run --config tests/vitest.sandbox.config.mts --configLoader native
node --test --test-isolation=none tests/domain.native.test.mjs
```

## Chức năng hiện có

- Flashcard hình/chữ, nghĩa, trường IPA UK/US và phát âm qua giọng tương ứng trên thiết bị hoặc URL audio phụ huynh cung cấp.
- Nhìn hình nhập chữ với 5 mức khó; ghi nhận lần đầu, gợi ý và lần thử lại. Độ khó và lịch ôn dựa trên kết quả riêng cho nhận diện và viết.
- Ghép từ với hình bằng chạm hoặc bàn phím; tránh đưa từ/đáp án đồng nghĩa trùng nhau trong cùng vòng.
- Xếp chữ thành từ hoặc xếp các khối từ trong cụm dài; mỗi chữ lặp có ô riêng và có thể lấy lại để sửa.
- Lật cặp chữ–hình với 3, 4 hoặc 6 cặp; khóa lượt khi hai thẻ sai, hỗ trợ chạm/nhấp và Enter/Space.
- Nghe chọn hình chỉ mở đáp án khi phát âm xong; Bingo có chế độ nghe hoặc nhìn chữ, bảng 2×2/3×3 và thắng theo hàng/cột/chéo.
- Phân loại vào giỏ theo nhãn chủ đề, phụ huynh sửa được nhãn và thêm nhãn riêng. Tìm đồ vật dùng tranh căn phòng riêng với clock, picture, chair, table, lọc đúng bộ từ đang chọn.
- Màn chuẩn bị chọn bộ từ và mức khó, mỗi lượt tối đa 5 câu cho trò theo câu; phần thưởng mầm xanh riêng theo bé và buổi. Kết quả các trò ôn mới chỉ ghi luyện tập, không thay đổi mức tự viết hoặc lịch ôn.
- Nhiều hồ sơ trẻ, tiến độ và báo cáo riêng; lưu workspace bằng IndexedDB. Chỉ xóa bản localStorage cũ sau khi chuyển thành công; báo rõ khi chưa lưu được.
- Thêm/sửa/ẩn từ, course/Unit, xem trước nhập JSON/ZIP và xuất JSON. Ẩn từ giữ lịch sử học.
- Quản lý bộ từ chờ ghi xong trước khi báo thành công; bản xem trước nhập cũ bị từ chối nếu dữ liệu đã thay đổi để tránh ghi đè sửa đổi mới.
- Nhập ZIP chứa hình PNG/JPEG, kiểm tra cấu trúc, đường dẫn và giới hạn dung lượng; nhập lại giữ ID, không nhân đôi và phát hiện xung đột với sửa đổi phụ huynh.
- Giao diện responsive và manifest PWA; chưa có service worker/offline đầy đủ.

Cài mới dùng bộ 190 mục của trường. Với dữ liệu cũ, nút bổ sung bộ trường giữ nguyên từ riêng, chỉnh sửa, từ đã ẩn và tiến độ. Số 190 tính theo từng Unit, có từ lặp giữa các giáo trình.

PDF không cung cấp IPA/audio từng từ: bộ nguồn để trống, giao diện báo “Chưa có IPA”. Giọng đọc thiết bị được ghi rõ nguồn và báo thiếu nếu không có đúng locale UK/US. Chưa có bộ phát âm từ điển được kiểm chứng. Bộ 8 từ demo cũ chỉ phục vụ thử nghiệm trước đây.

## Nội dung PDF và nhập hàng loạt

Xem [quy trình PDF](docs/pdf-vocabulary-workflow.md) và [dữ liệu nguồn, cách tái tạo](docs/source-integration-2026-12-22.md). `tools/pdf_vocab.py` hỗ trợ inspect/render, OCR tùy chọn, crop, validate và package; profile 15 Unit tại `tools/profiles/grade2-term1-2026-2027.json`. PDF mới cùng bố cục vẫn cần đối chiếu hình và duyệt trước khi nhập. OCR Tesseract và personal skill cài trong tài khoản chưa được triển khai trên máy này.

JSON chấp nhận `{items:[...]}` hoặc `{manifest:{schema_version:1,source_document_id:"..."},vocabulary:[...]}`. Dùng external_id ổn định. JSON rời có đường dẫn hình tương đối cần assets được host; dùng ZIP kèm assets để chuyển sang máy khác. Không đưa PDF gốc, dữ liệu học cá nhân hoặc thông tin bí mật vào repo public.

## Supabase pilot

Copy `.env.example` thành `.env.local`, điền `VITE_SUPABASE_URL` và `VITE_SUPABASE_PUBLISHABLE_KEY`. Chỉ dùng khóa công khai dành cho client, tuyệt đối không dùng service role/secret trong biến VITE.

Chưa có project đích được chỉ định nên schema chưa áp dụng lên cloud. `supabase/schema.sql` là template lưu bản sao tài khoản phụ huynh với RLS owner_id. Tạo migration bằng Supabase CLI và kiểm thử quyền hai tài khoản trên project development trước khi triển khai.

Góc phụ huynh có đăng ký/đăng nhập, tải bản sao và lưu bản sao thủ công. Không tự đẩy dữ liệu local vào tài khoản vừa đăng nhập. Đăng xuất đưa workspace trên thiết bị về bộ mặc định. Pilot lưu snapshot JSON, chưa hợp nhất cập nhật đồng thời và chưa có learner token riêng, chấm điểm server hoặc backend event chuẩn hóa. RLS mới review tĩnh, chưa kiểm thử live. Chưa phù hợp để public nhiều gia đình hoặc dùng trên thiết bị trẻ không được tin cậy.

## Triển khai và kiểm chứng

Vercel: framework Vite, build `npm run build`, output `dist`; `vercel.json` có SPA routing. GitHub Actions chạy kiểm tra web và converter. Chưa có remote GitHub hoặc deploy public.

Kế hoạch ban đầu đề xuất Next.js. Mốc hiện tại dùng Vite + React + TypeScript vì lúc khởi tạo Next.js không có sẵn và registry bị chặn. Logic domain tách riêng để tích hợp server/API sau. Supabase Auth/backup dùng thư viện thật khi cấu hình, không giả lập thành công.

Xem [QA-report.md](QA-report.md) và [bốn trò bổ sung](docs/game-modes-2026-12-23.md) cho phạm vi kiểm chứng. Bản chín trò đã build thành công và đạt 187 ca Vitest (gồm gói PDF thực khi đặt QA_SOURCE_PACKAGE/QA_SOURCE_ZIP); 20 ca Python của mốc converter trước đã đạt. Các trò mới đã được thử thủ công trong trình duyệt, kể cả giọng US, thiếu giọng UK, ảnh lỗi, nhãn còn sau tải lại và bản nhập cũ không ghi đè thay đổi mới. Chưa thử trên điện thoại/máy tính bảng vật lý hoặc xác nhận chất lượng ngữ âm. Script browser smoke của mốc năm trò được giữ lại, đã kiểm tra cú pháp, chưa thực thi bộ tự động mới.

`public/vendor/jszip-3.10.1.min.js` là browser build upstream kèm LICENSE. `npm run lint` hiện chỉ là kiểm tra TypeScript, chưa có bộ ESLint riêng.
