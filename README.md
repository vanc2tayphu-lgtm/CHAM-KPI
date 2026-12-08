# CHAM-KPI — Hệ thống Đánh giá & Xếp loại KPI Viên chức Trường THCS Tây Phú

Ứng dụng web quản lý, theo dõi, chấm điểm KPI và xếp loại chất lượng viên chức, người lao động theo **Quyết định số 55/QĐ-THCS ngày 23/10/2026** của Hiệu trưởng Trường THCS Tây Phú (áp dụng từ năm học 2026–2027).

## Tính năng chính

1. **Thang điểm 100 chuẩn hóa (Điều 6, 7, 8):**
   - **30 điểm Tiêu chí chung** (3 nhóm × 10 điểm).
   - **70 điểm Kết quả thực hiện nhiệm vụ** phân nhánh theo 6 vị trí việc làm: Hiệu trưởng/Phó Hiệu trưởng (Nhóm A), Tổ trưởng/Tổ phó CM, Giáo viên, Giáo viên chủ nhiệm (tách 5 tiểu mục trong 10đ), Tổ trưởng/Tổ phó VP, Nhân viên (Nhóm C).
2. **Quy trình đánh giá 5 bước (Điều 11):**
   - Bước 1: Cá nhân kê khai nhiệm vụ, tải minh chứng (`Mẫu 01`) & tự chấm điểm (`Mẫu 02`).
   - Bước 2: Tổ chuyên môn / Văn phòng họp góp ý, biểu quyết (`Mẫu 03`, `Mẫu 04`, `Mẫu 05`).
   - Bước 3: Hiệu trưởng nhận xét, chấm điểm chính thức, kiểm tra vi phạm Điều 14.
   - Bước 4: Chi bộ Đảng xem xét, kết luận.
   - Bước 5: Công khai kết quả, giải trình/kiến nghị (Điều 19), tổng hợp điểm trung bình cả năm (Điều 12).
3. **Kiểm soát trần tỷ lệ HTXS (Điều 15):**
   - Tự động tính hạn mức tối đa **20%** (hoặc **25%** nếu đơn vị đạt HTXS) trên từng nhóm đối tượng tương đồng A, B, C.
4. **Xuất đủ 5 Biểu mẫu Word (`.docx`):**
   - Xuất trực tiếp `Mẫu 01` → `Mẫu 05` chuẩn thể thức hành chính (Times New Roman 13pt, A4).

## Cài đặt & Triển khai

1. Tạo project Supabase và chạy file [`supabase/schema.sql`](supabase/schema.sql) trong SQL Editor.
2. Sao chép `.env.example` thành `.env.local` và điền thông tin Supabase:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...
   ```
3. Cài đặt thư viện và chạy:
   ```bash
   npm install
   npm run dev
   ```
4. Tại màn hình đăng nhập, bấm **"Khởi tạo dữ liệu mẫu"** để tạo sẵn các tài khoản demo (Hiệu trưởng, Tổ trưởng, Giáo viên GVCN, Nhân viên, Chi bộ) với mật khẩu mặc định `TayPhu@2026`.
