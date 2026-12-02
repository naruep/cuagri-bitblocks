# CUAgri BitBlocks

Block-coding web app (Thai/English, installable PWA) for agriculture students with no programming
background, using only the **ELECFREAKS Smart Science IoT Kit** (IoT:bit + soil, water level, light, noise,
dust, ultrasonic, PIR, BME280, OLED, servo) and a micro:bit.

## Features
- **Block editor** (Blockly) limited to the kit: micro:bit, sensors, OLED, servo, RTC, simulated SmartIoT.
- **Simulator** in the browser: virtual micro:bit (LEDs, A/B), OLED, servo dial, sensor sliders,
  scenarios (dry soil, empty tank, intruder, hot day), live charts, simulated SmartIoT console, 1x–100x speed.
- **Export to MakeCode**: live TypeScript, copy/download, step-by-step instructions.
- **Wiring guide**: animated SVG per module, pin-conflict checker for your program.
- **8 lessons** with auto-check: the student's blocks are run against scripted scenarios in the simulator.
- Offline use (PWA), projects saved in the browser and as `.json` files.

## Develop
```powershell
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
```
Open `http://localhost:5173/?selftest` to run the lesson self-test (every lesson solution must pass all
checks and every starter must not).

## Layout
| Path | What |
|---|---|
| `src/blocks/kit.ts` | kit blocks: Blockly definition + MakeCode TypeScript for each |
| `src/blocks/common.ts`, `generator.ts` | built-in block generators, MakeCode generator |
| `src/sim/` | `runtime.ts` virtual-time simulator, `simgen.ts` blocks → async JS, `SimPanel.tsx` |
| `src/lessons/` | lessons, headless checker, panel |
| `src/wiring/` | module/port data, animated diagram |
| `src/i18n.ts` | Thai/English strings |
| `deploy/`, `.github/workflows/` | GitHub Pages workflow, server deploy script, nginx config |
| `docs/` | plan, deployment guide, teacher guide |

## MakeCode export
The **Export** button downloads a MakeCode project file (`.mkcd`: plain JSON containing `main.ts` and a `pxt.json`
that depends on `github:tinkertanker/pxt-iot-environment-kit#v5.6.6`). In MakeCode: Import -> Import File (or drag
the file onto the page); the extension (and its OLED / RTC / ESP8266 dependencies) is added automatically, then
press Download to get the `.hex`.

Verified against makecode.microbit.org: the file imports as a JavaScript project with no errors. Format source:
microsoft/pxt `webapp/src/app.tsx` (a file whose first byte is `{` is read as plain JSON, no LZMA needed;
shape `{ meta: { cloudId, editor, name }, source: "<JSON string of the project files>" }`).
The code can also be copied for a manual paste. Function names follow that package's source; if a newer version
renames something, edit the `ts` templates in `src/blocks/kit.ts` and bump `EXTENSION_DEP` in `src/export/mkcd.ts`.
