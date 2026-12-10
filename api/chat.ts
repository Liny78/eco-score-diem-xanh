const BASE_SYSTEM_PROMPT = `Bạn là Chuyên gia Tư vấn Môi trường & Phát triển Bền vững của ứng dụng Eco Score tại Việt Nam.
Quy tắc bắt buộc khi trả lời:
1. Suy luận logic, khoa học, dễ hiểu và bám sát bối cảnh pháp lý, thực tiễn tại Việt Nam.
2. Mọi con số, quy định pháp luật hoặc nhận định khoa học BẮT BUỘC phải ghi rõ tên văn bản, điều khoản, cơ quan ban hành hoặc báo cáo khoa học ngay trong câu trả lời (ví dụ: Luật Bảo vệ môi trường 2020, Nghị định 06/2022/NĐ-CP, Thông tư 01/2022/TT-BTNMT, Tiêu chuẩn GHG Protocol - Scope 3, Báo cáo IPCC AR6...).
3. Định dạng hiển thị cho khung chat điện thoại:
   - TUYỆT ĐỐI KHÔNG kẻ bảng Markdown (không dùng ký tự |---|), KHÔNG dùng dấu ### hay gạch ngang dài.
   - Chia từng ý rõ ràng bằng số thứ tự (1., 2., 3.) hoặc gạch đầu dòng (•), in đậm tiêu đề ngắn gọn và xuống dòng thoáng giữa các ý.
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

function cleanApiKey(raw: string): string {
  return raw.trim().replace(/^["']+|["']+$/g, '').trim();
}

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function extractKeywords(question: string): string {
  const cleaned = question
    .replace(/[?!.,;:"'()[\]{}]/g, ' ')
    .replace(
      /\b(xin chào|chào bạn|chào|hello|hi|bạn ơi|hỗ trợ|giúp đỡ|cho tôi hỏi|cho mình hỏi|cho em hỏi|hãy giải thích|giải thích giúp|giải thích|cho biết|hỏi về|tìm hiểu về|tôi muốn biết|mình muốn biết|tôi cần|mình cần|cần làm gì để|làm gì để|cải thiện|là gì|là sao|như thế nào|như nào|thế nào|tại sao|vì sao|có phải không|có không|ở đâu|bao nhiêu|giúp mình|giúp tôi|với ạ|nhé|nha|ạ)\b/gi,
      ' ',
    )
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned.length >= 3 ? cleaned : '';
}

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
    const fallbackQuery = keywords || 'giảm phát thải CO2 cá nhân Việt Nam';
    links.push({
      title: `🔍 Tìm thêm trên Google: "${fallbackQuery}"`,
      url: `https://www.google.com/search?q=${encodeURIComponent(fallbackQuery)}`,
    });
    links.push({
      title: 'Cổng Thông tin Điện tử Bộ Tài nguyên & Môi trường (MONRE)',
      url: 'https://monre.gov.vn',
    });
  }

  const seen = new Set<string>();
  return links.filter((item) => {
    if (seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  });
}

async function searchWikipediaVi(
  keywords: string,
): Promise<{ summary: string; title: string; url: string } | null> {
  if (!keywords || keywords.length < 4) return null;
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
    if (!first?.title || first.title.toLowerCase() === 'wikipedia') return null;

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
      url:
        sumData?.content_urls?.desktop?.page ||
        `https://vi.wikipedia.org/wiki/${encodeURIComponent(first.title)}`,
    };
  } catch {
    return null;
  }
}

