import { useEffect, useRef, useState, useCallback } from 'react';
import {
  Users,
  Menu,
  Coins,
  X,
  Trophy,
  Clock,
  Gift,
  Sparkles,
  Flame,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import { useEco } from '@/context/EcoContext';
import { today } from '@/lib/supabase';
import {
  GameEngine,
  DISHES,
  STAFF_TYPES,
  UPGRADES,
  getUpgradeCost,
  getStaffSalaryCost,
  MAX_STAFF_LEVEL,
  SALARY_INTERVAL_MS,
  MAX_STOVES,
  getNextStoveCost,
  getKitchenItemCost,
  type EventKind,
  type RoomKind,
  type StaffId,
} from '@/game/GameEngine';
import { QUESTS, questsForToday, isQuestComplete } from '@/game/quests';
import {
  applyGameXp,
  MAX_GAME_LEVEL,
  xpNeededForLevel,
  type QuestProgress,
} from '@/lib/gameTypes';
import {
  playTing,
  playCoinRain,
  playReward,
  playAlarm,
  playLoss,
  playPoof,
  playDoorBell,
} from '@/game/sounds';

type MenuTab = 'devices' | 'kitchen' | 'dishes' | 'staff';

function formatCountdownMs(ms: number): string {
  const safe = Math.max(0, ms);
  const h = Math.floor(safe / 3600000);
  const m = Math.floor((safe % 3600000) / 60000);
  const s = Math.floor((safe % 60000) / 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function GamePage() {
  const { game, profile, saveGame, loaded } = useEco();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [room, setRoom] = useState<RoomKind>('dining');
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuTab, setMenuTab] = useState<MenuTab>('devices');
  const [questsOpen, setQuestsOpen] = useState(false);
  const [uncollected, setUncollected] = useState(0);
  const [litterCount, setLitterCount] = useState(0);
  const [flashMsg, setFlashMsg] = useState<string | null>(null);
  const [eventBanner, setEventBanner] = useState<string | null>(null);
  const [quests, setQuests] = useState<QuestProgress>(() => questsForToday(game));
  const [nowTs, setNowTs] = useState(Date.now());
  const [claimedFlash, setClaimedFlash] = useState<string | null>(null);
  const stateRef = useRef({ ...game, penalty: profile.penaltyActive });
  const questsRef = useRef(quests);
  const hydratedQuestsRef = useRef(false);
  const skipQuestSaveRef = useRef(true);

  stateRef.current = { ...game, penalty: profile.penaltyActive };
  questsRef.current = quests;

  const flash = useCallback((msg: string) => {
    setFlashMsg(msg);
    setTimeout(() => setFlashMsg(null), 2100);
  }, []);

  const persistState = useCallback(
    (next: typeof stateRef.current) => {
      stateRef.current = next;
      saveGame(next);
    },
    [saveGame],
  );

  useEffect(() => {
    stateRef.current = { ...game, penalty: profile.penaltyActive };
  }, [game, profile.penaltyActive]);

  // Chờ dữ liệu thật tải xong mới nạp lại tiến độ Nhiệm Vụ Ngày
  useEffect(() => {
    if (!loaded || hydratedQuestsRef.current) return;
    hydratedQuestsRef.current = true;
    skipQuestSaveRef.current = true;
    setQuests(questsForToday(game));
  }, [loaded, game]);

  useEffect(() => {
    if (!loaded) return;
    setQuests((q) => {
      if (profile.co2Today > 5.5 || profile.penaltyActive) {
        return q.co2UnderLimit === false ? q : { ...q, co2UnderLimit: false };
      }
      return q.co2UnderLimit === null ? { ...q, co2UnderLimit: true } : q;
    });
  }, [loaded, profile.penaltyActive, profile.co2Today]);

  useEffect(() => {
    if (!loaded || !hydratedQuestsRef.current) return;
    if (skipQuestSaveRef.current) {
      skipQuestSaveRef.current = false;
      return;
    }
    if (JSON.stringify(stateRef.current.quests) !== JSON.stringify(quests)) {
      const next = { ...stateRef.current, quests };
      stateRef.current = next;
      saveGame(next);
    }
  }, [quests, loaded, saveGame]);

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
      onXp: (xp) => {
        const cur = stateRef.current;
        const leveled = applyGameXp(cur, xp);
        if (leveled.level > (cur.level || 1)) {
          playReward();
          flash(`🎊 Quán Ăn thăng cấp Lv.${leveled.level}!`);
        }
        persistState({ ...leveled, penalty: cur.penalty });
      },
      onEvent: (kind: EventKind) => {
        if (kind === 'tycoon') {
          setEventBanner('💎 Đại gia Phú Ông ghé quán! Bấm liên tục vào ông ấy!');
          playCoinRain();
        } else if (kind === 'skunk') {
          setEventBanner('💥 Chồn Hôi lẻn vào! Bấm 3 lần để đuổi đi!');
          playAlarm();
        } else if (kind === 'thief') {
          setEventBanner('🚨 Kẻ Trộm Tre Xanh! Bấm chặn kẻo mất tiền!');
          playAlarm();
        }
        setTimeout(() => setEventBanner(null), 4000);
      },
      onEventEnd: (kind: EventKind, resolved: 'success' | 'fail') => {
        if (resolved === 'fail' && kind === 'thief') {
          playLoss();
          flash('Trộm thoát mất rồi! Giữ Ví Xám xanh để tránh trộm nhé...');
        }
      },
      getState: () => stateRef.current,
    });
    engine.onTapFeedback = (msg) => flash(msg);
    engine.onRoomChange = (nextRoom) => setRoom(nextRoom);
    engine.attach(canvas.getContext('2d')!);
    engineRef.current = engine;
    engine.start();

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
      if (!result) return;
      if (result.hit) {
        if (result.kind === 'tycoon' || result.kind === 'coin') playCoinRain();
        else if (result.kind === 'skunk' || result.kind === 'thief' || result.kind === 'litter')
          playPoof();
        else if (result.kind === 'order' || result.kind === 'room') playTing(1);
      }
    };
    canvas.addEventListener('pointerdown', onTap);

    let lastEngineServed = 0;
    const interval = setInterval(() => {
      setUncollected(engineRef.current?.countUncollected() ?? 0);
      setLitterCount(engineRef.current?.countLitter() ?? 0);
      const served = engineRef.current?.servedTotal ?? 0;
      const delta = served - lastEngineServed;
      if (delta > 0) {
        lastEngineServed = served;
        setQuests((q) => ({ ...q, servedCount: q.servedCount + delta }));
      }
    }, 350);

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

  const switchRoom = (next: RoomKind) => {
    engineRef.current?.setRoom(next);
    setRoom(next);
    playTing(0);
  };

  const handleInvite = () => {
    if (room !== 'dining') switchRoom('dining');
    const ok = engineRef.current?.invite();
    if (ok) playDoorBell();
    else flash('Hết bàn rồi, chờ khách ăn xong hoặc nâng cấp Bàn ghế tre nhé!');
  };

  const handleCollect = () => {
    const total = engineRef.current?.collectCoins() ?? 0;
    if (total > 0) {
      for (let i = 0; i < Math.min(6, Math.ceil(total / 10)); i++) {
        setTimeout(() => playTing(i * 2), i * 70);
      }
      const cur = stateRef.current;
      const leveled = applyGameXp({ ...cur, coins: cur.coins + total }, 5);
      persistState({ ...leveled, penalty: cur.penalty });
      flash(`Thu hoạch ${total.toLocaleString('vi')} Tre Xanh 🎋 + 5 XP!`);
    } else {
      flash('Chưa có Tre Xanh nào trên sàn.');
    }
  };

  const buyUpgrade = (id: string, maxLevel: number, cost: number) => {
    const cur = stateRef.current;
    const currentLv = (cur[id as 'tablesLevel'] ?? 1) as number;
    if (currentLv >= maxLevel) {
      flash('Đã nâng cấp tối đa!');
      return;
    }
    if (cur.coins < cost) {
      flash(`Cần ${cost.toLocaleString('vi')} Tre Xanh 🎋!`);
      return;
    }
    const leveled = applyGameXp(
      { ...cur, coins: cur.coins - cost, [id]: currentLv + 1 },
      25,
    );
    persistState({ ...leveled, penalty: cur.penalty });
    playReward();
    flash(`Nâng cấp lên Lv.${currentLv + 1} (+25 XP)!`);
  };

  const buyExtraStove = () => {
    const cur = stateRef.current;
    const count = cur.stoveCount ?? 1;
    const cost = getNextStoveCost(count);
    if (cost === null) {
      flash('Đã mở tối đa 4 bếp nấu!');
      return;
    }
    if (cur.coins < cost) {
      flash(`Cần ${cost.toLocaleString('vi')} Tre Xanh 🎋 để mua bếp mới!`);
      return;
    }
    const leveled = applyGameXp(
      { ...cur, coins: cur.coins - cost, stoveCount: count + 1 },
      35,
    );
    persistState({ ...leveled, penalty: cur.penalty });
    playReward();
    flash(`🔥 Đã mua thêm Bếp #${count + 1} (+35 XP)!`);
  };

  const upgradeKitchenItem = (kind: 'kitchenLevel' | 'fridgeLevel' | 'shelfLevel') => {
    const cur = stateRef.current;
    const curLv =
      kind === 'kitchenLevel'
        ? cur.kitchenLevel || 1
        : kind === 'fridgeLevel'
          ? cur.fridgeLevel ?? 0
          : cur.shelfLevel ?? 0;
    const cost = getKitchenItemCost(kind, curLv);
    if (cost === null) {
      flash('Đã đạt cấp tối đa Lv.15!');
      return;
    }
    if (cur.coins < cost) {
      flash(`Cần ${cost.toLocaleString('vi')} Tre Xanh 🎋!`);
      return;
    }
    const nextLv = curLv + 1;
    const leveled = applyGameXp(
      { ...cur, coins: cur.coins - cost, [kind]: nextLv },
      28,
    );
    persistState({ ...leveled, penalty: cur.penalty });
    playReward();
    flash(
      curLv === 0
        ? `🎉 Đã sắm mới thành công (+28 XP)!`
        : `⬆️ Đã nâng lên Lv.${nextLv} (+28 XP)!`,
    );
  };

  const buyDish = (dishId: string, cost: number, minLevel: number) => {
    const cur = stateRef.current;
    if ((cur.level || 1) < minLevel) {
      flash(`Quán cần đạt Lv.${minLevel} để mở món này!`);
      return;
    }
    if (cur.unlockedDishes.includes(dishId)) return;
    if (cur.coins < cost) {
      flash(`Cần ${cost.toLocaleString('vi')} Tre Xanh 🎋!`);
      return;
    }
    const leveled = applyGameXp(
      {
        ...cur,
        coins: cur.coins - cost,
        unlockedDishes: [...cur.unlockedDishes, dishId],
      },
      30,
    );
    persistState({ ...leveled, penalty: cur.penalty });
    setQuests((q) => ({ ...q, dishesUnlocked: q.dishesUnlocked + 1 }));
    playReward();
    flash('Đã mở khóa món mới (+30 XP)!');
  };

  const hireStaff = (staffId: StaffId, cost: number, minLevel: number) => {
    const cur = stateRef.current;
    if ((cur.level || 1) < minLevel) {
      flash(`Quán cần đạt Lv.${minLevel} mới mở khóa nhân viên này!`);
      return;
    }
    if (cur.staff.includes(staffId)) return;
    if (cur.coins < cost) {
      flash(`Cần ${cost.toLocaleString('vi')} Tre Xanh 🎋!`);
      return;
    }
    const leveled = applyGameXp(
      {
        ...cur,
        coins: cur.coins - cost,
        staff: [...cur.staff, staffId],
        staffLevels: { ...(cur.staffLevels ?? {}), [staffId]: 1 },
        staffNextPayAt: {
          ...(cur.staffNextPayAt ?? {}),
          [staffId]: Date.now() + SALARY_INTERVAL_MS,
        },
      },
      35,
    );
    persistState({ ...leveled, penalty: cur.penalty });
    playReward();
    flash('Đã thuê nhân viên Lv.1 (+35 XP)! Kỳ lương sau 7 giờ.');
  };

  const payStaffSalary = (staffId: StaffId) => {
    const cur = stateRef.current;
    if (!cur.staff.includes(staffId)) return;
    const curLv = cur.staffLevels?.[staffId] ?? 1;
    const salary = getStaffSalaryCost(curLv);
    if (salary === null) {
      flash('Nhân viên đã đạt cấp tối đa Lv.15!');
      return;
    }
    const nextPayAt = cur.staffNextPayAt?.[staffId] ?? 0;
    if (nextPayAt > nowTs) {
      flash(`Chưa đến kỳ lương 7h (còn ${formatCountdownMs(nextPayAt - nowTs)})!`);
      return;
    }
    if (cur.coins < salary) {
      flash(`Cần ${salary.toLocaleString('vi')} Tre Xanh 🎋 để trả lương!`);
      return;
    }
    const nextLv = Math.min(MAX_STAFF_LEVEL, curLv + 1);
    const leveled = applyGameXp(
      {
        ...cur,
        coins: cur.coins - salary,
        staffLevels: { ...(cur.staffLevels ?? {}), [staffId]: nextLv },
        staffNextPayAt: {
          ...(cur.staffNextPayAt ?? {}),
          [staffId]: nextLv >= MAX_STAFF_LEVEL ? 0 : Date.now() + SALARY_INTERVAL_MS,
        },
      },
      45,
    );
    persistState({ ...leveled, penalty: cur.penalty });
    playReward();
    flash(`💸 Đã trả ${salary.toLocaleString('vi')} Tre! Nhân viên thăng lên Lv.${nextLv}!`);
  };

  const claimQuest = (questId: string, reward: number) => {
    const q = questsRef.current;
    if (q.claimed.includes(questId)) return;
    const cur = stateRef.current;
    const leveled = applyGameXp(
      { ...cur, coins: cur.coins + reward, quests: { ...q, claimed: [...q.claimed, questId] } },
      20,
    );
    persistState({ ...leveled, penalty: cur.penalty });
    setQuests((prev) => ({ ...prev, claimed: [...prev.claimed, questId] }));
    playReward();
    setClaimedFlash(`Đã nhận ${reward.toLocaleString('vi')} Tre Xanh 🎋 + 20 XP!`);
    setTimeout(() => setClaimedFlash(null), 2500);
  };

  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  const msLeft = midnight.getTime() - nowTs;
  const hrsLeft = Math.floor(msLeft / 3600000);
  const minLeft = Math.floor((msLeft % 3600000) / 60000);
  const secLeft = Math.floor((msLeft % 60000) / 1000);
  const countdown = `${String(hrsLeft).padStart(2, '0')}:${String(minLeft).padStart(2, '0')}:${String(secLeft).padStart(2, '0')}`;

  const readyQuests = QUESTS.filter(
    (def) => isQuestComplete(def, quests) && !quests.claimed.includes(def.id),
  );
  const dueStaffCount = (game.staff || []).filter((id) => {
    const lv = game.staffLevels?.[id] ?? 1;
    if (lv >= MAX_STAFF_LEVEL) return false;
    const dueAt = game.staffNextPayAt?.[id] ?? 0;
    return nowTs >= dueAt;
  }).length;

  const questDay = quests.day || today();
  const currentLevel = game.level || 1;
  const neededXp = xpNeededForLevel(currentLevel);
  const xpPct =
    currentLevel >= MAX_GAME_LEVEL ? 100 : Math.min(100, ((game.xp || 0) / neededXp) * 100);

  return (
    <div className="px-3 pt-6 pb-4 space-y-3">
      <header className="space-y-2 px-1">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-hand text-2xl font-bold text-[#4A3F35]">
              🍜 Quán Ăn Việt Nam
            </h1>
            {profile.penaltyActive && (
              <p className="text-[11px] text-[#B05B3A] font-bold">
                ⚠️ Ví Xám vượt hạn mức hôm qua — trộm hay ghé thăm!
              </p>
            )}
          </div>
          <div className="flex gap-1.5">
            <span className="card-paper px-2.5 py-1 text-xs font-bold flex items-center gap-1 bg-[#D9F0C5]">
              <span>🎋</span> {game.coins.toLocaleString('vi')}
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
        </div>

        {/* 50-Level Progress Bar */}
        <div className="card-paper px-3 py-1.5 bg-[#FFF9EC] flex items-center gap-2.5">
          <span className="font-hand text-sm font-bold text-[#4A3F35] shrink-0 flex items-center gap-1">
            <Sparkles size={14} className="text-[#D49B35]" /> Lv.{currentLevel}/{MAX_GAME_LEVEL}
          </span>
          <div className="flex-1 h-3.5 rounded-full border-2 border-[#4A3F35] bg-[#F3E7CE] overflow-hidden relative">
            <div
              className="h-full bg-[#A7D58A] transition-all duration-500"
              style={{ width: `${xpPct}%` }}
            />
            <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-[#4A3F35]">
              {currentLevel >= MAX_GAME_LEVEL
                ? 'CẤP TỐI ĐA 50'
                : `${game.xp || 0} / ${neededXp} XP`}
            </span>
          </div>
        </div>
      </header>

      {eventBanner && (
        <div className="card-paper bg-[#FFE08A] px-3 py-2 text-center animate-pop-in">
          <p className="font-hand text-base font-bold">{eventBanner}</p>
        </div>
      )}

      {/* Khung cảnh Quán Ăn / Gian Bếp */}
      <div className="relative card-paper overflow-hidden p-0">
        <canvas
          ref={canvasRef}
          className="w-full h-auto block touch-none"
          style={{ imageRendering: 'auto', cursor: 'pointer' }}
        />

        {/* Thanh chuyển gian phòng nhanh ngay dưới mép trên canvas */}
        <div className="flex items-center justify-between px-2.5 py-1.5 bg-[#FFF3DC] border-t-2 border-[#4A3F35] text-xs">
          <span className="font-bold text-[#4A3F35]">
            {room === 'dining' ? '🏮 Không gian: Phòng Ăn' : '🔥 Không gian: Gian Bếp'}
            {litterCount > 0 && (
              <span className="ml-2 text-[#B05B3A]">· ♻️ Rác trên sàn: {litterCount}</span>
            )}
          </span>
          {room === 'dining' ? (
            <button
              onClick={() => switchRoom('kitchen')}
              className="btn-sketch bg-[#FFE08A] px-2.5 py-0.5 font-hand font-bold text-xs flex items-center gap-1"
            >
              Sang Gian Bếp <ArrowRight size={13} />
            </button>
          ) : (
            <button
              onClick={() => switchRoom('dining')}
              className="btn-sketch bg-[#D9F0C5] px-2.5 py-0.5 font-hand font-bold text-xs flex items-center gap-1"
            >
              <ArrowLeft size={13} /> Về Phòng Ăn
            </button>
          )}
        </div>
      </div>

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
        className="btn-sketch w-full bg-[#D9E8F5] font-hand text-lg font-bold py-2.5 flex items-center justify-center gap-2 relative"
      >
        <Menu size={20} /> Nâng cấp, Gian Bếp & Nhân viên
        {dueStaffCount > 0 && (
          <span className="absolute -top-2 -right-1 bg-[#E86A5B] text-white text-[10px] font-bold px-2 py-0.5 rounded-full border-2 border-[#4A3F35] animate-pop-in">
            💸 {dueStaffCount} kỳ lương
          </span>
        )}
      </button>

      {/* Hướng dẫn chơi nhanh */}
      <section className="card-paper bg-[#FFF9EC] p-3 text-xs space-y-1.5 text-[#4A3F35]">
        <p className="font-hand text-base font-bold text-[#4A3F35]">
          📖 Mẹo quản lý Quán Ăn Xanh
        </p>
        <ul className="space-y-1 leading-relaxed text-[#6E5C4A]">
          <li>
            - <strong className="text-[#4A3F35]">Nhận đơn & Nấu 5s:</strong> Khi chưa có Mèo Phục Vụ, hãy{' '}
            <strong>bấm vào lời gọi đơn</strong> trên đầu khách để bếp bắt đầu nấu trong 5 giây.
          </li>
          <li>
            - <strong className="text-[#4A3F35]">Sang Gian Bếp (▶):</strong> Bấm mũi tên sang phải để vào{' '}
            <strong>Gian Bếp</strong> mua thêm bếp nấu, sắm <strong>Tủ lạnh</strong> &{' '}
            <strong>Chỗ để đồ</strong>.
          </li>
          <li>
            - <strong className="text-[#4A3F35]">Dọn rác tìm Tre rơi:</strong> Khách ăn xong có thể làm rơi{' '}
            <strong>vỏ chai, giấy vụn, vỏ chuối</strong> — bấm nhặt hoặc thuê Corgi Dọn Dẹp để tìm thêm Tre rơi!
          </li>
          <li>
            - <strong className="text-[#4A3F35]">Trả lương nhân viên (7h/lần):</strong> Cứ 7 tiếng trả lương 1 lần
            (tính bằng nghìn Tre, gấp đôi mỗi kỳ) để nhân viên tăng cấp lên tới <strong>Lv.15</strong>.
          </li>
        </ul>
      </section>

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
                        NHẬN THƯỞNG {def.reward.toLocaleString('vi')} TRE XANH 🎋!
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Restaurant Upgrades, Kitchen, Menu & Staff modal */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-3">
          <div className="card-paper bg-[#FFF9EC] w-full max-w-md max-h-[82vh] overflow-hidden flex flex-col animate-pop-in">
            <div className="flex items-center justify-between p-3 border-b-2 border-[#4A3F35] gap-1">
              <div className="flex gap-1.5 flex-wrap">
                {(
                  [
                    { id: 'devices', label: 'Phòng ăn' },
                    { id: 'kitchen', label: 'Gian bếp' },
                    { id: 'dishes', label: 'Thực đơn' },
                    {
                      id: 'staff',
                      label: dueStaffCount > 0 ? `Nhân viên (${dueStaffCount})` : 'Nhân viên',
                    },
                  ] as { id: MenuTab; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setMenuTab(t.id)}
                    className={`font-hand text-xs font-bold px-2.5 py-1.5 rounded-full border-2 border-[#4A3F35] transition-all ${
                      menuTab === t.id
                        ? 'bg-[#F5C97B] shadow-[2px_2px_0_rgba(74,63,53,0.9)]'
                        : 'bg-[#FFF3DC] opacity-75'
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
              {/* TAB 1: NỘI THẤT PHÒNG ĂN */}
              {menuTab === 'devices' &&
                UPGRADES.map((u) => {
                  const level = (game[u.id as 'tablesLevel'] ?? 1) as number;
                  const nextCost = getUpgradeCost(u, level);
                  return (
                    <div
                      key={u.id}
                      className="text-sm bg-[#FFF3DC] border-2 border-[#4A3F35] rounded-xl p-3 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-bold">
                          {u.label}{' '}
                          <span className="text-xs bg-[#FCE8B8] px-1.5 py-0.5 rounded border border-[#4A3F35]">
                            Lv.{level}/{u.maxLevel}
                          </span>
                        </p>
                        <p className="text-[11px] text-[#8B7B6B] mt-0.5">{u.desc}</p>
                      </div>
                      {nextCost !== null ? (
                        <button
                          onClick={() => buyUpgrade(u.id, u.maxLevel, nextCost)}
                          className="btn-sketch bg-[#A7D58A] font-hand font-bold text-sm px-3 py-1.5 shrink-0"
                        >
                          {nextCost.toLocaleString('vi')} 🎋
                        </button>
                      ) : (
                        <span className="text-[11px] font-bold text-[#7FB069] shrink-0">TỐI ĐA</span>
                      )}
                    </div>
                  );
                })}

              {/* TAB 2: TRANG BỊ GIAN BẾP */}
              {menuTab === 'kitchen' && (() => {
                const stoveCount = game.stoveCount ?? 1;
                const nextStoveCost = getNextStoveCost(stoveCount);
                const kitchenLv = game.kitchenLevel || 1;
                const kitchenCost = getKitchenItemCost('kitchenLevel', kitchenLv);
                const fridgeLv = game.fridgeLevel ?? 0;
                const fridgeCost = getKitchenItemCost('fridgeLevel', fridgeLv);
                const shelfLv = game.shelfLevel ?? 0;
                const shelfCost = getKitchenItemCost('shelfLevel', shelfLv);

                return (
                  <>
                    <div className="text-sm bg-[#FFF3DC] border-2 border-[#4A3F35] rounded-xl p-3 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold flex items-center gap-1">
                          <Flame size={15} className="text-[#E86A5B]" /> Số lượng Bếp nấu{' '}
                          <span className="text-xs bg-[#FCE8B8] px-1.5 py-0.5 rounded border border-[#4A3F35]">
                            {stoveCount}/{MAX_STOVES} bếp
                          </span>
                        </p>
                        <p className="text-[11px] text-[#8B7B6B] mt-0.5">
                          Mỗi bếp nấu được 1 món cùng lúc (ban đầu có 1 bếp)
                        </p>
                      </div>
                      {nextStoveCost !== null ? (
                        <button
                          onClick={buyExtraStove}
                          className="btn-sketch bg-[#F5C97B] font-hand font-bold text-sm px-3 py-1.5 shrink-0"
                        >
                          Mua ({nextStoveCost.toLocaleString('vi')} 🎋)
                        </button>
                      ) : (
                        <span className="text-[11px] font-bold text-[#7FB069] shrink-0">ĐỦ 4 BẾP</span>
                      )}
                    </div>

                    <div className="text-sm bg-[#FFF3DC] border-2 border-[#4A3F35] rounded-xl p-3 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold">
                          🍳 Nâng cấp Bếp nấu{' '}
                          <span className="text-xs bg-[#FCE8B8] px-1.5 py-0.5 rounded border border-[#4A3F35]">
                            Lv.{kitchenLv}/15
                          </span>
                        </p>
                        <p className="text-[11px] text-[#8B7B6B] mt-0.5">
                          Giảm thời gian chế biến món ăn & +10% giá bán mỗi cấp
                        </p>
                      </div>
                      {kitchenCost !== null ? (
                        <button
                          onClick={() => upgradeKitchenItem('kitchenLevel')}
                          className="btn-sketch bg-[#A7D58A] font-hand font-bold text-sm px-3 py-1.5 shrink-0"
                        >
                          {kitchenCost.toLocaleString('vi')} 🎋
                        </button>
                      ) : (
                        <span className="text-[11px] font-bold text-[#7FB069] shrink-0">TỐI ĐA</span>
                      )}
                    </div>

                    <div className="text-sm bg-[#FFF3DC] border-2 border-[#4A3F35] rounded-xl p-3 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold">
                          ❄️ Tủ lạnh bảo quản{' '}
                          <span className="text-xs bg-[#D9E8F5] px-1.5 py-0.5 rounded border border-[#4A3F35]">
                            {fridgeLv === 0 ? 'Chưa có' : `Lv.${fridgeLv}/15`}
                          </span>
                        </p>
                        <p className="text-[11px] text-[#8B7B6B] mt-0.5">
                          Giữ nguyên liệu tươi ngon, tăng +8% giá trị mỗi món ăn/cấp
                        </p>
                      </div>
                      {fridgeCost !== null ? (
                        <button
                          onClick={() => upgradeKitchenItem('fridgeLevel')}
                          className="btn-sketch bg-[#D9E8F5] font-hand font-bold text-sm px-3 py-1.5 shrink-0"
                        >
                          {fridgeLv === 0
                            ? `Mua (${fridgeCost.toLocaleString('vi')} 🎋)`
                            : `${fridgeCost.toLocaleString('vi')} 🎋`}
                        </button>
                      ) : (
                        <span className="text-[11px] font-bold text-[#7FB069] shrink-0">TỐI ĐA</span>
                      )}
                    </div>

                    <div className="text-sm bg-[#FFF3DC] border-2 border-[#4A3F35] rounded-xl p-3 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold">
                          🧺 Chỗ để đồ & Kệ gia vị{' '}
                          <span className="text-xs bg-[#D9F0C5] px-1.5 py-0.5 rounded border border-[#4A3F35]">
                            {shelfLv === 0 ? 'Chưa có' : `Lv.${shelfLv}/15`}
                          </span>
                        </p>
                        <p className="text-[11px] text-[#8B7B6B] mt-0.5">
                          Sắp xếp gọn gàng giúp nấu nhanh hơn & tăng tỷ lệ rớt thêm Tre
                        </p>
                      </div>
                      {shelfCost !== null ? (
                        <button
                          onClick={() => upgradeKitchenItem('shelfLevel')}
                          className="btn-sketch bg-[#D9F0C5] font-hand font-bold text-sm px-3 py-1.5 shrink-0"
                        >
                          {shelfLv === 0
                            ? `Mua (${shelfCost.toLocaleString('vi')} 🎋)`
                            : `${shelfCost.toLocaleString('vi')} 🎋`}
                        </button>
                      ) : (
                        <span className="text-[11px] font-bold text-[#7FB069] shrink-0">TỐI ĐA</span>
                      )}
                    </div>
                  </>
                );
              })()}

              {/* TAB 3: THỰC ĐƠN */}
              {menuTab === 'dishes' &&
                DISHES.map((d) => {
                  const unlocked = game.unlockedDishes.includes(d.id);
                  const levelLocked = currentLevel < d.minLevel;
                  return (
                    <div
                      key={d.id}
                      className="text-sm bg-[#FFF3DC] border-2 border-[#4A3F35] rounded-xl p-3 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-bold">
                          {d.label}{' '}
                          <span className="text-xs font-normal">· giá {d.price} 🎋</span>
                        </p>
                        <p className="text-[11px] text-[#8B7B6B]">
                          {unlocked
                            ? 'Đã mở khóa — khách có thể gọi món này'
                            : levelLocked
                              ? `Mở khóa khi Quán đạt Lv.${d.minLevel}`
                              : 'Sẵn sàng mở khóa cho thực đơn quán'}
                        </p>
                      </div>
                      {unlocked ? (
                        <span className="text-[11px] font-bold text-[#7FB069] shrink-0">✓ Đã mở</span>
                      ) : levelLocked ? (
                        <span className="text-[11px] font-bold text-[#8B7B6B] shrink-0">
                          🔒 Lv.{d.minLevel}
                        </span>
                      ) : (
                        <button
                          onClick={() => buyDish(d.id, d.unlockCost, d.minLevel)}
                          className="btn-sketch bg-[#F5C97B] font-hand font-bold text-sm px-3 py-1.5 shrink-0"
                        >
                          {d.unlockCost} 🎋
                        </button>
                      )}
                    </div>
                  );
                })}

              {/* TAB 4: NHÂN VIÊN */}
              {menuTab === 'staff' && (
                <>
                  <div className="text-[11px] bg-[#FCE8B8] border-2 border-[#4A3F35] rounded-xl p-2 text-[#4A3F35] leading-relaxed">
                    💸 <b>Luật trả lương:</b> Cứ <b>7 giờ</b> trả lương 1 lần (khởi điểm{' '}
                    <b>1.000 Tre</b>, mỗi kỳ gấp đôi: 1k → 2k → 4k...). Trả lương xong nhân viên
                    tăng <b>+1 cấp</b> (tối đa <b>Lv.{MAX_STAFF_LEVEL}</b>).
                  </div>
                  {STAFF_TYPES.map((s) => {
                    const hired = game.staff.includes(s.id);
                    const levelLocked = currentLevel < s.minLevel;
                    const staffLv = game.staffLevels?.[s.id] ?? 1;
                    const salaryCost = getStaffSalaryCost(staffLv);
                    const nextPayAt = game.staffNextPayAt?.[s.id] ?? 0;
                    const isDue = hired && staffLv < MAX_STAFF_LEVEL && nowTs >= nextPayAt;

                    return (
                      <div
                        key={s.id}
                        className="text-sm bg-[#FFF3DC] border-2 border-[#4A3F35] rounded-xl p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-bold flex items-center gap-1.5 flex-wrap">
                              <span>🐾 {s.label}</span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#E8F5DF] border border-[#4A3F35] text-[#2F5E24]">
                                {s.zoneLabel}
                              </span>
                              {hired && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#FFE08A] border border-[#4A3F35]">
                                  Lv.{staffLv}/{MAX_STAFF_LEVEL}
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-[#8B7B6B] mt-0.5">{s.desc}</p>
                          </div>

                          {!hired ? (
                            levelLocked ? (
                              <span className="text-[11px] font-bold text-[#8B7B6B] shrink-0">
                                🔒 Quán Lv.{s.minLevel}
                              </span>
                            ) : (
                              <button
                                onClick={() => hireStaff(s.id, s.hireCost, s.minLevel)}
                                className="btn-sketch bg-[#D9E8F5] font-hand font-bold text-sm px-3 py-1.5 shrink-0"
                              >
                                Thuê {s.hireCost} 🎋
                              </button>
                            )
                          ) : staffLv >= MAX_STAFF_LEVEL ? (
                            <span className="text-[11px] font-bold text-[#7FB069] shrink-0">
                              ★ MAX Lv.15
                            </span>
                          ) : null}
                        </div>

                        {hired && staffLv < MAX_STAFF_LEVEL && salaryCost !== null && (
                          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#D9C8A9]">
                            <span className="text-[11px] font-bold text-[#6E5C4A]">
                              {isDue
                                ? '⚠️ Đã đến kỳ trả lương 7h!'
                                : `⏳ Kỳ lương sau: ${formatCountdownMs(nextPayAt - nowTs)}`}
                            </span>
                            <button
                              onClick={() => payStaffSalary(s.id)}
                              disabled={!isDue}
                              className={`btn-sketch font-hand font-bold text-xs px-3 py-1 shrink-0 ${
                                isDue
                                  ? 'bg-[#F5C97B] animate-wobble'
                                  : 'bg-[#E6E2DA] opacity-60 cursor-not-allowed'
                              }`}
                            >
                              Trả lương {salaryCost.toLocaleString('vi')} 🎋 (→ Lv.{staffLv + 1})
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
