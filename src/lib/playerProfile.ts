import { supabase } from '@/lib/supabase';
import type { GameStateData } from '@/lib/gameTypes';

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
  lastSettledDay?: string;
}

export type RelationTier = 'companion' | 'bestie' | 'love';

export interface CompanionLink {
  id: string;
  userA: string;
  userB: string;
  status: 'pending' | 'active' | 'rejected';
  streakDays: number;
  userALastGreenDay: string | null;
  userBLastGreenDay: string | null;
  lastIncrementedDay: string | null;
  relationType: RelationTier | null;
  pendingRelation: RelationTier | null;
  relationRequester: string | null;
  partnerProfile?: PlayerAccount;
}

export const RELATION_TIERS: {
  id: RelationTier;
  label: string;
  badge: string;
  emoji: string;
  minStreak: number;
  color: string;
}[] = [
  {
    id: 'companion',
    label: 'Set Bạn Đồng Hành',
    badge: 'Bạn Đồng Hành',
    emoji: '🌱',
    minStreak: 1,
    color: 'bg-[#D9F0C5]',
  },
  {
    id: 'bestie',
    label: 'Set Bạn Thân',
    badge: 'Bạn Thân Xanh',
    emoji: '🤝',
    minStreak: 3,
    color: 'bg-[#D9E8F5]',
  },
  {
    id: 'love',
    label: 'Set Love',
    badge: 'Tri Kỷ Love',
    emoji: '❤️',
    minStreak: 7,
    color: 'bg-[#FAD2D8]',
  },
];

export const AVATAR_OPTIONS = [
  { id: 'non_la', label: 'Nón Lá', emoji: '🎋' },
  { id: 'cat', label: 'Mèo Mướp', emoji: '🐱' },
  { id: 'dog', label: 'Chó Vàng', emoji: '🐶' },
  { id: 'rabbit', label: 'Thỏ Ngọc', emoji: '🐰' },
  { id: 'sparrow', label: 'Chim Sẻ', emoji: '🐦' },
  { id: 'hedgehog', label: 'Nhím Nhỏ', emoji: '🦔' },
  { id: 'lotus', label: 'Hoa Sen', emoji: '🪷' },
  { id: 'sprout', label: 'Mầm Xanh', emoji: '🌱' },
  { id: 'earth', label: 'Trái Đất', emoji: '🌍' },
  { id: 'chef', label: 'Đầu Bếp', emoji: '👨‍🍳' },
];

export const FRAME_OPTIONS = [
  { id: 'bamboo', label: 'Khung Tre Mộc', ring: 'border-[#7FB069] bg-[#D9F0C5]', unlockDesc: 'Mặc định', unlocked: () => true },
  { id: 'gold', label: 'Khung Nắng Vàng', ring: 'border-[#D49B35] bg-[#FFE08A]', unlockDesc: 'Đạt 50 Điểm Xanh', unlocked: (p: PlayerAccount) => p.greenPoints >= 50 },
  { id: 'lotus', label: 'Khung Sen Hồng', ring: 'border-[#D96B8A] bg-[#FAD2D8]', unlockDesc: 'Chuỗi 3 ngày xanh', unlocked: (p: PlayerAccount) => p.greenDays >= 3 },
  { id: 'jade', label: 'Khung Ngọc Bích', ring: 'border-[#2E8B75] bg-[#BCEAD5]', unlockDesc: 'Quán Ăn Lv.10', unlocked: (p: PlayerAccount) => p.gameLevel >= 10 },
  { id: 'dragon', label: 'Khung Rồng Vàng', ring: 'border-[#B84A39] bg-[#F7C4B8]', unlockDesc: 'Quán Ăn Lv.25', unlocked: (p: PlayerAccount) => p.gameLevel >= 25 },
];

export const TITLE_OPTIONS = [
  { id: 'rookie', label: 'Tân Binh Sống Xanh', color: 'bg-[#E4D9C3]', unlockDesc: 'Mặc định', unlocked: () => true },
  { id: 'cyclist', label: 'Hiệp Sĩ Xe Đạp', color: 'bg-[#D9F0C5]', unlockDesc: 'Đạt 30 Điểm Xanh', unlocked: (p: PlayerAccount) => p.greenPoints >= 30 },
  { id: 'keeper', label: 'Người Giữ Nhịp Xanh', color: 'bg-[#D9E8F5]', unlockDesc: 'Chuỗi 5 ngày xanh', unlocked: (p: PlayerAccount) => p.greenDays >= 5 },
  { id: 'master_chef', label: 'Chủ Quán Tài Ba', color: 'bg-[#FFE08A]', unlockDesc: 'Quán Ăn Lv.15', unlocked: (p: PlayerAccount) => p.gameLevel >= 15 },
  { id: 'ambassador', label: 'Đại Sứ Trái Đất', color: 'bg-[#BCEAD5]', unlockDesc: 'Đạt 200 Điểm Xanh', unlocked: (p: PlayerAccount) => p.greenPoints >= 200 },
  { id: 'legend', label: 'Huyền Thoại 50 Sao', color: 'bg-[#FAD2D8]', unlockDesc: 'Quán Ăn Lv.40', unlocked: (p: PlayerAccount) => p.gameLevel >= 40 },
];

