import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

export type Role = 'employee' | 'manager';

/** Phiên đăng nhập (JWT do Supabase cấp) + vai trò của tài khoản */
export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [ready, setReady] = useState(false);

  const loadRole = useCallback(async (s: Session | null) => {
    if (!s) {
      setRole(null);
      return;
    }
    const { data } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', s.user.id)
      .maybeSingle();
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

  const reloadRole = useCallback(() => loadRole(session), [loadRole, session]);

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
