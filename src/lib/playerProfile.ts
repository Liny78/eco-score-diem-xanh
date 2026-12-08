import { supabase } from '@/lib/supabase';
import type { GameStateData } from '@/lib/gameTypes';

export interface AvatarOption {
  id: string;
  emoji: string;
  name: string;
}

export interface FrameOption {
  id: string;
  name: string;
  minLevel: number;
  ringClass: string;
  badgeBg: string;
}

export interface TitleOption {
  id: string;
  name: string;
  minPoints: number;
  colorClass: string;
}

export const AVATARS: AvatarOption[] = [
  { id: 'non_la', emoji: '👒', name: 'Nón Lá Vàng' },
  { id: 'lotus', emoji: '🪷', name: 'Bông Sen Hồng' },
  { id: 'bamboo', emoji: '🎋', name: 'Tre Xanh' },
  { id: 'turtle', emoji: '🐢', name: 'Rùa Hồ Gươm' },
  { id: 'crane', emoji: '🕊️', name: 'Cò Trắng' },
  { id: 'chef', emoji: '🧑‍🍳', name: 'Đầu Bếp Phở' },
  { id: 'sprout', emoji: '🌱', name: 'Mầm Xanh' },
  { id: 'earth', emoji: '🌏', name: 'Trái Đất Xanh' },
  { id: 'sun', emoji: '☀️', name: 'Năng Lượng Sạch' },
  { id: 'dragon', emoji: '🐉', name: 'Rồng Xanh' },
  { id: 'koi', emoji: '🎏', name: 'Cá Chép Vàng' },
  { id: 'knight', emoji: '🛡️', name: 'Hiệp Sĩ Rơm' },
];

export const FRAMES: FrameOption[] = [
  {
    id: 'bamboo',
    name: 'Khung Tre Mộc',
    minLevel: 1,
    ringClass: 'border-[#7FB069] bg-[#E8F5DF]',
    badgeBg: 'bg-[#A7D58A]',
  },
  {
    id: 'straw_gold',
    name: 'Khung Nón Lá Vàng Rơm',
    minLevel: 5,
    ringClass: 'border-[#D49A2A] bg-[#FFF1C2] shadow-[0_0_0_3px_#F5C97B]',
    badgeBg: 'bg-[#F5C97B]',
  },
  {
    id: 'jade',
    name: 'Khung Ngọc Lục Bảo',
    minLevel: 15,
    ringClass: 'border-[#2E7D5B] bg-[#C8F2DF] shadow-[0_0_0_3px_#63C79B]',
    badgeBg: 'bg-[#63C79B]',
  },
  {
    id: 'royal_lotus',
    name: 'Khung Sen Vàng Hoàng Kim',
    minLevel: 30,
    ringClass: 'border-[#B86B11] bg-[#FFE49E] shadow-[0_0_0_3px_#F59E0B]',
    badgeBg: 'bg-[#FBBF24]',
  },
  {
    id: 'mythic',
    name: 'Khung Chiến Thần Xanh',
    minLevel: 45,
    ringClass: 'border-[#7C2D12] bg-[#FDE68A] shadow-[0_0_0_4px_#EF4444]',
    badgeBg: 'bg-[#F87171]',
  },
];

export const TITLES: TitleOption[] = [
  { id: 'rookie', name: 'Tân Binh Xanh', minPoints: 0, colorClass: 'bg-[#E5E0D5] text-[#4A3F35]' },
  { id: 'keeper', name: 'Người Giữ Rừng', minPoints: 100, colorClass: 'bg-[#D9F0C5] text-[#2F5E24]' },
  { id: 'ambassador', name: 'Đại Sứ Nón Lá', minPoints: 300, colorClass: 'bg-[#FCE3A6] text-[#7A4B00]' },
  { id: 'master', name: 'Bậc Thầy Sống Xanh', minPoints: 700, colorClass: 'bg-[#BDE8DC] text-[#185948]' },
  { id: 'legend', name: 'Chiến Thần Xanh', minPoints: 1500, colorClass: 'bg-[#F9C6BA] text-[#7F1D1D]' },
];

export interface PlayerAccount {
  uid: string;
  authUserId: string | null;
  emailMasked: string | null;
  nickname: string;
  avatarId: string;
  frameId: string;
  titleId: string;
  bio: string;
  greenPoints: number;
  greenDays: number;
  gameLevel: number;
  gameCoins: number;
  gameStars: number;
  friends: string[];
}

