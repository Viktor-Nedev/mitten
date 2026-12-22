// "Is it the cold, or is it a call?"  Fixed rules. When in doubt, the answer is to call.

export const EMERGENCY = [
  { id: 'breath', label: 'Hard to breathe, or my throat is closing or swelling' },
  { id: 'chest', label: 'Chest pain' },
  { id: 'confused', label: 'Confused, slurring words, or very hard to wake' },
  { id: 'bleed', label: 'Bleeding that will not stop' },
];

export const FEELINGS = [
  { id: 'shiver', label: 'Shivering or chills' },
  { id: 'unwell', label: 'Generally unwell, or just not right' },
  { id: 'infect', label: 'Cough, sore throat, diarrhoea, or burning when I pee' },
  { id: 'throat', label: 'Odd or tight throat, jaw or tongue, but breathing is fine' },
  { id: 'tingle', label: 'Pins and needles, or pain when I touch cold things' },
  { id: 'patch', label: 'A patch of skin that is white, grey, waxy or numb' },
  { id: 'faint', label: 'Dizzy, faint, or exhausted' },
  { id: 'bruise', label: 'New bruises, nosebleeds, or tiny red spots' },
];

export const RESULTS = {
  emergency: { rank: 4, title: 'Call emergency services now' },
  call: { rank: 3, title: 'Call your care team now' },
  today: { rank: 2, title: 'Tell your care team today' },
  warm: { rank: 1, title: 'Warm up, then check again' },
  fine: { rank: 0, title: 'Nothing here points to a call' },
};

/**
 * @param answers { emergency: string[], feelings: string[], tempC: number|null }
 * @param ctx { feverC, inColdWindow }
 */
export function triage({ emergency = [], feelings = [], tempC = null }, { feverC = 37.5, inColdWindow = false } = {}) {
  const has = (id) => feelings.includes(id);
  const notes = [];
  const add = (result, text, source) => notes.push({ result, text, source });
  const fever = Math.min(feverC, 38); // a personal number may be lower than 38, never higher

  if (emergency.length) add('emergency', 'One of the signs you ticked needs help right away. Do not drive yourself.', emergency.includes('breath') ? 'macOx' : 'cdcWinter');

  if (tempC != null) {
    if (tempC < 35) add('emergency', 'A body temperature below 35°C (95°F) is an emergency.', 'cdcWinter');
    else if (tempC < 36) add('call', 'A temperature below 36°C (96.8°F) can be a sign of infection during treatment.', 'macOx');
    else if (tempC >= 38) add('call', 'This is a fever. During chemo a fever is a medical emergency, even if you feel all right.', 'cdcFever');
    else if (tempC >= fever) add('call', 'This is above the number at which you should call.', 'macOx');
  } else if (has('shiver')) {
    add('call', 'Shivering without a temperature reading could be a fever. Treat it as one until you know.', 'cdcFever');
  }

  if (has('unwell')) add('call', 'Feeling unwell counts, even with a normal temperature.', 'macOx');
  if (has('infect')) add('call', 'These can be signs of an infection.', 'nciInfection');
  if (has('faint')) add('call', 'Dizziness or exhaustion can mean your blood counts are low.', 'macOx');
  if (has('bruise')) add('call', 'New bruising or bleeding can mean your platelets are low.', 'macOx');
  if (has('patch')) add('call', 'This could be frostbite. Use warm, not hot, water. Do not rub it, and do not use a heat pad.', 'cdcWinter');
  if (has('throat')) add('call', inColdWindow
    ? 'Cold can tighten the throat in the days after oxaliplatin. Go somewhere warm and take slow breaths through your nose while you call. If breathing gets hard, call emergency services.'
    : 'A tight throat, jaw or tongue should be checked. If breathing gets hard, call emergency services.', 'macOx');
  if (has('tingle')) add('today', inColdWindow
    ? 'This is a known effect of cold after oxaliplatin. Get warm, and tell your team so they know how strong it is.'
    : 'Tingling outside the cold-sensitive days can be nerve trouble. Your team will want to know.', inColdWindow ? 'medline' : 'nciNerve');
  if (has('shiver') && tempC != null && tempC >= 36 && tempC < fever) add('warm', 'Your temperature is in the normal range, so this may simply be the cold. Put on layers, have a warm drink, and measure again in 30 minutes.', 'cdcFever');

  if (!notes.length) add('fine', tempC == null
    ? 'You ticked nothing worrying. A temperature reading would make this more certain.'
    : 'Your temperature is in the normal range and you ticked nothing worrying. Check again any time you feel warm, flushed or chilled.', 'cdcFever');

  notes.sort((a, b) => RESULTS[b.result].rank - RESULTS[a.result].rank);
  return { result: notes[0].result, notes };
}

const NUMBERS = { US: '911', CA: '911', MX: '911', GB: '999', IE: '112', AU: '000', NZ: '111', IN: '112', JP: '119', KR: '119', ZA: '112' };
const EU = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IT LV LT LU MT NL PL PT RO SK SI ES SE NO IS CH TR UA'.split(' ');
export const emergencyNumber = (cc) => NUMBERS[cc] ?? (EU.includes(cc) ? '112' : null);

/** A few sentences to read out on the phone. */
export function phoneScript({ feelings = [], emergency = [], tempC }, { cycle, fmtTemp }) {
  const low = (s) => s[0].toLowerCase() + s.slice(1);
  const lines = ['Hello, I am having cancer treatment and I need advice.'];
  if (cycle) lines.push(cycle.assumed ? 'I am not sure which day of my cycle I am on.' : cycle.day === 0 ? 'My last treatment was today.' : `My last treatment was ${cycle.day} day${cycle.day === 1 ? '' : 's'} ago.`);
  lines.push(tempC == null ? 'I have not been able to take my temperature.' : `My temperature is ${fmtTemp(tempC)}.`);
  const signs = [...EMERGENCY.filter((x) => emergency.includes(x.id)), ...FEELINGS.filter((x) => feelings.includes(x.id))].map((x) => low(x.label));
  if (signs.length) lines.push(`What I have noticed: ${signs.join('; ')}.`);
  lines.push('What should I do now?');
  return lines.join(' ');
}