const LOCAL_KEY = 'eco_player_account_v1';

function generateUid(): string {
  return String(Math.floor(10000000 + Math.random() * 90000000));
}

export function maskEmail(email: string): string {
  const [name, domain] = email.split('@');
  if (!domain) return email;
  const head = name.slice(0, 2);
  return `${head}***@${domain}`;
}

export function loadLocalAccount(): PlayerAccount {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PlayerAccount;
      if (parsed.uid && parsed.uid.length === 8) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  const uid = generateUid();
  const fresh: PlayerAccount = {
    uid,
    authUserId: null,
    emailMasked: null,
    nickname: `Công Dân Xanh #${uid.slice(-4)}`,
    avatarId: 'non_la',
    frameId: 'bamboo',
    titleId: 'rookie',
    bio: 'Sống xanh mỗi ngày, giữ Trái Đất luôn tươi mát 🌱',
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

export function saveLocalAccount(account: PlayerAccount): void {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(account));
  } catch {
    // ignore
  }
}

function rowToAccount(row: Record<string, unknown>): PlayerAccount {
  return {
    uid: String(row.uid ?? ''),
    authUserId: (row.auth_user_id as string | null) ?? null,
    emailMasked: (row.email_masked as string | null) ?? null,
    nickname: String(row.nickname ?? 'Công Dân Xanh'),
    avatarId: String(row.avatar_id ?? 'non_la'),
    frameId: String(row.frame_id ?? 'bamboo'),
    titleId: String(row.title_id ?? 'rookie'),
    bio: String(row.bio ?? ''),
    greenPoints: Number(row.green_points ?? 0),
    greenDays: Number(row.green_days ?? 0),
    gameLevel: Number(row.game_level ?? 1),
    gameCoins: Number(row.game_coins ?? 20),
    gameStars: Number(row.game_stars ?? 0),
    friends: Array.isArray(row.friends) ? (row.friends as string[]) : [],
    lastSettledDay: (row.last_settled_day as string | undefined) ?? undefined,
  };
}

export async function syncAccountToCloud(
  account: PlayerAccount,
  gameData?: GameStateData,
): Promise<void> {
  saveLocalAccount(account);
  try {
    const payload: Record<string, unknown> = {
      uid: account.uid,
      auth_user_id: account.authUserId,
      email_masked: account.emailMasked,
      nickname: account.nickname,
      avatar_id: account.avatarId,
      frame_id: account.frameId,
      title_id: account.titleId,
      bio: account.bio,
      green_points: account.greenPoints,
      green_days: account.greenDays,
      game_level: account.gameLevel,
      game_coins: account.gameCoins,
      game_stars: account.gameStars,
      friends: account.friends,
      last_settled_day: account.lastSettledDay ?? null,
      updated_at: new Date().toISOString(),
    };
    if (gameData) payload.game_data = gameData;
    await supabase.from('player_profiles').upsert(payload, { onConflict: 'uid' });
  } catch {
    // offline safe
  }
}

export async function addGreenPoints(delta: number): Promise<PlayerAccount> {
  const cur = loadLocalAccount();
  const next: PlayerAccount = {
    ...cur,
    greenPoints: Math.max(0, cur.greenPoints + delta),
  };
  await syncAccountToCloud(next);
  return next;
}

export async function fetchPlayerByUid(uid: string): Promise<PlayerAccount | null> {
  try {
    const { data } = await supabase
      .from('player_profiles')
      .select('*')
      .eq('uid', uid.trim())
      .maybeSingle();
    return data ? rowToAccount(data) : null;
  } catch {
    return null;
  }
}

export async function fetchLeaderboard(
  sortBy: 'green_points' | 'green_days' | 'game_level' = 'green_points',
): Promise<PlayerAccount[]> {
  try {
    const { data } = await supabase
      .from('player_profiles')
      .select('*')
      .order(sortBy, { ascending: false })
      .limit(50);
    return (data ?? []).map((r) => rowToAccount(r));
  } catch {
    return [loadLocalAccount()];
  }
}

