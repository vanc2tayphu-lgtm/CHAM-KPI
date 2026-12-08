import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';

const DEMO_USERS = [
  {
    email: 'hieutruong@thcstayphu.edu.vn',
    full_name: 'Hồ Minh Triều',
    employee_code: 'VC-001',
    dept: 'Ban Giám hiệu',
    role: 'principal',
    kpi_group: 'A',
    position_title: 'Hiệu trưởng Trường THCS Tây Phú',
    is_homeroom_teacher: false,
  },
  {
    email: 'phohieutruong@thcstayphu.edu.vn',
    full_name: 'Nguyễn Thị Minh Tâm',
    employee_code: 'VC-002',
    dept: 'Ban Giám hiệu',
    role: 'vice_principal',
    kpi_group: 'A',
    position_title: 'Phó Hiệu trưởng phụ trách chuyên môn',
    is_homeroom_teacher: false,
  },
  {
    email: 'totruong.toan@thcstayphu.edu.vn',
    full_name: 'Trần Thị Lan',
    employee_code: 'VC-003',
    dept: 'Tổ Toán - Tin',
    role: 'head_cm',
    kpi_group: 'B',
    position_title: 'Tổ trưởng Tổ Toán - Tin',
    is_homeroom_teacher: false,
  },
  {
    email: 'gv.tuan@thcstayphu.edu.vn',
    full_name: 'Lê Minh Tuấn',
    employee_code: 'VC-004',
    dept: 'Tổ Toán - Tin',
    role: 'teacher',
    kpi_group: 'B',
    position_title: 'Giáo viên Toán - Chủ nhiệm lớp 9A1',
    is_homeroom_teacher: true,
  },
  {
    email: 'gv.hoa@thcstayphu.edu.vn',
    full_name: 'Phạm Thị Hoa',
    employee_code: 'VC-005',
    dept: 'Tổ Ngữ văn - GDCD',
    role: 'teacher',
    kpi_group: 'B',
    position_title: 'Giáo viên Ngữ văn',
    is_homeroom_teacher: false,
  },
  {
    email: 'totruong.vp@thcstayphu.edu.vn',
    full_name: 'Võ Văn Nam',
    employee_code: 'VC-006',
    dept: 'Tổ Văn phòng',
    role: 'head_vp',
    kpi_group: 'C',
    position_title: 'Tổ trưởng Tổ Văn phòng',
    is_homeroom_teacher: false,
  },
  {
    email: 'nv.mai@thcstayphu.edu.vn',
    full_name: 'Đặng Thị Mai',
    employee_code: 'VC-007',
    dept: 'Tổ Văn phòng',
    role: 'staff',
    kpi_group: 'C',
    position_title: 'Nhân viên Văn thư - Thiết bị',
    is_homeroom_teacher: false,
  },
  {
    email: 'chibo@thcstayphu.edu.vn',
    full_name: 'Đại diện Chi bộ Đảng',
    employee_code: 'CB-001',
    dept: 'Ban Giám hiệu',
    role: 'party_cell',
    kpi_group: 'A',
    position_title: 'Chi ủy Chi bộ Trường THCS Tây Phú',
    is_homeroom_teacher: false,
  },
] as const;

