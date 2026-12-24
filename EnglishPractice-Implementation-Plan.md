# EnglishPractice — Kế hoạch triển khai

Ngày lập: 21/12/2026. Trạng thái: thiết kế đề xuất, chưa triển khai website hoặc cài đặt skill.

## 1. Mục tiêu và các giả định

Xây dựng ứng dụng luyện từ vựng tiếng Anh cho học sinh tiểu học, có ba chế độ bắt buộc: flashcard, nhìn hình nhập từ, nối từ với hình. Phụ huynh quản lý nội dung và xem tiến độ riêng của từng bé. Hệ thống điều chỉnh bài học theo khả năng nhớ, đặc biệt phân biệt nhận diện từ và viết đúng từ.

Chọn PWA responsive làm phiên bản đầu: dùng qua trình duyệt trên Windows/macOS, Android, iPhone/iPad, và cài lên màn hình chính khi thiết bị hỗ trợ. Đây là web dùng chung mã nguồn; khả năng cài đặt và hoạt động nền phải kiểm tra trên từng nền tảng. Ứng dụng native trên cửa hàng ứng dụng là hướng mở rộng, chưa thuộc MVP.

Giả định ban đầu: nhiều gia đình, mỗi gia đình có một phụ huynh quản lý và nhiều hồ sơ trẻ; nội dung riêng tư mặc định; giao diện hướng dẫn bằng tiếng Việt, nội dung học bằng tiếng Anh. Chia sẻ giáo trình giữa gia đình là tính năng bổ sung sau. Mỗi buổi mặc định 6–8 từ, khoảng 5–10 phút, phụ huynh có thể đổi. Đây là cấu hình sản phẩm ban đầu, cần điều chỉnh qua sử dụng thực tế.

## 2. Dữ liệu trong PDF hiện tại

Nguồn: KHỐI 2A1.A2 - NỘI DUNG ÔN TẬP CUỐI HỌC KỲ 1 - 2026-2027.pdf, 19 trang. Đã đọc nội dung trích xuất và xác định cấu trúc tài liệu. Chưa hoàn thành OCR và kiểm đếm từng mục từ.

| Giáo trình | Phạm vi từ vựng | Cấu trúc |
|---|---|---|
| Family and Friends 2 | Trang PDF 3–5 | Unit 1–7 |
| Oxford Discover 2 | Trang PDF 12–16 | Unit 1–8 |
| Phần khác | Ngoài các trang trên | Lịch thi, cấu trúc câu, phonics, giao tiếp, ngữ pháp |

Số trang tính từ đầu file, bắt đầu bằng 1. Mục WORDS chủ yếu nằm trong ảnh: chỉ trích text sẽ thiếu phần quan trọng. Chỉ nhập WORDS trong đợt đầu; không tự động biến lịch thi, câu ví dụ và bảng ngữ pháp thành từ vựng. Thiết kế cho phép bổ sung phonics/cấu trúc câu sau.

Hai giáo trình đều có Unit 1: phải gắn Unit với giáo trình, không dùng số Unit làm khóa duy nhất. Hỗ trợ cả từ đơn, cụm từ, danh từ số nhiều, động từ và nghĩa khác nhau của cùng một từ. Chưa chốt tổng số từ trước khi kiểm tra trực quan từng trang.

## 3. Trải nghiệm học

### Flashcard

- Chọn học theo hình trước hoặc chữ trước. Mặt còn lại chứa đáp án, nghĩa tiếng Việt, hình, IPA và nút nghe theo giọng đã chọn.
- Hiện rõ hai lựa chọn UK/en-GB và US/en-US. Có thể đổi mặc định cho từng bé; kiểm tra IPA và audio khớp nhau.
- Các nút “Chưa nhớ”, “Cần gợi ý”, “Đã nhớ” giúp quyết định ôn lại. Lật thẻ hoặc bấm “Đã nhớ” chỉ là tín hiệu tự đánh giá, không đủ để xác nhận thành thạo viết.
- Phát âm qua thao tác của người dùng; có nút nghe lại, tốc độ thường/chậm. Không tự động phát chồng nhiều âm thanh.

### Nhìn hình nhập chữ

