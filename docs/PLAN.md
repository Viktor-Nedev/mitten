# Mitten: build plan

## The problem
Some cancer treatments change what cold does to a body.

- After **oxaliplatin**, cold air, a cold tap or the inside of a fridge can set off tingling, pain or throat tightness. Patients are told to avoid cold for about five days after *each* dose.
- **Numb hands and feet** may not notice frostbite, a burn from a heat pack, or an icy step.
- With **low blood counts**, shivering can be a fever, and a fever during chemo is an emergency. In winter it is easy to blame the weather.
- **Hair loss, tiredness, sore skin and easy bruising** each change what "dress warm" means.

A normal weather app knows none of this. The advice arrives as a leaflet, and it changes with the day of the cycle.

## The idea
One app that joins three things: the live forecast, the day of the treatment cycle, and the side effects this person has.

**World:** everything is knitted. Knitted hats and scarves are what people give someone in treatment, and a "temperature blanket" (one row per day, coloured by the weather) is a real knitting tradition.

| Content | Object |
|---|---|
| Today's feels-like temperature | Numerals knitted into a winter sweater scene |
| Verdicts, forms, answers | Labels sewn on with visible stitches |
| Navigation | Balls of yarn, one colour per room of the app |
| What to wear | A knitted doll you dress |
| Cold traps at home | A knitted house that warms up room by room |
| Diary | A scarf that grows one band a day |

## Steps
1. **Research.** Read patient guidance and weather documentation; every medical statement in the app gets a source.
2. **Logic, no screen.** Pure functions with tests:
   - `cycle` day of cycle, next treatment, cold window
   - `weather` forecast parsing, wind chill, time at the place
   - `caution` a level from 0 to 3 for any hour, with the reasons
   - `outing` the gentlest window for an errand
   - `wear` the clothes list, with a reason for each item
   - `check` "is it the cold, or is it a call?"
   - `learn` personal cold line from the diary
   - `scarf` day bands, yarn colours, written pattern
3. **Knit engine.** A WebGL shader that turns a tiny picture into stockinette stitches, shared by all canvases, with a plain canvas fallback.
4. **Pictures.** Landscape, doll, house, scarf. All drawn in code. The welcome page adds a few felt and wood images.
5. **Screens.** Welcome, setup, Today, Go out, Check, Home, Scarf.
6. **Access.** Keyboard, screen reader names, contrast, large targets, reduced motion, a pause button, 360 px screens.
7. **Offline.** Installable, last forecast kept, all data on the device.
8. **Verify.** Tests, a real browser on desktop and phone sizes, live API.
9. **Hand in.** README, abstract under 300 words, three-minute video script.

## Second round: a tool for every day

Plan, go out, note it, show it, let others help.

- **Plan:** fourteen days with weather and cycle day, appointments, calendar export.
- **Go out:** a halfway timer that survives a reload and ends with "did the cold hurt?".
- **Note:** a ten-second check-in. Readings outside the safe range go to the check.
- **Show:** the diary by cycle day, questions for the next visit, one page to print, a wallet card.
- **Help:** a page inside a link, with only the jobs and notes the patient picked.

## Safety rules for the logic
- Advice is fixed rules, never generated text.
- The diary can only make Mitten **more** careful, never less.
- A missing thermometer reading together with chills counts as a possible fever.
- When sources disagree, the more careful number is the default, and the person can enter the one their team gave them.
- Numbers that come from us and not from a source are labelled as such.

## How it maps to the judging
| Criterion | Weight | Answer |
|---|---|---|
| Problem relevance | 20% | Cold sensitivity, numbness and fever-or-cold confusion are specific to winter and treatment |
| Technical execution | 35% | Own knit renderer, live forecast, tested rule engine, offline |
| Feasibility and impact | 30% | Free data, no server, no account, runs on any phone |
| Category fit | 15% | Patient Experience & Support |
