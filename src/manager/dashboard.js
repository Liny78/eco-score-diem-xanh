// ===== 1. Dữ liệu cơ bản =====
const CATS = { move:'Di chuyển', energy:'Năng lượng', food:'Ăn uống', waste:'Rác thải', shop:'Tiêu dùng' };
// [nhóm, tên, đơn vị, hệ số kg CO2/đơn vị (âm = giảm phát thải), hệ số trừ điểm, qty min, qty max]
const P = [
  ['move','Đi xe máy','km',.08,20,3,15], ['move','Đi ô tô cá nhân','km',.17,20,3,20],
  ['move','Đi xe buýt / tàu điện','km',.05,20,3,20], ['move','Đạp xe / đi bộ','km',0,20,2,12],
  ['energy','Dùng điện văn phòng','kWh',.66,10,1,8], ['energy','Dùng điều hòa','giờ',.8,10,1,6],
  ['food','Ăn thịt bò','lạng',2.7,10,1,4], ['food','Ăn thịt heo / gà','lạng',.7,10,1,4], ['food','Bữa ăn chay','bữa',.5,10,1,3],
  ['waste','Rác không phân loại','kg',.5,40,.5,3], ['waste','Rác tái chế / phân loại','kg',-.3,40,.5,3],
  ['shop','Chai / ly nhựa dùng 1 lần','cái',.08,100,1,6], ['shop','Túi nilon','cái',.03,300,1,6],
  ['shop','Dùng túi / bình cá nhân','lần',-.05,100,1,3]
];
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

// ===== 2. Lưu trữ (gọi server, dữ liệu nằm trong database) =====
let S;
function seed() {
  const names = ['Vương Nguyễn Vân Anh','Đỗ Bảo Khánh','Long Hà Linh','Hoàng Phương Thảo','Nguyễn Trần Gia Linh','Nguyễn Đắc Minh','Phạm Đăng Khoa'].map(n => [n,'Thành viên nhóm']);
  const green = [.8,.5,.3,.65,.55,.7,.4];
  S = { emps: names.map((n,i) => ({ id:i+1, name:n[0], dept:n[1] })), cur:1, nid:6, data:{} };
  S.emps.forEach((e, i) => {
    let s = (i + 1) * 9973; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    S.data[e.id] = {};
    for (let d = 1; d <= TODAY; d++) {
      const n = 4 + Math.floor(r() * 3);
      for (let j = 0; j < n; j++) {
        let idx; do { idx = Math.floor(r() * P.length); } while (r() < green[i] ? P[idx][3] > .5 : P[idx][3] <= .5 && r() < .5);
        addEntry(e.id, key(d), idx, Math.round((P[idx][5] + r() * (P[idx][6] - P[idx][5])) * 2) / 2 || 1);
      }
    }
  });
  
}
// tạo 1 hoạt động từ mục đã chọn + số lượng (tính CO2 và điểm)
function makeEntry(idx, q) {
  const [cat, name, unit, f, kk] = P[idx];
  return { cat, name, unit, q, co2: +(f * q).toFixed(2), p: clamp(100 - f * q * kk) };
}
function addEntry(id, k, idx, q) {   // chỉ dùng khi tạo dữ liệu mẫu
  ((S.data[id] = S.data[id] || {})[k] = S.data[id][k] || []).push(makeEntry(idx, q));
}
async function load() {   // lấy toàn bộ dữ liệu từ database
  const d = await api('GET', '/api/data');
  const cur = S && d.emps.some(e => e.id === S.cur) ? S.cur : (d.emps[0] ? d.emps[0].id : 0);
  S = { emps: d.emps, data: d.data, cur };
}
async function seedAndImport() {   // tạo dữ liệu mẫu rồi đẩy lên database
  seed();
  await api('POST', '/api/import', { emps: S.emps, data: S.data });
  await load();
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
const bar = (n, p) => `<div class="row"><span>${n}</span><div class="bar"><i style="width:${p}%"></i></div><em>${Math.round(p)}%</em></div>`;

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
    <div class="card"><h2>Chi tiết theo nhóm</h2>${Object.keys(CATS).map(c => bar(CATS[c], catScore(id, k, c))).join('')}
    <p class="prev">${low ? 'Nhóm cần cải thiện nhất hôm nay: <b>' + CATS[low] + '</b>.' : 'Hãy thêm hoạt động ở tab Nhật ký.'}</p></div></div>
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
  const rows = ents(id, key(sel)).map((e, i) => `<tr><td>${CATS[e.cat]}</td><td>${esc(e.name)}</td><td>${e.q} ${e.unit}</td><td>${e.co2} kg</td><td>${e.p}</td><td><button class="x" data-del="${i}">Xóa</button></td></tr>`).join('');
  return `<div class="cols"><div class="card"><h2>Tháng ${M + 1}/${Y}</h2><div class="cal">${cal}</div></div>
    <div class="card"><h2>Nhập hoạt động — ngày ${sel}/${M + 1}</h2>
      <label>Hoạt động</label><select id="fa">${P.map((p, i) => `<option value="${i}">${CATS[p[0]]} — ${p[1]}</option>`).join('')}</select>
      <label>Số lượng (<span id="fu"></span>)</label><input id="fq" type="number" min="0" step="0.5" value="1">
      <div class="prev" id="fprev"></div><button class="btn" id="fadd">Thêm hoạt động</button></div></div>
    <div class="card"><h2>Hoạt động ngày ${sel}/${M + 1}</h2>${rows ? `<table><tr><th>Nhóm</th><th>Hoạt động</th><th>Số lượng</th><th>CO₂e</th><th>Điểm</th><th></th></tr>${rows}</table>` : '<p class="prev">Chưa có hoạt động nào.</p>'}</div>`;
}

