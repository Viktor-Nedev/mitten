import { TASKS, TELL } from './kit.js';

// A page for a friend, carried whole inside the link. Whatever arrives in a link is untrusted, so reading it is strict.
const MAX = 2400, NAME = 40, NOTE = 280;
// eslint-disable-next-line no-control-regex
const clean = (v, max) => (typeof v === 'string' ? [...v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim()].slice(0, max).join('') : '');
const known = (ids, list) => (Array.isArray(ids) ? list.filter((x) => ids.includes(x.id)).map((x) => x.id) : []);
const isDate = (s) => typeof s === 'string' && /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s);

const tidy = (o) => ({ date: isDate(o.d) ? o.d : null, name: clean(o.n, NAME), note: clean(o.m, NOTE), tasks: known(o.t, TASKS), tell: known(o.k, TELL) });

export function encodeHelp({ date, name = '', note = '', tasks = [], tell = [] }) {
  const o = tidy({ d: date, n: name, m: note, t: tasks, k: tell });
  const bytes = new TextEncoder().encode(JSON.stringify({ v: 1, d: o.date, n: o.name, m: o.note, t: o.tasks, k: o.tell }));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

/** The page's content, or null for anything that is not a link Mitten could have made. */
export function decodeHelp(text) {
  if (typeof text !== 'string' || !text || text.length > MAX || !/^[\w-]+$/.test(text)) return null;
  try {
    const raw = atob(text.replaceAll('-', '+').replaceAll('_', '/'));
    const o = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))));
    if (!o || typeof o !== 'object' || o.v !== 1) return null;
    const page = tidy(o);
    return page.date && page.tasks.length ? page : null;
  } catch { return null; }
}
