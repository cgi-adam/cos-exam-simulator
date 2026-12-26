(function (global) {
    const COSExam = (global.COSExam = global.COSExam || {});

    let intervalId = null;
    let remaining = null;
    let paused = false;
    let onTickCb = null;
    let onTimeUpCb = null;

    function formatTime(seconds) {
        if (seconds === null || seconds === undefined) return "Ubegrænset";
        const s = Math.max(0, Math.floor(seconds));
        const hrs = Math.floor(s / 3600);
        const mins = Math.floor((s % 3600) / 60);
        const secs = s % 60;
        const pad = (n) => String(n).padStart(2, "0");
        return hrs > 0
            ? `${hrs}:${pad(mins)}:${pad(secs)}`
            : `${pad(mins)}:${pad(secs)}`;
    }

    function stop() {
        if (intervalId !== null) {
            clearInterval(intervalId);
            intervalId = null;
        }
    }

    function start(seconds, onTick, onTimeUp) {
        stop();
        remaining = seconds;
        paused = false;
        onTickCb = onTick;
        onTimeUpCb = onTimeUp;

        if (onTickCb) onTickCb(remaining, formatTime(remaining));
        if (remaining === null) return;

        intervalId = setInterval(() => {
            if (paused) return;
            remaining -= 1;
            if (onTickCb) onTickCb(remaining, formatTime(remaining));
            if (remaining <= 0) {
                stop();
                if (onTimeUpCb) onTimeUpCb();
            }
        }, 1000);
    }

    function pause() {
        paused = true;
    }

    function resume() {
        paused = false;
    }

    function getRemaining() {
        return remaining;
    }

    COSExam.timer = { start, stop, pause, resume, formatTime, getRemaining };
})(window);
