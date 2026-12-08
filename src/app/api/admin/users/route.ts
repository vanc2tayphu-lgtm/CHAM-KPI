import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/admin';
import { createServerSupabase } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: caller } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (!caller || !['principal', 'vice_principal'].includes(caller.role)) {
      return NextResponse.json({ error: 'Chỉ Ban Giám hiệu mới có quyền thêm nhân sự' }, { status: 403 });
    }

    const body = await req.json();
    const {
      email,
      password,
      full_name,
      employee_code,
      department_id,
      role,
      kpi_group,
      position_title,
      is_homeroom_teacher,
    } = body;

    if (!email || !password || !full_name || !role || !kpi_group) {
      return NextResponse.json({ error: 'Thiếu thông tin bắt buộc' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const { data: created, error: authErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name },
    });
    if (authErr) throw authErr;

    const { data: profile, error: profErr } = await admin
      .from('profiles')
      .insert({
        id: created.user.id,
        email,
        full_name,
        employee_code: employee_code || null,
        department_id: department_id || null,
        role,
        kpi_group,
        position_title: position_title || full_name,
        is_homeroom_teacher: Boolean(is_homeroom_teacher),
        is_active: true,
      })
      .select('*, department:departments(*)')
      .single();

    if (profErr) throw profErr;

    return NextResponse.json({ success: true, profile });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Lỗi tạo tài khoản' },
      { status: 500 }
    );
  }
}
