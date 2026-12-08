import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { createServerSupabase } from '@/lib/supabase/server';
import KpiWorkspace from '@/components/KpiWorkspace';
import type { Profile } from '@/lib/types';

async function DashboardLoader() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*, department:departments(*)')
    .eq('id', user.id)
    .single();

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Chưa có hồ sơ viên chức</h2>
          <p className="text-sm text-slate-600 mt-2">
            Tài khoản {user.email} chưa được gán vào danh sách viên chức Trường THCS Tây Phú. Vui
            lòng liên hệ Hiệu trưởng để cấp hồ sơ.
          </p>
        </div>
      </div>
    );
  }

  return <KpiWorkspace initialProfile={profile as Profile} />;
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
          Đang tải hệ thống CHAM-KPI...
        </div>
      }
    >
      <DashboardLoader />
    </Suspense>
  );
}
