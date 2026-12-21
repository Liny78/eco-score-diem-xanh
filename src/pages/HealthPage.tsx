import { useState, useEffect, useMemo } from 'react';
import {
  HeartPulse,
  Gauge,
  Activity,
  Trash2,
  Link2,
  Scale,
  Utensils,
  Sparkles,
  Leaf,
} from 'lucide-react';
import { FOOD_ITEMS, MET_ACTIVITIES, type FoodItem } from '@/data/constants';
import { today } from '@/lib/supabase';
import { useEco } from '@/context/EcoContext';
import {
  addEntry,
  removeEntry,
  getRange,
  type DayEntry,
  type DayRecord,
} from '@/lib/history';
import {
  getBodyMetrics,
  saveBodyMetrics,
  getHealthLogs,
  addHealthLog,
  removeHealthLog,
  type LocalHealthLog,
} from '@/lib/playerProfile';

function matchFood(entry: DayEntry): FoodItem | undefined {
  return FOOD_ITEMS.find((f) => f.id === entry.foodId || f.label === entry.detail);
}

function getEntryQty(entry: DayEntry): number {
  if (typeof entry.qty === 'number' && Number.isFinite(entry.qty)) return entry.qty;
  return Number(entry.label.replace(/[^\d.]/g, '')) || 0;
}

