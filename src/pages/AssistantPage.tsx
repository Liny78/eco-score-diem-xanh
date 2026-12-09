import { useEffect, useRef, useState } from 'react';
import { Send, BookOpen, Lightbulb, ExternalLink, ShieldCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useEco } from '@/context/EcoContext';
import { DAILY_LIMIT_KG } from '@/data/constants';

interface SourceItem {
  title: string;
  url: string;
}

interface ChatMsg {
  id: string;
  role: string;
  content: string;
}

const SOURCES_DELIMITER = '\n\n__ECO_SOURCES__\n';

function serializeContent(text: string, sources?: SourceItem[]): string {
  if (!sources || sources.length === 0) return text;
  return `${text}${SOURCES_DELIMITER}${JSON.stringify(sources)}`;
}

function parseContent(raw: string): { text: string; sources: SourceItem[] } {
  const idx = raw.indexOf(SOURCES_DELIMITER);
  if (idx === -1) return { text: raw, sources: [] };
  const text = raw.slice(0, idx);
  try {
    const parsed = JSON.parse(raw.slice(idx + SOURCES_DELIMITER.length));
    return { text, sources: Array.isArray(parsed) ? parsed : [] };
  } catch {
    return { text, sources: [] };
  }
}

const PROJECT_IDEAS = [
  {
    title: 'Dự án "Trường học không ống hút"',
    desc: 'Thuyết trình về tác hại của ống hút nhựa, làm ống hút giấy/gạo và tuyên truyền trong lớp. Phù hợp môn Sinh học / GDCD.',
    subject: 'Sinh học · GDCD',
  },
  {
    title: 'Thùng compost hữu cơ mini',
    desc: 'Làm thùng ủ phân compost rác hữu cơ từ bếp ăn gia đình/trường, đo nhiệt độ và thời gian phân hủy.',
    subject: 'Hóa học · Nông nghiệp',
  },
  {
    title: 'Bản đồ không khí khu phố',
    desc: 'Dùng cảm biến hoặc dữ liệu mở để đo bụi mịn PM2.5 ở các điểm trường, chợ, công viên rồi vẽ bản đồ.',
    subject: 'Địa lý · Công nghệ',
  },
  {
    title: 'Kiến thức: Phân loại rác 4 nhóm',
    desc: 'Rác tái chế, rác hữu cơ, rác tái sử dụng, rác còn lại — nhớ thuộc để phân loại đúng ở nhà nhé!',
    subject: 'Kiến thức cơ bản',
  },
];

