import type { Team } from './teams';

export function formatTeamText(team: Team): string {
  const lines = team.members.map((member, index) =>
    team.captain !== null && index === 0 ? `${member} (captain)` : member,
  );
  return [`${team.name} (${team.members.length})`, ...lines.map((line) => `- ${line}`)].join('\n');
}

export function formatTeamsText(teams: readonly Team[]): string {
  return teams.map(formatTeamText).join('\n\n');
}

function csvCell(value: string): string {
  // Neutralise spreadsheet formulas and quote every cell.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function formatTeamsCsv(teams: readonly Team[]): string {
  const rows = [['Team', 'Name', 'Captain']];
  for (const team of teams) {
    team.members.forEach((member, index) => {
      rows.push([team.name, member, team.captain !== null && index === 0 ? 'Yes' : '']);
    });
  }
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
