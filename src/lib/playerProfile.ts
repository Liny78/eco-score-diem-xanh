import { supabase, today } from '@/lib/supabase';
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
  lastSettledDay: string;
  gameLevel: number;
  gameCoins: number;
  gameStars: number;
  friends: string[];
}

export type RelationType =
  | 'none'
  | 'companion'
  | 'bestie'
  | 'brother'
  | 'sister'
  | 'family'
  | 'soulmate'
  | 'love';

export interface PublicRelationBadge {
  partnerUid: string;
  partnerNickname: string;
  partnerAvatarId: string;
  relationType: Exclude<RelationType, 'none'>;
  streakDays: number;
}

export interface CompanionBond {
  id: string;
  userA: string;
  userB: string;
  requesterUid: string;
  status: 'pending' | 'active';
  streakDays: number;
  lastBothGreenDay: string;
  aGreenDay: string;
  bGreenDay: string;
  relationType: RelationType;
  pendingRelation: RelationType;
  relationRequester: string | null;
  partner?: PublicPlayerSummary;
}

export interface PublicPlayerSummary {
  uid: string;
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
  relations?: PublicRelationBadge[];
}

export const RELATION_ORDER: Exclude<RelationType, 'none'>[] = [
  'companion',
  'bestie',
  'brother',
  'sister',
  'family',
  'soulmate',
  'love',
];

export const RELATION_META: Record<
  Exclude<RelationType, 'none'>,
  { label: string; emoji: string; minDays: number; badgeBg: string }
> = {
  companion: {
    label: 'Bạn Đồng Hành',
    emoji: '🌱',
    minDays: 1,
    badgeBg: 'bg-[#D9F0C5] text-[#2F5D24]',
  },
  bestie: {
    label: 'Bạn Thân Xanh',
    emoji: '🤝',
    minDays: 3,
    badgeBg: 'bg-[#D9E8F5] text-[#264B6E]',
  },
  brother: {
    label: 'Anh Em',
    emoji: '🤜',
    minDays: 3,
    badgeBg: 'bg-[#E2ECFA] text-[#1E4273]',
  },
  sister: {
    label: 'Chị Em',
    emoji: '🌸',
    minDays: 3,
    badgeBg: 'bg-[#FCE4EC] text-[#88284B]',
  },
  family: {
    label: 'Gia Đình',
    emoji: '🏡',
    minDays: 5,
    badgeBg: 'bg-[#FFF0CC] text-[#7A5214]',
  },
  soulmate: {
    label: 'Tri Kỉ',
    emoji: '✨',
    minDays: 7,
    badgeBg: 'bg-[#EFE3FF] text-[#4C2B7A]',
  },
  love: {
    label: 'Set Love',
    emoji: '❤️',
    minDays: 7,
    badgeBg: 'bg-[#FAD2D8] text-[#8C2638]',
  },
};

export const AVATAR_OPTIONS = [
  { id: 'non_la', emoji: '🌾', label: 'Nón Lá' },
  { id: 'pho_bowl', emoji: '🍜', label: 'Tô Phở' },
  { id: 'lotus', emoji: '🪷', label: 'Hoa Sen' },
  { id: 'bamboo', emoji: '🎋', label: 'Tre Xanh' },
  { id: 'cat_chef', emoji: '🐱', label: 'Mèo Bếp' },
  { id: 'dog_boss', emoji: '🐶', label: 'Cún Vàng' },
  { id: 'rabbit', emoji: '🐰', label: 'Thỏ Ngọc' },
  { id: 'turtle', emoji: '🐢', label: 'Cụ Rùa' },
  { id: 'earth', emoji: '🌍', label: 'Trái Đất' },
  { id: 'sprout', emoji: '🌱', label: 'Mầm Xanh' },
];

