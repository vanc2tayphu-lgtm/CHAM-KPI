'use client';

import { useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import {
  GROUP_LABELS,
  RATING_COLORS,
  RATING_LABELS,
  WORKFLOW_STEPS,
  checkHtxsQuota,
  type KpiGroup,
  type RatingLevel,
} from '@/lib/kpi-config';
import { exportMau05 } from '@/lib/word-export';
import type { Appeal, Department, EvaluationPeriod, KpiEvaluation, Profile } from '@/lib/types';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Download,
  FileCheck2,
  MessageSquareWarning,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';

interface Props {
  profile: Profile;
  period: EvaluationPeriod;
  allPeriods: EvaluationPeriod[];
  departments: Department[];
  profiles: Profile[];
  evaluations: KpiEvaluation[];
  allYearEvaluations: KpiEvaluation[];
  appeals: Appeal[];
  onRefresh: () => Promise<void>;
}

export default function PrincipalDashboardTab({
  profile,
  period,
  allPeriods,
  departments,
  profiles,
  evaluations,
  allYearEvaluations,
  appeals,
  onRefresh,
}: Props) {
  const supabase = createClient();
  const isPrincipal = ['principal', 'vice_principal'].includes(profile.role);
  const isPartyCell = profile.role === 'party_cell';

  const [filterDept, setFilterDept] = useState<string>('ALL');
  const [filterGroup, setFilterGroup] = useState<string>('ALL');
  const [editingEval, setEditingEval] = useState<KpiEvaluation | null>(null);
  const [officialScore, setOfficialScore] = useState<number>(0);
  const [officialRating, setOfficialRating] = useState<RatingLevel>('HTT');
  const [principalComment, setPrincipalComment] = useState('');
  const [partyConclusion, setPartyConclusion] = useState('');
  const [hasViolation, setHasViolation] = useState(false);
  const [cadreProposal, setCadreProposal] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Appeal form for staff
  const [appealReason, setAppealReason] = useState('');
  const myEval = evaluations.find((e) => e.user_id === profile.id);

  const filteredEvaluations = useMemo(() => {
    return evaluations.filter((ev) => {
      if (filterDept !== 'ALL' && ev.profile?.department_id !== filterDept) return false;
      if (filterGroup !== 'ALL' && ev.profile?.kpi_group !== filterGroup) return false;
      return true;
    });
  }, [evaluations, filterDept, filterGroup]);

  // Kiểm soát trần 20% / 25% HTXS (Điều 15)
  const quotaStatus = useMemo(() => {
    const records = evaluations.map((ev) => ({
      kpiGroup: (ev.profile?.kpi_group ?? 'B') as KpiGroup,
      rating: (ev.official_rating ?? ev.team_rating ?? ev.self_rating) as RatingLevel | null,
    }));
    return checkHtxsQuota(records, period.htxs_cap_percent);
  }, [evaluations, period.htxs_cap_percent]);

  // Thống kê tổng hợp cuối năm (Điều 12)
  const yearlyRows = useMemo(() => {
    return profiles
      .filter((p) => p.role !== 'party_cell')
      .map((p) => {
        const userEvals = allYearEvaluations.filter((e) => e.user_id === p.id);
        const byQuarter: Record<string, KpiEvaluation | undefined> = {};
        allPeriods.forEach((per) => {
          byQuarter[per.quarter_code] = userEvals.find((e) => e.period_id === per.id);
        });
        const scored = userEvals.filter((e) => e.total_official_score > 0);
        const avg =
          scored.length > 0
            ? scored.reduce((s, e) => s + Number(e.total_official_score), 0) / scored.length
            : 0;
        const hasAnyKht = userEvals.some((e) => e.official_rating === 'KHT');
        return { profile: p, byQuarter, avg, hasAnyKht };
      });
  }, [profiles, allYearEvaluations, allPeriods]);

  function openApproveModal(ev: KpiEvaluation) {
    setEditingEval(ev);
    setOfficialScore(
      ev.total_official_score || ev.total_team_score || ev.total_self_score || 0
    );
    setOfficialRating(ev.official_rating ?? ev.team_rating ?? ev.self_rating ?? 'HTT');
    setPrincipalComment(ev.principal_comment ?? '');
    setPartyConclusion(ev.party_cell_conclusion ?? '');
    setHasViolation(ev.has_disqualifying_violation ?? false);
    setCadreProposal(ev.cadre_proposal ?? '');
  }

  async function handleSaveDecision(nextStep: number) {
    if (!editingEval) return;
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        total_official_score: hasViolation ? Math.min(officialScore, 49) : officialScore,
        official_rating: hasViolation ? 'KHT' : officialRating,
        principal_comment: principalComment,
        party_cell_conclusion: partyConclusion,
        has_disqualifying_violation: hasViolation,
        cadre_proposal: cadreProposal,
        workflow_step: nextStep,
        updated_at: new Date().toISOString(),
      };
      if (nextStep >= 4) payload.approved_at = new Date().toISOString();
      if (nextStep === 5) payload.published_at = new Date().toISOString();

      const { error } = await supabase
        .from('kpi_evaluations')
        .update(payload)
        .eq('id', editingEval.id);
      if (error) throw error;
      setEditingEval(null);
      await onRefresh();
      setToast(`Đã cập nhật quyết định đánh giá cho ${editingEval.profile?.full_name}.`);
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdatePeriodUnitRating(unitRating: RatingLevel) {
    const cap = unitRating === 'HTXS' ? 25 : 20;
    await supabase
      .from('evaluation_periods')
      .update({ unit_rating: unitRating, htxs_cap_percent: cap })
      .eq('id', period.id);
    await onRefresh();
    setToast(`Đã cập nhật xếp loại đơn vị: ${RATING_LABELS[unitRating]} (Trần HTXS: ${cap}%).`);
  }

  async function handleSubmitAppeal(e: React.FormEvent) {
    e.preventDefault();
    if (!myEval || !appealReason.trim()) return;
    await supabase.from('appeals').insert({
      evaluation_id: myEval.id,
      user_id: profile.id,
      reason: appealReason.trim(),
      status: 'pending',
    });
    setAppealReason('');
    await onRefresh();
    setToast('Đã gửi đơn giải trình/kiến nghị lên Hiệu trưởng (Điều 19).');
  }

  async function handleResolveAppeal(appealId: string, status: 'accepted' | 'rejected') {
    await supabase
      .from('appeals')
      .update({
        status,
        resolution_note:
          status === 'accepted'
            ? 'Hiệu trưởng chấp thuận xem xét đánh giá lại.'
            : 'Giữ nguyên kết quả theo hồ sơ minh chứng.',
        resolved_by: profile.id,
        resolved_at: new Date().toISOString(),
      })
      .eq('id', appealId);
    await onRefresh();
  }

  const submittedCount = evaluations.filter((e) => e.workflow_step >= 2).length;
  const approvedCount = evaluations.filter((e) => e.workflow_step >= 4).length;
  const publishedCount = evaluations.filter((e) => e.workflow_step === 5).length;

  return (
    <div className="space-y-6">
      {toast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {toast}
          </span>
          <button onClick={() => setToast(null)} className="text-xs underline cursor-pointer">
            Đóng
          </button>
        </div>
      )}

      {/* Thẻ thống kê tổng quan */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Tổng viên chức / NLĐ</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {profiles.filter((p) => p.role !== 'party_cell').length}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Chia 3 nhóm A, B, C</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Đã nộp tự đánh giá</div>
          <div className="text-2xl font-bold text-blue-600 mt-1">{submittedCount}</div>
          <div className="text-[11px] text-slate-400 mt-1">Hạn: {period.deadline}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Đã duyệt (Bước 4-5)</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">{approvedCount}</div>
          <div className="text-[11px] text-slate-400 mt-1">Chờ Chi bộ &amp; công khai</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Đã công khai kết quả</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">{publishedCount}</div>
          <div className="text-[11px] text-slate-400 mt-1">Công khai trong 05 ngày làm việc</div>
        </div>
      </div>

      {/* Kiểm soát trần tỷ lệ HTXS theo Điều 15 */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" />
              Kiểm soát trần tỷ lệ &ldquo;Hoàn thành xuất sắc nhiệm vụ&rdquo; (Điều 15)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Tối đa <strong>{period.htxs_cap_percent}%</strong> tổng số viên chức đạt HTT trở lên
              trong từng nhóm đối tượng tương đồng.
            </p>
          </div>
          {isPrincipal && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-600 font-medium">Xếp loại đơn vị:</span>
              <select
                value={period.unit_rating}
                onChange={(e) => handleUpdatePeriodUnitRating(e.target.value as RatingLevel)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 font-semibold bg-white"
              >
                <option value="HTXS">Đơn vị HTXS (Trần 25%)</option>
                <option value="HTT">Đơn vị HTT (Trần 20%)</option>
                <option value="HT">Đơn vị HT (Trần 20%)</option>
              </select>
            </div>
          )}
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {(['A', 'B', 'C'] as KpiGroup[]).map((g) => {
            const st = quotaStatus[g];
            return (
              <div
                key={g}
                className={`p-4 rounded-xl border ${
                  st.exceeded ? 'bg-rose-50 border-rose-300' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">{GROUP_LABELS[g]}</span>
                  {st.exceeded && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Vượt trần!
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-xl font-bold text-slate-900">{st.currentHtxs}</span>
                  <span className="text-xs text-slate-500">
                    / tối đa <strong>{st.maxHtxs}</strong> HTXS (trên {st.eligibleBase} người đạt HTT+)
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bảng tổng hợp & Phê duyệt toàn trường */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-blue-600" />
              Bảng tổng hợp &amp; Phê duyệt KPI Toàn trường ({period.name})
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterDept}
              onChange={(e) => setFilterDept(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="ALL">Tất cả Tổ</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <select
              value={filterGroup}
              onChange={(e) => setFilterGroup(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="ALL">Tất cả Nhóm A/B/C</option>
              <option value="A">Nhóm A (Quản lý)</option>
              <option value="B">Nhóm B (Giáo viên)</option>
              <option value="C">Nhóm C (Nhân viên)</option>
            </select>
            <button
              type="button"
              onClick={() =>
                exportMau05('Toàn trường THCS Tây Phú', period, filteredEvaluations, 'Hồ Minh Triều')
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Xuất Mẫu 05 Toàn trường
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-100 text-xs uppercase text-slate-700">
                <th className="p-3 text-left border-b border-slate-200">Họ và tên</th>
                <th className="p-3 text-left border-b border-slate-200">Tổ / Nhóm</th>
                <th className="p-3 text-center border-b border-slate-200">Tự chấm</th>
                <th className="p-3 text-center border-b border-slate-200">Tổ chấm</th>
                <th className="p-3 text-center border-b border-slate-200">Chính thức</th>
                <th className="p-3 text-center border-b border-slate-200">Xếp loại</th>
                <th className="p-3 text-center border-b border-slate-200">Tiến trình</th>
                {(isPrincipal || isPartyCell) && (
                  <th className="p-3 text-center border-b border-slate-200">Thao tác</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEvaluations.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400">
                    Chưa có hồ sơ đánh giá nào phù hợp bộ lọc.
                  </td>
                </tr>
              ) : (
                filteredEvaluations.map((ev) => {
                  const displayRating = ev.official_rating ?? ev.team_rating ?? ev.self_rating;
                  return (
                    <tr key={ev.id} className="hover:bg-slate-50">
                      <td className="p-3">
                        <div className="font-semibold text-slate-900">{ev.profile?.full_name}</div>
                        <div className="text-xs text-slate-500">{ev.profile?.position_title}</div>
                      </td>
                      <td className="p-3 text-xs">
                        <div>{ev.profile?.department?.name}</div>
                        <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          Nhóm {ev.profile?.kpi_group}
                        </span>
                      </td>
                      <td className="p-3 text-center font-medium">
                        {ev.total_self_score.toFixed(1)}
                      </td>
                      <td className="p-3 text-center font-medium">
                        {ev.total_team_score ? ev.total_team_score.toFixed(1) : '—'}
                      </td>
                      <td className="p-3 text-center font-bold text-blue-700">
                        {ev.total_official_score ? ev.total_official_score.toFixed(1) : '—'}
                      </td>
                      <td className="p-3 text-center">
                        {displayRating ? (
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold border ${RATING_COLORS[displayRating]}`}
                          >
                            {displayRating}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="p-3 text-center text-xs">
                        <span className="px-2 py-1 rounded bg-slate-100 text-slate-700 font-medium">
                          Bước {ev.workflow_step}/5:{' '}
                          {WORKFLOW_STEPS.find((s) => s.step === ev.workflow_step)?.title}
                        </span>
                      </td>
                      {(isPrincipal || isPartyCell) && (
                        <td className="p-3 text-center">
                          <button
                            type="button"
                            onClick={() => openApproveModal(ev)}
                            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                          >
                            {isPartyCell ? 'Kết luận Chi bộ' : 'Duyệt / Chấm'}
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Tổng hợp điểm cả năm học 2026-2027 (Điều 12) */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 bg-slate-50/70">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-600" />
            Tổng hợp điểm trung bình cả năm học 2026–2027 (Điều 12)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Điểm cuối năm = Trung bình cộng 4 quý. Nếu có ≥ 1 quý bị xếp loại KHT thì không được xét
            HTXS cả năm.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 uppercase text-slate-700">
                <th className="p-2.5 text-left border-b border-slate-200">Họ và tên</th>
                {allPeriods.map((per) => (
                  <th key={per.id} className="p-2.5 text-center border-b border-slate-200">
                    {per.quarter_code}
                  </th>
                ))}
                <th className="p-2.5 text-center border-b border-slate-200">TB Cả năm</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {yearlyRows.map((r) => (
                <tr key={r.profile.id} className="hover:bg-slate-50">
                  <td className="p-2.5 font-medium text-slate-900">
                    {r.profile.full_name}
                    {r.hasAnyKht && (
                      <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-700">
                        Có quý KHT (Chặn HTXS năm)
                      </span>
                    )}
                  </td>
                  {allPeriods.map((per) => {
                    const ev = r.byQuarter[per.quarter_code];
                    return (
                      <td key={per.id} className="p-2.5 text-center">
                        {ev && ev.total_official_score > 0
                          ? `${ev.total_official_score.toFixed(1)} (${ev.official_rating ?? ''})`
                          : '—'}
                      </td>
                    );
                  })}
                  <td className="p-2.5 text-center font-bold text-blue-700">
                    {r.avg > 0 ? r.avg.toFixed(2) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Giải trình & Kiến nghị (Điều 19) */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <MessageSquareWarning className="w-5 h-5 text-amber-600" />
          Giải trình &amp; Kiến nghị kết quả đánh giá (Điều 19)
        </h3>

        {myEval && !isPrincipal && (
          <form onSubmit={handleSubmitAppeal} className="flex gap-2">
            <input
              type="text"
              value={appealReason}
              onChange={(e) => setAppealReason(e.target.value)}
              placeholder="Nhập nội dung giải trình / kiến nghị xem xét lại kết quả..."
              className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold cursor-pointer"
            >
              Gửi kiến nghị
            </button>
          </form>
        )}

        <div className="space-y-2">
          {appeals.length === 0 ? (
            <p className="text-xs text-slate-400">Không có đơn giải trình/kiến nghị nào.</p>
          ) : (
            appeals.map((a) => (
              <div
                key={a.id}
                className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div>
                  <p className="font-medium text-slate-900">{a.reason}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Trạng thái: <strong>{a.status}</strong>{' '}
                    {a.resolution_note && `• ${a.resolution_note}`}
                  </p>
                </div>
                {isPrincipal && a.status === 'pending' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleResolveAppeal(a.id, 'accepted')}
                      className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      Chấp thuận
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResolveAppeal(a.id, 'rejected')}
                      className="px-2.5 py-1 rounded bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      Giữ nguyên
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Modal Phê duyệt của Hiệu trưởng / Chi bộ */}
      {editingEval && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              {isPartyCell ? 'Chi bộ xem xét, kết luận (Bước 4)' : 'Hiệu trưởng nhận xét & duyệt điểm'}
            </h3>
            <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div>
                <strong>Viên chức:</strong> {editingEval.profile?.full_name} (
                {editingEval.profile?.position_title})
              </div>
              <div className="mt-1">
                Tự chấm: <strong>{editingEval.total_self_score}</strong> • Tổ đề xuất:{' '}
                <strong>{editingEval.total_team_score}</strong> ({editingEval.team_rating ?? '—'})
              </div>
            </div>

            {isPrincipal && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Điểm chính thức (0–100)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={100}
                      value={officialScore}
                      onChange={(e) => setOfficialScore(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Xếp loại chính thức
                    </label>
                    <select
                      value={hasViolation ? 'KHT' : officialRating}
                      disabled={hasViolation}
                      onChange={(e) => setOfficialRating(e.target.value as RatingLevel)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    >
                      {(['HTXS', 'HTT', 'HT', 'KHT'] as RatingLevel[]).map((r) => (
                        <option key={r} value={r}>
                          {RATING_LABELS[r]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-rose-700 bg-rose-50 p-2.5 rounded-lg border border-rose-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasViolation}
                    onChange={(e) => setHasViolation(e.target.checked)}
                    className="accent-rose-600"
                  />
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  Thuộc trường hợp loại trừ tại Điều 14 (Kỷ luật/Suy thoái/Vi phạm → Bắt buộc KHT)
                </label>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nhận xét của Hiệu trưởng
                  </label>
                  <textarea
                    rows={2}
                    value={principalComment}
                    onChange={(e) => setPrincipalComment(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Đề xuất công tác cán bộ (Mẫu 05 - nếu có)
                  </label>
                  <input
                    type="text"
                    value={cadreProposal}
                    onChange={(e) => setCadreProposal(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kết luận của Chi bộ Đảng (Bước 4)
              </label>
              <textarea
                rows={2}
                value={partyConclusion}
                onChange={(e) => setPartyConclusion(e.target.value)}
                placeholder="Chi bộ nhất trí thông qua kết quả..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingEval(null)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer"
              >
                Hủy
              </button>
              {isPrincipal && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveDecision(4)}
                  className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Chuyển Chi bộ (Bước 4)
                </button>
              )}
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveDecision(5)}
                className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                Công khai kết quả (Bước 5)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
