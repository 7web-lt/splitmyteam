import { describe, expect, it } from 'vitest';
import { formatTeamsCsv, formatTeamsText } from '../src/utils/format';
import { decodeShareHash, encodeShareHash, type SharedState } from '../src/utils/share';

const state: SharedState = {
  teams: [
    { name: 'Team 1', members: ['Žydrūnas', 'Ann "AJ" Lee'], captain: 'Žydrūnas' },
    { name: 'Team 2', members: ['=SUM(A1)', 'Bo'], captain: null },
  ],
  mode: 'teams',
  value: 2,
  captains: true,
  avoid: 'Bo, Žydrūnas',
};

describe('format', () => {
  it('formats plain text with captains', () => {
    expect(formatTeamsText(state.teams)).toBe(
      'Team 1 (2)\n- Žydrūnas (captain)\n- Ann "AJ" Lee\n\nTeam 2 (2)\n- =SUM(A1)\n- Bo',
    );
  });

  it('formats CSV with quoting and formula protection', () => {
    expect(formatTeamsCsv(state.teams)).toBe(
      '"Team","Name","Captain"\r\n' +
        '"Team 1","Žydrūnas","Yes"\r\n' +
        '"Team 1","Ann ""AJ"" Lee",""\r\n' +
        '"Team 2","\'=SUM(A1)",""\r\n' +
        '"Team 2","Bo",""\r\n',
    );
  });
});

describe('share links', () => {
  it('round-trips unicode state through the URL fragment', () => {
    const hash = encodeShareHash(state);
    expect(hash).toMatch(/^#s=[A-Za-z0-9_-]+$/);
    expect(decodeShareHash(hash)).toEqual(state);
  });

  it('rejects malformed fragments', () => {
    expect(decodeShareHash('')).toBeNull();
    expect(decodeShareHash('#s=not-base64!!')).toBeNull();
    expect(decodeShareHash('#s=' + btoa('{"v":2}'))).toBeNull();
    expect(decodeShareHash('#other=1')).toBeNull();
  });
});
