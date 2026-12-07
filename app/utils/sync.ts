import type { AppState } from '../types';

const URL_ = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://fmtsklswpgdhwtdtctng.supabase.co';
const KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? 'sb_publishable_Ho0i_66EM7tNvuE40ywAYA_MMP65o7W';

async function rpc<T>(fn: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${URL_}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${fn} failed: ${res.status}`);
  return (await res.json()) as T;
}

/** currentUserId is per-device, so it is never synced. */
const shared = (s: AppState): Omit<AppState, 'currentUserId'> => {
  const { currentUserId: _ignored, ...rest } = s;
  return rest;
};

export const createHousehold = (s: AppState) => rpc<string>('hf_create', { p_state: shared(s) });

export const pushHousehold = (code: string, s: AppState) =>
  rpc<string>('hf_put', { p_code: code, p_state: shared(s) });

export async function pullHousehold(code: string): Promise<Omit<AppState, 'currentUserId'> | null> {
  const rows = await rpc<{ state: Omit<AppState, 'currentUserId'> }[]>('hf_get', { p_code: code });
  return rows[0]?.state ?? null;
}
