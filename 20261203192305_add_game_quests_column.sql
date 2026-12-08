/*
# Add daily quests fields to game_state

1. Modified Tables
- `game_state`: add `quests` (jsonb) column storing today's quest progress:
  { day: 'YYYY-MM-DD', servedCount: number, dishesUnlocked: number, co2UnderLimit: boolean|null, claimed: string[] }
  NULL or an old day means the quests reset for the new day (handled in app logic).

2. Security
- No new tables; RLS policies from the previous migration still apply.
- The column is included in the existing SELECT/UPDATE grants on game_state.

3. Important notes
- Additive change only — no data is removed or rewritten.
*/

ALTER TABLE game_state ADD COLUMN IF NOT EXISTS quests jsonb;
