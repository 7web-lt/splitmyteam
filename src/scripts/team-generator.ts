import { track } from '../utils/analytics';
import { formatTeamText, formatTeamsCsv, formatTeamsText } from '../utils/format';
import { decodeShareHash, encodeShareHash, type SharedState } from '../utils/share';
import { generateTeams, teamSizes, type Team } from '../utils/teams';
import {
  parseAvoidGroups,
  parseNames,

  validateSettings,
  type Field,
  type SplitMode,
  type ValidationError,
} from '../utils/validation';

const TEAM_COLORS = ['#5b3cc4', '#f0665a', '#14b8a6', '#f59e0b', '#0ea5e9', '#ec4899', '#84cc16', '#8b5cf6'];

const SAMPLE_NAMES = [
  'Olivia', 'Liam', 'Emma', 'Noah', 'Ava', 'Lucas', 'Mia', 'Ethan', 'Sofia', 'Mason', 'Isla', 'Leo',
];

function describeSizes(sizes: number[], unit: string): string {
  const counts = new Map<number, number>();
  sizes.forEach((size) => counts.set(size, (counts.get(size) ?? 0) + 1));
  return [...counts.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([size, count]) => `${count} ${unit}${count === 1 ? '' : 's'} of ${size}`)
    .join(' + ');
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

function download(filename: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function initTeamGenerator(root: HTMLElement): void {
  const unit = root.dataset.unit ?? 'team';
  const unitTitle = root.dataset.unitTitle ?? 'Team';
  const $ = <T extends Element>(selector: string) => root.querySelector<T>(selector)!;

  const form = $<HTMLFormElement>('[data-form]');
  const namesInput = $<HTMLTextAreaElement>('#names');
  const valueInput = $<HTMLInputElement>('#split-value');
  const valueLabel = $<HTMLLabelElement>('[data-value-label]');
  const avoidInput = $<HTMLTextAreaElement>('#avoid');
  const avoidDetails = $<HTMLDetailsElement>('[data-avoid-details]');
  const captainsInput = form.elements.namedItem('captains') as HTMLInputElement;
  const countBadge = $<HTMLElement>('[data-count]');
  const preview = $<HTMLElement>('[data-preview]');
  const summary = $<HTMLElement>('[data-summary]');
  const status = $<HTMLElement>('[data-status]');
  const empty = $<HTMLElement>('[data-empty]');
  const list = $<HTMLOListElement>('[data-team-list]');
  const results = $<HTMLElement>('[data-results]');
  const teamTemplate = $<HTMLTemplateElement>('[data-team-template]');
  const captainTemplate = $<HTMLTemplateElement>('[data-captain-template]');
  const resultButtons = root.querySelectorAll<HTMLButtonElement>(
    '[data-action="shuffle"], [data-action="copy-all"], [data-action="export-txt"], [data-action="export-csv"], [data-action="share"]',
  );

  const errorFields: Record<Field, { input: HTMLElement; message: HTMLElement }> = {
    names: { input: namesInput, message: $('[data-error="names"]') },
    value: { input: valueInput, message: $('[data-error="value"]') },
    avoid: { input: avoidInput, message: $('[data-error="avoid"]') },
  };

  let teams: Team[] = [];
  /** The settings that produced the current teams, used for share links. */
  let draw: SharedState | null = null;
  let statusTimer: number | undefined;

  const mode = (): SplitMode => ((form.elements.namedItem('mode') as RadioNodeList).value === 'size' ? 'size' : 'teams');
  const setMode = (value: SplitMode) => {
    (form.elements.namedItem('mode') as RadioNodeList).value = value;
  };

  function showStatus(message: string): void {
    status.textContent = message;
    status.hidden = false;
    window.clearTimeout(statusTimer);
    statusTimer = window.setTimeout(() => (status.hidden = true), 4000);
  }

  function clearErrors(): void {
    for (const { input, message } of Object.values(errorFields)) {
      input.removeAttribute('aria-invalid');
      message.hidden = true;
      message.textContent = '';
    }
  }

  function showErrors(errors: ValidationError[]): void {
    clearErrors();
    for (const error of errors) {
      const { input, message } = errorFields[error.field];
      input.setAttribute('aria-invalid', 'true');
      message.textContent = message.textContent ? `${message.textContent} ${error.message}` : error.message;
      message.hidden = false;
    }
    if (errors.some((error) => error.field === 'avoid')) avoidDetails.open = true;
    errorFields[errors[0].field].input.focus();
    track('validation_error', { field: errors[0].field });
  }

  function updateCounts(): void {
    const total = parseNames(namesInput.value).length;
    countBadge.textContent = `${total} participant${total === 1 ? '' : 's'} detected`;
    valueLabel.textContent = mode() === 'teams' ? `Number of ${unit}s` : `People per ${unit}`;

    const value = Number(valueInput.value);
    const check = validateSettings({ names: Array(total).fill('x'), mode: mode(), value, unit });
    preview.textContent = check.ok ? `→ ${describeSizes(teamSizes(total, check.teamCount), unit)}` : '';
  }

  function setResultButtons(enabled: boolean): void {
    resultButtons.forEach((button) => (button.disabled = !enabled));
  }

  function render(next: Team[]): void {
    teams = next;
    list.replaceChildren(
      ...teams.map((team, index) => {
        const node = teamTemplate.content.firstElementChild!.cloneNode(true) as HTMLLIElement;
        node.dataset.index = String(index);
        const color = TEAM_COLORS[index % TEAM_COLORS.length];
        node.querySelector<HTMLElement>('[data-team-dot]')!.style.background = color;
        node.style.borderTop = `4px solid ${color}`;
        node.querySelector('[data-team-name]')!.textContent = team.name;
        node.querySelector('[data-team-count]')!.textContent = String(team.members.length);
        node.querySelector('[data-action="copy-team"]')!.setAttribute('aria-label', `Copy ${team.name}`);
        const members = node.querySelector('[data-team-members]')!;
        team.members.forEach((member, memberIndex) => {
          const item = document.createElement('li');
          item.className = 'flex items-center justify-between gap-2 rounded-xl bg-canvas/70 px-3 py-1.5 text-sm';
          const name = document.createElement('span');
          name.className = 'min-w-0 break-words';
          name.textContent = member;
          item.append(name);
          if (team.captain !== null && memberIndex === 0) {
            item.append(captainTemplate.content.firstElementChild!.cloneNode(true));
          }
          members.append(item);
        });
        return node;
      }),
    );

    const total = teams.reduce((sum, team) => sum + team.members.length, 0);
    summary.textContent = `${total} people in ${teams.length} ${unit}s · ${describeSizes(
      teams.map((team) => team.members.length),
      unit,
    )}`;
    empty.hidden = true;
    list.hidden = false;
    setResultButtons(true);
  }

  function resetResults(): void {
    teams = [];
    draw = null;
    list.replaceChildren();
    list.hidden = true;
    empty.hidden = false;
    summary.textContent = 'Results appear here.';
    setResultButtons(false);
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  }

  function generate(event: 'teams_generate' | 'teams_shuffle'): void {
    const names = parseNames(namesInput.value);
    const value = Number(valueInput.value);
    const settings = validateSettings({ names, mode: mode(), value, unit });
    if (!settings.ok) return showErrors(settings.errors);

    const avoid = parseAvoidGroups(avoidInput.value, names, settings.teamCount, unit);
    if (!avoid.ok) return showErrors(avoid.errors);

    const result = generateTeams({
      names,
      teamCount: settings.teamCount,
      avoidGroups: avoid.groups,
      captains: captainsInput.checked,
      teamLabel: unitTitle,
    });
    if (!result.ok) {
      return showErrors([
        {
          field: 'avoid',
          message: `These “keep apart” rules can’t all be met with ${settings.teamCount} ${unit}s. Remove a rule or add more ${unit}s.`,
        },
      ]);
    }

    clearErrors();
    render(result.teams);
    draw = { teams: result.teams, mode: mode(), value, captains: captainsInput.checked, avoid: avoidInput.value };
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    showStatus(event === 'teams_shuffle' ? `${unitTitle}s shuffled.` : `${settings.teamCount} ${unit}s created.`);
    track(event, { participants: names.length, teams: settings.teamCount, mode: mode(), captains: captainsInput.checked ? 1 : 0, rules: avoid.groups.length });

    if (event === 'teams_generate' && window.matchMedia('(max-width: 1023px)').matches) {
      results.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    generate('teams_generate');
  });

  form.addEventListener('input', updateCounts);
  form.addEventListener('change', updateCounts);

  root.addEventListener('click', async (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-action]');
    if (!button || button.disabled) return;

    switch (button.dataset.action) {
      case 'sample':
        namesInput.value = SAMPLE_NAMES.join('\n');
        clearErrors();
        updateCounts();
        break;
      case 'clear':
        namesInput.value = '';
        avoidInput.value = '';
        clearErrors();
        resetResults();
        updateCounts();
        namesInput.focus();
        break;
      case 'increment':
      case 'decrement': {
        const current = Number.isFinite(Number(valueInput.value)) ? Math.round(Number(valueInput.value)) : 2;
        const next = Math.max(1, Math.min(500, current + (button.dataset.action === 'increment' ? 1 : -1)));
        valueInput.value = String(next);
        updateCounts();
        break;
      }
      case 'shuffle':
        generate('teams_shuffle');
        break;
      case 'copy-all':
        showStatus((await copyText(formatTeamsText(teams))) ? `All ${unit}s copied.` : 'Copy failed. Select the text manually.');
        track('teams_copy', { scope: 'all' });
        break;
      case 'copy-team': {
        const index = Number(button.closest<HTMLElement>('[data-team]')?.dataset.index);
        const team = teams[index];
        if (!team) return;
        showStatus((await copyText(formatTeamText(team))) ? `${team.name} copied.` : 'Copy failed.');
        track('teams_copy', { scope: 'team' });
        break;
      }
      case 'export-txt':
        download(`splitmyteam-${unit}s.txt`, formatTeamsText(teams) + '\n', 'text/plain;charset=utf-8');
        track('teams_export', { format: 'txt' });
        break;
      case 'export-csv':
        download(`splitmyteam-${unit}s.csv`, '\ufeff' + formatTeamsCsv(teams), 'text/csv;charset=utf-8');
        track('teams_export', { format: 'csv' });
        break;
      case 'share': {
        if (!draw) return;
        const hash = encodeShareHash(draw);
        if (!decodeShareHash(hash)) {
          showStatus('These teams are too large for a share link. Use Copy all or Export instead.');
          break;
        }
        history.replaceState(null, '', location.pathname + location.search + hash);
        const copied = await copyText(location.href);
        showStatus(copied ? 'Share link copied. Anyone with the link sees these exact teams.' : 'Link added to the address bar.');
        track('teams_share');
        break;
      }
    }
  });

  const shared = decodeShareHash(location.hash);
  if (shared) {
    namesInput.value = shared.teams.flatMap((team) => team.members).join('\n');
    setMode(shared.mode);
    valueInput.value = String(shared.value);
    captainsInput.checked = shared.captains;
    avoidInput.value = shared.avoid;
    if (shared.avoid.trim()) avoidDetails.open = true;
    render(shared.teams);
    draw = shared;
    showStatus(`Showing shared ${unit}s. Press Shuffle to make new ones.`);
  }

  updateCounts();
}

