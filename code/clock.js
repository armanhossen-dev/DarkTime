(() => {
    'use strict';

    const DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
    const PIXEL_OFFSETS = [[0, 0], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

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
        return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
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

    function formatRemainingHMS(diffMs) {
        const totalSeconds = Math.ceil(Math.max(0, diffMs) / 1000);
        const hrs = Math.floor(totalSeconds / 3600);
        const mins = Math.floor((totalSeconds % 3600) / 60);
        const secs = totalSeconds % 60;
        return `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}`;
    }

    function formatWorldTime(now, tz, is24Hour) {
        try {
            return new Intl.DateTimeFormat('en-US', {
                timeZone: tz,
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: !is24Hour
            }).format(now);
        } catch {
            return '';
        }
    }

    function sendNotification(title, body) {
        if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
        try {
            new Notification(title, { body, icon: 'img/clock.png' });
        } catch {
            // Ignore notification errors
        }
    }

    window.DarkTime = window.DarkTime || {};
    window.DarkTime.Clock = {
        init() {
            const { Store, FONTS, WORLD_ZONES, Audio } = window.DarkTime;

            const containerEl = document.querySelector('.container');
            const clockDisplay = document.getElementById('clockDisplay');
            const topNoteBanner = document.getElementById('topNoteBanner');
            const topNoteText = document.getElementById('topNoteText');
            const topNoteDismiss = document.getElementById('topNoteDismiss');
            const countdownLabelEl = document.getElementById('countdownLabel');
            const hrEl = document.getElementById('hr');
            const minEl = document.getElementById('min');
            const secEl = document.getElementById('sec');
            const dateDisplay = document.getElementById('dateDisplay');
            const dayDisplay = document.getElementById('dayDisplay');
            const realTimeEl = document.getElementById('realTime');
            const worldTimeEl = document.getElementById('worldTime');
            const statusTextEl = document.getElementById('sidebarStatusText');
            const statusDotEl = document.getElementById('sidebarStatusDot');
            const progressTrack = document.getElementById('horizonTrack');
            const progressFill = document.getElementById('horizonFill');
            const resetCountdownSidebarBtn = document.getElementById('resetCountdownSidebarBtn');
            const sideLeftEl = document.getElementById('sideLeft');
            const sideRightEl = document.getElementById('sideRight');
            const sidebarListEl = document.getElementById('sidebarCountdownList');

            let pixelIdx = 0;

            if (topNoteDismiss) {
                topNoteDismiss.addEventListener('click', () => Store.clearLastEnded());
            }

            function applyTheme(state) {
                const root = document.documentElement.style;
                root.setProperty('--bg', state.bgHex);
                root.setProperty('--accent', state.accentHex);
                root.setProperty('--accent-dim', hexToRgba(state.accentHex, 0.45));
                root.setProperty('--accent-glow', hexToRgba(state.accentHex, 0.16));
                root.setProperty('--clock-opacity', String(state.brightness / 100));
                const fontObj = FONTS[state.fontId] || FONTS.azeret;
                root.setProperty('--clock-font', fontObj.family);
            }

            function renderSideColumn(container, items, nowMs, is24Hour) {
                if (!container) return;
                if (items.length === 0) {
                    container.classList.add('hidden');
                    container.innerHTML = '';
                    container.dataset.sig = '';
                    return;
                }
                container.classList.remove('hidden');

                const signature = items.map((c) => `${c.id}:${c.label}`).join('|');
                if (container.dataset.sig !== signature) {
                    container.dataset.sig = signature;
                    container.innerHTML = '';
                    items.forEach((c) => {
                        const card = document.createElement('div');
                        card.className = 'side-card';
                        card.dataset.id = c.id;

                        if (c.label) {
                            const lblEl = document.createElement('div');
                            lblEl.className = 'side-label';
                            lblEl.textContent = c.label;
                            card.appendChild(lblEl);
                        }

                        const timeEl = document.createElement('div');
                        timeEl.className = 'side-time';

                        const metaEl = document.createElement('div');
                        metaEl.className = 'side-meta';

                        const removeBtn = document.createElement('button');
                        removeBtn.type = 'button';
                        removeBtn.className = 'side-remove';
                        removeBtn.setAttribute('aria-label', 'Remove countdown');
                        removeBtn.textContent = '×';
                        removeBtn.addEventListener('click', (e) => {
                            e.stopPropagation();
                            Store.removeCountdown(c.id);
                        });

                        card.appendChild(timeEl);
                        card.appendChild(metaEl);
                        card.appendChild(removeBtn);
                        container.appendChild(card);
                    });
                }

                const cards = container.querySelectorAll('.side-card');
                items.forEach((c, idx) => {
                    const card = cards[idx];
                    if (!card) return;
                    card.querySelector('.side-time').textContent = formatRemainingHMS(c.targetTimestamp - nowMs);
                    card.querySelector('.side-meta').textContent = `→ ${formatTargetBadge(c.targetTimestamp, is24Hour)}`;
                });
            }

            function renderSidebarList(countdowns, nowMs, is24Hour) {
                if (!sidebarListEl) return;
                if (countdowns.length === 0) {
                    sidebarListEl.classList.add('hidden');
                    sidebarListEl.innerHTML = '';
                    sidebarListEl.dataset.sig = '';
                    return;
                }
                sidebarListEl.classList.remove('hidden');

                const signature = countdowns.map((c) => `${c.id}:${c.label}`).join('|');
                if (sidebarListEl.dataset.sig !== signature) {
                    sidebarListEl.dataset.sig = signature;
                    sidebarListEl.innerHTML = '';
                    countdowns.forEach((c) => {
                        const row = document.createElement('div');
                        row.className = 'sidebar-cd-row';

                        const info = document.createElement('div');
                        info.className = 'sidebar-cd-info';

                        const target = document.createElement('span');
                        target.className = 'sidebar-cd-target';

                        const rem = document.createElement('span');
                        rem.className = 'sidebar-cd-rem';

                        info.appendChild(target);
                        info.appendChild(rem);

                        const del = document.createElement('button');
                        del.type = 'button';
                        del.className = 'sidebar-cd-del';
                        del.setAttribute('aria-label', 'Remove countdown');
                        del.textContent = '×';
                        del.addEventListener('click', () => Store.removeCountdown(c.id));

                        row.appendChild(info);
                        row.appendChild(del);
                        sidebarListEl.appendChild(row);
                    });
                }

                const rows = sidebarListEl.querySelectorAll('.sidebar-cd-row');
                countdowns.forEach((c, idx) => {
                    const row = rows[idx];
                    if (!row) return;
                    const diff = Math.max(0, c.targetTimestamp - nowMs);
                    const prefix = c.label ? `${c.label} · ` : '';
                    row.querySelector('.sidebar-cd-target').textContent = `${prefix}${formatTargetBadge(c.targetTimestamp, is24Hour)}`;
                    row.querySelector('.sidebar-cd-rem').textContent = diff === 0 ? 'DONE' : formatRemainingHMS(diff);
                });
            }

            function render() {
                const state = Store.getState();
                const now = new Date();
                const nowMs = now.getTime();

                setDigit(dateDisplay, `${pad2(now.getDate())} . ${pad2(now.getMonth() + 1)} . ${now.getFullYear()}`);
                setDigit(dayDisplay, DAYS[now.getDay()]);

                // Handle finished countdowns (chime, notification, Pomodoro auto-chain)
                state.countdowns.forEach((c) => {
                    if (c.targetTimestamp <= nowMs && !c.chimePlayed) {
                        Store.markChimePlayed(c.id);
                        if (state.soundEnabled) Audio.playFinishChime();
                        sendNotification('DarkTime', c.label ? `${c.label} completed` : 'Countdown completed');
                        if (c.focusPhase === 'focus') {
                            Store.addCountdown(nowMs + 5 * 60 * 1000, 'BREAK 5M', 'break');
                        }
                    }
                });

                // Keep finished countdown pulsing for 5s, then auto-redirect to live clock / next countdown
                const ENDED_GRACE_MS = 5000;
                Store.pruneExpired(nowMs);

                const countdowns = state.countdowns;
                const activeFinishing = countdowns.find((c) => c.targetTimestamp <= nowMs && (nowMs - c.targetTimestamp) < ENDED_GRACE_MS);
                const upcoming = countdowns.filter((c) => c.targetTimestamp > nowMs);
                const primary = activeFinishing || (upcoming.length > 0 ? upcoming[0] : null);
                const others = upcoming.filter((c) => !primary || c.id !== primary.id);

                if (resetCountdownSidebarBtn) {
                    resetCountdownSidebarBtn.classList.toggle('hidden', countdowns.length === 0);
                }

                // Mode 1: Stopwatch
                if (state.stopwatch.active) {
                    const sw = state.stopwatch;
                    const totalMs = sw.elapsedMs + (sw.running && sw.startedAt ? nowMs - sw.startedAt : 0);
                    const totalSeconds = Math.floor(totalMs / 1000);
                    const hrs = Math.floor(totalSeconds / 3600);
                    const mins = Math.floor((totalSeconds % 3600) / 60);
                    const secs = totalSeconds % 60;

                    setDigit(hrEl, pad2(hrs));
                    setDigit(minEl, pad2(mins));
                    setDigit(secEl, pad2(secs));
                    hrEl.setAttribute('data-ampm', '');

                    if (countdownLabelEl) {
                        countdownLabelEl.textContent = sw.running ? 'STOPWATCH · RUNNING' : 'STOPWATCH · PAUSED';
                        countdownLabelEl.classList.remove('hidden');
                    }
                    if (topNoteBanner) topNoteBanner.classList.add('hidden');

                    const rt = formatClockParts(now, state.is24Hour);
                    realTimeEl.textContent = rt.text;
                    realTimeEl.setAttribute('data-ampm', rt.period);
                    realTimeEl.classList.remove('hidden');
                    if (worldTimeEl) worldTimeEl.classList.add('hidden');

                    clockDisplay.classList.remove('finished');
                    if (progressTrack) progressTrack.classList.add('hidden');
                    if (statusTextEl) setDigit(statusTextEl, 'STOPWATCH');
                    if (statusDotEl) {
                        statusDotEl.classList.toggle('active', sw.running);
                        statusDotEl.classList.remove('alert');
                    }
                    renderSideColumn(sideLeftEl, [], nowMs, state.is24Hour);
                    renderSideColumn(sideRightEl, [], nowMs, state.is24Hour);
                } else if (primary) {
                    // Mode 2: Reverse Countdown
                    const diffMs = Math.max(0, primary.targetTimestamp - nowMs);
                    const totalSeconds = Math.ceil(diffMs / 1000);
                    const hrs = Math.floor(totalSeconds / 3600);
                    const mins = Math.floor((totalSeconds % 3600) / 60);
                    const secs = totalSeconds % 60;

                    setDigit(hrEl, pad2(hrs));
                    setDigit(minEl, pad2(mins));
                    setDigit(secEl, pad2(secs));
                    hrEl.setAttribute('data-ampm', '');

                    if (countdownLabelEl) countdownLabelEl.classList.add('hidden');

                    if (topNoteBanner && topNoteText) {
                        if (primary.label) {
                            topNoteText.textContent = primary.label;
                            topNoteBanner.classList.remove('hidden', 'is-ended');
                            if (topNoteDismiss) topNoteDismiss.classList.add('hidden');
                        } else {
                            topNoteBanner.classList.add('hidden');
                        }
                    }

                    const rt = formatClockParts(now, state.is24Hour);
                    realTimeEl.textContent = rt.text;
                    realTimeEl.setAttribute('data-ampm', rt.period);
                    realTimeEl.classList.remove('hidden');
                    if (worldTimeEl) worldTimeEl.classList.add('hidden');

                    const isFinished = diffMs === 0;
                    clockDisplay.classList.toggle('finished', isFinished);

                    if (statusTextEl) {
                        setDigit(statusTextEl, isFinished
                            ? 'TARGET REACHED'
                            : `COUNTDOWN · ${formatTargetBadge(primary.targetTimestamp, state.is24Hour)}`);
                    }
                    if (statusDotEl) {
                        statusDotEl.classList.toggle('active', !isFinished);
                        statusDotEl.classList.toggle('alert', isFinished);
                    }

                    if (progressTrack && progressFill) {
                        progressTrack.classList.remove('hidden');
                        const totalSpan = Math.max(1000, primary.targetTimestamp - (primary.startTimestamp || nowMs));
                        const remainingRatio = Math.min(1, Math.max(0, diffMs / totalSpan));
                        progressFill.style.transform = `scaleX(${remainingRatio})`;
                    }

                    const leftItems = others.filter((_, idx) => idx % 2 === 0);
                    const rightItems = others.filter((_, idx) => idx % 2 === 1);
                    renderSideColumn(sideLeftEl, leftItems, nowMs, state.is24Hour);
                    renderSideColumn(sideRightEl, rightItems, nowMs, state.is24Hour);
                } else {
                    // Mode 3: Live Chronometer
                    const h24 = now.getHours();
                    const period = h24 >= 12 ? 'PM' : 'AM';
                    const displayHour = state.is24Hour ? h24 : (h24 % 12 || 12);

                    setDigit(hrEl, pad2(displayHour));
                    setDigit(minEl, pad2(now.getMinutes()));
                    setDigit(secEl, pad2(now.getSeconds()));
                    hrEl.setAttribute('data-ampm', state.is24Hour ? '24H' : period);

                    if (countdownLabelEl) countdownLabelEl.classList.add('hidden');
                    realTimeEl.classList.add('hidden');
                    clockDisplay.classList.remove('finished');

                    if (topNoteBanner && topNoteText) {
                        if (state.lastEnded) {
                            const endedStr = formatTargetBadge(state.lastEnded.targetTimestamp, state.is24Hour);
                            topNoteText.textContent = state.lastEnded.label
                                ? `ENDED ${endedStr} · ${state.lastEnded.label}`
                                : `ENDED ${endedStr}`;
                            topNoteBanner.classList.remove('hidden');
                            topNoteBanner.classList.add('is-ended');
                            if (topNoteDismiss) topNoteDismiss.classList.remove('hidden');
                        } else {
                            topNoteBanner.classList.add('hidden');
                        }
                    }

                    if (worldTimeEl) {
                        if (state.worldTz) {
                            const zoneMeta = WORLD_ZONES.find((z) => z.id === state.worldTz);
                            const tzLabel = zoneMeta ? zoneMeta.label.split(' ')[0].toUpperCase() : state.worldTz;
                            worldTimeEl.textContent = `${tzLabel} · ${formatWorldTime(now, state.worldTz, state.is24Hour)}`;
                            worldTimeEl.classList.remove('hidden');
                        } else {
                            worldTimeEl.classList.add('hidden');
                        }
                    }

                    if (statusTextEl) setDigit(statusTextEl, 'LIVE CHRONOMETER');
                    if (statusDotEl) statusDotEl.classList.remove('active', 'alert');
                    if (progressTrack) progressTrack.classList.add('hidden');

                    renderSideColumn(sideLeftEl, [], nowMs, state.is24Hour);
                    renderSideColumn(sideRightEl, [], nowMs, state.is24Hour);
                }

                renderSidebarList(countdowns, nowMs, state.is24Hour);
            }

            Store.subscribe((state) => {
                applyTheme(state);
                render();
            });

            applyTheme(Store.getState());
            render();
            setInterval(render, 200);

            // Subtle OLED burn-in protection pixel shift every 90s when fullscreen
            setInterval(() => {
                if (!containerEl) return;
                const isFull = document.fullscreenElement || document.webkitFullscreenElement;
                if (!isFull) {
                    containerEl.style.transform = '';
                    return;
                }
                pixelIdx = (pixelIdx + 1) % PIXEL_OFFSETS.length;
                const [dx, dy] = PIXEL_OFFSETS[pixelIdx];
                containerEl.style.transform = `translate(${dx}px, ${dy}px)`;
            }, 90000);
        }
    };
})();
