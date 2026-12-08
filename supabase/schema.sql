-- ============================================================================
-- HỆ THỐNG CHẤM ĐIỂM & ĐÁNH GIÁ KPI TRƯỜNG THCS TÂY PHÚ
-- Căn cứ: Quyết định số 55/QĐ-THCS ngày 23/10/2026
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Bảng Tổ chuyên môn / Văn phòng / BGH
CREATE TABLE IF NOT EXISTS public.departments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  group_type TEXT NOT NULL CHECK (group_type IN ('A', 'B', 'C')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Bảng Hồ sơ Viên chức & Người lao động
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  employee_code TEXT,
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  role TEXT NOT NULL CHECK (
    role IN (
      'principal',
      'vice_principal',
      'head_cm',
      'deputy_cm',
      'teacher',
      'head_vp',
      'deputy_vp',
      'staff',
      'party_cell'
    )
  ),
  kpi_group TEXT NOT NULL CHECK (kpi_group IN ('A', 'B', 'C')),
  position_title TEXT NOT NULL,
  is_homeroom_teacher BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Bảng Kỳ đánh giá (Quý / Năm học)
CREATE TABLE IF NOT EXISTS public.evaluation_periods (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  school_year TEXT NOT NULL,
  quarter_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  months_label TEXT NOT NULL,
  deadline DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('upcoming', 'open', 'reviewing', 'published', 'locked')),
  unit_rating TEXT NOT NULL DEFAULT 'HTT' CHECK (unit_rating IN ('HTXS', 'HTT', 'HT', 'KHT')),
  htxs_cap_percent INTEGER NOT NULL DEFAULT 20 CHECK (htxs_cap_percent IN (20, 25)),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Bảng Hồ sơ Đánh giá KPI (Gồm điểm Mẫu 02, 03, 04, 05 và luồng 5 bước)
CREATE TABLE IF NOT EXISTS public.kpi_evaluations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  period_id UUID NOT NULL REFERENCES public.evaluation_periods(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  workflow_step INTEGER NOT NULL DEFAULT 1 CHECK (workflow_step BETWEEN 1 AND 5),
  common_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  task_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  homeroom_subscores JSONB NOT NULL DEFAULT '{}'::jsonb,
  total_self_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  total_team_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  total_official_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  self_rating TEXT CHECK (self_rating IN ('HTXS', 'HTT', 'HT', 'KHT')),
  team_rating TEXT CHECK (team_rating IN ('HTXS', 'HTT', 'HT', 'KHT')),
  official_rating TEXT CHECK (official_rating IN ('HTXS', 'HTT', 'HT', 'KHT')),
  has_disqualifying_violation BOOLEAN NOT NULL DEFAULT FALSE,
  exceeded_tasks_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
  completed_tasks_percent NUMERIC(5,2) NOT NULL DEFAULT 100,
  on_time_tasks_percent NUMERIC(5,2) NOT NULL DEFAULT 100,
  team_meeting_minutes TEXT,
  principal_comment TEXT,
  party_cell_conclusion TEXT,
  rating_basis_summary TEXT,
  cadre_proposal TEXT,
  submitted_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (period_id, user_id)
);

-- 5. Bảng Kê khai nhiệm vụ & Minh chứng (Mẫu 01)
CREATE TABLE IF NOT EXISTS public.task_declarations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  evaluation_id UUID NOT NULL REFERENCES public.kpi_evaluations(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL DEFAULT 1,
  task_name TEXT NOT NULL,
  expected_output TEXT,
  due_date DATE,
  actual_result TEXT,
  completion_percent NUMERIC(5,2) NOT NULL DEFAULT 100,
  is_on_time BOOLEAN NOT NULL DEFAULT TRUE,
  is_exceeded BOOLEAN NOT NULL DEFAULT FALSE,
  evidence_url TEXT,
  evidence_name TEXT,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Bảng Giải trình & Kiến nghị (Điều 19)
CREATE TABLE IF NOT EXISTS public.appeals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  evaluation_id UUID NOT NULL REFERENCES public.kpi_evaluations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  evidence_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'accepted', 'rejected')),
  resolution_note TEXT,
  resolved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluation_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kpi_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_declarations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appeals ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT SELECT ON public.departments, public.evaluation_periods TO anon;

-- Policies: Cho phép người dùng đã đăng nhập đọc dữ liệu công khai của trường
CREATE POLICY "Authenticated read departments" ON public.departments
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated read profiles" ON public.profiles
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated read periods" ON public.evaluation_periods
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated read evaluations" ON public.kpi_evaluations
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users manage own evaluations" ON public.kpi_evaluations
  FOR ALL TO authenticated
  USING (
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('principal', 'vice_principal', 'head_cm', 'deputy_cm', 'head_vp', 'deputy_vp', 'party_cell')
    )
  )
  WITH CHECK (
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('principal', 'vice_principal', 'head_cm', 'deputy_cm', 'head_vp', 'deputy_vp', 'party_cell')
    )
  );

CREATE POLICY "Authenticated read tasks" ON public.task_declarations
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users manage own tasks" ON public.task_declarations
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.kpi_evaluations e
      WHERE e.id = evaluation_id AND (
        e.user_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM public.profiles p
          WHERE p.id = auth.uid() AND p.role IN ('principal', 'vice_principal', 'head_cm', 'deputy_cm', 'head_vp', 'deputy_vp')
        )
      )
    )
  );

CREATE POLICY "Authenticated read appeals" ON public.appeals
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users manage own appeals" ON public.appeals
  FOR ALL TO authenticated
  USING (
    auth.uid() = user_id OR
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role IN ('principal', 'vice_principal')
    )
  );

-- ============================================================================
-- STORAGE BUCKET CHO MINH CHỨNG ĐIỆN TỬ
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('evidences', 'evidences', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated upload evidences" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'evidences');

CREATE POLICY "Public read evidences" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'evidences');

-- ============================================================================
-- DỮ LIỆU KHỞI TẠO (TỔ CHUYÊN MÔN & CÁC KỲ ĐÁNH GIÁ 2026-2027)
-- ============================================================================
INSERT INTO public.departments (name, group_type) VALUES
  ('Ban Giám hiệu', 'A'),
  ('Tổ Toán - Tin', 'B'),
  ('Tổ Ngữ văn - GDCD', 'B'),
  ('Tổ Khoa học Tự nhiên', 'B'),
  ('Tổ Khoa học Xã hội - Ngoại ngữ', 'B'),
  ('Tổ Văn phòng', 'C')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.evaluation_periods (school_year, quarter_code, name, months_label, deadline, status, note) VALUES
  ('2026-2027', 'Q3_2026', 'Quý III năm 2026', 'Tháng 8, 9/2026', '2026-09-25', 'published', 'Riêng năm học 2026-2027: Quý III, IV đánh giá gộp vào cuối Quý IV/2026'),
  ('2026-2027', 'Q4_2026', 'Quý IV năm 2026', 'Tháng 10, 11, 12/2026', '2026-12-25', 'open', 'Kỳ đánh giá hiện tại (gộp đánh giá Quý III & IV/2026)'),
  ('2026-2027', 'Q1_2027', 'Quý I năm 2027', 'Tháng 01, 02, 03/2027', '2027-03-25', 'upcoming', 'Chậm nhất ngày 25/3/2027'),
  ('2026-2027', 'Q2_2027', 'Quý II năm 2027', 'Tháng 04, 05/2027', '2027-05-25', 'upcoming', 'Hoàn thành cả năm chậm nhất 31/5/2027')
ON CONFLICT (quarter_code) DO NOTHING;
