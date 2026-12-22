import { useEffect, useState } from 'react';
import { CloudFog, HeartPulse, Bot, Store, Menu } from 'lucide-react';
import { EcoProvider } from '@/context/EcoContext';
import WalletPage from '@/pages/WalletPage';
import HealthPage from '@/pages/HealthPage';
import AssistantPage from '@/pages/AssistantPage';
import GamePage from '@/pages/GamePage';
import LoginPage from '@/pages/LoginPage';
import ManagerApp from '@/manager/ManagerApp';
import MenuDrawer from '@/components/MenuDrawer';
import { signOutAndReset, useAuth } from '@/lib/auth';
import { getDay } from '@/lib/history';
import { pushEntries } from '@/lib/sync';
import { today } from '@/lib/supabase';

const TABS = [
  { id: 'wallet', label: 'Ví Xám', icon: CloudFog },
  { id: 'health', label: 'Sức khỏe', icon: HeartPulse },
  { id: 'assistant', label: 'Trợ lý AI', icon: Bot },
  { id: 'game', label: 'Quán ăn', icon: Store },
] as const;

type TabId = (typeof TABS)[number]['id'];

function AppShell() {
  const [tab, setTab] = useState<TabId>('wallet');
  const [menuOpen, setMenuOpen] = useState(false);
  const [pendingBadge, setPendingBadge] = useState(0);

  // Gửi lại hoạt động hôm nay (nhập trước bản cập nhật này hoặc lúc mất mạng)
  useEffect(() => {
    void pushEntries(today(), getDay(today()).entries);
  }, []);

  return (
    <>
      <div className="min-h-screen max-w-md mx-auto flex flex-col bg-[#FBF3E2]">
        <button
          onClick={signOutAndReset}
          className="fixed top-2 right-3 z-50 text-[11px] font-bold text-[#6E5C4A] underline"
        >
          Đăng xuất
        </button>
        <main className="flex-1 pb-24">
          {tab === 'wallet' && <WalletPage />}
          {tab === 'health' && <HealthPage />}
          {tab === 'assistant' && <AssistantPage />}
          {tab === 'game' && <GamePage />}
        </main>

        <nav className="fixed bottom-0 inset-x-0 max-w-md mx-auto z-40 px-2.5 pb-3">
          <div className="card-paper flex items-center justify-around py-2 px-1 bg-[#FFF9EC]/95 backdrop-blur">
            {TABS.map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={`flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-2xl transition-all ${
                    active
                      ? 'bg-[#A7D58A] border-2 border-[#4A3F35] -translate-y-0.5 shadow-[2px_3px_0_rgba(74,63,53,0.9)]'
                      : 'opacity-65 hover:opacity-100'
                  }`}
                >
                  <Icon size={19} strokeWidth={2.2} className="text-[#4A3F35]" />
                  <span className="text-[11px] font-hand font-bold text-[#4A3F35] leading-none">
                    {label}
                  </span>
                </button>
              );
            })}

            {/* Rightmost Hamburger Menu Button */}
            <button
              onClick={() => setMenuOpen(true)}
              className="relative flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-2xl opacity-80 hover:opacity-100 transition-all"
            >
              <Menu size={19} strokeWidth={2.2} className="text-[#4A3F35]" />
              <span className="text-[11px] font-hand font-bold text-[#4A3F35] leading-none">
                Menu
              </span>
              {pendingBadge > 0 && (
                <span className="absolute top-0.5 right-1.5 w-4 h-4 rounded-full bg-[#E86A5B] text-white text-[9px] font-bold flex items-center justify-center border border-[#4A3F35]">
                  {pendingBadge}
                </span>
              )}
            </button>
          </div>
        </nav>

        <MenuDrawer
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          onBadgeChange={setPendingBadge}
        />
      </div>
    </>
  );
}

// Cổng vào: chưa đăng nhập -> trang đăng nhập; quản lý -> bảng điều khiển; nhân viên -> ứng dụng
function Gate() {
  const { session, role, ready, reloadRole } = useAuth();
  // Giữ nguyên trang đăng nhập cho tới khi xử lý xong (kể cả khi đã có phiên đăng nhập)
  const [authBusy, setAuthBusy] = useState(false);
  if (!ready) return <div className="min-h-screen bg-[#FBF3E2]" />;
  if (!session || authBusy) return <LoginPage onDone={reloadRole} onBusy={setAuthBusy} />;
  if (role === null) return <div className="min-h-screen bg-[#FBF3E2]" />;
  if (role === 'manager') return <ManagerApp onLogout={signOutAndReset} />;
  return <AppShell />;
}

export default function App() {
  return (
    <EcoProvider>
      <Gate />
    </EcoProvider>
  );
}
