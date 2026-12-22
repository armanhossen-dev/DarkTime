(() => {
    'use strict';

    const STORAGE_KEYS = {
        COUNTDOWNS: 'darktime_countdowns_v1',
        LEGACY_TARGET_TS: 'darktime_countdown_target_ts',
        LEGACY_START_TS: 'darktime_countdown_start_ts',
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

    function loadCountdowns() {
        try {
            const raw = readStorage(STORAGE_KEYS.COUNTDOWNS);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    return parsed
                        .filter((c) => c && Number.isFinite(c.targetTimestamp))
                        .map((c) => ({
                            id: String(c.id || c.targetTimestamp),
                            targetTimestamp: Number(c.targetTimestamp),
                            startTimestamp: Number.isFinite(c.startTimestamp) ? Number(c.startTimestamp) : Date.now(),
                            chimePlayed: Boolean(c.chimePlayed)
                        }))
                        .sort((a, b) => a.targetTimestamp - b.targetTimestamp);
                }
            }
        } catch {
            // Ignore parse errors
        }

        // Migrate legacy single target if present
        const legacyRaw = readStorage(STORAGE_KEYS.LEGACY_TARGET_TS);
        if (legacyRaw) {
            const ts = Number(legacyRaw);
            const startRaw = Number(readStorage(STORAGE_KEYS.LEGACY_START_TS));
            writeStorage(STORAGE_KEYS.LEGACY_TARGET_TS, null);
            writeStorage(STORAGE_KEYS.LEGACY_START_TS, null);
            if (Number.isFinite(ts)) {
                return [{
                    id: `${ts}-0`,
                    targetTimestamp: ts,
                    startTimestamp: Number.isFinite(startRaw) ? startRaw : Date.now(),
                    chimePlayed: ts <= Date.now()
                }];
            }
        }
        return [];
    }

    function saveCountdowns(list) {
        writeStorage(STORAGE_KEYS.COUNTDOWNS, JSON.stringify(list));
    }

    const savedFont = readStorage(STORAGE_KEYS.FONT, 'azeret');
    const state = {
        countdowns: loadCountdowns(),
        is24Hour: readStorage(STORAGE_KEYS.FORMAT_24H) === 'true',
        accentHex: readStorage(STORAGE_KEYS.ACCENT, '#ffffff'),
        bgHex: readStorage(STORAGE_KEYS.BG, '#000000'),
        fontId: FONTS[savedFont] ? savedFont : 'azeret'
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
        addCountdown(targetTs) {
            const now = Date.now();
            const item = {
                id: `${targetTs}-${Math.random().toString(36).slice(2, 7)}`,
                targetTimestamp: targetTs,
                startTimestamp: now,
                chimePlayed: false
            };
            state.countdowns = [...state.countdowns, item].sort((a, b) => a.targetTimestamp - b.targetTimestamp);
            saveCountdowns(state.countdowns);
            notify();
        },
        removeCountdown(id) {
            const next = state.countdowns.filter((c) => c.id !== id);
            if (next.length === state.countdowns.length) return;
            state.countdowns = next;
            saveCountdowns(state.countdowns);
            notify();
        },
        pruneExpired(nowMs) {
            const upcoming = state.countdowns.filter((c) => c.targetTimestamp > nowMs);
            if (upcoming.length === 0 || upcoming.length === state.countdowns.length) return false;
            state.countdowns = upcoming;
            saveCountdowns(state.countdowns);
            return true;
        },
        clearCountdowns() {
            state.countdowns = [];
            saveCountdowns(state.countdowns);
            notify();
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
        markChimePlayed(id) {
            const item = state.countdowns.find((c) => c.id === id);
            if (item && !item.chimePlayed) {
                item.chimePlayed = true;
                saveCountdowns(state.countdowns);
            }
        },
        hasVisited: () => readStorage(STORAGE_KEYS.VISITED) === 'true',
        markVisited: () => writeStorage(STORAGE_KEYS.VISITED, 'true')
    };
})();