export const FRAME_OPTIONS = [
  { id: 'bamboo', label: 'Tre Mộc', ringClass: 'border-[#7FB069] ring-2 ring-[#D9F0C5]', minLevel: 1 },
  { id: 'golden_rice', label: 'Lúa Vàng', ringClass: 'border-[#D49B35] ring-2 ring-[#FCE8B8]', minLevel: 3 },
  { id: 'lotus_pink', label: 'Sen Hồng', ringClass: 'border-[#D96B8A] ring-2 ring-[#FAD6E0]', minLevel: 7 },
  { id: 'jade_dragon', label: 'Ngọc Bích', ringClass: 'border-[#2E8B75] ring-4 ring-[#AEE8D8]', minLevel: 15 },
  { id: 'royal_sun', label: 'Hoàng Kim', ringClass: 'border-[#C97A16] ring-4 ring-[#FFE08A]', minLevel: 30 },
  { id: 'mythic_eco', label: 'Huyền Thoại Xanh', ringClass: 'border-[#5B4B8A] ring-4 ring-[#D9C8FF]', minLevel: 45 },
];

export const TITLE_OPTIONS = [
  { id: 'rookie', label: 'Tân Binh Sống Xanh', minDays: 0, minLevel: 1 },
  { id: 'walker', label: 'Người Giữ Gió', minDays: 3, minLevel: 2 },
  { id: 'chef_pho', label: 'Chủ Quán Phở Đêm', minDays: 5, minLevel: 5 },
  { id: 'eco_guardian', label: 'Hộ Vệ Trái Đất', minDays: 10, minLevel: 10 },
  { id: 'master_restaurateur', label: 'Đại Chưởng Quỹ', minDays: 15, minLevel: 25 },
  { id: 'legend_green', label: 'Đại Sứ Xanh Việt Nam', minDays: 30, minLevel: 40 },
];

const STORAGE_KEY = 'eco_player_account_v2';

function generate8DigitUid(): string {
  const n = Math.floor(10000000 + Math.random() * 90000000);
  return String(n);
}

export function maskEmail(email: string): string {
  const [name, domain] = email.split('@');
  if (!name || !domain) return email;
  if (name.length <= 2) return `${name[0] ?? '*'}***@${domain}`;
  return `${name[0]}***${name[name.length - 1]}@${domain}`;
}

export function getLocalAccount(): PlayerAccount {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerAccount>;
      if (parsed.uid && /^\d{8}$/.test(parsed.uid)) {
        return {
          uid: parsed.uid,
          authUserId: parsed.authUserId ?? null,
          emailMasked: parsed.emailMasked ?? null,
          nickname: parsed.nickname || `Chủ Quán #${parsed.uid.slice(-4)}`,
          avatarId: parsed.avatarId || 'non_la',
          frameId: parsed.frameId || 'bamboo',
          titleId: parsed.titleId || 'rookie',
          bio: parsed.bio ?? 'Sống xanh mỗi ngày, mở quán thật vui!',
          greenPoints: parsed.greenPoints ?? 0,
          greenDays: parsed.greenDays ?? 0,
          lastSettledDay: parsed.lastSettledDay ?? today(),
          gameLevel: parsed.gameLevel ?? 1,
          gameCoins: parsed.gameCoins ?? 20,
          gameStars: parsed.gameStars ?? 0,
          friends: Array.isArray(parsed.friends) ? parsed.friends : [],
        };
      }
    }
  } catch {
    // ignore
  }
  const uid = generate8DigitUid();
  const fresh: PlayerAccount = {
    uid,
    authUserId: null,
    emailMasked: null,
    nickname: `Chủ Quán #${uid.slice(-4)}`,
    avatarId: 'non_la',
    frameId: 'bamboo',
    titleId: 'rookie',
    bio: 'Sống xanh mỗi ngày, mở quán thật vui!',
    greenPoints: 0,
    greenDays: 0,
    lastSettledDay: today(),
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
    localStorage.setItem(STORAGE_KEY, JSON.stringify(acc));
  } catch {
    // ignore
  }
}