const ACCOUNT_STORAGE_KEY = 'eco_player_account_v1';
const HEALTH_STORAGE_KEY = 'eco_health_logs_v1';

function generateUid(): string {
  const first = Math.floor(1 + Math.random() * 8);
  const rest = Math.floor(1000000 + Math.random() * 9000000);
  return `${first}${rest}`;
}

export function getLocalAccount(): PlayerAccount {
  try {
    const raw = localStorage.getItem(ACCOUNT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerAccount>;
      if (parsed.uid) {
        return {
          uid: parsed.uid,
          authUserId: parsed.authUserId ?? null,
          emailMasked: parsed.emailMasked ?? null,
          nickname: parsed.nickname || `Sống Xanh #${parsed.uid.slice(-4)}`,
          avatarId: parsed.avatarId || 'non_la',
          frameId: parsed.frameId || 'bamboo',
          titleId: parsed.titleId || 'rookie',
          bio: parsed.bio || 'Sống xanh mỗi ngày cùng Eco Score!',
          greenPoints: parsed.greenPoints ?? 0,
          greenDays: parsed.greenDays ?? 0,
          gameLevel: parsed.gameLevel ?? 1,
          gameCoins: parsed.gameCoins ?? 20,
          gameStars: parsed.gameStars ?? 0,
          friends: Array.isArray(parsed.friends) ? parsed.friends : [],
        };
      }
    }
  } catch {
    // ignore storage errors
  }

  const uid = generateUid();
  const fresh: PlayerAccount = {
    uid,
    authUserId: null,
    emailMasked: null,
    nickname: `Nón Lá #${uid.slice(-4)}`,
    avatarId: 'non_la',
    frameId: 'bamboo',
    titleId: 'rookie',
    bio: 'Sống xanh mỗi ngày cùng Eco Score!',
    greenPoints: 0,
    greenDays: 0,
    gameLevel: 1,
    gameCoins: 20,
    gameStars: 0,
    friends: [],
  };
  saveLocalAccount(fresh);
  return fresh;
}

export function saveLocalAccount(acc: PlayerAccount): void {
  try {
    localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(acc));
  } catch {
    // ignore
  }
}

export function computeGameLevel(game: GameStateData): number {
  const upgradeSum =
    (game.tablesLevel || 1) +
    (game.counterLevel || 1) +
    (game.kitchenLevel || 1);
  const dishesBonus = Math.max(0, (game.unlockedDishes?.length || 1) - 1) * 2;
  const staffBonus = (game.staff?.length || 0) * 2;
  const starBonus = Math.floor((game.stars || 0) / 5);
  return Math.min(50, Math.max(1, upgradeSum - 2 + dishesBonus + staffBonus + starBonus));
}

export async function syncAccountToCloud(
  acc: PlayerAccount,
  gameData?: GameStateData,
): Promise<void> {
  saveLocalAccount(acc);
  try {
    await supabase.from('player_profiles').upsert(
      {
        uid: acc.uid,
        auth_user_id: acc.authUserId,
        email_masked: acc.emailMasked,
        nickname: acc.nickname,
        avatar_id: acc.avatarId,
        frame_id: acc.frameId,
        title_id: acc.titleId,
        bio: acc.bio,
        green_points: acc.greenPoints,
        green_days: acc.greenDays,
        game_level: acc.gameLevel,
        game_coins: acc.gameCoins,
        game_stars: acc.gameStars,
        ...(gameData ? { game_data: gameData } : {}),
        friends: acc.friends,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'uid' },
    );
  } catch {
    // offline safe
  }
}

function maskEmail(email: string): string {
  const [name, domain] = email.split('@');
  if (!name || !domain) return email;
  const visible = name.slice(0, 3);
  return `${visible}***@${domain}`;
}

export async function linkGoogleWithSupabase(): Promise<{ ok: boolean; message?: string }> {
  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });
    if (error) {
      return { ok: false, message: error.message };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, message: String((err as Error)?.message ?? 'Không thể kết nối Google') };
  }
}

