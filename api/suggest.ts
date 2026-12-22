// Gợi ý AI cho quản lý (chạy trên Vercel, giữ kín GEMINI_API_KEY)
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).end();
  const url = process.env.VITE_SUPABASE_URL;
  const anon = process.env.VITE_SUPABASE_ANON_KEY;
  const key = process.env.GEMINI_API_KEY;
  if (!url || !anon || !key) return res.status(503).end();

  // Chỉ cho quản lý đã đăng nhập gọi (RLS chỉ trả về hồ sơ mà token được xem)
  const headers = { apikey: anon, Authorization: String(req.headers.authorization ?? '') };
  const me = await fetch(`${url}/auth/v1/user`, { headers });
  if (!me.ok) return res.status(401).end();
  const { id } = await me.json();
  const prof = await fetch(`${url}/rest/v1/profiles?id=eq.${id}&select=role`, { headers });
  if (!prof.ok || (await prof.json())[0]?.role !== 'manager') return res.status(403).end();

  const lines = (req.body?.rows ?? []).slice(0, 100)
    .map((r: any) => `- ${r.name}: ${r.q} ${r.unit}, ${r.co2} kg CO2e, điểm ${r.p}/100`).join('\n');
  const prompt = `Bạn là trợ lý tư vấn giảm phát thải cho nhân viên văn phòng ở Việt Nam.
Hoạt động 7 ngày gần nhất:
${lines}
Đưa ra 4 gợi ý cụ thể, ngắn gọn, làm được ngay để tăng điểm xanh. Không bịa thêm số liệu. Tiếng Việt, không markdown, đánh số 1-4.`;
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  });
  if (!r.ok) return res.status(502).end();
  const j = await r.json();
  const text = (j.candidates?.[0]?.content?.parts ?? []).map((p: any) => p.text || '').join('');
  if (!text) return res.status(502).end();
  res.status(200).json({ text, source: 'ai' });
}
