import { describe, expect, it } from 'vitest';
import { parseAvoidGroups, parseNames, validateSettings } from '../src/utils/validation';

describe('parseNames', () => {
  it('ignores blank lines, trims and keeps duplicates', () => {
    expect(parseNames('  Anna \n\n Ben\r\n\t\nAnna\n  Mary   Jane ')).toEqual(['Anna', 'Ben', 'Anna', 'Mary Jane']);
  });
});

describe('validateSettings', () => {
  const twelve = Array.from({ length: 12 }, (_, i) => `P${i}`);

  it('accepts a team count', () => {
    expect(validateSettings({ names: twelve, mode: 'teams', value: 3 })).toEqual({ ok: true, teamCount: 3 });
  });

  it('derives the team count from people per team', () => {
    expect(validateSettings({ names: twelve, mode: 'size', value: 4 })).toEqual({ ok: true, teamCount: 3 });
    expect(validateSettings({ names: twelve.slice(0, 11), mode: 'size', value: 4 })).toEqual({ ok: true, teamCount: 3 });
    expect(validateSettings({ names: twelve.slice(0, 10), mode: 'size', value: 4 })).toEqual({ ok: true, teamCount: 3 });
  });

  it('requires at least 2 names', () => {
    const result = validateSettings({ names: ['Solo'], mode: 'teams', value: 2 });
    expect(result.ok).toBe(false);
    expect(!result.ok && result.errors[0].field).toBe('names');
  });

  it('rejects more teams than names and fewer than 2 teams', () => {
    expect(validateSettings({ names: ['A', 'B', 'C'], mode: 'teams', value: 4 }).ok).toBe(false);
    expect(validateSettings({ names: ['A', 'B', 'C'], mode: 'teams', value: 1 }).ok).toBe(false);
  });

  it('rejects team sizes that would create a single team', () => {
    expect(validateSettings({ names: ['A', 'B', 'C'], mode: 'size', value: 3 }).ok).toBe(false);
    expect(validateSettings({ names: ['A', 'B', 'C'], mode: 'size', value: 2 }).ok).toBe(true);
  });

  it('rejects non-integers', () => {
    expect(validateSettings({ names: twelve, mode: 'teams', value: 2.5 }).ok).toBe(false);
    expect(validateSettings({ names: twelve, mode: 'teams', value: Number.NaN }).ok).toBe(false);
  });
});

describe('parseAvoidGroups', () => {
  const names = ['Anna', 'Ben', 'Cara', 'Dan', 'Alex', 'Alex'];

  it('parses separators case-insensitively and skips blank lines', () => {
    expect(parseAvoidGroups('anna, BEN\n\nCara + Dan & anna', names, 3)).toEqual({
      ok: true,
      groups: [
        ['anna', 'ben'],
        ['cara', 'dan', 'anna'],
      ],
    });
  });

  it('reports unknown names', () => {
    const result = parseAvoidGroups('Anna, Zed', names, 3);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.errors[0].message).toContain('zed');
  });

  it('reports groups that need more teams than available, counting duplicates', () => {
    expect(parseAvoidGroups('Alex, Anna', names, 2).ok).toBe(false);
    expect(parseAvoidGroups('Alex, Anna', names, 3).ok).toBe(true);
  });

  it('requires two different names per line', () => {
    expect(parseAvoidGroups('Anna', names, 3).ok).toBe(false);
  });
});
