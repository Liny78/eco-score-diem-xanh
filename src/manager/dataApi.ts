import { supabase } from '@/lib/supabase';
import type { DataApi } from './dashboard';

// Thay cho server.js: cùng các "đường dẫn" nhưng dữ liệu nằm trong Supabase
async function run(query: PromiseLike<{ data: any; error: { message: string } | null }>) {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

async function all(table: string) {
  const rows: any[] = [];
  for (let from = 0; ; from += 1000) {
    const page = await run(supabase.from(table).select('*').order('id').range(from, from + 999));
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

const toRow = (emp: number, date: string, e: any) => ({
  emp_id: emp, date, cat: e.cat, name: e.name, unit: e.unit, q: e.q, co2: e.co2, p: e.p,
});

const wipe = () => run(supabase.from('esg_employees').delete().gt('id', 0)); // entries tự xóa theo

export const dataApi: DataApi = async (method, url, body: any) => {
  const [, , kind, id] = url.split('/');
  if (kind === 'data') {
    const [emps, entries] = await Promise.all([all('esg_employees'), all('esg_entries')]);
    const data: any = {};
    emps.forEach((e) => (data[e.id] = {}));
    entries.forEach((r) => ((data[r.emp_id] ??= {})[r.date] ??= []).push(r));
    return { emps, data };
  }
  if (kind === 'emps' && method === 'POST')
    return run(supabase.from('esg_employees').insert({ name: body.name, dept: body.dept }).select().single());
  if (kind === 'emps') return run(supabase.from('esg_employees').delete().eq('id', Number(id)));
  if (kind === 'entries' && method === 'POST')
    return run(supabase.from('esg_entries').insert(toRow(body.emp, body.date, body)));
  if (kind === 'entries') return run(supabase.from('esg_entries').delete().eq('id', Number(id)));
  if (kind === 'all') return wipe();
  if (kind === 'import') {
    await wipe();
    for (const e of body.emps) {
      const saved = await run(
        supabase.from('esg_employees').insert({ name: e.name, dept: e.dept }).select().single(),
      );
      const rows = Object.entries<any[]>(body.data[e.id]).flatMap(([date, list]) =>
        list.map((x) => toRow(saved.id, date, x)),
      );
      await run(supabase.from('esg_entries').insert(rows));
    }
    return { ok: true };
  }
  if (kind === 'suggest') {
    const rows = await run(
      supabase.from('esg_entries').select('name,unit,q,co2,p')
        .eq('emp_id', body.emp).gte('date', body.from).lte('date', body.to),
    );
    if (!rows.length) return { text: 'Chưa có hoạt động nào trong 7 ngày gần nhất.', source: 'none' };
    const { data } = await supabase.auth.getSession();
    const res = await fetch('/api/suggest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session?.access_token}` },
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
  throw new Error('Yêu cầu không hỗ trợ: ' + url);
};
