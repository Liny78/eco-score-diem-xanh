import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { supabase, today } from '@/lib/supabase';
import { DEFAULT_GAME_STATE, FIXED_GAME_STATE_ID, type GameStateData } from '@/lib/gameTypes';

export interface EcoProfile {
  co2Today: number;
  checkedIn: boolean;
  penaltyActive: boolean;
  gameCoins: number;
  gameStars: number;
}

interface EcoContextValue {
  profile: EcoProfile;
  game: GameStateData;
  loaded: boolean;
  refresh: () => Promise<void>;
  addCo2: (kg: number) => Promise<void>;
  checkIn: () => Promise<'ok' | 'over' | 'already'>;
  saveGame: (next: GameStateData) => Promise<void>;
}

const EcoContext = createContext<EcoContextValue | null>(null);

const EMPTY_PROFILE: EcoProfile = {
  co2Today: 0,
  checkedIn: false,
  penaltyActive: false,
  gameCoins: 0,
  gameStars: 0,
};

function isNetworkError(err: unknown): boolean {
  const msg = String((err as Error)?.message ?? '');
  return msg.includes('Failed to fetch') || msg.includes('network') || msg.includes('TypeError');
}

export function EcoProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<EcoProfile>(EMPTY_PROFILE);
  const [game, setGame] = useState<GameStateData>(DEFAULT_GAME_STATE);
  const [loaded, setLoaded] = useState(false);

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
      // offline / network issue — keep local defaults
      console.warn('game_state load skipped:', err);
    }
  }, []);

  const loadProfile = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('eco_profile')
        .select('co2_today, checked_in, penalty_active, game_coins, game_stars')
        .eq('day', today())
        .maybeSingle();
      if (error) throw error;
      if (data) {
        setProfile({
          co2Today: Number(data.co2_today) || 0,
          checkedIn: data.checked_in,
          penaltyActive: data.penalty_active,
          gameCoins: data.game_coins ?? 0,
          gameStars: data.game_stars ?? 0,
        });
      } else {
        setProfile(EMPTY_PROFILE);
      }
    } catch (err) {
      // offline / network issue — keep local defaults
      console.warn('eco_profile load skipped:', err);
      setProfile(EMPTY_PROFILE);
    }
  }, []);

  const refresh = useCallback(async () => {
    await Promise.all([loadProfile(), loadGame()]);
    setLoaded(true);
  }, [loadProfile, loadGame]);

  useEffect(() => {
    refresh().catch(() => setLoaded(true));
  }, [refresh]);

  const addCo2 = useCallback(
    async (kg: number) => {
      setProfile((p) => ({ ...p, co2Today: Math.max(0, p.co2Today + kg) }));
      try {
        const { error } = await supabase
          .from('eco_profile')
          .upsert(
            { day: today(), co2_today: profile.co2Today + kg },
            { onConflict: 'day' },
          );
        if (error) throw error;
      } catch (err) {
        // offline — local state already updated; history.ts persists locally
        if (!isNetworkError(err)) console.error(err);
      }
    },
    [profile.co2Today],
  );

  const checkIn = useCallback(async (): Promise<'ok' | 'over' | 'already'> => {
    if (profile.checkedIn) return 'already';
    const over = profile.co2Today > 5.5;
    setProfile((p) => ({ ...p, checkedIn: true, penaltyActive: over }));
    try {
      const { error } = await supabase
        .from('eco_profile')
        .upsert(
          {
            day: today(),
            checked_in: true,
            penalty_active: over,
            co2_today: profile.co2Today,
          },
          { onConflict: 'day' },
        );
      if (error) throw error;
    } catch (err) {
      if (!isNetworkError(err)) console.error(err);
    }
    return over ? 'over' : 'ok';
  }, [profile]);

  const saveGame = useCallback(async (next: GameStateData) => {
    setGame(next);
    setProfile((p) => ({ ...p, gameCoins: next.coins, gameStars: next.stars }));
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
      // offline — keep local game state only
      if (!isNetworkError(err)) console.error(err);
    }
  }, []);

  return (
    <EcoContext.Provider
      value={{ profile, game, loaded, refresh, addCo2, checkIn, saveGame }}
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
