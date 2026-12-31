(() => {
    'use strict';

    const DIAL_CENTER = 128;
    const DIAL_RADIUS = 98;

    function pad2(n) {
        return String(n).padStart(2, '0');
    }

    window.DarkTime = window.DarkTime || {};
    window.DarkTime.Picker = {
        init() {
            const { Store } = window.DarkTime;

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
            const pickerLabelInput = document.getElementById('pickerLabel');
            const presetBtns = document.querySelectorAll('[data-preset-mins]');

            let isOpen = false;
            let pickerMode = 'hour'; // 'hour' | 'minute'
            let inputMode = 'dial';  // 'dial' | 'keyboard'
            let selectedHour = 12;   // 1..12
            let selectedMinute = 0;  // 0..59
            let selectedPeriod = 'PM'; // 'AM' | 'PM'
            let isDraggingDial = false;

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
                    if (isSelected) el.classList.add('selected');

                    dialNumbers.appendChild(el);
                });

                const angleFromTop = pickerMode === 'hour'
                    ? (selectedHour % 12) * 30
                    : selectedMinute * 6;

                dialHand.style.transform = `translate(-50%, 0) rotate(${angleFromTop + 180}deg)`;
                const showSmallDot = pickerMode === 'minute' && selectedMinute % 5 !== 0;
                dialHandTip.classList.toggle('small-dot', showSmallDot);
            }

            function syncUI() {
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
                syncUI();
            }

            function open() {
                isOpen = true;
                const { countdowns } = Store.getState();
                const base = new Date(Date.now() + 60 * 60 * 1000);

                const h24 = base.getHours();
                selectedPeriod = h24 >= 12 ? 'PM' : 'AM';
                selectedHour = h24 % 12 || 12;
                selectedMinute = base.getMinutes();

                pickerMode = 'hour';
                setInputMode('dial');
                if (pickerLabelInput) pickerLabelInput.value = '';
                resetBtn.classList.toggle('hidden', countdowns.length === 0);

                syncUI();
                pickerModal.classList.add('open');
                pickerModal.setAttribute('aria-hidden', 'false');
            }

            function close() {
                isOpen = false;
                isDraggingDial = false;
                pickerModal.classList.remove('open');
                pickerModal.setAttribute('aria-hidden', 'true');
            }

            // Dial pointer events
            clockDial.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                isDraggingDial = true;
                clockDial.setPointerCapture(e.pointerId);
                updateFromDialPointer(e.clientX, e.clientY);
            });

            clockDial.addEventListener('pointermove', (e) => {
                if (isDraggingDial) updateFromDialPointer(e.clientX, e.clientY);
            });

            clockDial.addEventListener('pointerup', (e) => {
                if (!isDraggingDial) return;
                isDraggingDial = false;
                if (clockDial.hasPointerCapture(e.pointerId)) {
                    clockDial.releasePointerCapture(e.pointerId);
                }
                if (pickerMode === 'hour') {
                    pickerMode = 'minute';
                    syncUI();
                }
            });

            clockDial.addEventListener('pointercancel', () => {
                isDraggingDial = false;
            });

            // Quick duration presets (+15m, +30m, +1h, +2h)
            presetBtns.forEach((btn) => {
                btn.addEventListener('click', () => {
                    const mins = Number(btn.dataset.presetMins);
                    if (!Number.isFinite(mins)) return;
                    const label = pickerLabelInput ? pickerLabelInput.value : '';
                    Store.addCountdown(Date.now() + mins * 60 * 1000, label);
                    close();
                });
            });

            // Controls
            hourBox.addEventListener('click', () => {
                pickerMode = 'hour';
                if (inputMode !== 'dial') setInputMode('dial');
                syncUI();
            });

            minuteBox.addEventListener('click', () => {
                pickerMode = 'minute';
                if (inputMode !== 'dial') setInputMode('dial');
                syncUI();
            });

            amBtn.addEventListener('click', () => {
                selectedPeriod = 'AM';
                syncUI();
            });

            pmBtn.addEventListener('click', () => {
                selectedPeriod = 'PM';
                syncUI();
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
                    selectedHour = Math.min(12, Math.max(1, parseInt(kbHour.value, 10) || 12));
                    selectedMinute = Math.min(59, Math.max(0, parseInt(kbMinute.value, 10) || 0));
                }
                const label = pickerLabelInput ? pickerLabelInput.value : '';
                Store.addCountdown(computeTargetDate().getTime(), label);
                close();
            });

            cancelBtn.addEventListener('click', close);

            resetBtn.addEventListener('click', () => {
                Store.clearCountdowns();
                close();
            });

            pickerModal.addEventListener('click', (e) => {
                if (e.target === pickerModal) close();
            });

            document.addEventListener('keydown', (e) => {
                if (!isOpen) return;
                if (e.key === 'Escape') {
                    close();
                } else if (e.key === 'Enter') {
                    okBtn.click();
                }
            });

            this.open = open;
            this.close = close;
            this.isOpen = () => isOpen;
        },
        open() {},
        close() {},
        isOpen: () => false
    };
})();
