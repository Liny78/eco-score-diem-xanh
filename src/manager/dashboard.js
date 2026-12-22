// ===== 1. Dữ liệu cơ bản =====
const CATS = { move:'Di chuyển', energy:'Năng lượng', food:'Ăn uống', waste:'Rác thải', shop:'Tiêu dùng' };
const TARGET = 70;   // điểm tối thiểu để "đạt chuẩn" ESG (demo)
const NOW = new Date(Date.now() + 7 * 3600000);   // giờ Việt Nam
const Y = NOW.getUTCFullYear(), M = NOW.getUTCMonth(), TODAY = NOW.getUTCDate();
const DAYS = new Date(Y, M + 1, 0).getDate();
const pad = n => String(n).padStart(2, '0');
const key = d => `${Y}-${pad(M + 1)}-${pad(d)}`;
let root, api;
const $ = s => root.querySelector(s);
const clamp = x => Math.max(0, Math.min(100, Math.round(x)));
const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// ===== 2. Dữ liệu thật: tài khoản nhân viên + hoạt động họ nhập trong app =====
let S;
async function load() {   // lấy toàn bộ dữ liệu từ database
  const d = await api('GET', '/api/data');
  const cur = S && d.emps.some(e => e.id === S.cur) ? S.cur : (d.emps[0] ? d.emps[0].id : 0);
  S = { emps: d.emps, data: d.data, cur };
}
// ===== 3. Tính điểm =====
const ents = (id, k) => (S.data[id] && S.data[id][k]) || [];
const dayScore = (id, k) => avg(ents(id, k).map(e => e.p));
const catScore = (id, k, c) => avg(ents(id, k).filter(e => e.cat === c).map(e => e.p));
const dayCo2 = (id, k) => ents(id, k).reduce((t, e) => t + e.co2, 0);
const monthScores = id => { const a = []; for (let d = 1; d <= TODAY; d++) if (ents(id, key(d)).length) a.push(dayScore(id, key(d))); return a; };
const monthCo2 = id => { let t = 0; for (let d = 1; d <= DAYS; d++) t += dayCo2(id, key(d)); return t; };
const label = s => s >= 80 ? 'Rất tốt' : s >= TARGET ? 'Tốt' : s >= 40 ? 'Trung bình' : 'Cần cải thiện';
const emp = () => S.emps.find(e => e.id === S.cur) || S.emps[0];

// ===== 4. Giao diện =====
let tab = 'overview', sel = TODAY, histDay = TODAY;
const gauge = (s, max) => `<svg viewBox="0 0 200 110"><path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="#e6ebef" stroke-width="16" pathLength="100"/><path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="#1f6b46" stroke-width="16" pathLength="100" stroke-dasharray="${s} 100"/></svg><div class="big">${max === 10 ? (s/10).toFixed(1) : Math.round(s)}<small> / ${max}</small></div>`;
const bar = (n, p, has) => `<div class="row"><span>${n}</span><div class="bar"><i style="width:${p}%"></i></div><em>${has ? Math.round(p) + '%' : '—'}</em></div>`;

// bảng nhỏ chỉ để xem (dùng ở Tổng quan và Hồ sơ)
const miniTable = list => list.length
  ? `<table><tr><th>Nhóm</th><th>Hoạt động</th><th>Số lượng</th><th>CO₂e</th><th>Điểm</th></tr>${list.map(e => `<tr><td>${CATS[e.cat]}</td><td>${esc(e.name)}</td><td>${e.q} ${e.unit}</td><td>${e.co2} kg</td><td>${e.p}</td></tr>`).join('')}</table>`
  : '<p class="prev">Chưa có hoạt động nào.</p>';

