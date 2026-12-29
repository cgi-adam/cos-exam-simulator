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
        ["view-setup", "view-exam", "view-review", "view-handbook"].forEach(
            (id) => {
                document
                    .getElementById(id)
                    .classList.toggle("hidden", id !== viewId);
            },
        );

        const inExam = viewId === "view-exam";
        document
            .getElementById("exam-header-controls")
            .classList.toggle("hidden", !inExam);
        document.getElementById("top-nav").classList.toggle("hidden", inExam);

        document
            .getElementById("btn-nav-home")
            .classList.toggle("active", viewId === "view-setup");
        document
            .getElementById("btn-nav-handbook")
            .classList.toggle("active", viewId === "view-handbook");
    }

    function setBank(
        questions,
        message,
        isOk,
        isRealBank = false,
        showBankCard = false,
    ) {
        questionBank = questions;
        const status = document.getElementById("bank-status");
        status.textContent = message;
        status.className = `status-box ${isOk ? "ok" : "warn"}`;

        const bankCard = document.getElementById("question-bank-card");
        if (bankCard) {
            bankCard.classList.toggle("hidden", !showBankCard);
        }

        const sampleBtn = document.getElementById("btn-load-sample");
        if (sampleBtn) {
            sampleBtn.classList.toggle("hidden", isRealBank);
        }

        COSExam.render.renderSetupFilters(questionBank);
        COSExam.render.renderHandbookCategories(questionBank);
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

    function updateSetupSummary(availableCount) {
        const timePreset = document.getElementById("cfg-time-preset").value;
        const customTime =
            Number(document.getElementById("cfg-time-custom").value) || 60;
        const countMode = document.getElementById("cfg-count-mode").value;
        const customCount =
            Number(document.getElementById("cfg-count-custom").value) || 10;
        const difficulty = document.getElementById("cfg-difficulty").value;
        const bonusEnabled =
            document.getElementById("cfg-bonus-enabled").checked;
        const bonusPoints =
            Number(document.getElementById("cfg-bonus-points").value) || 0;
        const practiceMode =
            document.getElementById("cfg-practice-mode").checked;
        const shuffleOptions = document.getElementById(
            "cfg-shuffle-options",
        ).checked;

        const timeValEl = document.getElementById("summary-time-value");
        const timeDescEl = document.getElementById("summary-time-desc");
        if (timePreset === "90") {
            timeValEl.textContent = "90 minutter";
            timeDescEl.textContent = "Standard tidsramme";
        } else if (timePreset === "120") {
            timeValEl.textContent = "120 minutter";
            timeDescEl.textContent = "Ekstra tid";
        } else if (timePreset === "0") {
            timeValEl.textContent = "Ubegrænset";
            timeDescEl.textContent = "Ingen tidsgrænse";
        } else {
            timeValEl.textContent = `${customTime} minutter`;
            timeDescEl.textContent = "Brugerdefineret tidsramme";
        }

        // Antal spørgsmål
        const countValEl = document.getElementById("summary-count-value");
        const countDescEl = document.getElementById("summary-count-desc");
        if (countMode === "default") {
            countValEl.textContent = "24–30 spørgsmål";
            countDescEl.textContent = "Tilfældig udvælgelse";
        } else {
            countValEl.textContent = `${customCount} spørgsmål`;
            countDescEl.textContent = "Brugerdefineret antal";
        }

        // Emner
        const checkedCats = Array.from(
            document.querySelectorAll('input[name="category"]:checked'),
        ).map((el) => {
            const labels = COSExam.CONFIG.CATEGORY_LABELS || {};
            return labels[el.value] || el.value;
        });
        document.getElementById("summary-cats-value").textContent =
            `${checkedCats.length} ${checkedCats.length === 1 ? "emne" : "emner"} inkluderet`;
        const catsDescEl = document.getElementById("summary-cats-desc");
        if (checkedCats.length === 0) {
            catsDescEl.textContent = "Ingen emner valgt";
        } else if (checkedCats.length <= 3) {
            catsDescEl.textContent = checkedCats.join(", ");
        } else {
            catsDescEl.textContent = `${checkedCats.slice(0, 3).join(", ")}, m.fl.`;
        }

        // Sværhedsgrad
        const diffMap = {
            mixed: "Blandet (alle niveauer)",
            easy: "Kun lette spørgsmål",
            medium: "Kun middel spørgsmål",
            hard: "Kun svære spørgsmål",
        };
        document.getElementById("summary-difficulty-desc").textContent =
            diffMap[difficulty] || "Blandet (alle niveauer)";
        const diffHintMap = {
            mixed: "Let, middel & svær",
            easy: "Kun let",
            medium: "Kun middel",
            hard: "Kun svær",
        };
        const diffHintEl = document.getElementById("difficulty-hint");
        if (diffHintEl) {
            diffHintEl.textContent =
                diffHintMap[difficulty] || "Let, middel & svær";
        }

        // Klar-badge
        const readyBadge = document.getElementById("summary-ready-badge");
        if (readyBadge) {
            if (availableCount > 0) {
                readyBadge.textContent = "Klar til start";
                readyBadge.classList.remove("not-ready");
            } else {
                readyBadge.textContent = "Ingen spørgsmål valgt";
                readyBadge.classList.add("not-ready");
            }
        }
    }

    function updateAvailableHint() {
        const count = getFilteredQuestions().length;
        document.getElementById("available-count-hint").textContent =
            `${count} spørgsmål tilgængelige efter filtre`;
        document.getElementById("btn-start-exam").disabled = count === 0;
        updateSetupSummary(count);
    }

    function updateHandbookView() {
        const category = document.getElementById("handbook-category").value;
        const search = document.getElementById("handbook-search").value;
        COSExam.render.renderHandbookList(questionBank, category, search);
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
                alert("Tiden er udløbet! Din eksamen bliver nu afleveret.");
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

        document.querySelectorAll("[data-select-group]").forEach((btn) => {
            btn.addEventListener("click", () => {
                const group = btn.getAttribute("data-select-group");
                const checked = btn.getAttribute("data-select-state") === "all";
                document
                    .querySelectorAll(`input[name="${group}"]`)
                    .forEach((input) => {
                        input.checked = checked;
                    });
                updateAvailableHint();
            });
        });

        document
            .getElementById("setup-form")
            .addEventListener("change", updateAvailableHint);

        document
            .getElementById("setup-form")
            .addEventListener("input", updateAvailableHint);

        document
            .getElementById("btn-nav-home")
            .addEventListener("click", () => {
                showView("view-setup");
                updateAvailableHint();
            });

        document
            .getElementById("btn-nav-handbook")
            .addEventListener("click", () => {
                updateHandbookView();
                showView("view-handbook");
            });

        document
            .getElementById("handbook-category")
            .addEventListener("change", updateHandbookView);
        document
            .getElementById("handbook-search")
            .addEventListener("input", updateHandbookView);

        async function handleFileSelection(e) {
            const files = e.target.files;
            if (!files || files.length === 0) return;
            try {
                const { questions, fileCount } =
                    await COSExam.loader.readFromFiles(files);
                const label =
                    fileCount === 1
                        ? `"${files[0].name}"`
                        : `${fileCount} JSON-filer`;
                setBank(
                    questions,
                    `Indlæste ${questions.length} spørgsmål fra ${label}.`,
                    true,
                    true,
                    false,
                );
            } catch (err) {
                alert(`Fejl ved indlæsning: ${err.message}`);
            } finally {
                e.target.value = "";
            }
        }

        document
            .getElementById("file-input")
            .addEventListener("change", handleFileSelection);

        const folderInput = document.getElementById("folder-input");
        if (folderInput) {
            folderInput.addEventListener("change", handleFileSelection);
        }

        document
            .getElementById("btn-load-sample")
            .addEventListener("click", () => {
                setBank(
                    COSExam.SAMPLE_QUESTIONS,
                    `Indlæste ${COSExam.SAMPLE_QUESTIONS.length} indbyggede eksempelspørgsmål.`,
                    true,
                    false,
                    true,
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
                        "Afslut eksamen nu og bedøm dine svar? Ubesvarede spørgsmål giver 0 point.",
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
                        "Afslut eksamen nu og bedøm dine svar? Ubesvarede spørgsmål giver 0 point.",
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
                `Indlæste automatisk ${data.length} spørgsmål.`,
                true,
                true,
                false,
            );
        } catch {
            setBank(
                COSExam.SAMPLE_QUESTIONS,
                `Kunne ikke hente spørgsmålene automatisk (normalt ved åbning via file://). Indlæste ${COSExam.SAMPLE_QUESTIONS.length} indbyggede eksempelspørgsmål — eller upload din questions/-mappe eller JSON-filer herunder.`,
                false,
                false,
                true,
            );
        }
    }

    document.addEventListener("DOMContentLoaded", init);
})(window);