| Mức | Ví dụ minh họa với apple | Cách hỗ trợ |
|---|---|---|
| 1 | a p p _ e | Thiếu một chữ, có bàn phím chữ cái |
| 2 | a _ p _ e | Thiếu nhiều chữ, có số ô cố định |
| 3 | a _ _ _ _ | Chỉ cho chữ đầu và số ô |
| 4 | _ _ _ _ _ | Nhập nguyên từ, có số ô |
| 5 | Ô nhập tự do | Nhập nguyên từ/cụm từ, không cho độ dài |

Ví dụ trên minh họa cơ chế, không khẳng định apple có trong PDF. Với từ ngắn, gộp các mức tạo cùng một dạng câu hỏi. Với cụm từ, giữ rõ ranh giới từ ở các mức dễ; mức khó có thể bỏ gợi ý này. Chỉ che ký tự chữ cái, không bắt nhập lại dấu cách hoặc dấu nối trong bài điền từng chữ.

So sánh đáp án sau chuẩn hóa Unicode, chữ hoa/thường, khoảng trắng thừa và dấu nháy tương đương. Không tự bỏ số nhiều, đuôi -ed hay -s. Chỉ chấp nhận biến thể UK/US và từ đồng nghĩa nếu nội dung đã khai báo phù hợp với nghĩa/hình. Bàn phím riêng cho trẻ phải tắt gợi ý chính tả/tự sửa khi thiết bị cho phép; không dùng IME tiếng Việt để chấm sai ngoài ý muốn.

Sai thì đánh dấu vị trí cần xem lại, cho thử tiếp rồi xem đáp án. Ghi riêng kết quả lần đầu, số lần thử và gợi ý; không biến việc sửa sau khi đã thấy đáp án thành “nhớ độc lập”. Không phạt bằng giới hạn thời gian mặc định.

### Nối từ với hình

Khởi đầu 3 cặp, tăng dần lên 4–6 cặp. Hỗ trợ chạm chữ rồi chạm hình, chuột và bàn phím; kéo thả chỉ là lựa chọn phụ. Mỗi câu có tập ứng viên rõ nghĩa, tránh hai hình đồng nghĩa hoặc hai nhãn đều đúng trong cùng lượt. Xáo trộn hai cột độc lập; với từ đa nghĩa, câu hỏi gắn với đúng nghĩa và hình.

Ghi nhận đúng/sai trên từng lần ghép, không chỉ điểm tổng cuối màn. Phân biệt câu đúng ngay với câu cuối cùng chỉ còn một cặp và có thể suy ra bằng loại trừ. Khi tập từ đủ lớn, thay đổi các cặp giữa lượt để giảm ghi nhớ vị trí.

### Bố cục và phần thưởng

Trang trẻ: chọn hồ sơ → Học hôm nay → bài tập → kết quả ngắn. Có chọn Unit và luyện riêng từ hay quên. Chữ lớn, hình rõ, vùng chạm tối thiểu mục tiêu 44 CSS px, độ tương phản tốt, không chỉ dùng màu để báo sai; hỗ trợ giảm chuyển động. Phần thưởng nhẹ bằng sao/tiến độ, không bảng xếp hạng công khai hoặc ép giữ chuỗi học.

## 4. Quản lý nội dung và báo cáo

Phụ huynh có thể tạo/sửa/ẩn/xóa từ; sửa hình, nghĩa, IPA, audio UK/US; quản lý giáo trình, Unit, bộ học; nhập hàng loạt, xem trước thay đổi và xuất dữ liệu.

Mỗi mục từ có: chữ hiển thị, loại từ, nghĩa tiếng Việt, định danh nghĩa, các đáp án hợp lệ, hình, nguồn hình, IPA/audio theo giọng, giáo trình/Unit, nguồn PDF/trang, trạng thái duyệt. Từ mới chỉ xuất hiện trong bài phù hợp khi đủ tài nguyên: nối hình cần hình hợp lệ; học phát âm cần audio đã xác nhận cho giọng chọn. Thiếu dữ liệu hiển thị trong màn hình quản lý, không âm thầm điền dữ liệu suy đoán.