export async function restoreOrBindGoogleSession(
  current: PlayerAccount,
): Promise<{ account: PlayerAccount; restoredGame?: GameStateData }> {
  try {
    const { data } = await supabase.auth.getUser();
    const user = data?.user;
    if (!user) return { account: current };

    // Kiểm tra xem tài khoản Google này đã từng lưu hồ sơ trên cloud chưa
    const { data: existing } = await supabase
      .from('player_profiles')
      .select('*')
      .eq('auth_user_id', user.id)
      .maybeSingle();

    if (existing) {
      const merged: PlayerAccount = {
        uid: existing.uid,
        authUserId: user.id,
        emailMasked: user.email ? maskEmail(user.email) : existing.email_masked,
        nickname: existing.nickname,
        avatarId: existing.avatar_id || 'non_la',
        frameId: existing.frame_id || 'bamboo',
        titleId: existing.title_id || 'rookie',
        bio: existing.bio || current.bio,
        greenPoints: Math.max(current.greenPoints, existing.green_points ?? 0),
        greenDays: Math.max(current.greenDays, existing.green_days ?? 0),
        gameLevel: Math.max(current.gameLevel, existing.game_level ?? 1),
        gameCoins: Math.max(current.gameCoins, existing.game_coins ?? 20),
        gameStars: Math.max(current.gameStars, existing.game_stars ?? 0),
        friends: Array.from(new Set([...(existing.friends ?? []), ...current.friends])),
      };
      saveLocalAccount(merged);
      return {
        account: merged,
        restoredGame: existing.game_data as GameStateData | undefined,
      };
    }

    // Chưa có -> gắn tài khoản Google vào UID hiện tại
    const bound: PlayerAccount = {
      ...current,
      authUserId: user.id,
      emailMasked: user.email ? maskEmail(user.email) : 'Đã liên kết Google',
    };
    await syncAccountToCloud(bound);
    return { account: bound };
  } catch {
    return { account: current };
  }
}

export async function unlinkGoogleSession(current: PlayerAccount): Promise<PlayerAccount> {
  try {
    await supabase.auth.signOut();
  } catch {
    // ignore
  }
  const updated: PlayerAccount = {
    ...current,
    authUserId: null,
    emailMasked: null,
  };
  saveLocalAccount(updated);
  return updated;
}

const SAMPLE_PLAYERS: PlayerAccount[] = [
  {
    uid: '88661204',
    authUserId: 'sample-1',
    emailMasked: 'lin***@gmail.com',
    nickname: 'Linh Nón Lá',
    avatarId: 'non_la',
    frameId: 'royal_lotus',
    titleId: 'legend',
    bio: 'Đạp xe đi học mỗi ngày, giữ phố phường xanh mát!',
    greenPoints: 1680,
    greenDays: 42,
    gameLevel: 34,
    gameCoins: 420,
    gameStars: 95,
    friends: [],
  },
  {
    uid: '66294810',
    authUserId: 'sample-2',
    emailMasked: 'min***@gmail.com',
    nickname: 'Minh Tre Xanh',
    avatarId: 'bamboo',
    frameId: 'jade',
    titleId: 'master',
    bio: 'Ăn chay 3 bữa/tuần, tiết kiệm điện giờ cao điểm.',
    greenPoints: 940,
    greenDays: 28,
    gameLevel: 21,
    gameCoins: 260,
    gameStars: 58,
    friends: [],
  },
  {
    uid: '51903472',
    authUserId: 'sample-3',
    emailMasked: 'tha***@gmail.com',
    nickname: 'Thảo Hồ Sen',
    avatarId: 'lotus',
    frameId: 'straw_gold',
    titleId: 'ambassador',
    bio: 'Mỗi bước đi bộ là một mầm xanh.',
    greenPoints: 450,
    greenDays: 15,
    gameLevel: 12,
    gameCoins: 145,
    gameStars: 30,
    friends: [],
  },
  {
    uid: '30948115',
    authUserId: 'sample-4',
    emailMasked: null,
    nickname: 'Khoa Đầu Bếp',
    avatarId: 'chef',
    frameId: 'bamboo',
    titleId: 'keeper',
    bio: 'Cày quán phở xanh lên cấp 50!',
    greenPoints: 190,
    greenDays: 7,
    gameLevel: 6,
    gameCoins: 85,
    gameStars: 14,
    friends: [],
  },
];

