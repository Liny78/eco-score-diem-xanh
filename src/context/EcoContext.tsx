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
import { DEFAULT_GAME_STATE, FIXED_GAME_STATE_ID, type GameStateData } from '@/lib/gameTypes';
import { getDay, markCheckedIn } from '@/lib/history';
import {
  getLocalAccount,
  recordCompanionGreenDay,
  syncAccountToCloud,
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

export interface SettlementNotice {
  day: string;
  co2: number;
  passed: boolean;
  pointsDelta: number;
  newStreak: number;
}

interface EcoContextValue {
  profile: EcoProfile;
  game: GameStateData;
  account: PlayerAccount;
  loaded: boolean;
  settlementNotice: SettlementNotice | null;
  dismissSettlementNotice: () => void;
  refresh: () => Promise<void>;
  addCo2: (kg: number) => Promise<void>;
  saveGame: (next: GameStateData) => Promise<void>;
  updateAccount: (next: PlayerAccount, restoredGame?: GameStateData) => Promise<void>;
}

const EcoContext = createContext<EcoContextValue | null>(null);

const EMPTY_PROFILE: EcoProfile = {
  co2Today: 0,
  checkedIn: false,
  penaltyActive: false,
  gameCoins: 0,
  gameStars: 0,
};

function getYesterdayStr(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function isNetworkError(err: unknown): boolean {
  const msg = String((err as Error)?.message ?? '');
  return msg.includes('Failed to fetch') || msg.includes('network') || msg.includes('TypeError');
}

export function EcoProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<EcoProfile>(EMPTY_PROFILE);
  const [game, setGame] = useState<GameStateData>(DEFAULT_GAME_STATE);
  const [account, setAccount] = useState<PlayerAccount>(() => getLocalAccount());
  const [loaded, setLoaded] = useState(false);
  const [settlementNotice, setSettlementNotice] = useState<SettlementNotice | null>(null);
  const settlingRef = useRef(false);

  const runMidnightAutoSettle = useCallback(
    async (currentAcc: PlayerAccount): Promise<PlayerAccount> => {
      if (settlingRef.current) return currentAcc;
      const todayStr = today();
      const yesterdayStr = getYesterdayStr();

      if (currentAcc.lastSettledDay === todayStr) {
        return currentAcc;
      }

      settlingRef.current = true;
      try {
        const yRec = getDay(yesterdayStr);
        let yCo2 = yRec.totalCo2;
        let hasLogs = yRec.entries.length > 0;

        if (!hasLogs && yCo2 === 0) {
          try {
            const { data } = await supabase
              .from('eco_profile')
              .select('co2_today')
              .eq('day', yesterdayStr)
              .maybeSingle();
            if (data && Number(data.co2_today) > 0) {
              yCo2 = Number(data.co2_today);
              hasLogs = true;
            }
          } catch {
            // offline fallback
          }
        }

        const passed = hasLogs && yCo2 <= DAILY_LIMIT_KG;
        const overLimit = yCo2 > DAILY_LIMIT_KG;
        const pointsDelta = passed ? 15 : 0;
        const nextStreak = passed ? currentAcc.greenDays + 1 : 0;

        markCheckedIn(yesterdayStr, !passed);

        const nextAcc: PlayerAccount = {
          ...currentAcc,
          greenPoints: currentAcc.greenPoints + pointsDelta,
          greenDays: nextStreak,
          lastSettledDay: todayStr,
        };

        setAccount(nextAcc);
        await syncAccountToCloud(nextAcc);

        if (passed) {
          await recordCompanionGreenDay(nextAcc.uid, yesterdayStr);
        }

        if (overLimit) {
          setProfile((p) => ({ ...p, penaltyActive: true }));
          try {
            await supabase
              .from('eco_profile')
              .upsert({ day: todayStr, penalty_active: true }, { onConflict: 'day' });
          } catch {
            // ignore
          }
        }

        setSettlementNotice({
          day: yesterdayStr,
          co2: yCo2,
          passed,
          pointsDelta,
          newStreak: nextStreak,
        });

        return nextAcc;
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

  const loadProfile = useCallback(async () => {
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
          checkedIn: data.checked_in,
          penaltyActive: data.penalty_active,
          gameCoins: data.game_coins ?? 0,
          gameStars: data.game_stars ?? 0,
        });
      } else {
        setProfile({ ...EMPTY_PROFILE, co2Today: localDay.totalCo2 });
      }
    } catch (err) {
      console.warn('eco_profile load skipped:', err);
      setProfile({ ...EMPTY_PROFILE, co2Today: localDay.totalCo2 });
    }
  }, []);

  const refresh = useCallback(async () => {
    await Promise.all([loadProfile(), loadGame()]);
    const initialAcc = getLocalAccount();
    const settledAcc = await runMidnightAutoSettle(initialAcc);
    await syncAccountToCloud(settledAcc);
    setLoaded(true);
  }, [loadProfile, loadGame, runMidnightAutoSettle]);

  useEffect(() => {
    refresh().catch(() => setLoaded(true));
  }, [refresh]);

  // Kiểm tra tự động qua 00:00 mỗi 10 giây khi người dùng đang mở app
  useEffect(() => {
    const timer = setInterval(() => {
      const currentToday = today();
      if (account.lastSettledDay && account.lastSettledDay !== currentToday) {
        loadProfile()
          .then(() => runMidnightAutoSettle(account))
          .catch(() => {});
      }
    }, 10000);
    return () => clearInterval(timer);
  }, [account, loadProfile, runMidnightAutoSettle]);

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
      setAccount((prev) => {
        const updatedAcc: PlayerAccount = {
          ...prev,
          gameLevel: next.level || 1,
          gameCoins: next.coins,
          gameStars: next.stars,
        };
        syncAccountToCloud(updatedAcc, next);
        return updatedAcc;
      });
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
    [],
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
