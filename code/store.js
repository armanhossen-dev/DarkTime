(() => {
    'use strict';

    const STORAGE_KEYS = {
        COUNTDOWNS: 'darktime_countdowns_v1',
        FORMAT_24H: 'darktime_format_24h',
        ACCENT: 'darktime_accent_hex',
        BG: 'darktime_bg_hex',
        FONT: 'darktime_font_id',
        BRIGHTNESS: 'darktime_brightness',
        SOUND: 'darktime_sound_enabled',
        WAKE_LOCK: 'darktime_wake_lock',
        WORLD_TZ: 'darktime_world_tz',
        LAST_ENDED: 'darktime_last_ended',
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

    const WORLD_ZONES = [
        { id: '', label: 'Off' },
        { id: 'UTC', label: 'UTC' },
        { id: 'America/New_York', label: 'New York (EST)' },
        { id: 'Europe/London', label: 'London (GMT)' },
        { id: 'Asia/Dubai', label: 'Dubai (GST)' },
        { id: 'Asia/Tokyo', label: 'Tokyo (JST)' }
    ];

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
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) return [];
            return parsed
                .filter((c) => c && Number.isFinite(c.targetTimestamp))
                .map((c) => ({
                    id: String(c.id || c.targetTimestamp),
                    targetTimestamp: Number(c.targetTimestamp),
                    startTimestamp: Number.isFinite(c.startTimestamp) ? Number(c.startTimestamp) : Date.now(),
                    label: typeof c.label === 'string' ? c.label.trim().slice(0, 24) : '',
                    focusPhase: c.focusPhase === 'focus' || c.focusPhase === 'break' ? c.focusPhase : null,
                    chimePlayed: Boolean(c.chimePlayed)
                }))
                .sort((a, b) => a.targetTimestamp - b.targetTimestamp);
        } catch {
            return [];
        }
    }

    function saveCountdowns(list) {
        writeStorage(STORAGE_KEYS.COUNTDOWNS, JSON.stringify(list));
    }

    function loadLastEnded() {
        try {
            const raw = readStorage(STORAGE_KEYS.LAST_ENDED);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (parsed && Number.isFinite(parsed.targetTimestamp)) {
                return {
                    targetTimestamp: Number(parsed.targetTimestamp),
                    label: typeof parsed.label === 'string' ? parsed.label : ''
                };
            }
        } catch {
            // Ignore
        }
        return null;
    }

    const savedBrightness = Number(readStorage(STORAGE_KEYS.BRIGHTNESS, '100'));
    const state = {
        countdowns: loadCountdowns(),
        lastEnded: loadLastEnded(),
        is24Hour: readStorage(STORAGE_KEYS.FORMAT_24H) === 'true',
        accentHex: readStorage(STORAGE_KEYS.ACCENT, '#ffffff'),
        bgHex: readStorage(STORAGE_KEYS.BG, '#000000'),
        fontId: 'azeret',
        brightness: Number.isFinite(savedBrightness) ? Math.min(100, Math.max(20, savedBrightness)) : 100,
        soundEnabled: readStorage(STORAGE_KEYS.SOUND, 'true') !== 'false',
        wakeLockEnabled: readStorage(STORAGE_KEYS.WAKE_LOCK, 'true') !== 'false',
        worldTz: readStorage(STORAGE_KEYS.WORLD_TZ, ''),
        stopwatch: {
            active: false,
            running: false,
            elapsedMs: 0,
            startedAt: null
        }
    };

    const listeners = new Set();
    const notify = () => listeners.forEach((fn) => fn(state));

    window.DarkTime = window.DarkTime || {};
    window.DarkTime.ACCENT_PRESETS = ACCENT_PRESETS;
    window.DarkTime.BG_PRESETS = BG_PRESETS;
    window.DarkTime.FONTS = FONTS;
    window.DarkTime.WORLD_ZONES = WORLD_ZONES;
    window.DarkTime.Store = {
        getState: () => state,
        subscribe(fn) {
            listeners.add(fn);
            return () => listeners.delete(fn);
        },
        addCountdown(targetTs, label = '', focusPhase = null) {
            const now = Date.now();
            const item = {
                id: `${targetTs}-${Math.random().toString(36).slice(2, 7)}`,
                targetTimestamp: targetTs,
                startTimestamp: now,
                label: String(label || '').trim().slice(0, 60),
                focusPhase,
                chimePlayed: false
            };
            state.lastEnded = null;
            writeStorage(STORAGE_KEYS.LAST_ENDED, null);
            state.stopwatch.active = false;
            state.stopwatch.running = false;
            state.countdowns = [...state.countdowns, item].sort((a, b) => a.targetTimestamp - b.targetTimestamp);
            saveCountdowns(state.countdowns);
            notify();
        },
        startPomodoro() {
            const now = Date.now();
            state.countdowns = state.countdowns.filter((c) => !c.focusPhase);
            this.addCountdown(now + 25 * 60 * 1000, 'FOCUS 25M', 'focus');
        },
        removeCountdown(id) {
            const next = state.countdowns.filter((c) => c.id !== id);
            if (next.length === state.countdowns.length) return;
            state.countdowns = next;
            saveCountdowns(state.countdowns);
            notify();
        },
        pruneExpired(nowMs) {
            const ENDED_GRACE_MS = 5000;
            const expiredDone = state.countdowns.filter((c) => nowMs - c.targetTimestamp >= ENDED_GRACE_MS);
            if (expiredDone.length === 0) return false;
            const last = expiredDone[expiredDone.length - 1];
            state.lastEnded = { targetTimestamp: last.targetTimestamp, label: last.label };
            writeStorage(STORAGE_KEYS.LAST_ENDED, JSON.stringify(state.lastEnded));
            state.countdowns = state.countdowns.filter((c) => nowMs - c.targetTimestamp < ENDED_GRACE_MS);
            saveCountdowns(state.countdowns);
            return true;
        },
        clearLastEnded() {
            state.lastEnded = null;
            writeStorage(STORAGE_KEYS.LAST_ENDED, null);
            notify();
        },
        clearCountdowns() {
            state.countdowns = [];
            state.lastEnded = null;
            writeStorage(STORAGE_KEYS.LAST_ENDED, null);
            saveCountdowns(state.countdowns);
            notify();
        },
        markChimePlayed(id) {
            const item = state.countdowns.find((c) => c.id === id);
            if (item && !item.chimePlayed) {
                item.chimePlayed = true;
                saveCountdowns(state.countdowns);
            }
        },
        set24Hour(is24) {
            state.is24Hour = Boolean(is24);
            writeStorage(STORAGE_KEYS.FORMAT_24H, state.is24Hour);
            notify();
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
        setBrightness(val) {
            state.brightness = Math.min(100, Math.max(20, Number(val) || 100));
            writeStorage(STORAGE_KEYS.BRIGHTNESS, state.brightness);
            notify();
        },
        toggleSound() {
            state.soundEnabled = !state.soundEnabled;
            writeStorage(STORAGE_KEYS.SOUND, state.soundEnabled);
            notify();
        },
        toggleWakeLock() {
            state.wakeLockEnabled = !state.wakeLockEnabled;
            writeStorage(STORAGE_KEYS.WAKE_LOCK, state.wakeLockEnabled);
            notify();
        },
        setWorldTz(tz) {
            state.worldTz = tz || '';
            writeStorage(STORAGE_KEYS.WORLD_TZ, state.worldTz);
            notify();
        },
        toggleStopwatchRun() {
            const sw = state.stopwatch;
            sw.active = true;
            if (sw.running) {
                sw.elapsedMs += Date.now() - sw.startedAt;
                sw.running = false;
                sw.startedAt = null;
            } else {
                sw.running = true;
                sw.startedAt = Date.now();
            }
            notify();
        },
        resetStopwatch() {
            state.stopwatch.elapsedMs = 0;
            state.stopwatch.startedAt = state.stopwatch.running ? Date.now() : null;
            notify();
        },
        exitStopwatch() {
            state.stopwatch.active = false;
            state.stopwatch.running = false;
            state.stopwatch.elapsedMs = 0;
            state.stopwatch.startedAt = null;
            notify();
        },
        hasVisited: () => readStorage(STORAGE_KEYS.VISITED) === 'true',
        markVisited: () => writeStorage(STORAGE_KEYS.VISITED, 'true')
    };
})();
