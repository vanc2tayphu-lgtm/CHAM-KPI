'use client';

import { useState } from 'react';
import { GROUP_LABELS, ROLE_LABELS, type KpiGroup, type UserRole } from '@/lib/kpi-config';
import type { Department, Profile } from '@/lib/types';
import { CheckCircle2, Loader2, UserPlus, Users } from 'lucide-react';

interface Props {
  departments: Department[];
  profiles: Profile[];
  onRefresh: () => Promise<void>;
}

export default function StaffManagementTab({ departments, profiles, onRefresh }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('TayPhu@2026');
  const [fullName, setFullName] = useState('');
  const [employeeCode, setEmployeeCode] = useState('');
  const [departmentId, setDepartmentId] = useState(departments[1]?.id ?? departments[0]?.id ?? '');
  const [role, setRole] = useState<UserRole>('teacher');
  const [kpiGroup, setKpiGroup] = useState<KpiGroup>('B');
  const [positionTitle, setPositionTitle] = useState('Giáo viên');
  const [isHomeroom, setIsHomeroom] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          full_name: fullName,
          employee_code: employeeCode,
          department_id: departmentId,
          role,
          kpi_group: kpiGroup,
          position_title: positionTitle,
          is_homeroom_teacher: isHomeroom,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Lỗi tạo nhân sự');
      setEmail('');
      setFullName('');
      setEmployeeCode('');
      await onRefresh();
      setMsg(`Đã thêm viên chức ${data.profile.full_name} thành công!`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Lỗi không xác định');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
          <UserPlus className="w-5 h-5 text-blue-600" />
          Thêm Viên chức / Người lao động mới
        </h3>

        {msg && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {msg}
          </div>
        )}

        <form onSubmit={handleCreate} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Họ và tên *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300"
              placeholder="Nguyễn Văn B"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
                placeholder="b@thcstayphu.edu.vn"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mã VC</label>
              <input
                type="text"
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
                placeholder="VC-010"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tổ công tác</label>
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nhóm KPI</label>
              <select
                value={kpiGroup}
                onChange={(e) => setKpiGroup(e.target.value as KpiGroup)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              >
                {(['A', 'B', 'C'] as KpiGroup[]).map((g) => (
                  <option key={g} value={g}>
                    {GROUP_LABELS[g]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Vai trò</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              >
                {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mật khẩu</label>
              <input
                type="text"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Chức vụ, nhiệm vụ cụ thể
            </label>
            <input
              type="text"
              value={positionTitle}
              onChange={(e) => setPositionTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isHomeroom}
              onChange={(e) => setIsHomeroom(e.target.checked)}
              className="accent-blue-600"
            />
            Kiêm nhiệm Giáo viên chủ nhiệm (Áp dụng 5 tiểu mục GVCN)
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
            Tạo tài khoản viên chức
          </button>
        </form>
      </div>

      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center gap-2 font-bold text-slate-900">
          <Users className="w-5 h-5 text-blue-600" />
          Danh sách Nhân sự Trường THCS Tây Phú ({profiles.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 uppercase text-slate-700">
                <th className="p-2.5 text-left border-b border-slate-200">Họ tên / Email</th>
                <th className="p-2.5 text-left border-b border-slate-200">Tổ</th>
                <th className="p-2.5 text-center border-b border-slate-200">Nhóm</th>
                <th className="p-2.5 text-left border-b border-slate-200">Vai trò</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {profiles.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="p-2.5">
                    <div className="font-semibold text-slate-900">{p.full_name}</div>
                    <div className="text-slate-500">{p.email}</div>
                  </td>
                  <td className="p-2.5">{p.department?.name ?? '—'}</td>
                  <td className="p-2.5 text-center font-bold">{p.kpi_group}</td>
                  <td className="p-2.5">
                    <span>{ROLE_LABELS[p.role]}</span>
                    {p.is_homeroom_teacher && (
                      <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px]">
                        GVCN
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