export async function syncAccountToCloud(
  acc: PlayerAccount,
  gameData?: GameStateData,
): Promise<void> {
  saveLocalAccount(acc);
  try {
    const payload: Record<string, unknown> = {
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
      last_settled_day: acc.lastSettledDay,
      game_level: acc.gameLevel,
      game_coins: acc.gameCoins,
      game_stars: acc.gameStars,
      friends: acc.friends,
      updated_at: new Date().toISOString(),
    };
    if (gameData) payload.game_data = gameData;
    await supabase.from('player_profiles').upsert(payload, { onConflict: 'uid' });
  } catch {
    // offline safe
  }
}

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
        const merged: PlayerAccount = {
          uid: existing.uid,
          authUserId: user.id,
          emailMasked: maskEmail(cleanEmail),
          nickname: existing.nickname,
          avatarId: existing.avatar_id || 'non_la',
          frameId: existing.frame_id || 'bamboo',
          titleId: existing.title_id || 'rookie',
          bio: existing.bio || current.bio,
          greenPoints: Math.max(current.greenPoints, existing.green_points ?? 0),
          greenDays: Math.max(current.greenDays, existing.green_days ?? 0),
          lastSettledDay: existing.last_settled_day || current.lastSettledDay,
          gameLevel: Math.max(current.gameLevel, existing.game_level ?? 1),
          gameCoins: Math.max(current.gameCoins, existing.game_coins ?? 20),
          gameStars: Math.max(current.gameStars, existing.game_stars ?? 0),
          friends: Array.from(new Set([...(existing.friends ?? []), ...current.friends])),
        };
        saveLocalAccount(merged);
        return {
          ok: true,
          message: `Đã khôi phục tài khoản ${merged.nickname} (UID: ${merged.uid})!`,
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
          message: 'Email này đã được liên kết rồi (hoặc bạn nhập sai mật khẩu cũ)!',
        };
      }
      return { ok: false, message: signUpRes.error.message };
    }

    const newUser = signUpRes.data?.user;
    if (!newUser) {
      return { ok: false, message: 'Không thể tạo liên kết Email, thử lại sau nhé!' };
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

export async function fetchPlayerByUid(uid: string): Promise<PublicPlayerSummary | null> {
  const clean = uid.trim();
  if (!/^\d{8}$/.test(clean)) return null;
  try {
    const { data, error } = await supabase
      .from('player_profiles')
      .select(
        'uid, nickname, avatar_id, frame_id, title_id, bio, green_points, green_days, game_level, game_coins, game_stars',
      )
      .eq('uid', clean)
      .maybeSingle();
    if (error || !data) return null;

    let relations: PublicRelationBadge[] = [];
    try {
      const { data: bonds } = await supabase
        .from('companion_bonds')
        .select('user_a, user_b, relation_type, streak_days')
        .eq('status', 'active')
        .neq('relation_type', 'none')
        .or(`user_a.eq.${clean},user_b.eq.${clean}`);

      if (bonds && bonds.length > 0) {
        const partnerUids = bonds.map((b) => (b.user_a === clean ? b.user_b : b.user_a));
        const { data: partners } = await supabase
          .from('player_profiles')
          .select('uid, nickname, avatar_id')
          .in('uid', partnerUids);
        const partnerInfo = new Map<string, { nickname: string; avatarId: string }>();
        for (const p of partners ?? []) {
          partnerInfo.set(p.uid, {
            nickname: p.nickname,
            avatarId: p.avatar_id || 'non_la',
          });
        }
        relations = bonds
          .filter((b) => b.relation_type && b.relation_type in RELATION_META)
          .map((b) => {
            const pUid = b.user_a === clean ? b.user_b : b.user_a;
            const info = partnerInfo.get(pUid);
            return {
              partnerUid: pUid,
              partnerNickname: info?.nickname || `Chủ Quán #${pUid.slice(-4)}`,
              partnerAvatarId: info?.avatarId || 'non_la',
              relationType: b.relation_type as Exclude<RelationType, 'none'>,
              streakDays: b.streak_days ?? 0,
            };
          });
      }
    } catch {
      // ignore relation fetch error
    }

    return {
      uid: data.uid,
      nickname: data.nickname,
      avatarId: data.avatar_id || 'non_la',
      frameId: data.frame_id || 'bamboo',
      titleId: data.title_id || 'rookie',
      bio: data.bio || '',
      greenPoints: data.green_points ?? 0,
      greenDays: data.green_days ?? 0,
      gameLevel: data.game_level ?? 1,
      gameCoins: data.game_coins ?? 0,
      gameStars: data.game_stars ?? 0,
      relations,
    };
  } catch {
    return null;
  }
}

export async function fetchLeaderboard(
  metric: 'green_points' | 'green_days' | 'game_level',
  onlyUids?: string[],
): Promise<PublicPlayerSummary[]> {
  try {
    let query = supabase
      .from('player_profiles')
      .select(
        'uid, nickname, avatar_id, frame_id, title_id, bio, green_points, green_days, game_level, game_coins, game_stars',
      )
      .order(metric, { ascending: false })
      .limit(30);

    if (onlyUids && onlyUids.length > 0) {
      query = query.in('uid', onlyUids);
    }

    const { data, error } = await query;
    if (error || !data) return [];
    return data.map((d) => ({
      uid: d.uid,
      nickname: d.nickname,
      avatarId: d.avatar_id || 'non_la',
      frameId: d.frame_id || 'bamboo',
      titleId: d.title_id || 'rookie',
      bio: d.bio || '',
      greenPoints: d.green_points ?? 0,
      greenDays: d.green_days ?? 0,
      gameLevel: d.game_level ?? 1,
      gameCoins: d.game_coins ?? 0,
      gameStars: d.game_stars ?? 0,
    }));
  } catch {
    return [];
  }
}

// ---------- Companion Streaks & 2-Way Relations ----------
function sortPair(uid1: string, uid2: string): [string, string] {
  return uid1 < uid2 ? [uid1, uid2] : [uid2, uid1];
}

export async function fetchCompanionBonds(myUid: string): Promise<CompanionBond[]> {
  try {
    const { data, error } = await supabase
      .from('companion_bonds')
      .select('*')
      .or(`user_a.eq.${myUid},user_b.eq.${myUid}`);
    if (error || !data) return [];

    const partnerUids = data.map((row) => (row.user_a === myUid ? row.user_b : row.user_a));
    const partnerMap = new Map<string, PublicPlayerSummary>();
    if (partnerUids.length > 0) {
      const { data: profiles } = await supabase
        .from('player_profiles')
        .select(
          'uid, nickname, avatar_id, frame_id, title_id, bio, green_points, green_days, game_level, game_coins, game_stars',
        )
        .in('uid', partnerUids);
      for (const p of profiles ?? []) {
        partnerMap.set(p.uid, {
          uid: p.uid,
          nickname: p.nickname,
          avatarId: p.avatar_id || 'non_la',
          frameId: p.frame_id || 'bamboo',
          titleId: p.title_id || 'rookie',
          bio: p.bio || '',
          greenPoints: p.green_points ?? 0,
          greenDays: p.green_days ?? 0,
          gameLevel: p.game_level ?? 1,
          gameCoins: p.game_coins ?? 0,
          gameStars: p.game_stars ?? 0,
        });
      }
    }

    return data.map((r) => {
      const partnerUid = r.user_a === myUid ? r.user_b : r.user_a;
      return {
        id: r.id,
        userA: r.user_a,
        userB: r.user_b,
        requesterUid: r.requester_uid,
        status: r.status as 'pending' | 'active',
        streakDays: r.streak_days ?? 0,
        lastBothGreenDay: r.last_both_green_day ?? '',
        aGreenDay: r.a_green_day ?? '',
        bGreenDay: r.b_green_day ?? '',
        relationType: (r.relation_type || 'none') as RelationType,
        pendingRelation: (r.pending_relation || 'none') as RelationType,
        relationRequester: r.relation_requester ?? null,
        partner: partnerMap.get(partnerUid),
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
    return { ok: false, message: 'UID cần đúng 8 chữ số nhé!' };
  }
  if (clean === myUid) {
    return { ok: false, message: 'Không thể tự gửi lời mời cho chính mình!' };
  }

  const target = await fetchPlayerByUid(clean);
  if (!target) {
    return { ok: false, message: 'Không tìm thấy người chơi có UID này!' };
  }

  const [userA, userB] = sortPair(myUid, clean);
  const { data: existing } = await supabase
    .from('companion_bonds')
    .select('*')
    .eq('user_a', userA)
    .eq('user_b', userB)
    .maybeSingle();

  if (existing) {
    if (existing.status === 'active') {
      return { ok: false, message: `Bạn và ${target.nickname} đang đồng hành cùng nhau rồi!` };
    }
    return { ok: false, message: 'Đã có lời mời đang chờ xác nhận giữa hai bạn!' };
  }

  const { error } = await supabase.from('companion_bonds').insert({
    user_a: userA,
    user_b: userB,
    requester_uid: myUid,
    status: 'pending',
    streak_days: 0,
  });

  if (error) {
    return { ok: false, message: 'Không gửi được lời mời, thử lại sau nhé!' };
  }
  return { ok: true, message: `Đã gửi lời mời Chuỗi Đồng Hành tới ${target.nickname}!` };
}

export async function respondCompanionInvite(
  bondId: string,
  accept: boolean,
): Promise<{ ok: boolean; message: string }> {
  if (!accept) {
    await supabase.from('companion_bonds').delete().eq('id', bondId);
    return { ok: true, message: 'Đã từ chối lời mời.' };
  }
  const { error } = await supabase
    .from('companion_bonds')
    .update({ status: 'active', updated_at: new Date().toISOString() })
    .eq('id', bondId);
  if (error) return { ok: false, message: 'Có lỗi xảy ra, thử lại nhé!' };
  return { ok: true, message: 'Đã đồng ý! Chuỗi Đồng Hành chính thức bắt đầu!' };
}

export async function requestSetRelation(
  bond: CompanionBond,
  myUid: string,
  relation: Exclude<RelationType, 'none'>,
): Promise<{ ok: boolean; message: string }> {
  const meta = RELATION_META[relation];
  if (bond.streakDays < meta.minDays) {
    return {
      ok: false,
      message: `Cần đạt chuỗi ${meta.minDays} ngày đồng hành mới mở khóa ${meta.label}!`,
    };
  }
  if (bond.pendingRelation !== 'none') {
    return { ok: false, message: 'Đang có một yêu cầu Set Quan Hệ chờ xác nhận!' };
  }
  const { error } = await supabase
    .from('companion_bonds')
    .update({
      pending_relation: relation,
      relation_requester: myUid,
      updated_at: new Date().toISOString(),
    })
    .eq('id', bond.id);
  if (error) return { ok: false, message: 'Không gửi được yêu cầu!' };
  return { ok: true, message: `Đã gửi lời mời ${meta.emoji} ${meta.label}, chờ đối phương đồng ý!` };
}

export async function respondSetRelation(
  bond: CompanionBond,
  accept: boolean,
): Promise<{ ok: boolean; message: string }> {
  if (!accept) {
    await supabase
      .from('companion_bonds')
      .update({
        pending_relation: 'none',
        relation_requester: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', bond.id);
    return { ok: true, message: 'Đã từ chối yêu cầu quan hệ.' };
  }

  const nextRel = bond.pendingRelation;
  const { error } = await supabase
    .from('companion_bonds')
    .update({
      relation_type: nextRel,
      pending_relation: 'none',
      relation_requester: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', bond.id);
  if (error) return { ok: false, message: 'Có lỗi xảy ra!' };
  return { ok: true, message: 'Chúc mừng hai bạn đã xác nhận quan hệ thành công!' };
}

export async function recordCompanionGreenDay(myUid: string, settledDay: string): Promise<void> {
  try {
    const { data: bonds } = await supabase
      .from('companion_bonds')
      .select('*')
      .eq('status', 'active')
      .or(`user_a.eq.${myUid},user_b.eq.${myUid}`);

    for (const b of bonds ?? []) {
      const isA = b.user_a === myUid;
      const aDay = isA ? settledDay : b.a_green_day || '';
      const bDay = !isA ? settledDay : b.b_green_day || '';
      let streak = b.streak_days ?? 0;
      let lastBoth = b.last_both_green_day || '';

      if (aDay === settledDay && bDay === settledDay && lastBoth !== settledDay) {
        streak += 1;
        lastBoth = settledDay;
      }

      await supabase
        .from('companion_bonds')
        .update({
          a_green_day: aDay,
          b_green_day: bDay,
          streak_days: streak,
          last_both_green_day: lastBoth,
          updated_at: new Date().toISOString(),
        })
        .eq('id', b.id);
    }
  } catch {
    // offline safe
  }
}

// ---------- Body Metrics & Local Health Logs (used by HealthPage & WalletPage) ----------
export interface BodyMetrics {
  heightCm: number;
  weightKg: number;
}

const BODY_METRICS_KEY = 'eco_body_metrics_v1';

export function getBodyMetrics(): BodyMetrics {
  try {
    const raw = localStorage.getItem(BODY_METRICS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<BodyMetrics>;
      return {
        heightCm: Number(parsed.heightCm) > 0 ? Number(parsed.heightCm) : 165,
        weightKg: Number(parsed.weightKg) > 0 ? Number(parsed.weightKg) : 55,
      };
    }
  } catch {
    // ignore
  }
  return { heightCm: 165, weightKg: 55 };
}

export function saveBodyMetrics(metrics: BodyMetrics): BodyMetrics {
  const clean: BodyMetrics = {
    heightCm: Math.max(50, Math.min(250, Number(metrics.heightCm) || 165)),
    weightKg: Math.max(20, Math.min(250, Number(metrics.weightKg) || 55)),
  };
  try {
    localStorage.setItem(BODY_METRICS_KEY, JSON.stringify(clean));
  } catch {
    // ignore
  }
  return clean;
}

export interface LocalHealthLog {
  id: string;
  activity: string;
  hours: number;
  weightKg: number;
  calories: number;
  steps?: number;
  distanceKm?: number;
  durationMinutes?: number;
  heartRate: number | null;
  systolic: number | null;
  diastolic: number | null;
  createdAt: string;
  syncedFromWallet?: boolean;
  walletEntryId?: string;
}

const HEALTH_LOGS_KEY = 'eco_health_logs_v1';

export function getHealthLogs(): LocalHealthLog[] {
  try {
    const raw = localStorage.getItem(HEALTH_LOGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalHealthLog[]) : [];
  } catch {
    return [];
  }
}

export function addHealthLog(
  entry: Omit<LocalHealthLog, 'id' | 'createdAt'>,
): LocalHealthLog[] {
  const current = getHealthLogs();
  const item: LocalHealthLog = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };
  const next = [item, ...current].slice(0, 200);
  try {
    localStorage.setItem(HEALTH_LOGS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function removeHealthLog(id: string): LocalHealthLog[] {
  const next = getHealthLogs().filter((l) => l.id !== id);
  try {
    localStorage.setItem(HEALTH_LOGS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function estimateActiveTravelCalories(
  distanceKm: number,
  durationMinutes?: number,
  weightKg?: number,
): { calories: number; usedMinutes: number; met: number; modeName: string } {
  const w = weightKg && weightKg > 0 ? weightKg : getBodyMetrics().weightKg;
  const usedMinutes =
    durationMinutes && durationMinutes > 0
      ? durationMinutes
      : Math.max(1, Math.round(distanceKm * 10));
  const hours = usedMinutes / 60;
  const speedKmh = hours > 0 ? distanceKm / hours : 5;

  let met = 3.8;
  let modeName = 'Đi bộ / Đạp xe';
  if (speedKmh <= 4.5) {
    met = 3.0;
    modeName = 'Đi bộ thư giãn';
  } else if (speedKmh <= 6.8) {
    met = 3.8;
    modeName = 'Đi bộ nhanh';
  } else if (speedKmh <= 10.5) {
    met = 5.5;
    modeName = 'Đi bộ tốc độ cao / Chạy nhẹ';
  } else {
    met = 6.5;
    modeName = 'Đạp xe';
  }

  const calories = met * w * hours;
  return { calories, usedMinutes, met, modeName };
}

export function syncTravelCaloriesToHealth(params: {
  distanceKm: number;
  durationMinutes?: number;
  walletEntryId?: string;
}): { calories: number; usedMinutes: number; modeName: string } {
  const weightKg = getBodyMetrics().weightKg;
  const est = estimateActiveTravelCalories(
    params.distanceKm,
    params.durationMinutes,
    weightKg,
  );
  addHealthLog({
    activity: `${est.modeName} (${params.distanceKm}km · ${est.usedMinutes} phút)`,
    hours: est.usedMinutes / 60,
    weightKg,
    calories: est.calories,
    distanceKm: params.distanceKm,
    durationMinutes: est.usedMinutes,
    heartRate: null,
    systolic: null,
    diastolic: null,
    syncedFromWallet: true,
    walletEntryId: params.walletEntryId,
  });
  return est;
}

export function removeSyncedHealthLogByWalletEntry(walletEntryId: string): void {
  const next = getHealthLogs().filter((l) => l.walletEntryId !== walletEntryId);
  try {
    localStorage.setItem(HEALTH_LOGS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}