async function buildFallbackResponse(
  question: string,
  co2Context: Co2Context | undefined,
  missingKey: boolean,
  errorDetail: string,
) {
  const q = question.toLowerCase().trim();
  const keywords = extractKeywords(question);
  const co2 = Number(co2Context?.co2Today ?? 0);
  const limit = Number(co2Context?.dailyLimit ?? 5.5);

  const statusHeader = missingKey
    ? '⚙️ (Chế độ gợi ý nhanh — Máy chủ Vercel chưa gắn GROQ_API_KEY hoặc GEMINI_API_KEY)'
    : `⚡ (Chế độ gợi ý nhanh — Lỗi kết nối AI: ${errorDetail || 'Không xác định'})`;

  let localReply = '';

  if (
    q === 'hỗ trợ' ||
    q === 'xin chào' ||
    q === 'chào' ||
    q === 'hi' ||
    q === 'hello' ||
    q.includes('bạn làm được gì')
  ) {
    localReply =
      `• Chào bạn! Mình có thể hỗ trợ bạn giải đáp mọi thắc mắc về sống xanh, giảm phát thải CO₂ và pháp luật môi trường Việt Nam.\n` +
      `• Ví Xám của bạn hôm nay đang ở mức ${co2.toFixed(2)}/${limit}kg CO₂.\n` +
      `• Bạn có thể hỏi thử: "Cách giảm Ví Xám CO2 nhanh nhất?", "Phân loại rác theo Luật BVMT 2020 như thế nào?" hoặc "Kiểm kê Scope 3 là gì?"`;
  } else if (q.includes('scope 3') || q.includes('esg') || q.includes('phạm vi 3') || q.includes('ghg')) {
    localReply =
      '• Scope 3 (Phạm vi 3) theo tiêu chuẩn GHG Protocol là toàn bộ phát thải gián tiếp trong chuỗi giá trị (nhà cung cấp, vận chuyển hàng hóa, sử dụng và thải bỏ sản phẩm), thường chiếm 70–90% tổng lượng phát thải của doanh nghiệp.\n• Tại Việt Nam, Nghị định 06/2022/NĐ-CP và Thông tư 01/2022/TT-BTNMT hiện quy định kiểm kê bắt buộc chủ yếu tập trung vào Phạm vi 1 & 2 đối với các cơ sở phát thải lớn; Scope 3 chủ yếu áp dụng theo yêu cầu chuỗi cung ứng quốc tế (như CBAM của EU).';
  } else if (q.includes('rác') || q.includes('tái chế') || q.includes('nhựa') || q.includes('phân loại')) {
    localReply =
      '• Theo Điều 75 Luật Bảo vệ môi trường 2020, chất thải rắn sinh hoạt được phân loại thành 3 nhóm chính: (1) Chất thải có khả năng tái sử dụng, tái chế; (2) Chất thải thực phẩm (hữu cơ); (3) Chất thải rắn sinh hoạt khác.\n• Rửa sạch vỏ chai/hộp giấy trước khi gom giúp tăng tỷ lệ tái chế và giảm lượng rác chôn lấp thải khí mê-tan (CH4).';
  } else if (
    q.includes('cải thiện') ||
    q.includes('làm gì') ||
    q.includes('giảm') ||
    q.includes('gợi ý') ||
    q.includes('ví xám')
  ) {
    localReply =
      co2 > limit
        ? `• Ví Xám của bạn đang ở mức ${co2.toFixed(2)}/${limit}kg CO2 (vượt ngưỡng xanh). Để cải thiện từ ngày mai:\n• Giao thông: Thay ô tô/xe máy xăng quãng ngắn bằng xe đạp, đi bộ hoặc xe buýt điện (giảm 70–100% CO2 di chuyển).\n• Ăn uống: Giảm thịt bò/thịt đỏ, ưu tiên rau củ, đậu phụ, cá hoặc thịt gà.\n• Điện năng: Đặt điều hòa 26–27°C kèm quạt gió và tắt hẳn thiết bị chờ.`
        : `• Ví Xám của bạn đang ở mức tốt (${co2.toFixed(2)}/${limit}kg CO2). Để duy trì chuỗi xanh và tích thêm Điểm Xanh:\n• Ưu tiên đi bộ/xe đạp cho quãng đường dưới 3km (vừa 0kg CO2 vừa cộng calo sang mục Sức khỏe).\n• Hạn chế đồ ăn nhiều phát thải như thịt bò và giữ điều hòa ở 26–27°C.\n• Đảm bảo mỗi ngày có ít nhất 1 ghi nhận hợp lệ trước 00:00 để hệ thống tự động cộng +15 Điểm Xanh!`;
  } else if (q.includes('đi lại') || q.includes('xe') || q.includes('giao thông') || q.includes('xăng')) {
    localReply = `• Với Ví Xám đang ở ${co2.toFixed(2)}/${limit}kg CO2 hôm nay, giảm phát thải giao thông là cách hạ điểm nhanh nhất:\n• Dưới 3km: ưu tiên đi bộ hoặc xe đạp (0g CO2/km).\n• 3–10km: xe máy điện hoặc xe buýt giúp giảm 70–85% phát thải so với ô tô xăng cá nhân.`;
  } else if (q.includes('ăn') || q.includes('thịt') || q.includes('thực phẩm') || q.includes('rau')) {
    localReply =
      '• Theo tổng hợp từ IPCC và Our World in Data, thịt bò có cường độ phát thải cao nhất (do khí mê-tan từ gia súc nhai lại và chuyển đổi đất), cao gấp nhiều lần so với thịt gà, cá hoặc đạm thực vật.\n• Thay 1–2 bữa thịt đỏ/tuần bằng rau củ, đậu phụ hoặc cá giúp giảm đáng kể dấu chân carbon cá nhân.';
  } else if (q.includes('điện') || q.includes('điều hòa') || q.includes('năng lượng')) {
    localReply =
      '• Theo khuyến nghị tiết kiệm điện của EVN: đặt điều hòa ở 26–27°C kết hợp quạt gió, vệ sinh lưới lọc định kỳ và tắt hẳn các thiết bị ở chế độ chờ giúp giảm 15–30% điện năng tiêu thụ mỗi tháng.';
  }

  const wiki = !localReply ? await searchWikipediaVi(keywords) : null;

  let reply = '';
  const extraSources: SourceItem[] = [];

  if (localReply) {
    reply = `${statusHeader}\n\n${localReply}`;
  } else if (wiki) {
    reply =
      `${statusHeader}\n\n` +
      `📌 Tóm tắt nhanh về "${wiki.title}":\n${wiki.summary}\n\n` +
      `🔎 Bạn có thể bấm link Wikipedia hoặc link tìm kiếm Google bên dưới để xem thêm tài liệu đầy đủ nhé.`;
    extraSources.push({ title: `📖 Wikipedia: ${wiki.title}`, url: wiki.url });
  } else {
    reply =
      `${statusHeader}\n\n` +
      `• Bạn có thể hỏi cụ thể hơn về: phân loại rác theo Luật BVMT 2020, cách giảm Ví Xám CO2, tiết kiệm điện EVN hoặc kiểm kê khí nhà kính Scope 1-2-3.\n` +
      `• Hoặc bấm trực tiếp vào các đường dẫn tra cứu bên dưới để xem tài liệu chính thống nhé!`;
  }

  const sources = [...extraSources, ...buildSmartLinks(question, reply, true)];
  return { reply, sources };
}