export async function fetchLeaderboard(current: PlayerAccount): Promise<PlayerAccount[]> {
  try {
    const { data, error } = await supabase
      .from('player_profiles')
      .select('*')
      .order('green_points', { ascending: false })
      .limit(50);

    if (error || !data || data.length === 0) {
      const merged = [current, ...SAMPLE_PLAYERS.filter((p) => p.uid !== current.uid)];
      return merged.sort((a, b) => b.greenPoints - a.greenPoints);
    }

    const mapped: PlayerAccount[] = data.map((row) => ({
      uid: row.uid,
      authUserId: row.auth_user_id ?? null,
      emailMasked: row.email_masked ?? null,
      nickname: row.nickname,
      avatarId: row.avatar_id || 'non_la',
      frameId: row.frame_id || 'bamboo',
      titleId: row.title_id || 'rookie',
      bio: row.bio || '',
      greenPoints: row.green_points ?? 0,
      greenDays: row.green_days ?? 0,
      gameLevel: row.game_level ?? 1,
      gameCoins: row.game_coins ?? 0,
      gameStars: row.game_stars ?? 0,
      friends: row.friends ?? [],
    }));

    if (!mapped.some((p) => p.uid === current.uid)) {
      mapped.push(current);
    }
    return mapped.sort((a, b) => b.greenPoints - a.greenPoints);
  } catch {
    const merged = [current, ...SAMPLE_PLAYERS.filter((p) => p.uid !== current.uid)];
    return merged.sort((a, b) => b.greenPoints - a.greenPoints);
  }
}

export async function searchPlayers(query: string): Promise<PlayerAccount[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  try {
    const { data } = await supabase
      .from('player_profiles')
      .select('*')
      .or(`uid.ilike.%${q}%,nickname.ilike.%${q}%`)
      .limit(10);

    if (data && data.length > 0) {
      return data.map((row) => ({
        uid: row.uid,
        authUserId: row.auth_user_id ?? null,
        emailMasked: row.email_masked ?? null,
        nickname: row.nickname,
        avatarId: row.avatar_id || 'non_la',
        frameId: row.frame_id || 'bamboo',
        titleId: row.title_id || 'rookie',
        bio: row.bio || '',
        greenPoints: row.green_points ?? 0,
        greenDays: row.green_days ?? 0,
        gameLevel: row.game_level ?? 1,
        gameCoins: row.game_coins ?? 0,
        gameStars: row.game_stars ?? 0,
        friends: row.friends ?? [],
      }));
    }
  } catch {
    // fallback sample
  }
  return SAMPLE_PLAYERS.filter(
    (p) => p.uid.includes(q) || p.nickname.toLowerCase().includes(q),
  );
}

// ---------- Nhật ký sức khỏe lưu riêng tư trên thiết bị + đồng bộ từ Ví Xanh ----------
export interface LocalHealthLog {
  id: string;
  activity: string;
  hours: number;
  weightKg: number | null;
  calories: number;
  steps: number;
  heartRate: number | null;
  systolic: number | null;
  diastolic: number | null;
  syncedFromWallet?: boolean;
  createdAt: string;
}

export function getHealthLogs(): LocalHealthLog[] {
  try {
    const raw = localStorage.getItem(HEALTH_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as LocalHealthLog[];
  } catch {
    return [];
  }
}

export function addHealthLog(entry: Omit<LocalHealthLog, 'id' | 'createdAt'>): LocalHealthLog[] {
  const logs = getHealthLogs();
  const next: LocalHealthLog[] = [
    {
      ...entry,
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    },
    ...logs,
  ].slice(0, 100);
  try {
    localStorage.setItem(HEALTH_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function removeHealthLog(id: string): LocalHealthLog[] {
  const next = getHealthLogs().filter((l) => l.id !== id);
  try {
    localStorage.setItem(HEALTH_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function syncGreenTravelToHealth(modeLabel: string, km: number): { steps: number; calories: number } | null {
  if (km <= 0) return null;
  const lower = modeLabel.toLowerCase();
  const isWalk = lower.includes('đi bộ');
  const isBike = lower.includes('xe đạp');
  if (!isWalk && !isBike) return null;

  // Đi bộ ~ 1.400 bước/km, tốc độ 5 km/h (MET 3.8); Đạp xe ~ 600 bước quy đổi/km, tốc độ 15 km/h (MET 6.5)
  const steps = Math.round(km * (isWalk ? 1400 : 600));
  const hours = km / (isWalk ? 5 : 15);
  const met = isWalk ? 3.8 : 6.5;
  const calories = Math.round(met * 55 * hours);

  addHealthLog({
    activity: `${modeLabel} (${km} km)`,
    hours: Number(hours.toFixed(2)),
    weightKg: 55,
    calories,
    steps,
    heartRate: null,
    systolic: null,
    diastolic: null,
    syncedFromWallet: true,
  });

  return { steps, calories };
}
