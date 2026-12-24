# Trò chơi tiếng Anh thân thiện với trẻ tiểu học

## Cập nhật đợt bổ sung — 23/12/2026

Người dùng yêu cầu tiếp tục các chế độ còn lại. Bản local hiện có chín trò: thêm nghe chọn hình, Bingo nghe/nhìn chữ, phân loại theo nhãn và tìm đồ vật trong tranh. Đã bổ sung nhãn mặc định có thể sửa, tranh căn phòng bốn đồ vật, kiểm tra phát âm và khóa đáp án khi tài nguyên thiếu. Các lượt mới ghi luyện tập riêng, giữ nguyên mức viết và lịch ôn cũ.

187 kiểm thử và build đạt. Đã thử thủ công các luồng mới, lưu nhãn, ảnh lỗi, bản xem trước nhập hết hạn và bảo toàn dữ liệu cũ; xem [chi tiết đợt bổ sung](game-modes-2026-12-23.md). Các phần mô tả đợt đầu dưới đây ghi lại phạm vi đã thực hiện ngày 22/12.

Mục tiêu là giúp trẻ tự hiểu cách chơi, thao tác dễ trên màn hình và có động lực ôn từ mỗi ngày. Người dùng đã chọn xếp chữ và lật cặp bí mật cho đợt đầu, đồng thời xác nhận dùng trên thiết bị cảm ứng, điện thoại và laptop. Người dùng đã duyệt triển khai toàn bộ đợt đầu; bản local đã được cập nhật theo phạm vi dưới đây.

## Kết quả triển khai đợt đầu

Đã tích hợp năm trò, màn chuẩn bị trước buổi chơi, ô chữ riêng, lựa chọn hình, xếp chữ/khối từ, lật cặp 3/4/6 cặp và phần thưởng mầm xanh theo bé/buổi. Lượt ôn bằng chữ gợi sẵn và nhớ vị trí chỉ ghi lịch sử, không đổi mức tự viết hay lịch ôn.

122 ca Vitest và build production đạt. Đã thử thủ công năm trò trong trình duyệt; đổi kích thước 360, 768, 1024 và 1366 px không làm mất bàn lật cặp hoặc cuộn ngang. Phần thưởng được giữ sau tải lại; bản chính vẫn có 198 mục từ và 1 lượt học cũ sau cập nhật. Thử nghiệm diễn ra trên origin riêng, chỉ tải lại bản chính để kiểm tra bảo toàn dữ liệu. Chưa thử trên thiết bị di động vật lý hoặc đo mức độ dễ dùng với trẻ thực tế. Chi tiết tại [QA-report.md](../QA-report.md).

## Phạm vi đã xác định

- Cải thiện ba trò hiện có: lật thẻ, nhìn hình nhập chữ và ghép từ với hình.
- Đề xuất thêm trò chơi dùng bộ từ hiện tại và chỉ rõ những trò cần dữ liệu bổ sung.
- Đã chọn hai trò mới cho đợt đầu: xếp chữ thành từ và lật cặp bí mật. Trò nghe chọn hình chưa thuộc đợt đầu đã chọn.
- Tiếp tục dùng trên máy tính, điện thoại và máy tính bảng; giữ từ riêng và tiến độ từng bé.
- Dùng bộ PDF lớp 2 hiện có làm ví dụ. Đây là căn cứ để đề xuất mức khởi đầu đơn giản, chưa xác nhận mọi người chơi đều học lớp 2.

## Thiết bị và cách thao tác đã chốt

Người dùng xác nhận cần dùng trên touch pad, phone và laptop. Thiết kế cần hỗ trợ màn hình cảm ứng, chuột, touchpad và bàn phím; không chọn một thiết bị duy nhất làm điều kiện để chơi được.

| Thiết bị/cách nhập | Bố cục và thao tác dự kiến |
|---|---|
| Điện thoại | Một nhiệm vụ mỗi màn, nút chạm lớn; các lựa chọn tự xuống hàng. Khi mở bàn phím vẫn nhìn được câu hỏi và truy cập nút trả lời |
| Thiết bị cảm ứng/máy tính bảng | Tận dụng chiều rộng để đặt hình và các lựa chọn; dùng được cả dọc và ngang. Mọi thao tác chính thực hiện bằng chạm |
| Laptop với chuột hoặc touchpad | Nhấp để chọn chữ, hình và vị trí đặt; không bắt buộc giữ và kéo chính xác |
| Laptop với bàn phím | Tab chuyển tới điều khiển, Enter/Space kích hoạt; bài tự viết dùng bàn phím thật. Có dấu focus rõ |

