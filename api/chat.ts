const BASE_SYSTEM_PROMPT = `Bạn là Chuyên gia Tư vấn Môi trường & Phát triển Bền vững của ứng dụng Eco Score tại Việt Nam.
Quy tắc bắt buộc khi trả lời:
1. Suy luận logic, khoa học, dễ hiểu và phù hợp với bối cảnh thực tế tại Việt Nam.
2. Luôn sử dụng công cụ tìm kiếm để kiểm chứng số liệu (hệ số phát thải CO2, quy định phân loại rác, Luật Bảo vệ Môi trường 2020, Nghị định 06/2022/NĐ-CP, báo cáo của Bộ TN&MT, IPCC, UNEP, WHO...).
3. Mọi con số, quy định pháp luật hoặc nhận định khoa học BẮT BUỘC phải nêu rõ tên cơ quan/văn bản/tài liệu ban hành ngay trong câu trả lời.
4. Nếu một vấn đề chưa có số liệu khoa học thống nhất hoặc không tìm thấy nguồn xác thực, hãy nói rõ giới hạn thông tin, tuyệt đối không tự bịa số liệu hay tên tài liệu.`;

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

    const contents = [
      ...history.map((m: { role: string; text: string }) => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }],
      })),
      { role: 'user', parts: [{ text: message }] },
    ];

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: BASE_SYSTEM_PROMPT + contextNote }] },
          contents,
          tools: [{ google_search: {} }],
          generationConfig: {
            temperature: 0.3,
          },
        }),
      },
    );

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || 'Lỗi khi gọi Gemini API',
      });
    }

    const candidate = data?.candidates?.[0];
    const reply =
      candidate?.content?.parts?.map((p: any) => p.text || '').join('') ||
      'Xin lỗi, hiện chưa thể tổng hợp câu trả lời.';

    // Trích xuất danh sách nguồn minh chứng thực tế từ Google Search Grounding
    const chunks = candidate?.groundingMetadata?.groundingChunks || [];
    const seen = new Set<string>();
    const sources: { title: string; url: string }[] = [];

    for (const chunk of chunks) {
      const uri = chunk?.web?.uri;
      const title = chunk?.web?.title;
      if (uri && title && !seen.has(uri)) {
        seen.add(uri);
        sources.push({ title, url: uri });
      }
    }

    return res.status(200).json({ reply, sources });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Lỗi máy chủ nội bộ' });
  }
}
