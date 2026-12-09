import { useEffect, useMemo, useState } from 'react';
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
  Info,
} from 'lucide-react';
import { useEco } from '@/context/EcoContext';
import { today } from '@/lib/supabase';
import {
  TRANSPORT_MODES,
  TRANSPORT_BY_ID,
  FOOD_ITEMS,
  APPLIANCES,
  DAILY_LIMIT_KG,
  SOFT_LIMIT_KG,
} from '@/data/constants';
import {
  addEntry,
  removeEntry,
  getDay,
  seedSampleHistory,
  getRange,
  type DayRecord,
} from '@/lib/history';

type Unit = 'lang' | 'gram';

export default function WalletPage() {
  const { profile, account, addCo2, settlementNotice, dismissSettlementNotice } = useEco();
  const [selectedMode, setSelectedMode] = useState(TRANSPORT_MODES[0].id);
  const [km, setKm] = useState('');
  const [selectedFood, setSelectedFood] = useState(FOOD_ITEMS[0].id);
  const [foodQty, setFoodQty] = useState('');
  const [foodUnit, setFoodUnit] = useState<Unit>('lang');
  const [selectedAppliance, setSelectedAppliance] = useState(APPLIANCES[0].id);
  const [hours, setHours] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [todayEntries, setTodayEntries] = useState<DayRecord>(() => getDay(today()));
  const [historyOpen, setHistoryOpen] = useState(false);
  const [nowTs, setNowTs] = useState(Date.now());

  useEffect(() => {
    seedSampleHistory();
    setTodayEntries(getDay(today()));
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const pct = Math.min(100, (profile.co2Today / DAILY_LIMIT_KG) * 100);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const selectedFoodItem = FOOD_ITEMS.find((f) => f.id === selectedFood)!;
  const selectedApplianceItem = APPLIANCES.find((a) => a.id === selectedAppliance)!;

  const foodCo2Preview = useMemo(() => {
    const q = parseFloat(foodQty) || 0;
    const grams = foodUnit === 'lang' ? q * 100 : q;
    return (grams / 100) * selectedFoodItem.kgPerLang;
  }, [foodQty, foodUnit, selectedFoodItem]);

  const powerCo2Preview = useMemo(() => {
    const h = parseFloat(hours) || 0;
    return h * selectedApplianceItem.kgPerHour;
  }, [hours, selectedApplianceItem]);

  const addTravel = async () => {
    const kmNum = parseFloat(km);
    if (!kmNum || kmNum <= 0) {
      flash('Hãy nhập số km hợp lệ nhé!');
      return;
    }
    const mode = TRANSPORT_BY_ID[selectedMode];
    const kg = (kmNum * mode.gramsPerKm) / 1000;
    await addCo2(kg);
    setTodayEntries(
      addEntry(today(), {
        kind: 'travel',
        label: `${kmNum}km`,
        detail: mode.label,
        co2Kg: kg,
      }),
    );
    setKm('');
    flash(
      kg === 0
        ? `Tuyệt vời! ${kmNum}km ${mode.label} không xả tí CO2 nào 🌱`
        : `+${kg.toFixed(2)}kg CO2 vào Ví Xám từ ${mode.label}`,
    );
  };

  const addFood = async () => {
    const q = parseFloat(foodQty);
    if (!q || q <= 0) {
      flash('Hãy nhập khối lượng hợp lệ nhé!');
      return;
    }
    const grams = foodUnit === 'lang' ? q * 100 : q;
    const kg = (grams / 100) * selectedFoodItem.kgPerLang;
    await addCo2(kg);
    setTodayEntries(
      addEntry(today(), {
        kind: 'meal',
        label: foodUnit === 'lang' ? `${q} lạng` : `${q}g`,
        detail: selectedFoodItem.label,
        co2Kg: kg,
      }),
    );
    setFoodQty('');
    flash(`${selectedFoodItem.emoji} ${selectedFoodItem.label}: +${kg.toFixed(2)}kg CO2`);
  };

  const addPower = async () => {
    const h = parseFloat(hours);
    if (!h || h <= 0) {
      flash('Hãy nhập số giờ hợp lệ nhé!');
      return;
    }
    const kg = h * selectedApplianceItem.kgPerHour;
    await addCo2(kg);
    setTodayEntries(
      addEntry(today(), {
        kind: 'power',
        label: `${h} giờ`,
        detail: selectedApplianceItem.label,
        co2Kg: kg,
      }),
    );
    setHours('');
    flash(`${selectedApplianceItem.emoji} ${selectedApplianceItem.label}: +${kg.toFixed(2)}kg CO2`);
  };

  const deleteEntry = async (entryId: string, co2Kg: number) => {
    await addCo2(-co2Kg);
    setTodayEntries(removeEntry(today(), entryId));
    flash('Đã xóa mục nhập sai');
  };

  // Đếm ngược tới 00:00 tự động chốt sổ
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  const msLeft = Math.max(0, midnight.getTime() - nowTs);
  const hrsLeft = Math.floor(msLeft / 3600000);
  const minLeft = Math.floor((msLeft % 3600000) / 60000);
  const secLeft = Math.floor((msLeft % 60000) / 1000);
  const countdown = `${String(hrsLeft).padStart(2, '0')}:${String(minLeft).padStart(2, '0')}:${String(secLeft).padStart(2, '0')}`;

  return (
    <div className="px-4 pt-6 space-y-5">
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
      <TodayLogSection record={todayEntries} onDelete={deleteEntry} />

      {/* Travel input */}
      <section className="card-paper p-4 space-y-3">
        <h2 className="font-hand text-xl font-bold flex items-center gap-2">
          <Bike size={20} /> Quãng đường hôm nay
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {TRANSPORT_MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => setSelectedMode(m.id)}
              className={`text-left text-xs px-2.5 py-2 rounded-xl border-2 border-[#4A3F35] transition-all ${
                selectedMode === m.id
                  ? 'bg-[#A7D58A] shadow-[2px_3px_0_rgba(74,63,53,0.9)]'
                  : 'bg-[#FFF3DC] opacity-75 hover:opacity-100'
              }`}
            >
              <span className="mr-1">{m.emoji}</span>
              {m.label}
              <span className="block text-[10px] font-bold text-[#6E5C4A]">
                {m.gramsPerKm}g CO2/km
              </span>
            </button>
          ))}import { useEffect, useMemo, useState } from 'react';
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
  Info,
} from 'lucide-react';
import { useEco } from '@/context/EcoContext';
import { today } from '@/lib/supabase';
import {
  TRANSPORT_MODES,
  TRANSPORT_BY_ID,
  FOOD_ITEMS,
  APPLIANCES,
  DAILY_LIMIT_KG,
  SOFT_LIMIT_KG,
} from '@/data/constants';
import {
  addEntry,
  removeEntry,
  getDay,
  seedSampleHistory,
  getRange,
  type DayRecord,
} from '@/lib/history';
import {
  getBodyMetrics,
  estimateActiveTravelCalories,
  syncTravelCaloriesToHealth,
  removeSyncedHealthLogByWalletEntry,
} from '@/lib/playerProfile';