Xóa thông thường là lưu trữ/ẩn để giữ lịch sử học. Sửa chính tả hoặc metadata nhỏ giữ tiến độ; đổi sang một nghĩa/đáp án khác phải tạo bản sửa đổi và hỏi cách xử lý tiến độ liên quan. Lịch sử lượt học lưu phiên bản câu hỏi và đáp án đã dùng. Xóa vĩnh viễn dữ liệu gia đình cần thao tác riêng và xóa cả tài nguyên không còn sử dụng.

Báo cáo theo từng bé: số ngày học, thời gian học thực sự, từ mới/đến hạn, mức nhận diện và viết, từ thường sai, số lần cần gợi ý, lần học gần nhất và lịch ôn. Thời gian chỉ là thông tin, không dùng tốc độ gõ để kết luận khả năng nhớ. Danh sách “hay quên” phải kèm bằng chứng như sai 3/5 lần kiểm tra gần nhất, thay vì một điểm khó hiểu.

## 5. Điều chỉnh độ khó và lịch ôn

Tách hai trục: (1) mức bài tập của từng kỹ năng, (2) thời điểm cần ôn lại. Một từ viết đúng nhiều lần được tăng khó và giãn lịch; từ hay sai được giảm khó và ôn sớm. Nhận diện tốt không tự động đẩy phần viết lên mức cao.

Lưu trạng thái theo bé + mục từ/ý nghĩa + kỹ năng. Bắt đầu với thuật toán minh bạch có phiên bản, chưa cần mô hình AI cá nhân hóa. Có thể thay bộ lập lịch sau khi đã có dữ liệu thực tế.

Quy tắc MVP đề xuất:

1. Từ mới: xem flashcard, thử nhận diện, rồi nhập ở mức dễ. Bài đầu có hướng dẫn không tính là bằng chứng thành thạo.
2. Tăng một mức sau ba câu đúng lần đầu, không gợi ý, trên ít nhất hai buổi khác nhau ở cùng kỹ năng. Mỗi từ chỉ tăng tối đa một mức/buổi.
3. Sai hai trong ba câu kiểm tra độc lập gần nhất: giảm một mức. Một lần sai: đưa về nhóm cần luyện nhưng chưa lập tức hạ nhiều mức. Nếu chỉ có một câu sai mới, chưa đủ dữ liệu thì giữ mức và hỗ trợ thêm.
4. Sau khi xem đáp án, hỏi lại sau 3–5 câu khác; câu trả lời đó là luyện lại, không được dùng làm căn cứ tăng mức hoặc kéo dài lịch ôn như một kiểm tra mới.
5. Lịch ôn khởi điểm: 1, 3, 7, 14, 30 ngày khi kiểm tra đúng không trợ giúp; trả lời sai hoặc cần đáp án thì ôn lại trong buổi và đưa lịch kế tiếp về khoảng ngắn. Đây là quy tắc thử nghiệm sản phẩm, không phải cam kết ghi nhớ khoa học.
6. Khi mở buổi mới, ưu tiên từ đến hạn rồi từ yếu rồi từ mới. Mặc định 60% đến hạn, 25% còn yếu, 15% mới; các nhóm loại trừ nhau và phần thiếu được bù bằng nhóm còn lại. Không bỏ đói từ mới và không để danh sách quá hạn làm buổi học kéo dài vô hạn.
7. Từ đến hạn lâu vẫn phải quay lại dù từng thành thạo. Chỉ xác nhận thành thạo khi có kiểm tra truy hồi sau khoảng cách thời gian, không dựa vào số lần lật thẻ.

Phụ huynh có thể giới hạn mức khó, chọn luyện tự do hoặc đặt lại tiến độ một bộ từ cho từng bé. Chế độ luyện tự do vẫn lưu sự kiện nhưng gắn nhãn để bộ lập lịch xử lý phù hợp.

## 6. Kiến trúc kỹ thuật

