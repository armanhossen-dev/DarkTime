(() => {
    'use strict';

    window.DarkTime = window.DarkTime || {};
    window.DarkTime.App = {
        init() {
            const { Store, Clock, Picker, ACCENT_PRESETS, BG_PRESETS, FONTS } = window.DarkTime;

            Clock.init();
            Picker.init();

            const hero = document.querySelector('.hero');
            const settingsTriggerBtn = document.getElementById('settingsTriggerBtn');
            const drawerBackdrop = document.getElementById('drawerBackdrop');
            const closeDrawerBtn = document.getElementById('closeDrawerBtn');
            const openPickerSidebarBtn = document.getElementById('openPickerSidebarBtn');
            const resetCountdownSidebarBtn = document.getElementById('resetCountdownSidebarBtn');
            const fullscreenSidebarBtn = document.getElementById('fullscreenSidebarBtn');
            const format12Btn = document.getElementById('format12Btn');
            const format24Btn = document.getElementById('format24Btn');
            const accentSwatchesEl = document.getElementById('accentSwatches');
            const customAccentInput = document.getElementById('customAccentInput');
            const bgSwatchesEl = document.getElementById('bgSwatches');
            const customBgInput = document.getElementById('customBgInput');
            const fontOptionsEl = document.getElementById('fontOptions');
            const sidebarPresetBtns = document.querySelectorAll('[data-sidebar-preset]');

            let drawerOpen = false;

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

                if (fontOptionsEl) {
                    fontOptionsEl.querySelectorAll('.font-btn').forEach((btn) => {
                        btn.classList.toggle('active', btn.dataset.fontId === state.fontId);
                    });
                }
            }

            // Populate Swatches & Font Options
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

            if (fontOptionsEl) {
                Object.entries(FONTS).forEach(([id, font]) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'font-btn';
                    btn.dataset.fontId = id;
                    btn.textContent = font.label;
                    btn.style.fontFamily = font.family;
                    btn.addEventListener('click', () => Store.setFont(id));
                    fontOptionsEl.appendChild(btn);
                });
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
                    closeDrawer();
                    Picker.open();
                });
            }

            if (resetCountdownSidebarBtn) {
                resetCountdownSidebarBtn.addEventListener('click', () => {
                    Store.clearCountdown();
                });
            }

            sidebarPresetBtns.forEach((btn) => {
                btn.addEventListener('click', () => {
                    const mins = Number(btn.dataset.sidebarPreset);
                    if (!Number.isFinite(mins)) return;
                    Store.setCountdown(Date.now() + mins * 60 * 1000);
                    closeDrawer();
                });
            });

            if (format12Btn) format12Btn.addEventListener('click', () => Store.set24Hour(false));
            if (format24Btn) format24Btn.addEventListener('click', () => Store.set24Hour(true));
            if (customAccentInput) customAccentInput.addEventListener('input', (e) => Store.setAccent(e.target.value));
            if (customBgInput) customBgInput.addEventListener('input', (e) => Store.setBg(e.target.value));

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
                    const target = hero || document.documentElement;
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
            // Auto-Hiding Top-Left Settings Icon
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

            document.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                if (!Picker.isOpen()) {
                    openDrawer();
                }
            });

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