function overview() {
  const id = emp().id, k = key(TODAY), s = dayScore(id, k), list = ents(id, k), m = avg(monthScores(id));
  const rank = S.emps.map(e => ({ id: e.id, m: avg(monthScores(e.id)) })).sort((a, b) => b.m - a.m).findIndex(r => r.id === id) + 1;
  const week = []; for (let d = Math.max(1, TODAY - 6); d <= TODAY; d++) week.push(d);
  const low = Object.keys(CATS).filter(c => list.some(e => e.cat === c)).sort((a, b) => catScore(id, k, a) - catScore(id, k, b))[0];
  return `<div class="stats"><div class="card stat"><b>${Math.round(m)}</b><span>Điểm TB tháng ${M + 1}</span></div>
    <div class="card stat"><b>${monthCo2(id).toFixed(0)} kg</b><span>CO₂e tháng này</span></div>
    <div class="card stat"><b>${list.length}</b><span>Hoạt động hôm nay</span></div>
    <div class="card stat"><b>#${rank}/${S.emps.length}</b><span>Xếp hạng công ty</span></div></div>
    <div class="cols"><div class="card gauge"><h2>Điểm hôm nay — ${esc(emp().name)}</h2>${gauge(s, 10)}
    <p><span class="${s >= TARGET ? 'ok' : 'no'}">${list.length ? label(s) : 'Chưa có dữ liệu'}</span> · Phát thải: ${dayCo2(id, k).toFixed(1)} kg CO₂e</p></div>
    <div class="card"><h2>Chi tiết theo nhóm</h2>${Object.keys(CATS).map(c => bar(CATS[c], catScore(id, k, c), list.some(e => e.cat === c))).join('')}
    <p class="prev">${low ? 'Nhóm cần cải thiện nhất hôm nay: <b>' + CATS[low] + '</b>.' : 'Nhân viên chưa nhập hoạt động nào hôm nay.'}</p></div></div>
    <div class="cols"><div class="card"><h2>7 ngày gần đây</h2><div class="chart">${week.map(d => `<i class="${d === TODAY ? 't' : ''}" style="height:${dayScore(id, key(d))}%" title="Ngày ${d}: ${Math.round(dayScore(id, key(d)))}"></i>`).join('')}</div>
    <p class="prev">Ngày ${week[0]} → ${TODAY}/${M + 1}</p></div>
    <div class="card"><h2>Hoạt động hôm nay</h2>${miniTable(list)}</div></div>`;
}

// chi tiết 1 ngày khi bấm vào cột ở tab Hồ sơ
function detail(id) {
  const k = key(histDay), list = ents(id, k);
  return `<div class="card mt"><h2>Chi tiết ngày ${histDay}/${M + 1}</h2>${list.length ? `<p>Điểm: <b>${Math.round(dayScore(id, k))}</b>/100 (${label(dayScore(id, k))}) · Phát thải: <b>${dayCo2(id, k).toFixed(1)} kg CO₂e</b></p>` : ''}${miniTable(list)}</div>`;
}

function diary() {
  const id = emp().id, first = new Date(Y, M, 1).getDay();
  let cal = ['CN','T2','T3','T4','T5','T6','T7'].map(d => `<b>${d}</b>`).join('') + '<span></span>'.repeat(first);
  for (let d = 1; d <= DAYS; d++) cal += `<button data-day="${d}" class="${d === sel ? 'sel' : ents(id, key(d)).length ? 'has' : d > TODAY ? 'fut' : ''}">${d}</button>`;
  return `<div class="cols"><div class="card"><h2>Tháng ${M + 1}/${Y}</h2><div class="cal">${cal}</div></div>
    <div class="card"><h2>Hoạt động ngày ${sel}/${M + 1}</h2>${miniTable(ents(id, key(sel)))}</div></div>`;
}

function profile() {
  const id = emp().id, sc = monthScores(id), m = avg(sc);
  const bars = Array.from({ length: DAYS }, (_, i) => `<button data-bar="${i + 1}" class="${i + 1 === histDay ? 'sel' : i + 1 === TODAY ? 't' : ''}" style="height:${i < TODAY ? dayScore(id, key(i + 1)) : 0}%" title="Ngày ${i + 1}: ${Math.round(dayScore(id, key(i + 1)))}"></button>`).join('');
  return `<div class="cols"><div class="card"><h2>Hồ sơ cá nhân</h2><p><b style="font-size:20px">${esc(emp().name)}</b><br>Phòng ban: ${esc(emp().dept)}</p>
    <p>Điểm trung bình tháng: <b>${Math.round(m)}</b>/100 — <span class="${m >= TARGET ? 'ok' : 'no'}">${m >= TARGET ? 'Đạt chuẩn' : 'Chưa đạt chuẩn'}</span> (mục tiêu ${TARGET})</p>
    <p>Tổng phát thải tháng này: <b>${monthCo2(id).toFixed(1)} kg CO₂e</b></p></div>
    <div class="card gauge"><h2>Điểm hôm nay</h2>${gauge(dayScore(id, key(TODAY)), 100)}</div></div>
    <div class="card"><h2>Lịch sử điểm tháng ${M + 1}</h2><div class="chart">${bars}</div>
    <p class="prev">Cao nhất: ${Math.round(Math.max(0, ...sc))} · Thấp nhất: ${Math.round(sc.length ? Math.min(...sc) : 0)} · Bấm vào một cột để xem chi tiết ngày đó.</p></div>${detail(id)}`;
}

