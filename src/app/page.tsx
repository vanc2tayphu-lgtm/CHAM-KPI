'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import {
  Award,
  CheckCircle2,
  Database,
  FileText,
  KeyRound,
  Loader2,
  School,
  ShieldCheck,
  Users,
} from 'lucide-react';

const QUICK_ACCOUNTS = [
  { label: 'Hiệu trưởng (Hồ Minh Triều)', email: 'hieutruong@thcstayphu.edu.vn', badge: 'Nhóm A' },
  { label: 'Tổ trưởng CM (Trần Thị Lan)', email: 'totruong.toan@thcstayphu.edu.vn', badge: 'Nhóm B' },
  { label: 'Giáo viên GVCN (Lê Minh Tuấn)', email: 'gv.tuan@thcstayphu.edu.vn', badge: 'Nhóm B' },
  { label: 'Tổ trưởng VP (Võ Văn Nam)', email: 'totruong.vp@thcstayphu.edu.vn', badge: 'Nhóm C' },
  { label: 'Nhân viên (Đặng Thị Mai)', email: 'nv.mai@thcstayphu.edu.vn', badge: 'Nhóm C' },
  { label: 'Chi bộ Đảng', email: 'chibo@thcstayphu.edu.vn', badge: 'Bước 4' },
];

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState('hieutruong@thcstayphu.edu.vn');
  const [password, setPassword] = useState('TayPhu@2026');
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setMessage({
          type: 'error',
          text:
            error.message === 'Invalid login credentials'
              ? 'Sai email hoặc mật khẩu (nếu mới cài đặt, hãy bấm "Khởi tạo dữ liệu mẫu" bên dưới).'
              : error.message,
        });
        return;
      }
      router.push('/dashboard');
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleSeed() {
    setSeeding(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/seed', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage({ type: 'error', text: data.error || 'Không thể khởi tạo dữ liệu mẫu' });
      } else {
        setMessage({ type: 'success', text: data.message + ' Mật khẩu mặc định: TayPhu@2026' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Lỗi kết nối máy chủ khi khởi tạo dữ liệu' });
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">
      <div className="max-w-5xl w-full grid md:grid-cols-12 gap-6 items-stretch">
        {/* Cột trái: Giới thiệu quy chế */}
        <div className="md:col-span-6 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-7 text-white flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-medium mb-5">
              <School className="w-4 h-4" />
              UBND XÃ TÂY PHÚ • TRƯỜNG THCS TÂY PHÚ
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight leading-snug">
              Hệ thống Chấm điểm &amp; Đánh giá KPI Viên chức
            </h1>
            <p className="text-blue-100/80 text-sm mt-3 leading-relaxed">
              Số hóa toàn diện Quy chế đánh giá, xếp loại chất lượng viên chức, người lao động ban
              hành kèm theo <strong>Quyết định số 55/QĐ-THCS</strong> (năm học 2026 – 2027).
            </p>

            <div className="mt-6 space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Thang điểm 100 chuẩn hóa:</strong> 30đ Tiêu chí chung + 70đ Kết quả nhiệm
                  vụ theo 6 vị trí việc làm (Nhóm A, B, C &amp; GVCN).
                </span>
              </div>
              <div className="flex items-start gap-3">
                <Users className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Quy trình 5 bước minh bạch:</strong> Cá nhân kê khai → Tổ biểu quyết → Hiệu
                  trưởng duyệt → Chi bộ kết luận → Công khai.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <Award className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Kiểm soát trần 20% HTXS (Điều 15):</strong> Tự động tính hạn mức xuất sắc
                  theo từng nhóm đối tượng tương đồng.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <FileText className="w-5 h-5 text-violet-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Xuất đủ 5 Biểu mẫu Word (.docx):</strong> Mẫu 01 đến Mẫu 05 chuẩn Times New
                  Roman 13pt, sẵn sàng in ký lưu trữ.
                </span>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-white/10 text-xs text-blue-200/70 flex items-center justify-between">
            <span>Căn cứ: NĐ 233/2026/NĐ-CP • TT 30/2026/TT-BGDĐT</span>
            <span>Năm học 2026–2027</span>
          </div>
        </div>

        {/* Cột phải: Form đăng nhập */}
        <div className="md:col-span-6 bg-white rounded-2xl shadow-2xl p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-slate-900 mb-1">
              <ShieldCheck className="w-6 h-6 text-blue-600" />
              <h2 className="text-xl font-bold">Đăng nhập hệ thống</h2>
            </div>
            <p className="text-sm text-slate-500 mb-5">
              Sử dụng tài khoản viên chức Trường THCS Tây Phú để truy cập.
            </p>

            {message && (
              <div
                className={`mb-4 p-3 rounded-lg text-sm border ${
                  message.type === 'error'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                {message.text}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email công vụ</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="ten@thcstayphu.edu.vn"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Mật khẩu</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="••••••••"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-sm transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                Đăng nhập
              </button>
            </form>

            {/* Chọn nhanh tài khoản Demo */}
            <div className="mt-6 pt-5 border-t border-slate-200">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Chọn nhanh tài khoản (MK: TayPhu@2026)
                </span>
                <button
                  type="button"
                  onClick={handleSeed}
                  disabled={seeding}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-800 disabled:opacity-50 cursor-pointer"
                >
                  {seeding ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Database className="w-3.5 h-3.5" />
                  )}
                  Khởi tạo dữ liệu mẫu
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {QUICK_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword('TayPhu@2026');
                    }}
                    className={`text-left px-3 py-2 rounded-lg border text-xs transition flex items-center justify-between cursor-pointer ${
                      email === acc.email
                        ? 'border-blue-500 bg-blue-50 text-blue-800'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <span className="truncate font-medium">{acc.label}</span>
                    <span className="ml-1.5 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] shrink-0">
                      {acc.badge}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
