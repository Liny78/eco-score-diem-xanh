import { supabase } from '@/lib/supabase';
import type { DayEntry } from '@/lib/history';

// Gửi hoạt động của nhân viên lên Supabase để bảng quản lý đọc được.
// Mất mạng thì bỏ qua: hoạt động hôm nay được gửi lại ở lần mở app sau.

export async function pushEntries(day: string, entries: DayEntry[]): Promise<void> {
  if (!entries.length) return;
  const { data } = await supabase.auth.getSession();
  if (!data.session) return;
  const { error } = await supabase.from('eco_entries').upsert(
    entries.map((e) => ({
      user_id: data.session!.user.id,
      id: e.id,
      day,
      kind: e.kind,
      detail: e.detail,
      qty: e.qty ?? null,
      co2_kg: Math.max(0, e.co2Kg),
    })),
    { onConflict: 'user_id,id' },
  );
  if (error) console.warn('Chưa đồng bộ được hoạt động:', error.message);
}

export async function deleteCloudEntry(id: string): Promise<void> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) return;
  const { error } = await supabase.from('eco_entries').delete().eq('user_id', data.session.user.id).eq('id', id);
  if (error) console.warn('Chưa xóa được hoạt động trên máy chủ:', error.message);
}