Xếp chữ và ghép hình dùng thao tác hai bước: chọn đối tượng rồi chọn chỗ đặt; có thể thêm kéo thả như một lựa chọn phụ. Không yêu cầu hover, vuốt hoặc kéo thả để hoàn thành trò. Độ khó dựa vào kết quả học của bé; thay thiết bị chỉ thay bố cục và cách nhập.

Khả năng dùng trên nhiều thiết bị và đồng bộ tiến độ là hai phần riêng: bản hiện tại lưu cục bộ; đồng bộ giữa máy vẫn phụ thuộc phần Supabase trong kế hoạch tổng thể.

## Quan sát ứng dụng hiện tại

Đã xem trực tiếp ba màn chơi trên bản local. Hướng dẫn và một số nút có chữ nhỏ, màu nhạt; nhiều phần điều hướng cùng xuất hiện trong màn chơi. Bài điền chữ dùng một ô nhập chung cho các chữ còn thiếu; ghép hình cần nhìn qua lại hai cột. Hoàn thành bài chưa có mục tiêu trực quan xuyên suốt.

Không nhập đáp án hoặc ghi lượt học trong lần đánh giá này. Chưa quan sát trẻ sử dụng thực tế, vì vậy mức độ dễ hiểu và thời lượng phù hợp vẫn cần thử với trẻ.

## Đề xuất cải thiện cách chơi

| Phần | Thay đổi đề xuất | Ví dụ |
|---|---|---|
| Màn chơi | Một nhiệm vụ chính, hình lớn, hướng dẫn ngắn; đưa chọn giáo trình và mức khó sang trước buổi chơi hoặc góc phụ huynh | “Chạm chữ còn thiếu” |
| Lật thẻ | Lật có chuyển động ngắn, nút loa lớn, hình và từ nổi bật; phiên âm thu gọn để phụ huynh có thể mở | Bé lật thấy “cat”, nghe lại rồi chọn “Ôn thêm” hoặc “Tiếp” |
| Điền chữ | Ô trống theo từng vị trí; mức đầu chạm 2–4 chữ gợi ý, sau đó chuyển sang gõ; cho xóa từng ô | `c _ t` với ba nút `a`, `o`, `u` |
| Ghép hình | Mức đầu một từ và 2–3 hình; mức sau ghép 3–4 cặp; giữ cả thao tác chạm và bàn phím | Thấy “chair”, chạm hình ghế |
| Phản hồi | Chỉ rõ chỗ cần sửa, cho thử lại, gợi ý từng bước; xác nhận đúng bằng biểu tượng và chữ | “Thử lại nhé” rồi làm nổi ô cần điền |
| Nhịp chơi | Thử 5 câu mỗi lượt, khoảng 3–5 phút; có điểm dừng rõ và nút Tiếp; thử nghiệm thời lượng với trẻ | Đường đi gồm 5 dấu chân |
| Phần thưởng | Sticker hoặc vườn cây thưởng việc tham gia và hoàn thành; tách khỏi chỉ số nhớ từ | Hoàn thành buổi học nhận một chiếc lá |

Đề xuất chữ hướng dẫn 18–22 px, vùng chạm khoảng 48–56 px, chữ chính dễ đọc và tương phản tốt. Đây là mục tiêu thiết kế cần kiểm tra theo từng màn hình. Tham chiếu W3C: SC 2.5.5 có mốc vùng chạm 44×44 CSS px; SC 1.4.3 quy định tương phản chữ thường 4.5:1, chữ lớn 3:1. Các hoạt động kéo thả cần có cách chạm để thực hiện tương đương theo SC 2.5.7.

Mặc định đề xuất chơi không tính giờ, không mất mạng, không trừ sticker khi sai. Có nút tắt hiệu ứng/âm thanh, hỗ trợ giảm chuyển động và không dùng màu làm tín hiệu duy nhất. IPA UK/US vẫn có thể xem khi học thẻ; không điền phiên âm chưa có nguồn xác nhận.

