import { supabase } from '@/lib/supabase';
import type { DataApi } from './dashboard';

// Bảng quản lý đọc trực tiếp tài khoản nhân viên và hoạt động họ nhập trong app
async function run(query: PromiseLike<{ data: any; error: { message: string } | null }>) {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

async function all(table: string, order: string[]) {
  const rows: any[] = [];
  for (let from = 0; ; from += 1000) {
    let query = supabase.from(table).select('*');
    for (const column of order) query = query.order(column);
    const page = await run(query.range(from, from + 999));
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

// [nhóm trên bảng quản lý, đơn vị, hệ số trừ điểm]
const KIND: Record<string, [string, string, number]> = {
  travel: ['move', 'km', 20],
  meal: ['food', 'lạng', 10],
  power: ['energy', 'giờ', 10],
};

function toEntry(r: any) {
  const [cat, unit, weight] = KIND[r.kind];
  const co2 = +Number(r.co2_kg).toFixed(2);
  const base = String(r.id).startsWith('base-'); // nền điện & nước mỗi ngày
  return {
    cat,
    name: r.detail,
    unit: base ? 'ngày' : unit,
    q: base ? 1 : Number(r.qty ?? 0),
    co2,
    p: Math.max(0, Math.min(100, Math.round(100 - co2 * weight))),
  };
}

export const dataApi: DataApi = async (method, url, body: any) => {
  const kind = url.split('/')[2];
  if (kind === 'data') {
    const [profiles, entries] = await Promise.all([
      all('profiles', ['id']),
      all('eco_entries', ['user_id', 'id']),
    ]);
    const emps = profiles
      .filter((p) => p.role !== 'manager')
      .map((p) => ({
        id: p.id,
        name: p.full_name || `Chưa đặt tên (${p.id.slice(0, 4)})`,
        dept: p.department || 'Chưa rõ',
      }));
    const data: any = {};
    emps.forEach((e) => (data[e.id] = {}));
    entries.forEach((r) => {
      if (data[r.user_id]) (data[r.user_id][r.day] ??= []).push(toEntry(r));
    });
    return { emps, data };
  }
  if (kind === 'suggest') {
    const { data: auth } = await supabase.auth.getSession();
    const raw = await run(
      supabase.from('eco_entries').select('*')
        .eq('user_id', body.emp).gte('day', body.from).lte('day', body.to),
    );
    const rows = raw.map(toEntry);
    if (!rows.length) return { text: 'Chưa có hoạt động nào trong 7 ngày gần nhất.', source: 'none' };
    const res = await fetch('/api/suggest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth.session?.access_token}` },
      body: JSON.stringify({ rows }),
    });
    if (res.ok) return res.json();
    const top = [...rows].sort((a, b) => b.co2 - a.co2).filter((r) => r.co2 > 0).slice(0, 3);
    return {
      text: top.map((r, i) => `${i + 1}. Giảm bớt "${r.name}" (${r.q} ${r.unit}, ${r.co2} kg CO2e).`).join('\n')
        || 'Các hoạt động gần đây phát thải rất thấp. Hãy giữ nhịp này.',
      source: 'rule',
    };
  }
  throw new Error(`Yêu cầu không hỗ trợ: ${method} ${url}`);
};
