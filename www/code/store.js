(() => {
    'use strict';

    const STORAGE_KEYS = {
        TARGET_TS: 'darktime_countdown_target_ts',
        START_TS: 'darktime_countdown_start_ts',
        FORMAT_24H: 'darktime_format_24h',
        ACCENT: 'darktime_accent',
        VISITED: 'darktime_visited_v6'
    };

    const ACCENTS = {
        white: { label: 'Pure White', hex: '#ffffff', dim: 'rgba(255, 255, 255, 0.42)', glow: 'rgba(255, 255, 255, 0.14)' },
        amber: { label: 'Lab Amber', hex: '#ffb000', dim: 'rgba(255, 176, 0, 0.5)', glow: 'rgba(255, 176, 0, 0.16)' },
        mint: { label: 'Phosphor Mint', hex: '#00ff9d', dim: 'rgba(0, 255, 157, 0.48)', glow: 'rgba(0, 255, 157, 0.16)' },
        ice: { label: 'Cryo Cyan', hex: '#7dd3fc', dim: 'rgba(125, 211, 252, 0.5)', glow: 'rgba(125, 211, 252, 0.16)' }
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
            // Ignore storage errors in restricted environments
        }
    }

    function loadNumber(key) {
        const raw = readStorage(key);
        if (!raw) return null;
        const n = Number(raw);
        return Number.isFinite(n) ? n : null;
    }

    // Migrate legacy key if present
    const legacyTarget = loadNumber('reverse_countdown_target_ts');
    if (legacyTarget !== null && loadNumber(STORAGE_KEYS.TARGET_TS) === null) {
        writeStorage(STORAGE_KEYS.TARGET_TS, legacyTarget);
        writeStorage('reverse_countdown_target_ts', null);
    }

    const state = {
        targetTimestamp: loadNumber(STORAGE_KEYS.TARGET_TS),
        startTimestamp: loadNumber(STORAGE_KEYS.START_TS),
        is24Hour: readStorage(STORAGE_KEYS.FORMAT_24H) === 'true',
        accent: ACCENTS[readStorage(STORAGE_KEYS.ACCENT)] ? readStorage(STORAGE_KEYS.ACCENT) : 'white',
        finishedChimePlayed: false
    };

    const listeners = new Set();

    function notify() {
        listeners.forEach((fn) => fn(state));
    }

    window.DarkTime = window.DarkTime || {};
    window.DarkTime.ACCENTS = ACCENTS;
    window.DarkTime.Store = {
        getState() {
            return state;
        },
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
        toggle24Hour() {
            state.is24Hour = !state.is24Hour;
            writeStorage(STORAGE_KEYS.FORMAT_24H, state.is24Hour);
            notify();
        },
        cycleAccent() {
            const keys = Object.keys(ACCENTS);
            const idx = keys.indexOf(state.accent);
            state.accent = keys[(idx + 1) % keys.length];
            writeStorage(STORAGE_KEYS.ACCENT, state.accent);
            notify();
        },
        markChimePlayed() {
            state.finishedChimePlayed = true;
        },
        hasVisited() {
            return readStorage(STORAGE_KEYS.VISITED) === 'true';
        },
        markVisited() {
            writeStorage(STORAGE_KEYS.VISITED, 'true');
        }
    };
})();
