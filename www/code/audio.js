(() => {
    'use strict';

    let audioCtx = null;

    function getContext() {
        if (!audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) audioCtx = new Ctx();
        }
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx;
    }

    function playFinishChime() {
        const ctx = getContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const notes = [880, 1174.66, 1318.51]; // A5 -> D6 -> E6 crisp lab chime

        notes.forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + i * 0.14);

            gain.gain.setValueAtTime(0.0001, now + i * 0.14);
            gain.gain.exponentialRampToValueAtTime(0.12, now + i * 0.14 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.55);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + i * 0.14);
            osc.stop(now + i * 0.14 + 0.6);
        });
    }

    window.DarkTime = window.DarkTime || {};
    window.DarkTime.Audio = {
        playFinishChime
    };
})();
