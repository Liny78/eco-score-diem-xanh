import { today } from '@/lib/supabase';
import type { QuestProgress, GameStateData } from '@/lib/gameTypes';

export interface QuestDef {
  id: string;
  label: (target: number) => string;
  target: number;
  reward: number;
  /** returns current progress value */
  progress: (q: QuestProgress) => number;
}

export const QUESTS: QuestDef[] = [
  {
    id: 'serve10',
    label: (t) => `Phục vụ ${t} lượt khách`,
    target: 10,
    reward: 2000,
    progress: (q) => q.servedCount,
  },
  {
    id: 'serve25',
    label: (t) => `Phục vụ ${t} lượt khách`,
    target: 25,
    reward: 6000,
    progress: (q) => q.servedCount,
  },
  {
    id: 'unlock1',
    label: () => 'Mở khóa 1 món Việt mới',
    target: 1,
    reward: 4000,
    progress: (q) => q.dishesUnlocked,
  },
  {
    id: 'co2ok',
    label: () => 'Giữ CO2 Trang 1 dưới 5,5kg đến cuối ngày',
    target: 1,
    reward: 8000,
    progress: (q) => (q.co2UnderLimit ? 1 : 0),
  },
  {
    id: 'serve40',
    label: (t) => `Phục vụ ${t} lượt khách (thành tựu vàng)`,
    target: 40,
    reward: 20000,
    progress: (q) => q.servedCount,
  },
];

export function freshQuests(): QuestProgress {
  return {
    day: today(),
    servedCount: 0,
    dishesUnlocked: 0,
    co2UnderLimit: null,
    claimed: [],
  };
}

/** Get quests for the current day, resetting if stale */
export function questsForToday(state: GameStateData): QuestProgress {
  const q = state.quests;
  if (!q || q.day !== today()) return freshQuests();
  return { ...freshQuests(), ...q, claimed: q.claimed ?? [] };
}

export function isQuestComplete(def: QuestDef, q: QuestProgress): boolean {
  return def.progress(q) >= def.target;
}
