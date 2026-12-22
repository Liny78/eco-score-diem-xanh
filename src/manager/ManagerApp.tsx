import { useEffect, useRef } from 'react';
import { mountDashboard } from './dashboard';
import { dataApi } from './dataApi';
import css from './dashboard.css?raw';

const MARKUP = `<div class="app">
<header class="top">
  <div class="brand">ECO-SCORE<small>Hệ thống đánh giá phát thải nhân viên</small></div>
  <div><label class="who" style="display:inline-block">Nhân viên: <select id="emp"></select></label>
  <button class="btn alt" id="logout" style="margin:0 0 0 12px">Đăng xuất</button></div>
</header>
<nav id="tabs"></nav>
<main id="view"><div class="card">Đang tải dữ liệu...</div></main>
</div>`;

export default function ManagerApp({ onLogout }: { onLogout: () => void }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current!;
    // Shadow DOM giữ CSS của bảng quản lý tách khỏi giao diện nhân viên
    const root = el.shadowRoot ?? el.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${css}</style>${MARKUP}`;
    root.getElementById('logout')!.onclick = onLogout;
    return mountDashboard(root, dataApi);
  }, [onLogout]);

  return <div ref={host} />;
}