export default function AssistantPage() {
  const { profile } = useEco();
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [showProjects, setShowProjects] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from('chat_messages')
        .select('*')
        .order('created_at', { ascending: true })
        .limit(50);
      if (data && data.length > 0) {
        const first = data[0];
        if (first.role === 'assistant' && first.content.includes('Ví Xanh')) {
          const updatedContent = first.content.replace(/Ví Xanh/g, 'Ví Xám');
          first.content = updatedContent;
          supabase
            .from('chat_messages')
            .update({ content: updatedContent })
            .eq('id', first.id)
            .then();
        }
        setMessages(data);
        return;
      }
      const greeting: Omit<ChatMsg, 'id'> = {
        role: 'assistant',
        content: `Xin chào! Mình là Chuyên gia AI Môi trường của Eco Score 🌱\nHiện Ví Xám của bạn đang ở ${profile.co2Today.toFixed(
          2,
        )}/${DAILY_LIMIT_KG}kg CO2 hôm nay. Bạn có thể hỏi bất kỳ vấn đề nào về khí hậu, hệ số phát thải, phân loại rác hay Luật Bảo vệ Môi trường — mình sẽ tra cứu và đính kèm nguồn minh chứng cụ thể!`,
      };
      const { data: inserted, error } = await supabase
        .from('chat_messages')
        .insert(greeting)
        .select();
      if (!error && inserted) {
        setMessages(inserted);
      } else {
        setMessages([{ id: 'welcome', ...greeting }]);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, thinking]);

  const send = async () => {
    const text = input.trim();
    if (!text || thinking) return;
    setInput('');
    setThinking(true);

    const tempUserId = `u-${Date.now()}`;
    const { data: userMsg, error: userErr } = await supabase
      .from('chat_messages')
      .insert({ role: 'user', content: text })
      .select();

    if (!userErr && userMsg) {
      setMessages((m) => [...m, ...userMsg]);
    } else {
      setMessages((m) => [...m, { id: tempUserId, role: 'user', content: text }]);
    }

    try {
      const historyPayload = messages.slice(-10).map((m) => ({
        role: m.role,
        text: parseContent(m.content).text,
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: historyPayload,
          co2Context: {
            co2Today: profile.co2Today,
            dailyLimit: DAILY_LIMIT_KG,
            penaltyActive: profile.penaltyActive,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Không thể kết nối tới máy chủ AI.');
      }

      const storedContent = serializeContent(data.reply, data.sources);
      const { data: botMsg, error: botErr } = await supabase
        .from('chat_messages')
        .insert({ role: 'assistant', content: storedContent })
        .select();

      if (!botErr && botMsg) {
        setMessages((m) => [...m, ...botMsg]);
      } else {
        setMessages((m) => [
          ...m,
          { id: `a-${Date.now()}`, role: 'assistant', content: storedContent },
        ]);
      }
    } catch (err: any) {
      const errText = `⚠️ ${err?.message || 'Có lỗi xảy ra khi tra cứu tài liệu. Bạn thử hỏi lại nhé!'}`;
      setMessages((m) => [
        ...m,
        { id: `err-${Date.now()}`, role: 'assistant', content: errText },
      ]);
    } finally {
      setThinking(false);
    }
  };

  return (
    <div className="px-4 pt-6 pb-4 flex flex-col h-[calc(100vh-6rem)]">
      <header className="text-center mb-3">
        <h1 className="font-hand text-3xl font-bold text-[#4A3F35]">
          🤖 Trợ lý AI Môi trường
        </h1>
        <p className="text-xs text-[#6E5C4A] mt-0.5 flex items-center justify-center gap-1">
          <ShieldCheck size={14} className="text-[#5C8D46]" />
          Phân tích khoa học · Trích dẫn nguồn xác thực
        </p>
      </header>

      <div className="flex-1 overflow-y-auto nice-scroll space-y-3 pr-1">
        {messages.map((m) => {
          const { text, sources } = parseContent(m.content);
          return (
            <div
              key={m.id}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] px-3.5 py-2.5 text-sm whitespace-pre-line leading-relaxed border-2 border-[#4A3F35] rounded-2xl ${
                  m.role === 'user'
                    ? 'bg-[#D9E8F5] rounded-br-sm'
                    : 'bg-[#D9F0C5] rounded-bl-sm'
                }`}
              >
                <div>{text}</div>

                {sources.length > 0 && (
                  <div className="mt-2.5 pt-2 border-t border-[#4A3F35]/25 space-y-1.5">
                    <p className="text-[11px] font-bold text-[#4A3F35] flex items-center gap-1">
                      📚 Tài liệu minh chứng ({sources.length}):
                    </p>
                    <div className="flex flex-col gap-1">
                      {sources.map((src, idx) => (
                        <a
                          key={`${src.url}-${idx}`}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] bg-[#FFF9EC] hover:bg-[#FCE8B8] text-[#4A3F35] border border-[#4A3F35] rounded-lg px-2 py-1 flex items-center justify-between gap-1.5 transition-colors"
                        >
                          <span className="truncate font-medium">
                            {idx + 1}. {src.title}
                          </span>
                          <ExternalLink size={12} className="shrink-0 text-[#6E5C4A]" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {thinking && (
          <div className="flex justify-start">
            <div className="bg-[#D9F0C5] border-2 border-[#4A3F35] rounded-2xl rounded-bl-sm px-4 py-3">
              <span className="animate-pulse font-hand text-sm">
                Đang suy luận & tra cứu nguồn minh chứng... 🌱
              </span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {showProjects && (
        <div className="card-paper p-3 my-2 animate-pop-in max-h-64 overflow-y-auto nice-scroll">
          <h3 className="font-hand text-lg font-bold flex items-center gap-1.5 mb-2">
            <BookOpen size={16} /> Dự án & kiến thức học tập
          </h3>
          <ul className="space-y-2">
            {PROJECT_IDEAS.map((p) => (
              <li
                key={p.title}
                className="text-xs bg-[#FFF3DC] border-2 border-[#4A3F35] rounded-xl p-2"
              >
                <p className="font-bold text-[#4A3F35]">{p.title}</p>
                <p className="text-[#6E5C4A] mt-0.5">{p.desc}</p>
                <p className="text-[10px] font-bold text-[#B05B3A] mt-1">{p.subject}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="pt-2 flex items-center gap-2">
        <button
          onClick={() => setShowProjects((s) => !s)}
          className="btn-sketch bg-[#FCE8B8] p-2.5 shrink-0"
          aria-label="Ý tưởng dự án"
        >
          <Lightbulb size={20} className="text-[#B07B3A]" />
        </button>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          placeholder="Hỏi chuyên gia môi trường (có trích dẫn nguồn)..."
          className="flex-1 rounded-full border-2 border-[#4A3F35] bg-[#FFFDF6] px-4 py-2.5 text-sm outline-none focus:shadow-[2px_3px_0_rgba(74,63,53,0.9)] transition-shadow"
        />
        <button
          onClick={send}
          disabled={thinking}
          className="btn-sketch bg-[#A7D58A] p-2.5 shrink-0 disabled:opacity-50"
          aria-label="Gửi"
        >
          <Send size={20} className="text-[#4A3F35]" />
        </button>
      </div>
    </div>
  );
}
