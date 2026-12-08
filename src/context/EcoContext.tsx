import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { supabase, today } from '@/lib/supabase';
import {
  DEFAULT_GAME_STATE,
  FIXED_GAME_STATE_ID,
  MAX_GAME_LEVEL,
  xpNeededForLevel,
  type GameStateData,
} from '@/lib/gameTypes';
import { getDay, markCheckedIn } from '@/lib/history';
import {
  loadLocalAccount,
  syncAccountToCloud,
  recordGreenDayForCompanions,
  type PlayerAccount,
} from '@/lib/playerProfile';
import { DAILY_LIMIT_KG } from '@/data/constants';

export interface EcoProfile {
  co2Today: number;
  checkedIn: boolean;
  penaltyActive: boolean;
  gameCoins: number;
  gameStars: number;
}

export interface AutoSettlementSummary {
  settledDay: string;
  co2Kg: number;
  status: 'green' | 'over' | 'empty';
  pointsEarned: number;
  newStreak: number;
}

interface EcoContextValue {
  profile: EcoProfile;
  game: GameStateData;
  account: PlayerAccount;
  loaded: boolean;
  settlementNotice: AutoSettlementSummary | null;
  dismissSettlementNotice: () => void;
  refresh: () => Promise<void>;
  addCo2: (kg: number) => Promise<void>;
  saveGame: (next: GameStateData) => Promise<void>;
  grantGameXp: (xpDelta: number) => Promise<void>;
  updateAccount: (next: PlayerAccount, restoredGame?: GameStateData) => Promise<void>;
}

const EcoContext = createContext<EcoContextValue | null>(null);

const LAST_SETTLED_KEY = 'eco_last_settled_day_v1';

const EMPTY_PROFILE: EcoProfile = {
  co2Today: 0,
  checkedIn: false,
  penaltyActive: false,
  gameCoins: 20,
  gameStars: 0,
};

function isNetworkError(err: unknown): boolean {
  const msg = String((err as Error)?.message ?? '');
  return msg.includes('Failed to fetch') || msg.includes('network') || msg.includes('TypeError');
}

function dayDiff(fromDay: string, toDay: string): number {
  const a = new Date(fromDay + 'T00:00:00').getTime();
  const b = new Date(toDay + 'T00:00:00').getTime();
  return Math.round((b - a) / 86400000);
}

