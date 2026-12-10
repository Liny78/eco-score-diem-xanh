import { useEffect, useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  User,
  Users,
  UserPlus,
  Trophy,
  Mail,
  Sparkles,
  Flame,
  Heart,
  ShieldCheck,
  LogOut,
  Edit3,
} from 'lucide-react';
import { useEco } from '@/context/EcoContext';
import { today } from '@/lib/supabase';
import {
  AVATAR_OPTIONS,
  FRAME_OPTIONS,
  TITLE_OPTIONS,
  RELATION_META,
  RELATION_ORDER,
  connectEmailAccount,
  disconnectEmailAccount,
  fetchCompanionBonds,
  fetchFriendConnections,
  fetchLeaderboard,
  fetchPlayerByUid,
  requestSetRelation,
  respondCompanionInvite,
  respondFriendInvite,
  respondSetRelation,
  sendFriendInvite,
  sendSoulmateInvite,
  type CompanionBond,
  type FriendConnection,
  type PublicPlayerSummary,
  type PublicRelationBadge,
  type RelationType,
} from '@/lib/playerProfile';

type Layer2View = 'home' | 'profile' | 'friends' | 'companions' | 'leaderboard';
type Layer3View = null | 'customize' | 'inspect';

export default function MenuDrawer({
  open,
  onClose,
  onBadgeChange,
}: {
  open: boolean;
  onClose: () => void;
  onBadgeChange?: (count: number) => void;
}) {
  const { account, game, updateAccount } = useEco();
  const [layer2, setLayer2] = useState<Layer2View>('home');
  const [layer3, setLayer3] = useState<Layer3View>(null);
  const [inspectedPlayer, setInspectedPlayer] = useState<PublicPlayerSummary | null>(null);

  const [copiedUid, setCopiedUid] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Profile edit states
  const [editingBio, setEditingBio] = useState(false);
  const [nicknameInput, setNicknameInput] = useState(account.nickname);
  const [bioInput, setBioInput] = useState(account.bio);

  // Email link states
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Friends (Kết bạn thường - không giữ chuỗi)
  const [friends, setFriends] = useState<FriendConnection[]>([]);
  const [friendInviteUid, setFriendInviteUid] = useState('');
  const [friendsLoading, setFriendsLoading] = useState(false);

  // Soulmates / Set Tri kỉ (Giữ chuỗi & danh hiệu công khai)
  const [bonds, setBonds] = useState<CompanionBond[]>([]);
  const [soulmateUid, setSoulmateUid] = useState('');
  const [selectedRelation, setSelectedRelation] = useState<Exclude<RelationType, 'none'>>('soulmate');
  const [bondsLoading, setBondsLoading] = useState(false);

  // Leaderboard states
  const [lbMetric, setLbMetric] = useState<'green_points' | 'green_days' | 'game_level'>('green_points');
  const [lbScope, setLbScope] = useState<'all' | 'friends'>('all');
  const [lbRows, setLbRows] = useState<PublicPlayerSummary[]>([]);
  const [lbLoading, setLbLoading] = useState(false);

  useEffect(() => {
    setNicknameInput(account.nickname);
    setBioInput(account.bio);
  }, [account.nickname, account.bio]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const loadSocial = async () => {
    setFriendsLoading(true);
    setBondsLoading(true);
    const [friendList, bondList] = await Promise.all([
      fetchFriendConnections(account.uid),
      fetchCompanionBonds(account.uid),
    ]);
    setFriends(friendList);
    setBonds(bondList);

    const pendingFriends = friendList.filter(
      (f) => f.status === 'pending' && f.requesterUid !== account.uid,
    ).length;
    const pendingBonds = bondList.filter(
      (b) =>
        (b.status === 'pending' && b.requesterUid !== account.uid) ||
        (b.status === 'active' &&
          b.pendingRelation !== 'none' &&
          b.relationRequester !== account.uid),
    ).length;

    onBadgeChange?.(pendingFriends + pendingBonds);
    setFriendsLoading(false);
    setBondsLoading(false);
  };

  useEffect(() => {
    loadSocial();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account.uid, open]);

  useEffect(() => {
    if (layer2 !== 'leaderboard') return;
    let cancelled = false;
    setLbLoading(true);
    const friendUids = friends
      .filter((f) => f.status === 'active' && f.partner)
      .map((f) => f.partner!.uid);
    const bondUids = bonds
      .filter((b) => b.status === 'active' && b.partner)
      .map((b) => b.partner!.uid);
    const scopeList =
      lbScope === 'friends'
        ? Array.from(new Set([account.uid, ...friendUids, ...bondUids]))
        : undefined;
    fetchLeaderboard(lbMetric, scopeList).then((rows) => {
      if (!cancelled) {
        setLbRows(rows);
        setLbLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [layer2, lbMetric, lbScope, friends, bonds, account.uid]);

  const copyUid = async (uid: string) => {
    try {
      await navigator.clipboard.writeText(uid);
      setCopiedUid(true);
      showToast(`Đã sao chép UID ${uid}`);
      setTimeout(() => setCopiedUid(false), 1800);
    } catch {
      showToast(`UID: ${uid}`);
    }
  };

  const saveProfileInfo = async () => {
    const cleanName = nicknameInput.trim().slice(0, 22) || account.nickname;
    const cleanBio = bioInput.trim().slice(0, 80);
    await updateAccount({ ...account, nickname: cleanName, bio: cleanBio });
    setEditingBio(false);
    showToast('Đã lưu thông tin hồ sơ!');
  };

  const handleConnectEmail = async () => {
    setAuthBusy(true);
    const res = await connectEmailAccount(emailInput, passwordInput, account);
    setAuthBusy(false);
    showToast(res.message);
    if (res.ok && res.account) {
      await updateAccount(res.account, res.restoredGame);
      setEmailInput('');
      setPasswordInput('');
    }
  };

  const handleDisconnectEmail = async () => {
    const updated = await disconnectEmailAccount(account);
    await updateAccount(updated);
    showToast('Đã ngắt liên kết Email trên thiết bị này.');
  };

  // --- Handlers: Kết bạn thường ---
  const handleSendFriendInvite = async (target?: string) => {
    const uidToInvite = target ?? friendInviteUid;
    const res = await sendFriendInvite(account.uid, uidToInvite);
    showToast(res.message);
    if (res.ok) {
      setFriendInviteUid('');
      await loadSocial();
    }
  };

  const handleRespondFriendInvite = async (id: string, accept: boolean) => {
    const res = await respondFriendInvite(id, accept);
    showToast(res.message);
    await loadSocial();
  };

  // --- Handlers: Set Tri kỉ (Giữ chuỗi) ---
  const handleSendSoulmateInvite = async (
    target?: string,
    rel: Exclude<RelationType, 'none'> = selectedRelation,
  ) => {
    const uidToInvite = target ?? soulmateUid;
    const res = await sendSoulmateInvite(account.uid, uidToInvite, rel);
    showToast(res.message);
    if (res.ok) {
      setSoulmateUid('');
      await loadSocial();
    }
  };

  const handleRespondSoulmateInvite = async (bondId: string, accept: boolean) => {
    const res = await respondCompanionInvite(bondId, accept);
    showToast(res.message);
    await loadSocial();
  };

  const handleRequestRelation = async (
    bond: CompanionBond,
    rel: Exclude<RelationType, 'none'>,
  ) => {
    const res = await requestSetRelation(bond, account.uid, rel);
    showToast(res.message);
    await loadSocial();
  };

  const handleRespondRelation = async (bond: CompanionBond, accept: boolean) => {
    const res = await respondSetRelation(bond, accept);
    showToast(res.message);
    await loadSocial();
  };

  if (!open) return null;

  const avatar = AVATAR_OPTIONS.find((a) => a.id === account.avatarId) ?? AVATAR_OPTIONS[0];
  const frame = FRAME_OPTIONS.find((f) => f.id === account.frameId) ?? FRAME_OPTIONS[0];
  const title = TITLE_OPTIONS.find((t) => t.id === account.titleId) ?? TITLE_OPTIONS[0];

  const incomingFriends = friends.filter(
    (f) => f.status === 'pending' && f.requesterUid !== account.uid,
  );
  const outgoingFriends = friends.filter(
    (f) => f.status === 'pending' && f.requesterUid === account.uid,
  );
  const activeFriends = friends.filter((f) => f.status === 'active');

  const incomingBonds = bonds.filter(
    (b) => b.status === 'pending' && b.requesterUid !== account.uid,
  );
  const outgoingBonds = bonds.filter(
    (b) => b.status === 'pending' && b.requesterUid === account.uid,
  );
  const activeBonds = bonds.filter((b) => b.status === 'active');

  const myPublicRelations: PublicRelationBadge[] = activeBonds
    .filter((b) => b.relationType !== 'none' && b.relationType in RELATION_META && b.partner)
    .map((b) => ({
      partnerUid: b.partner!.uid,
      partnerNickname: b.partner!.nickname,
      partnerAvatarId: b.partner!.avatarId,
      relationType: b.relationType as Exclude<RelationType, 'none'>,
      streakDays: b.streakDays,
    }));

  const featuredBadge = myPublicRelations[0];

  const openInspect = async (p: PublicPlayerSummary) => {
    setInspectedPlayer(p);
    setLayer3('inspect');
    const fresh = await fetchPlayerByUid(p.uid);
    if (fresh) {
      setInspectedPlayer(fresh);
    }
  };

  const handleBack = () => {
    if (layer3) {
      setLayer3(null);
      return;
    }
    if (layer2 !== 'home') {
      setLayer2('home');
      return;
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#FBF3E2] flex flex-col max-w-md mx-auto animate-pop-in">
      {/* Top Bar */}
      <header className="flex items-center justify-between px-4 py-3 border-b-2 border-[#4A3F35] bg-[#FFF9EC]">
        <button
          onClick={handleBack}
          className="btn-sketch bg-[#FFF3DC] px-2.5 py-1.5 flex items-center gap-1 text-xs font-bold"
        >
          <ChevronLeft size={16} />
          {layer3 ? 'Quay lại' : layer2 !== 'home' ? 'Menu' : 'Đóng'}
        </button>
        <h2 className="font-hand text-xl font-bold text-[#4A3F35]">
          {layer3 === 'customize'
            ? '🎨 Trang bị Ngoại hình'
            : layer3 === 'inspect'
              ? '🔍 Thẻ Hồ Sơ Người Chơi'
              : layer2 === 'profile'
                ? '🪪 Hồ Sơ Cá Nhân'
                : layer2 === 'friends'
                  ? '👋 Danh Sách Bạn Bè'
                  : layer2 === 'companions'
                    ? '🔥 Chuỗi Đồng Hành & Tri Kỉ'
                    : layer2 === 'leaderboard'
                      ? '🏆 Bảng Xếp Hạng'
                      : '☰ Menu & Cộng Đồng'}
        </h2>
        <button
          onClick={() => {
            setLayer3(null);
            setLayer2('home');
            onClose();
          }}
          className="p-1.5 rounded-full hover:bg-[#F3E7CE]"
          aria-label="Đóng Menu"
        >
          <X size={20} className="text-[#4A3F35]" />
        </button>
      </header>

      {/* Body */}
      <div className="flex-1 overflow-y-auto nice-scroll p-4 space-y-4">
        {/* ================= LAYER 3: CUSTOMIZE APPEARANCE ================= */}
        {layer3 === 'customize' && (
          <div className="space-y-4">
            <section className="card-paper p-4 space-y-2.5">
              <h3 className="font-hand text-lg font-bold">1. Chọn Ảnh Đại Diện</h3>
              <div className="grid grid-cols-5 gap-2">
                {AVATAR_OPTIONS.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => updateAccount({ ...account, avatarId: item.id })}
                    className={`p-2 rounded-2xl border-2 border-[#4A3F35] flex flex-col items-center gap-1 ${
                      account.avatarId === item.id ? 'bg-[#A7D58A]' : 'bg-[#FFF3DC]'
                    }`}
                  >
                    <span className="text-2xl">{item.emoji}</span>
                    <span className="text-[10px] font-bold truncate w-full text-center">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            <section className="card-paper p-4 space-y-2.5">
              <h3 className="font-hand text-lg font-bold">2. Khung Viền (Mở theo cấp Quán)</h3>
              <div className="grid grid-cols-2 gap-2">
                {FRAME_OPTIONS.map((f) => {
                  const locked = (game.level || 1) < f.minLevel;
                  return (
                    <button
                      key={f.id}
                      disabled={locked}
                      onClick={() => updateAccount({ ...account, frameId: f.id })}
                      className={`p-2.5 rounded-xl border-2 border-[#4A3F35] flex items-center gap-2.5 text-left ${
                        locked
                          ? 'bg-[#E6E0D4] opacity-60'
                          : account.frameId === f.id
                            ? 'bg-[#FCE8B8]'
                            : 'bg-[#FFF3DC]'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-full bg-[#FFF9EC] border-2 flex items-center justify-center text-lg ${f.ringClass}`}
                      >
                        {avatar.emoji}
                      </div>
                      <div>
                        <p className="text-xs font-bold">{f.label}</p>
                        <p className="text-[10px] text-[#6E5C4A]">
                          {locked ? `🔒 Cần Quán Lv.${f.minLevel}` : '✓ Đã mở khóa'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="card-paper p-4 space-y-2.5">
              <h3 className="font-hand text-lg font-bold">3. Danh Hiệu Trang Bị</h3>
              <div className="space-y-2">
                {TITLE_OPTIONS.map((t) => {
                  const locked =
                    account.greenDays < t.minDays && (game.level || 1) < t.minLevel;
                  return (
                    <button
                      key={t.id}
                      disabled={locked}
                      onClick={() => updateAccount({ ...account, titleId: t.id })}
                      className={`w-full p-2.5 rounded-xl border-2 border-[#4A3F35] flex items-center justify-between text-left ${
                        locked
                          ? 'bg-[#E6E0D4] opacity-60'
                          : account.titleId === t.id
                            ? 'bg-[#D9F0C5]'
                            : 'bg-[#FFF3DC]'
                      }`}
                    >
                      <span className="text-xs font-bold">🏅 {t.label}</span>
                      <span className="text-[10px] font-bold text-[#6E5C4A]">
                        {locked
                          ? `🔒 ${t.minDays} ngày xanh hoặc Lv.${t.minLevel}`
                          : account.titleId === t.id
                            ? 'Đang đeo'
                            : 'Chọn'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ================= LAYER 3: INSPECT OTHER PLAYER ================= */}
        {layer3 === 'inspect' && inspectedPlayer && (
          <div className="space-y-4">
            <PlayerCardView
              player={inspectedPlayer}
              onCopyUid={() => copyUid(inspectedPlayer.uid)}
              onSelectPartner={(uid, nickname, avatarId) =>
                openInspect({
                  uid,
                  nickname,
                  avatarId,
                  frameId: 'bamboo',
                  titleId: 'rookie',
                  bio: '',
                  greenPoints: 0,
                  greenDays: 0,
                  gameLevel: 1,
                  gameCoins: 0,
                  gameStars: 0,
                })
              }
            />
            {inspectedPlayer.uid !== account.uid && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleSendFriendInvite(inspectedPlayer.uid)}
                  className="btn-sketch bg-[#D9E8F5] font-hand text-base font-bold py-2.5 flex items-center justify-center gap-1.5"
                >
                  <UserPlus size={17} /> Kết bạn
                </button>
                <button
                  onClick={() => handleSendSoulmateInvite(inspectedPlayer.uid, 'soulmate')}
                  className="btn-sketch bg-[#EFE3FF] font-hand text-base font-bold py-2.5 flex items-center justify-center gap-1.5"
                >
                  <Flame size={17} /> Set Tri kỉ
                </button>
              </div>
            )}
          </div>
        )}

        {/* ================= LAYER 2: PROFILE ================= */}
        {!layer3 && layer2 === 'profile' && (
          <div className="space-y-4">
            <PlayerCardView
              player={{
                uid: account.uid,
                nickname: account.nickname,
                avatarId: account.avatarId,
                frameId: account.frameId,
                titleId: account.titleId,
                bio: account.bio,
                greenPoints: account.greenPoints,
                greenDays: account.greenDays,
                gameLevel: game.level || 1,
                gameCoins: game.coins,
                gameStars: game.stars,
                relations: myPublicRelations,
              }}
              onCopyUid={() => copyUid(account.uid)}
              onCustomize={() => setLayer3('customize')}
              onSelectPartner={(uid, nickname, avatarId) =>
                openInspect({
                  uid,
                  nickname,
                  avatarId,
                  frameId: 'bamboo',
                  titleId: 'rookie',
                  bio: '',
                  greenPoints: 0,
                  greenDays: 0,
                  gameLevel: 1,
                  gameCoins: 0,
                  gameStars: 0,
                })
              }
            />

            {/* Edit Nickname & Bio */}
            <section className="card-paper p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-hand text-lg font-bold flex items-center gap-1.5">
                  <Edit3 size={17} /> Chỉnh sửa thông tin
                </h3>
                {!editingBio && (
                  <button
                    onClick={() => setEditingBio(true)}
                    className="btn-sketch bg-[#FCE8B8] text-xs font-bold px-3 py-1"
                  >
                    Sửa tên & lời giới thiệu
                  </button>
                )}
              </div>
              {editingBio ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={nicknameInput}
                    onChange={(e) => setNicknameInput(e.target.value)}
                    placeholder="Tên hiển thị (tối đa 22 ký tự)..."
                    className="w-full rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={bioInput}
                    onChange={(e) => setBioInput(e.target.value)}
                    placeholder="Khẩu hiệu sống xanh của bạn..."
                    className="w-full rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-3 py-2 text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditingBio(false)}
                      className="btn-sketch flex-1 bg-[#E6E0D4] text-xs font-bold py-2"
                    >
                      Hủy
                    </button>
                    <button
                      onClick={saveProfileInfo}
                      className="btn-sketch flex-1 bg-[#A7D58A] text-xs font-bold py-2"
                    >
                      Lưu thay đổi
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#6E5C4A] italic">"{account.bio}"</p>
              )}
            </section>

            {/* Email Account Protection */}
            <section className="card-paper p-4 space-y-2.5 bg-[#FFF6E5]">
              <h3 className="font-hand text-lg font-bold flex items-center gap-1.5">
                <Mail size={18} className="text-[#B07B3A]" /> Bảo vệ & Khôi phục bằng Email
              </h3>
              {account.emailMasked ? (
                <div className="space-y-2">
                  <div className="rounded-xl border-2 border-[#4A3F35] bg-[#D9F0C5] p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShieldCheck size={20} className="text-[#2F5D24]" />
                      <div>
                        <p className="text-xs font-bold text-[#2F5D24]">
                          Đã gắn cố định với UID {account.uid}
                        </p>
                        <p className="text-[11px] text-[#4A3F35]">{account.emailMasked}</p>
                      </div>
                    </div>
                    <button
                      onClick={handleDisconnectEmail}
                      className="btn-sketch bg-[#F7C4B8] text-xs font-bold px-2.5 py-1 flex items-center gap-1"
                    >
                      <LogOut size={13} /> Đăng xuất
                    </button>
                  </div>
                  <p className="text-[11px] text-[#6E5C4A]">
                    Mỗi UID chỉ gắn 1 Email duy nhất. Khi đổi điện thoại, chỉ cần nhập lại Email
                    & Mật khẩu này để khôi phục toàn bộ dữ liệu.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-[#6E5C4A]">
                    Gắn Email vào UID <b>{account.uid}</b> để đồng bộ đa thiết bị (hoặc nhập
                    Email cũ nếu bạn muốn khôi phục tài khoản trước đó):
                  </p>
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="Nhập địa chỉ Email..."
                    className="w-full rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-3 py-2 text-sm"
                  />
                  <input
                    type="password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Mật khẩu (tối thiểu 6 ký tự)..."
                    className="w-full rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-3 py-2 text-sm"
                  />
                  <button
                    onClick={handleConnectEmail}
                    disabled={authBusy}
                    className="btn-sketch w-full bg-[#F5C97B] font-hand text-base font-bold py-2"
                  >
                    {authBusy ? 'Đang kết nối...' : 'Liên kết / Khôi phục Tài khoản'}
                  </button>
                </div>
              )}
            </section>
          </div>
        )}

        {/* ================= LAYER 2: FRIENDS (KẾT BẠN THƯỜNG - KHÔNG GIỮ CHUỖI) ================= */}
        {!layer3 && layer2 === 'friends' && (
          <div className="space-y-4">
            <section className="card-paper p-4 space-y-2.5">
              <h3 className="font-hand text-lg font-bold flex items-center gap-1.5">
                <UserPlus size={18} className="text-[#264B6E]" /> Thêm Bạn Bè (UID)
              </h3>
              <p className="text-xs text-[#6E5C4A] leading-relaxed">
                Kết bạn giúp hai người xem hồ sơ của nhau và cùng đua Top Bảng xếp hạng bạn bè.
                *(Kết bạn thường không tính chuỗi ngày — muốn giữ chuỗi cần Set Tri kỉ nhé!)*
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={8}
                  value={friendInviteUid}
                  onChange={(e) => setFriendInviteUid(e.target.value.replace(/\D/g, ''))}
                  placeholder="Nhập UID 8 số..."
                  className="flex-1 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-3 py-2 text-sm font-mono"
                />
                <button
                  onClick={() => handleSendFriendInvite()}
                  className="btn-sketch bg-[#D9E8F5] font-hand font-bold text-base px-4"
                >
                  Kết bạn
                </button>
              </div>
            </section>

            {/* Incoming Friend Requests */}
            {incomingFriends.length > 0 && (
              <section className="card-paper p-4 space-y-2.5 bg-[#FFE8B8]">
                <h3 className="font-hand text-lg font-bold">
                  📩 Lời mời kết bạn ({incomingFriends.length})
                </h3>
                {incomingFriends.map((f) => (
                  <div
                    key={f.id}
                    className="rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] p-3 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs font-bold">
                        {f.partner?.nickname ?? `UID ${f.requesterUid}`}
                      </p>
                      <p className="text-[10px] text-[#6E5C4A] font-mono">
                        UID: {f.requesterUid}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => handleRespondFriendInvite(f.id, true)}
                        className="btn-sketch bg-[#A7D58A] text-xs font-bold px-3 py-1.5"
                      >
                        ✓ Đồng ý
                      </button>
                      <button
                        onClick={() => handleRespondFriendInvite(f.id, false)}
                        className="btn-sketch bg-[#F7C4B8] text-xs font-bold px-3 py-1.5"
                      >
                        ✕ Từ chối
                      </button>
                    </div>
                  </div>
                ))}
              </section>
            )}

            {/* Outgoing Friend Requests */}
            {outgoingFriends.length > 0 && (
              <section className="card-paper p-3 space-y-1.5 bg-[#FFF6E5]">
                <p className="text-xs font-bold text-[#6E5C4A]">
                  ⏳ Đang chờ đồng ý kết bạn:
                </p>
                {outgoingFriends.map((f) => (
                  <div
                    key={f.id}
                    className="text-xs flex items-center justify-between bg-[#FFFDF6] border border-[#4A3F35] rounded-lg px-2.5 py-1.5"
                  >
                    <span>{f.partner?.nickname ?? 'Người chơi'}</span>
                    <button
                      onClick={() => handleRespondFriendInvite(f.id, false)}
                      className="text-[11px] text-[#B05B3A] font-bold"
                    >
                      Hủy lời mời
                    </button>
                  </div>
                ))}
              </section>
            )}

            {/* Active Friends List */}
            <section className="space-y-2.5">
              <h3 className="font-hand text-lg font-bold px-1">
                👋 Bạn bè của bạn ({activeFriends.length})
              </h3>
              {friendsLoading ? (
                <p className="text-xs text-center text-[#8B7B6B] py-4">Đang tải...</p>
              ) : activeFriends.length === 0 ? (
                <div className="card-paper p-5 text-center text-xs text-[#8B7B6B]">
                  Chưa có bạn bè nào. Nhập UID 8 số ở trên để kết bạn nhé!
                </div>
              ) : (
                activeFriends.map((f) => {
                  const p = f.partner;
                  const pAvatar =
                    AVATAR_OPTIONS.find((a) => a.id === p?.avatarId) ?? AVATAR_OPTIONS[0];
                  return (
                    <div
                      key={f.id}
                      className="card-paper p-3 bg-[#FFFDF6] flex items-center justify-between gap-2"
                    >
                      <button
                        onClick={() => p && openInspect(p)}
                        className="flex items-center gap-2.5 text-left min-w-0"
                      >
                        <div className="w-10 h-10 rounded-full bg-[#FCE8B8] border-2 border-[#4A3F35] flex items-center justify-center text-xl shrink-0">
                          {pAvatar.emoji}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">
                            {p?.nickname ?? 'Bạn bè'}
                          </p>
                          <p className="text-[10px] text-[#6E5C4A] font-mono">
                            UID: {p?.uid} · 🌿 {p?.greenPoints ?? 0} điểm
                          </p>
                        </div>
                      </button>
                      {p && (
                        <button
                          onClick={() => handleSendSoulmateInvite(p.uid, 'soulmate')}
                          className="btn-sketch bg-[#EFE3FF] text-[11px] font-bold px-2.5 py-1.5 shrink-0"
                        >
                          ✨ Set Tri kỉ
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </section>
          </div>
        )}

        {/* ================= LAYER 2: SET TRI KỈ (GIỮ CHUỖI & DANH HIỆU CÔNG KHAI) ================= */}
        {!layer3 && layer2 === 'companions' && (
          <div className="space-y-4">
            <section className="card-paper p-4 space-y-2.5">
              <h3 className="font-hand text-lg font-bold flex items-center gap-1.5">
                <Flame size={18} className="text-[#E86A5B]" /> Mời Set Tri Kỉ & Giữ Chuỗi
              </h3>
              <p className="text-xs text-[#6E5C4A] leading-relaxed">
                Chỉ khi <b>Set Tri kỉ</b> và được cả 2 bên đồng ý, hai bạn mới bắt đầu{' '}
                <b>tính chuỗi ngày sống xanh chung</b> và hiển thị danh hiệu công khai trong mục{' '}
                <b>✨ Tri kỉ</b> trên hồ sơ!
              </p>

              {/* Chọn danh hiệu muốn mời */}
              <div className="grid grid-cols-3 gap-1.5">
                {RELATION_ORDER.map((relKey) => {
                  const meta = RELATION_META[relKey];
                  const active = selectedRelation === relKey;
                  return (
                    <button
                      key={relKey}
                      type="button"
                      onClick={() => setSelectedRelation(relKey)}
                      className={`text-[11px] font-bold py-1.5 px-2 rounded-xl border-2 border-[#4A3F35] text-center ${
                        active ? meta.badgeBg : 'bg-[#FFF3DC] opacity-75'
                      }`}
                    >
                      {meta.emoji} {meta.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={8}
                  value={soulmateUid}
                  onChange={(e) => setSoulmateUid(e.target.value.replace(/\D/g, ''))}
                  placeholder="Nhập UID 8 số..."
                  className="flex-1 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-3 py-2 text-sm font-mono"
                />
                <button
                  onClick={() => handleSendSoulmateInvite()}
                  className="btn-sketch bg-[#A7D58A] font-hand font-bold text-base px-4"
                >
                  Gửi mời
                </button>
              </div>
            </section>

            {/* Incoming Set Tri kỉ Invites */}
            {incomingBonds.length > 0 && (
              <section className="card-paper p-4 space-y-2.5 bg-[#FFE8B8]">
                <h3 className="font-hand text-lg font-bold">
                  💌 Lời mời Set Tri kỉ chờ bạn xác nhận ({incomingBonds.length})
                </h3>
                {incomingBonds.map((b) => {
                  const relMeta =
                    b.relationType !== 'none' && b.relationType in RELATION_META
                      ? RELATION_META[b.relationType]
                      : RELATION_META.soulmate;
                  return (
                    <div
                      key={b.id}
                      className="rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] p-3 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-xs font-bold">
                          {b.partner?.nickname ?? `UID ${b.requesterUid}`}
                        </p>
                        <span
                          className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border border-[#4A3F35] mt-0.5 ${relMeta.badgeBg}`}
                        >
                          Mời set: {relMeta.emoji} {relMeta.label}
                        </span>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => handleRespondSoulmateInvite(b.id, true)}
                          className="btn-sketch bg-[#A7D58A] text-xs font-bold px-3 py-1.5"
                        >
                          ✓ Đồng ý
                        </button>
                        <button
                          onClick={() => handleRespondSoulmateInvite(b.id, false)}
                          className="btn-sketch bg-[#F7C4B8] text-xs font-bold px-3 py-1.5"
                        >
                          ✕ Từ chối
                        </button>
                      </div>
                    </div>
                  );
                })}
              </section>
            )}

            {/* Outgoing Set Tri kỉ Invites */}
            {outgoingBonds.length > 0 && (
              <section className="card-paper p-3 space-y-1.5 bg-[#FFF6E5]">
                <p className="text-xs font-bold text-[#6E5C4A]">
                  ⏳ Đang chờ đối phương đồng ý Set Tri kỉ:
                </p>
                {outgoingBonds.map((b) => (
                  <div
                    key={b.id}
                    className="text-xs flex items-center justify-between bg-[#FFFDF6] border border-[#4A3F35] rounded-lg px-2.5 py-1.5"
                  >
                    <span>{b.partner?.nickname ?? 'Người chơi'}</span>
                    <button
                      onClick={() => handleRespondSoulmateInvite(b.id, false)}
                      className="text-[11px] text-[#B05B3A] font-bold"
                    >
                      Hủy lời mời
                    </button>
                  </div>
                ))}
              </section>
            )}

            {/* Active Tri kỉ Bonds */}
            <section className="space-y-3">
              <h3 className="font-hand text-lg font-bold px-1">
                ✨ Danh sách Tri kỉ & Chuỗi ({activeBonds.length})
              </h3>
              {bondsLoading ? (
                <p className="text-xs text-center text-[#8B7B6B] py-4">Đang tải dữ liệu...</p>
              ) : activeBonds.length === 0 ? (
                <div className="card-paper p-5 text-center text-xs text-[#8B7B6B]">
                  Chưa thiết lập Tri kỉ với ai. Hãy gửi lời mời ở trên để bắt đầu giữ chuỗi nhé!
                </div>
              ) : (
                activeBonds.map((b) => {
                  const p = b.partner;
                  const pAvatar =
                    AVATAR_OPTIONS.find((a) => a.id === p?.avatarId) ?? AVATAR_OPTIONS[0];
                  const activeRel =
                    b.relationType !== 'none' && b.relationType in RELATION_META
                      ? RELATION_META[b.relationType]
                      : RELATION_META.companion;
                  const pendingRel =
                    b.pendingRelation !== 'none' && b.pendingRelation in RELATION_META
                      ? RELATION_META[b.pendingRelation]
                      : null;
                  const incomingRelReq =
                    pendingRel && b.relationRequester !== account.uid;
                  const todayStr = today();
                  const isUserA = b.userA === account.uid;
                  const myGreenToday = (isUserA ? b.aGreenDay : b.bGreenDay) === todayStr;
                  const partnerGreenToday = (isUserA ? b.bGreenDay : b.aGreenDay) === todayStr;

                  return (
                    <div key={b.id} className="card-paper p-3.5 space-y-3 bg-[#FFFDF6]">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          onClick={() => p && openInspect(p)}
                          className="flex items-center gap-2.5 text-left"
                        >
                          <div className="w-11 h-11 rounded-full bg-[#FCE8B8] border-2 border-[#4A3F35] flex items-center justify-center text-2xl">
                            {pAvatar.emoji}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="font-bold text-sm">{p?.nickname ?? 'Tri kỉ'}</p>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border border-[#4A3F35] ${activeRel.badgeBg}`}
                              >
                                {activeRel.emoji} {activeRel.label}
                              </span>
                            </div>
                            <p className="text-[10px] text-[#6E5C4A]">
                              Bạn: {myGreenToday ? '✅ Xanh' : '⏳ Chưa chốt'} · Người ấy:{' '}
                              {partnerGreenToday ? '✅ Xanh' : '⏳ Chưa chốt'}
                            </p>
                          </div>
                        </button>

                        <div className="text-center bg-[#FFE08A] border-2 border-[#4A3F35] rounded-xl px-2.5 py-1 shrink-0">
                          <p className="font-hand text-lg font-bold leading-none text-[#B05B3A]">
                            🔥 {b.streakDays}
                          </p>
                          <p className="text-[9px] font-bold">ngày chuỗi</p>
                        </div>
                      </div>

                      {incomingRelReq && pendingRel && (
                        <div className="rounded-xl border-2 border-[#4A3F35] bg-[#FAD2D8] p-2.5 space-y-2">
                          <p className="text-xs font-bold text-center">
                            💌 {p?.nickname} gửi lời mời đổi danh hiệu sang{' '}
                            <b>
                              {pendingRel.emoji} {pendingRel.label}
                            </b>
                            !
                          </p>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleRespondRelation(b, true)}
                              className="btn-sketch flex-1 bg-[#A7D58A] text-xs font-bold py-1.5"
                            >
                              ✓ Đồng ý
                            </button>
                            <button
                              onClick={() => handleRespondRelation(b, false)}
                              className="btn-sketch flex-1 bg-[#FFF9EC] text-xs font-bold py-1.5"
                            >
                              ✕ Từ chối
                            </button>
                          </div>
                        </div>
                      )}

                      {pendingRel && b.relationRequester === account.uid && (
                        <div className="rounded-xl border border-[#4A3F35] bg-[#FCE8B8] px-2.5 py-1.5 flex items-center justify-between text-xs">
                          <span>
                            ⏳ Đang chờ xác nhận{' '}
                            <b>
                              {pendingRel.emoji} {pendingRel.label}
                            </b>
                          </span>
                          <button
                            onClick={() => handleRespondRelation(b, false)}
                            className="text-[11px] font-bold text-[#B05B3A]"
                          >
                            Hủy
                          </button>
                        </div>
                      )}

                      {!pendingRel && (
                        <div className="pt-1.5 border-t border-dashed border-[#C7B8A1]">
                          <p className="text-[10px] font-bold text-[#6E5C4A] mb-1.5 flex items-center gap-1">
                            <Heart size={11} className="text-[#D96B8A]" /> Đổi danh hiệu quan
                            hệ (cần 2 bên đồng ý):
                          </p>
                          <div className="grid grid-cols-2 gap-1.5">
                            {RELATION_ORDER.map((relKey) => {
                              const meta = RELATION_META[relKey];
                              const isCurrent = b.relationType === relKey;
                              return (
                                <button
                                  key={relKey}
                                  disabled={isCurrent}
                                  onClick={() => handleRequestRelation(b, relKey)}
                                  className={`text-[11px] font-bold py-1.5 px-2 rounded-xl border-2 border-[#4A3F35] flex items-center justify-between ${
                                    isCurrent
                                      ? 'bg-[#A7D58A]'
                                      : 'bg-[#FFF3DC] hover:bg-[#FCE8B8]'
                                  }`}
                                >
                                  <span>
                                    {meta.emoji} {meta.label}
                                  </span>
                                  <span className="text-[9px] text-[#6E5C4A]">
                                    {isCurrent ? '✓ Đang set' : 'Đổi'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </section>
          </div>
        )}

        {/* ================= LAYER 2: LEADERBOARD ================= */}
        {!layer3 && layer2 === 'leaderboard' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setLbScope('all')}
                className={`btn-sketch py-1.5 font-hand font-bold text-base ${
                  lbScope === 'all' ? 'bg-[#F5C97B]' : 'bg-[#FFF3DC] opacity-75'
                }`}
              >
                🌍 Toàn máy chủ
              </button>
              <button
                onClick={() => setLbScope('friends')}
                className={`btn-sketch py-1.5 font-hand font-bold text-base ${
                  lbScope === 'friends' ? 'bg-[#A7D58A]' : 'bg-[#FFF3DC] opacity-75'
                }`}
              >
                🤝 Bạn bè & Tri kỉ
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'green_points', label: '🌿 Điểm Xanh' },
                  { id: 'green_days', label: '🔥 Chuỗi ngày' },
                  { id: 'game_level', label: '🍜 Cấp Quán' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => setLbMetric(m.id)}
                  className={`py-1.5 px-2 rounded-xl border-2 border-[#4A3F35] text-xs font-bold ${
                    lbMetric === m.id ? 'bg-[#D9E8F5]' : 'bg-[#FFF3DC] opacity-75'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {lbLoading ? (
                <p className="text-xs text-center text-[#8B7B6B] py-6">
                  Đang tải bảng xếp hạng...
                </p>
              ) : lbRows.length === 0 ? (
                <div className="card-paper p-5 text-center text-xs text-[#8B7B6B]">
                  Chưa có dữ liệu xếp hạng. Hãy giữ Ví Xám xanh qua 00:00 để ghi danh nhé!
                </div>
              ) : (
                lbRows.map((row, idx) => {
                  const rAvatar =
                    AVATAR_OPTIONS.find((a) => a.id === row.avatarId) ?? AVATAR_OPTIONS[0];
                  const isMe = row.uid === account.uid;
                  const metricValue =
                    lbMetric === 'green_points'
                      ? `${row.greenPoints} điểm`
                      : lbMetric === 'green_days'
                        ? `${row.greenDays} ngày`
                        : `Lv.${row.gameLevel}`;
                  return (
                    <button
                      key={row.uid}
                      onClick={() => openInspect(row)}
                      className={`w-full card-paper p-2.5 flex items-center justify-between text-left ${
                        isMe ? 'bg-[#D9F0C5]' : 'bg-[#FFFDF6]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-hand text-lg font-bold w-6 text-center shrink-0">
                          {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                        </span>
                        <div className="w-9 h-9 rounded-full bg-[#FCE8B8] border-2 border-[#4A3F35] flex items-center justify-center text-xl shrink-0">
                          {rAvatar.emoji}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">
                            {row.nickname} {isMe && '(Bạn)'}
                          </p>
                          <p className="text-[10px] text-[#6E5C4A] font-mono">UID: {row.uid}</p>
                        </div>
                      </div>
                      <span className="font-hand text-base font-bold text-[#4A3F35] shrink-0">
                        {metricValue}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ================= LAYER 1: OVERVIEW MENU ================= */}
        {!layer3 && layer2 === 'home' && (
          <div className="space-y-4">
            <div
              onClick={() => setLayer2('profile')}
              className="card-paper p-4 bg-[#FFFDF6] flex items-center justify-between cursor-pointer hover:shadow-[4px_5px_0_rgba(74,63,53,0.9)] transition-shadow"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-14 h-14 rounded-full bg-[#FCE8B8] border-2 flex items-center justify-center text-3xl ${frame.ringClass}`}
                >
                  {avatar.emoji}
                </div>
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className="font-hand text-xl font-bold text-[#4A3F35]">
                      {account.nickname}
                    </h3>
                    {featuredBadge && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border border-[#4A3F35] ${
                          RELATION_META[featuredBadge.relationType].badgeBg
                        }`}
                      >
                        {RELATION_META[featuredBadge.relationType].emoji}{' '}
                        {RELATION_META[featuredBadge.relationType].label}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-bold text-[#6E5C4A]">🏅 {title.label}</p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="text-[11px] font-mono bg-[#F3E7CE] px-2 py-0.5 rounded border border-[#4A3F35]">
                      UID: {account.uid}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        copyUid(account.uid);
                      }}
                      className="p-1 rounded bg-[#FCE8B8] border border-[#4A3F35]"
                      aria-label="Sao chép UID"
                    >
                      {copiedUid ? <Check size={12} /> : <Copy size={12} />}
                    </button>
                  </div>
                </div>
              </div>
              <ChevronRight size={20} className="text-[#8B7B6B]" />
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="card-paper p-2.5 bg-[#D9F0C5]">
                <p className="font-hand text-xl font-bold">{account.greenPoints}</p>
                <p className="text-[10px] font-bold text-[#2F5D24]">🌿 Điểm Xanh</p>
              </div>
              <div className="card-paper p-2.5 bg-[#FFE08A]">
                <p className="font-hand text-xl font-bold">{account.greenDays} ngày</p>
                <p className="text-[10px] font-bold text-[#8C5811]">🔥 Chuỗi xanh</p>
              </div>
              <div className="card-paper p-2.5 bg-[#D9E8F5]">
                <p className="font-hand text-xl font-bold">Lv.{game.level || 1}</p>
                <p className="text-[10px] font-bold text-[#264B6E]">🍜 Quán Ăn</p>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                onClick={() => setLayer2('profile')}
                className="card-paper w-full p-3.5 bg-[#FFF9EC] flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FCE8B8] border-2 border-[#4A3F35] flex items-center justify-center">
                    <User size={20} />
                  </div>
                  <div>
                    <p className="font-hand text-lg font-bold">Hồ sơ cá nhân & Email</p>
                    <p className="text-[11px] text-[#6E5C4A]">
                      Đổi khung viền, danh hiệu & bảo vệ tài khoản
                    </p>
                  </div>
                </div>
                <ChevronRight size={18} />
              </button>

              <button
                onClick={() => setLayer2('friends')}
                className="card-paper w-full p-3.5 bg-[#FFF9EC] flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#D9E8F5] border-2 border-[#4A3F35] flex items-center justify-center">
                    <UserPlus size={20} />
                  </div>
                  <div>
                    <p className="font-hand text-lg font-bold">Bạn bè ({activeFriends.length})</p>
                    <p className="text-[11px] text-[#6E5C4A]">
                      Kết bạn thường để xem hồ sơ & đua Top (không giữ chuỗi)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {incomingFriends.length > 0 && (
                    <span className="bg-[#E86A5B] text-white text-[10px] font-bold px-2 py-0.5 rounded-full border border-[#4A3F35]">
                      +{incomingFriends.length} mới
                    </span>
                  )}
                  <ChevronRight size={18} />
                </div>
              </button>

              <button
                onClick={() => setLayer2('companions')}
                className="card-paper w-full p-3.5 bg-[#FFF9EC] flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FAD2D8] border-2 border-[#4A3F35] flex items-center justify-center">
                    <Users size={20} />
                  </div>
                  <div>
                    <p className="font-hand text-lg font-bold">Chuỗi Đồng Hành & Tri Kỉ</p>
                    <p className="text-[11px] text-[#6E5C4A]">
                      Set Tri kỉ 2 chiều để giữ chuỗi xanh & hiện danh hiệu
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {incomingBonds.length > 0 && (
                    <span className="bg-[#E86A5B] text-white text-[10px] font-bold px-2 py-0.5 rounded-full border border-[#4A3F35]">
                      +{incomingBonds.length} mới
                    </span>
                  )}
                  <ChevronRight size={18} />
                </div>
              </button>

              <button
                onClick={() => setLayer2('leaderboard')}
                className="card-paper w-full p-3.5 bg-[#FFF9EC] flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#D9F0C5] border-2 border-[#4A3F35] flex items-center justify-center">
                    <Trophy size={20} />
                  </div>
                  <div>
                    <p className="font-hand text-lg font-bold">Bảng xếp hạng</p>
                    <p className="text-[11px] text-[#6E5C4A]">
                      Top Điểm Xanh, Chuỗi ngày & Cấp độ Quán Ăn
                    </p>
                  </div>
                </div>
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>

      {toast && (
        <div className="fixed left-1/2 -translate-x-1/2 bottom-8 z-[60] animate-pop-in">
          <div className="card-paper bg-[#FFF9EC] px-4 py-2 text-xs font-bold border-2 border-[#4A3F35] max-w-[85vw] text-center">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Reusable Player Profile Card (with Expandable "Tri kỉ" Section) ----------
function PlayerCardView({
  player,
  onCopyUid,
  onCustomize,
  onSelectPartner,
}: {
  player: PublicPlayerSummary;
  onCopyUid: () => void;
  onCustomize?: () => void;
  onSelectPartner?: (uid: string, nickname: string, avatarId: string) => void;
}) {
  const [triKiOpen, setTriKiOpen] = useState(false);

  const avatar = AVATAR_OPTIONS.find((a) => a.id === player.avatarId) ?? AVATAR_OPTIONS[0];
  const frame = FRAME_OPTIONS.find((f) => f.id === player.frameId) ?? FRAME_OPTIONS[0];
  const title = TITLE_OPTIONS.find((t) => t.id === player.titleId) ?? TITLE_OPTIONS[0];
  const relations = player.relations ?? [];

  return (
    <section className="card-paper p-4 bg-[#FFFDF6] space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-16 h-16 rounded-full bg-[#FCE8B8] border-2 flex items-center justify-center text-4xl shrink-0 ${frame.ringClass}`}
          >
            {avatar.emoji}
          </div>
          <div>
            <h3 className="font-hand text-2xl font-bold text-[#4A3F35] leading-tight">
              {player.nickname}
            </h3>
            <p className="text-xs font-bold text-[#B07B3A]">🏅 {title.label}</p>
            <button
              onClick={onCopyUid}
              className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-mono bg-[#F3E7CE] px-2.5 py-0.5 rounded-full border border-[#4A3F35]"
            >
              UID: {player.uid} <Copy size={11} />
            </button>
          </div>
        </div>
        {onCustomize && (
          <button
            onClick={onCustomize}
            className="btn-sketch bg-[#D9E8F5] text-xs font-bold px-2.5 py-1.5 flex items-center gap-1 shrink-0"
          >
            <Sparkles size={13} /> Đổi đồ
          </button>
        )}
      </div>

      {/* Mục nhỏ "Tri kỉ" công khai trên Hồ sơ — bấm vào hiện toàn bộ mối quan hệ đã set */}
      <div className="rounded-xl border-2 border-[#4A3F35] bg-[#FFF6E5] overflow-hidden">
        <button
          type="button"
          onClick={() => setTriKiOpen((v) => !v)}
          className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-[#FCE8B8] transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-sm">✨</span>
            <span className="font-hand text-base font-bold text-[#4A3F35]">Tri kỉ</span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#FFE08A] border border-[#4A3F35] text-[#4A3F35]">
              {relations.length} mối quan hệ
            </span>
          </div>
          <div className="flex items-center gap-1 text-xs font-bold text-[#6E5C4A] shrink-0">
            <span>{triKiOpen ? 'Thu gọn' : 'Xem tất cả'}</span>
            {triKiOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </div>
        </button>

        {triKiOpen && (
          <div className="px-3 pb-3 pt-1.5 border-t border-dashed border-[#C7B8A1] space-y-2 bg-[#FFFDF6]">
            {relations.length === 0 ? (
              <p className="text-[11px] text-[#8B7B6B] text-center py-2">
                Chưa có mối quan hệ Tri kỉ nào trên hồ sơ này.
              </p>
            ) : (
              relations.map((rel) => {
                const meta = RELATION_META[rel.relationType];
                const pAvatar =
                  AVATAR_OPTIONS.find((a) => a.id === rel.partnerAvatarId) ?? AVATAR_OPTIONS[0];
                return (
                  <button
                    key={`${rel.partnerUid}-${rel.relationType}`}
                    type="button"
                    onClick={() =>
                      onSelectPartner?.(rel.partnerUid, rel.partnerNickname, rel.partnerAvatarId)
                    }
                    className="w-full rounded-xl border border-[#4A3F35] bg-[#FFF9EC] px-2.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-[#FCE8B8]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-8 h-8 rounded-full bg-[#FCE8B8] border border-[#4A3F35] flex items-center justify-center text-base shrink-0">
                        {pAvatar.emoji}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate text-[#4A3F35]">
                          {rel.partnerNickname}
                        </p>
                        <span
                          className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border border-[#4A3F35] mt-0.5 ${meta.badgeBg}`}
                        >
                          {meta.emoji} {meta.label}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-hand font-bold text-[#B05B3A] shrink-0">
                      🔥 {rel.streakDays} ngày
                    </span>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-4 gap-1.5 text-center pt-1">
        <div className="rounded-xl border border-[#4A3F35] bg-[#D9F0C5] p-2">
          <p className="font-hand text-base font-bold">{player.greenPoints}</p>
          <p className="text-[9px] font-bold">Điểm Xanh</p>
        </div>
        <div className="rounded-xl border border-[#4A3F35] bg-[#FFE08A] p-2">
          <p className="font-hand text-base font-bold">{player.greenDays}</p>
          <p className="text-[9px] font-bold">Chuỗi ngày</p>
        </div>
        <div className="rounded-xl border border-[#4A3F35] bg-[#D9E8F5] p-2">
          <p className="font-hand text-base font-bold">Lv.{player.gameLevel}</p>
          <p className="text-[9px] font-bold">Cấp Quán</p>
        </div>
        <div className="rounded-xl border border-[#4A3F35] bg-[#FCE8B8] p-2">
          <p className="font-hand text-base font-bold">{player.gameStars}</p>
          <p className="text-[9px] font-bold">Sao Xanh</p>
        </div>
      </div>
    </section>
  );
}
