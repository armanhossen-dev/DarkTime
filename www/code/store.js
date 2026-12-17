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
        { id: 'white', label: 'White', hex: '#ffffff' },
        { id: 'red', label: 'Red', hex: '#ff3b30' },
        { id: 'orange', label: 'Orange', hex: '#ff9500' },
        { id: 'yellow', label: 'Yellow', hex: '#ffcc00' },
        { id: 'green', label: 'Green', hex: '#34c759' },
        { id: 'cyan', label: 'Cyan', hex: '#32ade6' },
        { id: 'violet', label: 'Violet', hex: '#af52de' }
    ];

    const BG_PRESETS = [
        { id: 'black', label: 'Pure Black', hex: '#000000' },
        { id: 'charcoal', label: 'Charcoal', hex: '#121215' },
        { id: 'midnight', label: 'Midnight', hex: '#0a101d' }
    ];

    const FONTS = {
        azeret: { label: 'Azeret Mono', family: "'Azeret Mono', ui-monospace, monospace" }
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
