import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useEco } from '@/context/EcoContext';
import { connectEmailAccount } from '@/lib/playerProfile';

type Mode = 'login' | 'signup';

export default function LoginPage({ onDone }: { onDone: () => void }) {
  const { account, updateAccount } = useEco();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('');
  const [isManager, setIsManager] = useState(false);
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const inputClass =
    'w-full mt-0.5 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-2 py-1.5 text-sm outline-none';

  const submit = async () => {
    setMsg(null);
    if (!email.includes('@') || password.length < 6) {
      setMsg('Nhập email hợp lệ và mật khẩu từ 6 ký tự nhé!');
      return;
    }
    if (mode === 'signup' && !fullName.trim()) {
      setMsg('Hãy nhập họ tên của bạn!');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setMsg(error.message.includes('Invalid') ? 'Sai email hoặc mật khẩu!' : error.message);
          return;
        }
      }

      // Gắn tài khoản người chơi trong máy với tài khoản đăng nhập (đã có sẵn trong code của bạn)
      const res = await connectEmailAccount(email, password, account);
      if (!res.ok || !res.account) {
        setMsg(res.message);
        return;
      }
      await updateAccount(res.account, res.restoredGame);

      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        setMsg('Đã tạo tài khoản. Hãy bấm link xác nhận trong email rồi đăng nhập lại nhé!');
        return;
      }

      if (mode === 'signup') {
        await supabase
          .from('profiles')
          .update({ full_name: fullName.trim(), department: department.trim() || null })
          .eq('id', data.session.user.id);
        if (isManager) {
          const { data: ok } = await supabase.rpc('claim_manager', { code: code.trim() });
          if (!ok) setMsg('Tài khoản đã tạo nhưng mã quản lý không đúng.');
        }
      }
      onDone();
    } catch (err) {
      setMsg(String((err as Error)?.message ?? 'Lỗi kết nối máy chủ'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen max-w-md mx-auto flex flex-col justify-center px-5 bg-[#FBF3E2]">
      <header className="text-center mb-5">
        <h1 className="font-hand text-4xl font-bold text-[#4A3F35]">🌿 Eco Score</h1>
        <p className="text-sm text-[#8B7B6B] mt-1">Đăng nhập bằng tài khoản công ty của bạn</p>
      </header>

      <section className="card-paper p-4 space-y-3">
        {mode === 'signup' && (
          <>
            <label className="block">
              <span className="text-[11px] font-bold text-[#6E5C4A]">Họ và tên</span>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputClass} />
            </label>
            <label className="block">
              <span className="text-[11px] font-bold text-[#6E5C4A]">Phòng ban</span>
              <input value={department} onChange={(e) => setDepartment(e.target.value)} className={inputClass} />
            </label>
          </>
        )}
        <label className="block">
          <span className="text-[11px] font-bold text-[#6E5C4A]">Email</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        </label>
        <label className="block">
          <span className="text-[11px] font-bold text-[#6E5C4A]">Mật khẩu</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        </label>

        {mode === 'signup' && (
          <div>
            <button
              onClick={() => setIsManager(!isManager)}
              className="text-[11px] text-[#6E5C4A] underline"
            >
              {isManager ? 'Tôi là nhân viên' : 'Tôi là quản lý'}
            </button>
            {isManager && (
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Mã quản lý"
                className={`${inputClass} mt-2`}
              />
            )}
          </div>
        )}

        {msg && <p className="text-xs font-bold text-[#B05B3A]">{msg}</p>}

        <button
          onClick={submit}
          disabled={busy}
          className="btn-sketch w-full bg-[#F5C97B] font-hand text-lg font-bold py-2 disabled:opacity-60"
        >
          {busy ? 'Đang xử lý...' : mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
        </button>
        <button
          onClick={() => {
            setMode(mode === 'login' ? 'signup' : 'login');
            setMsg(null);
          }}
          className="w-full text-xs text-[#6E5C4A] underline"
        >
          {mode === 'login' ? 'Chưa có tài khoản? Đăng ký' : 'Đã có tài khoản? Đăng nhập'}
        </button>
      </section>
    </div>
  );
}
