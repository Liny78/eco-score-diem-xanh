import { useState, useEffect, useMemo } from 'react';
import { HeartPulse, Gauge, Activity, Trash2, Link2, Scale } from 'lucide-react';
import { MET_ACTIVITIES } from '@/data/constants';
import { today } from '@/lib/supabase';
import {
  getBodyMetrics,
  saveBodyMetrics,
  getHealthLogs,
  addHealthLog,
  removeHealthLog,
  type LocalHealthLog,
} from '@/lib/playerProfile';

export default function HealthPage() {
  const initialBody = useMemo(() => getBodyMetrics(), []);
  const [height, setHeight] = useState(String(initialBody.heightCm));
  const [weight, setWeight] = useState(String(initialBody.weightKg));
  const [activityId, setActivityId] = useState(MET_ACTIVITIES[2].id);
  const [hours, setHours] = useState('0.5');
  const [heartRate, setHeartRate] = useState('');
  const [systolic, setSystolic] = useState('');
  const [diastolic, setDiastolic] = useState('');
  const [logs, setLogs] = useState<LocalHealthLog[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  useEffect(() => {
    setLogs(getHealthLogs());
  }, []);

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
    if (calories <= 0 || w <= 0) {
      flash('Hãy nhập cân nặng và thời gian hợp lệ nhé!');
      return;
    }
    saveBodyMetrics({ heightCm: parseFloat(height) || 165, weightKg: w });
    const next = addHealthLog({
      activity: act.label,
      hours: parseFloat(hours),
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
    const hr = parseInt(heartRate);
    const sys = parseInt(systolic);
    const dia = parseInt(diastolic);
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

  const todayPrefix = today();
  const todayCalories = logs
    .filter((l) => l.createdAt.startsWith(todayPrefix))
    .reduce((s, l) => s + (l.calories || 0), 0);

  return (
    <div className="px-4 pt-6 space-y-5">
      <header className="text-center">
        <h1 className="font-hand text-3xl font-bold text-[#4A3F35]">
          💚 Sức khỏe của bạn
        </h1>
        <p className="text-sm text-[#8B7B6B] mt-1">
          Tự động tính & đồng bộ calo khi bạn đi bộ / đạp xe ở Ví Xám!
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