| Thành phần | Đề xuất | Vai trò |
|---|---|---|
| Web | Next.js + TypeScript + React | Giao diện và API phía server |
| Giao diện | Tailwind CSS, component tùy chỉnh cho trẻ | Responsive, bàn phím, cảm ứng |
| PWA | Manifest, service worker có chính sách cache rõ ràng | Cài ứng dụng; offline ở giai đoạn sau |
| Dữ liệu | Supabase Postgres | Nội dung, lượt học, tiến độ, nhập liệu |
| Đăng nhập | Supabase Auth | Phụ huynh và phiên học sinh có quyền hạn riêng |
| Tệp | Supabase Storage | Hình, âm thanh, PDF riêng và gói nhập |
| Triển khai | Vercel | Preview và production |
| Source/CI | GitHub + GitHub Actions | Mã nguồn, kiểm tra, migration và phát hành |
| PDF conversion | Python CLI + OCR/vision + bước duyệt | Chuyển PDF thành gói nhập có cấu trúc |

Trình duyệt gọi API học/nhập liệu; server kiểm tra quyền và dữ liệu, rồi ghi vào Supabase. Các truy vấn từ client nếu có đều chịu RLS. Khóa service role không nằm trong browser, repo, gói nhập hoặc biến NEXT_PUBLIC. Giữ API key dịch vụ phát âm/OCR ở server hoặc môi trường chạy công cụ.

Phụ huynh dùng tài khoản đăng nhập; trẻ không cần email, dùng hồ sơ và phiên học được phụ huynh ghép nối trên thiết bị. Chốt cách thực hiện phiên học sinh ngay giai đoạn nền tảng: có thể dùng anonymous Auth gắn với learner do server cấp quyền sau mã ghép nối một lần. Phiên đó chỉ có quyền học cho learner đã ghép, không sở hữu quyền phụ huynh. Server kiểm tra mã hết hạn và chống dùng lại; client không tự tạo liên kết sở hữu. Màn hình mã PIN chỉ là tiện ích thao tác, không phải toàn bộ cơ chế phân quyền. Bảo vệ quản trị bằng phiên phụ huynh/đăng nhập lại khi cần, tránh đưa JWT phụ huynh cho chế độ trẻ trên thiết bị dùng chung.

PDF/OCR không chạy đồng bộ trong request web dài. MVP chạy công cụ ngoài website rồi nhập gói; khi cần upload PDF trực tiếp trên web, thêm hàng đợi và worker riêng, có tiến độ và retry. Không tạo thêm worker ngay khi chưa cần.

## 7. Mô hình dữ liệu đề xuất

| Nhóm bảng | Dữ liệu và ràng buộc chính |
|---|---|
| families, family_members | Gia đình, tài khoản phụ huynh, vai trò |
| learners, learner_access | Hồ sơ trẻ, cấu hình học, quyền phiên học sinh |
| courses, units, decks, deck_items | Giáo trình → Unit → bộ học; một mục từ được dùng ở nhiều bộ |
| vocabulary_items, vocabulary_revisions | Từ/cụm từ + nghĩa + loại từ + đáp án; bản sửa đổi |
| media_assets, pronunciations | Đường dẫn Storage, loại media, giọng, IPA, nguồn và trạng thái duyệt |
| learning_sessions, learning_attempts | Buổi học, sự kiện trả lời, mode, level, hint, lần thử, revision |
| learner_item_skills | Mức nhận diện/viết, cửa sổ kết quả, số quên, due_at, phiên bản thuật toán |
| import_jobs, import_rows | Gói nhập, nguồn, lỗi, xem trước, kết quả từng dòng và bản sửa đổi tạo ra |

Mọi dữ liệu riêng có family_id hoặc quan hệ sở hữu kiểm tra được; không chỉ tin family_id gửi lên từ client. Có khóa ngoại kiểm tra nhất quán gia đình giữa learner, deck, item, attempt. Unique theo learner + item + skill cho tiến độ; event_id duy nhất để chống ghi trùng. Index theo learner/due_at, family/course/unit và khóa gói nhập.

Ghi learning_attempt và cập nhật learner_item_skills trong một transaction/RPC, khóa bản ghi trạng thái khi cập nhật đồng thời. Server chấm điểm từ revision bài học; không chấp nhận client tự khai đúng hoặc tự đặt mastery. Duy trì số phiên bản trạng thái để xử lý cập nhật cạnh tranh.

