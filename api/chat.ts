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

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawKey = (process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY || '').trim();
  if (!rawKey) {
    return res.status(500).json({ error: 'Chưa cấu hình API Key trên Vercel.' });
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

    // Tự động dùng Groq nếu mã bắt đầu bằng gsk_
    if (rawKey.startsWith('gsk_')) {
      const messages = [
        { role: 'system', content: systemText },
        ...history.map((m: { role: string; text: string }) => ({
          role: m.role === 'user' ? 'user' : 'assistant',
          content: m.text,
        })),
        { role: 'user', content: message },
      ];

      const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${rawKey}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages,
          temperature: 0.3,
          max_tokens: 1024,
        }),
      });

      const groqData = await groqRes.json();
      if (!groqRes.ok) {
        return res.status(groqRes.status).json({
          error: groqData?.error?.message || 'Lỗi khi gọi Groq API',
        });
      }

      const reply =
        groqData?.choices?.[0]?.message?.content ||
        'Xin lỗi, hiện chưa thể tổng hợp câu trả lời.';
      const sources = getOfficialPortals(message, reply);
      return res.status(200).json({ reply, sources });
    }

    // Dự phòng gọi Gemini nếu dùng key của Google AI Studio
    const contents = [
      ...history.map((m: { role: string; text: string }) => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }],
      })),
      { role: 'user', parts: [{ text: message }] },
    ];

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${rawKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemText }] },
          contents,
          generationConfig: { temperature: 0.3 },
        }),
      },
    );

    const geminiData = await geminiRes.json();
    if (!geminiRes.ok) {
      return res.status(geminiRes.status).json({
        error: geminiData?.error?.message || 'Lỗi khi gọi Gemini API',
      });
    }

    const reply =
      geminiData?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') ||
      'Xin lỗi, hiện chưa thể tổng hợp câu trả lời.';
    const sources = getOfficialPortals(message, reply);
    return res.status(200).json({ reply, sources });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Lỗi máy chủ nội bộ' });
  }
}
