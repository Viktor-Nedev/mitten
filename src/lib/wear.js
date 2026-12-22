import { cycleInfo } from './cycle.js';

/** What to put on for this hour, and why. `slot` is the piece the doll wears. */
export function wearList(hour, profile) {
  const f = profile.flags ?? {};
  const sensitive = f.cold && cycleInfo(profile, hour.time.slice(0, 10))?.inColdWindow;
  const cold = hour.feels <= 10;
  const items = [];
  const add = (slot, name, why, source) => items.push({ slot, name, why, source });

  if (cold || f.hair) add('hat', f.hair ? 'Soft cotton or light wool hat' : 'Warm hat', f.hair ? 'Your scalp can feel cold and wind more, even indoors.' : 'Keeps the heat in.', f.hair ? 'macHair' : 'cdcWinter');
  if (cold || sensitive) add('scarf', sensitive ? 'Scarf over your nose and mouth' : 'Scarf', sensitive ? 'Breathing through it takes the edge off the air, which can otherwise tighten your throat.' : 'Covers the gap at your neck.', sensitive ? 'macOx' : 'cdcWinter');
  if (cold || sensitive) add('gloves', 'Mittens, on before you open the door', sensitive ? 'Cold handles, keys and railings can hurt to touch.' : f.numb ? 'Numb fingers will not tell you they are freezing.' : 'Hands cool first.', sensitive ? 'medline' : f.numb ? 'macNerve' : 'cdcWinter');
  if (hour.feels <= 15) add('coat', hour.kind === 'dry' ? 'Layers and a coat' : 'Layers and a waterproof coat', hour.kind === 'dry' ? 'You can take one off if you warm up.' : 'Getting wet makes you lose heat quickly.', 'cdcWinter');
  if (cold || hour.slippery) add('boots', hour.slippery ? 'Boots with grip, warm socks' : 'Well-fitting shoes, warm socks', f.numb ? 'Good soles help when your feet feel less.' : hour.slippery ? 'The ground may be slippery.' : 'Dry, warm feet.', f.numb ? 'nciNerve' : hour.slippery ? null : 'cdcWinter');
  if (sensitive || cold) add('flask', sensitive ? 'A flask of something warm' : 'A warm drink', sensitive ? 'For now, nothing colder than room temperature.' : 'Something to hold and sip.', sensitive ? 'medline' : null);
  if (f.skin && hour.light && hour.uv >= 1) add(null, 'SPF 50 on your face', 'Treated skin can burn in winter sun too.', 'macSkin');
  if (f.skin) add(null, 'Unperfumed moisturiser', 'Put it on before you go. Cold, dry air is hard on sore skin.', 'macSkin');
  return items;
}

/** Common winter habits that can hurt this particular person. */
export function avoidList(profile, cyc) {
  const f = profile.flags ?? {};
  const out = [];
  if (cyc?.inColdWindow) out.push({ text: 'Iced drinks, ice cream, and food straight from the fridge.', source: 'medline' });
  if (f.numb) out.push({ text: 'Heat packs or hot water on numb skin. You may not feel a burn.', source: 'nciNerve' });
  if (f.infection) out.push({ text: 'Taking paracetamol or ibuprofen for a fever before you have spoken to your team. It can hide the fever.', source: 'nciInfection' });
  if (f.bruise) out.push({ text: 'Aspirin or ibuprofen, unless your team has agreed.', source: 'nciBleeding' });
  if (f.skin) out.push({ text: 'Long, hot showers to warm up. Use lukewarm water and pat dry.', source: 'macSkin' });
  return out;
}