function profile() {
  const id = emp().id, sc = monthScores(id), m = avg(sc);
  const bars = Array.from({ length: DAYS }, (_, i) => `<button data-bar="${i + 1}" class="${i + 1 === histDay ? 'sel' : i + 1 === TODAY ? 't' : ''}" style="height:${i < TODAY ? dayScore(id, key(i + 1)) : 0}%" title="Ngày ${i + 1}: ${Math.round(dayScore(id, key(i + 1)))}"></button>`).join('');
  return `<div class="cols"><div class="card"><h2>Hồ sơ cá nhân</h2><p><b style="font-size:20px">${esc(emp().name)}</b><br>Vai trò: ${esc(emp().dept)}</p>
    <p>Điểm trung bình tháng: <b>${Math.round(m)}</b>/100 — <span class="${m >= TARGET ? 'ok' : 'no'}">${m >= TARGET ? 'Đạt chuẩn' : 'Chưa đạt chuẩn'}</span> (mục tiêu ${TARGET})</p>
    <p>Tổng phát thải tháng này: <b>${monthCo2(id).toFixed(1)} kg CO₂e</b></p></div>
    <div class="card gauge"><h2>Điểm hôm nay</h2>${gauge(dayScore(id, key(TODAY)), 100)}</div></div>
    <div class="card"><h2>Lịch sử điểm tháng ${M + 1}</h2><div class="chart">${bars}</div>
    <p class="prev">Cao nhất: ${Math.round(Math.max(0, ...sc))} · Thấp nhất: ${Math.round(sc.length ? Math.min(...sc) : 0)} · Bấm vào một cột để xem chi tiết ngày đó.</p></div>${detail(id)}`;
}

