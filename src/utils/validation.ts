export const MIN_PARTICIPANTS = 2;
export const MAX_PARTICIPANTS = 500;
export const MAX_NAME_LENGTH = 60;
export const MIN_TEAMS = 2;

export type SplitMode = 'teams' | 'size';

export interface SplitSettings {
  names: string[];
  mode: SplitMode;
  /** Number of teams (mode "teams") or people per team (mode "size"). */
  value: number;
  /** Noun used in messages, e.g. "team" or "group". */
  unit?: string;
}

export type Field = 'names' | 'value' | 'avoid';

export interface ValidationError {
  field: Field;
  message: string;
}

export type SettingsResult = { ok: true; teamCount: number } | { ok: false; errors: ValidationError[] };

export type AvoidResult = { ok: true; groups: string[][] } | { ok: false; errors: ValidationError[] };

/** One name per line; blank lines are ignored, inner whitespace collapsed, duplicates kept. */
export function parseNames(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line.length > 0);
}

export function normalizeName(name: string): string {
  return name.replace(/\s+/g, ' ').trim().toLocaleLowerCase();
}

export function teamCountFor(total: number, mode: SplitMode, value: number): number {
  return mode === 'teams' ? value : Math.ceil(total / value);
}

export function validateSettings({ names, mode, value, unit = 'team' }: SplitSettings): SettingsResult {
  const errors: ValidationError[] = [];
  const total = names.length;

  if (total < MIN_PARTICIPANTS) {
    errors.push({ field: 'names', message: `Enter at least ${MIN_PARTICIPANTS} names, one per line.` });
  } else if (total > MAX_PARTICIPANTS) {
    errors.push({ field: 'names', message: `You can split up to ${MAX_PARTICIPANTS} names at a time.` });
  }

  const tooLong = names.find((name) => name.length > MAX_NAME_LENGTH);
  if (tooLong) {
    errors.push({
      field: 'names',
      message: `Names can be up to ${MAX_NAME_LENGTH} characters. Check “${tooLong.slice(0, 20)}…”.`,
    });
  }

  if (!Number.isInteger(value) || value < 1) {
    errors.push({
      field: 'value',
      message: mode === 'teams' ? `Enter a whole number of ${unit}s.` : `Enter a whole number of people per ${unit}.`,
    });
  } else if (mode === 'teams') {
    if (value < MIN_TEAMS) {
      errors.push({ field: 'value', message: `Choose at least ${MIN_TEAMS} ${unit}s.` });
    } else if (total >= MIN_PARTICIPANTS && value > total) {
      errors.push({ field: 'value', message: `You have ${total} names, so you can make at most ${total} ${unit}s.` });
    }
  } else if (total >= MIN_PARTICIPANTS && value >= total) {
    errors.push({
      field: 'value',
      message: `With ${total} names, choose at most ${total - 1} people per ${unit} to get 2 or more ${unit}s.`,
    });
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, teamCount: teamCountFor(total, mode, value) };
}

/**
 * "Keep apart" rules: each line lists people who must end up in different teams,
 * separated by commas, "+", "&" or "/". Matching is case-insensitive.
 */
export function parseAvoidGroups(
  text: string,
  names: readonly string[],
  teamCount: number,
  unit = 'team',
): AvoidResult {
  const known = new Map<string, number>();
  for (const name of names) {
    const key = normalizeName(name);
    known.set(key, (known.get(key) ?? 0) + 1);
  }

  const errors: ValidationError[] = [];
  const groups: string[][] = [];

  for (const line of text.split(/\r?\n/)) {
    if (line.trim() === '') continue;
    const members = [...new Set(line.split(/[,+&/]/).map(normalizeName).filter(Boolean))];
    if (members.length < 2) {
      errors.push({ field: 'avoid', message: `“${line.trim()}” needs at least 2 different names, e.g. “Anna, Ben”.` });
      continue;
    }
    const unknown = members.filter((member) => !known.has(member));
    if (unknown.length > 0) {
      errors.push({ field: 'avoid', message: `Not in the name list: ${unknown.join(', ')}.` });
      continue;
    }
    const people = members.reduce((sum, member) => sum + (known.get(member) ?? 0), 0);
    if (people > teamCount) {
      errors.push({
        field: 'avoid',
        message: `“${line.trim()}” covers ${people} people but there are only ${teamCount} ${unit}s.`,
      });
      continue;
    }
    groups.push(members);
  }

  return errors.length > 0 ? { ok: false, errors } : { ok: true, groups };
}
