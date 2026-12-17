(() => {
    'use strict';

    const DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

    function pad2(n) {
        return String(n).padStart(2, '0');
    }

    function setDigit(el, value) {
        if (el.textContent === value) return;
        el.textContent = value;
        el.classList.remove('tick');
        void el.offsetWidth;
        el.classList.add('tick');
    }

    function formatClockTime(date, is24Hour) {
        const h24 = date.getHours();
        const m = pad2(date.getMinutes());
        const s = pad2(date.getSeconds());
        if (is24Hour) {
            return `${pad2(h24)}:${m}:${s}`;
        }
        const period = h24 >= 12 ? 'PM' : 'AM';
        const h12 = pad2(h24 % 12 || 12);
        return `${h12}:${m}:${s} ${period}`;
    }

    function formatTargetBadge(ts, is24Hour) {
        const d = new Date(ts);
        const m = pad2(d.getMinutes());
        if (is24Hour) {
            return `${pad2(d.getHours())}:${m}`;
        }
        const period = d.getHours() >= 12 ? 'PM' : 'AM';
        const h12 = d.getHours() % 12 || 12;
        return `${pad2(h12)}:${m} ${period}`;
    }

    window.DarkTime = window.DarkTime || {};
    window.DarkTime.Clock = {
        init() {
            const { Store, ACCENTS, Audio } = window.DarkTime;

            const clockDisplay = document.getElementById('clockDisplay');
            const hrEl = document.getElementById('hr');
            const minEl = document.getElementById('min');
            const secEl = document.getElementById('sec');
            const dateDisplay = document.getElementById('dateDisplay');
            const dayDisplay = document.getElementById('dayDisplay');
            const realTimeEl = document.getElementById('realTime');
            const statusTextEl = document.getElementById('statusText');
            const statusDotEl = document.getElementById('statusDot');
            const formatBtn = document.getElementById('formatToggleBtn');
            const progressTrack = document.getElementById('horizonTrack');
            const progressFill = document.getElementById('horizonFill');

            function applyTheme(state) {
                const palette = ACCENTS[state.accent] || ACCENTS.white;
                const root = document.documentElement.style;
                root.setProperty('--accent', palette.hex);
                root.setProperty('--accent-dim', palette.dim);
                root.setProperty('--accent-glow', palette.glow);
                if (formatBtn) {
                    formatBtn.textContent = state.is24Hour ? '24H' : '12H';
                }
            }

            function render() {
                const state = Store.getState();
                const now = new Date();
                const nowMs = now.getTime();
                const isCountdown = state.targetTimestamp !== null;

                // Date & Day
                dateDisplay.textContent = `${pad2(now.getDate())} . ${pad2(now.getMonth() + 1)} . ${now.getFullYear()}`;
                dayDisplay.textContent = DAYS[now.getDay()];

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

                    realTimeEl.textContent = `NOW ${formatClockTime(now, state.is24Hour)}`;
                    realTimeEl.classList.remove('hidden');

                    const isFinished = diffMs === 0;
                    clockDisplay.classList.toggle('finished', isFinished);
                    clockDisplay.classList.add('is-countdown');

                    if (statusTextEl) {
                        statusTextEl.textContent = isFinished
                            ? 'TARGET REACHED'
                            : `COUNTDOWN · ${formatTargetBadge(state.targetTimestamp, state.is24Hour)}`;
                    }
                    if (statusDotEl) {
                        statusDotEl.classList.toggle('active', !isFinished);
                        statusDotEl.classList.toggle('alert', isFinished);
                    }

                    // Horizon progress bar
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
                    clockDisplay.classList.remove('finished', 'is-countdown');

                    if (statusTextEl) statusTextEl.textContent = 'LIVE CHRONOMETER';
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