function company() {
  const rows = S.emps.map(e => ({ e, m: avg(monthScores(e.id)), co2: monthCo2(e.id) })).sort((a, b) => b.m - a.m);
  const pass = rows.filter(r => r.m >= TARGET).length;
  return `<div class="stats"><div class="card stat"><b>${rows.length}</b><span>Nhân viên</span></div>
    <div class="card stat"><b>${Math.round(avg(rows.map(r => r.m)))}</b><span>Điểm TB toàn công ty</span></div>
    <div class="card stat"><b>${rows.reduce((t, r) => t + r.co2, 0).toFixed(0)} kg</b><span>Tổng CO₂e tháng này</span></div>
    <div class="card stat"><b>${rows.length ? Math.round(pass / rows.length * 100) : 0}%</b><span>Đạt chuẩn (≥ ${TARGET})</span></div></div>
    <div class="card"><h2>Bảng xếp hạng nhân viên</h2><table><tr><th>#</th><th>Họ tên</th><th>Vai trò</th><th>Điểm TB</th><th>CO₂e (kg)</th><th>Trạng thái</th><th></th></tr>
    ${rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.e.name)}</td><td>${esc(r.e.dept)}</td><td>${Math.round(r.m)}</td><td>${r.co2.toFixed(1)}</td><td class="${r.m >= TARGET ? 'ok' : 'no'}">${r.m >= TARGET ? 'Đạt' : 'Chưa đạt'}</td><td><button class="x" data-delemp="${r.e.id}">Xóa</button></td></tr>`).join('')}</table></div>
    <div class="card" style="margin-top:16px"><h2>Thêm nhân viên</h2><div class="cols" style="margin:0"><div><label>Họ tên</label><input id="en"></div><div><label>Vai trò</label><input id="ed"></div></div>
    <button class="btn" id="eadd">Thêm nhân viên</button></div>
    <p><button class="btn alt" id="reseed">Tạo lại dữ liệu mẫu</button><button class="btn alt" id="reset">Xóa toàn bộ dữ liệu</button></p>`;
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
  $('#view').innerHTML = S.emps.length ? T[tab][1]() : '<div class="card">Chưa có nhân viên. Vào tab Doanh nghiệp để thêm.</div>';
  if (tab === 'diary' && $('#fa')) preview();
}
function preview() {
  const p = P[+$('#fa').value], q = +$('#fq').value || 0;
  $('#fu').textContent = p[2];
  $('#fprev').textContent = `Ước tính: ${(p[3] * q).toFixed(2)} kg CO₂e · Điểm hoạt động: ${clamp(100 - p[3] * q * p[4])}/100`;
}

// ===== 5. Sự kiện =====
async function onClick(e) {
  const t = e.target, id = S.cur;
  try {
    if (t.dataset.bar) { histDay = +t.dataset.bar; render(); }
    else if (t.dataset.tab) { tab = t.dataset.tab; render(); }
    else if (t.dataset.day) { sel = +t.dataset.day; render(); }
    else if (t.dataset.del) {
      await api('DELETE', '/api/entries/' + ents(id, key(sel))[+t.dataset.del].id); await load(); render();
    }
    else if (t.id === 'fadd') {
      const q = +$('#fq').value;
      if (!(q > 0)) return alert('Số lượng phải lớn hơn 0');
      await api('POST', '/api/entries', { emp: id, date: key(sel), ...makeEntry(+$('#fa').value, q) }); await load(); render();
    }
    else if (t.id === 'eadd') {
      const n = $('#en').value.trim(); if (!n) return;
      const r = await api('POST', '/api/emps', { name: n, dept: $('#ed').value.trim() || 'Chưa rõ' });
      await load(); S.cur = r.id; render();
    }
    else if (t.dataset.delemp) {
      if (confirm('Xóa nhân viên này và toàn bộ dữ liệu của họ?')) { await api('DELETE', '/api/emps/' + t.dataset.delemp); await load(); render(); }
    }
    else if (t.id === 'reseed' && confirm('Thay toàn bộ dữ liệu bằng dữ liệu mẫu?')) { await seedAndImport(); render(); }
    else if (t.id === 'reset' && confirm('Xóa toàn bộ dữ liệu?')) { await api('DELETE', '/api/all'); await load(); render(); }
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
  root.addEventListener('input', e => { if (e.target.id === 'fa' || e.target.id === 'fq') preview(); }, opt);
  root.addEventListener('change', e => { if (e.target.id === 'emp') { S.cur = +e.target.value; ai.text = ''; render(); } }, opt);
  load().then(() => { if (!ctl.signal.aborted) render(); })
    .catch(err => { if (!ctl.signal.aborted) $('#view').innerHTML = `<div class="card">Không đọc được dữ liệu: ${esc(err.message)}</div>`; });
  return () => ctl.abort();
}
