# Triển khai EnglishPractice

## Local

```powershell
npm ci
npm run dev
```

Mở địa chỉ Vite in ra (mặc định http://127.0.0.1:5173). Khi chưa có cấu hình Supabase, dùng bản demo trên thiết bị; tiến độ demo không đồng bộ giữa máy và không thay thế phân quyền cloud.

## GitHub và Vercel

Repo Git đã khởi tạo local. Chưa có remote GitHub hoặc Vercel project được chỉ định. Khi có đích, tạo repo private và giữ nguyên `.gitignore`; không push `.env`, PDF gốc, cache, `.scratch` hoặc dữ liệu học của trẻ.

Trong Vercel, import GitHub repo, chọn framework Vite, build `npm run build`, output `dist`, install `npm ci`. Đây là Vite SPA dùng rewrite về `index.html`, không phải Next.js server. Các khóa publishable Supabase được thiết kế để có trong browser, khóa service role tuyệt đối không được đặt dưới tên `VITE_*` hoặc commit vào repo.

Tạo biến môi trường đúng tên trong `.env.example` và README. Vite nhúng biến public khi build, nên phải redeploy khi thay cấu hình. Production và preview nên dùng Supabase project tách biệt; tránh preview ghi vào dữ liệu thật.

Trước khi bật cloud: áp dụng migration sau khi review trên môi trường test; kiểm tra hai tài khoản gia đình, ownership của hồ sơ/từ/attempt, quyền Storage, Auth redirect URL, duplicate/replay, dữ liệu bị từ chối. Khi chưa có Supabase target thực, static SQL review không thay thế kiểm thử database.

PWA manifest giúp khai báo cài ứng dụng, không tự bảo đảm học offline. Kiểm tra HTTPS, icon, cài trên Chrome Android và Add to Home Screen trên Safari. Kiểm tra audio thực trên thiết bị trước khi xác nhận hỗ trợ UK/US.

## Khác biệt kiến trúc so với bản kế hoạch

Plan ban đầu đề xuất Next.js. Môi trường làm việc không có Next.js trong cache và không truy cập npm registry, nên bản đầu dùng React + TypeScript + Vite có sẵn để thực sự chạy và kiểm thử được. Supabase, Vercel và GitHub vẫn giữ nguyên vai trò. Nếu sau này chuyển Next.js, giữ domain/schema/test và thay lớp routing/API/deployment; không cần viết lại quy tắc chấm điểm.

CI chạy typecheck, unit tests, build và Python converter tests. Các lần chạy E2E local và kết quả thực nằm trong QA-report.md; chỉ đánh dấu đã deploy khi có URL deployment được xác minh.
