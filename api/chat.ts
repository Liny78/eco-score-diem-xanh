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

interface Co2Context {
  co2Today?: number;
  dailyLimit?: number;
  penaltyActive?: boolean;
}

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

// Lọc từ khóa cốt lõi từ câu hỏi tiếng Việt để đưa vào link Google & tra Wikipedia
function extractKeywords(question: string): string {
  const cleaned = question
    .replace(/[?!.,;:"'()[\]{}]/g, ' ')
    .replace(
      /\b(xin chào|chào bạn|bạn ơi|cho tôi hỏi|cho mình hỏi|cho em hỏi|hãy giải thích|giải thích giúp|giải thích|cho biết|hỏi về|tìm hiểu về|tôi muốn biết|mình muốn biết|là gì|là sao|như thế nào|thế nào|tại sao|vì sao|có phải không|có không|ở đâu|bao nhiêu|giúp mình|giúp tôi|với ạ|nhé|nha|ạ)\b/gi,
      ' ',
    )
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned.length >= 2 ? cleaned : question.trim();
}

// Tạo danh sách link Google & cổng thông tin chính thống theo từ khóa
function buildSmartLinks(question: string, replyText: string, includeGoogleSearch: boolean): SourceItem[] {
  const keywords = extractKeywords(question);
  const combined = `${question} ${replyText}`.toLowerCase();
  const links: SourceItem[] = [];

  if (includeGoogleSearch && keywords) {
    links.push({
      title: `🔍 Tìm trên Google: "${keywords}"`,
      url: `https://www.google.com/search?q=${encodeURIComponent(keywords)}`,
    });
    links.push({
      title: `📜 Tìm trên cổng Luật & Bộ TN&MT: "${keywords}"`,
      url: `https://www.google.com/search?q=${encodeURIComponent(`${keywords} site:monre.gov.vn OR site:vbpl.vn`)}`,
    });
  }

  if (
    combined.includes('scope') ||
    combined.includes('esg') ||
    combined.includes('ghg') ||
    combined.includes('kiểm kê')
  ) {
    links.push({
      title: 'GHG Protocol — Corporate Value Chain (Scope 3) Standard',
      url: 'https://ghgprotocol.org/scope-3-standard',
    });
  }

  if (
    combined.includes('luật') ||
    combined.includes('nghị định') ||
    combined.includes('thông tư') ||
    combined.includes('phân loại rác') ||
    combined.includes('việt nam')
  ) {
    links.push({
      title: 'Cổng Thông tin Điện tử Bộ Tài nguyên & Môi trường (MONRE)',
      url: 'https://monre.gov.vn',
    });
    links.push({
      title: 'Cơ sở dữ liệu Quốc gia về Văn bản Pháp luật (VBPL)',
      url: 'https://vbpl.vn',
    });
  }

  if (combined.includes('ipcc') || combined.includes('khí hậu') || combined.includes('co2')) {
    links.push({
      title: 'Ủy ban Liên chính phủ về Biến đổi Khí hậu (IPCC)',
      url: 'https://www.ipcc.ch',
    });
  }

  if (links.length === 0) {
    links.push({
      title: `🔍 Tìm thêm trên Google: "${keywords}"`,
      url: `https://www.google.com/search?q=${encodeURIComponent(keywords)}`,
    });
    links.push({
      title: 'Cổng Thông tin Điện tử Bộ Tài nguyên & Môi trường (MONRE)',
      url: 'https://monre.gov.vn',
    });
  }

  // Lọc trùng URL
  const seen = new Set<string>();
  return links.filter((item) => {
    if (seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  });
}

// Tra cứu nhanh Wikipedia Tiếng Việt (miễn phí vĩnh viễn, không cần API key)
async function searchWikipediaVi(keywords: string): Promise<{ summary: string; title: string; url: string } | null> {
  try {
    const searchUrl = `https://vi.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      keywords,
    )}&format=json&srlimit=1&utf8=1`;
    const sRes = await fetchWithTimeout(
      searchUrl,
      { headers: { 'User-Agent': 'EcoScoreApp/1.0 (https://vercel.app)' } },
      3000,
    );
    if (!sRes.ok) return null;
    const sData = await sRes.json();
    const first = sData?.query?.search?.[0];
    if (!first?.title) return null;

    const sumUrl = `https://vi.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(first.title)}`;
    const sumRes = await fetchWithTimeout(
      sumUrl,
      { headers: { 'User-Agent': 'EcoScoreApp/1.0 (https://vercel.app)' } },
      3000,
    );
    if (!sumRes.ok) return null;
    const sumData = await sumRes.json();
    if (!sumData?.extract) return null;

    return {
      title: sumData.title || first.title,
      summary: sumData.extract,
      url: sumData?.content_urls?.desktop?.page || `https://vi.wikipedia.org/wiki/${encodeURIComponent(first.title)}`,
    };
  } catch {
    return null;
  }
}

// Tầng 4: Trợ lý dự phòng không bao giờ hết lượt
async function buildFallbackResponse(question: string, co2Context?: Co2Context) {
  const q = question.toLowerCase();
  const keywords = extractKeywords(question);
  const co2 = Number(co2Context?.co2Today ?? 0);
  const limit = Number(co2Context?.dailyLimit ?? 5.5);

  let localReply = '';

  if (q.includes('scope 3') || q.includes('esg') || q.includes('phạm vi 3') || q.includes('ghg')) {
    localReply =
      '• Scope 3 (Phạm vi 3) theo tiêu chuẩn GHG Protocol là toàn bộ phát thải gián tiếp trong chuỗi giá trị (nhà cung cấp, vận chuyển hàng hóa, sử dụng và thải bỏ sản phẩm), thường chiếm 70–90% tổng lượng phát thải của doanh nghiệp.\n• Tại Việt Nam, Nghị định 06/2022/NĐ-CP và Thông tư 01/2022/TT-BTNMT hiện quy định kiểm kê bắt buộc chủ yếu tập trung vào Phạm vi 1 & 2 đối với các cơ sở phát thải lớn; Scope 3 chủ yếu áp dụng theo yêu cầu chuỗi cung ứng quốc tế (như CBAM của EU).';
  } else if (q.includes('rác') || q.includes('tái chế') || q.includes('nhựa') || q.includes('phân loại')) {
    localReply =
      '• Theo Điều 75 Luật Bảo vệ môi trường 2020, chất thải rắn sinh hoạt được phân loại thành 3 nhóm chính: (1) Chất thải có khả năng tái sử dụng, tái chế; (2) Chất thải thực phẩm (hữu cơ); (3) Chất thải rắn sinh hoạt khác.\n• Rửa sạch vỏ chai/hộp giấy trước khi gom giúp tăng tỷ lệ tái chế và giảm lượng rác chôn lấp thải khí mê-tan (CH4).';
  } else if (q.includes('đi lại') || q.includes('xe') || q.includes('giao thông') || q.includes('xăng')) {
    localReply = `• Với Ví Xám đang ở ${co2.toFixed(2)}/${limit}kg CO2 hôm nay, giảm phát thải giao thông là cách hạ điểm nhanh nhất:\n• Dưới 3km: ưu tiên đi bộ hoặc xe đạp (0g CO2/km).\n• 3–10km: xe máy điện hoặc xe buýt giúp giảm 70–85% phát thải so với ô tô xăng cá nhân.`;
  } else if (q.includes('ăn') || q.includes('thịt') || q.includes('thực phẩm') || q.includes('rau')) {
    localReply =
      '• Theo tổng hợp từ IPCC và Our World in Data, thịt bò có cường độ phát thải cao nhất (do khí mê-tan từ gia súc nhai lại và chuyển đổi đất), cao gấp nhiều lần so với thịt gà, cá hoặc đạm thực vật.\n• Thay 1–2 bữa thịt đỏ/tuần bằng rau củ, đậu phụ hoặc cá giúp giảm đáng kể dấu chân carbon cá nhân.';
  } else if (q.includes('điện') || q.includes('điều hòa') || q.includes('năng lượng')) {
    localReply =
      '• Theo khuyến nghị tiết kiệm điện của EVN: đặt điều hòa ở 26–27°C kết hợp quạt gió, vệ sinh lưới lọc định kỳ và tắt hẳn các thiết bị ở chế độ chờ giúp giảm 15–30% điện năng tiêu thụ mỗi tháng.';
  } else if (q.includes('phạt') || q.includes('ví xám') || q.includes('chốt sổ')) {
    localReply = co2Context?.penaltyActive
      ? `• Ví Xám của bạn đang vượt ngưỡng ${limit}kg CO2 (hiện tại ${co2.toFixed(2)}kg), khiến khách ở Quán ăn Việt Nam đến chậm và giảm tip. Hãy giữ mức phát thải thấp hơn vào ngày mai khi chốt sổ để gỡ phạt nhé!`
      : `• Ví Xám hiện đang ở mức ${co2.toFixed(2)}/${limit}kg CO2. Giữ dưới ngưỡng ${limit}kg khi chốt sổ mỗi ngày sẽ giúp quán ăn tránh bị phạt và nhận thêm thưởng Tre Xanh.`;
  }

  const wiki = !localReply ? await searchWikipediaVi(keywords) : null;

  let reply = '';
  const extraSources: SourceItem[] = [];

  if (localReply) {
    reply =
      `⚡ (Chế độ tra cứu nhanh — AI đang tạm chạm hạn mức miễn phí trong ngày)\n\n${localReply}\n\n` +
      `🔎 Từ khóa gợi ý: "${keywords}" — bạn có thể bấm trực tiếp các thẻ tìm kiếm Google & cổng chính thống bên dưới để đọc chi tiết hơn nhé!`;
  } else if (wiki) {
    reply =
      `⚡ (Chế độ tra cứu nhanh — AI đang tạm chạm hạn mức miễn phí trong ngày)\n\n` +
      `📌 Tóm tắt nhanh về "${wiki.title}":\n${wiki.summary}\n\n` +
      `🔎 Bạn có thể bấm link Wikipedia hoặc link tìm kiếm Google bên dưới để xem thêm tài liệu đầy đủ cho từ khóa "${keywords}".`;
    extraSources.push({ title: `📖 Wikipedia: ${wiki.title}`, url: wiki.url });
  } else {
    reply =
      `⚡ Hiện AI đang tạm hết lượt miễn phí trong ngày (sẽ tự mở lại vào ngày mai), nên mình đã tách sẵn từ khóa cốt lõi **"${keywords}"** giúp bạn!\n\n` +
      `Bạn bấm trực tiếp vào các đường dẫn tìm kiếm Google và cổng thông tin chính thống bên dưới để xem ngay kết quả chuẩn xác nhất nhé.`;
  }

  const sources = [...extraSources, ...buildSmartLinks(question, reply, true)];
  return { reply, sources };
}

async function callGroq(apiKey: string, model: string, systemText: string, history: any[], message: string) {
  const messages = [
    { role: 'system', content: systemText },
    ...history.map((m: { role: string; text: string }) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.text,
    })),
    { role: 'user', content: message },
  ];

  const res = await fetchWithTimeout(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.3,
        max_tokens: 1024,
      }),
    },
    12000,
  );

  const data = await res.json();
  if (!res.ok) return null;
  const text = data?.choices?.[0]?.message?.content;
  return typeof text === 'string' && text.trim() ? text.trim() : null;
}

