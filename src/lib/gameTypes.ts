export interface QuestProgress {
  day: string;
  servedCount: number;
  dishesUnlocked: number;
  co2UnderLimit: boolean | null;
  claimed: string[];
}

export interface GameStateData {
  level: number;
  xp: number;
  tablesLevel: number;
  counterLevel: number;
  kitchenLevel: number;
  decorLevel: number;
  unlockedDishes: string[];
  staff: string[];
  staffLevels?: Record<string, number>;
  staffNextPayAt?: Record<string, number>;
  stoveCount?: number;
  fridgeLevel?: number;
  shelfLevel?: number;
  coins: number;
  stars: number;
  quests?: QuestProgress | null;
}

export const MAX_GAME_LEVEL = 50;

export function xpNeededForLevel(level: number): number {
  return Math.round(60 + Math.pow(Math.max(1, level), 1.45) * 28);
}

export function applyGameXp(state: GameStateData, gainedXp: number): GameStateData {
  let level = Math.min(MAX_GAME_LEVEL, Math.max(1, state.level || 1));
  let xp = Math.max(0, (state.xp || 0) + gainedXp);
  while (level < MAX_GAME_LEVEL && xp >= xpNeededForLevel(level)) {
    xp -= xpNeededForLevel(level);
    level += 1;
  }
  if (level >= MAX_GAME_LEVEL) {
    xp = Math.min(xp, xpNeededForLevel(MAX_GAME_LEVEL));
  }
  return { ...state, level, xp };
}

export const DEFAULT_GAME_STATE: GameStateData = {
  level: 1,
  xp: 0,
  tablesLevel: 1,
  counterLevel: 1,
  kitchenLevel: 1,
  decorLevel: 1,
  unlockedDishes: ['pho'],
  staff: [],
  staffLevels: {},
  staffNextPayAt: {},
  stoveCount: 1,
  fridgeLevel: 0,
  shelfLevel: 0,
  coins: 20,
  stars: 0,
};

export const FIXED_GAME_STATE_ID = '00000000-0000-4000-8000-000000000001';
