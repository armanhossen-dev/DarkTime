(() => {
    'use strict';

    const STORAGE_KEYS = {
        TARGET_TS: 'darktime_countdown_target_ts',
        START_TS: 'darktime_countdown_start_ts',
        FORMAT_24H: 'darktime_format_24h',
        ACCENT: 'darktime_accent_hex',
        BG: 'darktime_bg_hex',
        FONT: 'darktime_font_id',
        VISITED: 'darktime_visited_v6'
    };

    const ACCENT_PRESETS = [
        { id: 'white', label: 'Pure White', hex: '#ffffff' },
        { id: 'amber', label: 'Lab Amber', hex: '#ffb000' },
        { id: 'mint', label: 'Phosphor Mint', hex: '#00ff9d' },
        { id: 'ice', label: 'Cryo Cyan', hex: '#7dd3fc' },
        { id: 'coral', label: 'Signal Coral', hex: '#ff5c5c' }
    ];

    const BG_PRESETS = [
        { id: 'oled', label: 'OLED Black', hex: '#000000' },
        { id: 'obsidian', label: 'Obsidian', hex: '#0a0a0e' },
        { id: 'charcoal', label: 'Charcoal', hex: '#141419' },
        { id: 'navy', label: 'Deep Navy', hex: '#070b14' },
        { id: 'forest', label: 'Forest Night', hex: '#06110c' }
    ];

    const FONTS = {
        azeret: { label: 'Azeret Mono', family: "'Azeret Mono', ui-monospace, monospace" },
        jetbrains: { label: 'JetBrains Mono', family: "'JetBrains Mono', ui-monospace, monospace" },
        ibm: { label: 'IBM Plex Mono', family: "'IBM Plex Mono', ui-monospace, monospace" },
        space: { label: 'Space Grotesk', family: "'Space Grotesk', ui-sans-serif, sans-serif" },
        syne: { label: 'Syne', family: "'Syne', ui-sans-serif, sans-serif" }
    };

    function readStorage(key, fallback = null) {
        try {
            const val = localStorage.getItem(key);
            return val !== null ? val : fallback;
        } catch {
            return fallback;
        }
    }

    function writeStorage(key, value) {
        try {
            if (value === null || value === undefined) {
                localStorage.removeItem(key);
            } else {
                localStorage.setItem(key, String(value));
            }
        } catch {
            // Ignore storage errors
        }
    }

    function loadNumber(key) {
        const raw = readStorage(key);
        if (!raw) return null;
        const n = Number(raw);
        return Number.isFinite(n) ? n : null;
    }

    const legacyTarget = loadNumber('reverse_countdown_target_ts');
    if (legacyTarget !== null && loadNumber(STORAGE_KEYS.TARGET_TS) === null) {
        writeStorage(STORAGE_KEYS.TARGET_TS, legacyTarget);
        writeStorage('reverse_countdown_target_ts', null);
    }

    const savedFont = readStorage(STORAGE_KEYS.FONT, 'azeret');
    const state = {
        targetTimestamp: loadNumber(STORAGE_KEYS.TARGET_TS),
        startTimestamp: loadNumber(STORAGE_KEYS.START_TS),
        is24Hour: readStorage(STORAGE_KEYS.FORMAT_24H) === 'true',
        accentHex: readStorage(STORAGE_KEYS.ACCENT, '#ffffff'),
        bgHex: readStorage(STORAGE_KEYS.BG, '#000000'),
        fontId: FONTS[savedFont] ? savedFont : 'azeret',
        finishedChimePlayed: false
    };

    const listeners = new Set();
    const notify = () => listeners.forEach((fn) => fn(state));

    window.DarkTime = window.DarkTime || {};
    window.DarkTime.ACCENT_PRESETS = ACCENT_PRESETS;
    window.DarkTime.BG_PRESETS = BG_PRESETS;
    window.DarkTime.FONTS = FONTS;
    window.DarkTime.Store = {
        getState: () => state,
        subscribe(fn) {
            listeners.add(fn);
            return () => listeners.delete(fn);
        },
        setCountdown(targetTs) {
            state.targetTimestamp = targetTs;
            state.startTimestamp = targetTs !== null ? Date.now() : null;
            state.finishedChimePlayed = false;
            writeStorage(STORAGE_KEYS.TARGET_TS, targetTs);
            writeStorage(STORAGE_KEYS.START_TS, state.startTimestamp);
            notify();
        },
        clearCountdown() {
            this.setCountdown(null);
        },
        set24Hour(is24) {
            state.is24Hour = Boolean(is24);
            writeStorage(STORAGE_KEYS.FORMAT_24H, state.is24Hour);
            notify();
        },
        toggle24Hour() {
            this.set24Hour(!state.is24Hour);
        },
        setAccent(hex) {
            state.accentHex = hex;
            writeStorage(STORAGE_KEYS.ACCENT, hex);
            notify();
        },
        setBg(hex) {
            state.bgHex = hex;
            writeStorage(STORAGE_KEYS.BG, hex);
            notify();
        },
        setFont(fontId) {
            if (!FONTS[fontId]) return;
            state.fontId = fontId;
            writeStorage(STORAGE_KEYS.FONT, fontId);
            notify();
        },
        markChimePlayed() {
            state.finishedChimePlayed = true;
        },
        hasVisited: () => readStorage(STORAGE_KEYS.VISITED) === 'true',
        markVisited: () => writeStorage(STORAGE_KEYS.VISITED, 'true')
    };
})();