function company() {
  const rows = S.emps.map(e => ({ e, n: monthScores(e.id).length, m: avg(monthScores(e.id)), co2: monthCo2(e.id) })).sort((a, b) => b.m - a.m);
  const active = rows.filter(r => r.n), pass = active.filter(r => r.m >= TARGET).length;
  return `<div class="stats"><div class="card stat"><b>${rows.length}</b><span>Nhân viên</span></div>
    <div class="card stat"><b>${Math.round(avg(active.map(r => r.m)))}</b><span>Điểm TB toàn công ty</span></div>
    <div class="card stat"><b>${rows.reduce((t, r) => t + r.co2, 0).toFixed(0)} kg</b><span>Tổng CO₂e tháng này</span></div>
    <div class="card stat"><b>${active.length ? Math.round(pass / active.length * 100) : 0}%</b><span>Đạt chuẩn (≥ ${TARGET})</span></div></div>
    <div class="card"><h2>Bảng xếp hạng nhân viên</h2><table><tr><th>#</th><th>Họ tên</th><th>Phòng ban</th><th>Điểm TB</th><th>CO₂e (kg)</th><th>Trạng thái</th></tr>
    ${rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.e.name)}</td><td>${esc(r.e.dept)}</td><td>${r.n ? Math.round(r.m) : '—'}</td><td>${r.co2.toFixed(1)}</td><td class="${!r.n ? '' : r.m >= TARGET ? 'ok' : 'no'}">${!r.n ? 'Chưa có dữ liệu' : r.m >= TARGET ? 'Đạt' : 'Chưa đạt'}</td></tr>`).join('')}</table></div>`;
}

let ai = { text: '', source: '', loading: false };
function aiView() {
  return `<div class="card"><h2>Gợi ý tăng điểm xanh — ${esc(emp().name)}</h2>
    <p class="prev">Dựa trên hoạt động 7 ngày gần nhất của nhân viên này.</p>
    <button class="btn" id="aiGo" ${ai.loading ? 'disabled' : ''}>${ai.loading ? 'Đang phân tích...' : 'Nhận gợi ý'}</button></div>
    ${ai.text ? `<div class="card mt"><h2>Kết quả (${ai.source === 'ai' ? 'AI' : 'quy tắc có sẵn'})</h2><div style="white-space:pre-wrap">${esc(ai.text)}</div></div>` : ''}`;
}

function render() {
  $('#emp').innerHTML = S.emps.map(e => `<option value="${e.id}" ${e.id === S.cur ? 'selected' : ''}>${esc(e.name)}</option>`).join('');
  const T = { overview:['Tổng quan', overview], diary:['Nhật ký', diary], profile:['Hồ sơ', profile], company:['Doanh nghiệp', company], ai:['Gợi ý AI', aiView] };
  $('#tabs').innerHTML = Object.entries(T).map(([k, v]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${v[0]}</button>`).join('');
  $('#view').innerHTML = S.emps.length ? T[tab][1]() : '<div class="card">Chưa có nhân viên nào đăng ký.</div>';
}
// ===== 5. Sự kiện =====
async function onClick(e) {
  const t = e.target, id = S.cur;
  try {
    if (t.dataset.bar) { histDay = +t.dataset.bar; render(); }
    else if (t.dataset.tab) { tab = t.dataset.tab; render(); }
    else if (t.dataset.day) { sel = +t.dataset.day; render(); }
    else if (t.id === 'aiGo') {
      ai.loading = true; render();
      try { const r = await api('POST', '/api/suggest', { emp: id, from: key(Math.max(1, TODAY - 6)), to: key(TODAY) }); ai.text = r.text; ai.source = r.source; }
      catch (err) { ai.text = 'Lỗi: ' + err.message; ai.source = 'none'; }
      ai.loading = false; render();
    }
  } catch (err) { alert('Có lỗi: ' + err.message); }
}

// Gắn giao diện vào shadow root; trả về hàm dọn dẹp
export function mountDashboard(shadowRoot, dataApi) {
  root = shadowRoot; api = dataApi; S = undefined; tab = 'overview'; sel = histDay = TODAY;
  ai = { text: '', source: '', loading: false };
  const ctl = new AbortController(), opt = { signal: ctl.signal };
  root.addEventListener('click', e => { if (S) onClick(e); }, opt);
  root.addEventListener('change', e => { if (e.target.id === 'emp') { S.cur = e.target.value; ai.text = ''; render(); } }, opt);
  load().then(() => { if (!ctl.signal.aborted) render(); })
    .catch(err => { if (!ctl.signal.aborted) $('#view').innerHTML = `<div class="card">Không đọc được dữ liệu: ${esc(err.message)}</div>`; });
  return () => ctl.abort();
}