async function callGemini(apiKey: string, model: string, systemText: string, history: any[], message: string) {
  const contents = [
    ...history.map((m: { role: string; text: string }) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }],
    })),
    { role: 'user', parts: [{ text: message }] },
  ];

  const res = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemText }] },
        contents,
        generationConfig: { temperature: 0.3 },
      }),
    },
    12000,
  );

  const data = await res.json();
  if (!res.ok) return null;
  const text = data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('');
  return typeof text === 'string' && text.trim() ? text.trim() : null;
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { message, history = [], co2Context } = req.body || {};
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Thiếu nội dung câu hỏi.' });
    }

    const envGroq = (process.env.GROQ_API_KEY || '').trim();
    const envGemini = (process.env.GEMINI_API_KEY || '').trim();
    const groqKey = envGroq || (envGemini.startsWith('gsk_') ? envGemini : '');
    const geminiKey = envGemini && !envGemini.startsWith('gsk_') ? envGemini : '';

    const contextNote = co2Context
      ? `\n\nNgữ cảnh người dùng hiện tại: Ví Xám hôm nay đang ở mức ${Number(co2Context.co2Today ?? 0).toFixed(2)}/${co2Context.dailyLimit ?? 5.5} kg CO2${co2Context.penaltyActive ? ' (đang vượt ngưỡng cảnh báo)' : ''}.`
      : '';
    const systemText = BASE_SYSTEM_PROMPT + contextNote;

    let aiReply: string | null = null;

    // Tầng 1: Groq Llama 3.3 70B (chất lượng cao)
    if (groqKey && !aiReply) {
      aiReply = await callGroq(groqKey, 'llama-3.3-70b-versatile', systemText, history, message);
    }

    // Tầng 2: Groq Llama 3.1 8B (hạn mức token miễn phí/ngày rất lớn)
    if (groqKey && !aiReply) {
      aiReply = await callGroq(groqKey, 'llama-3.1-8b-instant', systemText, history, message);
    }

    // Tầng 3: Gemini (nếu có key Gemini dự phòng)
    if (geminiKey && !aiReply) {
      aiReply = await callGemini(geminiKey, 'gemini-2.5-flash', systemText, history, message);
    }

    if (aiReply) {
      const sources = buildSmartLinks(message, aiReply, true);
      return res.status(200).json({ reply: aiReply, sources });
    }

    // Tầng 4: Chế độ tra cứu nhanh + tách từ khóa + Wikipedia + Link Google (không bao giờ lỗi)
    const fallback = await buildFallbackResponse(message, co2Context);
    return res.status(200).json(fallback);
  } catch {
    const msg = typeof req.body?.message === 'string' ? req.body.message : 'môi trường';
    const fallback = await buildFallbackResponse(msg, req.body?.co2Context);
    return res.status(200).json(fallback);
  }
}