RLS kiểm tra membership thực sự; phụ huynh không đọc/sửa gia đình khác; learner chỉ đọc bộ đã giao và ghi lượt học của mình. Tiến độ tổng hợp không cho client cập nhật trực tiếp. Storage private mặc định, chính sách truy cập theo family, URL ký có hạn. Tách seed/nội dung chung có nguồn hợp lệ khỏi nội dung riêng, không xuất bản PDF gốc bằng public bucket.

## 8. Phát âm và phiên âm

Mỗi mục từ lưu riêng en-GB và en-US: IPA, audio, nguồn, người/giọng đọc, trạng thái kiểm tra. IPA không được suy ra bằng cách đổi nhãn giọng hoặc lấy nguyên văn chữ viết. Từ cùng chữ nhưng khác loại từ/nghĩa có thể cần phát âm khác.

Ưu tiên audio có quyền sử dụng và nguồn từ điển/dữ liệu IPA đáng tin cậy được phép lưu; có thể tạo audio trước bằng TTS có giọng en-GB/en-US rồi phụ huynh/người có chuyên môn kiểm tra. Chọn nhà cung cấp sau thử nghiệm một bộ từ và cụm từ của PDF, xét chất lượng, quyền lưu/phân phối và chi phí. Lưu audio đã tạo theo revision để phát lại, tránh gọi dịch vụ mỗi lần học.

Web Speech API là fallback có gắn nhãn, không phải nguồn bảo đảm hai giọng chuẩn trên mọi thiết bị. Giọng sẵn có phụ thuộc thiết bị/trình duyệt. Không có đúng giọng thì báo thiếu thay vì âm thầm phát giọng khác. TTS không tự cung cấp IPA. Với IPA chưa xác nhận, để trạng thái chờ duyệt; không gắn nhãn chuẩn. Font giao diện phải hỗ trợ đầy đủ ký tự IPA và dấu trọng âm.

## 9. Đặc tả bộ chuyển đổi PDF tái sử dụng

Đề xuất một skill điều phối tên convert-primary-english-pdf, kèm công cụ và profile theo cấu trúc PDF. Phần này là thiết kế để xây dựng ở giai đoạn nhập liệu, chưa phải skill đã cài.

Đầu vào: PDF, lựa chọn trang/chủ đề nếu có, ngôn ngữ nghĩa, thư mục đầu ra. Đầu ra: gói ZIP gồm manifest.json, vocabulary.json, assets/images, assets/audio khi có, review.csv và báo cáo độ phủ. Website chỉ nhận gói schema đã hỗ trợ, không phụ thuộc riêng một file PDF.

Quy trình:

1. Kiểm tra PDF: số trang, text layer, ảnh, scan, hướng trang; nhận dạng giáo trình/Unit. Dùng profile mẫu khi khớp, chuyển về phân tích tổng quát khi khác bố cục; không hard-code mọi file tương lai có đúng 19 trang.
2. Render trang khoảng 200–300 DPI; trích text, ảnh nhúng và tọa độ. OCR khi chữ nằm trong ảnh; dùng tọa độ ghép nhãn với hình, giữ đầy đủ cụm từ.
3. Tách vùng WORDS và các bảng từ; bỏ lịch thi/ngữ pháp/câu ví dụ ngoài phạm vi. Trang không rõ phải gắn cờ kiểm tra thay vì tự bỏ.
4. Tạo ứng viên từ/cụm từ và định danh nghĩa. Lưu trang, vùng tọa độ đã chuẩn hóa 0–1, nhãn gốc, độ tin cậy theo từng trường và cảnh báo ghép hình. Không gán một độ tin cậy chung rồi bỏ qua lỗi hình.
5. Cắt hình minh họa không chứa nhãn đáp án. Khi chữ đè vào hình không thể tách sạch, đánh dấu cần thay hình; không đưa hình lộ đáp án vào bài kiểm tra. Kiểm tra chất lượng crop sau render.
6. Chuẩn hóa chữ và phân loại, giữ số nhiều/cụm từ đúng nguồn. Nghĩa tiếng Việt/IPA/audio bổ sung phải có xuất xứ riêng; không trình bày chúng như thông tin đọc từ PDF nếu PDF không có.
7. Dùng định danh ổn định của item, course, unit; nhận diện trùng theo chữ chuẩn hóa + nghĩa + loại từ, không gộp mọi từ cùng chữ. Tạo liên kết tới nhiều Unit khi cần. Cặp UK/US là alias chỉ khi được xác nhận cùng nghĩa.
8. Tạo contact sheet để đối chiếu từ ↔ hình ↔ trang gốc; kiểm tra trực quan toàn bộ bộ đầu tiên. Mục khó đọc, thiếu hình/IPA/audio hoặc nhiều đáp án hợp lý nằm trong danh sách review, không bịa để đủ cột.
9. Chạy validator cho schema, ID, quan hệ, đường dẫn, file tồn tại, MIME/kích thước, đáp án, IPA, giọng audio và độ phủ trang/Unit. Tổng hợp số ứng viên, mục được duyệt, gộp, loại bỏ kèm lý do; chưa hoàn tất thì báo rõ.
10. Đóng gói, chạy import dry-run; phụ huynh xem danh sách thêm/sửa/bỏ qua/xung đột rồi commit import. Không cho nội dung lấy từ PDF điều khiển thực thi lệnh, gửi dữ liệu hoặc thay đổi quy tắc nhập.

