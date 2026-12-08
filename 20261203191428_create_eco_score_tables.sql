/*
# Create Eco Score tables (single-tenant, no auth)

1. New Tables
- `eco_profile`: one-row-per-day state of the user's green wallet.
  - `id` (uuid, primary key, default gen_random_uuid())
  - `day` (date, unique, not null) — the calendar day this row belongs to
  - `co2_today` (numeric, default 0) — accumulated CO2 kg for the day
  - `checked_in` (boolean, default false) — whether "Chốt sổ cuối ngày" was pressed
  - `penalty_active` (boolean, default false) — true when checked in over 5.5 kg
  - `game_coins` (integer, default 0) — "Nón Lá" currency for the mini-game
  - `game_stars` (integer, default 0) — "Điểm Sao Xanh" currency for the mini-game
  - `created_at` / `updated_at` (timestamps)

- `travel_logs`: one row per transport entry (km of a mode of transport)
  - `id` (uuid, primary key), `day` (date, not null), `mode` (text), `km` (numeric), `co2_kg` (numeric), `created_at`

- `quick_logs`: one row per quick action (meal / electricity entries)
  - `id` (uuid, primary key), `day` (date, not null), `label` (text), `co2_kg` (numeric), `created_at`

- `health_logs`: MET activity sessions, steps, heart rate and blood pressure entries
  - `id` (uuid, primary key), `activity` (text), `hours` (numeric), `weight_kg` (numeric), `calories` (numeric), `steps` (integer), `heart_rate` (integer), `systolic` (integer), `diastolic` (integer), `created_at`

- `chat_messages`: AI assistant conversation history
  - `id` (uuid, primary key), `role` (text: 'user' | 'assistant'), `content` (text), `created_at`

- `game_state`: single-row mini-game state (upgrades, unlocked dishes, staff)
  - `id` (uuid, primary key, default gen_random_uuid())
  - `data` (jsonb, not null) — tables level, counter level, kitchen level, unlocked dishes, hired staff, coins, stars
  - `updated_at` (timestamp)

2. Security
- Enable RLS on every table.
- This app has NO sign-in screen: all policies are `TO anon, authenticated` (single-tenant, data intentionally shared on this device).
- Grant SELECT/INSERT/UPDATE/DELETE to `anon` + `authenticated` on `eco_profile`, `travel_logs`, `quick_logs`, `health_logs`, `chat_messages`.
- Grant SELECT/UPDATE on `game_state` (updated via upsert from the client).

3. Important notes
- `eco_profile.day` has a UNIQUE constraint so `upsert` on conflict works.
- `game_state` is a single-row table: the client upserts the row with a fixed id.
*/

CREATE TABLE IF NOT EXISTS eco_profile (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  day date UNIQUE NOT NULL,
  co2_today numeric NOT NULL DEFAULT 0,
  checked_in boolean NOT NULL DEFAULT false,
  penalty_active boolean NOT NULL DEFAULT false,
  game_coins integer NOT NULL DEFAULT 0,
  game_stars integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS travel_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  day date NOT NULL,
  mode text NOT NULL,
  km numeric NOT NULL,
  co2_kg numeric NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS quick_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  day date NOT NULL,
  label text NOT NULL,
  co2_kg numeric NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS health_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity text NOT NULL,
  hours numeric NOT NULL DEFAULT 0,
  weight_kg numeric,
  calories numeric NOT NULL DEFAULT 0,
  steps integer NOT NULL DEFAULT 0,
  heart_rate integer,
  systolic integer,
  diastolic integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role text NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS game_state (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE eco_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE travel_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE quick_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE health_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_state ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON eco_profile TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON travel_logs TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON quick_logs TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON health_logs TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON chat_messages TO anon, authenticated;
GRANT SELECT, UPDATE, INSERT ON game_state TO anon, authenticated;

DROP POLICY IF EXISTS "eco_profile public read" ON eco_profile;
CREATE POLICY "eco_profile public read" ON eco_profile FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "eco_profile public insert" ON eco_profile;
CREATE POLICY "eco_profile public insert" ON eco_profile FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "eco_profile public update" ON eco_profile;
CREATE POLICY "eco_profile public update" ON eco_profile FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "eco_profile public delete" ON eco_profile;
CREATE POLICY "eco_profile public delete" ON eco_profile FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "travel_logs public read" ON travel_logs;
CREATE POLICY "travel_logs public read" ON travel_logs FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "travel_logs public insert" ON travel_logs;
CREATE POLICY "travel_logs public insert" ON travel_logs FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "travel_logs public update" ON travel_logs;
CREATE POLICY "travel_logs public update" ON travel_logs FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "travel_logs public delete" ON travel_logs;
CREATE POLICY "travel_logs public delete" ON travel_logs FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "quick_logs public read" ON quick_logs;
CREATE POLICY "quick_logs public read" ON quick_logs FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "quick_logs public insert" ON quick_logs;
CREATE POLICY "quick_logs public insert" ON quick_logs FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "quick_logs public update" ON quick_logs;
CREATE POLICY "quick_logs public update" ON quick_logs FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "quick_logs public delete" ON quick_logs;
CREATE POLICY "quick_logs public delete" ON quick_logs FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "health_logs public read" ON health_logs;
CREATE POLICY "health_logs public read" ON health_logs FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "health_logs public insert" ON health_logs;
CREATE POLICY "health_logs public insert" ON health_logs FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "health_logs public update" ON health_logs;
CREATE POLICY "health_logs public update" ON health_logs FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "health_logs public delete" ON health_logs;
CREATE POLICY "health_logs public delete" ON health_logs FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "chat_messages public read" ON chat_messages;
CREATE POLICY "chat_messages public read" ON chat_messages FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "chat_messages public insert" ON chat_messages;
CREATE POLICY "chat_messages public insert" ON chat_messages FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "chat_messages public update" ON chat_messages;
CREATE POLICY "chat_messages public update" ON chat_messages FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "chat_messages public delete" ON chat_messages;
CREATE POLICY "chat_messages public delete" ON chat_messages FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "game_state public read" ON game_state;
CREATE POLICY "game_state public read" ON game_state FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "game_state public insert" ON game_state;
CREATE POLICY "game_state public insert" ON game_state FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "game_state public update" ON game_state;
CREATE POLICY "game_state public update" ON game_state FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
