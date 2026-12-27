// Lists people tick off or send to someone else. Anything medical has a source; the rest is plain common sense.

/** Things a friend can do. `how` is shown to the friend. */
export const TASKS = [
  { id: 'shop', icon: 'bag', label: 'Bring some shopping', how: 'Bring it inside and put the cold things in the fridge yourself.', source: 'macOx' },
  { id: 'cook', icon: 'soup', label: 'Bring a warm meal', how: 'Something that only needs heating up. Cook meat, fish and eggs all the way through.', source: 'nciInfection' },
  { id: 'lift', icon: 'car', label: 'Give me a lift', how: 'Warm the car up first, and stop right at the door.' },
  { id: 'walk', icon: 'boots', label: 'Come out with me', how: 'Go at my pace, and offer an arm where the ground is slippery.', source: 'nciNerve' },
  { id: 'snow', icon: 'shovel', label: 'Clear the snow', how: 'The steps and the path to the gate, then grit or sand on top.' },
  { id: 'visit', icon: 'mug', label: 'Come and visit', how: 'Wash your hands when you arrive.', source: 'macInf' },
];

/** What a friend may be told. The person ticks these one by one; `flag` only sets the starting tick. */
export const TELL = [
  { id: 'cold', flag: 'cold', text: 'No iced drinks, ice cream or anything straight from the fridge.', source: 'medline' },
  { id: 'germs', flag: 'infection', text: 'If you have a cold, a sore throat or a stomach bug, please come another day.', source: 'macInf' },
  { id: 'tired', flag: 'tired', text: 'A short visit is a good visit. I may need to lie down.', source: 'nciFatigue' },
  { id: 'ask', flag: null, text: 'You do not have to talk about cancer. Tell me about your week.' },
];

/** Our own packing list, for a call that ends in "please come in". */
export const BAG = [
  { id: 'meds', text: 'List of my medicines and allergies' },
  { id: 'papers', text: 'Treatment card or hospital letters' },
  { id: 'phone', text: 'Phone charger with a long cable' },
  { id: 'warm', text: 'Hat, warm socks and a layer that opens at the front' },
  { id: 'wash', text: 'Toothbrush, lip balm, unscented cream' },
  { id: 'glasses', text: 'Glasses, hearing aids and their cases' },
  { id: 'keys', text: 'Someone who can feed the cat and hold a key' },
];

/** Worth having in before the next cold spell. */
export const SHELF = [
  { id: 'thermo', icon: 'thermo', name: 'A thermometer that works', why: 'It is how you tell a chill from a fever.', source: 'cdcFever' },
  { id: 'number', icon: 'phone', name: 'My team’s number in my phone', why: 'And on the fridge, for whoever is with you.', source: 'macOx' },
  { id: 'fridgegloves', icon: 'gloves', name: 'Gloves by the fridge', why: 'For opening it and for frozen food.', source: 'macOx' },
  { id: 'flask', icon: 'flask', name: 'A flask', why: 'Warm drinks stay warm, by the bed too.', source: 'medline' },
  { id: 'shoes', icon: 'boots', name: 'Indoor shoes with soft soles', why: 'They protect feet that feel less, and grip.', source: 'nciNerve' },
  { id: 'meals', icon: 'soup', name: 'A few ready meals', why: 'For the days when standing at a stove is too much.', source: 'macTired' },
  { id: 'grit', icon: 'shovel', name: 'Salt or grit by the door', why: 'So the first step out is not the slippery one.' },
  { id: 'spare', icon: 'bag', name: 'A few days of medicine in reserve', why: 'Ask your pharmacist early if snow is on the way.' },
];
