(() => {
    'use strict';

    window.DarkTime = window.DarkTime || {};
    window.DarkTime.App = {
        init() {
            const { Store, Clock, Picker } = window.DarkTime;

            Clock.init();
            Picker.init();

            const hero = document.querySelector('.hero');
            const hudBar = document.getElementById('hudBar');
            const setTimerBtn = document.getElementById('setTimerBtn');
            const formatToggleBtn = document.getElementById('formatToggleBtn');
            const accentCycleBtn = document.getElementById('accentCycleBtn');
            const fullscreenBtn = document.getElementById('fullscreenBtn');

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
                    if (target.requestFullscreen) {
                        target.requestFullscreen().catch(() => {});
                    } else if (target.webkitRequestFullscreen) {
                        target.webkitRequestFullscreen();
                    } else if (target.mozRequestFullScreen) {
                        target.mozRequestFullScreen();
                    }
                } else {
                    if (document.exitFullscreen) {
                        document.exitFullscreen().catch(() => {});
                    } else if (document.webkitExitFullscreen) {
                        document.webkitExitFullscreen();
                    } else if (document.mozCancelFullScreen) {
                        document.mozCancelFullScreen();
                    }
                }
            }

            // =========================================================
            // Auto-Hiding HUD Bar (Zero-Distraction OLED Mode)
            // =========================================================
            let idleTimer = null;

            function wakeHud() {
                if (!hudBar) return;
                hudBar.classList.remove('idle');
                clearTimeout(idleTimer);
                idleTimer = setTimeout(() => {
                    if (!Picker.isOpen()) {
                        hudBar.classList.add('idle');
                    }
                }, 3800);
            }

            ['mousemove', 'mousedown', 'touchstart', 'keydown'].forEach((evt) => {
                document.addEventListener(evt, wakeHud, { passive: true });
            });
            wakeHud();

            // HUD Buttons
            if (setTimerBtn) setTimerBtn.addEventListener('click', () => Picker.open());
            if (formatToggleBtn) formatToggleBtn.addEventListener('click', () => Store.toggle24Hour());
            if (accentCycleBtn) accentCycleBtn.addEventListener('click', () => Store.cycleAccent());
            if (fullscreenBtn) fullscreenBtn.addEventListener('click', toggleFullScreen);

            // =========================================================
            // Stage Gestures (Double-Click, Double-Tap, Long-Press, Right-Click)
            // =========================================================
            if (hero) {
                hero.addEventListener('dblclick', (e) => {
                    if (Picker.isOpen() || e.target.closest('.hud-bar')) return;
                    e.preventDefault();
                    toggleFullScreen();
                });

                let lastTapTime = 0;
                let longPressTimer = null;
                let touchMoved = false;

                hero.addEventListener('touchstart', (e) => {
                    if (Picker.isOpen() || e.target.closest('.hud-bar')) return;
                    touchMoved = false;
                    if (e.touches.length === 1) {
                        longPressTimer = setTimeout(() => {
                            longPressTimer = null;
                            Picker.open();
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
                    if (Picker.isOpen() || touchMoved || e.target.closest('.hud-bar')) return;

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
                    Picker.open();
                }
            });

            // Keyboard Shortcuts
            document.addEventListener('keydown', (e) => {
                if (Picker.isOpen()) return;
                if (e.key === 'f' || e.key === 'F') {
                    toggleFullScreen();
                } else if (e.key === 'c' || e.key === 'C' || e.key === ' ') {
                    e.preventDefault();
                    Picker.open();
                } else if (e.key === 'm' || e.key === 'M') {
                    Store.toggle24Hour();
                } else if (e.key === 't' || e.key === 'T') {
                    Store.cycleAccent();
                }
            });

            // =========================================================
            // First-Time Visit Toast
            // =========================================================
            if (!Store.hasVisited()) {
                const toast = document.createElement('div');
                toast.className = 'toast';
                toast.innerHTML = '<strong>Tip:</strong> Right-click or press <code>C</code> to set countdown &middot; Double-click for Fullscreen.';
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