export default function HealthPage() {
  const { addCo2, account } = useEco();
  const todayStr = today();

  const initialBody = useMemo(() => getBodyMetrics(), []);
  const [height, setHeight] = useState(String(initialBody.heightCm));
  const [weight, setWeight] = useState(String(initialBody.weightKg));
  const [activityId, setActivityId] = useState(MET_ACTIVITIES[2].id);
  const [hours, setHours] = useState('0.5');
  const [heartRate, setHeartRate] = useState('');
  const [systolic, setSystolic] = useState('');
  const [diastolic, setDiastolic] = useState('');
  const [logs, setLogs] = useState<LocalHealthLog[]>([]);

  // Mục Ăn uống & Dinh dưỡng (vẫn cộng ngầm CO2 sang Ví Xám)
  const [foodId, setFoodId] = useState(FOOD_ITEMS[5]?.id ?? FOOD_ITEMS[0].id);
  const [mealLang, setMealLang] = useState('1');
  const [weekRecords, setWeekRecords] = useState<DayRecord[]>(() => getRange(7));

  const [toast, setToast] = useState<string | null>(null);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  useEffect(() => {
    setLogs(getHealthLogs());
  }, []);

  useEffect(() => {
    setWeekRecords(getRange(7));
  }, [account.uid]);

  const handleSaveBody = () => {
    const h = parseFloat(height);
    const w = parseFloat(weight);
    if (!h || h <= 0 || !w || w <= 0) {
      flash('Hãy nhập chiều cao và cân nặng hợp lệ nhé!');
      return;
    }
    const saved = saveBodyMetrics({ heightCm: h, weightKg: w });
    setHeight(String(saved.heightCm));
    setWeight(String(saved.weightKg));
    flash(`📏 Đã lưu chỉ số: ${saved.heightCm}cm · ${saved.weightKg}kg`);
  };

  const bmiInfo = useMemo(() => {
    const h = parseFloat(height) || 0;
    const w = parseFloat(weight) || 0;
    if (h <= 0 || w <= 0) return { value: 0, label: 'Chưa có' };
    const hm = h / 100;
    const bmi = w / (hm * hm);
    if (bmi < 18.5) return { value: bmi, label: 'Thiếu cân' };
    if (bmi < 23) return { value: bmi, label: 'Cân đối' };
    if (bmi < 25) return { value: bmi, label: 'Thừa cân nhẹ' };
    return { value: bmi, label: 'Thừa cân' };
  }, [height, weight]);

  const selectedFood = useMemo(
    () => FOOD_ITEMS.find((f) => f.id === foodId) ?? FOOD_ITEMS[0],
    [foodId],
  );
  const parsedLang = Math.max(0, parseFloat(mealLang) || 0);
  const previewKcal = selectedFood.kcalPerLang * parsedLang;
  const previewCo2 = Math.round(selectedFood.kgPerLang * parsedLang * 1000) / 1000;

  const handleAddMeal = () => {
    const qty = parseFloat(mealLang);
    if (!Number.isFinite(qty) || qty <= 0) {
      flash('Hãy nhập số lạng hợp lệ nhé!');
      return;
    }
    const co2Kg = Math.round(qty * selectedFood.kgPerLang * 1000) / 1000;
    addEntry(todayStr, {
      kind: 'meal',
      label: `${qty} lạng`,
      detail: selectedFood.label,
      qty,
      foodId: selectedFood.id,
      co2Kg,
    });
    void addCo2(co2Kg);
    setWeekRecords(getRange(7));
    flash(
      `${selectedFood.emoji} Đã ghi ${qty} lạng ${selectedFood.label} (+${(qty * selectedFood.kcalPerLang).toFixed(0)} kcal · +${co2Kg.toFixed(2)} kg CO₂)`,
    );
  };

  const handleRemoveMeal = (entry: DayEntry) => {
    removeEntry(todayStr, entry.id);
    void addCo2(-entry.co2Kg);
    setWeekRecords(getRange(7));
    flash('Đã xóa bữa ăn & cập nhật lại Ví Xám');
  };

  const todayMeals = useMemo(() => {
    const rec = weekRecords.find((r) => r.day === todayStr);
    return (rec?.entries ?? []).filter((e) => e.kind === 'meal');
  }, [weekRecords, todayStr]);

  const todayMealTotals = useMemo(() => {
    let kcal = 0;
    let protein = 0;
    let co2 = 0;
    for (const e of todayMeals) {
      co2 += e.co2Kg || 0;
      const f = matchFood(e);
      if (!f) continue;
      const qty = getEntryQty(e);
      kcal += f.kcalPerLang * qty;
      protein += f.proteinG * qty;
    }
    return { kcal, protein, co2 };
  }, [todayMeals]);

  const nutritionStats = useMemo(() => {
    let daysWithMeals = 0;
    let totalKcal = 0;
    let totalProtein = 0;
    let totalCarb = 0;
    let totalFat = 0;
    let totalFiber = 0;
    let totalFoodCo2 = 0;
    let beefLang = 0;
    let veggieLang = 0;
    let plantProteinLang = 0;
    let carbLang = 0;

    for (const rec of weekRecords) {
      const meals = rec.entries.filter((e) => e.kind === 'meal');
      if (meals.length > 0) daysWithMeals += 1;

      for (const e of meals) {
        totalFoodCo2 += e.co2Kg || 0;
        const f = matchFood(e);
        if (!f) continue;
        const qty = getEntryQty(e);
        totalKcal += f.kcalPerLang * qty;
        totalProtein += f.proteinG * qty;
        totalCarb += f.carbG * qty;
        totalFat += f.fatG * qty;
        totalFiber += f.fiberG * qty;

        if (f.id === 'beef') beefLang += qty;
        if (f.group === 'veggie') veggieLang += qty;
        if (f.group === 'plant_protein') plantProteinLang += qty;
        if (f.group === 'carb') carbLang += qty;
      }
    }

    const denom = Math.max(1, daysWithMeals);
    const avgKcal = totalKcal / denom;
    const avgProtein = totalProtein / denom;
    const avgCarb = totalCarb / denom;
    const avgFat = totalFat / denom;
    const avgFiber = totalFiber / denom;
    const avgFoodCo2 = totalFoodCo2 / denom;

    const weightRef = Math.max(30, parseFloat(weight) || 55);
    const isUnderweight = bmiInfo.value > 0 && bmiInfo.value < 18.5;
    const isSlightlyOver = bmiInfo.value >= 23 && bmiInfo.value < 25;
    const isOver = bmiInfo.value >= 25;
    const proteinTarget = Math.round(weightRef * (isUnderweight ? 1.2 : 1.0));
    const fiberTarget = 25;

    const suggestions: string[] = [];

    if (bmiInfo.value > 0) {
      if (isUnderweight) {
        suggestions.push(
          'BMI đang ở mức thiếu cân: ưu tiên tăng nhẹ năng lượng từ cơm/bún, thêm bữa phụ giàu đạm (trứng, đậu phụ, hạt, cá, thịt gà) và duy trì vận động vừa sức để ăn ngon miệng hơn.',
        );
      } else if (isOver) {
        suggestions.push(
          'BMI đang cao: nên tăng tỷ trọng rau xanh củ quả và đạm nạc ít béo (đậu phụ, cá, gà, trứng), giảm phần tinh bột trắng/món nhiều dầu mỡ và đi bộ đều mỗi ngày.',
        );
      } else if (isSlightlyOver) {
        suggestions.push(
          'BMI hơi vượt ngưỡng cân đối: thêm rau xanh để no lâu hơn, cắt bớt tinh bột thừa và duy trì 20–30 phút đi bộ hoặc đạp xe (vừa tiêu calo vừa giảm CO₂).',
        );
      } else {
        suggestions.push(
          'BMI đang ở mức cân đối: tiếp tục giữ nhịp 3 bữa đều đặn, phối hợp hài hòa rau xanh, tinh bột và luân phiên đạm động vật/thực vật.',
        );
      }
    }

    if (daysWithMeals > 0) {
      if (avgFiber < 15 || veggieLang / denom < 2) {
        suggestions.push(
          `Trong ${daysWithMeals} ngày có ghi nhận gần đây, bạn hơi thiếu rau xanh / chất xơ (tb ~${avgFiber.toFixed(1)}g/ngày). Gợi ý thêm khoảng 2–3 lạng rau củ mỗi ngày.`,
        );
      }
      if (avgProtein < proteinTarget * 0.75) {
        suggestions.push(
          `Lượng đạm đã ghi đang hơi thấp (tb ~${avgProtein.toFixed(0)}g so với mức tham khảo ~${proteinTarget}g/ngày). Bạn có thể bổ sung trứng, cá, thịt gà hoặc đậu phụ.`,
        );
      }
      if (isUnderweight && carbLang / denom < 1.5) {
        suggestions.push(
          'Phần tinh bột (cơm/bún/phở) trong lịch sử ăn đang hơi ít so với mục tiêu tăng cân — cân nhắc tăng thêm khẩu phần tinh bột mỗi bữa.',
        );
      } else if (totalKcal > 500 && totalCarb * 4 > totalKcal * 0.68) {
        suggestions.push(
          'Tỷ trọng tinh bột đang khá cao so với đạm và rau — thử bớt 1 phần cơm và thay bằng rau xanh, đậu phụ hoặc trứng.',
        );
      }
      if (plantProteinLang === 0 && daysWithMeals >= 2) {
        suggestions.push(
          'Chưa thấy bữa nào có đậu phụ / các loại hạt trong 7 ngày qua — thêm 1–2 bữa/tuần giúp đa dạng nguồn đạm và rất nhẹ CO₂.',
        );
      }
      if (beefLang >= 3 || avgFoodCo2 > 3.5) {
        suggestions.push(
          `Lượng CO₂ từ ăn uống đang cao${beefLang >= 3 ? ` (thịt bò: ${beefLang.toFixed(1)} lạng / 7 ngày)` : ''}. Đổi vài bữa sang cá, gà, trứng hoặc đậu phụ sẽ giúp nhẹ Ví Xám đáng kể.`,
        );
      }
    }

    return {
      daysWithMeals,
      avgKcal,
      avgProtein,
      avgCarb,
      avgFat,
      avgFiber,
      avgFoodCo2,
      proteinTarget,
      fiberTarget,
      suggestions,
    };
  }, [weekRecords, bmiInfo, weight]);

  const calcCalories = () => {
    const met = MET_ACTIVITIES.find((a) => a.id === activityId)!.met;
    const w = parseFloat(weight) || 0;
    const h = parseFloat(hours) || 0;
    return met * w * h;
  };

  const handleAddActivity = () => {
    const calories = calcCalories();
    const act = MET_ACTIVITIES.find((a) => a.id === activityId)!;
    const w = parseFloat(weight) || 0;
    const h = parseFloat(hours) || 0;
    if (calories <= 0 || w <= 0 || h <= 0) {
      flash('Hãy nhập cân nặng và thời gian hợp lệ nhé!');
      return;
    }
    saveBodyMetrics({ heightCm: parseFloat(height) || 165, weightKg: w });
    const next = addHealthLog({
      activity: act.label,
      hours: h,
      weightKg: w,
      calories,
      heartRate: null,
      systolic: null,
      diastolic: null,
    });
    setLogs(next);
    flash(`${act.emoji} ${act.label}: tiêu hao ~${calories.toFixed(0)} kcal`);
  };

  const handleSaveVitals = () => {
    const hr = parseInt(heartRate, 10);
    const sys = parseInt(systolic, 10);
    const dia = parseInt(diastolic, 10);
    if (!hr && !sys) {
      flash('Nhập nhịp tim hoặc huyết áp để lưu nha!');
      return;
    }
    const next = addHealthLog({
      activity: 'Nhịp tim & huyết áp',
      hours: 0,
      weightKg: parseFloat(weight) || 55,
      calories: 0,
      heartRate: hr || null,
      systolic: sys || null,
      diastolic: dia || null,
    });
    setLogs(next);
    setHeartRate('');
    setSystolic('');
    setDiastolic('');
    flash('❤️ Đã lưu chỉ số sức khỏe cá nhân');
  };

  const todayCalories = logs
    .filter((l) => l.createdAt.startsWith(todayStr))
    .reduce((s, l) => s + (l.calories || 0), 0);

  return (
    <div className="px-4 pt-6 pb-4 space-y-5">
      <header className="text-center">
        <h1 className="font-hand text-3xl font-bold text-[#4A3F35]">
          💚 Ăn uống & Sức khỏe
        </h1>
        <p className="text-sm text-[#8B7B6B] mt-1">
          Theo dõi dinh dưỡng, BMI & vận động — CO₂ bữa ăn vẫn tự cộng ngầm vào Ví Xám!
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3">
        <div className="card-paper p-3 text-center">
          <Activity size={20} className="mx-auto text-[#7FB069]" />
          <p className="font-hand text-2xl font-bold">{todayCalories.toFixed(0)}</p>
          <p className="text-[11px] text-[#8B7B6B]">kcal tiêu hao hôm nay</p>
        </div>
        <div className="card-paper p-3 text-center">
          <Scale size={20} className="mx-auto text-[#7FB069]" />
          <p className="font-hand text-2xl font-bold">
            {bmiInfo.value > 0 ? bmiInfo.value.toFixed(1) : '--'}
          </p>
          <p className="text-[11px] text-[#8B7B6B]">BMI · {bmiInfo.label}</p>
        </div>
      </section>

      <section className="card-paper p-4 space-y-3">
        <h2 className="font-hand text-xl font-bold flex items-center gap-2">
          <Scale size={20} /> Chỉ số cơ thể của bạn
        </h2>
        <div className="flex gap-2">
          <label className="flex-1">
            <span className="text-[11px] font-bold text-[#6E5C4A]">Chiều cao (cm)</span>
            <input
              type="number"
              inputMode="decimal"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              placeholder="165"
              className="w-full mt-0.5 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-2.5 py-1.5 text-sm outline-none"
            />
          </label>
          <label className="flex-1">
            <span className="text-[11px] font-bold text-[#6E5C4A]">Cân nặng (kg)</span>
            <input
              type="number"
              inputMode="decimal"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="55"
              className="w-full mt-0.5 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-2.5 py-1.5 text-sm outline-none"
            />
          </label>
        </div>
        <button
          onClick={handleSaveBody}
          className="btn-sketch w-full bg-[#D9F0C5] font-hand text-base font-bold py-1.5"
        >
          Lưu chiều cao & cân nặng
        </button>
      </section>

      {/* Mục Ăn uống & Dinh dưỡng (chuyển từ Ví Xám sang) */}
      <section className="card-paper p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-hand text-xl font-bold flex items-center gap-2">
            <Utensils size={20} /> Ăn uống hôm nay
          </h2>
          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-[#E8F5DF] border border-[#4A3F35] font-bold text-[#2F5E24]">
            <Leaf size={10} /> Đồng bộ Ví Xám
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {FOOD_ITEMS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFoodId(f.id)}
              className={`text-left text-xs px-2.5 py-2 rounded-xl border-2 border-[#4A3F35] transition-all ${
                foodId === f.id
                  ? 'bg-[#A7D58A] shadow-[2px_3px_0_rgba(74,63,53,0.9)]'
                  : 'bg-[#FFF3DC] opacity-80 hover:opacity-100'
              }`}
            >
              <span className="mr-1">{f.emoji}</span>
              <span className="font-bold">{f.label}</span>
              <span className="block text-[10px] text-[#6E5C4A] mt-0.5">
                ~{f.kcalPerLang} kcal · {f.proteinG}g đạm · {f.kgPerLang}kg CO₂/lạng
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-end gap-2">
          <label className="flex-1">
            <span className="text-[11px] font-bold text-[#6E5C4A]">
              Khẩu phần (lạng / 100g)
            </span>
            <input
              type="number"
              inputMode="decimal"
              step="0.5"
              min="0"
              value={mealLang}
              onChange={(e) => setMealLang(e.target.value)}
              placeholder="1"
              className="w-full mt-0.5 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-2.5 py-1.5 text-sm outline-none"
            />
          </label>
          <div className="flex gap-1">
            {[0.5, 1, 2, 3].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setMealLang(String(q))}
                className={`px-2 py-1.5 text-xs font-bold rounded-xl border-2 border-[#4A3F35] ${
                  parsedLang === q ? 'bg-[#F5C97B]' : 'bg-[#FFF3DC]'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleAddMeal}
          className="btn-sketch w-full bg-[#A7D58A] font-hand text-lg font-bold py-2"
        >
          Ghi bữa ăn (~{previewKcal.toFixed(0)} kcal)
        </button>
        <p className="text-[10px] text-center text-[#8B7B6B]">
          Tự động cộng ngầm <b>+{previewCo2.toFixed(2)} kg CO₂</b> vào Ví Xám hôm nay.
        </p>

        {/* Bữa ăn đã ghi hôm nay */}
        {todayMeals.length > 0 && (
          <div className="pt-2 border-t border-[#D9C8A9] space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#6E5C4A]">
              <span>Đã ghi hôm nay ({todayMeals.length} món)</span>
              <span>
                ~{todayMealTotals.kcal.toFixed(0)} kcal · {todayMealTotals.protein.toFixed(0)}g đạm ·{' '}
                {todayMealTotals.co2.toFixed(2)} kg CO₂
              </span>
            </div>
            <ul className="space-y-1.5 max-h-48 overflow-y-auto nice-scroll">
              {todayMeals.map((entry) => {
                const food = matchFood(entry);
                const qty = getEntryQty(entry);
                const kcal = food ? food.kcalPerLang * qty : 0;
                return (
                  <li
                    key={entry.id}
                    className="text-xs bg-[#FFF3DC] border-2 border-[#4A3F35] rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="font-bold">
                        {food ? `${food.emoji} ` : ''}
                        {entry.detail} · {entry.label}
                      </p>
                      <p className="text-[10px] text-[#8B7B6B]">
                        {kcal > 0 ? `~${kcal.toFixed(0)} kcal · ` : ''}
                        {entry.co2Kg.toFixed(2)} kg CO₂ ngầm
                      </p>
                    </div>
                    <button
                      onClick={() => handleRemoveMeal(entry)}
                      className="text-[#B05B3A] opacity-60 hover:opacity-100 shrink-0"
                      aria-label="Xóa bữa ăn"
                    >
                      <Trash2 size={15} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      {/* Phân tích & Gợi ý theo BMI + lịch sử 7 ngày */}
      <section className="card-paper bg-[#FFF9EC] p-4 space-y-3">
        <h2 className="font-hand text-xl font-bold flex items-center gap-2">
          <Sparkles size={20} className="text-[#D49B35]" /> Gợi ý theo BMI & 7 ngày qua
        </h2>

        {nutritionStats.daysWithMeals > 0 ? (
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-[#FFF3DC] border-2 border-[#4A3F35] rounded-xl p-2 text-center">
              <p className="font-bold text-[#4A3F35]">
                ~{nutritionStats.avgKcal.toFixed(0)} kcal/ngày
              </p>
              <p className="text-[10px] text-[#8B7B6B]">
                Năng lượng đã ghi ({nutritionStats.daysWithMeals} ngày)
              </p>
            </div>
            <div className="bg-[#FFF3DC] border-2 border-[#4A3F35] rounded-xl p-2 text-center">
              <p className="font-bold text-[#4A3F35]">
                {nutritionStats.avgProtein.toFixed(0)}g / ~{nutritionStats.proteinTarget}g
              </p>
              <p className="text-[10px] text-[#8B7B6B]">Đạm tb/ngày (tham khảo)</p>
            </div>
            <div className="bg-[#FFF3DC] border-2 border-[#4A3F35] rounded-xl p-2 text-center">
              <p className="font-bold text-[#4A3F35]">
                {nutritionStats.avgFiber.toFixed(1)}g / ~{nutritionStats.fiberTarget}g
              </p>
              <p className="text-[10px] text-[#8B7B6B]">Chất xơ tb/ngày</p>
            </div>
            <div className="bg-[#E8F5DF] border-2 border-[#4A3F35] rounded-xl p-2 text-center">
              <p className="font-bold text-[#2F5E24]">
                {nutritionStats.avgFoodCo2.toFixed(2)} kg CO₂/ngày
              </p>
              <p className="text-[10px] text-[#6E5C4A]">
                Tinh bột {nutritionStats.avgCarb.toFixed(0)}g · Béo {nutritionStats.avgFat.toFixed(0)}g
              </p>
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#8B7B6B] bg-[#FFF3DC] border-2 border-[#4A3F35] rounded-xl px-3 py-2">
            Chưa có bữa ăn nào trong 7 ngày gần đây — ghi thử vài bữa ở trên để app phân tích xem
            bạn đang thiếu nhóm chất nào nhé!
          </p>
        )}

        <ul className="space-y-1.5 text-xs text-[#4A3F35] leading-relaxed">
          {nutritionStats.suggestions.map((tip, idx) => (
            <li
              key={idx}
              className="bg-[#FCE8B8]/70 border border-[#D9C8A9] rounded-xl px-2.5 py-2"
            >
              • {tip}
            </li>
          ))}
        </ul>

        <p className="text-[10px] text-[#8B7B6B] leading-snug">
          * Chỉ số BMI, năng lượng và hàm lượng dinh dưỡng mang tính ước tính tham khảo, không thay
          thế tư vấn y tế chuyên môn.
        </p>
      </section>

      <section className="card-paper p-4 space-y-3">
        <h2 className="font-hand text-xl font-bold flex items-center gap-2">
          <Gauge size={20} /> Calo tiêu hao bổ sung (MET)
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {MET_ACTIVITIES.map((a) => (
            <button
              key={a.id}
              onClick={() => setActivityId(a.id)}
              className={`text-left text-xs px-2.5 py-2 rounded-xl border-2 border-[#4A3F35] transition-all ${
                activityId === a.id
                  ? 'bg-[#A7D58A] shadow-[2px_3px_0_rgba(74,63,53,0.9)]'
                  : 'bg-[#FFF3DC] opacity-75 hover:opacity-100'
              }`}
            >
              <span className="mr-1">{a.emoji}</span>
              {a.label}
              <span className="block text-[10px] font-bold">MET {a.met}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <label className="flex-1">
            <span className="text-[11px] font-bold text-[#6E5C4A]">Cân nặng (kg)</span>
            <input
              type="number"
              inputMode="decimal"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="w-full mt-0.5 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-2 py-1.5 text-sm outline-none"
            />
          </label>
          <label className="flex-1">
            <span className="text-[11px] font-bold text-[#6E5C4A]">Số giờ</span>
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className="w-full mt-0.5 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-2 py-1.5 text-sm outline-none"
            />
          </label>
        </div>
        <button
          onClick={handleAddActivity}
          className="btn-sketch w-full bg-[#F5C97B] font-hand text-lg font-bold py-2"
        >
          Tính & lưu: ~{calcCalories().toFixed(0)} kcal
        </button>
      </section>

      <section className="card-paper p-4 space-y-3">
        <h2 className="font-hand text-xl font-bold flex items-center gap-2">
          <HeartPulse size={20} /> Nhịp tim & Huyết áp
        </h2>
        <div className="grid grid-cols-3 gap-2">
          <label>
            <span className="text-[11px] font-bold text-[#6E5C4A]">Tim (bpm)</span>
            <input
              type="number"
              inputMode="numeric"
              value={heartRate}
              onChange={(e) => setHeartRate(e.target.value)}
              placeholder="72"
              className="w-full mt-0.5 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-2 py-1.5 text-sm outline-none"
            />
          </label>
          <label>
            <span className="text-[11px] font-bold text-[#6E5C4A]">Tâm thu</span>
            <input
              type="number"
              inputMode="numeric"
              value={systolic}
              onChange={(e) => setSystolic(e.target.value)}
              placeholder="120"
              className="w-full mt-0.5 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-2 py-1.5 text-sm outline-none"
            />
          </label>
          <label>
            <span className="text-[11px] font-bold text-[#6E5C4A]">Tâm trương</span>
            <input
              type="number"
              inputMode="numeric"
              value={diastolic}
              onChange={(e) => setDiastolic(e.target.value)}
              placeholder="80"
              className="w-full mt-0.5 rounded-xl border-2 border-[#4A3F35] bg-[#FFFDF6] px-2 py-1.5 text-sm outline-none"
            />
          </label>
        </div>
        <button
          onClick={handleSaveVitals}
          className="btn-sketch w-full bg-[#F7C4B8] font-hand text-lg font-bold py-2"
        >
          Lưu chỉ số
        </button>
      </section>

      <section className="card-paper p-4 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-hand text-xl font-bold">📋 Nhật ký sức khỏe riêng tư</h2>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#E8F5DF] border border-[#4A3F35] font-bold text-[#2F5E24]">
            🔒 Lưu trên máy
          </span>
        </div>
        {logs.length === 0 && (
          <p className="text-xs text-[#8B7B6B] text-center py-3">
            Chưa có nhật ký nào — hãy vận động hoặc nhập đi bộ/đạp xe ở Ví Xám nhé!
          </p>
        )}
        <ul className="space-y-1.5 max-h-72 overflow-y-auto nice-scroll">
          {logs.map((log) => (
            <li
              key={log.id}
              className="text-xs bg-[#FFF3DC] border-2 border-[#4A3F35] rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2"
            >
              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="font-bold">{log.activity}</p>
                  {log.syncedFromWallet && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.2 rounded-full bg-[#A7D58A] border border-[#4A3F35] font-bold">
                      <Link2 size={10} /> Từ Ví Xám
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-[#8B7B6B]">
                  {new Date(log.createdAt).toLocaleTimeString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                  {log.calories > 0 && ` · ${log.calories.toFixed(0)} kcal`}
                  {log.heartRate && ` · ❤️ ${log.heartRate} bpm`}
                  {log.systolic && ` · 🩺 ${log.systolic}/${log.diastolic}`}
                </p>
              </div>
              <button
                onClick={() => setLogs(removeHealthLog(log.id))}
                className="text-[#B05B3A] opacity-60 hover:opacity-100 shrink-0"
                aria-label="Xóa"
              >
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      </section>

      {toast && (
        <div className="fixed left-1/2 -translate-x-1/2 bottom-28 z-50 animate-pop-in">
          <div className="card-paper bg-[#FFF9EC] px-4 py-2 text-sm font-hand font-bold max-w-[85vw] text-center">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}
