# CUAgri BitBlocks — Implementation Plan (v1)

Block-coding web app for Kasetsart/Agriculture students (no programming background) to learn micro:bit
with the ELECFREAKS Smart Science IoT Kit (EF08203/EF08204). Simulator first, export to MakeCode,
wiring guide as SVG animation. TH/EN. PWA. Hosted on GitHub Pages + faculty Ubuntu server (LAN).

## Decisions (confirmed by owner)
1. Scope: simulate + export TypeScript to MakeCode (no direct flashing).
2. Wiring guide: animated SVG first (video can replace later).
3. Use: classroom + home -> PWA/offline.
4. Languages: Thai / English (i18n from day one).
5. IoT: simulated only (no real Smart IoT upload).
6. Hosting: GitHub Pages + static copy on faculty server (Dell T430, Ubuntu; nginx/Caddy).
   PWA on LAN needs HTTPS -> faculty subdomain + Let's Encrypt DNS-01 or internal CA. Ask IT.
   Note: "Export to MakeCode" still needs internet (makecode.microbit.org + GitHub extensions).

## Kit reference (verified from wiki.elecfreaks.com, 2026-12-02)
Pack list: IoT:bit (1), OLED (1), BME280 (1), PIR (1), Light (1), Noise (1), Water level (1),
Soil moisture (1), Sonar:bit (1), Dust (1), 180° servo (1). micro:bit NOT included (V2 recommended).
Onboard IoT:bit: DS1307 RTC (I2C), ESP8266 WiFi (2.4 GHz only), buzzer (P0), I2C ports.

Wiring used in official cases (port = micro:bit pin broken out on IoT:bit):
| Module | Port | Source |
|---|---|---|
| Dust sensor | LED IN -> P9, OUT -> P10 | case01 |
| OLED (64x128) | IIC | case01-03 |
| Noise sensor | P1 | case02 |
| RTC (onboard) | IIC bus | case02/03 |
| Light sensor | P1 | case03 |
| BME280 | IIC (SCL P19, SDA P20) | case03 |
| Soil moisture | P1 | case04 |
| Water level | P2 | case04 |
| 180° servo | P10 | case04 |
| Ultrasonic Sonar:bit | P1 | case05 |
| PIR | P10 | case05 |
| Buzzer (onboard) | P0 | case05 |
Same port (P1/P10) is reused across cases -> the app must warn about pin conflicts when a
project uses several sensors. Dust uses P9+P10 so it conflicts with servo/PIR on P10.

Official cases (map to lessons): case01 air quality (dust+OLED), case02 noise+RTC clock,
case03 environment station (light+BME280), case04 auto irrigation (soil<30 -> servo valve;
water level<10 -> beep), case05 self-defense (PIR then sonar<30cm -> beep).
Extra wiki pages: SmartIoT (smartiot.space; User Token + Topic, up to 8 values per upload, 10 devices
per account, connection status block, remote switch trigger), ThingSpeak/IFTTT, HiveMQ (MQTT), Excel.

MakeCode extension: search "IoT" in MakeCode extensions (official page says add the IOT package).
Related community package read for sensor functions: github.com/tinkertanker/pxt-iot-environment-kit
(pxt.json deps: SSD1306 OLED, ds1307 RTC, esp8266iot). Its sensor APIs take explicit pins:
ReadSoilHumidity(AnalogPin) 0-100, ReadWaterLevel(AnalogPin) 0-100, ReadLightIntensity(AnalogPin) 0-100,
ReadNoise(AnalogPin) dB, ReadDust(DigitalPin led, AnalogPin out) ug/m3, sonarbit_distance(unit, DigitalPin),
PIR(DigitalPin) boolean, octopus_BME280(temp|humidity|pressure|altitude).

### Open items to verify before writing generators (Phase 0 remainder)
- Exact official "IoT" extension repo/version + exact function names for OLED init/show, RTC,
  servo write, SmartIoT connect/upload/status (open MakeCode, add the extension, read the blocks / JS).
- Whether the "IoT" extension also covers the sensors above (case pages use it), or which of the two packages.
- Pin-level facts for P9/P10 sharing, analog-capable pins.

## Architecture
- Static SPA: Vite + React + TypeScript. Blockly with a restricted, custom toolbox (kit blocks only).
- Two code generators from the same block workspace: (1) MakeCode TypeScript for export,
  (2) JS for the simulator, run by JS-Interpreter (step-wise, pausable, no UI freeze).
- Simulator: virtual micro:bit (5x5 LED, A/B, logo, buzzer), OLED, servo, virtual sensors with
  sliders + scenarios (dry soil, empty tank, intruder), live charts, simulated SmartIoT console.
- Wiring guide: SVG board diagram + step player (animated), per-sensor checklist, pin-conflict checker.
- i18n (th/en), PWA (service worker), save/load project JSON in localStorage + file export.
- Build uses relative base path so the same dist works on GitHub Pages and on the faculty server.

## Phases
| Phase | Work | Est. |
|---|---|---|
| 0 | Finish verification of extension + block names | 3-5 days |
| 1 | Scaffold, Blockly toolbox, TH/EN, TS generator | 2 wk |
| 2 | Simulator + sensors + OLED/servo + charts + simulated IoT | 3 wk |
| 3 | SVG wiring guide + pin-conflict checker | 2 wk |
| 4 | 6-9 lessons (based on case01-05 + agri variants) with auto-check in simulator | 2-3 wk |
| 5 | PWA offline, GitHub Actions deploy, server deploy script, HTTPS notes | 1 wk |
| 6 | Pilot with students, teacher guide | 2 wk |

## Risks
Simulator is logic-only (no hardware timing/calibration; soil sensor values vary per unit);
MakeCode export needs internet; Smart IoT real upload not covered; wiki/video licensing;
Web Serial not in scope.

## Status (2026-12-02)
- Phase 0: DONE. Extension = `github:tinkertanker/pxt-iot-environment-kit` (deps OLED/DS1307/ESP8266 verified from source:
  `OLED.init/clear/writeString/writeNum/newLine`, `RTC_DS1307.setTime/getTime`, `ESP8266_IoT.initWIFI/connectWifi/
  connectSmartiot/setSmartIotUploadData/uploadSmartIotData/smartiotState`, `Environment.*` sensors).
- Phases 1-5: DONE (editor, simulator, wiring guide + conflict checker, 8 lessons with auto-check, PWA, CI, server files).
- Phase 6: needs real students/kits - see docs/TEACHER_GUIDE.md checklist.
- Not verified on hardware: everything above was checked against source code and the simulator only.
