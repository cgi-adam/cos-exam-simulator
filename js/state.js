(function (global) {
    const COSExam = (global.COSExam = global.COSExam || {});
    const STORAGE_KEY = COSExam.CONFIG.STORAGE_KEY;

    function createEmptyState() {
        return {
            status: "setup", // "setup" | "exam" | "review"
            config: null,
            questions: [],
            answers: {}, // { [questionId]: answer }
            flagged: [], // string[]
            currentIndex: 0,
            remainingSeconds: null, // null = unlimited
            frozen: false,
            startedAt: null,
        };
    }

    let current = createEmptyState();

    function get() {
        return current;
    }

    function set(nextState) {
        current = nextState;
        save();
    }

    function update(partial) {
        current = { ...current, ...partial };
        save();
    }

    function setAnswer(questionId, value) {
        current.answers[questionId] = value;
        save();
    }

    function toggleFlag(questionId) {
        const idx = current.flagged.indexOf(questionId);
        if (idx === -1) current.flagged.push(questionId);
        else current.flagged.splice(idx, 1);
        save();
    }

    function isFlagged(questionId) {
        return current.flagged.includes(questionId);
    }

    function isAnswered(question) {
        const ans = current.answers[question.id];
        if (ans === undefined || ans === null) return false;
        if (question.type === "mcq") return typeof ans === "number";
        if (question.type === "multi_select")
            return Array.isArray(ans) && ans.length > 0;
        if (question.type === "drag_match") {
            return (
                typeof ans === "object" &&
                Object.values(ans).some((v) => v && v.trim() !== "")
            );
        }
        if (question.type === "fill_blank") {
            return (
                Array.isArray(ans) &&
                ans.some((v) => typeof v === "string" && v.trim() !== "")
            );
        }
        if (question.type === "ordering") {
            return Array.isArray(ans) && ans.length > 0;
        }
        return false;
    }

    function save() {
        try {
            if (
                current.status === "exam" &&
                (!current.config || current.config.mode !== "pa")
            ) {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
            } else if (current.status === "setup") {
                localStorage.removeItem(STORAGE_KEY);
            }
        } catch {
            // Ignore storage quota errors
        }
    }

    function loadSaved() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (
                parsed &&
                parsed.status === "exam" &&
                Array.isArray(parsed.questions) &&
                parsed.questions.length > 0
            ) {
                return parsed;
            }
            return null;
        } catch {
            return null;
        }
    }

    function clearSaved() {
        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch {
            // Ignore
        }
    }

    function reset() {
        current = createEmptyState();
        clearSaved();
    }

    COSExam.state = {
        get,
        set,
        update,
        setAnswer,
        toggleFlag,
        isFlagged,
        isAnswered,
        save,
        loadSaved,
        clearSaved,
        reset,
    };
})(window);
