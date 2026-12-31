## 🕒 DarkTime | Precision OLED Chronometer

**DarkTime** is a minimalist, OLED-optimized digital clock, reverse countdown, and desk focus instrument engineered for zero-distraction workstations. Built with zero frameworks and zero build steps.

![License](https://img.shields.io/badge/license-MIT-white?style=for-the-badge)
[![Live](https://img.shields.io/badge/Live-darktime.vercel.app-000000?style=for-the-badge)](https://darktime.vercel.app/)
[![Latest Release](https://img.shields.io/github/v/release/armanhossen-dev/DarkTime?label=Latest%20Release&style=for-the-badge)](https://github.com/armanhossen-dev/DarkTime/releases/latest)

## What's New in v6.0

| Feature | Description |
| :--- | :--- |
| **Multi-Target Reverse Countdown** | Queue multiple countdowns with one-line notes; the closest target stays centered while upcoming targets flank the left and right sides. |
| **5s Auto-Redirect & Ended Banner** | After a countdown finishes and chimes, DarkTime returns to live time after 5 seconds and shows the ended time + note at top center. |
| **Right-Side Control Drawer** | Right-click anywhere, long-press, press `S`, or click the top-right gear icon to access all controls without cluttering the screen. |
| **Focus 25/5 & Stopwatch** | Built-in Pomodoro `25m / 5m` auto-chaining focus sessions and a full-screen elapsed stopwatch mode. |
| **Smart OLED Hardware Care** | Screen Wake Lock (`navigator.wakeLock`), `90s` subtle pixel-shift burn-in protection, and a `20%–100%` brightness dimmer. |
| **Custom Colors & World Clock** | 7 digit colors + 3 background presets (plus custom hex pickers), `12H/24H` toggle, and an optional secondary world timezone. |
| **Sidebar Month Calendar** | Built-in monthly calendar inside the right sidebar with month navigation and active-day highlighting. |

---

## 🚀 Core Features

- **Precision Tracking** — Real-time synchronization with local system hardware and `Azeret Mono` tabular numerals.
- **OLED Optimized** — Pure black (`#000000`) default canvas with zero background glow.
- **Shareable Countdowns** — Open `?until=HH:MM&label=Standup` to launch directly into a labeled countdown.
- **Offline First** — Zero external dependencies; runs entirely on-device with `localStorage` persistence.

---

## 🖼️ UI Evolution

### 🏆 Current — DarkTime v6.0
> Pure OLED canvas, right-side settings drawer, multi-countdowns, calendar, and smart desk controls.

![DarkTime v6.0](https://raw.githubusercontent.com/armanhossen-dev/DarkTime/refs/heads/main/img/v.6.0.jpg)

<details>
<summary>🔄 Version History</summary>

**DarkTime v5.0** — High-contrast JetBrains Mono, fullscreen double-tap, and portrait stack.

| Web View | Tab View | Mobile View |
| :--- | :--- | :--- |
| ![Web](https://raw.githubusercontent.com/armanhossen-dev/DarkTime/refs/heads/main/img/v.5.0.png) | ![Tab](https://raw.githubusercontent.com/armanhossen-dev/DarkTime/refs/heads/main/img/v.5.1.png) | ![Mobile](https://raw.githubusercontent.com/armanhossen-dev/DarkTime/refs/heads/main/img/v.5.2.png) |

**DarkTime v4.0** — Introduced monospaced fonts and the glassmorphism toast.
![v4.0](https://raw.githubusercontent.com/armanhossen-dev/DarkTime/refs/heads/main/img/Screenshot2026.png)

**DarkTime v2.25** — Heritage build.
![v2.25](https://raw.githubusercontent.com/armanhossen-dev/DarkTime/refs/heads/main/img/Screenshot.png)

**First Look** — Original concept.
![First Look](https://raw.githubusercontent.com/armanhossen-dev/DarkTime/refs/heads/main/img/Screenshot1.png)

</details>

---

## 🛠️ Tech Stack

`HTML5` · `CSS3 (Custom Properties & Flexbox)` · `Vanilla JavaScript`

No frameworks. No build step. No dependencies.

---

## ⌨️ Interaction Controls

| Action | Result |
| :--- | :--- |
| **Right-Click / Long-Press / `S`** | Open right-side settings, calendar & countdown drawer |
| **Double-Click / Double-Tap / `F`** | Toggle fullscreen mode |
| **`C`** | Open time picker modal |
| **`Esc`** | Close drawer or picker modal |

---

## 📦 Getting Started

### Web (Zero Install)
```bash
git clone https://github.com/armanhossen-dev/DarkTime.git
cd DarkTime
open index.html
```
No build tools, no `npm install` — just open it in a browser.

### Desktop Installers
Download pre-built binaries from [**Latest Release (v6.0)**](https://github.com/armanhossen-dev/DarkTime/releases/latest):
- **macOS (Apple Silicon):** `DarkTime-v6.0.dmg`
- **Windows (x64 Portable):** `DarkTime-v6.0-Portable.exe`
- **Windows (x64 Installer):** `DarkTime-v6.0-Setup.exe`

> [!NOTE]
> **macOS Gatekeeper Notice:** `DarkTime.app` is ad-hoc signed without paid Apple Developer notarization, so browsers tag the downloaded `.dmg` with `com.apple.quarantine` and macOS may display *"unidentified developer"* or *"is damaged and can't be opened"*.
>
> After dragging `DarkTime.app` into `/Applications`, open it via **System Settings → Privacy & Security → Open Anyway**, or clear the quarantine flag in Terminal:
> ```bash
> xattr -cr /Applications/DarkTime.app
> ```

## 🤝 Contributing

Open source and built as part of an ongoing dev journey. Issues, stars ⭐, and forks 🍴 are always welcome.

---

<p align="center">Developed with ❤️ by <strong>Md. Arman Hossen Ripon</strong></p>