## Các trò mới để cân nhắc

| Trò | Cách chơi | Dữ liệu và điều kiện | Ưu tiên đề xuất |
|---|---|---|---|
| Xếp chữ thành từ | Nhìn hình, chạm các chữ để ghép từ; chạm lại để trả chữ | Tận dụng từ và ảnh hiện có; chữ lặp là các ô riêng. Cụm dài chuyển sang xếp các từ và được đánh giá riêng | Làm sớm |
| Lật cặp bí mật | Lật một thẻ chữ và một thẻ hình để tìm cặp | Bắt đầu 3 cặp, lọc từ/alias trùng; không đánh đồng nhớ vị trí với nhớ từ | Làm sớm |
| Nghe và chọn hình | Nghe từ rồi chạm một trong 2–4 hình | Cần audio hợp lệ hoặc giọng UK/US phù hợp trên thiết bị; cho nghe lại. Thiếu audio thì chuyển trò khác | Sau khi kiểm tra audio |
| Bingo từ vựng | Đánh dấu hình/từ vừa được đọc; hoàn thành một hàng | Cần bộ từ phù hợp và nguồn âm thanh dùng được; lựa chọn chế độ nhìn chữ phải ghi đúng loại bằng chứng | Sau khi kiểm tra audio |
| Phân loại vào giỏ | Đưa từ hoặc hình vào nhóm động vật, đồ dùng, thức ăn… | Cần tag chủ đề được duyệt; course/Unit hiện có chưa đủ làm nhãn phân loại. Một từ có thể thuộc nhiều nhóm | Sau khi bổ sung nhãn |
| Tìm đồ vật trong tranh | Đọc/nghe yêu cầu và chạm đồ vật trong một khung cảnh | Cần tranh cảnh, vùng chạm và đáp án được duyệt; ảnh crop riêng hiện có chưa đủ | Sau khi bổ sung tranh |

Người dùng đã chọn xếp chữ và lật cặp cho đợt đầu, sau đó yêu cầu tiếp tục bốn trò còn lại ngày 23/12. Tất cả trò trong bảng đã có trong bản local; điều kiện về audio, nhãn và tranh vẫn được kiểm tra trước khi chơi.

## Phạm vi đợt đầu đã duyệt

Giữ các cải thiện giao diện ở trên: chữ và hình dễ nhìn, một nhiệm vụ mỗi màn, điền chữ theo ô, ghép hình ít lựa chọn ở mức đầu và phản hồi rõ khi đúng/sai. Đề xuất dùng phần thưởng đơn giản theo hình ảnh hạt mầm sẵn có: hoàn thành buổi học làm cây lớn thêm; chưa cần hệ thống cốt truyện hay mở khóa nội dung.

| Trò đã chọn | Luồng chơi đề xuất | Điều kiện hoàn thành |
|---|---|---|
| Xếp chữ thành từ | Hiện hình và các chữ đã đảo; bé chạm/nhấp chữ để điền vào ô tiếp theo, chọn ô để trả chữ, rồi kiểm tra | Ghép đúng từ. Ví dụ hình mèo: `t`, `c`, `a` thành `cat`; chữ lặp có định danh riêng. Cụm dài dùng các khối từ thay vì hàng chục chữ cái |
| Lật cặp bí mật | Bắt đầu 3 cặp chữ–hình; mỗi lần lật hai thẻ, đúng thì giữ mở, sai thì có đủ thời gian quan sát trước khi úp lại | Tìm đủ cặp; không phụ thuộc tốc độ. Có thể tăng dần số cặp khi bé đã quen |

Ví dụ một lượt xếp chữ: chọn bộ từ và trò chơi → thấy hình mèo → chọn `c`, `a`, `t` → kiểm tra → phản hồi ngắn → bấm Tiếp. Các thao tác này dùng được bằng chạm, chuột, touchpad hoặc điều khiển bàn phím; không cần kéo thả.

Đề xuất tổ chức buổi ngắn khoảng 5 câu cho trò theo câu; trò lật cặp kết thúc khi tìm đủ cặp. Phần thưởng dựa vào hoàn thành và nỗ lực, không phạt khi dùng gợi ý. Cần thử với trẻ để điều chỉnh độ dài buổi, thời gian xem thẻ sai và mức tăng số cặp.