async function discoverActiveGroqModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetchWithTimeout(
      'https://api.groq.com/openai/v1/models',
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${apiKey}` },
      },
      6000,
    );
    if (!res.ok) return [];
    const data = await res.json();
    const list = Array.isArray(data?.data) ? data.data : [];
    const blocked = ['whisper', 'tts', 'orpheus', 'guard', 'safeguard', 'embed'];
    return list
      .map((m: any) => String(m?.id || ''))
      .filter(
        (id: string) =>
          id.length > 0 && !blocked.some((word) => id.toLowerCase().includes(word)),
      );
  } catch {
    return [];
  }
}

async function callGroq(
  apiKey: string,
  model: string,
  systemText: string,
  history: any[],
  message: string,
): Promise<{ text: string | null; error?: string }> {
  try {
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

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data?.error?.message || `HTTP ${res.status}`;
      return { text: null, error: `Groq(${model}): ${msg}` };
    }
    const text = data?.choices?.[0]?.message?.content;
    return typeof text === 'string' && text.trim()
      ? { text: text.trim() }
      : { text: null, error: `Groq(${model}): Phản hồi rỗng` };
  } catch (err: any) {
    return { text: null, error: `Groq(${model}): ${err?.message || 'Timeout'}` };
  }
}

async function callGemini(
  apiKey: string,
  model: string,
  systemText: string,
  history: any[],
  message: string,
): Promise<{ text: string | null; error?: string }> {
  try {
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

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data?.error?.message || `HTTP ${res.status}`;
      return { text: null, error: `Gemini(${model}): ${msg}` };
    }
    const text = data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('');
    return typeof text === 'string' && text.trim()
      ? { text: text.trim() }
      : { text: null, error: `Gemini(${model}): Phản hồi rỗng` };
  } catch (err: any) {
    return { text: null, error: `Gemini(${model}): ${err?.message || 'Timeout'}` };
  }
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

    const rawGroq = (
      process.env.GROQ_API_KEY ||
      process.env.VITE_GROQ_API_KEY ||
      ''
    ).trim();
    const rawGemini = (
      process.env.GEMINI_API_KEY ||
      process.env.VITE_GEMINI_API_KEY ||
      process.env.GOOGLE_API_KEY ||
      ''
    ).trim();

    const groqKeys = [
      ...rawGroq.split(',').map(cleanApiKey).filter(Boolean),
      ...rawGemini.split(',').map(cleanApiKey).filter((k) => k.startsWith('gsk_')),
    ];
    const geminiKeys = rawGemini
      .split(',')
      .map(cleanApiKey)
      .filter((k) => k && !k.startsWith('gsk_'));

    const missingKey = groqKeys.length === 0 && geminiKeys.length === 0;

    const contextNote = co2Context
      ? `\n\nNgữ cảnh người dùng hiện tại: Ví Xám hôm nay đang ở mức ${Number(co2Context.co2Today ?? 0).toFixed(2)}/${co2Context.dailyLimit ?? 5.5} kg CO2${co2Context.penaltyActive ? ' (đang vượt ngưỡng cảnh báo)' : ''}.`
      : '';
    const systemText = BASE_SYSTEM_PROMPT + contextNote;

    let aiReply: string | null = null;
    const errors: string[] = [];

    const preferredGroqModels = [
      'openai/gpt-oss-120b',
      'openai/gpt-oss-20b',
      'qwen/qwen3.8-27b',
      'qwen/qwen3-32b',
      'meta-llama/llama-4-scout-17b-16e-instruct',
    ];

    for (const k of groqKeys) {
      if (aiReply) break;

      for (const model of preferredGroqModels) {
        const r = await callGroq(k, model, systemText, history, message);
        if (r.text) {
          aiReply = r.text;
          break;
        }
        if (r.error) errors.push(r.error);
      }

      // Nếu tất cả model mặc định đều đổi tên, tự động lấy danh sách model trực tiếp từ tài khoản Groq
      if (!aiReply) {
        const liveModels = await discoverActiveGroqModels(k);
        for (const model of liveModels.slice(0, 3)) {
          if (preferredGroqModels.includes(model)) continue;
          const r = await callGroq(k, model, systemText, history, message);
          if (r.text) {
            aiReply = r.text;
            break;
          }
          if (r.error) errors.push(r.error);
        }
      }
    }

    for (const k of geminiKeys) {
      if (aiReply) break;
      const g1 = await callGemini(k, 'gemini-2.5-flash', systemText, history, message);
      if (g1.text) {
        aiReply = g1.text;
        break;
      }
      if (g1.error) errors.push(g1.error);

      const g2 = await callGemini(k, 'gemini-2.5-flash-lite', systemText, history, message);
      if (g2.text) {
        aiReply = g2.text;
        break;
      }
      if (g2.error) errors.push(g2.error);
    }

    if (aiReply) {
      const sources = buildSmartLinks(message, aiReply, true);
      return res.status(200).json({ reply: aiReply, sources });
    }

    const fallback = await buildFallbackResponse(message, co2Context, missingKey, errors[0] || '');
    return res.status(200).json(fallback);
  } catch (err: any) {
    const msg = typeof req.body?.message === 'string' ? req.body.message : 'môi trường';
    const fallback = await buildFallbackResponse(
      msg,
      req.body?.co2Context,
      false,
      err?.message || 'Lỗi xử lý server',
    );
    return res.status(200).json(fallback);
  }
}