// ---------- Email Account Linking & Recovery ----------
export async function connectEmailAccount(
  email: string,
  password: string,
  current: PlayerAccount,
): Promise<{
  ok: boolean;
  message: string;
  account?: PlayerAccount;
  restoredGame?: GameStateData;
}> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { ok: false, message: 'Vui lòng nhập địa chỉ email hợp lệ!' };
  }
  if (password.length < 6) {
    return { ok: false, message: 'Mật khẩu cần tối thiểu 6 ký tự nhé!' };
  }

  try {
    const signInRes = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (signInRes.data?.user) {
      const user = signInRes.data.user;
      const { data: existing } = await supabase
        .from('player_profiles')
        .select('*')
        .eq('auth_user_id', user.id)
        .maybeSingle();

      if (existing) {
        const base = rowToAccount(existing);
        const merged: PlayerAccount = {
          ...base,
          authUserId: user.id,
          emailMasked: maskEmail(cleanEmail),
          greenPoints: Math.max(current.greenPoints, base.greenPoints),
          greenDays: Math.max(current.greenDays, base.greenDays),
          gameLevel: Math.max(current.gameLevel, base.gameLevel),
          gameCoins: Math.max(current.gameCoins, base.gameCoins),
          gameStars: Math.max(current.gameStars, base.gameStars),
          friends: Array.from(new Set([...base.friends, ...current.friends])),
        };
        saveLocalAccount(merged);
        return {
          ok: true,
          message: `Đã khôi phục hồ sơ ${merged.nickname} (UID: ${merged.uid})!`,
          account: merged,
          restoredGame: existing.game_data as GameStateData | undefined,
        };
      }

      const bound: PlayerAccount = {
        ...current,
        authUserId: user.id,
        emailMasked: maskEmail(cleanEmail),
      };
      await syncAccountToCloud(bound);
      return {
        ok: true,
        message: 'Đã liên kết Email thành công!',
        account: bound,
      };
    }

    const signUpRes = await supabase.auth.signUp({
      email: cleanEmail,
      password,
    });

    if (signUpRes.error) {
      const rawMsg = signUpRes.error.message.toLowerCase();
      if (rawMsg.includes('already registered')) {
        return {
          ok: false,
          message: 'Email này đã gắn với tài khoản khác (hoặc sai mật khẩu cũ)!',
        };
      }
      return { ok: false, message: signUpRes.error.message };
    }

    const newUser = signUpRes.data?.user;
    if (!newUser) {
      return { ok: false, message: 'Không thể tạo liên kết Email, thử lại sau!' };
    }

    const bound: PlayerAccount = {
      ...current,
      authUserId: newUser.id,
      emailMasked: maskEmail(cleanEmail),
    };
    await syncAccountToCloud(bound);
    return {
      ok: true,
      message: `Đã gắn Email vào UID ${bound.uid} thành công!`,
      account: bound,
    };
  } catch (err) {
    return {
      ok: false,
      message: String((err as Error)?.message ?? 'Lỗi kết nối máy chủ'),
    };
  }
}

