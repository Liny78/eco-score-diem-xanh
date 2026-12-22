import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { DAILY_LIMIT_KG, SOFT_LIMIT_KG } from '@/data/constants';

interface Row {
  user_id: string;
  full_name: string | null;
  department: string | null;
  day: string;
  co2_today: number;
}

interface Emp {
  id: string;
  name: string;
  dept: string;
  days: Row[];
  avg: number;
  over: number;
}

type Tab = 'overview' | 'staff';

const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

// Ngày theo giờ Việt Nam (UTC+7), offset = lùi bao nhiêu ngày
function vnDate(offsetDays = 0): string {
  const d = new Date(Date.now() + 7 * 60 * 60 * 1000);
  d.setUTCDate(d.getUTCDate() - offsetDays);
  return d.toISOString().slice(0, 10);
}

// Công thức điểm demo: 100 - (CO2 / giới hạn) x 50
const score = (co2: number) =>
  Math.max(0, Math.min(100, Math.round(100 - (co2 / DAILY_LIMIT_KG) * 50)));

function level(co2: number): { text: string; cls: string } {
  if (co2 <= SOFT_LIMIT_KG) return { text: 'Xanh', cls: 'text-green-700' };
  if (co2 <= DAILY_LIMIT_KG) return { text: 'Vàng', cls: 'text-amber-600' };
  return { text: 'Đỏ', cls: 'text-red-700' };
}

function DayChart({ rows, range }: { rows: Row[]; range: number }) {
  const byDay = new Map<string, number[]>();
  rows.forEach((r) => byDay.set(r.day, [...(byDay.get(r.day) ?? []), r.co2_today]));
  const pts = Array.from({ length: range }, (_, i) => {
    const d = vnDate(range - 1 - i);
    const v = byDay.get(d);
    return { d, v: v ? mean(v) : null };
  });
  const max = Math.max(DAILY_LIMIT_KG * 1.4, ...pts.map((p) => p.v ?? 0));
  return (
    <div>
      <div className="flex items-end gap-0.5 h-36 border-b border-slate-200">
        {pts.map((p) => {
          const color =
            p.v == null
              ? 'bg-slate-200'
              : p.v <= SOFT_LIMIT_KG
                ? 'bg-green-700'
                : p.v <= DAILY_LIMIT_KG
                  ? 'bg-amber-500'
                  : 'bg-red-700';
          return (
            <div
              key={p.d}
              title={`${p.d}: ${p.v == null ? 'chưa có dữ liệu' : p.v.toFixed(1) + ' kg CO₂'}`}
              className={`flex-1 ${color}`}
              style={{ height: p.v == null ? '1px' : `${Math.max(2, (p.v / max) * 100)}%` }}
            />
          );
        })}
      </div>
      <p className="text-xs text-slate-500 mt-2">
        Mỗi cột là CO₂ trung bình của một ngày. Xanh ≤ {SOFT_LIMIT_KG} kg · Vàng ≤ {DAILY_LIMIT_KG} kg · Đỏ &gt; {DAILY_LIMIT_KG} kg.
      </p>
    </div>
  );
}

