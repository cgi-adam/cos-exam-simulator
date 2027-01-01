(function (global) {
    const COSExam = (global.COSExam = global.COSExam || {});

    let initialized = false;

    function isEditableTarget(el) {
        if (!el || typeof el !== "object") return false;
        if (el.isContentEditable) return true;

        const tag = el.tagName ? el.tagName.toUpperCase() : "";
        if (tag === "TEXTAREA" || tag === "SELECT") return true;

        if (tag === "INPUT") {
            const type = (el.type || "text").toLowerCase();
            // Tillad radio/checkbox, så piletaster og tal stadig virker efter et klik på et svar
            if (type === "radio" || type === "checkbox") {
                return false;
            }
            return true;
        }

        return false;
    }

    function isExamActive() {
        const examView = document.getElementById("view-exam");
        if (!examView || examView.classList.contains("hidden")) return false;

        if (!COSExam.state || typeof COSExam.state.get !== "function") {
            return false;
        }

        const st = COSExam.state.get();
        if (!st || st.status !== "exam" || st.frozen === true) return false;

        return true;
    }

    function handleKeyDown(e) {
        // Ignorér hvis modifier-taster er holdt nede (fx Ctrl+F, Cmd+R, Alt+Left)
        if (e.ctrlKey || e.metaKey || e.altKey) return;

        // Slå genveje fra i tekstfelter, dropdowns og contentEditable
        if (
            isEditableTarget(e.target) ||
            isEditableTarget(document.activeElement)
        ) {
            return;
        }

        // Kør kun når eksamensvisningen er aktiv og ikke frosset
        if (!isExamActive()) return;

        const st = COSExam.state.get();
        const q = st.questions && st.questions[st.currentIndex];
        if (!q) return;

        // 1. Piletaster til navigation
        if (e.key === "ArrowLeft") {
            const prevBtn = document.getElementById("btn-prev");
            if (prevBtn && !prevBtn.disabled) {
                e.preventDefault();
                prevBtn.click();
            }
            return;
        }

        if (e.key === "ArrowRight") {
            const nextBtn = document.getElementById("btn-next");
            if (nextBtn && !nextBtn.disabled) {
                e.preventDefault();
                nextBtn.click();
            }
            return;
        }

        // 2. 'F' / 'f' til markering til gennemsyn
        if (e.key === "f" || e.key === "F") {
            const flagBtn = document.getElementById("btn-flag");
            if (flagBtn) {
                e.preventDefault();
                flagBtn.click();
            }
            return;
        }

        // 3. Tal 1–9 til mcq og multi_select
        if (
            (q.type === "mcq" || q.type === "multi_select") &&
            Array.isArray(q.options) &&
            /^[1-9]$/.test(e.key)
        ) {
            const idx = Number(e.key) - 1;
            const maxIdx = Math.min(q.options.length, 9);
            if (idx < 0 || idx >= maxIdx) return;

            const optionItems = document.querySelectorAll(
                "#q-body .option-item",
            );
            const targetItem = optionItems[idx];
            if (!targetItem) return;

            const input = targetItem.querySelector(
                q.type === "mcq"
                    ? 'input[type="radio"]'
                    : 'input[type="checkbox"]',
            );
            if (!input) return;

            e.preventDefault();
            input.click();
        }
    }

    function init() {
        if (initialized) return;
        initialized = true;
        document.addEventListener("keydown", handleKeyDown);
    }

    COSExam.shortcuts = { init };
})(window);
