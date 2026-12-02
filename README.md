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
Generated code targets the community package used by the kit,
`github:tinkertanker/pxt-iot-environment-kit` (dependencies: SSD1306 OLED, DS1307 RTC, ESP8266 IoT).
Function names were checked against that package's source on 2026-12-02. If a newer version renames
something, edit the `ts` templates in `src/blocks/kit.ts`.
