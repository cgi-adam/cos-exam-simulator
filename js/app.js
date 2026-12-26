(function (global) {
    const COSExam = (global.COSExam = global.COSExam || {});

    let questionBank = [];

    function shuffle(arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    function showView(viewId) {
        ["view-setup", "view-exam", "view-review"].forEach((id) => {
            document
                .getElementById(id)
                .classList.toggle("hidden", id !== viewId);
        });
        document
            .getElementById("exam-header-controls")
            .classList.toggle("hidden", viewId !== "view-exam");
    }

    function setBank(questions, message, isOk, isRealBank = false) {
        questionBank = questions;
        const status = document.getElementById("bank-status");
        status.textContent = message;
        status.className = `status-box ${isOk ? "ok" : "warn"}`;

        const sampleBtn = document.getElementById("btn-load-sample");
        sampleBtn.classList.toggle("hidden", isRealBank);

        COSExam.render.renderSetupFilters(questionBank);
        updateAvailableHint();
    }

    function getFilteredQuestions() {
        const selectedCats = Array.from(
            document.querySelectorAll('input[name="category"]:checked'),
        ).map((el) => el.value);
        const selectedTypes = Array.from(
            document.querySelectorAll('input[name="qtype"]:checked'),
        ).map((el) => el.value);
        const difficulty = document.getElementById("cfg-difficulty").value;

        return questionBank.filter((q) => {
            if (!selectedCats.includes(q.category)) return false;
            if (!selectedTypes.includes(q.type)) return false;
            if (difficulty !== "mixed" && q.difficulty !== difficulty)
                return false;
            return true;
        });
    }

    function updateAvailableHint() {
        const count = getFilteredQuestions().length;
        document.getElementById("available-count-hint").textContent =
            `Available after filters: ${count}`;
        document.getElementById("btn-start-exam").disabled = count === 0;
    }

    function prepareQuestionsForExam(filtered, config) {
        const pool = shuffle(filtered);
        let targetCount;
        if (config.countMode === "default") {
            const rand =
                COSExam.CONFIG.DEFAULT_COUNT_MIN +
                Math.floor(
                    Math.random() *
                        (COSExam.CONFIG.DEFAULT_COUNT_MAX -
                            COSExam.CONFIG.DEFAULT_COUNT_MIN +
                            1),
                );
            targetCount = Math.min(rand, pool.length);
        } else {
            targetCount = Math.min(
                Math.max(1, config.customCount),
                pool.length,
            );
        }

        return pool.slice(0, targetCount).map((raw) => {
            const q = JSON.parse(JSON.stringify(raw));
            if (
                config.shuffleOptions &&
                (q.type === "mcq" || q.type === "multi_select")
            ) {
                const indexed = q.options.map((text, origIdx) => ({
                    text,
                    origIdx,
                }));
                const mixed = shuffle(indexed);
                q.options = mixed.map((item) => item.text);
                if (q.type === "mcq") {
                    q.correct_option = mixed.findIndex(
                        (item) => item.origIdx === q.correct_option,
                    );
                } else {
                    q.correct_options = q.correct_options
                        .map((orig) =>
                            mixed.findIndex((item) => item.origIdx === orig),
                        )
                        .sort((a, b) => a - b);
                }
            }
            if (q.type === "drag_match") {
                q.matches = shuffle(q.matches);
            }
            return q;
        });
    }

    function startTimerForState() {
        const st = COSExam.state.get();
        COSExam.timer.start(
            st.remainingSeconds,
            (sec, formatted) => {
                document.getElementById("timer-display").textContent =
                    formatted;
                COSExam.state.update({ remainingSeconds: sec });
            },
            () => {
                alert("Time is up! Your exam will now be submitted.");
                finishExam();
            },
        );
        if (st.frozen) {
            COSExam.timer.pause();
            document
                .getElementById("freeze-overlay")
                .classList.remove("hidden");
        }
    }

    function renderCurrentExamView() {
        const st = COSExam.state.get();
        const q = st.questions[st.currentIndex];
        COSExam.render.renderQuestion(q, st, (newAnswer, options = {}) => {
            COSExam.state.setAnswer(q.id, newAnswer);

            if (options.skipRerender) {
                COSExam.render.renderOverviewGrid(
                    COSExam.state.get(),
                    (idx) => {
                        COSExam.state.update({ currentIndex: idx });
                        renderCurrentExamView();
                    },
                );
                const fb = document.getElementById("q-feedback");
                if (st.config.practiceMode && COSExam.state.isAnswered(q)) {
                    COSExam.render.renderFeedback(fb, q, newAnswer);
                } else {
                    fb.classList.add("hidden");
                }
                return;
            }

            renderCurrentExamView();
        });

        COSExam.render.renderOverviewGrid(st, (idx) => {
            COSExam.state.update({ currentIndex: idx });
            renderCurrentExamView();
        });
    }

    function finishExam() {
        COSExam.timer.stop();
        document.getElementById("freeze-overlay").classList.add("hidden");
        const st = COSExam.state.get();
        COSExam.state.update({ status: "review", frozen: false });
        COSExam.state.clearSaved();

        const bonus = st.config.bonusEnabled ? st.config.bonusPoints : 0;
        const results = COSExam.scoring.evaluateExam(
            st.questions,
            st.answers,
            bonus,
        );
        COSExam.render.renderReview(results, st.config);
        showView("view-review");
    }

    function bindEvents() {
        document
            .getElementById("cfg-time-preset")
            .addEventListener("change", (e) => {
                document
                    .getElementById("cfg-time-custom")
                    .classList.toggle("hidden", e.target.value !== "custom");
            });

        document
            .getElementById("cfg-count-mode")
            .addEventListener("change", (e) => {
                document
                    .getElementById("cfg-count-custom")
                    .classList.toggle("hidden", e.target.value !== "custom");
            });

        document
            .getElementById("cfg-bonus-enabled")
            .addEventListener("change", (e) => {
                document
                    .getElementById("cfg-bonus-points")
                    .classList.toggle("hidden", !e.target.checked);
            });

        document
            .getElementById("setup-form")
            .addEventListener("change", updateAvailableHint);

        document
            .getElementById("file-input")
            .addEventListener("change", async (e) => {
                const file = e.target.files[0];
                if (!file) return;
                try {
                    const data = await COSExam.loader.readFromFile(file);
                    setBank(
                        data,
                        `Loaded ${data.length} questions from "${file.name}".`,
                        true,
                        true,
                    );
                } catch (err) {
                    alert(`Invalid JSON file: ${err.message}`);
                }
            });

        document
            .getElementById("btn-load-sample")
            .addEventListener("click", () => {
                setBank(
                    COSExam.SAMPLE_QUESTIONS,
                    `Loaded ${COSExam.SAMPLE_QUESTIONS.length} built-in sample questions.`,
                    true,
                    false,
                );
            });

        document
            .getElementById("setup-form")
            .addEventListener("submit", (e) => {
                e.preventDefault();
                const filtered = getFilteredQuestions();
                if (filtered.length === 0) return;

                const timePreset =
                    document.getElementById("cfg-time-preset").value;
                const minutes =
                    timePreset === "custom"
                        ? Number(
                              document.getElementById("cfg-time-custom").value,
                          ) || 60
                        : Number(timePreset);
                const remainingSeconds = minutes > 0 ? minutes * 60 : null;

                const config = {
                    timeMinutes: minutes,
                    countMode: document.getElementById("cfg-count-mode").value,
                    customCount:
                        Number(
                            document.getElementById("cfg-count-custom").value,
                        ) || 10,
                    bonusEnabled:
                        document.getElementById("cfg-bonus-enabled").checked,
                    bonusPoints:
                        Number(
                            document.getElementById("cfg-bonus-points").value,
                        ) || 0,
                    practiceMode:
                        document.getElementById("cfg-practice-mode").checked,
                    shuffleOptions: document.getElementById(
                        "cfg-shuffle-options",
                    ).checked,
                };

                const selectedQuestions = prepareQuestionsForExam(
                    filtered,
                    config,
                );
                COSExam.state.set({
                    status: "exam",
                    config,
                    questions: selectedQuestions,
                    answers: {},
                    flagged: [],
                    currentIndex: 0,
                    remainingSeconds,
                    frozen: false,
                    startedAt: Date.now(),
                });

                showView("view-exam");
                renderCurrentExamView();
                startTimerForState();
            });

        document
            .getElementById("btn-resume-exam")
            .addEventListener("click", () => {
                const saved = COSExam.state.loadSaved();
                if (!saved) return;
                COSExam.state.set(saved);
                showView("view-exam");
                renderCurrentExamView();
                startTimerForState();
            });

        document
            .getElementById("btn-discard-save")
            .addEventListener("click", () => {
                COSExam.state.clearSaved();
                document
                    .getElementById("resume-banner")
                    .classList.add("hidden");
            });

        document.getElementById("btn-prev").addEventListener("click", () => {
            const st = COSExam.state.get();
            if (st.currentIndex > 0) {
                COSExam.state.update({ currentIndex: st.currentIndex - 1 });
                renderCurrentExamView();
            }
        });

        document.getElementById("btn-next").addEventListener("click", () => {
            const st = COSExam.state.get();
            if (st.currentIndex < st.questions.length - 1) {
                COSExam.state.update({ currentIndex: st.currentIndex + 1 });
                renderCurrentExamView();
            } else {
                if (
                    confirm(
                        "End exam now and grade your answers? Unanswered questions receive 0 points.",
                    )
                ) {
                    finishExam();
                }
            }
        });

        document.getElementById("btn-flag").addEventListener("click", () => {
            const st = COSExam.state.get();
            const q = st.questions[st.currentIndex];
            COSExam.state.toggleFlag(q.id);
            renderCurrentExamView();
        });

        document.getElementById("btn-freeze").addEventListener("click", () => {
            COSExam.timer.pause();
            COSExam.state.update({ frozen: true });
            document
                .getElementById("freeze-overlay")
                .classList.remove("hidden");
        });

        document
            .getElementById("btn-unfreeze")
            .addEventListener("click", () => {
                COSExam.state.update({ frozen: false });
                document
                    .getElementById("freeze-overlay")
                    .classList.add("hidden");
                COSExam.timer.resume();
            });

        document
            .getElementById("btn-end-exam")
            .addEventListener("click", () => {
                if (
                    confirm(
                        "End exam now and grade your answers? Unanswered questions receive 0 points.",
                    )
                ) {
                    finishExam();
                }
            });

        document
            .getElementById("btn-new-exam")
            .addEventListener("click", () => {
                COSExam.state.reset();
                showView("view-setup");
                updateAvailableHint();
            });
    }

    async function init() {
        bindEvents();

        if (COSExam.state.loadSaved()) {
            document.getElementById("resume-banner").classList.remove("hidden");
        }

        try {
            const data = await COSExam.loader.tryFetchDefault();
            setBank(
                data,
                `Auto-loaded ${data.length} questions from questions.json.`,
                true,
                true,
            );
        } catch {
            setBank(
                COSExam.SAMPLE_QUESTIONS,
                `Could not fetch questions.json (normal when opened via file://). Loaded ${COSExam.SAMPLE_QUESTIONS.length} built-in sample questions—or upload your own JSON file.`,
                false,
                false,
            );
        }
    }

    document.addEventListener("DOMContentLoaded", init);
})(window);
