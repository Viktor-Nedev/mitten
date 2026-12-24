# Mitten

**A knitted winter companion for people in cancer treatment.**
CodeTheCure Winter Hackathon 2026, category: Patient Experience & Support.

**Live demo: https://viktor-nedev.github.io/mitten/**

![Today: minus four degrees knitted into a winter scene, next to the advice to stay in](docs/screens/today.png)

## The problem

Some cancer treatments change what cold does to a body. After each dose of oxaliplatin, patients are told to avoid cold air, cold drinks and cold objects for about five days. Numb hands may not notice frostbite. And with low blood counts, the shiver you blame on the weather may be a fever, which during chemo is an emergency.

A weather app knows none of this, and the hospital leaflet does not know the weather.

## What Mitten does

| Screen | What you get |
|---|---|
| **Today** | One plain answer, from "a gentle day to be out" to "stay in if you can", with the reasons. Tap another day of your cycle to see how the same weather would feel to you then. |
| **Go out** | The gentlest time today or in the next two days for an errand of your length, a clothes list with a reason for each item, and a ready message to ask someone for help. |
| **Check** | "Is it the cold, or is it a call?" Three questions, a clear result, a call button, and the words to say on the phone. |
| **Home** | Nine cold traps in a knitted house. Sort one and its room turns warm. |
| **Scarf** | Each day becomes a stripe in the colour of its weather, with treatments and hard days marked. Save it as a picture, print the diary for your care team, or copy the real knitting pattern. |

| | |
|---|---|
| ![A knitted person dressed for the cold](docs/screens/out.png) | ![A knitted house with warm and cold rooms](docs/screens/home.png) |

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev
```

`npm test` runs the logic tests. `npm run build` writes a static site to `dist/` that works on any host.

Press **Try an example** to look around with a made-up person and forecast.

## How it works

- **The knitting is live.** Every scene is painted as a tiny picture, one pixel per stitch. A WebGL shader then turns each pixel into a V-shaped stitch with yarn shading, and it moves at eight frames a second like stop motion. The knitted pictures are not image files. The felt forest, mug, clothespins and felt background on the welcome page are images. Without WebGL, a canvas version draws the same stitches. See [`src/knit`](src/knit).
- **The advice is fixed rules.** Pure functions combine the forecast, the cycle day and the side effects. See [`src/lib`](src/lib).
- **The forecast** comes from Open-Meteo, with no key. The last one is kept for when you are offline.
- **No server, no account.** Your details and diary stay in the browser. Only the town you search for and its rounded coordinates are sent, to Open-Meteo.
- Plain JavaScript and Vite, with no runtime libraries: about 29 KB of script, compressed.

## Safety choices

- The diary can make Mitten more careful, never less.
- Shivering without a temperature reading counts as a possible fever.
- 38°C (100.4°F) always means call, whatever number you enter. The default is 37.5°C, the more careful of the published lines.
- The tests check that no symptom is ever answered with "fine", and that adding a symptom never lowers the result.
- Movement can be paused, and it is off for people who ask their device for reduced motion.

## Limits

- Mitten gives general information. It is not a medical device or a diagnosis, and no clinician has reviewed it yet. That review is the first step before real use.
- The two starting "cold lines" (feels like 10°C on sensitive days, 0°C on others) are our own careful choice. No source we found gives a number. People can change them.
- It has not been tested with patients yet.

## Sources

Medical and safety statements link to their source inside the app: MedlinePlus, Macmillan Cancer Support, the US National Cancer Institute, the CDC and the US National Weather Service. The full list is in [`src/lib/sources.js`](src/lib/sources.js).

Weather data by [Open-Meteo.com](https://open-meteo.com/) and places by [GeoNames](https://www.geonames.org/), both CC BY 4.0. Fonts: Caprasimo and Atkinson Hyperlegible Next, SIL Open Font License.

## License

[MIT](LICENSE)