export function EcoProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<EcoProfile>(EMPTY_PROFILE);
  const [game, setGame] = useState<GameStateData>(DEFAULT_GAME_STATE);
  const [account, setAccount] = useState<PlayerAccount>(() => loadLocalAccount());
  const [loaded, setLoaded] = useState(false);
  const [settlementNotice, setSettlementNotice] = useState<AutoSettlementSummary | null>(null);
  const settlingRef = useRef(false);

  const runAutoMidnightSettlement = useCallback(
    async (currentAccount: PlayerAccount) => {
      if (settlingRef.current) return { penaltyForToday: false, account: currentAccount };
      settlingRef.current = true;

      try {
        const currentDay = today();
        const storedLast =
          localStorage.getItem(LAST_SETTLED_KEY) || currentAccount.lastSettledDay;

        if (!storedLast) {
          localStorage.setItem(LAST_SETTLED_KEY, currentDay);
          const initAcc = { ...currentAccount, lastSettledDay: currentDay };
          await syncAccountToCloud(initAcc);
          return { penaltyForToday: false, account: initAcc };
        }

        if (storedLast >= currentDay) {
          return { penaltyForToday: false, account: currentAccount };
        }

        // Crossed 00:00 -> automatically settle storedLast!
        const elapsedDays = dayDiff(storedLast, currentDay);
        const rec = getDay(storedLast);
        const hasEntries = rec.entries.length > 0;
        const overLimit = rec.totalCo2 > DAILY_LIMIT_KG;

        let status: 'green' | 'over' | 'empty' = 'empty';
        let pointsEarned = 0;
        let newStreak = 0;
        let penaltyForToday = false;

        if (hasEntries && !overLimit) {
          status = 'green';
          const savedKg = Math.max(0, DAILY_LIMIT_KG - rec.totalCo2);
          pointsEarned = 10 + Math.round(savedKg * 2);
          newStreak = elapsedDays === 1 ? currentAccount.greenDays + 1 : 1;
          penaltyForToday = false;
        } else if (overLimit) {
          status = 'over';
          pointsEarned = 0;
          newStreak = 0;
          penaltyForToday = elapsedDays === 1;
        } else {
          status = 'empty';
          pointsEarned = 0;
          newStreak = 0;
          penaltyForToday = false;
        }

        markCheckedIn(storedLast, overLimit);
        localStorage.setItem(LAST_SETTLED_KEY, currentDay);

        const nextAcc: PlayerAccount = {
          ...currentAccount,
          greenPoints: currentAccount.greenPoints + pointsEarned,
          greenDays: newStreak,
          lastSettledDay: currentDay,
        };

        await syncAccountToCloud(nextAcc);
        await recordGreenDayForCompanions(
          nextAcc.uid,
          storedLast,
          status === 'green',
        );

        try {
          await supabase.from('eco_profile').upsert(
            {
              day: storedLast,
              checked_in: true,
              penalty_active: overLimit,
              co2_today: rec.totalCo2,
            },
            { onConflict: 'day' },
          );
          await supabase.from('eco_profile').upsert(
            {
              day: currentDay,
              checked_in: false,
              penalty_active: penaltyForToday,
              co2_today: getDay(currentDay).totalCo2,
            },
            { onConflict: 'day' },
          );
        } catch {
          // offline safe
        }

        setAccount(nextAcc);
        setSettlementNotice({
          settledDay: storedLast,
          co2Kg: rec.totalCo2,
          status,
          pointsEarned,
          newStreak,
        });

        return { penaltyForToday, account: nextAcc };
      } finally {
        settlingRef.current = false;
      }
    },
    [],
  );

  const loadGame = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('game_state')
        .select('data')
        .eq('id', FIXED_GAME_STATE_ID)
        .maybeSingle();
      if (error) throw error;
      if (data?.data) {
        setGame({ ...DEFAULT_GAME_STATE, ...(data.data as GameStateData) });
      }
    } catch (err) {
      console.warn('game_state load skipped:', err);
    }
  }, []);

  const loadProfile = useCallback(async (penaltyOverride?: boolean) => {
    const localDay = getDay(today());
    try {
      const { data, error } = await supabase
        .from('eco_profile')
        .select('co2_today, checked_in, penalty_active, game_coins, game_stars')
        .eq('day', today())
        .maybeSingle();
      if (error) throw error;
      if (data) {
        setProfile({
          co2Today: Math.max(localDay.totalCo2, Number(data.co2_today) || 0),
          checkedIn: Boolean(data.checked_in),
          penaltyActive: penaltyOverride ?? Boolean(data.penalty_active),
          gameCoins: data.game_coins ?? 20,
          gameStars: data.game_stars ?? 0,
        });
      } else {
        setProfile({
          ...EMPTY_PROFILE,
          co2Today: localDay.totalCo2,
          penaltyActive: penaltyOverride ?? false,
        });
      }
    } catch {
      setProfile({
        ...EMPTY_PROFILE,
        co2Today: localDay.totalCo2,
        penaltyActive: penaltyOverride ?? false,
      });
    }
  }, []);

  const refresh = useCallback(async () => {
    const localAcc = loadLocalAccount();
    setAccount(localAcc);
    const { penaltyForToday, account: settledAcc } =
      await runAutoMidnightSettlement(localAcc);
    await Promise.all([loadProfile(penaltyForToday), loadGame()]);
    await syncAccountToCloud(settledAcc);
    setLoaded(true);
  }, [runAutoMidnightSettlement, loadProfile, loadGame]);

  useEffect(() => {
    refresh().catch(() => setLoaded(true));
  }, [refresh]);

  // Watch clock every 15s so if app stays open across 00:00, it settles immediately
  useEffect(() => {
    const timer = setInterval(() => {
      const last = localStorage.getItem(LAST_SETTLED_KEY);
      if (last && last < today()) {
        refresh().catch(() => {});
      }
    }, 15000);
    return () => clearInterval(timer);
  }, [refresh]);

  const addCo2 = useCallback(
    async (kg: number) => {
      const nextCo2 = Math.max(0, profile.co2Today + kg);
      setProfile((p) => ({ ...p, co2Today: nextCo2 }));
      try {
        const { error } = await supabase
          .from('eco_profile')
          .upsert(
            { day: today(), co2_today: nextCo2 },
            { onConflict: 'day' },
          );
        if (error) throw error;
      } catch (err) {
        if (!isNetworkError(err)) console.error(err);
      }
    },
    [profile.co2Today],
  );

  const saveGame = useCallback(
    async (next: GameStateData) => {
      setGame(next);
      setProfile((p) => ({ ...p, gameCoins: next.coins, gameStars: next.stars }));
      const updatedAcc: PlayerAccount = {
        ...account,
        gameLevel: next.level,
        gameCoins: next.coins,
        gameStars: next.stars,
      };
      setAccount(updatedAcc);
      syncAccountToCloud(updatedAcc, next).catch(() => {});

      try {
        const { error } = await supabase.from('game_state').upsert(
          {
            id: FIXED_GAME_STATE_ID,
            data: next,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' },
        );
        if (error) throw error;
      } catch (err) {
        if (!isNetworkError(err)) console.error(err);
      }
    },
    [account],
  );

  const grantGameXp = useCallback(
    async (xpDelta: number) => {
      let lv = game.level;
      let xp = game.xp + xpDelta;
      while (lv < MAX_GAME_LEVEL && xp >= xpNeededForLevel(lv)) {
        xp -= xpNeededForLevel(lv);
        lv += 1;
      }
      if (lv >= MAX_GAME_LEVEL) {
        lv = MAX_GAME_LEVEL;
        xp = 0;
      }
      await saveGame({ ...game, level: lv, xp });
    },
    [game, saveGame],
  );

  const updateAccount = useCallback(
    async (next: PlayerAccount, restoredGame?: GameStateData) => {
      setAccount(next);
      if (restoredGame) {
        const mergedGame = { ...DEFAULT_GAME_STATE, ...restoredGame };
        setGame(mergedGame);
        await syncAccountToCloud(next, mergedGame);
      } else {
        await syncAccountToCloud(next);
      }
    },
    [],
  );

  const dismissSettlementNotice = useCallback(() => {
    setSettlementNotice(null);
  }, []);

  return (
    <EcoContext.Provider
      value={{
        profile,
        game,
        account,
        loaded,
        settlementNotice,
        dismissSettlementNotice,
        refresh,
        addCo2,
        saveGame,
        grantGameXp,
        updateAccount,
      }}
    >
      {children}
    </EcoContext.Provider>
  );
}

export function useEco() {
  const ctx = useContext(EcoContext);
  if (!ctx) throw new Error('useEco must be used within EcoProvider');
  return ctx;
}