Vẫn hướng tới học sinh tiểu học như yêu cầu ban đầu; bộ lớp 2 hiện có là nội dung khởi đầu. Đợt đầu dùng lựa chọn mức dễ/khó và kết quả học, chưa cần tách một sản phẩm riêng cho từng khối lớp. Đây là đề xuất để duyệt cùng phạm vi trên.

## Cách giữ ý nghĩa của tiến độ học

Hiện domain chỉ có hai kỹ năng recognition và spelling. Trò mới cần ghi loại trò, cách trả lời, số lựa chọn, gợi ý và lần thử để tránh cộng bằng chứng khác nhau vào một mức nhớ chung.

- Chạm chọn chữ, chọn hình và xếp chữ có hỗ trợ không tương đương tự viết cả từ.
- Lật thẻ tự đánh giá và nhớ vị trí cặp thẻ dùng để ôn, không trực tiếp nâng mức viết.
- Nghe hiểu cần theo dõi riêng khi triển khai; lượt thiếu âm thanh không được chấm sai cho bé.
- Chỉ tăng một yếu tố khó mỗi lần: số lựa chọn, lượng gợi ý hoặc yêu cầu tự nhập. Giữ lịch sử cũ khi bổ sung loại bằng chứng.
- Có thể thưởng nỗ lực dù bé dùng gợi ý; chỉ số thành thạo vẫn dựa vào kết quả phù hợp và qua nhiều buổi.

Với đợt đầu, cần lưu kết quả hai trò mới với loại trò và mức hỗ trợ riêng. Lượt chơi nhớ vị trí hoặc xếp theo chữ/từ gợi sẵn không tự tăng hay giảm mức viết và lịch ôn hiện có; chỉ ghi bằng chứng học phù hợp khi quy tắc đã được định nghĩa và kiểm thử. Dữ liệu cũ phải đọc được và giữ nguyên từ riêng, lượt học, mức khó khi cập nhật.

Mọi trò lựa chọn cần lọc đáp án đồng nghĩa, từ trùng giữa hai giáo trình và hình không phân biệt được. Từ trừu tượng hoặc cụm dài có thể không phù hợp với mọi trò; cần chọn trò theo dữ liệu đủ điều kiện.

## Cách đánh giá đề xuất khi thử nghiệm

- Bé hiểu và bắt đầu chơi sau một màn hướng dẫn minh họa; quan sát xem có cần người lớn nhắc lại không.
- Kiểm tra bố cục ở chiều rộng 360 px, 768 px và 1366 px; điện thoại/máy tính bảng dùng được cả dọc và ngang. Khi bàn phím mở, câu hỏi và thao tác chính vẫn truy cập được, không cuộn ngang.
- Chơi được bằng chạm, chuột, touchpad và bàn phím; kéo thả có cách chọn hai bước thay thế, chữ lặp không mất khi xếp.
- Không có thông tin hoặc hành động bắt buộc chỉ xuất hiện khi hover; đổi kích thước hoặc xoay màn hình không làm mất lượt đang chơi.
- Không có câu lựa chọn với hai đáp án hợp lý; thiếu hình/audio có hướng chuyển tiếp rõ ràng.
- Thưởng và gợi ý không làm tăng nhầm mức viết; tải lại vẫn giữ đúng từ riêng và tiến độ của từng bé.

Các tiêu chí trên là đề xuất cho vòng thử, chưa phải kết quả đã đo.

## Phê duyệt triển khai

Người dùng đã chọn “Bắt đầu triển khai”. Phạm vi đã duyệt gồm: cải thiện ba trò hiện có, bổ sung hai trò đã chọn, phần thưởng hạt mầm đơn giản và cách ghi tiến độ tách biệt ở trên. Triển khai phạm vi này và kiểm tra theo các tiêu chí đã nêu; báo rõ phần thiết bị thật chưa kiểm thử được.

## Tài liệu tham chiếu

- [W3C — Vùng chạm mở rộng](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html).
- [W3C — Tương phản chữ](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
- [W3C — Thay thế kéo thả](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html).
- [Tình trạng ứng dụng và bộ PDF hiện tại](source-integration-2026-12-22.md).
