import { useState } from 'react';
import { Leaf, HeartPulse, Bot, Store } from 'lucide-react';
import { EcoProvider } from '@/context/EcoContext';
import WalletPage from '@/pages/WalletPage';
import HealthPage from '@/pages/HealthPage';
import AssistantPage from '@/pages/AssistantPage';
import GamePage from '@/pages/GamePage';

const TABS = [
  { id: 'wallet', label: 'Ví Xanh', icon: Leaf },
  { id: 'health', label: 'Sức khỏe', icon: HeartPulse },
  { id: 'assistant', label: 'Trợ lý AI', icon: Bot },
  { id: 'game', label: 'Quán ăn', icon: Store },
] as const;

type TabId = (typeof TABS)[number]['id'];

export default function App() {
  const [tab, setTab] = useState<TabId>('wallet');

  return (
    <EcoProvider>
      <div className="min-h-screen max-w-md mx-auto flex flex-col bg-[#FBF3E2]">
        <main className="flex-1 pb-24">
          {tab === 'wallet' && <WalletPage />}
          {tab === 'health' && <HealthPage />}
          {tab === 'assistant' && <AssistantPage />}
          {tab === 'game' && <GamePage />}
        </main>

        <nav className="fixed bottom-0 inset-x-0 max-w-md mx-auto z-40 px-3 pb-3">
          <div className="card-paper flex items-center justify-around py-2 px-1 bg-[#FFF9EC]/95 backdrop-blur">
            {TABS.map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-2xl transition-all ${
                    active
                      ? 'bg-[#A7D58A] border-2 border-[#4A3F35] -translate-y-0.5 shadow-[2px_3px_0_rgba(74,63,53,0.9)]'
                      : 'opacity-60 hover:opacity-100'
                  }`}
                >
                  <Icon size={20} strokeWidth={2.2} className="text-[#4A3F35]" />
                  <span className="text-[11px] font-hand font-bold text-[#4A3F35] leading-none">
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </EcoProvider>
  );
}
