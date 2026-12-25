import { formatDateDisplay, formatDuration } from './date';

export async function shareText(title: string, text: string): Promise<'shared' | 'copied' | 'failed'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch (err) {
      // User canceled share sheet — treat gracefully without error
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'failed';
      }
    }
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return 'copied';
    } catch {
      return 'failed';
    }
  }
  return 'failed';
}

export function buildDailySummaryText(opts: {
  dateKey: string;
  done: number;
  total: number;
  streak: number;
  cwDone: boolean;
  suDone: boolean;
  wsDone: boolean;
  ngDone: boolean;
}): string {
  const squares = [
    opts.cwDone ? '🟩' : '⬜',
    opts.suDone ? '🟦' : '⬜',
    opts.wsDone ? '🟨' : '⬜',
    opts.ngDone ? '🟧' : '⬜',
  ].join('');
  return `PauseGrid · ${formatDateDisplay(opts.dateKey)}\n${squares} ${opts.done}/${opts.total} daily\n🔥 ${opts.streak}d streak\nhttps://techbuzzs.github.io/PauseGrid/`;
}

export function buildGameResultText(game: string, detail: string, elapsedSeconds?: number, streak?: number): string {
  const parts = [`PauseGrid · ${game}`, detail];
  if (elapsedSeconds !== undefined && elapsedSeconds > 0) parts.push(`⏱ ${formatDuration(elapsedSeconds)}`);
  if (streak !== undefined && streak > 0) parts.push(`🔥 ${streak}d streak`);
  return parts.join('\n');
}