Tài nguyên của skill dự kiến: SKILL.md; scripts cho inspect/render, extract candidates, crop, validate, package; references chứa import schema, quy tắc ghép hình, profile Family and Friends/Oxford Discover và ví dụ đã duyệt. Tách lõi schema/validator để website và CLI dùng cùng quy tắc. OCR và khả năng hiểu bố cục là phần có thể thay công nghệ, không buộc schema vào một nhà cung cấp.

## 10. Hợp đồng gói nhập

manifest.json chứa schema_version, package_id, source_document_id ổn định, tên/phiên bản nguồn, digest kiểm tra tính toàn vẹn, danh sách course/unit, số mục và assets. Gói mới cùng document lineage có thể cập nhật; chỉ digest file không đủ làm định danh vì PDF đổi bytes khi chỉnh nội dung.

Mỗi dòng vocabulary.json có external_id ổn định, course/unit refs, term, part_of_speech, sense_key, meaning_vi, accepted_answers, image_ref, pronunciation refs, source_page, source_bbox, source_label, review_status. Định nghĩa rõ trường bắt buộc, trường null, giới hạn độ dài, chuẩn đường dẫn tương đối, enum và khả năng tương thích schema. UUID database được ánh xạ lúc nhập, không bắt file bên ngoài biết ID Supabase.

IPA/audio có thể thiếu trong bản nháp nhưng không được đánh dấu phát âm hoàn chỉnh. Các trường ngoài nguồn PDF có provenance riêng. Gói không chứa credential, URL ký tạm thời hoặc đường dẫn tuyệt đối máy người chuyển đổi.

Nhập theo khóa family + source_document_id + external_id. Cùng gói nhập lại: không nhân đôi từ hoặc reset tiến độ. PDF phiên bản mới: hiện diff và xung đột với sửa tay của phụ huynh; không ghi đè âm thầm. Mục biến mất khỏi PDF không tự động xóa khỏi website.

Stage assets trước, chỉ publish bản ghi sau khi toàn bộ kiểm tra qua. Metadata commit theo transaction; Storage không chung transaction với Postgres nên cần dọn assets staging nếu thất bại. Gói quá lớn dùng chunk có trạng thái; báo rõ partial failure. Hoàn tác một lần nhập chỉ đảo các thay đổi của job đó, không xóa lượt học mới hoặc ghi đè chỉnh sửa xảy ra sau import; xung đột phải được trình bày riêng.

Server không tin cờ approved do JSON gửi lên: kiểm tra người nhập, schema và màn hình review. Chặn ZIP path traversal, file giả MIME, quá nhiều file hoặc tổng dung lượng vượt ngưỡng. Nhập văn bản như dữ liệu và escape khi hiển thị; không render HTML tùy ý từ PDF.

## 11. Đồng bộ, offline và dữ liệu gia đình

