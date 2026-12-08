import { useEffect, useRef, useState } from 'react';
import { Send, Sprout, BookOpen, Lightbulb } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useEco } from '@/context/EcoContext';
import { DAILY_LIMIT_KG } from '@/data/constants';

interface ChatMsg {
  id: string;
  role: string;
  content: string;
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
        setMessages(data);
        return;
      }
      // First visit: seed a friendly greeting
      const greeting: Omit<ChatMsg, 'id'> = {
        role: 'assistant',
        content: `Xin chào! Mình là trợ lý xanh 🌱\nHiện Ví Xanh của bạn đang ở ${profile.co2Today.toFixed(
          2,
        )}/${DAILY_LIMIT_KG}kg CO2 hôm nay. Mình có thể gợi ý lối sống xanh, dự án học tập về môi trường, hoặc giải đáp thắc mắc. Bạn muốn hỏi gì?`,
      };
      const { data: inserted, error } = await supabase
        .from('chat_messages')
        .insert(greeting)
        .select();
      if (!error && inserted) setMessages(inserted);
    };
    load();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, thinking]);

  const answer = (question: string): string => {
    const q = question.toLowerCase();
    const co2 = profile.co2Today;

    if (q.includes('phẠT') || q.includes('phạt') || q.includes('chốt sổ')) {
      return profile.penaltyActive
        ? 'Bạn đang bị phạt vì vượt 5.5kg hôm nay 😢 — khách ở Quán ăn Việt Nam sẽ đến chậm và tip ít hơn. Cách gỡ phạt: chốt sổ lại vào ngày mai với ví xanh nhẹ hơn nhé!'
        : 'Nếu hôm nay bạn vượt 5.5kg khi chốt sổ, quán ăn sẽ bị phạt: khách đến chậm và tiền tip giảm. Hiện bạn đang ở ' +
            co2.toFixed(2) +
            'kg — hãy chuyển sang xe điện, bớt thịt bò và tiết kiệm điện nhé!';
    }
    if (q.includes('đi lại') || q.includes('xe') || q.includes('đường')) {
      return 'Gợi ý đi lại xanh cho ví ' + co2.toFixed(2) + 'kg hôm nay:\n• Dưới 3km: đi bộ hoặc xe đạp (0g CO2/km)\n• 3–10km: xe máy điện (18g/km) hoặc buýt điện (30g/km)\n• Tránh ô tô xăng (185g/km) — gấp 10 lần xe đạp!\nMỗi km chuyển từ xăng sang điện tiết kiệm ~155g CO2 đấy.';
    }
    if (q.includes('ăn') || q.includes('thịt') || q.includes('cơm') || q.includes('rau')) {
      return 'Ăn uống xanh không khó:\n• Bữa rau củ chỉ 0.6kg CO2 — bằng 1/6 bữa nhiều thịt bò\n• Thịt bò là "vua" phát thải: 3.5kg CO2/bữa do chăn nuôi tốn đất, nước và thải mê-tan\n• Thử ngày "meatless Monday" — mỗi tuần bỏ 1 bữa thịt bò = tiết kiệm ~180kg CO2/năm!';
    }
    if (q.includes('điện') || q.includes('điều hòa')) {
      return 'Mẹo tiết kiệm điện:\n• Điều hòa 26–27°C kết hợp quạt: tiết kiệm ~30% điện\n• Rút phích thiết bị không dùng (tiết kiệm "điện đứng yên")\n• Thay bóng đèn LED\nDùng điều hòa vừa phải thay vì bật hết công suất có thể giảm 1.2kg CO2/ngày!';
    }
    if (q.includes('dự án') || q.includes('học tập') || q.includes('bài tập')) {
      return 'Mình có 3 ý tưởng dự án môi trường cho bạn học: "Trường học không ống hút", thùng compost hữu cơ, và bản đồ bụi mịn PM2.5 khu phố. Bấm nút "Ý tưởng dự án" bên dưới để xem chi tiết nhé!';
    }
    if (q.includes('rác') || q.includes('tái chế') || q.includes('nhựa')) {
      return 'Phân loại rác đúng chuẩn 4 nhóm:\n1. Rác tái chế: giấy, chai nhựa, kim loại, thủy tinh\n2. Rác hữu cơ: thức ăn thừa, vỏ rau quả → làm compost\n3. Rác tái sử dụng: quần áo, đồ trang trí\n4. Rác còn lại: băng gạc, túi bóng bẩn\nMỗi chai nhựa tái chế tiết kiệm ~1.5kg CO2 so với sản xuất mới!';
    }
    if (q.includes('khí hậu') || q.includes('hiệu ứng') || q.includes('CO2') || q.includes('co2')) {
      return 'CO2 là khí nhà kính chính gây nóng lên toàn cầu. Mỗi kg CO2 thải ra ở lại khí quyển hàng chục năm. Việt Nam nằm trong nhóm dễ bị tổn thương bởi nước biển dâng — giảm 1kg CO2/ngày mỗi người, cả nước tiết kiệm ~100 triệu kg/ngày!';
    }
    if (co2 > 4.0) {
      return 'Ví xanh của bạn đang hơi nặng (' + co2.toFixed(2) + 'kg). Ba việc nên làm ngay: 1) các điểm gần đi bộ/xe đạp, 2) bữa tối ưu tiên rau củ, 3) tắt bớt thiết bị điện không dùng. Nhẹ nhàng thôi nhưng hiệu quả lắm!';
    }
    return 'Câu hỏi hay! Là người đang ở ' + co2.toFixed(2) + '/' + DAILY_LIMIT_KG + 'kg CO2 hôm nay, bạn có thể thử: đi bớt 1 chuyến xe xăng (-0.4kg), ăn 1 bữa rau (-0.8kg so với cơm thịt), hoặc tắt điều hòa sớm 1 tiếng (-0.3kg). Bạn muốn tìm hiểu chủ đề nào: giao thông, ăn uống, điện năng hay phân loại rác?';
  };

  const send = async () => {
    const text = input.trim();
    if (!text || thinking) return;
    setInput('');
    setThinking(true);
    const { data: userMsg, error } = await supabase
      .from('chat_messages')
      .insert({ role: 'user', content: text })
      .select();
    if (!error && userMsg) setMessages((m) => [...m, ...userMsg]);
    setTimeout(async () => {
      const reply = answer(text);
      const { data: botMsg } = await supabase
        .from('chat_messages')
        .insert({ role: 'assistant', content: reply })
        .select();
      if (botMsg) setMessages((m) => [...m, ...botMsg]);
      setThinking(false);
    }, 700);
  };

  return (
    <div className="px-4 pt-6 pb-4 flex flex-col h-[calc(100vh-6rem)]">
      <header className="text-center mb-3">
        <h1 className="font-hand text-3xl font-bold text-[#4A3F35]">
          🤖 Trợ lý AI Môi trường
        </h1>
        <p className="text-sm text-[#8B7B6B] mt-1">
          Tư vấn lối sống xanh theo ví của bạn
        </p>
      </header>

      <div className="flex-1 overflow-y-auto nice-scroll space-y-3 pr-1">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] px-3.5 py-2.5 text-sm whitespace-pre-line leading-relaxed border-2 border-[#4A3F35] rounded-2xl ${
                m.role === 'user'
                  ? 'bg-[#D9E8F5] rounded-br-sm'
                  : 'bg-[#D9F0C5] rounded-bl-sm'
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}
        {thinking && (
          <div className="flex justify-start">
            <div className="bg-[#D9F0C5] border-2 border-[#4A3F35] rounded-2xl rounded-bl-sm px-4 py-3">
              <span className="animate-pulse font-hand text-sm">Đang soạn tin...🌱</span>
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
              <li key={p.title} className="text-xs bg-[#FFF3DC] border-2 border-[#4A3F35] rounded-xl p-2">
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
          placeholder="Hỏi trợ lý xanh..."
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
