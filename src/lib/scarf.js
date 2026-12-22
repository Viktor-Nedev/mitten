/** Yarn by the day's lowest feels-like temperature, coldest first. */
export const YARNS = [
  { below: -15, name: 'Midnight', hex: '#1d1a4b' },
  { below: -10, name: 'Deep blue', hex: '#26389b' },
  { below: -5, name: 'Cobalt', hex: '#2f6ad0' },
  { below: 0, name: 'Ice', hex: '#74b4ea' },
  { below: 5, name: 'Snowdrop', hex: '#dcecf5' },
  { below: 10, name: 'Rosehip pink', hex: '#f39bb0' },
  { below: 15, name: 'Marigold', hex: '#f5b22d' },
  { below: Infinity, name: 'Mitten red', hex: '#d93a2b' },
];
export const yarnFor = (t) => YARNS.find((y) => t < y.below);
export const ROWS_PER_DAY = 4;

export function scarfDays(days, today, profile, log = []) {
  return days.filter((d) => d.date <= today).map((d) => {
    const marks = log.filter((e) => e.date === d.date && e.type === 'cold');
    return { ...d, yarn: yarnFor(d.low), treatment: d.date === profile.lastTreatment || Boolean(profile.treatments?.includes(d.date)), sense: Math.max(0, ...marks.map((e) => e.sense)) };
  });
}

/** The scarf as a real knitting pattern, newest day last. */
export function writtenPattern(rows, fmt) {
  const lines = [
    'YOUR WINTER, KNITTED', '',
    'Cast on 36 stitches. Work in stockinette: knit one row, purl one row.',
    `Each day is ${ROWS_PER_DAY} rows, in the yarn for that day's lowest feels-like temperature.`, '',
  ];
  let row = 1;
  for (let i = 0; i < rows.length;) {
    let j = i;
    while (j < rows.length && rows[j].yarn === rows[i].yarn && !rows[j].treatment === !rows[i].treatment) j++;
    const end = row + (j - i) * ROWS_PER_DAY - 1;
    const span = rows[i].date === rows[j - 1].date ? rows[i].date : `${rows[i].date} to ${rows[j - 1].date}`;
    lines.push(`Rows ${row}–${end}: ${rows[i].yarn.name}  (${span}, low ${fmt(Math.min(...rows.slice(i, j).map((r) => r.low)))})${rows[i].treatment ? '  Treatment day: add a white stitch every 4th stitch.' : ''}`);
    row = end + 1; i = j;
  }
  lines.push('', 'Bind off. Weave in the ends.');
  return lines.join('\n');
}
