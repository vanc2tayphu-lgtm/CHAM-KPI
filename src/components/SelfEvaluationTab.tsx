'use client';

import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import {
  COMMON_CRITERIA,
  HOMEROOM_SUBCRITERIA,
  RATING_COLORS,
  RATING_LABELS,
  computeAutoRating,
  getTaskCriteriaForRole,
  type RatingLevel,
  type ScoreEntry,
} from '@/lib/kpi-config';
import { exportMau01, exportMau02 } from '@/lib/word-export';
import type { EvaluationPeriod, KpiEvaluation, Profile, TaskDeclaration } from '@/lib/types';
import {
  CheckCircle2,
  Download,
  FileUp,
  Loader2,
  Plus,
  Save,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';

interface Props {
  profile: Profile;
  period: EvaluationPeriod;
  evaluation: KpiEvaluation | null;
  onRefresh: () => Promise<void>;
}

export default function SelfEvaluationTab({ profile, period, evaluation, onRefresh }: Props) {
  const supabase = createClient();
  const taskCriteria = useMemo(() => getTaskCriteriaForRole(profile.role), [profile.role]);

  const [tasks, setTasks] = useState<TaskDeclaration[]>([]);
  const [commonScores, setCommonScores] = useState<Record<string, ScoreEntry>>({});
  const [taskScores, setTaskScores] = useState<Record<string, ScoreEntry>>({});
  const [homeroomScores, setHomeroomScores] = useState<Record<string, ScoreEntry>>({});
  const [basisSummary, setBasisSummary] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // New task form
  const [newTaskName, setNewTaskName] = useState('');
  const [newExpectedOutput, setNewExpectedOutput] = useState('');
  const [newDueDate, setNewDueDate] = useState(period.deadline);

  useEffect(() => {
    if (evaluation) {
      setCommonScores(evaluation.common_scores ?? {});
      setTaskScores(evaluation.task_scores ?? {});
      setHomeroomScores(evaluation.homeroom_subscores ?? {});
      setBasisSummary(evaluation.rating_basis_summary ?? '');
      loadTasks(evaluation.id);
    } else {
      setTasks([]);
      setCommonScores({});
      setTaskScores({});
      setHomeroomScores({});
      setBasisSummary('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [evaluation?.id]);

  async function loadTasks(evalId: string) {
    const { data } = await supabase
      .from('task_declarations')
      .select('*')
      .eq('evaluation_id', evalId)
      .order('order_index', { ascending: true });
    setTasks((data as TaskDeclaration[]) ?? []);
  }

  async function ensureEvaluation(): Promise<string> {
    if (evaluation?.id) return evaluation.id;
    const { data, error } = await supabase
      .from('kpi_evaluations')
      .insert({
        period_id: period.id,
        user_id: profile.id,
        workflow_step: 1,
      })
      .select('id')
      .single();
    if (error) throw error;
    return data.id;
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTaskName.trim()) return;
    setSaving(true);
    try {
      const evalId = await ensureEvaluation();
      const { error } = await supabase.from('task_declarations').insert({
        evaluation_id: evalId,
        order_index: tasks.length + 1,
        task_name: newTaskName.trim(),
        expected_output: newExpectedOutput.trim() || null,
        due_date: newDueDate || null,
        actual_result: 'Hoàn thành đúng tiến độ',
        completion_percent: 100,
        is_on_time: true,
        is_exceeded: false,
      });
      if (error) throw error;
      setNewTaskName('');
      setNewExpectedOutput('');
      await loadTasks(evalId);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateTask(taskId: string, patch: Partial<TaskDeclaration>) {
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, ...patch } : t)));
    await supabase.from('task_declarations').update(patch).eq('id', taskId);
  }

  async function handleDeleteTask(taskId: string) {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    await supabase.from('task_declarations').delete().eq('id', taskId);
  }

  async function handleUploadEvidence(taskId: string, file: File) {
    setUploadingId(taskId);
    try {
      const ext = file.name.split('.').pop();
      const path = `${period.quarter_code}/${profile.id}/${taskId}_${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('evidences').upload(path, file, {
        upsert: true,
      });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from('evidences').getPublicUrl(path);
      await handleUpdateTask(taskId, {
        evidence_url: pub.publicUrl,
        evidence_name: file.name,
      });
      setToast(`Đã tải lên minh chứng "${file.name}"`);
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Lỗi tải file minh chứng');
    } finally {
      setUploadingId(null);
    }
  }

  // Compute totals
  const commonSelfTotal = COMMON_CRITERIA.reduce(
    (sum, c) => sum + Number(commonScores[c.id]?.self ?? 0),
    0
  );

  const homeroomSelfTotal = HOMEROOM_SUBCRITERIA.reduce(
    (sum, c) => sum + Number(homeroomScores[c.id]?.self ?? 0),
    0
  );

  const taskSelfTotal = taskCriteria.reduce((sum, c) => {
    if (profile.is_homeroom_teacher && c.id === 't4') {
      return sum + homeroomSelfTotal;
    }
    return sum + Number(taskScores[c.id]?.self ?? 0);
  }, 0);

  const totalSelfScore = Math.min(100, Number((commonSelfTotal + taskSelfTotal).toFixed(2)));

  const taskMetrics = useMemo(() => {
    if (tasks.length === 0) {
      return { completedPct: 100, onTimePct: 100, exceededPct: 0 };
    }
    const completedAvg =
      tasks.reduce((s, t) => s + Number(t.completion_percent ?? 0), 0) / tasks.length;
    const onTimePct = (tasks.filter((t) => t.is_on_time).length / tasks.length) * 100;
    const exceededPct = (tasks.filter((t) => t.is_exceeded).length / tasks.length) * 100;
    return {
      completedPct: Number(completedAvg.toFixed(1)),
      onTimePct: Number(onTimePct.toFixed(1)),
      exceededPct: Number(exceededPct.toFixed(1)),
    };
  }, [tasks]);

  const autoSuggestion = computeAutoRating({
    totalScore: totalSelfScore,
    completedTasksPercent: taskMetrics.completedPct,
    onTimeTasksPercent: taskMetrics.onTimePct,
    exceededTasksPercent: taskMetrics.exceededPct,
    hasDisqualifyingViolation: evaluation?.has_disqualifying_violation ?? false,
  });

  function updateScore(
    group: 'common' | 'task' | 'homeroom',
    id: string,
    maxScore: number,
    val: number
  ) {
    const clamped = Math.max(0, Math.min(maxScore, isNaN(val) ? 0 : val));
    if (group === 'common') {
      setCommonScores((prev) => ({
        ...prev,
        [id]: { ...(prev[id] ?? { team: 0, principal: 0, final: 0 }), self: clamped },
      }));
    } else if (group === 'task') {
      setTaskScores((prev) => ({
        ...prev,
        [id]: { ...(prev[id] ?? { team: 0, principal: 0, final: 0 }), self: clamped },
      }));
    } else {
      setHomeroomScores((prev) => ({
        ...prev,
        [id]: { ...(prev[id] ?? { team: 0, principal: 0, final: 0 }), self: clamped },
      }));
    }
  }

  async function saveEvaluation(submitToTeam: boolean) {
    setSaving(true);
    setToast(null);
    try {
      const evalId = await ensureEvaluation();
      const mergedTaskScores = { ...taskScores };
      if (profile.is_homeroom_teacher) {
        mergedTaskScores['t4'] = {
          ...(mergedTaskScores['t4'] ?? { team: 0, principal: 0, final: 0 }),
          self: homeroomSelfTotal,
        };
      }

      const payload: Record<string, unknown> = {
        common_scores: commonScores,
        task_scores: mergedTaskScores,
        homeroom_subscores: homeroomScores,
        total_self_score: totalSelfScore,
        self_rating: autoSuggestion.rating,
        exceeded_tasks_percent: taskMetrics.exceededPct,
        completed_tasks_percent: taskMetrics.completedPct,
        on_time_tasks_percent: taskMetrics.onTimePct,
        rating_basis_summary: basisSummary || autoSuggestion.reason,
        updated_at: new Date().toISOString(),
      };

      if (submitToTeam) {
        payload.workflow_step = Math.max(evaluation?.workflow_step ?? 1, 2);
        payload.submitted_at = new Date().toISOString();
      }

      const { error } = await supabase.from('kpi_evaluations').update(payload).eq('id', evalId);
      if (error) throw error;
      await onRefresh();
      setToast(
        submitToTeam
          ? 'Đã nộp hồ sơ tự đánh giá lên Tổ chuyên môn/Văn phòng (Bước 2)!'
          : 'Đã lưu nháp bảng tự đánh giá.'
      );
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Lỗi lưu dữ liệu');
    } finally {
      setSaving(false);
    }
  }

  const isLocked = period.status === 'locked' || (evaluation?.workflow_step ?? 1) >= 4;

  return (
    <div className="space-y-6">
      {toast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {toast}
          </span>
          <button onClick={() => setToast(null)} className="text-xs underline cursor-pointer">
            Đóng
          </button>
        </div>
      )}

      {/* PHẦN 1: MẪU 01 - KÊ KHAI NHIỆM VỤ & MINH CHỨNG */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Bước 1A • Bảng kê khai nhiệm vụ &amp; Minh chứng (Mẫu số 01)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Kê khai sản phẩm đầu ra, tỷ lệ hoàn thành và đính kèm minh chứng điện tử (Điều 5, Điều
              11).
            </p>
          </div>
          <button
            type="button"
            onClick={() => exportMau01(profile, period, tasks)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <Download className="w-4 h-4 text-blue-600" />
            Xuất Mẫu 01 (.docx)
          </button>
        </div>

        <div className="p-5 space-y-4">
          {!isLocked && (
            <form onSubmit={handleAddTask} className="grid md:grid-cols-12 gap-3 bg-blue-50/50 p-3.5 rounded-xl border border-blue-100">
              <div className="md:col-span-5">
                <input
                  type="text"
                  required
                  value={newTaskName}
                  onChange={(e) => setNewTaskName(e.target.value)}
                  placeholder="Tên nhiệm vụ / sản phẩm công việc..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                />
              </div>
              <div className="md:col-span-4">
                <input
                  type="text"
                  value={newExpectedOutput}
                  onChange={(e) => setNewExpectedOutput(e.target.value)}
                  placeholder="Sản phẩm đầu ra (giáo án, báo cáo...)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <input
                  type="date"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                />
              </div>
              <div className="md:col-span-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full h-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Thêm
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 text-xs uppercase">
                  <th className="p-2.5 text-center border border-slate-200 w-10">STT</th>
                  <th className="p-2.5 text-left border border-slate-200 min-w-[220px]">
                    Nhiệm vụ / Sản phẩm
                  </th>
                  <th className="p-2.5 text-left border border-slate-200 min-w-[160px]">
                    Kết quả thực hiện
                  </th>
                  <th className="p-2.5 text-center border border-slate-200 w-24">% HT</th>
                  <th className="p-2.5 text-center border border-slate-200 w-24">Đúng hạn</th>
                  <th className="p-2.5 text-center border border-slate-200 w-24">Vượt mức</th>
                  <th className="p-2.5 text-left border border-slate-200 min-w-[160px]">
                    Minh chứng
                  </th>
                  {!isLocked && <th className="p-2.5 text-center border border-slate-200 w-12">Xóa</th>}
                </tr>
              </thead>
              <tbody>
                {tasks.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-6 text-center text-slate-400">
                      Chưa có nhiệm vụ nào được kê khai trong kỳ {period.name}. Hãy thêm nhiệm vụ ở
                      trên.
                    </td>
                  </tr>
                ) : (
                  tasks.map((t, idx) => (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="p-2.5 text-center border border-slate-200 font-medium">
                        {idx + 1}
                      </td>
                      <td className="p-2.5 border border-slate-200">
                        <div className="font-medium text-slate-900">{t.task_name}</div>
                        {t.expected_output && (
                          <div className="text-xs text-slate-500 mt-0.5">
                            Đầu ra: {t.expected_output}
                          </div>
                        )}
                      </td>
                      <td className="p-2.5 border border-slate-200">
                        <input
                          type="text"
                          disabled={isLocked}
                          value={t.actual_result ?? ''}
                          onChange={(e) => handleUpdateTask(t.id, { actual_result: e.target.value })}
                          className="w-full px-2 py-1 rounded border border-slate-200 text-xs"
                        />
                      </td>
                      <td className="p-2.5 text-center border border-slate-200">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          disabled={isLocked}
                          value={t.completion_percent}
                          onChange={(e) =>
                            handleUpdateTask(t.id, {
                              completion_percent: Math.min(100, Math.max(0, Number(e.target.value))),
                            })
                          }
                          className="w-16 px-2 py-1 rounded border border-slate-200 text-center text-xs"
                        />
                      </td>
                      <td className="p-2.5 text-center border border-slate-200">
                        <input
                          type="checkbox"
                          disabled={isLocked}
                          checked={t.is_on_time}
                          onChange={(e) => handleUpdateTask(t.id, { is_on_time: e.target.checked })}
                          className="w-4 h-4 accent-blue-600"
                        />
                      </td>
                      <td className="p-2.5 text-center border border-slate-200">
                        <input
                          type="checkbox"
                          disabled={isLocked}
                          checked={t.is_exceeded}
                          onChange={(e) => handleUpdateTask(t.id, { is_exceeded: e.target.checked })}
                          className="w-4 h-4 accent-emerald-600"
                        />
                      </td>
                      <td className="p-2.5 border border-slate-200">
                        <div className="flex flex-col gap-1">
                          {t.evidence_url ? (
                            <a
                              href={t.evidence_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs text-blue-600 underline truncate max-w-[150px]"
                            >
                              {t.evidence_name || 'Xem minh chứng'}
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400">Chưa có file</span>
                          )}
                          {!isLocked && (
                            <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 hover:text-blue-600 cursor-pointer">
                              {uploadingId === t.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <FileUp className="w-3 h-3" />
                              )}
                              <span>Tải file lên</span>
                              <input
                                type="file"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleUploadEvidence(t.id, file);
                                }}
                              />
                            </label>
                          )}
                        </div>
                      </td>
                      {!isLocked && (
                        <td className="p-2.5 text-center border border-slate-200">
                          <button
                            type="button"
                            onClick={() => handleDeleteTask(t.id)}
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span>
              Tổng nhiệm vụ: <strong>{tasks.length}</strong>
            </span>
            <span>
              Hoàn thành TB: <strong>{taskMetrics.completedPct}%</strong>
            </span>
            <span>
              Đúng tiến độ: <strong>{taskMetrics.onTimePct}%</strong>
            </span>
            <span>
              Nhiệm vụ vượt mức: <strong className="text-emerald-700">{taskMetrics.exceededPct}%</strong>{' '}
              (Cần ≥ 30% để xét HTXS)
            </span>
          </div>
        </div>
      </section>

      {/* PHẦN 2: MẪU 02 - BẢNG TỰ ĐÁNH GIÁ THEO KPI */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Bước 1B • Bảng tự đánh giá kết quả theo KPI (Mẫu số 02)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Khung điểm áp dụng cho: <strong>{profile.position_title}</strong>{' '}
              {profile.is_homeroom_teacher && '• Bao gồm 5 tiểu mục Giáo viên chủ nhiệm (10đ)'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {evaluation && (
              <button
                type="button"
                onClick={() => exportMau02(profile, period, evaluation)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <Download className="w-4 h-4 text-blue-600" />
                Xuất Mẫu 02 (.docx)
              </button>
            )}
          </div>
        </div>

        <div className="p-5 space-y-5">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 text-xs uppercase">
                  <th className="p-2.5 text-center border border-slate-200 w-14">Mã</th>
                  <th className="p-2.5 text-left border border-slate-200">Nội dung tiêu chí</th>
                  <th className="p-2.5 text-center border border-slate-200 w-24">Tối đa</th>
                  <th className="p-2.5 text-center border border-slate-200 w-44">
                    Điểm tự chấm (Điều 9)
                  </th>
                  <th className="p-2.5 text-center border border-slate-200 w-24">Tổ chấm</th>
                  <th className="p-2.5 text-center border border-slate-200 w-24">Chính thức</th>
                </tr>
              </thead>
              <tbody>
                <tr className="bg-blue-50/70 font-bold text-slate-900">
                  <td className="p-2.5 text-center border border-slate-200">I</td>
                  <td className="p-2.5 border border-slate-200">Tiêu chuẩn chung</td>
                  <td className="p-2.5 text-center border border-slate-200">30</td>
                  <td className="p-2.5 text-center border border-slate-200 text-blue-700">
                    {commonSelfTotal.toFixed(1)}
                  </td>
                  <td className="p-2.5 text-center border border-slate-200">
                    {evaluation?.common_scores
                      ? COMMON_CRITERIA.reduce(
                          (s, c) => s + Number(evaluation.common_scores[c.id]?.team ?? 0),
                          0
                        ).toFixed(1)
                      : '—'}
                  </td>
                  <td className="p-2.5 text-center border border-slate-200">
                    {evaluation?.common_scores
                      ? COMMON_CRITERIA.reduce(
                          (s, c) => s + Number(evaluation.common_scores[c.id]?.final ?? 0),
                          0
                        ).toFixed(1)
                      : '—'}
                  </td>
                </tr>

                {COMMON_CRITERIA.map((c) => {
                  const val = commonScores[c.id]?.self ?? 0;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="p-2.5 text-center border border-slate-200 font-medium">
                        {c.code}
                      </td>
                      <td className="p-2.5 border border-slate-200">
                        <div className="font-medium text-slate-900">{c.title}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{c.description}</div>
                      </td>
                      <td className="p-2.5 text-center border border-slate-200 font-semibold">
                        {c.maxScore}
                      </td>
                      <td className="p-2.5 border border-slate-200">
                        <div className="flex flex-col items-center gap-1.5">
                          <input
                            type="number"
                            step="0.5"
                            min={0}
                            max={c.maxScore}
                            disabled={isLocked}
                            value={val}
                            onChange={(e) =>
                              updateScore('common', c.id, c.maxScore, Number(e.target.value))
                            }
                            className="w-20 px-2 py-1 rounded border border-slate-300 text-center font-semibold"
                          />
                          {!isLocked && (
                            <div className="flex gap-1">
                              {[1, 0.9, 0.75, 0.5].map((ratio) => (
                                <button
                                  key={ratio}
                                  type="button"
                                  onClick={() =>
                                    updateScore(
                                      'common',
                                      c.id,
                                      c.maxScore,
                                      Number((c.maxScore * ratio).toFixed(1))
                                    )
                                  }
                                  className="px-1.5 py-0.5 text-[10px] rounded bg-slate-100 hover:bg-blue-100 text-slate-600 cursor-pointer"
                                >
                                  {ratio * 100}%
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-2.5 text-center border border-slate-200 text-slate-600">
                        {evaluation?.common_scores?.[c.id]?.team || '—'}
                      </td>
                      <td className="p-2.5 text-center border border-slate-200 font-semibold text-slate-900">
                        {evaluation?.common_scores?.[c.id]?.final || '—'}
                      </td>
                    </tr>
                  );
                })}

                <tr className="bg-blue-50/70 font-bold text-slate-900">
                  <td className="p-2.5 text-center border border-slate-200">II</td>
                  <td className="p-2.5 border border-slate-200">
                    Kết quả thực hiện chức trách, nhiệm vụ được giao
                  </td>
                  <td className="p-2.5 text-center border border-slate-200">70</td>
                  <td className="p-2.5 text-center border border-slate-200 text-blue-700">
                    {taskSelfTotal.toFixed(1)}
                  </td>
                  <td className="p-2.5 text-center border border-slate-200">
                    {evaluation?.task_scores
                      ? taskCriteria
                          .reduce(
                            (s, c) => s + Number(evaluation.task_scores[c.id]?.team ?? 0),
                            0
                          )
                          .toFixed(1)
                      : '—'}
                  </td>
                  <td className="p-2.5 text-center border border-slate-200">
                    {evaluation?.task_scores
                      ? taskCriteria
                          .reduce(
                            (s, c) => s + Number(evaluation.task_scores[c.id]?.final ?? 0),
                            0
                          )
                          .toFixed(1)
                      : '—'}
                  </td>
                </tr>

                {taskCriteria.map((c) => {
                  const isHomeroomGroup = profile.is_homeroom_teacher && c.id === 't4';
                  const val = isHomeroomGroup ? homeroomSelfTotal : taskScores[c.id]?.self ?? 0;
                  return (
                    <>
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="p-2.5 text-center border border-slate-200 font-medium">
                          {c.code}
                        </td>
                        <td className="p-2.5 border border-slate-200">
                          <div className="font-medium text-slate-900">{c.title}</div>
                          <div className="text-xs text-slate-500 mt-0.5">{c.description}</div>
                        </td>
                        <td className="p-2.5 text-center border border-slate-200 font-semibold">
                          {c.maxScore}
                        </td>
                        <td className="p-2.5 border border-slate-200">
                          {isHomeroomGroup ? (
                            <div className="text-center font-bold text-blue-700">
                              {homeroomSelfTotal.toFixed(1)} (Tự cộng 5 mục CN)
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-1.5">
                              <input
                                type="number"
                                step="0.5"
                                min={0}
                                max={c.maxScore}
                                disabled={isLocked}
                                value={val}
                                onChange={(e) =>
                                  updateScore('task', c.id, c.maxScore, Number(e.target.value))
                                }
                                className="w-20 px-2 py-1 rounded border border-slate-300 text-center font-semibold"
                              />
                              {!isLocked && (
                                <div className="flex gap-1">
                                  {[1, 0.9, 0.75, 0.5].map((ratio) => (
                                    <button
                                      key={ratio}
                                      type="button"
                                      onClick={() =>
                                        updateScore(
                                          'task',
                                          c.id,
                                          c.maxScore,
                                          Number((c.maxScore * ratio).toFixed(1))
                                        )
                                      }
                                      className="px-1.5 py-0.5 text-[10px] rounded bg-slate-100 hover:bg-blue-100 text-slate-600 cursor-pointer"
                                    >
                                      {ratio * 100}%
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="p-2.5 text-center border border-slate-200 text-slate-600">
                          {evaluation?.task_scores?.[c.id]?.team || '—'}
                        </td>
                        <td className="p-2.5 text-center border border-slate-200 font-semibold text-slate-900">
                          {evaluation?.task_scores?.[c.id]?.final || '—'}
                        </td>
                      </tr>

                      {isHomeroomGroup &&
                        HOMEROOM_SUBCRITERIA.map((sub) => (
                          <tr key={sub.id} className="bg-amber-50/40 text-xs">
                            <td className="p-2 text-center border border-slate-200 text-amber-800 font-medium">
                              {sub.code}
                            </td>
                            <td className="p-2 border border-slate-200 pl-6">
                              <span className="font-medium text-slate-800">{sub.title}</span>
                              <span className="text-slate-500 block">{sub.description}</span>
                            </td>
                            <td className="p-2 text-center border border-slate-200">{sub.maxScore}</td>
                            <td className="p-2 text-center border border-slate-200">
                              <input
                                type="number"
                                step="0.5"
                                min={0}
                                max={sub.maxScore}
                                disabled={isLocked}
                                value={homeroomScores[sub.id]?.self ?? 0}
                                onChange={(e) =>
                                  updateScore(
                                    'homeroom',
                                    sub.id,
                                    sub.maxScore,
                                    Number(e.target.value)
                                  )
                                }
                                className="w-16 px-2 py-1 rounded border border-slate-300 text-center font-semibold bg-white"
                              />
                            </td>
                            <td className="p-2 text-center border border-slate-200">—</td>
                            <td className="p-2 text-center border border-slate-200">—</td>
                          </tr>
                        ))}
                    </>
                  );
                })}

                <tr className="bg-slate-900 text-white font-bold">
                  <td colSpan={2} className="p-3 border border-slate-700 text-right">
                    TỔNG ĐIỂM ĐÁNH GIÁ KPI
                  </td>
                  <td className="p-3 text-center border border-slate-700">100</td>
                  <td className="p-3 text-center border border-slate-700 text-amber-300 text-base">
                    {totalSelfScore.toFixed(1)}
                  </td>
                  <td className="p-3 text-center border border-slate-700">
                    {evaluation?.total_team_score ? evaluation.total_team_score.toFixed(1) : '—'}
                  </td>
                  <td className="p-3 text-center border border-slate-700 text-emerald-300 text-base">
                    {evaluation?.total_official_score
                      ? evaluation.total_official_score.toFixed(1)
                      : '—'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Gợi ý xếp loại tự động */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <Sparkles className="w-4 h-4 text-blue-600" />
                Tự động đề xuất xếp loại (Điều 13):
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs border ${
                    RATING_COLORS[autoSuggestion.rating as RatingLevel]
                  }`}
                >
                  {RATING_LABELS[autoSuggestion.rating]}
                </span>
              </div>
              <p className="text-xs text-slate-600">{autoSuggestion.reason}</p>
            </div>

            {!isLocked && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveEvaluation(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  Lưu nháp
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveEvaluation(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Nộp lên Tổ (Bước 2)
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tóm tắt căn cứ, thành tích nổi trội (ghi vào Mẫu 05 nếu đề xuất HTXS)
            </label>
            <textarea
              rows={2}
              disabled={isLocked}
              value={basisSummary}
              onChange={(e) => setBasisSummary(e.target.value)}
              placeholder="Ví dụ: Hoàn thành 100% tiết dạy, có sáng kiến/học liệu số được tổ nhân rộng..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
