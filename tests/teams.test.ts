import { describe, expect, it } from 'vitest';
import { generateTeams, teamSizes } from '../src/utils/teams';
import { shuffle } from '../src/utils/shuffle';

function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

const names = (count: number) => Array.from({ length: count }, (_, i) => `P${i + 1}`);

describe('teamSizes', () => {
  it('splits 12 people into 3 teams of 4', () => {
    expect(teamSizes(12, 3)).toEqual([4, 4, 4]);
  });

  it('splits 11 people into 4, 4 and 3', () => {
    expect(teamSizes(11, 3)).toEqual([4, 4, 3]);
  });

  it('never differs by more than 1', () => {
    for (let total = 2; total <= 60; total++) {
      for (let teams = 2; teams <= total; teams++) {
        const sizes = teamSizes(total, teams);
        expect(sizes.reduce((a, b) => a + b, 0)).toBe(total);
        expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('shuffle', () => {
  it('keeps every item and does not mutate the input', () => {
    const input = names(20);
    const copy = [...input];
    const output = shuffle(input, seeded(1));
    expect(input).toEqual(copy);
    expect([...output].sort()).toEqual([...input].sort());
  });
});

describe('generateTeams', () => {
  it('assigns everyone exactly once with balanced sizes, larger teams first', () => {
    const list = names(11);
    const result = generateTeams({ names: list, teamCount: 3, random: seeded(7) });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.teams.map((t) => t.members.length)).toEqual([4, 4, 3]);
    expect(result.teams.flatMap((t) => t.members).sort()).toEqual([...list].sort());
    expect(result.teams.map((t) => t.name)).toEqual(['Team 1', 'Team 2', 'Team 3']);
  });

  it('keeps duplicate names as separate people', () => {
    const result = generateTeams({ names: ['Alex', 'Alex', 'Sam', 'Kim'], teamCount: 2, random: seeded(3) });
    expect(result.ok && result.teams.flatMap((t) => t.members).filter((n) => n === 'Alex')).toHaveLength(2);
  });

  it('picks one captain per team and puts them first', () => {
    const result = generateTeams({ names: names(9), teamCount: 3, captains: true, random: seeded(11) });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    for (const team of result.teams) {
      expect(team.captain).not.toBeNull();
      expect(team.members[0]).toBe(team.captain);
    }
  });

  it('uses a custom label', () => {
    const result = generateTeams({ names: names(4), teamCount: 2, teamLabel: 'Group', random: seeded(1) });
    expect(result.ok && result.teams[0].name).toBe('Group 1');
  });

  it('keeps people from the same avoid group apart, across many seeds', () => {
    const list = ['Anna', 'Ben', 'Cara', 'Dan', 'Eve', 'Finn', 'Gus', 'Hal'];
    const avoidGroups = [
      ['anna', 'ben'],
      ['cara', 'dan', 'eve'],
    ];
    for (let seed = 1; seed <= 200; seed++) {
      const result = generateTeams({ names: list, teamCount: 3, avoidGroups, random: seeded(seed) });
      expect(result.ok).toBe(true);
      if (!result.ok) continue;
      for (const team of result.teams) {
        const lower = team.members.map((m) => m.toLowerCase());
        expect(lower.includes('anna') && lower.includes('ben')).toBe(false);
        expect(lower.filter((m) => ['cara', 'dan', 'eve'].includes(m)).length).toBeLessThanOrEqual(1);
      }
      expect(result.teams.flatMap((t) => t.members).sort()).toEqual([...list].sort());
    }
  });

  it('reports impossible constraints', () => {
    const result = generateTeams({
      names: ['A', 'B', 'C', 'D'],
      teamCount: 2,
      avoidGroups: [['a', 'b', 'c']],
      random: seeded(5),
      maxAttempts: 20,
    });
    expect(result).toEqual({ ok: false, reason: 'constraints' });
  });

  it('varies the result between runs', () => {
    const list = names(12);
    const first = generateTeams({ names: list, teamCount: 3, random: seeded(1) });
    const second = generateTeams({ names: list, teamCount: 3, random: seeded(2) });
    expect(first).not.toEqual(second);
  });
});
