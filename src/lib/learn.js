import { cycleInfo } from './cycle.js';
import { DEFAULT_LINES } from './caution.js';

const MARGIN = 2;

/**
 * A personal cold line for the sensitive days and for the rest.
 * The diary can only RAISE a line (more careful). A run of good days never lowers it.
 */
export function personalLines(profile, log = []) {
  const base = { lineIn: profile.lineIn ?? DEFAULT_LINES.lineIn, lineOut: profile.lineOut ?? DEFAULT_LINES.lineOut };
  const out = { ...base, learnedIn: false, learnedOut: false };
  for (const e of log) {
    if (e.type !== 'cold' || e.where !== 'outside' || e.sense < 2 || e.feels == null) continue;
    const inside = cycleInfo(profile, e.date)?.inColdWindow;
    const [line, flag] = inside ? ['lineIn', 'learnedIn'] : ['lineOut', 'learnedOut'];
    const value = Math.min(18, Math.round(e.feels + MARGIN));
    if (value > out[line]) { out[line] = value; out[flag] = true; }
  }
  return out;
}
