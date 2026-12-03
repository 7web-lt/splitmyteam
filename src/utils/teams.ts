import { defaultRandom, randomInt, shuffle, type RandomFn } from './shuffle';
import { normalizeName } from './validation';

export interface Team {
  name: string;
  members: string[];
  /** When set, the captain is also members[0]. */
  captain: string | null;
}

export interface GenerateOptions {
  names: readonly string[];
  teamCount: number;
  /** Groups of normalized names whose members must all be in different teams. */
  avoidGroups?: readonly (readonly string[])[];
  captains?: boolean;
  teamLabel?: string;
  random?: RandomFn;
  maxAttempts?: number;
}

export type GenerateResult = { ok: true; teams: Team[] } | { ok: false; reason: 'constraints' };

/** Balanced sizes: the difference between the largest and smallest team is at most 1. */
export function teamSizes(total: number, teamCount: number): number[] {
  const base = Math.floor(total / teamCount);
  const extra = total % teamCount;
  return Array.from({ length: teamCount }, (_, i) => base + (i < extra ? 1 : 0));
}

function conflictMatrix(names: readonly string[], groups: readonly (readonly string[])[]): Set<number>[] {
  const conflicts = names.map(() => new Set<number>());
  const keys = names.map(normalizeName);
  for (const group of groups) {
    const groupKeys = new Set(group);
    const people = keys.flatMap((key, index) => (groupKeys.has(key) ? [index] : []));
    for (const a of people) {
      for (const b of people) {
        if (a !== b) conflicts[a].add(b);
      }
    }
  }
  return conflicts;
}

function assignWithConstraints(
  sizes: number[],
  conflicts: Set<number>[],
  random: RandomFn,
  maxAttempts: number,
): number[][] | null {
  const people = conflicts.map((_, index) => index);
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    // Place the most constrained people first, in random order within the same degree.
    const order = shuffle(people, random).sort((a, b) => conflicts[b].size - conflicts[a].size);
    const buckets: number[][] = sizes.map(() => []);
    let failed = false;
    for (const person of order) {
      const options = buckets
        .map((bucket, index) => ({ bucket, index }))
        .filter(({ bucket, index }) => bucket.length < sizes[index] && !bucket.some((m) => conflicts[person].has(m)));
      if (options.length === 0) {
        failed = true;
        break;
      }
      options[randomInt(options.length, random)].bucket.push(person);
    }
    if (!failed) return buckets;
  }
  return null;
}

export function generateTeams({
  names,
  teamCount,
  avoidGroups = [],
  captains = false,
  teamLabel = 'Team',
  random = defaultRandom,
  maxAttempts = 500,
}: GenerateOptions): GenerateResult {
  const sizes = shuffle(teamSizes(names.length, teamCount), random);
  let buckets: number[][];

  if (avoidGroups.length === 0) {
    const order = shuffle(
      names.map((_, index) => index),
      random,
    );
    let offset = 0;
    buckets = sizes.map((size) => order.slice(offset, (offset += size)));
  } else {
    const assigned = assignWithConstraints(sizes, conflictMatrix(names, avoidGroups), random, maxAttempts);
    if (!assigned) return { ok: false, reason: 'constraints' };
    buckets = assigned;
  }

  // Keep larger teams first so "4, 4, 3" reads naturally.
  buckets.sort((a, b) => b.length - a.length);

  const teams = buckets.map((bucket, index): Team => {
    const members = shuffle(bucket, random).map((person) => names[person]);
    let captain: string | null = null;
    if (captains && members.length > 0) {
      const [picked] = members.splice(randomInt(members.length, random), 1);
      members.unshift(picked);
      captain = picked;
    }
    return { name: `${teamLabel} ${index + 1}`, members, captain };
  });

  return { ok: true, teams };
}
