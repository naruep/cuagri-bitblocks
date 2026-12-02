# Teacher guide / คู่มืออาจารย์

## Suggested 3-session flow (about 2 h each)
| Session | Lessons | Goal |
|---|---|---|
| 1 | 1 Hello micro:bit, 2 Temperature on OLED | blocks, variables-free logic, reading a sensor, OLED |
| 2 | 3 Dry soil alert, 4 Water tank, 5 Greenhouse vent | if / else, thresholds, servo |
| 3 | 6 Farm watch, 7 Automatic irrigation, 8 SmartIoT | combine sensors, mini project, IoT concept |

Each lesson: **load starter → build in blocks → test in the Simulator (use scenarios) → press "Check my work"
→ wire the real kit (Wiring tab) → export to MakeCode and flash.** Students can open the hint or the
solution; the solution is meant for the teacher to demonstrate.

## Before class
- Install a CR1220 coin cell in each IoT:bit (RTC) and seat each micro:bit (V2 recommended) firmly.
- Power the IoT:bit over USB. Use a 2.4 GHz WiFi only if you do the optional real SmartIoT upload.
- In MakeCode add the extension once: paste `https://github.com/tinkertanker/pxt-iot-environment-kit`
  in the Extensions search box.
- Real-sensor calibration varies per unit: let students read the live value of the soil/water sensor in
  dry and wet conditions and adjust the thresholds (30 and 10 in the lessons) for their kit.

## iPad students (Bluetooth, no USB cable)
iPads cannot use a USB cable with the micro:bit, so students send programs through the official
micro:bit iOS app. The in-app guide (Export -> iPad tab, also under ? Help) has the steps. Pre-flight:
- [ ] iPad on iOS 13+; micro:bit app installed from the App Store; Bluetooth allowed for it
      (Settings -> micro:bit -> Bluetooth).
- [ ] Chrome installed (the hand-over from MakeCode to the app does not work from Safari).
- [ ] micro:bit V2 with fresh batteries or stable USB power (weak power breaks Bluetooth).
- [ ] Internet during import (MakeCode downloads the OLED/RTC/WiFi extension from GitHub).
- [ ] Each program needs Bluetooth mode again: reset x3, or hold A+B and press reset.
- [ ] If a board never pairs: flash a fresh program (e.g. heart) from a computer once, then retry.
Source: https://support.microbit.org/support/solutions/articles/19000117215
Not tested by the author on real iPads; please report any step that differs.

## Pin map used by the lessons (from ELECFREAKS cases)
Soil P1 · Water level P2 · Light P1 · Noise P1 · Ultrasonic P1 · PIR P10 · Servo P10 ·
Dust LED P9 + OUT P10 · OLED/BME280/RTC on IIC (SCL P19, SDA P20) · Buzzer P0 · WiFi P8/P12.
P1 and P10 are reused: wire one sensor per port, or change the pin in the block. The app warns
about conflicts.

## Pilot checklist (Phase 6: needs real students and kits)
- [ ] One full kit per 2–3 students; test every module once before class.
- [ ] Students open the app on classroom WiFi and on a phone; check the language switch and offline mode.
- [ ] Observe: where do students get stuck in the first 10 minutes? (note block names, wiring steps)
- [ ] Compare simulator behaviour with the real kit for lessons 3, 5 and 7 (thresholds, sensor noise).
- [ ] Collect the exported `.json` projects and the "Check my work" results.
- [ ] Record wiring photos/videos of each module to replace the SVG animations if desired.
- [ ] Report issues; edit lesson texts in `src/lessons/lessons.ts`, strings in `src/i18n.ts`.