export async function disconnectEmailAccount(current: PlayerAccount): Promise<PlayerAccount> {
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

// ---------- Companion Streaks & 2-Way Relationship System ----------
export async function fetchCompanionLinks(myUid: string): Promise<CompanionLink[]> {
  try {
    const { data } = await supabase
      .from('companion_links')
      .select('*')
      .or(`user_a.eq.${myUid},user_b.eq.${myUid}`)
      .neq('status', 'rejected')
      .order('updated_at', { ascending: false });

    if (!data || data.length === 0) return [];

    const partnerUids = Array.from(
      new Set(data.map((r) => (r.user_a === myUid ? r.user_b : r.user_a))),
    );
    const { data: profiles } = await supabase
      .from('player_profiles')
      .select('*')
      .in('uid', partnerUids);

    const profileMap = new Map<string, PlayerAccount>();
    for (const p of profiles ?? []) {
      const acc = rowToAccount(p);
      profileMap.set(acc.uid, acc);
    }

    return data.map((r) => {
      const partnerUid = r.user_a === myUid ? r.user_b : r.user_a;
      return {
        id: String(r.id),
        userA: String(r.user_a),
        userB: String(r.user_b),
        status: r.status as 'pending' | 'active' | 'rejected',
        streakDays: Number(r.streak_days ?? 0),
        userALastGreenDay: (r.user_a_last_green_day as string | null) ?? null,
        userBLastGreenDay: (r.user_b_last_green_day as string | null) ?? null,
        lastIncrementedDay: (r.last_incremented_day as string | null) ?? null,
        relationType: (r.relation_type as RelationTier | null) ?? null,
        pendingRelation: (r.pending_relation as RelationTier | null) ?? null,
        relationRequester: (r.relation_requester as string | null) ?? null,
        partnerProfile: profileMap.get(partnerUid),
      };
    });
  } catch {
    return [];
  }
}

export async function sendCompanionInvite(
  myUid: string,
  targetUid: string,
): Promise<{ ok: boolean; message: string }> {
  const clean = targetUid.trim();
  if (!/^\d{8}$/.test(clean)) {
    return { ok: false, message: 'UID cần đủ 8 chữ số nhé!' };
  }
  if (clean === myUid) {
    return { ok: false, message: 'Bạn không thể tự gửi lời mời cho chính mình!' };
  }

  const target = await fetchPlayerByUid(clean);
  if (!target) {
    return { ok: false, message: 'Không tìm thấy người chơi có UID này!' };
  }

  const { data: existing } = await supabase
    .from('companion_links')
    .select('*')
    .or(
      `and(user_a.eq.${myUid},user_b.eq.${clean}),and(user_a.eq.${clean},user_b.eq.${myUid})`,
    )
    .neq('status', 'rejected')
    .maybeSingle();

  if (existing) {
    if (existing.status === 'active') {
      return { ok: false, message: `Bạn và ${target.nickname} đang giữ chuỗi cùng nhau rồi!` };
    }
    return { ok: false, message: 'Đã có lời mời đang chờ xác nhận giữa hai bạn!' };
  }

  const { error } = await supabase.from('companion_links').insert({
    user_a: myUid,
    user_b: clean,
    status: 'pending',
    streak_days: 0,
  });

  if (error) {
    return { ok: false, message: 'Không gửi được lời mời, thử lại sau nhé!' };
  }
  return {
    ok: true,
    message: `Đã gửi lời mời lập chuỗi tới ${target.nickname}! Chờ người ấy xác nhận nhé.`,
  };
}

export async function respondCompanionInvite(
  linkId: string,
  accept: boolean,
  myAccount: PlayerAccount,
  partnerUid: string,
): Promise<void> {
  await supabase
    .from('companion_links')
    .update({
      status: accept ? 'active' : 'rejected',
      updated_at: new Date().toISOString(),
    })
    .eq('id', linkId);

  if (accept && !myAccount.friends.includes(partnerUid)) {
    const nextAcc: PlayerAccount = {
      ...myAccount,
      friends: [...myAccount.friends, partnerUid],
    };
    await syncAccountToCloud(nextAcc);
  }
}

export async function requestRelationTier(
  linkId: string,
  myUid: string,
  tier: RelationTier,
): Promise<{ ok: boolean; message: string }> {
  const { error } = await supabase
    .from('companion_links')
    .update({
      pending_relation: tier,
      relation_requester: myUid,
      updated_at: new Date().toISOString(),
    })
    .eq('id', linkId);

  if (error) return { ok: false, message: 'Lỗi gửi yêu cầu Set Quan Hệ!' };
  const label = RELATION_TIERS.find((t) => t.id === tier)?.label ?? 'Quan hệ';
  return { ok: true, message: `Đã gửi yêu cầu ${label}! Chờ đối phương bấm Đồng ý.` };
}

export async function respondRelationTier(
  link: CompanionLink,
  accept: boolean,
): Promise<void> {
  await supabase
    .from('companion_links')
    .update({
      relation_type: accept ? link.pendingRelation : link.relationType,
      pending_relation: null,
      relation_requester: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', link.id);
}

/** Called automatically at 00:00 settlement when user achieved green day */
export async function recordGreenDayForCompanions(
  myUid: string,
  settledDay: string,
  achievedGreen: boolean,
): Promise<void> {
  try {
    const { data: links } = await supabase
      .from('companion_links')
      .select('*')
      .or(`user_a.eq.${myUid},user_b.eq.${myUid}`)
      .eq('status', 'active');

    for (const row of links ?? []) {
      const isA = row.user_a === myUid;
      if (!achievedGreen) {
        await supabase
          .from('companion_links')
          .update({
            streak_days: 0,
            updated_at: new Date().toISOString(),
          })
          .eq('id', row.id);
        continue;
      }

      const nextALast = isA ? settledDay : row.user_a_last_green_day;
      const nextBLast = !isA ? settledDay : row.user_b_last_green_day;
      const bothGreenSameDay =
        nextALast === settledDay &&
        nextBLast === settledDay &&
        row.last_incremented_day !== settledDay;

      await supabase
        .from('companion_links')
        .update({
          user_a_last_green_day: nextALast,
          user_b_last_green_day: nextBLast,
          streak_days: bothGreenSameDay ? Number(row.streak_days ?? 0) + 1 : Number(row.streak_days ?? 0),
          last_incremented_day: bothGreenSameDay ? settledDay : row.last_incremented_day,
          updated_at: new Date().toISOString(),
        })
        .eq('id', row.id);
    }
  } catch {
    // offline safe
  }
}