type Unit = 'lang' | 'gram';

export default function WalletPage() {
  const { profile, account, addCo2, settlementNotice, dismissSettlementNotice } = useEco();
  const [selectedMode, setSelectedMode] = useState(TRANSPORT_MODES[0].id);
  const [km, setKm] = useState('');
  const [travelMinutes, setTravelMinutes] = useState('');
  const [selectedFood, setSelectedFood] = useState(FOOD_ITEMS[0].id);
  const [foodQty, setFoodQty] = useState('');
  const [foodUnit, setFoodUnit] = useState<Unit>('lang');
  const [selectedAppliance, setSelectedAppliance] = useState(APPLIANCES[0].id);
  const [hours, setHours] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [todayEntries, setTodayEntries] = useState<DayRecord>(() => getDay(today()));
  const [historyOpen, setHistoryOpen] = useState(false);
  const [nowTs, setNowTs] = useState(Date.now());

  useEffect(() => {
    seedSampleHistory();
    setTodayEntries(getDay(today()));
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const pct = Math.min(100, (profile.co2Today / DAILY_LIMIT_KG) * 100);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const selectedTransportMode = TRANSPORT_BY_ID[selectedMode];
  const isActiveTransport = selectedTransportMode.gramsPerKm === 0;

  const travelCaloriePreview = useMemo(() => {
    if (!isActiveTransport) return null;
    const kmNum = parseFloat(km) || 0;
    if (kmNum <= 0) return null;
    const minNum = parseFloat(travelMinutes) || 0;
    const weightKg = getBodyMetrics().weightKg;
    return {
      ...estimateActiveTravelCalories(kmNum, minNum > 0 ? minNum : undefined, weightKg),
      weightKg,
    };
  }, [isActiveTransport, km, travelMinutes]);

  const selectedFoodItem = FOOD_ITEMS.find((f) => f.id === selectedFood)!;
  const selectedApplianceItem = APPLIANCES.find((a) => a.id === selectedAppliance)!;

  const foodCo2Preview = useMemo(() => {
    const q = parseFloat(foodQty) || 0;
    const grams = foodUnit === 'lang' ? q * 100 : q;
    return (grams / 100) * selectedFoodItem.kgPerLang;
  }, [foodQty, foodUnit, selectedFoodItem]);

  const powerCo2Preview = useMemo(() => {
    const h = parseFloat(hours) || 0;
    return h * selectedApplianceItem.kgPerHour;
  }, [hours, selectedApplianceItem]);

  const addTravel = async () => {
    const kmNum = parseFloat(km);
    if (!kmNum || kmNum <= 0) {
      flash('Hãy nhập số km hợp lệ nhé!');
      return;
    }
    const minNum = parseFloat(travelMinutes);
    const hasValidMin = Number.isFinite(minNum) && minNum > 0;
    const mode = TRANSPORT_BY_ID[selectedMode];
    const kg = (kmNum * mode.gramsPerKm) / 1000;

    await addCo2(kg);
    const updatedDay = addEntry(today(), {
      kind: 'travel',
      label: hasValidMin ? `${kmNum}km · ${minNum} phút` : `${kmNum}km`,
      detail: mode.label,
      co2Kg: kg,
    });
    setTodayEntries(updatedDay);

    if (mode.gramsPerKm === 0) {
      const latestEntryId = updatedDay.entries[0]?.id;
      const synced = syncTravelCaloriesToHealth({
        distanceKm: kmNum,
        durationMinutes: hasValidMin ? minNum : undefined,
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
    flash(`+${kg.toFixed(2)}kg CO2 vào Ví Xám từ ${mode.label}`);
  };

  const addFood = async () => {
    const q = parseFloat(foodQty);
    if (!q || q <= 0) {
      flash('Hãy nhập khối lượng hợp lệ nhé!');
      return;
    }
    const grams = foodUnit === 'lang' ? q * 100 : q;
    const kg = (grams / 100) * selectedFoodItem.kgPerLang;
    await addCo2(kg);
    setTodayEntries(
      addEntry(today(), {
        kind: 'meal',
        label: foodUnit === 'lang' ? `${q} lạng` : `${q}g`,
        detail: selectedFoodItem.label,
        co2Kg: kg,
      }),
    );
    setFoodQty('');
    flash(`${selectedFoodItem.emoji} ${selectedFoodItem.label}: +${kg.toFixed(2)}kg CO2`);
  };

  const addPower = async () => {
    const h = parseFloat(hours);
    if (!h || h <= 0) {
      flash('Hãy nhập số giờ hợp lệ nhé!');
      return;
    }
    const kg = h * selectedApplianceItem.kgPerHour;
    await addCo2(kg);
    setTodayEntries(
      addEntry(today(), {
        kind: 'power',
        label: `${h} giờ`,
        detail: selectedApplianceItem.label,
        co2Kg: kg,
      }),
    );
    setHours('');
    flash(`${selectedApplianceItem.emoji} ${selectedApplianceItem.label}: +${kg.toFixed(2)}kg CO2`);
  };

  const deleteEntry = async (entryId: string, co2Kg: number) => {
    await addCo2(-co2Kg);
    setTodayEntries(removeEntry(today(), entryId));
    removeSyncedHealthLogByWalletEntry(entryId);
    flash('Đã xóa mục nhập sai');
  };

  // Đếm ngược tới 00:00 tự động chốt sổ
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  const msLeft = Math.max(0, midnight.getTime() - nowTs);
  const hrsLeft = Math.floor(msLeft / 3600000);
  const minLeft = Math.floor((msLeft % 3600000) / 60000);
  const secLeft = Math.floor((msLeft % 60000) / 1000);
  const countdown = `${String(hrsLeft).padStart(2, '0')}:${String(minLeft).padStart(2, '0')}:${String(secLeft).padStart(2, '0')}`;

  return (
    <div className="px-4 pt-6 space-y-5">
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
      <TodayLogSection record={todayEntries} onDelete={deleteEntry} />

      {/* Travel input */}
      <section className="card-paper p-4 space-y-3">
        <h2 className="font-hand text-xl font-bold flex items-center gap-2">
          <Bike size={20} /> Quãng đường hôm nay
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {TRANSPORT_MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => setSelectedMode(m.id)}
              className={`text-left text-xs px-2.5 py-2 rounded-xl border-2 border-[#4A3F35] transition-all ${
                selectedMode === m.id
                  ? 'bg-[#A7D58A] shadow-[2px_3px_0_rgba(74,63,53,0.9)]'
                  : 'bg-[#FFF3DC] opacity-75 hover:opacity-100'
              }`}
            >
              <span className="mr-1">{m.emoji}</span>
              {m.label}
              <span className="block text-[10px] font-bold text-[#6E5C4A]">
                {m.gramsPerKm}g CO2/km
              </span>
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.1"
            value={km}
            onChange={(e) => setKm(e.target.value)}
            placeholder="Số km..."
            className="w-28 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-3 py-2 text-sm outline-none focus:shadow-[2px_3px_0_rgba(74,63,53,0.9)] transition-shadow"
          />
          <input
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            value={travelMinutes}
            onChange={(e) => setTravelMinutes(e.target.value)}
            placeholder="Thời gian (phút)"
            className="flex-1 min-w-0 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-3 py-2 text-sm outline-none focus:shadow-[2px_3px_0_rgba(74,63,53,0.9)] transition-shadow"
          />
          <button
            onClick={addTravel}
            className="btn-sketch bg-[#F5C97B] font-hand font-bold text-base px-4 shrink-0"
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
      </section>

      {/* Food input */}
      <section className="card-paper p-4 space-y-3">
        <h2 className="font-hand text-xl font-bold flex items-center gap-2">
          <UtensilsCrossed size={20} /> Ăn uống hôm nay
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {FOOD_ITEMS.map((f) => (
            <button
              key={f.id}
              onClick={() => setSelectedFood(f.id)}
              className={`text-left text-xs px-2.5 py-2 rounded-xl border-2 border-[#4A3F35] transition-all ${
                selectedFood === f.id
                  ? 'bg-[#A7D58A] shadow-[2px_3px_0_rgba(74,63,53,0.9)]'
                  : 'bg-[#FFF3DC] opacity-75 hover:opacity-100'
              }`}
            >
              <span className="mr-1">{f.emoji}</span>
              {f.label}
              <span className="block text-[10px] font-bold text-[#6E5C4A]">
                {f.kgPerLang}kg CO2/lạng
              </span>
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.1"
            value={foodQty}
            onChange={(e) => setFoodQty(e.target.value)}
            placeholder={`Nhập số ${foodUnit === 'lang' ? 'lạng' : 'gram'}...`}
            className="flex-1 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-3 py-2 text-sm outline-none"
          />
          <button
            onClick={() => setFoodUnit((u) => (u === 'lang' ? 'gram' : 'lang'))}
            className="btn-sketch bg-[#D9E8F5] text-xs font-bold px-3 whitespace-nowrap"
          >
            {foodUnit === 'lang' ? 'Lạng (100g)' : 'Gram (g)'}{' '}
            <ChevronDown size={12} className="inline" />
          </button>
        </div>
        <div className="flex gap-2">
          {[1, 2, 3].map((n) => (
            <button
              key={n}
              onClick={() => setFoodQty(String(n))}
              className="btn-sketch flex-1 bg-[#FCE8B8] font-hand font-bold text-sm py-1.5"
            >
              {n} lạng
            </button>
          ))}
          <button
            onClick={addFood}
            className="btn-sketch flex-1 bg-[#F5C97B] font-hand font-bold text-sm py-1.5"
          >
            Thêm
          </button>
        </div>
        {foodCo2Preview > 0 && (
          <p className="text-[11px] text-[#6E5C4A] font-bold text-center">
            = {foodCo2Preview.toFixed(2)} kg CO2
          </p>
        )}
      </section>

      {/* Electricity input */}
      <section className="card-paper p-4 space-y-3">
        <h2 className="font-hand text-xl font-bold flex items-center gap-2">
          <Plug size={20} /> Điện & Điều hòa hôm nay
        </h2>
        <p className="text-[11px] text-[#8B7B6B] -mt-1">
          Hệ số lưới điện Việt Nam: 0,6187 kg CO2/kWh
        </p>
        <div className="grid grid-cols-2 gap-2">
          {APPLIANCES.map((a) => (
            <button
              key={a.id}
              onClick={() => setSelectedAppliance(a.id)}
              className={`text-left text-xs px-2.5 py-2 rounded-xl border-2 border-[#4A3F35] transition-all ${
                selectedAppliance === a.id
                  ? 'bg-[#A7D58A] shadow-[2px_3px_0_rgba(74,63,53,0.9)]'
                  : 'bg-[#FFF3DC] opacity-75 hover:opacity-100'
              }`}
            >
              <span className="mr-1">{a.emoji}</span>
              {a.label}
              <span className="block text-[10px] font-bold text-[#6E5C4A]">
                {a.kgPerHour}kg CO2/giờ
              </span>
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.1"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            placeholder="Nhập số giờ sử dụng..."
            className="flex-1 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-3 py-2 text-sm outline-none"
          />
        </div>
        <div className="flex gap-2">
          {[1, 3, 8].map((n) => (
            <button
              key={n}
              onClick={() => setHours(String(n))}
              className="btn-sketch flex-1 bg-[#D9E8F5] font-hand font-bold text-sm py-1.5"
            >
              {n} giờ
            </button>
          ))}
          <button
            onClick={addPower}
            className="btn-sketch flex-1 bg-[#F5C97B] font-hand font-bold text-sm py-1.5"
          >
            Thêm
          </button>
        </div>
        {powerCo2Preview > 0 && (
          <p className="text-[11px] text-[#6E5C4A] font-bold text-center">
            = {powerCo2Preview.toFixed(2)} kg CO2
          </p>
        )}
      </section>

      {/* History card */}
      <button
        onClick={() => setHistoryOpen(true)}
        className="card-paper w-full p-4 flex items-center justify-between text-left hover:shadow-[4px_5px_0_rgba(74,63,53,0.9)] transition-shadow"
      >
        <div className="flex items-center gap-3">
          <History size={24} className="text-[#B07B3A]" />
          <div>
            <p className="font-hand text-lg font-bold text-[#4A3F35]">Lịch sử 3 tháng</p>
            <p className="text-[11px] text-[#8B7B6B]">
              Xem lại 90 ngày phát thải trong Ví Xám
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
}: {
  record: DayRecord;
  onDelete: (id: string, kg: number) => void;
}) {
  return (
    <section className="card-paper p-4">
      <h2 className="font-hand text-xl font-bold mb-2">📝 Nhật ký trong ngày</h2>
      {record.entries.length === 0 ? (
        <p className="text-xs text-[#8B7B6B] text-center py-2">
          Chưa có mục nào — thêm quãng đường, bữa ăn hoặc điện nhé!
        </p>
      ) : (
        <ul className="space-y-1.5 max-h-56 overflow-y-auto nice-scroll">
          {record.entries.map((e) => (
            <li
              key={e.id}
              className="text-xs bg-[#FFF3DC] border-2 border-[#4A3F35] rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2"
            >
              <div>
                <p className="font-bold">
                  {e.kind === 'travel' ? '🚲' : e.kind === 'meal' ? '🍽️' : '🔌'}{' '}
                  {e.detail}
                </p>
                <p className="text-[10px] text-[#8B7B6B]">
                  {e.label} · {e.co2Kg.toFixed(2)}kg CO2 ·{' '}
                  {new Date(e.createdAt).toLocaleTimeString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
              <button
                onClick={() => onDelete(e.id, e.co2Kg)}
                className="text-[#B05B3A] opacity-60 hover:opacity-100 shrink-0"
                aria-label="Xóa"
              >
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type RangeFilter = 7 | 30 | 90;

function HistoryModal({ onClose }: { onClose: () => void }) {
  const [filter, setFilter] = useState<RangeFilter>(7);
  const [detailDay, setDetailDay] = useState<DayRecord | null>(null);
  const records = useMemo(() => getRange(filter), [filter]);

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

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-3">
      <div className="card-paper bg-[#FFF9EC] w-full max-w-md max-h-[85vh] overflow-hidden flex flex-col animate-pop-in">
        <div className="flex items-center justify-between p-3 border-b-2 border-[#4A3F35]">
          <h2 className="font-hand text-xl font-bold flex items-center gap-2">
            <History size={20} /> Lịch sử 3 tháng
          </h2>
          <button onClick={onClose} aria-label="Đóng">
            <X size={22} className="text-[#4A3F35]" />
          </button>
        </div>

        <div className="flex gap-2 px-3 pt-3">
          {([7, 30, 90] as RangeFilter[]).map((r) => (
            <button
              key={r}
              onClick={() => setFilter(r)}
              className={`flex-1 font-hand text-sm font-bold py-1.5 rounded-full border-2 border-[#4A3F35] transition-all ${
                filter === r
                  ? 'bg-[#F5C97B] shadow-[2px_2px_0_rgba(74,63,53,0.9)]'
                  : 'bg-[#FFF3DC] opacity-70'
              }`}
            >
              {r === 7 ? '7 ngày qua' : r === 30 ? '30 ngày qua' : '3 tháng (90 ngày)'}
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
  for (const e of record.entries) {
    const amount = Number(e.label.split('·')[0].replace(/[^\d.]/g, '')) || 0;
    if (e.kind === 'travel') transport[e.detail] = (transport[e.detail] ?? 0) + amount;
    else if (e.kind === 'meal') food[e.detail] = (food[e.detail] ?? 0) + amount;
    else power[e.detail] = (power[e.detail] ?? 0) + amount;
  }

  return (
    <div className="space-y-2 text-xs">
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
                - {k}: {v.toFixed(0)} lạng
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
  const gascar = TRANSPORT_BY_ID['gascar'];
  const ebus = TRANSPORT_BY_ID['ebus'];

  const distanceKm = 6;
  const gasCo2 = (distanceKm * gascar.gramsPerKm) / 1000;
  const ebusCo2 = (distanceKm * ebus.gramsPerKm) / 1000;

  const gasMin = distanceKm * 4.5;
  const ebusMin = distanceKm * 6 + 8;
  const bikeMin = distanceKm * 4.8;

  const gasFuelCost = distanceKm * 3200;
  const ebusCost = distanceKm * 1500;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl border-2 border-[#4A3F35] bg-[#FCE8B8] p-2.5">
          <p className="font-bold">🏍️ Xe máy xăng ({distanceKm}km)</p>
          <p>⏱ ~{gasMin.toFixed(0)} phút</p>
          <p>💸 ~{gasFuelCost.toLocaleString('vi')}đ xăng</p>
          <p>💨 {gasCo2.toFixed(2)}kg CO2</p>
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
        <b>{(gasCo2 - ebusCo2).toFixed(2)}kg CO2</b> và{' '}
        <b>{(gasFuelCost - ebusCost).toLocaleString('vi')}đ</b>, nhưng chậm hơn
        khoảng <b>{(ebusMin - gasMin).toFixed(0)} phút</b> — nhớ xuất phát sớm
        nhé!
      </p>
      <p className="text-xs leading-relaxed">
        Nếu quãng đường ngắn dưới 3km, <b>xe đạp</b> chỉ tốn ~{bikeMin.toFixed(0)}{' '}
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