MVP yêu cầu mạng để bắt đầu buổi và đồng bộ tiến độ giữa thiết bị. Ghi mỗi câu và giữ hàng đợi bền vững khi mạng chập chờn; hiển thị đang chờ/đã đồng bộ. Không tuyên bố học offline hoàn chỉnh chỉ vì có PWA.

Giai đoạn offline: tải trước bộ từ, hình, audio; lưu IndexedDB theo hồ sơ; mỗi sự kiện có event_id, device/session sequence, thời gian client và server. Server chống ghi trùng, xử lý thứ tự có phiên bản; dùng thời điểm server hợp lý khi đồng hồ thiết bị lệch. Không chấp nhận cập nhật tiến độ bằng last-write-wins làm mất kết quả từ máy khác. Kiểm tra offline với URL Storage hết hạn và nội dung đã bị thu hồi. Đăng xuất/đổi gia đình phải dọn cache riêng tư và hàng đợi đúng cách, không đưa kết quả bé này vào bé khác.

Thu thập tối thiểu: biệt danh/avatar, cấu hình học, lịch sử trả lời; không bắt địa chỉ, ngày sinh đầy đủ, email trẻ hoặc ghi âm giọng trẻ trong MVP. Không đưa dữ liệu trẻ vào GitHub, log công khai, dịch vụ phân tích quảng cáo. Có xuất/xóa dữ liệu; nội dung PDF/hình giữ metadata nguồn và quyền dùng, chỉ chia sẻ công khai khi đã có quyền phù hợp.

## 12. Lộ trình và tiêu chí nghiệm thu

Ước lượng để lập kế hoạch cho một lập trình viên full-stack, chưa phải cam kết lịch: 26–37 ngày làm việc, khoảng 5–8 tuần, tùy OCR, kiểm tra nội dung và thiết bị thử nghiệm. Các giai đoạn có thể chồng lấn một phần.

| Giai đoạn | Ước lượng | Đầu ra và điều kiện hoàn thành |
|---|---:|---|
| 0. Chốt thiết kế | 2–3 ngày | Wireframe trẻ/phụ huynh, schema nhập, quy tắc tiến độ, 1 Unit mẫu |
| 1. Dữ liệu và converter | 4–6 ngày | Skill/công cụ có thể chạy lại; trích 15 Unit, review hình/nhãn; gói nhập có báo cáo độ phủ |
| 2. Nền tảng | 4–5 ngày | Auth, family/learner, RLS/Storage, CRUD, import dry-run và commit |
| 3. Ba chế độ học | 6–8 ngày | Flashcard, 5 mức nhập, nối hình; UK/US, responsive, thiết bị thật |
| 4. Tiến độ thích ứng | 4–6 ngày | Lượt học, lịch ôn, tăng/giảm mức theo kỹ năng, dashboard, sync |
| 5. Kiểm tra và phát hành | 4–6 ngày | CI, kiểm thử quyền/nhập liệu/lượt học, preview, dùng thử, production |
| Sau MVP | Lập lịch riêng | Offline đầy đủ, chia sẻ bộ từ, nghe-chọn hình, phonics, câu/đọc hiểu |

Tiêu chí nghiệm thu thiết yếu:

- Chạy được ba chế độ trên desktop, Android Chrome và iOS/iPadOS Safari; nối hình không đòi kéo thả. Thêm kiểm tra PWA cài lên màn hình chính trên thiết bị thật.
- Một phụ huynh quản lý ít nhất hai hồ sơ; dữ liệu và tiến độ không lẫn giữa các bé. Tài khoản khác không đọc/sửa được qua UI, API, truy vấn database hoặc Storage.
- Từ/cụm từ và từng mức nhập có chấm điểm đúng; alias, số nhiều, khoảng trắng và dấu nháy có ca kiểm tra. Các từ ngắn không tạo bài trùng vô ích.
- Một lần trả lời retry nhiều lần chỉ tạo một sự kiện. Hai thiết bị cập nhật không mất lịch sử; server không chấp nhận client tự tăng điểm.
- Đúng với gợi ý hoặc ngay sau khi xem đáp án không làm tăng khó như câu đúng độc lập; nhận diện tốt không tự nâng mức viết. Quy tắc lịch ôn được kiểm tra bằng đồng hồ giả lập.
- UK/US hiện đúng IPA/audio đã xác nhận; thiếu giọng có trạng thái rõ ràng. Nghe thử những từ dễ đọc sai và cụm từ trong dữ liệu thực.
- PDF đầu tiên đối chiếu trực quan toàn bộ mục từ, đủ 15 Unit hoặc báo rõ phần chưa xử lý; hình không lộ chữ. Không công bố tỷ lệ chính xác khi chưa có bộ đối chiếu.
- Nhập cùng gói hai lần không trùng từ/không mất tiến độ; lỗi giữa chừng không xuất bản bộ dữ liệu dở; có xử lý xung đột sửa tay và rollback an toàn.
- CRUD không phá lịch sử; xóa/lưu trữ loại mục khỏi bài mới. Xuất và xóa dữ liệu riêng vận hành được.

## 13. GitHub, Supabase và Vercel

Tạo repo GitHub private, giữ mã web, schema/import validator, migrations, seed mẫu và công cụ chuyển đổi. PDF và tài nguyên riêng của trường/gia đình không đưa vào repo public. Lưu dependency lockfile, .env.example không có secrets, hướng dẫn cài và phục hồi dữ liệu.

GitHub Actions chạy lint, typecheck, các unit test cho chấm điểm/điều chỉnh độ khó/validator, test RLS với hai gia đình, và kiểm tra build. Playwright dùng cho các luồng quan trọng: học một buổi, CRUD, nhập lại gói, quyền learner. Kiểm tra cảm ứng/audio/PWA trên thiết bị thật là bước riêng.

Vercel tạo preview cho PR và production từ nhánh main. Preview dùng Supabase development/staging hoặc dữ liệu thử tách biệt, không nối tùy tiện vào production. Migrations có version trong source, chạy kiểm tra trước phát hành, tránh sửa schema production bằng tay không có migration. Trước deploy kiểm tra biến môi trường, callback Auth theo domain, policies Storage và đường dẫn media. Rollback code không đồng nghĩa rollback database; ưu tiên migration tương thích ngược và có kế hoạch phục hồi.

Chi phí chưa chốt: kiểm tra gói hiện hành của Supabase/Vercel khi khởi tạo. Tính thêm Storage, băng thông hình/audio, email Auth, OCR và TTS nếu dùng. Sinh audio và chuyển đổi PDF theo đợt giúp kiểm soát chi phí; không giả định gói miễn phí đáp ứng mọi quy mô.

## 14. Thứ tự bắt đầu

Ưu tiên một lát cắt chạy xuyên suốt: một Unit thật đã duyệt → gói nhập → CRUD → một hồ sơ trẻ → ba chế độ → ghi kết quả → báo cáo và lịch ôn → preview. Sau khi schema/hình/audio đã ổn, xử lý toàn bộ 15 Unit. Điều này giúp phát hiện lỗi cấu trúc trước khi phải sửa hàng loạt nội dung.

Các quyết định có thể chốt bằng mặc định: PWA, Next.js/TypeScript, nội dung riêng tư theo gia đình, nhiều hồ sơ trẻ, cả UK/US, học online trong MVP. Các thông tin cần ở giai đoạn triển khai: tài khoản/repo GitHub đích, Supabase project dành riêng, Vercel project/domain, nhà cung cấp audio và phạm vi ngân sách. Không cần chúng để hoàn thành bản kế hoạch này.

## 15. Tài liệu kỹ thuật tham chiếu

- Next.js PWA: https://nextjs.org/docs/app/guides/progressive-web-apps
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase Storage access control: https://supabase.com/docs/guides/storage/security/access-control
- Vercel Git deployments: https://vercel.com/docs/git
- Web Speech voices theo thiết bị: https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis/getVoices

Các URL kỹ thuật đã được kiểm tra khi lập kế hoạch. Không khóa phiên bản framework trong tài liệu này; chọn bản ổn định được hỗ trợ và khóa dependency tại thời điểm khởi tạo dự án.
