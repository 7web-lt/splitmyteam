import type { SplitMode } from './validation';
import { MAX_NAME_LENGTH, MAX_PARTICIPANTS } from './validation';
import type { Team } from './teams';

export interface SharedState {
  teams: Team[];
  mode: SplitMode;
  value: number;
  captains: boolean;
  avoid: string;
}

const MAX_HASH_LENGTH = 60_000;
const HASH_KEY = 's';

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): string {
  const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

const isShortString = (value: unknown): value is string => typeof value === 'string' && value.length <= MAX_NAME_LENGTH + 20;

/** Encodes the result into a URL fragment, so it is never sent to the server. */
export function encodeShareHash(state: SharedState): string {
  const payload = {
    v: 1,
    m: state.mode,
    n: state.value,
    c: state.captains ? 1 : 0,
    a: state.avoid,
    t: state.teams.map((team) => [team.name, team.captain !== null ? 1 : 0, ...team.members]),
  };
  return `#${HASH_KEY}=${toBase64Url(JSON.stringify(payload))}`;
}

export function decodeShareHash(hash: string): SharedState | null {
  if (hash.length > MAX_HASH_LENGTH) return null;
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const encoded = params.get(HASH_KEY);
  if (!encoded) return null;

  let payload: unknown;
  try {
    payload = JSON.parse(fromBase64Url(encoded));
  } catch {
    return null;
  }
  if (typeof payload !== 'object' || payload === null) return null;
  const { v, m, n, c, a, t } = payload as Record<string, unknown>;
  if (v !== 1 || (m !== 'teams' && m !== 'size') || !Number.isInteger(n) || (n as number) < 1) return null;
  if (typeof a !== 'string' || a.length > 5_000 || !Array.isArray(t) || t.length < 1) return null;

  const teams: Team[] = [];
  let total = 0;
  for (const row of t) {
    if (!Array.isArray(row) || row.length < 2) return null;
    const [name, hasCaptain, ...members] = row as unknown[];
    if (!isShortString(name) || (hasCaptain !== 0 && hasCaptain !== 1) || !members.every(isShortString)) return null;
    total += members.length;
    if (total > MAX_PARTICIPANTS) return null;
    const memberNames = members as string[];
    teams.push({ name, members: memberNames, captain: hasCaptain === 1 && memberNames.length > 0 ? memberNames[0] : null });
  }

  return { teams, mode: m, value: n as number, captains: c === 1, avoid: a };
}
