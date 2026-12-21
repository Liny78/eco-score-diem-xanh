import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bike,
  UtensilsCrossed,
  Plug,
  Sparkles,
  Clock,
  AlertTriangle,
  PartyPopper,
  History,
  Trash2,
  X,
  ChevronDown,
  ChevronUp,
  Info,
  Home,
  Plus,
  Minus,
  Users,
} from 'lucide-react';
import { useEco } from '@/context/EcoContext';
import { today } from '@/lib/supabase';
import {
  TRANSPORT_MODES,
  TRANSPORT_BY_ID,
  DAILY_LIMIT_KG,
  SOFT_LIMIT_KG,
  GRID_FACTOR,
  WATER_FACTOR,
  estimateTransportTrip,
  calcDailyUtilityKg,
  resolveHomeUtility,
  createDefaultHome,
  type HouseholdUnit,
  type UtilityInputMode,
  type UtilityMonthlySnapshot,
} from '@/data/constants';
import {
  addEntry,
  removeEntry,
  getDay,
  seedSampleHistory,
  getRange,
  getMonthlySummary,
  getHomes,
  saveHomes,
  getEffectiveUtilitySnapshot,
  applyUtilityBaseToDay,
  uid,
  type DayRecord,
  type MonthSummary,
} from '@/lib/history';
import {
  getBodyMetrics,
  estimateActiveTravelCalories,
  syncTravelCaloriesToHealth,
  removeSyncedHealthLogByWalletEntry,
} from '@/lib/playerProfile';

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  return y && m ? `Tháng ${m}/${y}` : monthKey;
}

function formatModesUsed(modes: UtilityInputMode[]): string {
  if (modes.length === 2) return 'Tiền & chỉ số';
  if (modes[0] === 'meter') return 'Theo kWh / m³';
  if (modes[0] === 'bill') return 'Theo tiền tháng';
  return 'Chưa có';
}

