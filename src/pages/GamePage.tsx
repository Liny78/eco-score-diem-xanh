import { useEffect, useRef, useState, useCallback } from 'react';
import { Users, Menu, Coins, Star, X, Trophy, Clock, Gift } from 'lucide-react';
import { useEco } from '@/context/EcoContext';
import { supabase, today } from '@/lib/supabase';
import { GameEngine, DISHES, STAFF_TYPES, UPGRADES, type EventKind } from '@/game/GameEngine';
import { QUESTS, questsForToday, isQuestComplete } from '@/game/quests';
import type { QuestProgress } from '@/lib/gameTypes';
import { playTing, playCoinRain, playReward, playAlarm, playLoss, playPoof, playDoorBell } from '@/game/sounds';

type MenuTab = 'devices' | 'dishes' | 'staff';

export default function GamePage() {
  const { game, profile, saveGame } = useEco();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuTab, setMenuTab] = useState<MenuTab>('devices');
  const [questsOpen, setQuestsOpen] = useState(false);
  const [uncollected, setUncollected] = useState(0);
  const [flashMsg, setFlashMsg] = useState<string | null>(null);
  const [eventBanner, setEventBanner] = useState<string | null>(null);
  const [quests, setQuests] = useState<QuestProgress>(() => questsForToday({ ...game, quests: null }));
  const [nowTs, setNowTs] = useState(Date.now());
  const [claimedFlash, setClaimedFlash] = useState<string | null>(null);
  const stateRef = useRef({ ...game, penalty: profile.penaltyActive });
  const questsRef = useRef(quests);

  stateRef.current = { ...game, penalty: profile.penaltyActive };
  questsRef.current = quests;

  const flash = useCallback((msg: string) => {
    setFlashMsg(msg);
    setTimeout(() => setFlashMsg(null), 1800);
  }, []);

  const persistState = useCallback(
    (next: typeof stateRef.current) => {
      stateRef.current = next;
      saveGame(next);
    },
    [saveGame],
  );

  // sync engine view of state & quest served count from actual engine
  useEffect(() => {
    stateRef.current = { ...game, penalty: profile.penaltyActive };
  }, [game, profile.penaltyActive]);

  // check CO2 quest — fails as soon as the wallet goes over the limit
  useEffect(() => {
    setQuests((q) => {
      if (profile.co2Today > 5.5 || profile.penaltyActive) {
        return q.co2UnderLimit === false ? q : { ...q, co2UnderLimit: false };
      }
      return q.co2UnderLimit === null ? { ...q, co2UnderLimit: true } : q;
    });
  }, [profile.penaltyActive, profile.co2Today]);

  // persist quests (debounced by React batching via saveGame effect below)
  useEffect(() => {
    if (!stateRef.current) return;
    if (JSON.stringify(stateRef.current.quests) !== JSON.stringify(quests)) {
      const next = { ...stateRef.current, quests };
      stateRef.current = next;
      saveGame(next);
    }
  }, [quests, saveGame]);

  // ticking clock for countdown display
  useEffect(() => {
    const t = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 640;
    canvas.height = 420;
    const engine = new GameEngine({
      onCoins: (n) => {
        const cur = stateRef.current;
        persistState({ ...cur, coins: Math.max(0, cur.coins + n) });
      },
      onStars: (n) => {
        const cur = stateRef.current;
        persistState({ ...cur, stars: cur.stars + n });
      },
      onEvent: (kind: EventKind) => {
        if (kind === 'tycoon') {
          setEventBanner('💎 Đại gia Phú Ông ghé quán! Bấm liên tục vào ông ấy!');
          playCoinRain();
        } else if (kind === 'skunk') {
          setEventBanner('💥 Chồn Hôi lẻn vào! Bấm 3 lần để đuổi đi!');
          playAlarm();
        } else if (kind === 'thief') {
          setEventBanner('🚨 Kẻ Trộm Nón Lá! Bấm chặn kẻo mất tiền!');
          playAlarm();
        }
        setTimeout(() => setEventBanner(null), 4000);
      },
      onEventEnd: (kind: EventKind, resolved: 'success' | 'fail') => {
        if (resolved === 'fail') {
          if (kind === 'thief') {
            playLoss();
            flash('Trộm thoát mất rồi! Tiêu cực quá...');
          }
        }
      },
      getState: () => stateRef.current,
    });
    engine.onTapFeedback = (msg) => flash(msg);
    engine.attach(canvas.getContext('2d')!);
    engineRef.current = engine;
    engine.start();

    // click / tap handling on canvas
    const getCanvasCoords = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
      };
    };
    const onTap = (e: PointerEvent) => {
      const { x, y } = getCanvasCoords(e);
      const result = engineRef.current?.handleTap(x, y);
      if (!result) {
        // maybe tapped a coin — collect it
        return;
      }
      if (result.hit) {
        if (result.kind === 'tycoon') playCoinRain();
        else if (result.kind === 'skunk') playPoof();
        else if (result.kind === 'thief') playPoof();
      }
    };
    canvas.addEventListener('pointerdown', onTap);

    const interval = setInterval(() => {
      setUncollected(engineRef.current?.countUncollected() ?? 0);
      setQuests((q) => {
        const served = engineRef.current?.servedTotal ?? 0;
        return served > q.servedCount ? { ...q, servedCount: served } : q;
      });
    }, 400);

    // auto-spawn thief if penalized (CO2 > 5.5)
    let lastPenaltySpawn = 0;
    const thiefTimer = setInterval(() => {
      const st = stateRef.current;
      if (st.penalty && Date.now() - lastPenaltySpawn > 25000 && !engineRef.current?.activeEvent) {
        const overBy = Math.max(0.5, profile.co2Today - 5.5);
        engineRef.current?.spawnThief(overBy);
        lastPenaltySpawn = Date.now();
      }
    }, 3000);

    return () => {
      engine.stop();
      clearInterval(interval);
      clearInterval(thiefTimer);
      canvas.removeEventListener('pointerdown', onTap);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // doorbell on invite
  const handleInvite = () => {
    const ok = engineRef.current?.invite();
    if (ok) playDoorBell();
    else flash('Hết bàn rồi, chờ khách ăn xong nhé!');
  };

  const handleCollect = () => {
    const total = engineRef.current?.collectCoins() ?? 0;
    if (total > 0) {
      // cascade ting sound per 5 coins
      for (let i = 0; i < Math.min(6, Math.ceil(total / 10)); i++) {
        setTimeout(() => playTing(i * 2), i * 70);
      }
      const cur = stateRef.current;
      let stars = cur.stars;
      let msg = `Thu hoạch ${total} Nón Lá!`;
      if (Math.random() < 0.35) {
        stars += 1;
        msg = `Thu hoạch ${total} Nón Lá + 1 Điểm Sao Xanh!`;
      }
      persistState({ ...cur, coins: cur.coins + total, stars });
      flash(msg);
    } else {
      flash('Chưa có Nón Lá nào trên sàn.');
    }
  };

  const buyUpgrade = (id: string, maxLevel: number, cost: number) => {
    const cur = stateRef.current;
    if ((cur[id as 'tablesLevel'] ?? 1) >= maxLevel) {
      flash('Đã nâng cấp tối đa!');
      return;
    }
    if (cur.coins < cost) {
      flash(`Cần ${cost} Nón Lá!`);
      return;
    }
    persistState({ ...cur, coins: cur.coins - cost, [id]: (cur[id as 'tablesLevel'] ?? 1) + 1 });
    playReward();
    flash('Nâng cấp thành công!');
  };

  const buyDish = (dishId: string, cost: number) => {
    const cur = stateRef.current;
    if (cur.unlockedDishes.includes(dishId)) return;
    if (cur.coins < cost) {
      flash(`Cần ${cost} Nón Lá!`);
      return;
    }
    persistState({
      ...cur,
      coins: cur.coins - cost,
      unlockedDishes: [...cur.unlockedDishes, dishId],
    });
    setQuests((q) => ({ ...q, dishesUnlocked: q.dishesUnlocked + 1 }));
    playReward();
    flash('Đã mở khóa món mới!');
  };

  const hireStaff = (staffId: string, cost: number) => {
    const cur = stateRef.current;
    if (cur.staff.includes(staffId)) return;
    if (cur.coins < cost) {
      flash(`Cần ${cost} Nón Lá!`);
      return;
    }
    persistState({ ...cur, coins: cur.coins - cost, staff: [...cur.staff, staffId] });
    playReward();
    flash('Đã thuê nhân viên mới!');
  };

  const claimQuest = (questId: string, reward: number) => {
    const q = questsRef.current;
    if (q.claimed.includes(questId)) return;
    const cur = stateRef.current;
    persistState({ ...cur, coins: cur.coins + reward, quests: { ...q, claimed: [...q.claimed, questId] } });
    setQuests((prev) => ({ ...prev, claimed: [...prev.claimed, questId] }));
    playReward();
    setClaimedFlash(`Đã nhận ${reward.toLocaleString('vi')} Nón Lá!`);
    setTimeout(() => setClaimedFlash(null), 2500);
  };

  // midnight reset countdown
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  const msLeft = midnight.getTime() - nowTs;
  const hrsLeft = Math.floor(msLeft / 3600000);
  const minLeft = Math.floor((msLeft % 3600000) / 60000);
  const secLeft = Math.floor((msLeft % 60000) / 1000);
  const countdown = `${String(hrsLeft).padStart(2, '0')}:${String(minLeft).padStart(2, '0')}:${String(secLeft).padStart(2, '0')}`;

  const readyQuests = QUESTS.filter((def) => isQuestComplete(def, quests) && !quests.claimed.includes(def.id));
  const questDay = quests.day || today();

  return (
    <div className="px-3 pt-6 pb-4 space-y-3">
      <header className="flex items-center justify-between px-1">
        <div>
          <h1 className="font-hand text-2xl font-bold text-[#4A3F35]">🍜 Quán Ăn Việt Nam</h1>
          {profile.penaltyActive && (
            <p className="text-[11px] text-[#B05B3A] font-bold">
              ⚠️ Đang bị phạt vì vượt hạn mức CO2 — trộm hay ghé thăm!
            </p>
          )}
        </div>
        <div className="flex gap-1.5">
          <span className="card-paper px-2.5 py-1 text-xs font-bold flex items-center gap-1 bg-[#FCE8B8]">
            <Coins size={13} /> {game.coins.toLocaleString('vi')}
          </span>
          <span className="card-paper px-2.5 py-1 text-xs font-bold flex items-center gap-1 bg-[#D9F0C5]">
            <Star size={13} /> {game.stars}
          </span>
          <button
            onClick={() => setQuestsOpen(true)}
            className="btn-sketch bg-[#FCE8B8] px-2 py-1 relative"
            aria-label="Nhiệm vụ ngày"
          >
            <Trophy size={15} className="text-[#B07B3A]" />
            {readyQuests.length > 0 && (
              <span className="absolute -top-2 -right-2 bg-[#E86A5B] text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-[#4A3F35]">
                {readyQuests.length}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Event banner */}
      {eventBanner && (
        <div className="card-paper bg-[#FFE08A] px-3 py-2 text-center animate-pop-in">
          <p className="font-hand text-base font-bold">{eventBanner}</p>
        </div>
      )}

      <div className="relative card-paper overflow-hidden p-0">
        <canvas
          ref={canvasRef}
          className="w-full h-auto block touch-none"
          style={{ imageRendering: 'auto', cursor: 'crosshair' }}
        />
      </div>

      {/* Action buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={handleInvite}
          className="btn-sketch bg-[#A7D58A] font-hand text-xl font-bold py-3 flex items-center justify-center gap-2"
        >
          <Users size={22} /> Mời Khách
        </button>
        <button
          onClick={handleCollect}
          className="btn-sketch bg-[#F5C97B] font-hand text-xl font-bold py-3 flex items-center justify-center gap-2 relative"
        >
          <Coins size={22} /> Thu hoạch
          {uncollected > 0 && (
            <span className="absolute -top-2 -right-2 bg-[#E86A5B] text-white text-[11px] font-bold w-6 h-6 rounded-full flex items-center justify-center border-2 border-[#4A3F35] animate-pop-in">
              {uncollected}
            </span>
          )}
        </button>
      </div>

      <button
        onClick={() => setMenuOpen(true)}
        className="btn-sketch w-full bg-[#D9E8F5] font-hand text-lg font-bold py-2.5 flex items-center justify-center gap-2"
      >
        <Menu size={20} /> Menu quán
      </button>

      {flashMsg && (
        <div className="fixed left-1/2 -translate-x-1/2 bottom-28 z-50 animate-pop-in">
          <div className="card-paper bg-[#FFF9EC] px-4 py-2 text-sm font-hand font-bold max-w-[85vw] text-center">
            {flashMsg}
          </div>
        </div>
      )}

      {claimedFlash && (
        <div className="fixed left-1/2 -translate-x-1/2 top-20 z-50 animate-pop-in">
          <div className="card-paper bg-[#FFE08A] px-5 py-3 text-base font-hand font-bold text-center">
            🎉 {claimedFlash}
          </div>
        </div>
      )}

      {/* Quests modal */}
      {questsOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-3">
          <div className="card-paper bg-[#FFF9EC] w-full max-w-md max-h-[80vh] overflow-hidden flex flex-col animate-pop-in">
            <div className="flex items-center justify-between p-3 border-b-2 border-[#4A3F35]">
              <h2 className="font-hand text-xl font-bold flex items-center gap-2">
                <Trophy size={20} className="text-[#B07B3A]" /> Nhiệm Vụ Ngày & Thành Tựu
              </h2>
              <button onClick={() => setQuestsOpen(false)} aria-label="Đóng">
                <X size={22} className="text-[#4A3F35]" />
              </button>
            </div>
            <div className="px-3 pt-2 pb-1 flex items-center justify-between text-xs font-bold text-[#6E5C4A]">
              <span>Ngày {questDay}</span>
              <span className="flex items-center gap-1">
                <Clock size={13} /> Reset sau: {countdown}
              </span>
            </div>
            <div className="overflow-y-auto nice-scroll p-3 space-y-2.5">
              {QUESTS.map((def) => {
                const prog = def.progress(quests);
                const done = isQuestComplete(def, quests);
                const claimed = quests.claimed.includes(def.id);
                const pct = Math.min(100, (prog / def.target) * 100);
                return (
                  <div
                    key={def.id}
                    className={`text-sm rounded-xl border-2 border-[#4A3F35] p-3 ${
                      claimed ? 'bg-[#E4D9C3] opacity-70' : done ? 'bg-[#FFE08A]' : 'bg-[#FFF3DC]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <p className="font-bold">{def.label(def.target)}</p>
                      <span className="text-xs font-bold text-[#B07B3A] shrink-0 flex items-center gap-1">
                        <Gift size={13} /> {def.reward.toLocaleString('vi')} 🎋
                      </span>
                    </div>
                    <div className="h-4 rounded-full border-2 border-[#4A3F35] bg-[#F3E7CE] overflow-hidden relative mb-2">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          done ? 'bg-[#7FB069]' : 'bg-[#F5C97B]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-[#4A3F35]">
                        {Math.min(prog, def.target)}/{def.target}
                      </span>
                    </div>
                    {claimed ? (
                      <p className="text-[11px] font-bold text-[#7FB069] text-center">✓ Đã nhận thưởng</p>
                    ) : done ? (
                      <button
                        onClick={() => claimQuest(def.id, def.reward)}
                        className="btn-sketch w-full bg-[#E86A5B] text-white font-hand text-lg font-bold py-1.5 animate-wobble"
                      >
                        NHẬN THƯỞNG {def.reward.toLocaleString('vi')} NÓN LÁ!
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Menu modal */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-3">
          <div className="card-paper bg-[#FFF9EC] w-full max-w-md max-h-[75vh] overflow-hidden flex flex-col animate-pop-in">
            <div className="flex items-center justify-between p-3 border-b-2 border-[#4A3F35]">
              <div className="flex gap-2">
                {(
                  [
                    { id: 'devices', label: 'Thiết bị' },
                    { id: 'dishes', label: 'Món ăn' },
                    { id: 'staff', label: 'Nhân viên' },
                  ] as { id: MenuTab; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setMenuTab(t.id)}
                    className={`font-hand text-sm font-bold px-3 py-1.5 rounded-full border-2 border-[#4A3F35] transition-all ${
                      menuTab === t.id
                        ? 'bg-[#F5C97B] shadow-[2px_2px_0_rgba(74,63,53,0.9)]'
                        : 'bg-[#FFF3DC] opacity-70'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <button onClick={() => setMenuOpen(false)} aria-label="Đóng">
                <X size={22} className="text-[#4A3F35]" />
              </button>
            </div>

            <div className="overflow-y-auto nice-scroll p-3 space-y-2.5">
              {menuTab === 'devices' &&
                UPGRADES.map((u) => {
                  const level = (game[u.id as 'tablesLevel'] ?? 1) as number;
                  const maxLevel = u.costs.length + 1;
                  const nextCost = level <= u.costs.length ? u.costs[level - 1] : null;
                  return (
                    <div
                      key={u.id}
                      className="text-sm bg-[#FFF3DC] border-2 border-[#4A3F35] rounded-xl p-3 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-bold">
                          {u.label} <span className="text-xs">Lv.{level}</span>
                        </p>
                        <p className="text-[11px] text-[#8B7B6B]">{u.desc}</p>
                      </div>
                      {nextCost !== null ? (
                        <button
                          onClick={() => buyUpgrade(u.id, maxLevel, nextCost)}
                          className="btn-sketch bg-[#A7D58A] font-hand font-bold text-sm px-3 py-1.5 shrink-0"
                        >
                          {nextCost} 🎋
                        </button>
                      ) : (
                        <span className="text-[11px] font-bold text-[#7FB069] shrink-0">TỐI ĐA</span>
                      )}
                    </div>
                  );
                })}

              {menuTab === 'dishes' &&
                DISHES.map((d, i) => {
                  const unlocked = game.unlockedDishes.includes(d.id);
                  const cost = 40 + i * 30;
                  return (
                    <div
                      key={d.id}
                      className="text-sm bg-[#FFF3DC] border-2 border-[#4A3F35] rounded-xl p-3 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-bold">
                          {d.label} <span className="text-xs font-normal">· giá {d.price} Nón Lá</span>
                        </p>
                        <p className="text-[11px] text-[#8B7B6B]">
                          {unlocked ? 'Đã mở khóa — khách có thể gọi món này' : 'Mở khóa để khách gọi món này'}
                        </p>
                      </div>
                      {unlocked ? (
                        <span className="text-[11px] font-bold text-[#7FB069] shrink-0">✓ Đã mở</span>
                      ) : (
                        <button
                          onClick={() => buyDish(d.id, cost)}
                          className="btn-sketch bg-[#F5C97B] font-hand font-bold text-sm px-3 py-1.5 shrink-0"
                        >
                          {cost} 🎋
                        </button>
                      )}
                    </div>
                  );
                })}

              {menuTab === 'staff' &&
                STAFF_TYPES.map((s) => {
                  const hired = game.staff.includes(s.id);
                  return (
                    <div
                      key={s.id}
                      className="text-sm bg-[#FFF3DC] border-2 border-[#4A3F35] rounded-xl p-3 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-bold">🐾 {s.label}</p>
                        <p className="text-[11px] text-[#8B7B6B]">{s.desc}</p>
                      </div>
                      {hired ? (
                        <span className="text-[11px] font-bold text-[#7FB069] shrink-0">✓ Đang làm</span>
                      ) : (
                        <button
                          onClick={() => hireStaff(s.id, s.cost)}
                          className="btn-sketch bg-[#D9E8F5] font-hand font-bold text-sm px-3 py-1.5 shrink-0"
                        >
                          {s.cost} 🎋
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
