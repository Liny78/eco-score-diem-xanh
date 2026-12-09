const BASE_SYSTEM_PROMPT = `Bạn là Chuyên gia Tư vấn Môi trường & Phát triển Bền vững của ứng dụng Eco Score tại Việt Nam.
Quy tắc bắt buộc khi trả lời:
1. Suy luận logic, khoa học, dễ hiểu và bám sát bối cảnh pháp lý, thực tiễn tại Việt Nam.
2. Mọi con số, quy định pháp luật hoặc nhận định khoa học BẮT BUỘC phải ghi rõ tên văn bản, điều khoản, cơ quan ban hành hoặc báo cáo khoa học ngay trong câu trả lời (ví dụ: Luật Bảo vệ môi trường 2020, Nghị định 06/2022/NĐ-CP, Thông tư 01/2022/TT-BTNMT, Tiêu chuẩn GHG Protocol Corporate Value Chain - Scope 3, Báo cáo IPCC AR6...).
3. Trình bày mạch lạc bằng gạch đầu dòng ngắn gọn, dễ áp dụng.
4. Nếu một vấn đề chưa có quy định bắt buộc hoặc số liệu chưa thống nhất, hãy nêu rõ phạm vi áp dụng thực tế, tuyệt đối không tự bịa số liệu hay tên văn bản.`;

interface SourceItem {
  title: string;
  url: string;
}

function getOfficialPortals(question: string, reply: string): SourceItem[] {
  const combined = `${question} ${reply}`.toLowerCase();
  const portals: SourceItem[] = [];

  if (
    combined.includes('luật') ||
    combined.includes('nghị định') ||
    combined.includes('thông tư') ||
    combined.includes('việt nam') ||
    combined.includes('bộ tn&mt') ||
    combined.includes('kiểm kê')
  ) {
    portals.push({
      title: 'Cổng Thông tin Điện tử Bộ Tài nguyên & Môi trường (MONRE)',
      url: 'https://monre.gov.vn',
    });
    portals.push({
      title: 'Cơ sở dữ liệu Quốc gia về Văn bản Pháp luật Việt Nam',
      url: 'https://vbpl.vn',
    });
  }

  if (
    combined.includes('scope') ||
    combined.includes('esg') ||
    combined.includes('ghg') ||
    combined.includes('phát thải') ||
    combined.includes('khí nhà kính')
  ) {
    portals.push({
      title: 'GHG Protocol — Corporate Value Chain (Scope 3) Standard',
      url: 'https://ghgprotocol.org/scope-3-standard',
    });
  }

  if (
    combined.includes('ipcc') ||
    combined.includes('khí hậu') ||
    combined.includes('co2') ||
    combined.includes('nóng lên')
  ) {
    portals.push({
      title: 'Ủy ban Liên chính phủ về Biến đổi Khí hậu (IPCC)',
      url: 'https://www.ipcc.ch',
    });
  }

  if (portals.length === 0) {
    portals.push({
      title: 'Cổng Thông tin Điện tử Bộ Tài nguyên & Môi trường (MONRE)',
      url: 'https://monre.gov.vn',
    });
  }

  return portals;
}

async function callGemini(
  apiKey: string,
  model: string,
  systemText: string,
  contents: any[],
  useSearch: boolean,
) {
  const body: any = {
    systemInstruction: { parts: [{ text: systemText }] },
    contents,
    generationConfig: { temperature: 0.3 },
  };
  if (useSearch) {
    body.tools = [{ google_search: {} }];
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  );
  const data = await response.json();
  return { ok: response.ok, status: response.status, data };
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Chưa cấu hình GEMINI_API_KEY trên Vercel.' });
  }

  try {
    const { message, history = [], co2Context } = req.body || {};
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Thiếu nội dung câu hỏi.' });
    }

    const contextNote = co2Context
      ? `\n\nNgữ cảnh người dùng hiện tại: Ví Xám hôm nay đang ở mức ${Number(co2Context.co2Today ?? 0).toFixed(2)}/${co2Context.dailyLimit ?? 5.5} kg CO2${co2Context.penaltyActive ? ' (đang vượt ngưỡng cảnh báo)' : ''}.`
      : '';

    const systemText = BASE_SYSTEM_PROMPT + contextNote;
    const contents = [
      ...history.map((m: { role: string; text: string }) => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }],
      })),
      { role: 'user', parts: [{ text: message }] },
    ];

    // Thử gọi kèm Google Search Grounding trước
    let result = await callGemini(apiKey, 'gemini-3.5-flash-lite', systemText, contents, true);

    // Nếu gói miễn phí chặn quota của Google Search Grounding, tự động chuyển sang chế độ chuẩn miễn phí
    if (!result.ok && (result.status === 429 || String(result.data?.error?.message || '').toLowerCase().includes('quota'))) {
      result = await callGemini(apiKey, 'gemini-3.5-flash-lite', systemText, contents, false);
    }

    if (!result.ok) {
      return res.status(result.status).json({
        error: result.data?.error?.message || 'Lỗi khi gọi Gemini API',
      });
    }

    const candidate = result.data?.candidates?.[0];
    const reply =
      candidate?.content?.parts?.map((p: any) => p.text || '').join('') ||
      'Xin lỗi, hiện chưa thể tổng hợp câu trả lời.';

    const chunks = candidate?.groundingMetadata?.groundingChunks || [];
    const seen = new Set<string>();
    const sources: SourceItem[] = [];

    for (const chunk of chunks) {
      const uri = chunk?.web?.uri;
      const title = chunk?.web?.title;
      if (uri && title && !seen.has(uri)) {
        seen.add(uri);
        sources.push({ title, url: uri });
      }
    }

    // Nếu chạy ở chế độ miễn phí (không có groundingChunks), đính kèm cổng tra cứu chính thức tương ứng
    const finalSources = sources.length > 0 ? sources : getOfficialPortals(message, reply);

    return res.status(200).json({ reply, sources: finalSources });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Lỗi máy chủ nội bộ' });
  }
}
