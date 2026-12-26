(function (global) {
    const COSExam = (global.COSExam = global.COSExam || {});
    const VALID_TYPES = ["mcq", "multi_select", "drag_match", "fill_blank"];

    function validateQuestion(q, index) {
        if (!q || typeof q !== "object") {
            return `Question #${index + 1} is not an object.`;
        }
        if (!q.id || !q.title || !q.category || !q.type) {
            return `Question #${index + 1} is missing required fields (id, title, category, type).`;
        }
        if (!VALID_TYPES.includes(q.type)) {
            return `Question "${q.id}" has invalid type "${q.type}".`;
        }
        if (q.type === "mcq") {
            if (
                !Array.isArray(q.options) ||
                typeof q.correct_option !== "number"
            ) {
                return `MCQ "${q.id}" requires options[] and numeric correct_option.`;
            }
        } else if (q.type === "multi_select") {
            if (
                !Array.isArray(q.options) ||
                !Array.isArray(q.correct_options)
            ) {
                return `Multi-select "${q.id}" requires options[] and correct_options[].`;
            }
        } else if (q.type === "drag_match") {
            if (
                !Array.isArray(q.prompts) ||
                !Array.isArray(q.matches) ||
                !q.correct_mapping
            ) {
                return `Drag-match "${q.id}" requires prompts[], matches[], and correct_mapping.`;
            }
        } else if (q.type === "fill_blank") {
            if (!Array.isArray(q.boxes) || !Array.isArray(q.correct_values)) {
                return `Fill-blank "${q.id}" requires boxes[] and correct_values[].`;
            }
        }
        return null;
    }

    function validateBank(data) {
        if (!Array.isArray(data) || data.length === 0) {
            throw new Error("Question bank must be a non-empty JSON array.");
        }
        const seenIds = new Set();
        for (let i = 0; i < data.length; i++) {
            const err = validateQuestion(data[i], i);
            if (err) throw new Error(err);
            if (seenIds.has(data[i].id)) {
                throw new Error(`Duplicate question id "${data[i].id}".`);
            }
            seenIds.add(data[i].id);
        }
        return data.map((q) => ({
            ...q,
            weight: typeof q.weight === "number" && q.weight > 0 ? q.weight : 1,
            difficulty: q.difficulty || "medium",
        }));
    }

    async function tryFetchDefault() {
        const res = await fetch("./questions.json", { cache: "no-store" });
        if (!res.ok) {
            throw new Error(`HTTP ${res.status} loading questions.json`);
        }
        const data = await res.json();
        return validateBank(data);
    }

    function readFromFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                try {
                    const parsed = JSON.parse(String(reader.result));
                    resolve(validateBank(parsed));
                } catch (err) {
                    reject(err);
                }
            };
            reader.onerror = () => reject(new Error("Failed to read file."));
            reader.readAsText(file);
        });
    }

    COSExam.loader = { validateBank, tryFetchDefault, readFromFile };
})(window);
