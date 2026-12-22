import { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

export type Role = 'employee' | 'manager';

/** Phiên đăng nhập (JWT do Supabase cấp) + vai trò của tài khoản */
export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [ready, setReady] = useState(false);

  const latest = useRef(0);

  const loadRole = useCallback(async (s: Session | null) => {
    const request = ++latest.current;
    if (!s) {
      setRole(null);
      return;
    }
    const { data } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', s.user.id)
      .maybeSingle();
    if (request !== latest.current) return; // bỏ kết quả cũ về muộn
    setRole(data?.role === 'manager' ? 'manager' : 'employee');
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      await loadRole(data.session);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      // tránh gọi supabase trực tiếp trong callback này
      setTimeout(() => void loadRole(s), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadRole]);

  // Luôn đọc phiên đăng nhập mới nhất (không dùng session cũ được "chụp lại" trước khi đăng nhập)
  const reloadRole = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    setSession(data.session);
    await loadRole(data.session);
  }, [loadRole]);

  return { session, role, ready, reloadRole };
}

/** Đăng xuất và xóa tài khoản người chơi lưu trong máy để người sau không dùng chung mã */
export async function signOutAndReset(): Promise<void> {
  try {
    await supabase.auth.signOut();
  } catch {
    // ignore
  }
  localStorage.removeItem('eco_player_account_v2');
  window.location.reload();
}
