(function (global) {
    const COSExam = (global.COSExam = global.COSExam || {});
    const VALID_TYPES = [
        "mcq",
        "multi_select",
        "drag_match",
        "fill_blank",
        "ordering",
    ];

    function normalizeCategory(category) {
        const labels = (COSExam.CONFIG && COSExam.CONFIG.CATEGORY_LABELS) || {};
        return labels[category] || category;
    }

    function validateQuestion(q, index) {
        if (!q || typeof q !== "object") {
            return `Spørgsmål #${index + 1} er ikke et objekt.`;
        }
        if (!q.id || !q.title || !q.category || !q.type) {
            return `Spørgsmål #${index + 1} mangler påkrævede felter (id, title, category, type).`;
        }
        if (!VALID_TYPES.includes(q.type)) {
            return `Spørgsmål "${q.id}" har ugyldig type "${q.type}".`;
        }
        if (q.type === "mcq") {
            if (
                !Array.isArray(q.options) ||
                typeof q.correct_option !== "number"
            ) {
                return `MCQ "${q.id}" kræver options[] og numerisk correct_option.`;
            }
        } else if (q.type === "multi_select") {
            if (
                !Array.isArray(q.options) ||
                !Array.isArray(q.correct_options)
            ) {
                return `Multiple select "${q.id}" kræver options[] og correct_options[].`;
            }
        } else if (q.type === "drag_match") {
            if (
                !Array.isArray(q.prompts) ||
                !Array.isArray(q.matches) ||
                !q.correct_mapping
            ) {
                return `Træk-og-match "${q.id}" kræver prompts[], matches[] og correct_mapping.`;
            }
        } else if (q.type === "fill_blank") {
            if (!Array.isArray(q.boxes) || !Array.isArray(q.correct_values)) {
                return `Udfyld-felter "${q.id}" kræver boxes[] og correct_values[].`;
            }
        } else if (q.type === "ordering") {
            if (!Array.isArray(q.items) || !Array.isArray(q.correct_order)) {
                return `Sortering "${q.id}" kræver items[] og correct_order[].`;
            }
            if (
                q.items.length === 0 ||
                q.items.length !== q.correct_order.length
            ) {
                return `Sortering "${q.id}" skal have lige mange elementer i items[] og correct_order[].`;
            }
        }
        if (q.code !== undefined && typeof q.code !== "string") {
            return `Spørgsmål "${q.id}": feltet "code" skal være en string.`;
        }
        if (
            q.codeLayout !== undefined &&
            q.codeLayout !== "stack" &&
            q.codeLayout !== "grid"
        ) {
            return `Spørgsmål "${q.id}": codeLayout skal være "stack" eller "grid".`;
        }
        if (q.codeBlocks !== undefined) {
            if (!Array.isArray(q.codeBlocks)) {
                return `Spørgsmål "${q.id}": codeBlocks skal være et array.`;
            }
            for (let j = 0; j < q.codeBlocks.length; j++) {
                const block = q.codeBlocks[j];
                if (!block || typeof block !== "object") {
                    return `Spørgsmål "${q.id}": codeBlocks[${j}] er ikke et objekt.`;
                }
                if (typeof block.code !== "string") {
                    return `Spørgsmål "${q.id}": codeBlocks[${j}] mangler påkrævet string-felt "code".`;
                }
                if (
                    block.title !== undefined &&
                    typeof block.title !== "string"
                ) {
                    return `Spørgsmål "${q.id}": codeBlocks[${j}].title skal være en string.`;
                }
                if (
                    block.language !== undefined &&
                    typeof block.language !== "string"
                ) {
                    return `Spørgsmål "${q.id}": codeBlocks[${j}].language skal være en string.`;
                }
            }
        }
        return null;
    }

    function validateBank(data) {
        if (!Array.isArray(data) || data.length === 0) {
            throw new Error(
                "Spørgsmålsbanken skal være et ikke-tomt JSON-array.",
            );
        }
        const seenIds = new Set();
        for (let i = 0; i < data.length; i++) {
            const err = validateQuestion(data[i], i);
            if (err) throw new Error(err);
            if (seenIds.has(data[i].id)) {
                throw new Error(`Dobbelt spørgsmåls-id "${data[i].id}".`);
            }
            seenIds.add(data[i].id);
        }
        return data.map((q) => ({
            ...q,
            category: normalizeCategory(q.category),
            weight: typeof q.weight === "number" && q.weight > 0 ? q.weight : 1,
            difficulty: q.difficulty || "medium",
        }));
    }

    async function fetchJsonArray(url) {
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) {
            throw new Error(`HTTP ${res.status} ved indlæsning af ${url}`);
        }
        const data = await res.json();
        if (!Array.isArray(data)) {
            throw new Error(`${url} skal indeholde et JSON-array.`);
        }
        return data;
    }

    async function tryFetchManifest() {
        const res = await fetch("./questions/manifest.json", {
            cache: "no-store",
        });
        if (!res.ok) {
            throw new Error(
                `HTTP ${res.status} ved indlæsning af questions/manifest.json`,
            );
        }
        const manifest = await res.json();
        const files = Array.isArray(manifest)
            ? manifest
            : manifest && manifest.files;
        if (!Array.isArray(files) || files.length === 0) {
            throw new Error(
                "questions/manifest.json mangler et ikke-tomt 'files'-array.",
            );
        }

        const chunks = await Promise.all(
            files.map((path) => fetchJsonArray(path)),
        );
        return validateBank(chunks.flat());
    }

    async function tryFetchDefault() {
        try {
            return await tryFetchManifest();
        } catch (manifestErr) {
            const res = await fetch("./questions.json", { cache: "no-store" });
            if (!res.ok) {
                throw manifestErr;
            }
            const data = await res.json();
            return validateBank(data);
        }
    }

    function readJsonText(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                try {
                    resolve(JSON.parse(String(reader.result)));
                } catch (err) {
                    reject(
                        new Error(
                            `Ugyldig JSON i "${file.name}": ${err.message}`,
                        ),
                    );
                }
            };
            reader.onerror = () =>
                reject(new Error(`Kunne ikke læse filen "${file.name}".`));
            reader.readAsText(file);
        });
    }

    async function readFromFiles(fileList) {
        const files = Array.from(fileList || []).filter((f) => {
            const name = f.name.toLowerCase();
            return name.endsWith(".json") && name !== "manifest.json";
        });

        if (files.length === 0) {
            throw new Error(
                "Ingen gyldige spørgsmålsfiler (.json) fundet. Husk at manifest.json springes over automatisk.",
            );
        }

        const chunks = [];
        for (const file of files) {
            const parsed = await readJsonText(file);
            if (!Array.isArray(parsed)) {
                throw new Error(
                    `Filen "${file.name}" skal indeholde et JSON-array af spørgsmål.`,
                );
            }
            chunks.push(parsed);
        }

        return {
            questions: validateBank(chunks.flat()),
            fileCount: files.length,
        };
    }

    async function fetchPAQuestions(paId) {
        const activities =
            (COSExam.CONFIG && COSExam.CONFIG.PA_ACTIVITIES) || [];
        const activity = activities.find((a) => a.id === paId);
        if (!activity) {
            throw new Error(`Ukendt PA-aktivitet: "${paId}".`);
        }

        try {
            const data = await fetchJsonArray(activity.file);
            return validateBank(data);
        } catch (err) {
            const local = COSExam.LOCAL_PA_DATA && COSExam.LOCAL_PA_DATA[paId];
            if (Array.isArray(local)) {
                return validateBank(local);
            }
            throw err;
        }
    }

    function readFromFile(file) {
        return readJsonText(file).then((parsed) => validateBank(parsed));
    }

    COSExam.loader = {
        validateBank,
        tryFetchManifest,
        tryFetchDefault,
        fetchPAQuestions,
        readFromFile,
        readFromFiles,
    };
})(window);
