import { useState } from 'react';
import { Footprints, HeartPulse, Gauge, Activity, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { MET_ACTIVITIES } from '@/data/constants';
import { useEffect } from 'react';

interface HealthLog {
  id: string;
  activity: string;
  hours: number;
  weight_kg: number | null;
  calories: number;
  steps: number;
  heart_rate: number | null;
  systolic: number | null;
  diastolic: number | null;
  created_at: string;
}

export default function HealthPage() {
  const [weight, setWeight] = useState('55');
  const [activityId, setActivityId] = useState(MET_ACTIVITIES[2].id);
  const [hours, setHours] = useState('0.5');
  const [steps, setSteps] = useState(0);
  const [heartRate, setHeartRate] = useState('');
  const [systolic, setSystolic] = useState('');
  const [diastolic, setDiastolic] = useState('');
  const [logs, setLogs] = useState<HealthLog[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  };

  const loadLogs = async () => {
    const { data, error } = await supabase
      .from('health_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);
    if (!error && data) setLogs(data);
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const calcCalories = () => {
    const met = MET_ACTIVITIES.find((a) => a.id === activityId)!.met;
    const w = parseFloat(weight) || 0;
    const h = parseFloat(hours) || 0;
    return met * w * h;
  };

  const addActivity = async () => {
    const calories = calcCalories();
    const act = MET_ACTIVITIES.find((a) => a.id === activityId)!;
    if (calories <= 0) {
      flash('Hãy nhập cân nặng và thời gian hợp lệ nhé!');
      return;
    }
    await supabase.from('health_logs').insert({
      activity: act.label,
      hours: parseFloat(hours),
      weight_kg: parseFloat(weight),
      calories,
      steps: 0,
    });
    await loadLogs();
    flash(`${act.emoji} ${act.label}: tiêu hao ~${calories.toFixed(0)} kcal`);
  };

  const saveSteps = async () => {
    if (steps <= 0) {
      flash('Chưa có bước chân nào để lưu!');
      return;
    }
    // rough: steps -> km (0.7m/step) -> walking MET
    const km = (steps * 0.7) / 1000;
    const calories = 3.5 * (parseFloat(weight) || 55) * ((km / 5) || 0);
    await supabase.from('health_logs').insert({
      activity: 'Bộ đếm bước chân',
      hours: km / 5,
      weight_kg: parseFloat(weight),
      calories,
      steps,
    });
    await loadLogs();
    setSteps(0);
    flash(`👣 Đã lưu ${steps} bước (~${km.toFixed(2)}km, ${calories.toFixed(0)} kcal)`);
  };

  const saveVitals = async () => {
    const hr = parseInt(heartRate);
    const sys = parseInt(systolic);
    const dia = parseInt(diastolic);
    if (!hr && !sys) {
      flash('Nhập nhịp tim hoặc huyết áp để lưu nha!');
      return;
    }
    await supabase.from('health_logs').insert({
      activity: 'Nhịp tim & huyết áp',
      hours: 0,
      weight_kg: parseFloat(weight),
      calories: 0,
      steps: 0,
      heart_rate: hr || null,
      systolic: sys || null,
      diastolic: dia || null,
    });
    await loadLogs();
    setHeartRate('');
    setSystolic('');
    setDiastolic('');
    flash('❤️ Đã lưu chỉ số sức khỏe');
  };

  const totalCalories = logs.reduce((s, l) => s + (l.calories || 0), 0);
  const totalSteps = logs.reduce((s, l) => s + (l.steps || 0), 0);

  return (
    <div className="px-4 pt-6 space-y-5">
      <header className="text-center">
        <h1 className="font-hand text-3xl font-bold text-[#4A3F35]">
          💚 Sức khỏe vi hành vi
        </h1>
        <p className="text-sm text-[#8B7B6B] mt-1">
          Di chuyển xanh cũng là tập thể dục!
        </p>
      </header>

      {/* Summary */}
      <section className="grid grid-cols-2 gap-3">
        <div className="card-paper p-3 text-center">
          <Activity size={20} className="mx-auto text-[#7FB069]" />
          <p className="font-hand text-2xl font-bold">{totalCalories.toFixed(0)}</p>
          <p className="text-[11px] text-[#8B7B6B]">kcal tiêu hao</p>
        </div>
        <div className="card-paper p-3 text-center">
          <Footprints size={20} className="mx-auto text-[#7FB069]" />
          <p className="font-hand text-2xl font-bold">{totalSteps.toLocaleString('vi')}</p>
          <p className="text-[11px] text-[#8B7B6B]">bước chân</p>
        </div>
      </section>

      {/* MET calculator */}
      <section className="card-paper p-4 space-y-3">
        <h2 className="font-hand text-xl font-bold flex items-center gap-2">
          <Gauge size={20} /> Calo tiêu hao (MET)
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
          onClick={addActivity}
          className="btn-sketch w-full bg-[#F5C97B] font-hand text-lg font-bold py-2"
        >
          Tính & lưu: ~{calcCalories().toFixed(0)} kcal
        </button>
      </section>

      {/* Step counter */}
      <section className="card-paper p-4 space-y-3">
        <h2 className="font-hand text-xl font-bold flex items-center gap-2">
          <Footprints size={20} /> Bộ đếm bước chân
        </h2>
        <div className="text-center">
          <p className="font-hand text-5xl font-bold text-[#7FB069] animate-wobble inline-block">
            {steps.toLocaleString('vi')}
          </p>
          <p className="text-xs text-[#8B7B6B]">
            ~{((steps * 0.7) / 1000).toFixed(2)} km
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setSteps((s) => s + 50)}
            className="btn-sketch flex-1 bg-[#D9F0C5] font-hand font-bold py-2"
          >
            +50 bước
          </button>
          <button
            onClick={() => setSteps((s) => s + 500)}
            className="btn-sketch flex-1 bg-[#D9F0C5] font-hand font-bold py-2"
          >
            +500
          </button>
          <button
            onClick={saveSteps}
            className="btn-sketch flex-1 bg-[#F5C97B] font-hand font-bold py-2"
          >
            Lưu
          </button>
        </div>
      </section>

      {/* Vitals */}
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
          onClick={saveVitals}
          className="btn-sketch w-full bg-[#F7C4B8] font-hand text-lg font-bold py-2"
        >
          Lưu chỉ số
        </button>
      </section>

      {/* Log history */}
      <section className="card-paper p-4 space-y-2">
        <h2 className="font-hand text-xl font-bold">📋 Nhật ký sức khỏe</h2>
        {logs.length === 0 && (
          <p className="text-xs text-[#8B7B6B] text-center py-3">
            Chưa có nhật ký nào — hãy vận động đi thôi!
          </p>
        )}
        <ul className="space-y-1.5 max-h-72 overflow-y-auto nice-scroll">
          {logs.map((log) => (
            <li
              key={log.id}
              className="text-xs bg-[#FFF3DC] border-2 border-[#4A3F35] rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2"
            >
              <div>
                <p className="font-bold">{log.activity}</p>
                <p className="text-[10px] text-[#8B7B6B]">
                  {new Date(log.created_at).toLocaleTimeString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                  {log.calories > 0 && ` · ${log.calories.toFixed(0)} kcal`}
                  {log.steps > 0 && ` · ${log.steps.toLocaleString('vi')} bước`}
                  {log.heart_rate && ` · ❤️ ${log.heart_rate} bpm`}
                  {log.systolic && ` · 🩺 ${log.systolic}/${log.diastolic}`}
                </p>
              </div>
              <button
                onClick={async () => {
                  await supabase.from('health_logs').delete().eq('id', log.id);
                  await loadLogs();
                }}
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
