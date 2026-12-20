(() => {
    'use strict';

    const DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

    function pad2(n) {
        return String(n).padStart(2, '0');
    }

    function setDigit(el, value) {
        if (!el || el.textContent === value) return;
        el.textContent = value;
        el.classList.remove('tick');
        void el.offsetWidth;
        el.classList.add('tick');
    }

    function hexToRgba(hex, alpha) {
        const clean = hex.replace('#', '');
        const full = clean.length === 3
            ? clean.split('').map((c) => c + c).join('')
            : clean;
        const num = parseInt(full, 16);
        if (Number.isNaN(num)) return `rgba(255, 255, 255, ${alpha})`;
        const r = (num >> 16) & 255;
        const g = (num >> 8) & 255;
        const b = num & 255;
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    function formatClockParts(date, is24Hour) {
        const h24 = date.getHours();
        const m = pad2(date.getMinutes());
        const s = pad2(date.getSeconds());
        if (is24Hour) return { text: `${pad2(h24)}:${m}:${s}`, period: '' };
        const period = h24 >= 12 ? 'PM' : 'AM';
        return { text: `${pad2(h24 % 12 || 12)}:${m}:${s}`, period };
    }

    function formatTargetBadge(ts, is24Hour) {
        const d = new Date(ts);
        const m = pad2(d.getMinutes());
        if (is24Hour) return `${pad2(d.getHours())}:${m}`;
        const period = d.getHours() >= 12 ? 'PM' : 'AM';
        return `${pad2(d.getHours() % 12 || 12)}:${m} ${period}`;
    }

    window.DarkTime = window.DarkTime || {};
    window.DarkTime.Clock = {
        init() {
            const { Store, FONTS, Audio } = window.DarkTime;

            const clockDisplay = document.getElementById('clockDisplay');
            const hrEl = document.getElementById('hr');
            const minEl = document.getElementById('min');
            const secEl = document.getElementById('sec');
            const dateDisplay = document.getElementById('dateDisplay');
            const dayDisplay = document.getElementById('dayDisplay');
            const realTimeEl = document.getElementById('realTime');
            const statusTextEl = document.getElementById('sidebarStatusText');
            const statusDotEl = document.getElementById('sidebarStatusDot');
            const progressTrack = document.getElementById('horizonTrack');
            const progressFill = document.getElementById('horizonFill');
            const resetCountdownSidebarBtn = document.getElementById('resetCountdownSidebarBtn');

            function applyTheme(state) {
                const root = document.documentElement.style;
                root.setProperty('--bg', state.bgHex);
                root.setProperty('--accent', state.accentHex);
                root.setProperty('--accent-dim', hexToRgba(state.accentHex, 0.45));
                root.setProperty('--accent-glow', hexToRgba(state.accentHex, 0.16));
                const fontObj = FONTS[state.fontId] || FONTS.azeret;
                root.setProperty('--clock-font', fontObj.family);
            }

            function render() {
                const state = Store.getState();
                const now = new Date();
                const nowMs = now.getTime();
                const isCountdown = state.targetTimestamp !== null;

                setDigit(dateDisplay, `${pad2(now.getDate())} . ${pad2(now.getMonth() + 1)} . ${now.getFullYear()}`);
                setDigit(dayDisplay, DAYS[now.getDay()]);

                if (resetCountdownSidebarBtn) {
                    resetCountdownSidebarBtn.classList.toggle('hidden', !isCountdown);
                }

                if (isCountdown) {
                    const diffMs = Math.max(0, state.targetTimestamp - nowMs);
                    const totalSeconds = Math.ceil(diffMs / 1000);
                    const hrs = Math.floor(totalSeconds / 3600);
                    const mins = Math.floor((totalSeconds % 3600) / 60);
                    const secs = totalSeconds % 60;

                    setDigit(hrEl, pad2(hrs));
                    setDigit(minEl, pad2(mins));
                    setDigit(secEl, pad2(secs));
                    hrEl.setAttribute('data-ampm', '');

                    const rt = formatClockParts(now, state.is24Hour);
                    realTimeEl.textContent = rt.text;
                    realTimeEl.setAttribute('data-ampm', rt.period);
                    realTimeEl.classList.remove('hidden');

                    const isFinished = diffMs === 0;
                    clockDisplay.classList.toggle('finished', isFinished);

                    if (statusTextEl) {
                        setDigit(statusTextEl, isFinished
                            ? 'TARGET REACHED'
                            : `COUNTDOWN · ${formatTargetBadge(state.targetTimestamp, state.is24Hour)}`);
                    }
                    if (statusDotEl) {
                        statusDotEl.classList.toggle('active', !isFinished);
                        statusDotEl.classList.toggle('alert', isFinished);
                    }

                    if (progressTrack && progressFill) {
                        progressTrack.classList.remove('hidden');
                        const totalSpan = Math.max(1000, state.targetTimestamp - (state.startTimestamp || nowMs));
                        const remainingRatio = Math.min(1, Math.max(0, diffMs / totalSpan));
                        progressFill.style.transform = `scaleX(${remainingRatio})`;
                    }

                    if (isFinished && !state.finishedChimePlayed) {
                        Store.markChimePlayed();
                        Audio.playFinishChime();
                    }
                } else {
                    const h24 = now.getHours();
                    const period = h24 >= 12 ? 'PM' : 'AM';
                    const displayHour = state.is24Hour ? h24 : (h24 % 12 || 12);

                    setDigit(hrEl, pad2(displayHour));
                    setDigit(minEl, pad2(now.getMinutes()));
                    setDigit(secEl, pad2(now.getSeconds()));
                    hrEl.setAttribute('data-ampm', state.is24Hour ? '24H' : period);

                    realTimeEl.classList.add('hidden');
                    clockDisplay.classList.remove('finished');

                    if (statusTextEl) setDigit(statusTextEl, 'LIVE CHRONOMETER');
                    if (statusDotEl) statusDotEl.classList.remove('active', 'alert');
                    if (progressTrack) progressTrack.classList.add('hidden');
                }
            }

            Store.subscribe((state) => {
                applyTheme(state);
                render();
            });

            applyTheme(Store.getState());
            render();
            setInterval(render, 200);
        }
    };
})();
