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
import { DEFAULT_GAME_STATE, type GameStateData } from '@/lib/gameTypes';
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

const GAME_BACKUP_PREFIX = 'eco_game_backup_';

function readGameBackup(uid: string): GameStateData | null {
  try {
    const raw = localStorage.getItem(`${GAME_BACKUP_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return { ...DEFAULT_GAME_STATE, ...(parsed as GameStateData) };
  } catch {
    return null;
  }
}

function writeGameBackup(uid: string, data: GameStateData): void {
  try {
    localStorage.setItem(`${GAME_BACKUP_PREFIX}${uid}`, JSON.stringify(data));
  } catch {
    // ignore storage quota / private mode
  }
}

function getYesterdayStr(): string {
  const d = new Date(Date.now() + 7 * 60 * 60 * 1000);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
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
  const accountRef = useRef<PlayerAccount>(account);
  const gameRef = useRef<GameStateData>(DEFAULT_GAME_STATE);
  const gameReadyRef = useRef(false);
  const loadedUidRef = useRef<string | null>(null);

  useEffect(() => {
    accountRef.current = account;
  }, [account]);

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
              .eq('uid', currentAcc.uid)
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

        accountRef.current = nextAcc;
        setAccount(nextAcc);
        await syncAccountToCloud(nextAcc);

        // Chỉ giữ chuỗi khi đã Set Tri kỉ (2 bên đồng ý)
        if (passed) {
          await recordCompanionGreenDay(nextAcc.uid, yesterdayStr);
        }

        if (overLimit) {
          setProfile((p) => ({ ...p, penaltyActive: true }));
          try {
            await supabase
              .from('eco_profile')
              .upsert(
                { uid: currentAcc.uid, day: todayStr, penalty_active: true },
                { onConflict: 'uid,day' },
              );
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

  // Tải Quán Ăn riêng theo đúng uid — khóa ghi đè nếu tải lỗi hoặc đang load
  const loadGame = useCallback(async (targetUid: string) => {
    gameReadyRef.current = false;
    const backup = readGameBackup(targetUid);

    try {
      const { data, error } = await supabase
        .from('player_profiles')
        .select('game_data')
        .eq('uid', targetUid)
        .maybeSingle();

      if (accountRef.current.uid !== targetUid) return;

      if (error) {
        console.error('Lỗi tải game_data:', error);
        if (backup) {
          gameRef.current = backup;
          setGame(backup);
        }
        return; // giữ gameReadyRef = false để không ghi đè dữ liệu trắng lên server
      }

      const merged = data?.game_data
        ? { ...DEFAULT_GAME_STATE, ...(data.game_data as GameStateData) }
        : (backup ?? DEFAULT_GAME_STATE);

      gameRef.current = merged;
      setGame(merged);
      writeGameBackup(targetUid, merged);
      loadedUidRef.current = targetUid;
      gameReadyRef.current = true;
    } catch (err) {
      if (accountRef.current.uid !== targetUid) return;
      console.error('Lỗi mạng khi tải game_data:', err);
      if (backup) {
        gameRef.current = backup;
        setGame(backup);
      }
    }
  }, []);

  // Tải Ví Xám riêng theo đúng (uid, today)
  const loadProfile = useCallback(async (targetUid: string) => {
    const localDay = getDay(today());
    try {
      const { data, error } = await supabase
        .from('eco_profile')
        .select('co2_today, checked_in, penalty_active, game_coins, game_stars')
        .eq('uid', targetUid)
        .eq('day', today())
        .maybeSingle();
      if (error) throw error;
      if (data) {
        setProfile({
          co2Today: Math.max(localDay.totalCo2, Number(data.co2_today) || 0),
          checkedIn: Boolean(data.checked_in),
          penaltyActive: Boolean(data.penalty_active),
          gameCoins: data.game_coins ?? 0,
          gameStars: data.game_stars ?? 0,
        });
      } else {
        setProfile({ ...EMPTY_PROFILE, co2Today: localDay.totalCo2 });
      }
    } catch {
      setProfile({ ...EMPTY_PROFILE, co2Today: localDay.totalCo2 });
    }
  }, []);

  const refresh = useCallback(async () => {
    const initialAcc = getLocalAccount();
    accountRef.current = initialAcc;
    setAccount(initialAcc);
    await Promise.all([loadProfile(initialAcc.uid), loadGame(initialAcc.uid)]);
    const settledAcc = await runMidnightAutoSettle(initialAcc);
    if (settledAcc === initialAcc) {
      await syncAccountToCloud(settledAcc);
    }
    setLoaded(true);
  }, [loadProfile, loadGame, runMidnightAutoSettle]);

  useEffect(() => {
    refresh().catch(() => setLoaded(true));
  }, [refresh]);

  useEffect(() => {
    const timer = setInterval(() => {
      const currentAcc = accountRef.current;
      const currentToday = today();
      if (currentAcc.lastSettledDay && currentAcc.lastSettledDay !== currentToday) {
        loadProfile(currentAcc.uid)
          .then(() => runMidnightAutoSettle(currentAcc))
          .catch(() => {});
      }
    }, 10000);
    return () => clearInterval(timer);
  }, [loadProfile, runMidnightAutoSettle]);

  const addCo2 = useCallback(
    async (kg: number) => {
      const nextCo2 = Math.max(0, profile.co2Today + kg);
      setProfile((p) => ({ ...p, co2Today: nextCo2 }));
      try {
        const { error } = await supabase
          .from('eco_profile')
          .upsert(
            { uid: account.uid, day: today(), co2_today: nextCo2 },
            { onConflict: 'uid,day' },
          );
        if (error) throw error;
      } catch (err) {
        if (!isNetworkError(err)) console.error(err);
      }
    },
    [profile.co2Today, account.uid],
  );

  const saveGame = useCallback(async (next: GameStateData) => {
    // 1. Khóa cứng: chưa tải xong dữ liệu thật từ server thì không cho ghi đè
    if (!gameReadyRef.current || !loadedUidRef.current) {
      return;
    }

    const cleanGame: GameStateData = { ...next };
    delete (cleanGame as GameStateData & { penalty?: boolean }).penalty;

    // 2. Chặn ghi đè bất thường: đang có tiến trình mà bất ngờ tụt về trắng trơn
    const prev = gameRef.current;
    const hadProgress = (prev.level || 1) > 1 || (prev.staff?.length ?? 0) > 0;
    const looksReset =
      (cleanGame.level || 1) <= 1 &&
      (cleanGame.xp || 0) === 0 &&
      (cleanGame.staff?.length ?? 0) === 0;
    if (hadProgress && looksReset) {
      return;
    }

    gameRef.current = cleanGame;
    setGame(cleanGame);
    setProfile((p) => ({ ...p, gameCoins: cleanGame.coins, gameStars: cleanGame.stars }));

    const targetUid = loadedUidRef.current;
    writeGameBackup(targetUid, cleanGame);

    const updatedAcc: PlayerAccount = {
      ...accountRef.current,
      gameLevel: cleanGame.level || 1,
      gameCoins: cleanGame.coins,
      gameStars: cleanGame.stars,
    };
    accountRef.current = updatedAcc;
    setAccount(updatedAcc);

    try {
      await syncAccountToCloud(updatedAcc, cleanGame);
    } catch (err) {
      if (!isNetworkError(err)) console.error(err);
    }
  }, []);

  const updateAccount = useCallback(
    async (next: PlayerAccount, restoredGame?: GameStateData) => {
      accountRef.current = next;
      setAccount(next);
      if (restoredGame) {
        const mergedGame = { ...DEFAULT_GAME_STATE, ...restoredGame };
        gameRef.current = mergedGame;
        setGame(mergedGame);
        writeGameBackup(next.uid, mergedGame);
        loadedUidRef.current = next.uid;
        gameReadyRef.current = true;
        await syncAccountToCloud(next, mergedGame);
      } else {
        await loadGame(next.uid);
        await syncAccountToCloud(next);
      }
      await loadProfile(next.uid);
    },
    [loadGame, loadProfile],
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
