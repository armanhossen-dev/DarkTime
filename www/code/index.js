(() => {
    'use strict';

    const STORAGE_KEY = 'reverse_countdown_target_ts';
    const DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

    // Stage & Display elements
    const hero = document.querySelector('.hero');
    const clockDisplay = document.getElementById('clockDisplay');
    const hrEl = document.getElementById('hr');
    const minEl = document.getElementById('min');
    const secEl = document.getElementById('sec');
    const dateDisplay = document.getElementById('dateDisplay');
    const dayDisplay = document.getElementById('dayDisplay');
    const realTimeEl = document.getElementById('realTime');

    // Picker Modal elements
    const pickerModal = document.getElementById('pickerModal');
    const pickerSubtitle = document.getElementById('pickerSubtitle');
    const hourBox = document.getElementById('hourBox');
    const minuteBox = document.getElementById('minuteBox');
    const amBtn = document.getElementById('amBtn');
    const pmBtn = document.getElementById('pmBtn');
    const dialWrapper = document.getElementById('dialWrapper');
    const clockDial = document.getElementById('clockDial');
    const dialHand = document.getElementById('dialHand');
    const dialHandTip = document.getElementById('dialHandTip');
    const dialNumbers = document.getElementById('dialNumbers');
    const keyboardWrapper = document.getElementById('keyboardWrapper');
    const kbHour = document.getElementById('kbHour');
    const kbMinute = document.getElementById('kbMinute');
    const toggleInputModeBtn = document.getElementById('toggleInputMode');
    const keyboardIcon = document.getElementById('keyboardIcon');
    const clockIcon = document.getElementById('clockIcon');
    const resetBtn = document.getElementById('resetBtn');
    const cancelBtn = document.getElementById('cancelBtn');
    const okBtn = document.getElementById('okBtn');

    // State
    let targetTimestamp = loadTargetTimestamp();
    let pickerOpen = false;
    let pickerMode = 'hour'; // 'hour' | 'minute'
    let inputMode = 'dial';  // 'dial' | 'keyboard'
    let selectedHour = 12;   // 1..12
    let selectedMinute = 0;  // 0..59
    let selectedPeriod = 'PM'; // 'AM' | 'PM'
    let isDraggingDial = false;

    const DIAL_CENTER = 128;
    const DIAL_RADIUS = 98;

    function pad2(n) {
        return String(n).padStart(2, '0');
    }

    function loadTargetTimestamp() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return null;
            const ts = Number(raw);
            return Number.isFinite(ts) ? ts : null;
        } catch {
            return null;
        }
    }

    function saveTargetTimestamp(ts) {
        try {
            if (ts === null) {
                localStorage.removeItem(STORAGE_KEY);
            } else {
                localStorage.setItem(STORAGE_KEY, String(ts));
            }
        } catch {
            // ignore storage errors
        }
    }

    // =========================================================
    // 1. Clock & Reverse Countdown Logic
    // =========================================================
    function updateClock() {
        const now = new Date();
        const nowH24 = now.getHours();
        const nowPeriod = nowH24 >= 12 ? 'PM' : 'AM';
        const nowH12 = nowH24 % 12 || 12;
        const nowM = now.getMinutes();
        const nowS = now.getSeconds();

        if (realTimeEl) {
            realTimeEl.textContent = `${pad2(nowH12)}:${pad2(nowM)}:${pad2(nowS)} ${nowPeriod}`;
        }

        const day = pad2(now.getDate());
        const month = pad2(now.getMonth() + 1);
        const year = now.getFullYear();
        dateDisplay.textContent = `${day} . ${month} . ${year}`;
        dayDisplay.textContent = DAYS[now.getDay()];

        if (targetTimestamp !== null) {
            const diffMs = Math.max(0, targetTimestamp - Date.now());
            const totalSeconds = Math.ceil(diffMs / 1000);
            const hrs = Math.floor(totalSeconds / 3600);
            const mins = Math.floor((totalSeconds % 3600) / 60);
            const secs = totalSeconds % 60;

            hrEl.textContent = pad2(hrs);
            minEl.textContent = pad2(mins);
            secEl.textContent = pad2(secs);
            hrEl.setAttribute('data-ampm', '');

            if (realTimeEl) realTimeEl.classList.remove('hidden');
            clockDisplay.classList.toggle('finished', diffMs === 0);
        } else {
            hrEl.textContent = pad2(nowH12);
            minEl.textContent = pad2(nowM);
            secEl.textContent = pad2(nowS);
            hrEl.setAttribute('data-ampm', nowPeriod);

            if (realTimeEl) realTimeEl.classList.add('hidden');
            clockDisplay.classList.remove('finished');
        }
    }

    setInterval(updateClock, 200);
    updateClock();

    // =========================================================
    // 2. Fullscreen Logic (Double-Click & Touch Double-Tap)
    // =========================================================
    function toggleFullScreenMode() {
        if (pickerOpen) return;

        // 1. Native macOS WKWebView bridge (DMG app)
        if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.toggleFullScreen) {
            window.webkit.messageHandlers.toggleFullScreen.postMessage({});
            return;
        }

        // 2. Standard HTML5 Fullscreen API (Browsers, Windows, Mobile)
        const isFullScreen = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement;
        if (!isFullScreen) {
            const target = hero || document.documentElement;
            if (target.requestFullscreen) {
                target.requestFullscreen().catch(err => console.error(err));
            } else if (target.webkitRequestFullscreen) {
                target.webkitRequestFullscreen();
            } else if (target.mozRequestFullScreen) {
                target.mozRequestFullScreen();
            }
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen().catch(err => console.error(err));
            } else if (document.webkitExitFullscreen) {
                document.webkitExitFullscreen();
            } else if (document.mozCancelFullScreen) {
                document.mozCancelFullScreen();
            }
        }
    }

    if (hero) {
        hero.addEventListener('dblclick', (e) => {
            if (pickerOpen) return;
            e.preventDefault();
            toggleFullScreenMode();
        });

        // Touch double-tap & long-press support
        let lastTapTime = 0;
        let longPressTimer = null;
        let touchMoved = false;

        hero.addEventListener('touchstart', (e) => {
            if (pickerOpen) return;
            touchMoved = false;
            if (e.touches.length === 1) {
                longPressTimer = setTimeout(() => {
                    longPressTimer = null;
                    openPicker();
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
            if (pickerOpen || touchMoved) return;

            const now = Date.now();
            if (now - lastTapTime < 300) {
                e.preventDefault();
                lastTapTime = 0;
                toggleFullScreenMode();
            } else {
                lastTapTime = now;
            }
        });
    }

    // =========================================================
    // 3. Right-Click -> Open Android Material 3 Time Picker
    // =========================================================
    document.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (!pickerOpen) {
            openPicker();
        }
    });

    function openPicker() {
        pickerOpen = true;

        const base = targetTimestamp !== null && targetTimestamp > Date.now()
            ? new Date(targetTimestamp)
            : new Date(Date.now() + 60 * 60 * 1000);

        const h24 = base.getHours();
        selectedPeriod = h24 >= 12 ? 'PM' : 'AM';
        selectedHour = h24 % 12 || 12;
        selectedMinute = base.getMinutes();

        pickerMode = 'hour';
        setInputMode('dial');
        resetBtn.classList.toggle('hidden', targetTimestamp === null);

        syncPickerUI();
        pickerModal.classList.add('open');
        pickerModal.setAttribute('aria-hidden', 'false');
    }

    function closePicker() {
        pickerOpen = false;
        isDraggingDial = false;
        pickerModal.classList.remove('open');
        pickerModal.setAttribute('aria-hidden', 'true');
    }

    function setInputMode(mode) {
        inputMode = mode;
        if (mode === 'dial') {
            dialWrapper.classList.remove('hidden');
            keyboardWrapper.classList.add('hidden');
            keyboardIcon.classList.remove('hidden');
            clockIcon.classList.add('hidden');
        } else {
            dialWrapper.classList.add('hidden');
            keyboardWrapper.classList.remove('hidden');
            keyboardIcon.classList.add('hidden');
            clockIcon.classList.remove('hidden');
            kbHour.value = pad2(selectedHour);
            kbMinute.value = pad2(selectedMinute);
            kbHour.focus();
            kbHour.select();
        }
    }

    function computeTargetDate() {
        let h24 = selectedHour % 12;
        if (selectedPeriod === 'PM') h24 += 12;
        const target = new Date();
        target.setHours(h24, selectedMinute, 0, 0);
        if (target.getTime() <= Date.now()) {
            target.setDate(target.getDate() + 1);
        }
        return target;
    }

    function updateSubtitlePreview() {
        const target = computeTargetDate();
        const diffMs = Math.max(0, target.getTime() - Date.now());
        const totalMins = Math.round(diffMs / 60000);
        const h = Math.floor(totalMins / 60);
        const m = totalMins % 60;
        const isTomorrow = target.getDate() !== new Date().getDate();
        const dayTag = isTomorrow ? 'tomorrow · ' : '';
        pickerSubtitle.textContent = `${dayTag}${h}h ${m}m left`;
    }

    function syncPickerUI() {
        hourBox.textContent = pad2(selectedHour);
        minuteBox.textContent = pad2(selectedMinute);

        hourBox.classList.toggle('active', pickerMode === 'hour');
        minuteBox.classList.toggle('active', pickerMode === 'minute');

        amBtn.classList.toggle('active', selectedPeriod === 'AM');
        pmBtn.classList.toggle('active', selectedPeriod === 'PM');

        kbHour.value = pad2(selectedHour);
        kbMinute.value = pad2(selectedMinute);

        renderDial();
        updateSubtitlePreview();
    }

    // =========================================================
    // 4. Circular Analog Clock Dial
    // =========================================================
    function renderDial() {
        dialNumbers.innerHTML = '';

        const items = pickerMode === 'hour'
            ? [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
            : [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

        items.forEach((val, idx) => {
            const angleDeg = idx * 30;
            const rad = (angleDeg * Math.PI) / 180;
            const x = DIAL_CENTER + DIAL_RADIUS * Math.sin(rad);
            const y = DIAL_CENTER - DIAL_RADIUS * Math.cos(rad);

            const el = document.createElement('div');
            el.className = 'dial-num';
            el.style.left = `${x}px`;
            el.style.top = `${y}px`;
            el.textContent = pickerMode === 'hour' ? String(val) : pad2(val);

            const isSelected = pickerMode === 'hour'
                ? val === selectedHour
                : val === selectedMinute;
            if (isSelected) {
                el.classList.add('selected');
            }

            dialNumbers.appendChild(el);
        });

        const angleFromTop = pickerMode === 'hour'
            ? (selectedHour % 12) * 30
            : selectedMinute * 6;

        dialHand.style.transform = `translate(-50%, 0) rotate(${angleFromTop + 180}deg)`;

        const showSmallDot = pickerMode === 'minute' && selectedMinute % 5 !== 0;
        dialHandTip.classList.toggle('small-dot', showSmallDot);
    }

    function updateFromDialPointer(clientX, clientY) {
        const rect = clockDial.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = clientX - cx;
        const dy = clientY - cy;

        const angleFromTop = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;

        if (pickerMode === 'hour') {
            const step = Math.round(angleFromTop / 30) % 12;
            selectedHour = step === 0 ? 12 : step;
        } else {
            selectedMinute = Math.round(angleFromTop / 6) % 60;
        }

        syncPickerUI();
    }

    clockDial.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        isDraggingDial = true;
        clockDial.setPointerCapture(e.pointerId);
        updateFromDialPointer(e.clientX, e.clientY);
    });

    clockDial.addEventListener('pointermove', (e) => {
        if (!isDraggingDial) return;
        updateFromDialPointer(e.clientX, e.clientY);
    });

    clockDial.addEventListener('pointerup', (e) => {
        if (!isDraggingDial) return;
        isDraggingDial = false;
        if (clockDial.hasPointerCapture(e.pointerId)) {
            clockDial.releasePointerCapture(e.pointerId);
        }
        // Auto-advance from Hour to Minute just like Android Clock
        if (pickerMode === 'hour') {
            pickerMode = 'minute';
            syncPickerUI();
        }
    });

    clockDial.addEventListener('pointercancel', () => {
        isDraggingDial = false;
    });

    // =========================================================
    // 5. Modal Controls
    // =========================================================
    hourBox.addEventListener('click', () => {
        pickerMode = 'hour';
        if (inputMode !== 'dial') setInputMode('dial');
        syncPickerUI();
    });

    minuteBox.addEventListener('click', () => {
        pickerMode = 'minute';
        if (inputMode !== 'dial') setInputMode('dial');
        syncPickerUI();
    });

    amBtn.addEventListener('click', () => {
        selectedPeriod = 'AM';
        syncPickerUI();
    });

    pmBtn.addEventListener('click', () => {
        selectedPeriod = 'PM';
        syncPickerUI();
    });

    toggleInputModeBtn.addEventListener('click', () => {
        setInputMode(inputMode === 'dial' ? 'keyboard' : 'dial');
    });

    kbHour.addEventListener('input', () => {
        const v = parseInt(kbHour.value, 10);
        if (!Number.isNaN(v) && v >= 1 && v <= 12) {
            selectedHour = v;
            hourBox.textContent = pad2(v);
            updateSubtitlePreview();
        }
    });

    kbMinute.addEventListener('input', () => {
        const v = parseInt(kbMinute.value, 10);
        if (!Number.isNaN(v) && v >= 0 && v <= 59) {
            selectedMinute = v;
            minuteBox.textContent = pad2(v);
            updateSubtitlePreview();
        }
    });

    okBtn.addEventListener('click', () => {
        if (inputMode === 'keyboard') {
            const h = Math.min(12, Math.max(1, parseInt(kbHour.value, 10) || 12));
            const m = Math.min(59, Math.max(0, parseInt(kbMinute.value, 10) || 0));
            selectedHour = h;
            selectedMinute = m;
        }
        const target = computeTargetDate();
        targetTimestamp = target.getTime();
        saveTargetTimestamp(targetTimestamp);
        closePicker();
        updateClock();
    });

    cancelBtn.addEventListener('click', closePicker);

    resetBtn.addEventListener('click', () => {
        targetTimestamp = null;
        saveTargetTimestamp(null);
        closePicker();
        updateClock();
    });

    pickerModal.addEventListener('click', (e) => {
        if (e.target === pickerModal) {
            closePicker();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (!pickerOpen) return;
        if (e.key === 'Escape') {
            closePicker();
        } else if (e.key === 'Enter') {
            okBtn.click();
        }
    });

    // =========================================================
    // 6. First-Time Visit Notification
    // =========================================================
    window.addEventListener('DOMContentLoaded', () => {
        const hasVisited = localStorage.getItem('darktime_visited');

        if (!hasVisited) {
            const toast = document.createElement('div');
            toast.className = 'toast';
            toast.innerHTML = '<strong>Tip:</strong> Right-click to set countdown &middot; Double-click for Fullscreen.';
            document.body.appendChild(toast);

            setTimeout(() => {
                toast.classList.add('show');
            }, 1000);

            setTimeout(() => {
                toast.classList.remove('show');
                localStorage.setItem('darktime_visited', 'true');
                setTimeout(() => toast.remove(), 1000);
            }, 7000);
        }
    });
})();
