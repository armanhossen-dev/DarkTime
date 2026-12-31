(() => {
    'use strict';

    window.DarkTime = window.DarkTime || {};
    window.DarkTime.App = {
        init() {
            const { Store, Clock, Picker, ACCENT_PRESETS, BG_PRESETS, WORLD_ZONES } = window.DarkTime;

            // Parse shareable URL params (?until=HH:MM&label=...)
            const params = new URLSearchParams(window.location.search);
            const untilParam = params.get('until');
            if (untilParam && /^\d{1,2}:\d{2}$/.test(untilParam)) {
                const [hh, mm] = untilParam.split(':').map(Number);
                if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) {
                    const t = new Date();
                    t.setHours(hh, mm, 0, 0);
                    if (t.getTime() <= Date.now()) t.setDate(t.getDate() + 1);
                    const labelParam = params.get('label') || '';
                    Store.addCountdown(t.getTime(), labelParam);
                    window.history.replaceState({}, '', window.location.pathname);
                }
            }

            Clock.init();
            Picker.init();

            const hero = document.querySelector('.hero');
            const settingsTriggerBtn = document.getElementById('settingsTriggerBtn');
            const drawerBackdrop = document.getElementById('drawerBackdrop');
            const closeDrawerBtn = document.getElementById('closeDrawerBtn');
            const openPickerSidebarBtn = document.getElementById('openPickerSidebarBtn');
            const focusPomodoroBtn = document.getElementById('focusPomodoroBtn');
            const resetCountdownSidebarBtn = document.getElementById('resetCountdownSidebarBtn');
            const fullscreenSidebarBtn = document.getElementById('fullscreenSidebarBtn');
            const format12Btn = document.getElementById('format12Btn');
            const format24Btn = document.getElementById('format24Btn');
            const accentSwatchesEl = document.getElementById('accentSwatches');
            const customAccentInput = document.getElementById('customAccentInput');
            const bgSwatchesEl = document.getElementById('bgSwatches');
            const customBgInput = document.getElementById('customBgInput');
            const sidebarPresetBtns = document.querySelectorAll('[data-sidebar-preset]');

            // Smart features controls
            const brightnessRange = document.getElementById('brightnessRange');
            const brightnessValue = document.getElementById('brightnessValue');
            const soundToggleBtn = document.getElementById('soundToggleBtn');
            const wakeLockToggleBtn = document.getElementById('wakeLockToggleBtn');
            const worldTzSelect = document.getElementById('worldTzSelect');
            const sidebarNoteInput = document.getElementById('sidebarNoteInput');
            const swStartBtn = document.getElementById('swStartBtn');
            const swResetBtn = document.getElementById('swResetBtn');
            const swExitBtn = document.getElementById('swExitBtn');
            const calPrevBtn = document.getElementById('calPrevBtn');
            const calNextBtn = document.getElementById('calNextBtn');
            const calMonthLabel = document.getElementById('calMonthLabel');
            const calGrid = document.getElementById('calGrid');

            let drawerOpen = false;
            let wakeLockSentinel = null;
            const nowInit = new Date();
            let calYear = nowInit.getFullYear();
            let calMonth = nowInit.getMonth();

            // =========================================================
            // Screen Wake Lock Manager
            // =========================================================
            async function syncWakeLock(enabled) {
                if (!('wakeLock' in navigator)) return;
                if (enabled && document.visibilityState === 'visible') {
                    if (!wakeLockSentinel) {
                        try {
                            wakeLockSentinel = await navigator.wakeLock.request('screen');
                            wakeLockSentinel.addEventListener('release', () => {
                                wakeLockSentinel = null;
                            });
                        } catch {
                            // Ignore wake lock rejection
                        }
                    }
                } else if (wakeLockSentinel) {
                    try {
                        await wakeLockSentinel.release();
                    } catch {
                        // Ignore
                    }
                    wakeLockSentinel = null;
                }
            }

            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'visible') {
                    syncWakeLock(Store.getState().wakeLockEnabled);
                }
            });

            function requestNotificationPermission() {
                if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
                    Notification.requestPermission().catch(() => {});
                }
            }

            // =========================================================
            // Right-Side Settings Drawer
            // =========================================================
            function openDrawer() {
                if (Picker.isOpen()) return;
                drawerOpen = true;
                drawerBackdrop.classList.add('open');
                drawerBackdrop.setAttribute('aria-hidden', 'false');
            }

            function closeDrawer() {
                drawerOpen = false;
                drawerBackdrop.classList.remove('open');
                drawerBackdrop.setAttribute('aria-hidden', 'true');
            }

            function renderDrawerControls(state) {
                if (format12Btn) format12Btn.classList.toggle('active', !state.is24Hour);
                if (format24Btn) format24Btn.classList.toggle('active', state.is24Hour);

                if (accentSwatchesEl) {
                    accentSwatchesEl.querySelectorAll('.swatch-btn').forEach((btn) => {
                        btn.classList.toggle('active', btn.dataset.hex.toLowerCase() === state.accentHex.toLowerCase());
                    });
                }
                if (customAccentInput) customAccentInput.value = state.accentHex;

                if (bgSwatchesEl) {
                    bgSwatchesEl.querySelectorAll('.swatch-btn').forEach((btn) => {
                        btn.classList.toggle('active', btn.dataset.hex.toLowerCase() === state.bgHex.toLowerCase());
                    });
                }
                if (customBgInput) customBgInput.value = state.bgHex;

                if (brightnessRange) brightnessRange.value = String(state.brightness);
                if (brightnessValue) brightnessValue.textContent = `${state.brightness}%`;

                if (soundToggleBtn) {
                    soundToggleBtn.textContent = state.soundEnabled ? 'Sound: ON' : 'Sound: OFF';
                    soundToggleBtn.classList.toggle('active', state.soundEnabled);
                }
                if (wakeLockToggleBtn) {
                    wakeLockToggleBtn.textContent = state.wakeLockEnabled ? 'Awake: ON' : 'Awake: OFF';
                    wakeLockToggleBtn.classList.toggle('active', state.wakeLockEnabled);
                }
                if (worldTzSelect) worldTzSelect.value = state.worldTz;

                if (swStartBtn) {
                    swStartBtn.textContent = state.stopwatch.running ? 'Pause' : (state.stopwatch.active ? 'Resume' : 'Start Stopwatch');
                }
                if (swResetBtn) swResetBtn.classList.toggle('hidden', !state.stopwatch.active);
                if (swExitBtn) swExitBtn.classList.toggle('hidden', !state.stopwatch.active);

                syncWakeLock(state.wakeLockEnabled);
            }

            if (accentSwatchesEl) {
                ACCENT_PRESETS.forEach((item) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'swatch-btn';
                    btn.dataset.hex = item.hex;
                    btn.title = item.label;
                    btn.setAttribute('aria-label', item.label);
                    btn.style.background = item.hex;
                    btn.addEventListener('click', () => Store.setAccent(item.hex));
                    accentSwatchesEl.appendChild(btn);
                });
            }

            if (bgSwatchesEl) {
                BG_PRESETS.forEach((item) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'swatch-btn';
                    btn.dataset.hex = item.hex;
                    btn.title = item.label;
                    btn.setAttribute('aria-label', item.label);
                    btn.style.background = item.hex;
                    btn.addEventListener('click', () => Store.setBg(item.hex));
                    bgSwatchesEl.appendChild(btn);
                });
            }

            if (worldTzSelect) {
                WORLD_ZONES.forEach((z) => {
                    const opt = document.createElement('option');
                    opt.value = z.id;
                    opt.textContent = z.label;
                    worldTzSelect.appendChild(opt);
                });
                worldTzSelect.addEventListener('change', (e) => Store.setWorldTz(e.target.value));
            }

            Store.subscribe(renderDrawerControls);
            renderDrawerControls(Store.getState());

            // Drawer Listeners
            if (settingsTriggerBtn) settingsTriggerBtn.addEventListener('click', openDrawer);
            if (closeDrawerBtn) closeDrawerBtn.addEventListener('click', closeDrawer);
            if (drawerBackdrop) {
                drawerBackdrop.addEventListener('click', (e) => {
                    if (e.target === drawerBackdrop) closeDrawer();
                });
            }

            if (openPickerSidebarBtn) {
                openPickerSidebarBtn.addEventListener('click', () => {
                    requestNotificationPermission();
                    closeDrawer();
                    Picker.open();
                });
            }

            if (focusPomodoroBtn) {
                focusPomodoroBtn.addEventListener('click', () => {
                    requestNotificationPermission();
                    Store.startPomodoro();
                    closeDrawer();
                });
            }

            if (resetCountdownSidebarBtn) {
                resetCountdownSidebarBtn.addEventListener('click', () => Store.clearCountdowns());
            }

            sidebarPresetBtns.forEach((btn) => {
                btn.addEventListener('click', () => {
                    const mins = Number(btn.dataset.sidebarPreset);
                    if (!Number.isFinite(mins)) return;
                    requestNotificationPermission();
                    const note = sidebarNoteInput ? sidebarNoteInput.value : '';
                    Store.addCountdown(Date.now() + mins * 60 * 1000, note);
                    if (sidebarNoteInput) sidebarNoteInput.value = '';
                    closeDrawer();
                });
            });

            if (format12Btn) format12Btn.addEventListener('click', () => Store.set24Hour(false));
            if (format24Btn) format24Btn.addEventListener('click', () => Store.set24Hour(true));
            if (customAccentInput) customAccentInput.addEventListener('input', (e) => Store.setAccent(e.target.value));
            if (customBgInput) customBgInput.addEventListener('input', (e) => Store.setBg(e.target.value));
            if (brightnessRange) brightnessRange.addEventListener('input', (e) => Store.setBrightness(e.target.value));
            if (soundToggleBtn) soundToggleBtn.addEventListener('click', () => Store.toggleSound());
            if (wakeLockToggleBtn) wakeLockToggleBtn.addEventListener('click', () => Store.toggleWakeLock());

            if (swStartBtn) swStartBtn.addEventListener('click', () => Store.toggleStopwatchRun());
            if (swResetBtn) swResetBtn.addEventListener('click', () => Store.resetStopwatch());
            if (swExitBtn) swExitBtn.addEventListener('click', () => Store.exitStopwatch());

            // =========================================================
            // Sidebar Month Calendar
            // =========================================================
            const CAL_MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];

            function renderCalendar() {
                if (!calGrid || !calMonthLabel) return;
                calMonthLabel.textContent = `${CAL_MONTHS[calMonth]} ${calYear}`;
                calGrid.innerHTML = '';

                const today = new Date();
                const firstDay = new Date(calYear, calMonth, 1).getDay();
                const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

                for (let i = 0; i < firstDay; i++) {
                    const pad = document.createElement('span');
                    pad.className = 'cal-day empty';
                    calGrid.appendChild(pad);
                }

                for (let d = 1; d <= daysInMonth; d++) {
                    const cell = document.createElement('span');
                    cell.className = 'cal-day';
                    cell.textContent = String(d);
                    if (
                        d === today.getDate() &&
                        calMonth === today.getMonth() &&
                        calYear === today.getFullYear()
                    ) {
                        cell.classList.add('today');
                    }
                    calGrid.appendChild(cell);
                }
            }

            if (calPrevBtn) {
                calPrevBtn.addEventListener('click', () => {
                    calMonth -= 1;
                    if (calMonth < 0) {
                        calMonth = 11;
                        calYear -= 1;
                    }
                    renderCalendar();
                });
            }
            if (calNextBtn) {
                calNextBtn.addEventListener('click', () => {
                    calMonth += 1;
                    if (calMonth > 11) {
                        calMonth = 0;
                        calYear += 1;
                    }
                    renderCalendar();
                });
            }
            if (calMonthLabel) {
                calMonthLabel.addEventListener('click', () => {
                    const t = new Date();
                    calYear = t.getFullYear();
                    calMonth = t.getMonth();
                    renderCalendar();
                });
            }
            renderCalendar();

            // =========================================================
            // Fullscreen Controller (macOS WKWebView + HTML5)
            // =========================================================
            function toggleFullScreen() {
                if (Picker.isOpen()) return;

                if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.toggleFullScreen) {
                    window.webkit.messageHandlers.toggleFullScreen.postMessage({});
                    return;
                }

                const isFull = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement;
                if (!isFull) {
                    const target = document.documentElement;
                    if (target.requestFullscreen) target.requestFullscreen().catch(() => {});
                    else if (target.webkitRequestFullscreen) target.webkitRequestFullscreen();
                    else if (target.mozRequestFullScreen) target.mozRequestFullScreen();
                } else {
                    if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
                    else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
                    else if (document.mozCancelFullScreen) document.mozCancelFullScreen();
                }
            }

            if (fullscreenSidebarBtn) {
                fullscreenSidebarBtn.addEventListener('click', () => {
                    closeDrawer();
                    toggleFullScreen();
                });
            }

            // =========================================================
            // Auto-Hiding Top-Right Settings Icon
            // =========================================================
            let idleTimer = null;
            function wakeTrigger() {
                if (!settingsTriggerBtn) return;
                settingsTriggerBtn.classList.remove('idle');
                clearTimeout(idleTimer);
                idleTimer = setTimeout(() => {
                    if (!drawerOpen && !Picker.isOpen()) {
                        settingsTriggerBtn.classList.add('idle');
                    }
                }, 3500);
            }

            ['mousemove', 'mousedown', 'touchstart', 'keydown'].forEach((evt) => {
                document.addEventListener(evt, wakeTrigger, { passive: true });
            });
            wakeTrigger();

            // =========================================================
            // Stage Gestures (Double-Click, Double-Tap, Long-Press, Right-Click)
            // =========================================================
            if (hero) {
                hero.addEventListener('dblclick', (e) => {
                    if (Picker.isOpen() || drawerOpen || e.target.closest('#settingsTriggerBtn')) return;
                    e.preventDefault();
                    toggleFullScreen();
                });

                let lastTapTime = 0;
                let longPressTimer = null;
                let touchMoved = false;

                hero.addEventListener('touchstart', (e) => {
                    if (Picker.isOpen() || drawerOpen || e.target.closest('#settingsTriggerBtn')) return;
                    touchMoved = false;
                    if (e.touches.length === 1) {
                        longPressTimer = setTimeout(() => {
                            longPressTimer = null;
                            openDrawer();
                        }, 500);
                    }
                }, { passive: true });

                hero.addEventListener('touchmove', () => {
                    touchMoved = true;
                    if (longPressTimer) {
                        clearTimeout(longPressTimer);
                        longPressTimer = null;
                    }
                }, { passive: true });

                hero.addEventListener('touchend', (e) => {
                    if (longPressTimer) {
                        clearTimeout(longPressTimer);
                        longPressTimer = null;
                    }
                    if (Picker.isOpen() || drawerOpen || touchMoved || e.target.closest('#settingsTriggerBtn')) return;

                    const now = Date.now();
                    if (now - lastTapTime < 300) {
                        e.preventDefault();
                        lastTapTime = 0;
                        toggleFullScreen();
                    } else {
                        lastTapTime = now;
                    }
                });
            }

            window.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                if (!Picker.isOpen()) {
                    openDrawer();
                }
            }, true);

            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && drawerOpen) {
                    closeDrawer();
                    return;
                }
                if (Picker.isOpen() || drawerOpen) return;
                if (e.key === 'f' || e.key === 'F') {
                    toggleFullScreen();
                } else if (e.key === 'c' || e.key === 'C') {
                    Picker.open();
                } else if (e.key === 's' || e.key === 'S') {
                    openDrawer();
                }
            });

            // =========================================================
            // First-Time Visit Toast
            // =========================================================
            if (!Store.hasVisited()) {
                const toast = document.createElement('div');
                toast.className = 'toast';
                toast.innerHTML = '<strong>Tip:</strong> Right-click for settings &amp; countdown &middot; Double-click for Fullscreen.';
                document.body.appendChild(toast);

                setTimeout(() => toast.classList.add('show'), 900);
                setTimeout(() => {
                    toast.classList.remove('show');
                    Store.markVisited();
                    setTimeout(() => toast.remove(), 900);
                }, 7000);
            }
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => window.DarkTime.App.init());
    } else {
        window.DarkTime.App.init();
    }
})();