export default function ManagerApp({ onLogout }: { onLogout: () => void }) {
  const [range, setRange] = useState(30);
  const [tab, setTab] = useState<Tab>('overview');
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selId, setSelId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('manager_daily')
      .select('user_id, full_name, department, day, co2_today')
      .gte('day', vnDate(range - 1))
      .order('day');
    if (err) setError(err.message);
    else setRows((data ?? []).map((r) => ({ ...r, co2_today: Number(r.co2_today) || 0 })));
    setLoading(false);
  }, [range]);

  useEffect(() => {
    void load();
  }, [load]);

  const emps = useMemo<Emp[]>(() => {
    const m = new Map<string, Emp>();
    rows.forEach((r) => {
      const e = m.get(r.user_id) ?? {
        id: r.user_id,
        name: r.full_name || '(chưa đặt tên)',
        dept: r.department || '—',
        days: [],
        avg: 0,
        over: 0,
      };
      e.days.push(r);
      m.set(r.user_id, e);
    });
    return [...m.values()]
      .map((e) => {
        const v = e.days.map((d) => d.co2_today);
        return { ...e, avg: mean(v), over: v.filter((x) => x > DAILY_LIMIT_KG).length };
      })
      .sort((a, b) => a.avg - b.avg);
  }, [rows]);

  const depts = useMemo(() => {
    const m = new Map<string, { n: number; v: number[] }>();
    emps.forEach((e) => {
      const d = m.get(e.dept) ?? { n: 0, v: [] };
      d.n += 1;
      d.v.push(...e.days.map((x) => x.co2_today));
      m.set(e.dept, d);
    });
    return [...m.entries()];
  }, [emps]);

  const vals = rows.map((r) => r.co2_today);
  const within = vals.length ? Math.round((vals.filter((v) => v <= DAILY_LIMIT_KG).length / vals.length) * 100) : 0;
  const sel = emps.find((e) => e.id === selId) ?? null;

  const exportCsv = () => {
    const lines = [
      'Họ tên,Phòng ban,Ngày,CO2 (kg)',
      ...rows.map((r) => `"${r.full_name ?? ''}","${r.department ?? ''}",${r.day},${r.co2_today}`),
    ];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = `eco-score-${vnDate()}.csv`;
    a.click();
  };

  const card = 'bg-white border border-slate-200 rounded-md p-4 mb-4';
  const th = 'text-left text-xs uppercase text-slate-500 border-b-2 border-slate-200 p-2';
  const td = 'p-2 border-b border-slate-200';

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 font-sans">
      <header className="bg-[#14304a] text-white px-6 py-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-bold tracking-widest text-lg">ECO-SCORE</div>
          <div className="text-xs opacity-75">Bảng điều khiển quản lý ESG</div>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={range}
            onChange={(e) => setRange(Number(e.target.value))}
            className="rounded px-2 py-1 text-slate-800"
          >
            <option value={7}>7 ngày</option>
            <option value={30}>30 ngày</option>
            <option value={90}>90 ngày</option>
          </select>
          <button onClick={onLogout} className="rounded bg-white/10 px-3 py-1 text-sm hover:bg-white/20">
            Đăng xuất
          </button>
        </div>
      </header>

      <nav className="bg-white border-b border-slate-200 px-6 flex">
        {([['overview', 'Tổng quan'], ['staff', 'Nhân viên']] as const).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-4 py-3 border-b-4 ${
              tab === id ? 'border-green-700 text-[#14304a] font-semibold' : 'border-transparent text-slate-500'
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      <main className="max-w-5xl mx-auto p-6">
        {loading && <div className={card}>Đang tải dữ liệu...</div>}
        {error && <div className={`${card} text-red-700`}>Không đọc được dữ liệu: {error}</div>}
        {!loading && !error && rows.length === 0 && (
          <div className={card}>Chưa có dữ liệu trong khoảng thời gian này. Hãy để nhân viên nhập hoạt động trong ứng dụng.</div>
        )}

        {!loading && rows.length > 0 && tab === 'overview' && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              {[
                [String(emps.length), 'Nhân viên có dữ liệu'],
                [`${mean(vals).toFixed(1)} kg`, 'CO₂ TB / người / ngày'],
                [`${within}%`, 'Ngày trong giới hạn'],
                [`${vals.reduce((a, b) => a + b, 0).toFixed(0)} kg`, 'Tổng CO₂'],
              ].map(([big, small]) => (
                <div key={small} className="bg-white border border-slate-200 rounded-md p-4">
                  <div className="text-2xl font-bold text-[#14304a]">{big}</div>
                  <div className="text-xs uppercase text-slate-500">{small}</div>
                </div>
              ))}
            </div>
            <div className={card}>
              <h3 className="text-xs uppercase tracking-wider text-slate-500 mb-3">CO₂ trung bình toàn công ty theo ngày</h3>
              <DayChart rows={rows} range={range} />
            </div>
            <div className={card}>
              <h3 className="text-xs uppercase tracking-wider text-slate-500 mb-3">Theo phòng ban</h3>
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className={th}>Phòng ban</th><th className={th}>Nhân viên</th>
                    <th className={th}>CO₂ TB / ngày</th><th className={th}>Điểm</th><th className={th}>Mức</th>
                  </tr>
                </thead>
                <tbody>
                  {depts.map(([name, d]) => {
                    const a = mean(d.v);
                    const l = level(a);
                    return (
                      <tr key={name}>
                        <td className={td}>{name}</td><td className={td}>{d.n}</td>
                        <td className={td}>{a.toFixed(1)} kg</td><td className={td}>{score(a)}</td>
                        <td className={`${td} font-semibold ${l.cls}`}>{l.text}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {!loading && rows.length > 0 && tab === 'staff' && (
          <>
            <div className={card}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs uppercase tracking-wider text-slate-500">Xếp hạng nhân viên (CO₂ thấp nhất xếp trước)</h3>
                <button onClick={exportCsv} className="rounded border border-slate-300 px-3 py-1 text-sm">Xuất CSV</button>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className={th}>#</th><th className={th}>Họ tên</th><th className={th}>Phòng ban</th>
                    <th className={th}>CO₂ TB / ngày</th><th className={th}>Điểm</th>
                    <th className={th}>Ngày vượt giới hạn</th><th className={th}>Mức</th>
                  </tr>
                </thead>
                <tbody>
                  {emps.map((e, i) => {
                    const l = level(e.avg);
                    return (
                      <tr key={e.id} onClick={() => setSelId(e.id)} className="cursor-pointer hover:bg-green-50">
                        <td className={td}>{i + 1}</td><td className={td}>{e.name}</td><td className={td}>{e.dept}</td>
                        <td className={td}>{e.avg.toFixed(1)} kg</td><td className={td}>{score(e.avg)}</td>
                        <td className={td}>{e.over}</td>
                        <td className={`${td} font-semibold ${l.cls}`}>{l.text}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="text-xs text-slate-500 mt-2">Bấm vào một nhân viên để xem từng ngày.</p>
            </div>

            {sel && (
              <div className={card}>
                <h3 className="text-xs uppercase tracking-wider text-slate-500 mb-3">{sel.name} — CO₂ từng ngày</h3>
                <DayChart rows={sel.days} range={range} />
                <table className="w-full text-sm mt-3">
                  <thead>
                    <tr><th className={th}>Ngày</th><th className={th}>CO₂</th><th className={th}>Điểm</th><th className={th}>Mức</th></tr>
                  </thead>
                  <tbody>
                    {[...sel.days].reverse().map((d) => {
                      const l = level(d.co2_today);
                      return (
                        <tr key={d.day}>
                          <td className={td}>{d.day}</td><td className={td}>{d.co2_today.toFixed(2)} kg</td>
                          <td className={td}>{score(d.co2_today)}</td>
                          <td className={`${td} font-semibold ${l.cls}`}>{l.text}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