export default function WalletPage() {
  const { profile, account, loaded, addCo2, settlementNotice, dismissSettlementNotice } = useEco();
  const todayStr = today();
  const currentMonth = todayStr.slice(0, 7);

  const [selectedMode, setSelectedMode] = useState(TRANSPORT_MODES[0].id);
  const [km, setKm] = useState('');
  const [travelMinutes, setTravelMinutes] = useState('');
  const [passengers, setPassengers] = useState(1);

  const [homesDraft, setHomesDraft] = useState<HouseholdUnit[]>(() => getHomes());
  const [utilitySnap, setUtilitySnap] = useState<UtilityMonthlySnapshot | null>(() =>
    getEffectiveUtilitySnapshot(todayStr),
  );
  const [utilityExpanded, setUtilityExpanded] = useState(() => {
    const snap = getEffectiveUtilitySnapshot(todayStr);
    return !snap || snap.dailyKgPerPerson <= 0;
  });

  const [toast, setToast] = useState<string | null>(null);
  const [todayEntries, setTodayEntries] = useState<DayRecord>(() => getDay(todayStr));
  const [historyOpen, setHistoryOpen] = useState(false);
  const [nowTs, setNowTs] = useState(Date.now());
  const utilitySectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    seedSampleHistory();
    const initialSnap = getEffectiveUtilitySnapshot(todayStr);
    setHomesDraft(getHomes());
    setUtilitySnap(initialSnap);
    setUtilityExpanded(!initialSnap || initialSnap.dailyKgPerPerson <= 0);
    setTodayEntries(getDay(todayStr));
  }, [account.uid, todayStr]);

  useEffect(() => {
    if (!loaded) return;
    const { record, deltaKg, snapshot } = applyUtilityBaseToDay(todayStr);
    setTodayEntries(record);
    setUtilitySnap(snapshot);
    if (Math.abs(deltaKg) > 0.0001) {
      void addCo2(deltaKg);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, account.uid, todayStr]);

  useEffect(() => {
    const timer = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const pct = Math.min(100, (profile.co2Today / DAILY_LIMIT_KG) * 100);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const selectedTransportMode = TRANSPORT_BY_ID[selectedMode] ?? TRANSPORT_MODES[0];
  const isActiveTransport = Boolean(selectedTransportMode.showDuration);
  const canShareRide = Boolean(selectedTransportMode.canShare);

  const parsedKm = parseFloat(km) || 0;
  const parsedMinutes = parseFloat(travelMinutes);
  const hasTravelMinutes = Number.isFinite(parsedMinutes) && parsedMinutes > 0;

  const travelCaloriePreview = useMemo(() => {
    if (!isActiveTransport || parsedKm <= 0) return null;
    const weightKg = getBodyMetrics().weightKg;
    return {
      ...estimateActiveTravelCalories(
        parsedKm,
        hasTravelMinutes ? parsedMinutes : undefined,
        weightKg,
      ),
      weightKg,
    };
  }, [isActiveTransport, parsedKm, hasTravelMinutes, parsedMinutes]);

  const travelTripPreview = useMemo(() => {
    if (isActiveTransport || parsedKm <= 0) return null;
    return estimateTransportTrip(
      selectedMode,
      parsedKm,
      canShareRide ? passengers : 1,
      hasTravelMinutes ? parsedMinutes : undefined,
    );
  }, [isActiveTransport, parsedKm, selectedMode, canShareRide, passengers, hasTravelMinutes, parsedMinutes]);

  const utilityPreviewDailyKg = useMemo(() => calcDailyUtilityKg(homesDraft), [homesDraft]);

  const addTravel = async () => {
    if (!parsedKm || parsedKm <= 0) {
      flash('Hãy nhập số km hợp lệ nhé!');
      return;
    }
    const mode = selectedTransportMode;
    const usedPassengers = mode.canShare ? Math.max(1, Math.round(passengers || 1)) : 1;
    const trip = estimateTransportTrip(
      mode.id,
      parsedKm,
      usedPassengers,
      hasTravelMinutes ? parsedMinutes : undefined,
    );
    const kg = Math.round(trip.co2Kg * 1000) / 1000;

    const labelParts = [`${parsedKm}km`];
    if (hasTravelMinutes) labelParts.push(`${parsedMinutes} phút`);
    if (mode.canShare && usedPassengers > 1) labelParts.push(`chia ${usedPassengers} người`);
    if (!isActiveTransport && trip.trafficStatus === 'jam') labelParts.push('kẹt xe');
    else if (!isActiveTransport && trip.trafficStatus === 'smooth') labelParts.push('đường thoáng');

    await addCo2(kg);
    const updatedDay = addEntry(todayStr, {
      kind: 'travel',
      label: labelParts.join(' · '),
      detail: mode.label,
      qty: parsedKm,
      passengers: mode.canShare ? usedPassengers : undefined,
      durationMin: hasTravelMinutes ? parsedMinutes : undefined,
      co2Kg: kg,
    });
    setTodayEntries(updatedDay);

    if (mode.gramsPerKm === 0) {
      const latestEntryId = updatedDay.entries[0]?.id;
      const synced = syncTravelCaloriesToHealth({
        distanceKm: parsedKm,
        durationMinutes: hasTravelMinutes ? parsedMinutes : undefined,
        walletEntryId: latestEntryId,
      });
      setKm('');
      setTravelMinutes('');
      flash(
        `🌱 0kg CO2 & đã đồng bộ ~${synced.calories.toFixed(0)} kcal (${synced.usedMinutes} phút) sang Sức khỏe!`,
      );
      return;
    }

    setKm('');
    setTravelMinutes('');
    if (mode.canShare) setPassengers(1);
    const trafficNote =
      trip.trafficStatus === 'jam'
        ? ' · kẹt xe'
        : trip.trafficStatus === 'smooth'
          ? ' · đường thoáng'
          : '';
    flash(
      `+${kg.toFixed(2)}kg CO2 vào Ví Xám từ ${mode.label}${
        usedPassengers > 1 ? ` (chia ${usedPassengers} người)` : ''
      }${trafficNote}`,
    );
  };

  const updateHome = (id: string, patch: Partial<HouseholdUnit>) => {
    setHomesDraft((prev) => prev.map((h) => (h.id === id ? { ...h, ...patch } : h)));
  };

  const addHome = () => {
    setHomesDraft((prev) => [...prev, createDefaultHome(`home-${uid()}`, `Nhà ${prev.length + 1}`)]);
  };

  const removeHome = (id: string) => {
    setHomesDraft((prev) => (prev.length > 1 ? prev.filter((h) => h.id !== id) : prev));
  };

  const handleSaveHomes = async () => {
    const savedSnap = saveHomes(homesDraft, currentMonth);
    const { record, deltaKg } = applyUtilityBaseToDay(todayStr);
    if (Math.abs(deltaKg) > 0.0001) {
      await addCo2(deltaKg);
    }
    setTodayEntries(record);
    setUtilitySnap(savedSnap);
    setUtilityExpanded(false);
    flash(
      savedSnap.dailyKgPerPerson > 0
        ? `🏠 Đã lưu nền điện & nước ${formatMonthLabel(currentMonth)}: ~${savedSnap.dailyKgPerPerson.toFixed(2)} kg CO₂/người/ngày`
        : `Đã lưu & tạm tắt nền điện & nước cho ${formatMonthLabel(currentMonth)}`,
    );
  };

  const openUtilityEditor = () => {
    setUtilityExpanded(true);
    setTimeout(() => {
      utilitySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const deleteEntry = async (entryId: string, co2Kg: number) => {
    await addCo2(-co2Kg);
    setTodayEntries(removeEntry(todayStr, entryId));
    removeSyncedHealthLogByWalletEntry(entryId);
    flash('Đã xóa mục nhập sai');
  };

  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  const msLeft = Math.max(0, midnight.getTime() - nowTs);
  const hrsLeft = Math.floor(msLeft / 3600000);
  const minLeft = Math.floor((msLeft % 3600000) / 60000);
  const secLeft = Math.floor((msLeft % 60000) / 1000);
  const countdown = `${String(hrsLeft).padStart(2, '0')}:${String(minLeft).padStart(2, '0')}:${String(secLeft).padStart(2, '0')}`;

  return (
    <div className="px-4 pt-6 pb-4 space-y-5">
      <header className="text-center">
        <h1 className="font-hand text-3xl font-bold text-[#4A3F35]">
          🌫️ Ví Xám của bạn
        </h1>
        <p className="text-xs text-[#6E5C4A] mt-1 max-w-xs mx-auto leading-relaxed">
          Ví Xám là nơi lưu lượng carbon (CO₂) bạn đã thải ra trong ngày — giữ dưới{' '}
          <b>{DAILY_LIMIT_KG} kg</b> để bảo vệ <b>Điểm Xanh ({account.greenPoints})</b> &{' '}
          <b>Chuỗi ({account.greenDays} ngày)</b>!
        </p>
      </header>

      {/* Progress bar */}
      <section className="card-paper p-4">
        <div className="flex items-end justify-between mb-2">
          <div>
            <p className="font-hand text-4xl font-bold text-[#4A3F35] leading-none">
              {profile.co2Today.toFixed(2)}
              <span className="text-lg ml-1">kg</span>
            </p>
            <p className="text-xs text-[#8B7B6B] mt-1">
              Bạn đang có {profile.co2Today.toFixed(2)} / {DAILY_LIMIT_KG} kg CO₂ trong Ví Xám
            </p>
          </div>
          <span
            className={`font-hand text-sm px-3 py-1 rounded-full border-2 border-[#4A3F35] ${
              profile.co2Today <= SOFT_LIMIT_KG
                ? 'bg-[#D9F0C5]'
                : profile.co2Today <= DAILY_LIMIT_KG
                  ? 'bg-[#FCE8B8]'
                  : 'bg-[#F7C4B8]'
            }`}
          >
            {profile.co2Today <= SOFT_LIMIT_KG
              ? 'Ví Xám đang nhẹ!'
              : profile.co2Today <= DAILY_LIMIT_KG
                ? 'Gần chạm hạn mức'
                : 'Ví Xám quá tải!'}
          </span>
        </div>
        <div className="h-6 rounded-full border-2 border-[#4A3F35] bg-[#E6E2DA] overflow-hidden relative">
          <div
            className={`h-full rounded-full transition-all duration-700 ${
              profile.co2Today <= SOFT_LIMIT_KG
                ? 'bg-[#8E9B97]'
                : profile.co2Today <= DAILY_LIMIT_KG
                  ? 'bg-[#D99B52]'
                  : 'bg-[#E86A5B]'
            }`}
            style={{ width: `${pct}%` }}
          />
          <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-[#4A3F35]">
            {pct.toFixed(0)}% hạn mức Ví Xám
          </span>
        </div>
        {profile.co2Today > SOFT_LIMIT_KG && (
          <p className="mt-3 text-xs bg-[#FCE8B8] border-2 border-[#4A3F35] rounded-xl p-2 flex items-start gap-2">
            <AlertTriangle size={16} className="shrink-0 mt-0.5 text-[#B07B3A]" />
            Ví Xám đã vượt 4kg rồi. Nếu đi thêm bằng xe xăng sẽ vượt 5,5kg và qua 00:00
            quán ăn sẽ bị phạt — thử chuyển sang buýt điện hoặc xe đạp nhé!
          </p>
        )}
      </section>

      {/* Today log */}
      <TodayLogSection
        record={todayEntries}
        onDelete={deleteEntry}
        onEditUtility={openUtilityEditor}
      />

      {/* Travel input (luôn hiện ô thời gian phút để tính kẹt xe / đường thoáng) */}
      <section className="card-paper p-4 space-y-3">
        <h2 className="font-hand text-xl font-bold flex items-center gap-2">
          <Bike size={20} /> Quãng đường hôm nay
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {TRANSPORT_MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => {
                setSelectedMode(m.id);
                if (!m.canShare) setPassengers(1);
              }}
              className={`text-left text-xs px-2.5 py-2 rounded-xl border-2 border-[#4A3F35] transition-all ${
                m.id === 'walk' ? 'col-span-2' : ''
              } ${
                selectedMode === m.id
                  ? 'bg-[#A7D58A] shadow-[2px_3px_0_rgba(74,63,53,0.9)]'
                  : 'bg-[#FFF3DC] opacity-75 hover:opacity-100'
              }`}
            >
              <span className="mr-1">{m.emoji}</span>
              <span className="font-bold">{m.label}</span>
              <span className="block text-[10px] font-bold text-[#6E5C4A]">
                {m.gramsPerKm}g CO2/km{m.canShare ? ' · chia theo số người trên xe' : ''}
              </span>
            </button>
          ))}
        </div>

        {/* Hàng 1: Số km + Thời gian (phút, luôn hiện cho mọi loại xe) */}
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.1"
            value={km}
            onChange={(e) => setKm(e.target.value)}
            placeholder="Số km..."
            className="w-full min-w-0 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-3 py-2 text-sm outline-none focus:shadow-[2px_3px_0_rgba(74,63,53,0.9)] transition-shadow"
          />
          <input
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            value={travelMinutes}
            onChange={(e) => setTravelMinutes(e.target.value)}
            placeholder={isActiveTransport ? 'Thời gian (phút)' : 'Phút (tùy chọn)'}
            className="w-full min-w-0 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-3 py-2 text-sm outline-none focus:shadow-[2px_3px_0_rgba(74,63,53,0.9)] transition-shadow"
          />
        </div>

        {/* Hàng 2: Số người trên xe (nếu chia được) + nút Thêm */}
        <div className="flex items-center gap-2">
          {canShareRide && (
            <div
              className="flex items-center justify-between gap-1.5 flex-1 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-2.5 py-1.5"
              title="Số người cùng ngồi trên xe"
            >
              <span className="flex items-center gap-1 text-xs font-bold text-[#6E5C4A] whitespace-nowrap">
                <Users size={13} /> Số người
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPassengers((p) => Math.max(1, p - 1))}
                  className="w-6 h-6 rounded-lg bg-[#FFF3DC] border border-[#4A3F35] flex items-center justify-center"
                  aria-label="Giảm số người"
                >
                  <Minus size={12} />
                </button>
                <span className="w-5 text-center text-sm font-bold">{passengers}</span>
                <button
                  type="button"
                  onClick={() => setPassengers((p) => Math.min(20, p + 1))}
                  className="w-6 h-6 rounded-lg bg-[#FFF3DC] border border-[#4A3F35] flex items-center justify-center"
                  aria-label="Tăng số người"
                >
                  <Plus size={12} />
                </button>
              </div>
            </div>
          )}

          <button
            onClick={addTravel}
            className={`btn-sketch bg-[#F5C97B] font-hand font-bold text-base py-1.5 ${
              canShareRide ? 'px-6 shrink-0' : 'w-full'
            }`}
          >
            Thêm
          </button>
        </div>

        {travelCaloriePreview && (
          <p className="text-[11px] bg-[#E8F5DF] border border-[#4A3F35] rounded-xl px-2.5 py-1.5 text-[#2F5E24] font-bold text-center">
            💚 Tự động đồng bộ sang Sức khỏe: ~{travelCaloriePreview.calories.toFixed(0)} kcal (
            {travelCaloriePreview.usedMinutes} phút · {travelCaloriePreview.weightKg}kg)
          </p>
        )}

        {travelTripPreview && (
          <div className="text-[11px] text-[#6E5C4A] text-center space-y-0.5">
            <p className="font-bold">
              = {travelTripPreview.co2Kg.toFixed(2)} kg CO₂ của bạn
              {canShareRide && passengers > 1
                ? ` (đã chia đều ${passengers} người trên xe)`
                : ''}
            </p>
            {hasTravelMinutes && (
              <p
                className={`text-[10px] font-bold ${
                  travelTripPreview.trafficStatus === 'jam'
                    ? 'text-[#B05B3A]'
                    : travelTripPreview.trafficStatus === 'smooth'
                      ? 'text-[#4A7B3A]'
                      : 'text-[#8B7B6B]'
                }`}
              >
                {travelTripPreview.trafficStatus === 'jam'
                  ? `🐢 Kẹt xe (~${travelTripPreview.avgSpeedKmh.toFixed(0)} km/h, +${travelTripPreview.extraMinutes} phút nổ máy/điều hòa · +${travelTripPreview.trafficDeltaKg.toFixed(2)} kg/người)`
                  : travelTripPreview.trafficStatus === 'smooth'
                    ? `⚡ Đường thoáng (~${travelTripPreview.avgSpeedKmh.toFixed(0)} km/h · giảm ~10% CO₂)`
                    : (selectedTransportMode.idleGramsPerMin ?? 0) === 0
                      ? `🛵 ~${travelTripPreview.avgSpeedKmh.toFixed(0)} km/h (xe máy điện không tốn xăng nổ máy chờ)`
                      : travelTripPreview.trafficDeltaKg > 0.005
                        ? `🚦 Hơi chậm (~${travelTripPreview.avgSpeedKmh.toFixed(0)} km/h · +${travelTripPreview.trafficDeltaKg.toFixed(2)} kg/người)`
                        : `🚦 Giao thông bình thường (~${travelTripPreview.avgSpeedKmh.toFixed(0)} km/h)`}
              </p>
            )}
          </div>
        )}

        {!isActiveTransport && !canShareRide && (
          <p className="text-[10px] text-[#8B7B6B] text-center">
            Hệ số xe buýt đã tính sẵn cho 1 hành khách/km nên không cần chia số người.
          </p>
        )}
      </section>

      {/* Electricity & Water monthly base load (2 flexible input modes + multiple homes) */}
      <section ref={utilitySectionRef} className="card-paper p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-hand text-xl font-bold flex items-center gap-2">
              <Plug size={20} /> Điện & Nước (hóa đơn tháng)
            </h2>
            <p className="text-[11px] text-[#8B7B6B] mt-0.5">
              Nhập 1 lần dùng cả tháng (gồm sẵn tủ lạnh 24h, đèn, nước nóng...). Lưới điện VN:{' '}
              {GRID_FACTOR} kg/kWh · Nước: {WATER_FACTOR} kg/m³.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setUtilityExpanded((e) => !e)}
            className="btn-sketch bg-[#FFF3DC] text-xs font-bold px-2.5 py-1 shrink-0 flex items-center gap-1"
          >
            {utilityExpanded ? (
              <>
                Thu gọn <ChevronUp size={13} />
              </>
            ) : (
              <>
                Sửa <ChevronDown size={13} />
              </>
            )}
          </button>
        </div>

        <div className="rounded-xl border-2 border-[#4A3F35] bg-[#E8F5DF] px-3 py-2 text-xs flex items-center justify-between gap-2">
          <div>
            <p className="font-bold text-[#2F5E24]">
              {utilitySnap && utilitySnap.dailyKgPerPerson > 0
                ? `Nền tự động: ~${utilitySnap.dailyKgPerPerson.toFixed(2)} kg CO₂/người/ngày`
                : 'Chưa thiết lập hóa đơn tháng'}
            </p>
            {utilitySnap && utilitySnap.dailyKgPerPerson > 0 && (
              <p className="text-[10px] text-[#4A7B3A] mt-0.5">
                {formatMonthLabel(utilitySnap.month)} · {utilitySnap.homesCount} nhà ·{' '}
                {formatModesUsed(utilitySnap.modesUsed)} ·{' '}
                {utilitySnap.kwhPerPersonPerMonth} kWh & {utilitySnap.waterM3PerPersonPerMonth} m³
                /người/tháng
              </p>
            )}
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FFF9EC] border border-[#4A3F35] shrink-0">
            {formatMonthLabel(currentMonth)}
          </span>
        </div>

        {utilityExpanded && (
          <div className="space-y-3 pt-1">
            <p className="text-[11px] text-[#6E5C4A] bg-[#FCE8B8]/70 border border-[#D9C8A9] rounded-xl px-2.5 py-1.5 leading-relaxed">
              Tháng này nhập <b>tiền + đơn giá</b>, tháng sau đổi sang <b>chỉ số kWh / m³</b> hoàn
              toàn không làm mất hay lệch dữ liệu các tháng trước!
            </p>

            {homesDraft.map((home, idx) => {
              const resolved = resolveHomeUtility(home);
              const missingElecPrice =
                home.inputMode === 'bill' && home.elecBillVnd > 0 && home.elecUnitPrice <= 0;
              const missingWaterPrice =
                home.inputMode === 'bill' && home.waterBillVnd > 0 && home.waterUnitPrice <= 0;

              return (
                <div
                  key={home.id}
                  className="rounded-xl border-2 border-[#4A3F35] bg-[#FFF3DC] p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-1 min-w-0">
                      <Home size={15} className="text-[#B07B3A] shrink-0" />
                      <input
                        type="text"
                        value={home.name}
                        onChange={(e) => updateHome(home.id, { name: e.target.value })}
                        placeholder={`Nhà ${idx + 1}`}
                        className="w-full bg-transparent border-b border-dashed border-[#4A3F35] text-sm font-bold outline-none px-0.5"
                      />
                    </div>
                    {homesDraft.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeHome(home.id)}
                        className="text-[#B05B3A] opacity-75 hover:opacity-100 shrink-0"
                        aria-label="Xóa nơi ở"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'bill', label: 'Nhập tiền tháng (đ)' },
                        { id: 'meter', label: 'Nhập chỉ số (kWh / m³)' },
                      ] as { id: UtilityInputMode; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateHome(home.id, { inputMode: opt.id })}
                        className={`text-[11px] font-bold py-1.5 px-2 rounded-xl border-2 border-[#4A3F35] transition-all ${
                          home.inputMode === opt.id
                            ? 'bg-[#F5C97B] shadow-[2px_2px_0_rgba(74,63,53,0.9)]'
                            : 'bg-[#FFFDF6] opacity-75'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {home.inputMode === 'bill' ? (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <label>
                          <span className="text-[10px] font-bold text-[#6E5C4A]">
                            Tiền điện/tháng (đ)
                          </span>
                          <input
                            type="number"
                            inputMode="numeric"
                            min="0"
                            value={home.elecBillVnd || ''}
                            onChange={(e) =>
                              updateHome(home.id, {
                                elecBillVnd: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            placeholder="VD: 500000"
                            className="w-full mt-0.5 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-2.5 py-1.5 text-xs outline-none"
                          />
                        </label>
                        <label>
                          <span className="text-[10px] font-bold text-[#6E5C4A]">
                            Giá điện nơi ở (đ/kWh)
                          </span>
                          <input
                            type="number"
                            inputMode="numeric"
                            min="0"
                            value={home.elecUnitPrice || ''}
                            onChange={(e) =>
                              updateHome(home.id, {
                                elecUnitPrice: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            placeholder="VD: 3500"
                            className="w-full mt-0.5 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-2.5 py-1.5 text-xs outline-none"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <label>
                          <span className="text-[10px] font-bold text-[#6E5C4A]">
                            Tiền nước/tháng (đ, tùy chọn)
                          </span>
                          <input
                            type="number"
                            inputMode="numeric"
                            min="0"
                            value={home.waterBillVnd || ''}
                            onChange={(e) =>
                              updateHome(home.id, {
                                waterBillVnd: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            placeholder="VD: 70000"
                            className="w-full mt-0.5 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-2.5 py-1.5 text-xs outline-none"
                          />
                        </label>
                        <label>
                          <span className="text-[10px] font-bold text-[#6E5C4A]">
                            Giá nước nơi ở (đ/m³)
                          </span>
                          <input
                            type="number"
                            inputMode="numeric"
                            min="0"
                            value={home.waterUnitPrice || ''}
                            onChange={(e) =>
                              updateHome(home.id, {
                                waterUnitPrice: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            placeholder="VD: 3500"
                            className="w-full mt-0.5 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-2.5 py-1.5 text-xs outline-none"
                          />
                        </label>
                      </div>

                      {(missingElecPrice || missingWaterPrice) && (
                        <p className="text-[10px] text-[#B05B3A] font-bold">
                          ⚠️ Nhập thêm đơn giá {missingElecPrice ? 'điện' : ''}
                          {missingElecPrice && missingWaterPrice ? ' & ' : ''}
                          {missingWaterPrice ? 'nước' : ''} tại nơi sống để quy đổi chính xác.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <label>
                        <span className="text-[10px] font-bold text-[#6E5C4A]">
                          Điện tiêu thụ (kWh/tháng)
                        </span>
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="1"
                          value={home.kwhPerMonth || ''}
                          onChange={(e) =>
                            updateHome(home.id, {
                              kwhPerMonth: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          placeholder="VD: 250"
                          className="w-full mt-0.5 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-2.5 py-1.5 text-xs outline-none"
                        />
                      </label>
                      <label>
                        <span className="text-[10px] font-bold text-[#6E5C4A]">
                          Nước sạch (m³/tháng, tùy chọn)
                        </span>
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="0.5"
                          value={home.waterM3PerMonth || ''}
                          onChange={(e) =>
                            updateHome(home.id, {
                              waterM3PerMonth: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          placeholder="VD: 15"
                          className="w-full mt-0.5 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-2.5 py-1.5 text-xs outline-none"
                        />
                      </label>
                    </div>
                  )}

                  <div className={`grid gap-2 ${homesDraft.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    <label>
                      <span className="text-[10px] font-bold text-[#6E5C4A]">
                        Số người ở chung (n)
                      </span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min="1"
                        step="1"
                        value={home.members || ''}
                        onChange={(e) =>
                          updateHome(home.id, {
                            members: Math.max(1, Math.round(Number(e.target.value) || 1)),
                          })
                        }
                        placeholder="1"
                        className="w-full mt-0.5 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-2.5 py-1.5 text-xs outline-none"
                      />
                    </label>

                    {homesDraft.length > 1 && (
                      <label>
                        <span className="text-[10px] font-bold text-[#6E5C4A]">
                          Tỷ lệ ngày ở (vd: 5 và 2)
                        </span>
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="0.5"
                          value={home.daysWeight || ''}
                          onChange={(e) =>
                            updateHome(home.id, {
                              daysWeight: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          placeholder="1"
                          className="w-full mt-0.5 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-2.5 py-1.5 text-xs outline-none"
                        />
                      </label>
                    )}
                  </div>

                  <p className="text-[10px] text-[#6E5C4A]">
                    Quy đổi: <b>{resolved.kwhPerMonth.toFixed(1)} kWh</b> ·{' '}
                    <b>{resolved.waterM3PerMonth.toFixed(1)} m³</b>/tháng →{' '}
                    <b>{resolved.dailyKgPerPerson.toFixed(2)} kg CO₂/người/ngày</b>
                  </p>
                </div>
              );
            })}

            <button
              type="button"
              onClick={addHome}
              className="btn-sketch w-full bg-[#D9E8F5] text-xs font-bold py-1.5 flex items-center justify-center gap-1"
            >
              <Plus size={14} /> Thêm nơi ở khác (tự chia theo tỷ lệ ngày ở)
            </button>

            <button
              type="button"
              onClick={handleSaveHomes}
              className="btn-sketch w-full bg-[#A7D58A] font-hand font-bold text-lg py-2"
            >
              Lưu & áp dụng cả tháng (~{utilityPreviewDailyKg.toFixed(2)} kg CO₂/ngày)
            </button>
          </div>
        )}
      </section>

      {/* Meal tracking moved to HealthPage */}
      <section className="card-paper bg-[#FFF9EC] p-3.5 flex items-start gap-2.5 text-xs">
        <UtensilsCrossed size={20} className="text-[#7FB069] shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-[#4A3F35]">
            Mục Ăn uống đã chuyển sang tab Ăn uống & Sức khỏe
          </p>
          <p className="text-[11px] text-[#6E5C4A] mt-0.5 leading-relaxed">
            Ghi bữa ăn bên tab <b>Sức khỏe</b> để theo dõi dinh dưỡng & gợi ý theo BMI — lượng CO₂
            bữa ăn vẫn tự động cộng ngầm vào Ví Xám tại đây!
          </p>
        </div>
      </section>

      {/* History card */}
      <button
        onClick={() => setHistoryOpen(true)}
        className="card-paper w-full p-4 flex items-center justify-between text-left hover:shadow-[4px_5px_0_rgba(74,63,53,0.9)] transition-shadow"
      >
        <div className="flex items-center gap-3">
          <History size={24} className="text-[#B07B3A]" />
          <div>
            <p className="font-hand text-lg font-bold text-[#4A3F35]">Lịch sử 1 năm</p>
            <p className="text-[11px] text-[#8B7B6B]">
              Xem lại 365 ngày & thống kê 12 tháng phát thải
            </p>
          </div>
        </div>
        <ChevronDown size={20} className="-rotate-90 text-[#8B7B6B]" />
      </button>

      {/* AI route suggestion */}
      <section className="card-paper p-4 space-y-3">
        <h2 className="font-hand text-xl font-bold flex items-center gap-2">
          <Sparkles size={20} /> AI Gợi ý lộ trình
        </h2>
        <RouteSuggestion co2Today={profile.co2Today} />
      </section>

      {/* Auto-settle at 00:00 info card */}
      <section className="card-paper p-4 space-y-2.5 bg-[#FFF6E5]">
        <div className="flex items-center justify-between">
          <h2 className="font-hand text-xl font-bold flex items-center gap-2">
            <Clock size={20} className="text-[#B07B3A]" /> Tự động chốt sổ lúc 00:00
          </h2>
          <span className="font-mono text-xs font-bold bg-[#FCE8B8] border-2 border-[#4A3F35] px-2.5 py-1 rounded-full">
            Còn {countdown}
          </span>
        </div>
        <p className="text-xs text-[#6E5C4A] leading-relaxed">
          Hệ thống sẽ tự động khóa sổ khi bước sang <b>00:00</b> ngày mới. Nếu Ví Xám
          hôm nay có ghi nhận và không vượt <b>{DAILY_LIMIT_KG}kg CO₂</b>, bạn sẽ tự
          động nhận <b>+15 Điểm Xanh</b> và cộng <b>+1 Chuỗi ngày</b> (kể cả Chuỗi Đồng
          Hành).
        </p>
        <div
          className={`text-xs rounded-xl border-2 border-[#4A3F35] p-2.5 flex items-start gap-2 ${
            profile.co2Today > DAILY_LIMIT_KG
              ? 'bg-[#F7C4B8]'
              : todayEntries.entries.length === 0
                ? 'bg-[#EFECE6]'
                : 'bg-[#D9F0C5]'
          }`}
        >
          <Info size={15} className="shrink-0 mt-0.5" />
          <span>
            {profile.co2Today > DAILY_LIMIT_KG
              ? 'Dự kiến lúc 00:00: Vượt hạn mức 5,5kg — chuỗi sẽ reset và Quán ăn sẽ bị phạt vào ngày mai!'
              : todayEntries.entries.length === 0
                ? 'Hôm nay Ví Xám chưa có nhật ký nào — hãy ghi nhận ít nhất 1 hoạt động để giữ chuỗi nhé!'
                : 'Dự kiến lúc 00:00: Đạt chuẩn xanh! Sẵn sàng cộng +15 Điểm Xanh & +1 Chuỗi.'}
          </span>
        </div>
        {profile.penaltyActive && (
          <p className="text-xs bg-[#F7C4B8] border-2 border-[#4A3F35] rounded-xl p-2 font-bold text-[#8C2D19]">
            😔 Hôm qua Ví Xám vượt hạn mức nên hôm nay quán đang bị phạt. Giữ xanh hôm nay để gỡ phạt lúc 00:00 nhé!
          </p>
        )}
      </section>

      {/* Toast */}
      {toast && (
        <div className="fixed left-1/2 -translate-x-1/2 bottom-28 z-50 animate-pop-in">
          <div className="card-paper bg-[#FFF9EC] px-4 py-2 text-sm font-hand font-bold max-w-[85vw] text-center">
            {toast}
          </div>
        </div>
      )}

      {/* History modal */}
      {historyOpen && <HistoryModal onClose={() => setHistoryOpen(false)} />}

      {/* Auto-settlement overnight result modal */}
      {settlementNotice && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-6"
          onClick={dismissSettlementNotice}
        >
          <div
            className="card-paper p-6 text-center max-w-xs w-full animate-pop-in bg-[#FFF9EC]"
            onClick={(e) => e.stopPropagation()}
          >
            {settlementNotice.passed ? (
              <>
                <PartyPopper size={48} className="mx-auto text-[#7FB069]" />
                <h3 className="font-hand text-2xl font-bold mt-2">
                  Chốt sổ 00:00 thành công!
                </h3>
                <p className="text-sm mt-1">
                  Ngày {settlementNotice.day}, Ví Xám của bạn chỉ có{' '}
                  <b>{settlementNotice.co2.toFixed(2)}kg CO₂</b> (trong hạn mức 5,5kg).
                </p>
                <div className="mt-3 bg-[#D9F0C5] border-2 border-[#4A3F35] rounded-xl p-2.5 text-xs font-bold space-y-1">
                  <p>🌿 +{settlementNotice.pointsDelta} Điểm Xanh</p>
                  <p>🔥 Chuỗi cá nhân: {settlementNotice.newStreak} ngày</p>
                </div>
              </>
            ) : (
              <>
                <span className="text-5xl">🌫️</span>
                <h3 className="font-hand text-2xl font-bold mt-2">
                  Tổng kết 00:00 hôm qua
                </h3>
                <p className="text-sm mt-1">
                  {settlementNotice.co2 > DAILY_LIMIT_KG
                    ? `Ví Xám ngày ${settlementNotice.day} chạm ${settlementNotice.co2.toFixed(2)}kg CO₂ (vượt 5,5kg). Chuỗi đã reset và quán ăn bị phạt hôm nay!`
                    : `Ngày ${settlementNotice.day} bạn chưa ghi nhận hoạt động nào nên chuỗi tạm reset về 0. Hôm nay cùng bắt đầu lại nhé!`}
                </p>
              </>
            )}
            <button
              onClick={dismissSettlementNotice}
              className="btn-sketch bg-[#F5C97B] font-hand font-bold text-lg px-8 mt-4"
            >
              Đã rõ!
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function TodayLogSection({
  record,
  onDelete,
  onEditUtility,
}: {
  record: DayRecord;
  onDelete: (id: string, kg: number) => void;
  onEditUtility: () => void;
}) {
  return (
    <section className="card-paper p-4">
      <h2 className="font-hand text-xl font-bold mb-2">📝 Nhật ký trong ngày</h2>
      {record.entries.length === 0 ? (
        <p className="text-xs text-[#8B7B6B] text-center py-2">
          Chưa có mục nào — thêm quãng đường, hóa đơn điện nước hoặc bữa ăn (bên Sức khỏe) nhé!
        </p>
      ) : (
        <ul className="space-y-1.5 max-h-56 overflow-y-auto nice-scroll">
          {record.entries.map((e) => (
            <li
              key={e.id}
              className={`text-xs border-2 border-[#4A3F35] rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2 ${
                e.isUtilityBase ? 'bg-[#E8F5DF]' : 'bg-[#FFF3DC]'
              }`}
            >
              <div>
                <p className="font-bold">
                  {e.isUtilityBase
                    ? '🏠'
                    : e.kind === 'travel'
                      ? '🚲'
                      : e.kind === 'meal'
                        ? '🍽️'
                        : '🔌'}{' '}
                  {e.detail}
                </p>
                <p className="text-[10px] text-[#8B7B6B]">
                  {e.label} · {e.co2Kg.toFixed(2)}kg CO2
                  {!e.isUtilityBase &&
                    ` · ${new Date(e.createdAt).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}`}
                </p>
              </div>
              {e.isUtilityBase ? (
                <button
                  onClick={onEditUtility}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FFF9EC] border border-[#4A3F35] shrink-0"
                >
                  Sửa
                </button>
              ) : (
                <button
                  onClick={() => onDelete(e.id, e.co2Kg)}
                  className="text-[#B05B3A] opacity-60 hover:opacity-100 shrink-0"
                  aria-label="Xóa"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type RangeFilter = 7 | 30 | 90 | 'year';

function HistoryModal({ onClose }: { onClose: () => void }) {
  const [filter, setFilter] = useState<RangeFilter>(7);
  const [detailDay, setDetailDay] = useState<DayRecord | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);

  const records = useMemo(
    () => getRange(filter === 'year' ? 365 : filter),
    [filter],
  );
  const monthlyData: MonthSummary[] = useMemo(() => getMonthlySummary(12), []);

  const totals = useMemo(() => {
    const sum = records.reduce((s, r) => s + r.totalCo2, 0);
    const active = records.filter((r) => r.totalCo2 > 0).length || 1;
    return {
      sum,
      avg: sum / active,
      over: records.filter((r) => r.totalCo2 > DAILY_LIMIT_KG).length,
    };
  }, [records]);

  const maxVal = Math.max(DAILY_LIMIT_KG * 1.2, ...records.map((r) => r.totalCo2));
  const monthMaxVal = Math.max(DAILY_LIMIT_KG * 1.2, ...monthlyData.map((m) => m.avgCo2));

  const selectedMonthDays = useMemo(() => {
    if (!selectedMonth) return [];
    return records
      .filter((r) => r.day.startsWith(selectedMonth) && r.totalCo2 > 0)
      .slice()
      .reverse();
  }, [records, selectedMonth]);

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-3">
      <div className="card-paper bg-[#FFF9EC] w-full max-w-md max-h-[85vh] overflow-hidden flex flex-col animate-pop-in">
        <div className="flex items-center justify-between p-3 border-b-2 border-[#4A3F35]">
          <h2 className="font-hand text-xl font-bold flex items-center gap-2">
            <History size={20} /> Lịch sử 1 năm
          </h2>
          <button onClick={onClose} aria-label="Đóng">
            <X size={22} className="text-[#4A3F35]" />
          </button>
        </div>

        <div className="flex gap-1.5 px-3 pt-3">
          {(
            [
              { id: 7, label: '7 ngày' },
              { id: 30, label: '30 ngày' },
              { id: 90, label: '90 ngày' },
              { id: 'year', label: '1 năm' },
            ] as { id: RangeFilter; label: string }[]
          ).map((r) => (
            <button
              key={String(r.id)}
              onClick={() => {
                setFilter(r.id);
                setSelectedMonth(null);
              }}
              className={`flex-1 font-hand text-sm font-bold py-1.5 rounded-full border-2 border-[#4A3F35] transition-all ${
                filter === r.id
                  ? 'bg-[#F5C97B] shadow-[2px_2px_0_rgba(74,63,53,0.9)]'
                  : 'bg-[#FFF3DC] opacity-70'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto nice-scroll p-3 space-y-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border-2 border-[#4A3F35] bg-[#FFF3DC] p-2">
              <p className="font-hand text-lg font-bold">{totals.sum.toFixed(1)}</p>
              <p className="text-[10px] text-[#8B7B6B]">Tổng kg CO2</p>
            </div>
            <div className="rounded-xl border-2 border-[#4A3F35] bg-[#FFF3DC] p-2">
              <p className="font-hand text-lg font-bold">{totals.avg.toFixed(2)}</p>
              <p className="text-[10px] text-[#8B7B6B]">TB kg/ngày</p>
            </div>
            <div className="rounded-xl border-2 border-[#4A3F35] bg-[#FFF3DC] p-2">
              <p className="font-hand text-lg font-bold text-[#E86A5B]">{totals.over}</p>
              <p className="text-[10px] text-[#8B7B6B]">Ngày vượt mức</p>
            </div>
          </div>

          {filter === 'year' ? (
            <>
              <div className="rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] p-3">
                <p className="text-[11px] font-bold text-[#6E5C4A] mb-2">
                  TB kg CO₂/ngày qua 12 tháng (đường ngang = 5,5kg)
                </p>
                <div className="relative h-36 flex items-end gap-1">
                  <div
                    className="absolute left-0 right-0 border-t-2 border-dashed border-[#E86A5B] z-10"
                    style={{ bottom: `${(DAILY_LIMIT_KG / monthMaxVal) * 100}%` }}
                  >
                    <span className="absolute -top-4 right-0 text-[9px] font-bold text-[#E86A5B]">
                      5,5kg
                    </span>
                  </div>
                  {monthlyData.map((m) => {
                    const h = (m.avgCo2 / monthMaxVal) * 100;
                    const over = m.avgCo2 > DAILY_LIMIT_KG;
                    const isSelected = selectedMonth === m.month;
                    return (
                      <button
                        key={m.month}
                        onClick={() => setSelectedMonth(isSelected ? null : m.month)}
                        className="flex-1 min-w-0 flex flex-col justify-end h-full group"
                        title={`${formatMonthLabel(m.month)}: TB ${m.avgCo2.toFixed(2)}kg/ngày (${m.daysLogged} ngày)`}
                      >
                        <div
                          className={`w-full rounded-t transition-all ${
                            isSelected ? 'ring-2 ring-[#4A3F35]' : ''
                          } ${
                            m.daysLogged === 0
                              ? 'bg-[#EFE6D2]'
                              : over
                                ? 'bg-[#E8705B]'
                                : 'bg-[#A7D58A]'
                          }`}
                          style={{ height: `${Math.max(4, h)}%` }}
                        />
                      </button>
                    );
                  })}
                </div>
                <div className="flex justify-between text-[9px] text-[#8B7B6B] mt-1">
                  {monthlyData.map((m) => (
                    <span key={m.month} className="flex-1 text-center">
                      {m.month.slice(5)}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-bold text-[#6E5C4A]">
                  Bấm vào từng tháng để xem chi tiết ngày:
                </p>
                {monthlyData
                  .slice()
                  .reverse()
                  .map((m) => {
                    const isOpen = selectedMonth === m.month;
                    return (
                      <div key={m.month} className="space-y-1">
                        <button
                          onClick={() => setSelectedMonth(isOpen ? null : m.month)}
                          className={`w-full text-left text-xs border-2 border-[#4A3F35] rounded-xl px-2.5 py-2 transition-colors ${
                            isOpen ? 'bg-[#FCE8B8]' : 'bg-[#FFF3DC] hover:bg-[#FCE8B8]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold">
                              {formatMonthLabel(m.month)}{' '}
                              <span className="text-[10px] font-normal text-[#6E5C4A]">
                                ({m.daysLogged} ngày ghi)
                              </span>
                            </span>
                            <span
                              className={`font-hand font-bold ${
                                m.daysLogged === 0
                                  ? 'text-[#8B7B6B]'
                                  : m.avgCo2 > DAILY_LIMIT_KG
                                    ? 'text-[#E86A5B]'
                                    : 'text-[#4A7B3A]'
                              }`}
                            >
                              {m.daysLogged > 0 ? `TB ${m.avgCo2.toFixed(2)} kg/ngày` : 'Chưa có'}
                            </span>
                          </div>
                          {m.utilitySnapshot && m.utilitySnapshot.dailyKgPerPerson > 0 && (
                            <p className="text-[10px] text-[#4A7B3A] mt-0.5">
                              🏠 Nền điện/nước đã chốt: {m.utilitySnapshot.dailyKgPerPerson.toFixed(2)} kg/ngày (
                              {m.utilitySnapshot.kwhPerPersonPerMonth} kWh ·{' '}
                              {m.utilitySnapshot.waterM3PerPersonPerMonth} m³ ·{' '}
                              {formatModesUsed(m.utilitySnapshot.modesUsed)})
                            </p>
                          )}
                        </button>

                        {isOpen && (
                          <div className="pl-2 space-y-1">
                            {selectedMonthDays.length === 0 ? (
                              <p className="text-[11px] text-[#8B7B6B] italic py-1 pl-1">
                                Không có dữ liệu từng ngày trong tháng này.
                              </p>
                            ) : (
                              selectedMonthDays.map((r) => (
                                <button
                                  key={r.day}
                                  onClick={() => setDetailDay(r)}
                                  className="w-full text-left text-[11px] bg-[#FFFDF6] border border-[#4A3F35] rounded-lg px-2.5 py-1.5 flex items-center justify-between hover:bg-[#FCE8B8]"
                                >
                                  <span className="font-bold">
                                    {new Date(r.day + 'T00:00:00').toLocaleDateString('vi-VN', {
                                      day: '2-digit',
                                      month: '2-digit',
                                      year: 'numeric',
                                    })}
                                    {r.day === today() && ' (hôm nay)'}
                                  </span>
                                  <span
                                    className={`font-bold ${
                                      r.totalCo2 > DAILY_LIMIT_KG ? 'text-[#E86A5B]' : 'text-[#4A7B3A]'
                                    }`}
                                  >
                                    {r.totalCo2.toFixed(2)} kg {r.totalCo2 > DAILY_LIMIT_KG ? '⚠️' : ''}
                                  </span>
                                </button>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </>
          ) : (
            <>
              <div className="rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] p-3">
                <p className="text-[11px] font-bold text-[#6E5C4A] mb-2">
                  Biểu đồ Ví Xám theo ngày (đường ngang = hạn mức 5,5kg)
                </p>
                <div className="relative h-36 flex items-end gap-[2px]">
                  <div
                    className="absolute left-0 right-0 border-t-2 border-dashed border-[#E86A5B] z-10"
                    style={{ bottom: `${(DAILY_LIMIT_KG / maxVal) * 100}%` }}
                  >
                    <span className="absolute -top-4 right-0 text-[9px] font-bold text-[#E86A5B]">
                      5,5kg
                    </span>
                  </div>
                  {records.map((r) => {
                    const h = (r.totalCo2 / maxVal) * 100;
                    const over = r.totalCo2 > DAILY_LIMIT_KG;
                    return (
                      <button
                        key={r.day}
                        onClick={() => setDetailDay(r)}
                        className="flex-1 min-w-0 flex flex-col justify-end h-full group"
                        title={`${r.day}: ${r.totalCo2.toFixed(2)}kg`}
                      >
                        <div
                          className={`w-full rounded-t transition-all group-hover:opacity-80 ${
                            r.totalCo2 === 0
                              ? 'bg-[#EFE6D2]'
                              : over
                                ? r.totalCo2 > DAILY_LIMIT_KG * 1.3
                                  ? 'bg-[#E8705B]'
                                  : 'bg-[#F5A05B]'
                                : 'bg-[#A7D58A]'
                          }`}
                          style={{ height: `${Math.max(3, h)}%` }}
                        />
                      </button>
                    );
                  })}
                </div>
                <div className="flex justify-between text-[9px] text-[#8B7B6B] mt-1">
                  <span>{records[0]?.day.slice(5)}</span>
                  <span>{records[records.length - 1]?.day.slice(5)}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-bold text-[#6E5C4A]">
                  Bấm vào từng ngày để xem chi tiết:
                </p>
                {records
                  .slice()
                  .reverse()
                  .filter((r) => r.totalCo2 > 0)
                  .slice(0, 30)
                  .map((r) => (
                    <button
                      key={r.day}
                      onClick={() => setDetailDay(r)}
                      className="w-full text-left text-xs bg-[#FFF3DC] border-2 border-[#4A3F35] rounded-xl px-2.5 py-2 flex items-center justify-between hover:bg-[#FCE8B8] transition-colors"
                    >
                      <span className="font-bold">
                        {new Date(r.day + 'T00:00:00').toLocaleDateString('vi-VN', {
                          day: '2-digit',
                          month: '2-digit',
                        })}
                        {r.day === today() && ' (hôm nay)'}
                      </span>
                      <span className="flex items-center gap-2">
                        <span
                          className={`font-hand font-bold ${
                            r.totalCo2 > DAILY_LIMIT_KG ? 'text-[#E86A5B]' : 'text-[#4A7B3A]'
                          }`}
                        >
                          {r.totalCo2.toFixed(2)} kg
                        </span>
                        {r.totalCo2 > DAILY_LIMIT_KG && <span>⚠️</span>}
                      </span>
                    </button>
                  ))}
              </div>
            </>
          )}
        </div>
      </div>

      {detailDay && (
        <div
          className="fixed inset-0 z-[60] bg-black/40 flex items-center justify-center p-4"
          onClick={() => setDetailDay(null)}
        >
          <div
            className="card-paper bg-[#FFF9EC] w-full max-w-sm max-h-[70vh] overflow-y-auto nice-scroll p-4 animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-hand text-xl font-bold">
                Ngày{' '}
                {new Date(detailDay.day + 'T00:00:00').toLocaleDateString('vi-VN', {
                  weekday: 'long',
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                })}
              </h3>
              <button onClick={() => setDetailDay(null)} aria-label="Đóng">
                <X size={20} />
              </button>
            </div>
            <p className="text-sm font-bold mb-3">
              Tổng Ví Xám: {detailDay.totalCo2.toFixed(2)} kg CO2{' '}
              {detailDay.totalCo2 > DAILY_LIMIT_KG ? (
                <span className="text-[#E86A5B]">⚠️ Vượt hạn mức</span>
              ) : (
                <span className="text-[#4A7B3A]">✓ Đạt chuẩn xanh</span>
              )}
            </p>
            <DayDetailList record={detailDay} />
          </div>
        </div>
      )}
    </div>
  );
}

function DayDetailList({ record }: { record: DayRecord }) {
  const transport: Record<string, number> = {};
  const food: Record<string, number> = {};
  const power: Record<string, number> = {};
  const utilityBases = record.entries.filter((e) => e.isUtilityBase);

  for (const e of record.entries) {
    if (e.isUtilityBase) continue;
    const amount =
      typeof e.qty === 'number'
        ? e.qty
        : Number(e.label.split('·')[0].replace(/[^\d.]/g, '')) || 0;
    if (e.kind === 'travel') transport[e.detail] = (transport[e.detail] ?? 0) + amount;
    else if (e.kind === 'meal') food[e.detail] = (food[e.detail] ?? 0) + amount;
    else power[e.detail] = (power[e.detail] ?? 0) + amount;
  }

  return (
    <div className="space-y-2 text-xs">
      {utilityBases.length > 0 && (
        <div>
          <p className="font-bold text-[#6E5C4A] mb-1">🏠 Nền điện & nước:</p>
          <ul className="space-y-0.5 pl-2">
            {utilityBases.map((u) => (
              <li key={u.id}>
                - {u.detail}: {u.co2Kg.toFixed(2)} kg CO₂/ngày
              </li>
            ))}
          </ul>
        </div>
      )}
      {Object.keys(transport).length > 0 && (
        <div>
          <p className="font-bold text-[#6E5C4A] mb-1">🚲 Đã đi:</p>
          <ul className="space-y-0.5 pl-2">
            {Object.entries(transport).map(([k, v]) => (
              <li key={k}>
                - {k}: {v.toFixed(1)} km
              </li>
            ))}
          </ul>
        </div>
      )}
      {Object.keys(food).length > 0 && (
        <div>
          <p className="font-bold text-[#6E5C4A] mb-1">🍽️ Đã ăn:</p>
          <ul className="space-y-0.5 pl-2">
            {Object.entries(food).map(([k, v]) => (
              <li key={k}>
                - {k}: {v.toFixed(1)} lạng
              </li>
            ))}
          </ul>
        </div>
      )}
      {Object.keys(power).length > 0 && (
        <div>
          <p className="font-bold text-[#6E5C4A] mb-1">🔌 Điện đã dùng:</p>
          <ul className="space-y-0.5 pl-2">
            {Object.entries(power).map(([k, v]) => (
              <li key={k}>
                - {k}: {v.toFixed(1)} giờ
              </li>
            ))}
          </ul>
        </div>
      )}
      {record.entries.length === 0 && (
        <p className="text-[#8B7B6B] italic">Không có dữ liệu chi tiết ngày này.</p>
      )}
    </div>
  );
}

function RouteSuggestion({ co2Today }: { co2Today: number }) {
  const motorbike = TRANSPORT_BY_ID['motorbike'];
  const ebus = TRANSPORT_BY_ID['ebus'];

  const distanceKm = 6;
  const motorCo2 = (distanceKm * motorbike.gramsPerKm) / 1000;
  const ebusCo2 = (distanceKm * ebus.gramsPerKm) / 1000;

  const motorMin = distanceKm * 4.5;
  const ebusMin = distanceKm * 6 + 8;
  const bikeShortMin = 3 * 4.8;

  const gasFuelCost = distanceKm * 3200;
  const ebusCost = distanceKm * 1500;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl border-2 border-[#4A3F35] bg-[#FCE8B8] p-2.5">
          <p className="font-bold">🏍️ Xe máy xăng ({distanceKm}km)</p>
          <p>⏱ ~{motorMin.toFixed(0)} phút</p>
          <p>💸 ~{gasFuelCost.toLocaleString('vi')}đ xăng</p>
          <p>💨 {motorCo2.toFixed(2)}kg CO2</p>
          <p className="font-bold text-[#B05B3A]">⏰ Kịp giờ: 85%</p>
        </div>
        <div className="rounded-xl border-2 border-[#4A3F35] bg-[#D9F0C5] p-2.5">
          <p className="font-bold">🚎 Buýt điện ({distanceKm}km)</p>
          <p>⏱ ~{ebusMin.toFixed(0)} phút (chờ xe)</p>
          <p>💸 ~{ebusCost.toLocaleString('vi')}đ vé</p>
          <p>💨 {ebusCo2.toFixed(2)}kg CO2</p>
          <p className="font-bold text-[#4A7B3A]">⏰ Kịp giờ: 70%</p>
        </div>
      </div>
      <p className="text-xs leading-relaxed">
        Chuyển sang <b>buýt điện</b> cho chặng này bạn tiết kiệm{' '}
        <b>{(motorCo2 - ebusCo2).toFixed(2)}kg CO2</b> và{' '}
        <b>{(gasFuelCost - ebusCost).toLocaleString('vi')}đ</b>, nhưng chậm hơn
        khoảng <b>{(ebusMin - motorMin).toFixed(0)} phút</b> — nhớ xuất phát sớm
        nhé!
      </p>
      <p className="text-xs leading-relaxed">
        Nếu quãng đường ngắn dưới 3km, <b>xe đạp</b> chỉ tốn ~{bikeShortMin.toFixed(0)}{' '}
        phút/3km, 0đ tiền xe, 0kg CO2, còn rèn sức khỏe nữa!
      </p>
      {co2Today > SOFT_LIMIT_KG && (
        <p className="text-xs bg-[#FCE8B8] border-2 border-[#4A3F35] rounded-xl p-2">
          💡 Mẹo nhẹ nhàng: hôm nay Ví Xám hơi nặng rồi, các điểm đến gần đây
          thử đi bộ hoặc xe đạp để lì xì cho Trái Đất một hơi thở nhé!
        </p>
      )}
    </div>
  );
}
