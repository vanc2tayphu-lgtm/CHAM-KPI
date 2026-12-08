'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { ROLE_LABELS, WORKFLOW_STEPS } from '@/lib/kpi-config';
import type { Appeal, Department, EvaluationPeriod, KpiEvaluation, Profile } from '@/lib/types';
import SelfEvaluationTab from './SelfEvaluationTab';
import TeamReviewTab from './TeamReviewTab';
import PrincipalDashboardTab from './PrincipalDashboardTab';
import StaffManagementTab from './StaffManagementTab';
import {
  BarChart3,
  Calendar,
  ClipboardCheck,
  LogOut,
  School,
  UserCog,
  Users,
} from 'lucide-react';

interface Props {
  initialProfile: Profile;
}

type TabKey = 'self' | 'team' | 'principal' | 'staff';

export default function KpiWorkspace({ initialProfile }: Props) {
  const router = useRouter();
  const supabase = createClient();

  const isLeader = ['principal', 'vice_principal', 'head_cm', 'deputy_cm', 'head_vp', 'deputy_vp'].includes(
    initialProfile.role
  );
  const isPrincipalOrParty = ['principal', 'vice_principal', 'party_cell'].includes(
    initialProfile.role
  );
  const isPrincipal = ['principal', 'vice_principal'].includes(initialProfile.role);

  const defaultTab: TabKey = isPrincipalOrParty ? 'principal' : 'self';
  const [activeTab, setActiveTab] = useState<TabKey>(defaultTab);

  const [periods, setPeriods] = useState<EvaluationPeriod[]>([]);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>('');
  const [departments, setDepartments] = useState<Department[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [evaluations, setEvaluations] = useState<KpiEvaluation[]>([]);
  const [allYearEvaluations, setAllYearEvaluations] = useState<KpiEvaluation[]>([]);
  const [appeals, setAppeals] = useState<Appeal[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: perData }, { data: deptData }, { data: profData }, { data: evalData }, { data: appData }] =
        await Promise.all([
          supabase.from('evaluation_periods').select('*').order('deadline', { ascending: true }),
          supabase.from('departments').select('*').order('group_type', { ascending: true }),
          supabase.from('profiles').select('*, department:departments(*)').order('full_name'),
          supabase.from('kpi_evaluations').select('*, profile:profiles(*, department:departments(*))'),
          supabase.from('appeals').select('*').order('created_at', { ascending: false }),
        ]);

      const periodList = (perData as EvaluationPeriod[]) ?? [];
      setPeriods(periodList);
      setDepartments((deptData as Department[]) ?? []);
      setProfiles((profData as Profile[]) ?? []);
      setAllYearEvaluations((evalData as KpiEvaluation[]) ?? []);
      setAppeals((appData as Appeal[]) ?? []);

      setSelectedPeriodId((prev) => {
        if (prev && periodList.some((p) => p.id === prev)) return prev;
        return periodList.find((p) => p.status === 'open')?.id ?? periodList[0]?.id ?? '';
      });
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!selectedPeriodId) return;
    setEvaluations(allYearEvaluations.filter((e) => e.period_id === selectedPeriodId));
  }, [selectedPeriodId, allYearEvaluations]);

  const currentPeriod = periods.find((p) => p.id === selectedPeriodId) ?? periods[0];
  const myEvaluation =
    evaluations.find((e) => e.user_id === initialProfile.id) ?? null;

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navbar */}
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shrink-0">
              <School className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-sm md:text-base font-bold leading-tight">
                CHAM-KPI • Trường THCS Tây Phú
              </h1>
              <p className="text-[11px] text-slate-300">
                Quy chế đánh giá viên chức, NLĐ (QĐ số 55/QĐ-THCS)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {periods.length > 0 && (
              <div className="flex items-center gap-2 bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
                <Calendar className="w-4 h-4 text-sky-400" />
                <select
                  value={selectedPeriodId}
                  onChange={(e) => setSelectedPeriodId(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
                >
                  {periods.map((p) => (
                    <option key={p.id} value={p.id} className="text-slate-900">
                      {p.name} ({p.months_label})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold">{initialProfile.full_name}</div>
              <div className="text-[11px] text-sky-300">
                {ROLE_LABELS[initialProfile.role]} • Nhóm {initialProfile.kpi_group}
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium border border-slate-700 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Thoát
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 flex gap-1 overflow-x-auto border-t border-slate-800/80">
          {initialProfile.role !== 'party_cell' && (
            <button
              type="button"
              onClick={() => setActiveTab('self')}
              className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
                activeTab === 'self'
                  ? 'border-sky-400 text-sky-300'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <ClipboardCheck className="w-4 h-4" />
              Kê khai &amp; Tự chấm (Mẫu 01-02)
            </button>
          )}

          {isLeader && (
            <button
              type="button"
              onClick={() => setActiveTab('team')}
              className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
                activeTab === 'team'
                  ? 'border-sky-400 text-sky-300'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              Tổ biểu quyết (Mẫu 03-05)
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('principal')}
            className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'principal'
                ? 'border-sky-400 text-sky-300'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            {isPrincipalOrParty ? 'Điều hành Hiệu trưởng & Chi bộ' : 'Bảng Công khai & Giải trình'}
          </button>

          {isPrincipal && (
            <button
              type="button"
              onClick={() => setActiveTab('staff')}
              className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
                activeTab === 'staff'
                  ? 'border-sky-400 text-sky-300'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <UserCog className="w-4 h-4" />
              Quản lý Nhân sự
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl w-full mx-auto px-4 py-6 flex-1 space-y-6">
        {/* Quy trình 5 bước */}
        {currentPeriod && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Quy trình đánh giá 5 bước (Điều 11) • {currentPeriod.name}
              </div>
              <div className="text-xs text-slate-500">
                Hạn hoàn thành: <strong className="text-rose-600">{currentPeriod.deadline}</strong>
                {currentPeriod.note && ` • ${currentPeriod.note}`}
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
              {WORKFLOW_STEPS.map((s) => {
                const currentStep = myEvaluation?.workflow_step ?? 1;
                const active = activeTab === 'self' ? s.step <= currentStep : false;
                return (
                  <div
                    key={s.step}
                    className={`p-2.5 rounded-xl border text-xs ${
                      active
                        ? 'bg-blue-50 border-blue-200 text-blue-900'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <div className="font-bold">
                      Bước {s.step} ({s.form})
                    </div>
                    <div className="text-[11px] mt-0.5">{s.title}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {loading || !currentPeriod ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
            Đang tải dữ liệu đánh giá KPI...
          </div>
        ) : (
          <>
            {activeTab === 'self' && (
              <SelfEvaluationTab
                profile={initialProfile}
                period={currentPeriod}
                evaluation={myEvaluation}
                onRefresh={loadData}
              />
            )}

            {activeTab === 'team' && (
              <TeamReviewTab
                profile={initialProfile}
                period={currentPeriod}
                evaluations={evaluations}
                onRefresh={loadData}
              />
            )}

            {activeTab === 'principal' && (
              <PrincipalDashboardTab
                profile={initialProfile}
                period={currentPeriod}
                allPeriods={periods}
                departments={departments}
                profiles={profiles}
                evaluations={evaluations}
                allYearEvaluations={allYearEvaluations}
                appeals={appeals}
                onRefresh={loadData}
              />
            )}

            {activeTab === 'staff' && isPrincipal && (
              <StaffManagementTab
                departments={departments}
                profiles={profiles}
                onRefresh={loadData}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
