'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import {
  COMMON_CRITERIA,
  RATING_COLORS,
  RATING_LABELS,
  getTaskCriteriaForRole,
  type RatingLevel,
  type ScoreEntry,
} from '@/lib/kpi-config';
import { exportMau03, exportMau04, exportMau05 } from '@/lib/word-export';
import type { EvaluationPeriod, KpiEvaluation, Profile, TaskDeclaration } from '@/lib/types';
import { CheckCircle2, Download, Send, Users } from 'lucide-react';

interface Props {
  profile: Profile;
  period: EvaluationPeriod;
  evaluations: KpiEvaluation[];
  onRefresh: () => Promise<void>;
}

export default function TeamReviewTab({ profile, period, evaluations, onRefresh }: Props) {
  const supabase = createClient();

  const teamEvaluations = evaluations.filter((ev) =>
    ['principal', 'vice_principal'].includes(profile.role)
      ? true
      : ev.profile?.department_id === profile.department_id
  );

  const [selectedId, setSelectedId] = useState<string | null>(teamEvaluations[0]?.id ?? null);
  const selected = teamEvaluations.find((e) => e.id === selectedId) ?? teamEvaluations[0] ?? null;

  const [tasks, setTasks] = useState<TaskDeclaration[]>([]);
  const [commonTeam, setCommonTeam] = useState<Record<string, number>>({});
  const [taskTeam, setTaskTeam] = useState<Record<string, number>>({});
  const [teamRating, setTeamRating] = useState<RatingLevel>('HTT');
  const [minutes, setMinutes] = useState('');
  const [basisSummary, setBasisSummary] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!selected) return;
    const cMap: Record<string, number> = {};
    COMMON_CRITERIA.forEach((c) => {
      cMap[c.id] =
        selected.common_scores?.[c.id]?.team || selected.common_scores?.[c.id]?.self || 0;
    });
    setCommonTeam(cMap);

    const tCriteria = getTaskCriteriaForRole(selected.profile?.role ?? 'teacher');
    const tMap: Record<string, number> = {};
    tCriteria.forEach((c) => {
      tMap[c.id] = selected.task_scores?.[c.id]?.team || selected.task_scores?.[c.id]?.self || 0;
    });
    setTaskTeam(tMap);
    setTeamRating(selected.team_rating ?? selected.self_rating ?? 'HTT');
    setMinutes(selected.team_meeting_minutes ?? '');
    setBasisSummary(selected.rating_basis_summary ?? '');

    supabase
      .from('task_declarations')
      .select('*')
      .eq('evaluation_id', selected.id)
      .order('order_index', { ascending: true })
      .then(({ data }) => setTasks((data as TaskDeclaration[]) ?? []));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id]);

  const totalTeam =
    Object.values(commonTeam).reduce((a, b) => a + Number(b || 0), 0) +
    Object.values(taskTeam).reduce((a, b) => a + Number(b || 0), 0);

  async function handleSaveTeamReview(forwardToPrincipal: boolean) {
    if (!selected) return;
    setSaving(true);
    try {
      const updatedCommon: Record<string, ScoreEntry> = { ...selected.common_scores };
      Object.entries(commonTeam).forEach(([k, v]) => {
        updatedCommon[k] = {
          ...(updatedCommon[k] ?? { self: 0, principal: 0, final: 0 }),
          team: v,
        };
      });

      const updatedTask: Record<string, ScoreEntry> = { ...selected.task_scores };
      Object.entries(taskTeam).forEach(([k, v]) => {
        updatedTask[k] = {
          ...(updatedTask[k] ?? { self: 0, principal: 0, final: 0 }),
          team: v,
        };
      });

      const { error } = await supabase
        .from('kpi_evaluations')
        .update({
          common_scores: updatedCommon,
          task_scores: updatedTask,
          total_team_score: Number(totalTeam.toFixed(2)),
          team_rating: teamRating,
          team_meeting_minutes: minutes,
          rating_basis_summary: basisSummary,
          workflow_step: forwardToPrincipal ? Math.max(selected.workflow_step, 3) : selected.workflow_step,
          updated_at: new Date().toISOString(),
        })
        .eq('id', selected.id);

      if (error) throw error;
      await onRefresh();
      setToast(
        forwardToPrincipal
          ? `Đã chuyển hồ sơ của ${selected.profile?.full_name} lên Hiệu trưởng duyệt (Bước 3)!`
          : 'Đã lưu kết quả biểu quyết của Tổ.'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      {/* Danh sách thành viên trong Tổ */}
      <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <Users className="w-5 h-5 text-blue-600" />
            <span>Hồ sơ Tổ ({teamEvaluations.length})</span>
          </div>
          <button
            type="button"
            onClick={() =>
              exportMau05(
                profile.department?.name ?? 'Tổ chuyên môn',
                period,
                teamEvaluations,
                profile.full_name
              )
            }
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            Mẫu 05 Tổ
          </button>
        </div>

        <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
          {teamEvaluations.length === 0 ? (
            <p className="p-6 text-sm text-slate-400 text-center">
              Chưa có thành viên nào nộp hồ sơ trong kỳ {period.name}.
            </p>
          ) : (
            teamEvaluations.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => setSelectedId(ev.id)}
                className={`w-full text-left p-4 transition cursor-pointer ${
                  selected?.id === ev.id ? 'bg-blue-50 border-l-4 border-blue-600' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 text-sm">
                    {ev.profile?.full_name}
                  </span>
                  <span className="text-xs font-bold text-blue-700">
                    {ev.total_self_score.toFixed(1)}đ
                  </span>
                </div>
                <div className="text-xs text-slate-500 mt-0.5">{ev.profile?.position_title}</div>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    Bước {ev.workflow_step}/5
                  </span>
                  {ev.team_rating && (
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded border ${
                        RATING_COLORS[ev.team_rating]
                      }`}
                    >
                      Tổ: {ev.team_rating}
                    </span>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Chi tiết chấm điểm biểu quyết của Tổ */}
      <div className="lg:col-span-8 space-y-5">
        {toast && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {toast}
          </div>
        )}

        {!selected ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400">
            Chọn một viên chức bên trái để xem minh chứng và biểu quyết điểm của Tổ.
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selected.profile?.full_name}</h3>
                <p className="text-xs text-slate-500">
                  {selected.profile?.position_title} • {selected.profile?.department?.name}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {selected.profile && (
                  <>
                    <button
                      type="button"
                      onClick={() => exportMau03(selected.profile!, period, selected)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-blue-600" />
                      Mẫu 03 (.docx)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        exportMau04(selected.profile!, period, selected, profile.full_name)
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-blue-600" />
                      Mẫu 04 (.docx)
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Nhiệm vụ & Minh chứng đã kê khai */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Nhiệm vụ &amp; Minh chứng (Mẫu 01)
              </h4>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {tasks.map((t, i) => (
                  <div
                    key={t.id}
                    className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs flex items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-semibold">
                        {i + 1}. {t.task_name}
                      </span>
                      <div className="text-slate-500 mt-0.5">
                        HT: {t.completion_percent}% • {t.is_on_time ? 'Đúng hạn' : 'Trễ hạn'}{' '}
                        {t.is_exceeded && '• ⭐ Vượt mức'}
                      </div>
                    </div>
                    {t.evidence_url && (
                      <a
                        href={t.evidence_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 underline shrink-0"
                      >
                        Minh chứng
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Bảng nhập điểm Tổ */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-xs uppercase text-slate-700">
                    <th className="p-2 text-left border border-slate-200">Tiêu chí</th>
                    <th className="p-2 text-center border border-slate-200 w-20">Tối đa</th>
                    <th className="p-2 text-center border border-slate-200 w-24">Tự chấm</th>
                    <th className="p-2 text-center border border-slate-200 w-28">Tổ biểu quyết</th>
                  </tr>
                </thead>
                <tbody>
                  {COMMON_CRITERIA.map((c) => (
                    <tr key={c.id}>
                      <td className="p-2 border border-slate-200 font-medium">{c.title}</td>
                      <td className="p-2 text-center border border-slate-200">{c.maxScore}</td>
                      <td className="p-2 text-center border border-slate-200">
                        {selected.common_scores?.[c.id]?.self ?? 0}
                      </td>
                      <td className="p-2 text-center border border-slate-200">
                        <input
                          type="number"
                          step="0.5"
                          min={0}
                          max={c.maxScore}
                          value={commonTeam[c.id] ?? 0}
                          onChange={(e) =>
                            setCommonTeam((p) => ({
                              ...p,
                              [c.id]: Math.min(c.maxScore, Math.max(0, Number(e.target.value))),
                            }))
                          }
                          className="w-20 px-2 py-1 rounded border border-slate-300 text-center font-semibold"
                        />
                      </td>
                    </tr>
                  ))}
                  {getTaskCriteriaForRole(selected.profile?.role ?? 'teacher').map((c) => (
                    <tr key={c.id}>
                      <td className="p-2 border border-slate-200 font-medium">{c.title}</td>
                      <td className="p-2 text-center border border-slate-200">{c.maxScore}</td>
                      <td className="p-2 text-center border border-slate-200">
                        {selected.task_scores?.[c.id]?.self ?? 0}
                      </td>
                      <td className="p-2 text-center border border-slate-200">
                        <input
                          type="number"
                          step="0.5"
                          min={0}
                          max={c.maxScore}
                          value={taskTeam[c.id] ?? 0}
                          onChange={(e) =>
                            setTaskTeam((p) => ({
                              ...p,
                              [c.id]: Math.min(c.maxScore, Math.max(0, Number(e.target.value))),
                            }))
                          }
                          className="w-20 px-2 py-1 rounded border border-slate-300 text-center font-semibold"
                        />
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-900 text-white font-bold">
                    <td colSpan={2} className="p-2.5 text-right border border-slate-700">
                      TỔNG ĐIỂM TỔ ĐỀ XUẤT
                    </td>
                    <td className="p-2.5 text-center border border-slate-700">
                      {selected.total_self_score.toFixed(1)}
                    </td>
                    <td className="p-2.5 text-center border border-slate-700 text-amber-300">
                      {totalTeam.toFixed(1)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tổ đề xuất mức xếp loại (Mẫu 05)
                </label>
                <select
                  value={teamRating}
                  onChange={(e) => setTeamRating(e.target.value as RatingLevel)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  {(['HTXS', 'HTT', 'HT', 'KHT'] as RatingLevel[]).map((r) => (
                    <option key={r} value={r}>
                      {RATING_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ý kiến góp ý của tập thể Tổ
                </label>
                <input
                  type="text"
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                  placeholder="Nhất trí với kết quả tự đánh giá..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tóm tắt căn cứ, lý do (Mẫu 05)
              </label>
              <textarea
                rows={2}
                value={basisSummary}
                onChange={(e) => setBasisSummary(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveTeamReview(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Lưu điểm Tổ
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveTeamReview(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Chuyển Hiệu trưởng duyệt (Bước 3)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
