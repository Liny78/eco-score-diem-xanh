import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useEco } from '@/context/EcoContext';
import { connectEmailAccount } from '@/lib/playerProfile';

type Mode = 'login' | 'signup';

function Caution({ text }: { text: string }) {
  return (
    <p
      role="alert"
      className="rounded-xl border-2 border-[#B05B3A] bg-[#FDE8DF] px-3 py-2 text-xs font-bold text-[#8F3F22]"
    >
      ⚠️ {text}
    </p>
  );
}

type Props = {
  onDone: () => Promise<void>;
  onBusy: (busy: boolean) => void;
};

export default function LoginPage({ onDone, onBusy }: Props) {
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
  const [emailTaken, setEmailTaken] = useState(false);
  // Tài khoản đã đăng nhập được nhưng mã quản lý chưa đúng
  const [codeRejected, setCodeRejected] = useState(false);

  const inputClass =
    'w-full mt-0.5 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-2 py-1.5 text-sm outline-none';

  // Vào ứng dụng: đọc vai trò xong rồi mới rời trang đăng nhập
  const finish = async () => {
    await onDone();
    onBusy(false);
  };

  // Trả về true nếu đã thành quản lý; nếu không thì hiện cảnh báo
  const claimManager = async (): Promise<boolean> => {
    const { data: ok, error } = await supabase.rpc('claim_manager', { code: code.trim() });
    if (error) {
      setMsg(`Không kiểm tra được mã quản lý: ${error.message}`);
      return false;
    }
    const { data: auth } = await supabase.auth.getSession();
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', auth.session?.user.id ?? '')
      .maybeSingle();
    if (profile?.role === 'manager') return true;
    setMsg(
      ok
        ? 'Mã đúng nhưng chưa cập nhật được vai trò. Hãy kiểm tra bảng profiles trên Supabase.'
        : 'Mã quản lý không đúng. Hãy nhập lại mã.',
    );
    return false;
  };

  const retryCode = async () => {
    setMsg(null);
    if (!code.trim()) {
      setMsg('Hãy nhập mã quản lý!');
      return;
    }
    setBusy(true);
    try {
      if (await claimManager()) await finish();
    } catch (err) {
      setMsg(String((err as Error)?.message ?? 'Lỗi kết nối máy chủ'));
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    setMsg(null);
    setEmailTaken(false);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.includes('@') || password.length < 6) {
      setMsg('Nhập email hợp lệ và mật khẩu từ 6 ký tự nhé!');
      return;
    }
    if (mode === 'signup' && !fullName.trim()) {
      setMsg('Hãy nhập họ tên của bạn!');
      return;
    }
    if (isManager && !code.trim()) {
      setMsg('Hãy nhập mã quản lý!');
      return;
    }
    setBusy(true);
    onBusy(true);
    let stay = false;
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error) {
          setMsg(error.message.includes('Invalid') ? 'Sai email hoặc mật khẩu!' : error.message);
          return;
        }
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { full_name: fullName.trim(), department: department.trim() || null } },
        });
        // Supabase báo email trùng theo 2 kiểu: trả lỗi, hoặc (khi bật xác nhận email)
        // trả về user không có identities
        const taken = error
          ? error.message.toLowerCase().includes('already registered')
          : data.user?.identities?.length === 0;
        if (taken) {
          setEmailTaken(true);
          setMsg('Email này đã có tài khoản. Hãy đăng nhập hoặc dùng email khác.');
          return;
        }
        if (error) {
          setMsg(error.message);
          return;
        }
        if (!data.session) {
          setMsg(
            isManager
              ? 'Đã tạo tài khoản. Hãy bấm link xác nhận trong email, rồi đăng nhập và nhập mã quản lý.'
              : 'Đã tạo tài khoản. Hãy bấm link xác nhận trong email rồi đăng nhập lại nhé!',
          );
          return;
        }
      }

      // Gắn tài khoản người chơi trong máy với tài khoản đăng nhập (đã có sẵn trong code của bạn)
      const res = await connectEmailAccount(cleanEmail, password, account);
      if (!res.ok || !res.account) {
        setMsg(res.message);
        return;
      }
      await updateAccount(res.account, res.restoredGame);

      const { data } = await supabase.auth.getSession();
      if (!data.session) return;

      if (mode === 'signup') {
        await supabase
          .from('profiles')
          .update({ full_name: fullName.trim(), department: department.trim() || null })
          .eq('id', data.session.user.id);
      }
      if (isManager && !(await claimManager())) {
        stay = true; // ở lại để người dùng thấy cảnh báo và nhập lại mã
        setCodeRejected(true);
      }
    } catch (err) {
      setMsg(String((err as Error)?.message ?? 'Lỗi kết nối máy chủ'));
    } finally {
      if (!stay) await finish();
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
        {codeRejected ? (
          <>
            <Caution text={msg ?? 'Mã quản lý không đúng.'} />
            <p className="text-xs text-[#6E5C4A]">Tài khoản của bạn đã được tạo hoặc đăng nhập thành công.</p>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Mã quản lý"
              className={inputClass}
            />
            <button
              onClick={retryCode}
              disabled={busy}
              className="btn-sketch w-full bg-[#F5C97B] font-hand text-lg font-bold py-2 disabled:opacity-60"
            >
              {busy ? 'Đang xử lý...' : 'Xác nhận mã'}
            </button>
            <button onClick={finish} disabled={busy} className="w-full text-xs text-[#6E5C4A] underline">
              Tiếp tục với tư cách nhân viên
            </button>
          </>
        ) : (
          <>
            {mode === 'signup' && (
              <>
                <label className="block">
                  <span className="text-[11px] font-bold text-[#6E5C4A]">Họ và tên</span>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className={inputClass}
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-bold text-[#6E5C4A]">Phòng ban</span>
                  <input
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className={inputClass}
                  />
                </label>
              </>
            )}
            <label className="block">
              <span className="text-[11px] font-bold text-[#6E5C4A]">Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-bold text-[#6E5C4A]">Mật khẩu</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
            </label>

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

            {msg && <Caution text={msg} />}
            {emailTaken && (
              <button
                onClick={() => {
                  setMode('login');
                  setEmailTaken(false);
                  setMsg(null);
                }}
                className="w-full text-xs font-bold text-[#6E5C4A] underline"
              >
                Chuyển sang đăng nhập
              </button>
            )}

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
                setEmailTaken(false);
              }}
              className="w-full text-xs text-[#6E5C4A] underline"
            >
              {mode === 'login' ? 'Chưa có tài khoản? Đăng ký' : 'Đã có tài khoản? Đăng nhập'}
            </button>
          </>
        )}
      </section>
    </div>
  );
}