export async function POST() {
  try {
    const admin = createAdminSupabase();

    // 1. Lấy danh sách tổ
    const { data: depts, error: deptErr } = await admin.from('departments').select('id, name');
    if (deptErr) throw deptErr;
    const deptMap = new Map((depts ?? []).map((d) => [d.name, d.id]));

    // 2. Lấy danh sách users hiện có
    const { data: existingAuth } = await admin.auth.admin.listUsers();
    const authByEmail = new Map(
      (existingAuth?.users ?? []).map((u) => [u.email?.toLowerCase() ?? '', u.id])
    );

    const createdProfiles: string[] = [];

    for (const u of DEMO_USERS) {
      let userId = authByEmail.get(u.email.toLowerCase());
      if (!userId) {
        const { data: newUser, error: createErr } = await admin.auth.admin.createUser({
          email: u.email,
          password: 'TayPhu@2026',
          email_confirm: true,
          user_metadata: { full_name: u.full_name },
        });
        if (createErr) throw createErr;
        userId = newUser.user.id;
      }

      const { error: profErr } = await admin.from('profiles').upsert(
        {
          id: userId,
          full_name: u.full_name,
          email: u.email,
          employee_code: u.employee_code,
          department_id: deptMap.get(u.dept) ?? null,
          role: u.role,
          kpi_group: u.kpi_group,
          position_title: u.position_title,
          is_homeroom_teacher: u.is_homeroom_teacher,
          is_active: true,
        },
        { onConflict: 'id' }
      );
      if (profErr) throw profErr;
      createdProfiles.push(u.email);
    }

    // 3. Tạo dữ liệu đánh giá mẫu cho Q4_2026 nếu chưa có
    const { data: period } = await admin
      .from('evaluation_periods')
      .select('id')
      .eq('quarter_code', 'Q4_2026')
      .single();

    if (period) {
      const { data: gvTuan } = await admin
        .from('profiles')
        .select('id')
        .eq('email', 'gv.tuan@thcstayphu.edu.vn')
        .single();

      if (gvTuan) {
        const { data: existingEval } = await admin
          .from('kpi_evaluations')
          .select('id')
          .eq('period_id', period.id)
          .eq('user_id', gvTuan.id)
          .maybeSingle();

        if (!existingEval) {
          const { data: newEval } = await admin
            .from('kpi_evaluations')
            .insert({
              period_id: period.id,
              user_id: gvTuan.id,
              workflow_step: 2,
              common_scores: {
                c1: { self: 9.5, team: 9.5, principal: 0, final: 0 },
                c2: { self: 9.5, team: 9.0, principal: 0, final: 0 },
                c3: { self: 9.0, team: 9.0, principal: 0, final: 0 },
              },
              task_scores: {
                t1: { self: 19, team: 19, principal: 0, final: 0 },
                t2: { self: 28, team: 27.5, principal: 0, final: 0 },
                t3: { self: 9.5, team: 9.5, principal: 0, final: 0 },
                t4: { self: 9.5, team: 9.5, principal: 0, final: 0 },
              },
              homeroom_subscores: {
                hr1: { self: 3, team: 3, principal: 0, final: 0 },
                hr2: { self: 2, team: 2, principal: 0, final: 0 },
                hr3: { self: 2, team: 2, principal: 0, final: 0 },
                hr4: { self: 1.5, team: 1.5, principal: 0, final: 0 },
                hr5: { self: 1, team: 1, principal: 0, final: 0 },
              },
              total_self_score: 94.0,
              total_team_score: 93.0,
              total_official_score: 0,
              self_rating: 'HTXS',
              team_rating: 'HTXS',
              exceeded_tasks_percent: 50,
              completed_tasks_percent: 100,
              on_time_tasks_percent: 100,
              rating_basis_summary:
                'Hoàn thành 100% tiết dạy, có 2/4 nhiệm vụ vượt mức (bồi dưỡng HSG và chuyển đổi số học liệu).',
              submitted_at: new Date().toISOString(),
            })
            .select('id')
            .single();

          if (newEval) {
            await admin.from('task_declarations').insert([
              {
                evaluation_id: newEval.id,
                order_index: 1,
                task_name: 'Thực hiện giảng dạy môn Toán khối 9 đúng phân phối chương trình',
                expected_output: 'Đủ số tiết theo TKB, hồ sơ giáo án điện tử',
                due_date: '2026-12-20',
                actual_result: 'Hoàn thành 100% số tiết và giáo án đúng hạn',
                completion_percent: 100,
                is_on_time: true,
                is_exceeded: false,
                evidence_name: 'Lich_giang_day_Q4.pdf',
              },
              {
                evaluation_id: newEval.id,
                order_index: 2,
                task_name: 'Xây dựng bộ học liệu số & đề kiểm tra ma trận chuẩn GDPT 2018',
                expected_output: 'Ngân hàng đề + học liệu số chia sẻ toàn tổ',
                due_date: '2026-12-15',
                actual_result: 'Hoàn thành sớm 5 ngày, được tổ nhân rộng áp dụng',
                completion_percent: 100,
                is_on_time: true,
                is_exceeded: true,
                note: 'Vượt mức tiến độ & chất lượng',
              },
              {
                evaluation_id: newEval.id,
                order_index: 3,
                task_name: 'Công tác chủ nhiệm lớp 9A1 (nền nếp, sĩ số, phối hợp CMHS)',
                expected_output: 'Sổ chủ nhiệm, biên bản họp phụ huynh, tỷ lệ chuyên cần ≥ 98%',
                due_date: '2026-12-20',
                actual_result: 'Duy trì sĩ số 100%, chuyên cần đạt 99.2%',
                completion_percent: 100,
                is_on_time: true,
                is_exceeded: true,
                note: 'Lớp dẫn đầu thi đua khối 9',
              },
            ]);
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: `Đã khởi tạo ${createdProfiles.length} tài khoản mẫu Trường THCS Tây Phú.`,
      accounts: createdProfiles,
    });
  } catch (error) {
    console.error('Seed error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
