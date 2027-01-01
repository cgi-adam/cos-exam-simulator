(function (global) {
    const COSExam = (global.COSExam = global.COSExam || {});

    let questionBank = [];
    let selectedMode = "exam";
    let selectedPaId = "pa-1";
    let savedExamValues = {
        timePreset: "90",
        countMode: "default",
        difficulty: "mixed",
        bonusEnabled: false,
    };
    let handbookState = {
        hideAnswers: false,
        compact: false,
    };

    function shuffle(arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    function updateFreezeButton(isFrozen) {
        const btn = document.getElementById("btn-freeze");
        const pauseIcon = document.getElementById("freeze-icon-pause");
        const playIcon = document.getElementById("freeze-icon-play");
        const label = document.getElementById("freeze-label");

        if (pauseIcon) pauseIcon.classList.toggle("hidden", isFrozen);
        if (playIcon) playIcon.classList.toggle("hidden", !isFrozen);
        if (label) label.textContent = isFrozen ? "Fortsæt" : "Frys";
        if (btn) btn.setAttribute("aria-pressed", String(isFrozen));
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
        const inReview = viewId === "view-review";
        const showTopNav = !inExam && !inReview;

        document
            .getElementById("exam-header-controls")
            .classList.toggle("hidden", !inExam);
        document
            .getElementById("btn-new-exam")
            .classList.toggle("hidden", !inReview);
        document
            .getElementById("header-right-divider")
            .classList.toggle("hidden", !(inExam || inReview));

        document
            .getElementById("top-nav")
            .classList.toggle("hidden", !showTopNav);
        document
            .getElementById("header-left-divider")
            .classList.toggle("hidden", !showTopNav);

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

    function getSelectedPAMeta() {
        const activities =
            (COSExam.CONFIG && COSExam.CONFIG.PA_ACTIVITIES) || [];
        return (
            activities.find((a) => a.id === selectedPaId) || {
                questionCount: 15,
                timeMinutes: 45,
            }
        );
    }

    function updateAvailableHint() {
        const count = getFilteredQuestions().length;
        const hintEl = document.getElementById("available-count-hint");
        const startBtn = document.getElementById("btn-start-exam");

        if (selectedMode === "pa") {
            const paMeta = getSelectedPAMeta();
            const qCount = paMeta.questionCount || 15;
            const timeMin = paMeta.timeMinutes || 45;

            hintEl.textContent = `Fastlåst til ${qCount} spørgsmål fra PA-fil`;

            const metaTextEl = document.getElementById("pa-meta-text");
            if (metaTextEl) {
                metaTextEl.textContent = `Låst struktur: Præcis som de officielle aktiviteter. Kan tages uendeligt mange gange. ${qCount} spørgsmål · ${timeMin} minutter.`;
            }

            const paCountOpt = document.getElementById("pa-count-option");
            if (paCountOpt) {
                paCountOpt.textContent = `${qCount} spørgsmål (Fastlåst PA)`;
            }

            startBtn.disabled = false;
            startBtn.textContent = "Start PA-simulation";
        } else {
            hintEl.textContent = `Tilgængelige efter filtre: ${count}`;
            startBtn.disabled = count === 0;
            startBtn.textContent = "Start simulation";
        }
    }

    function updateHandbookView() {
        const category = document.getElementById("handbook-category").value;
        const difficulty = document.getElementById("handbook-difficulty").value;
        const search = document.getElementById("handbook-search").value;

        const hasActiveFilters =
            category !== "all" ||
            difficulty !== "all" ||
            search.trim().length > 0;
        const resetBtn = document.getElementById("btn-handbook-reset-filters");
        if (resetBtn) {
            resetBtn.classList.toggle("hidden", !hasActiveFilters);
        }

        const answersBtn = document.getElementById(
            "btn-handbook-toggle-answers",
        );
        if (answersBtn) {
            answersBtn.classList.toggle("is-active", handbookState.hideAnswers);
            answersBtn.setAttribute(
                "aria-pressed",
                String(handbookState.hideAnswers),
            );
            answersBtn.textContent = handbookState.hideAnswers
                ? "Vis alle svar"
                : "Skjul svar";
        }

        const compactBtn = document.getElementById(
            "btn-handbook-toggle-compact",
        );
        if (compactBtn) {
            compactBtn.classList.toggle("is-active", handbookState.compact);
            compactBtn.setAttribute(
                "aria-pressed",
                String(handbookState.compact),
            );
        }

        COSExam.render.renderHandbookList(questionBank, category, search, {
            difficulty,
            hideAnswers: handbookState.hideAnswers,
            compact: handbookState.compact,
        });
    }

    function applyModeUI() {
        const isPA = selectedMode === "pa";
        const form = document.getElementById("setup-form");
        form.classList.toggle("is-pa-mode", isPA);

        document.querySelectorAll(".mode-btn").forEach((btn) => {
            const active = btn.getAttribute("data-mode") === selectedMode;
            btn.classList.toggle("active", active);
            btn.setAttribute("aria-selected", String(active));
        });

        document
            .getElementById("pa-selector-section")
            .classList.toggle("hidden", !isPA);

        document.getElementById("pa-error-box").classList.add("hidden");

        document.querySelectorAll(".select-actions").forEach((el) => {
            el.classList.toggle("hidden", isPA);
        });

        document.querySelectorAll(".lock-icon").forEach((el) => {
            el.classList.toggle("hidden", !isPA);
        });

        const timeSelect = document.getElementById("cfg-time-preset");
        const timeCustom = document.getElementById("cfg-time-custom");
        const countSelect = document.getElementById("cfg-count-mode");
        const countCustom = document.getElementById("cfg-count-custom");
        const diffSelect = document.getElementById("cfg-difficulty");
        const bonusCheckbox = document.getElementById("cfg-bonus-enabled");
        const bonusInput = document.getElementById("cfg-bonus-points");
        const bonusRow = document.getElementById("row-bonus-toggle");

        if (isPA) {
            savedExamValues = {
                timePreset:
                    timeSelect.value !== "45"
                        ? timeSelect.value
                        : savedExamValues.timePreset,
                countMode:
                    countSelect.value !== "pa-15"
                        ? countSelect.value
                        : savedExamValues.countMode,
                difficulty:
                    diffSelect.value !== "pa-standard"
                        ? diffSelect.value
                        : savedExamValues.difficulty,
                bonusEnabled: bonusCheckbox.checked,
            };

            timeSelect.value = "45";
            timeSelect.disabled = true;
            timeCustom.classList.add("hidden");

            countSelect.value = "pa-15";
            countSelect.disabled = true;
            countCustom.classList.add("hidden");

            diffSelect.value = "pa-standard";
            diffSelect.disabled = true;

            bonusCheckbox.checked = false;
            bonusCheckbox.disabled = true;
            bonusInput.classList.add("hidden");
            bonusRow.classList.add("is-disabled");
        } else {
            timeSelect.disabled = false;
            timeSelect.value = savedExamValues.timePreset;
            timeCustom.classList.toggle(
                "hidden",
                timeSelect.value !== "custom",
            );

            countSelect.disabled = false;
            countSelect.value = savedExamValues.countMode;
            countCustom.classList.toggle(
                "hidden",
                countSelect.value !== "custom",
            );

            diffSelect.disabled = false;
            diffSelect.value = savedExamValues.difficulty;

            bonusCheckbox.disabled = false;
            bonusCheckbox.checked = savedExamValues.bonusEnabled;
            bonusInput.classList.toggle("hidden", !bonusCheckbox.checked);
            bonusRow.classList.remove("is-disabled");
        }

        document
            .querySelectorAll('input[name="category"], input[name="qtype"]')
            .forEach((input) => {
                input.disabled = isPA;
                const chip = input.closest(".chip-option");
                if (chip) chip.classList.toggle("is-locked", isPA);
            });

        updateAvailableHint();
    }

    function prepareQuestionsForExam(filtered, config) {
        const pool =
            config.mode === "pa" ? filtered.slice() : shuffle(filtered);
        let targetCount;
        if (config.mode === "pa") {
            targetCount = Math.min(config.questionCount || 15, pool.length);
        } else if (config.countMode === "default") {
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
            if (q.type === "ordering" && Array.isArray(q.items)) {
                q.items = shuffle(q.items);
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
            updateFreezeButton(true);
        } else {
            updateFreezeButton(false);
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
        updateFreezeButton(false);
        const st = COSExam.state.get();
        COSExam.state.update({ status: "review", frozen: false });
        COSExam.state.clearSaved();

        let results;
        if (st.config.mode === "pa" && st.config.scoringMode !== "weighted") {
            results = COSExam.scoring.evaluatePA(st.questions, st.answers);
        } else {
            const bonus = st.config.bonusEnabled ? st.config.bonusPoints : 0;
            results = COSExam.scoring.evaluateExam(
                st.questions,
                st.answers,
                bonus,
            );
        }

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

        document.querySelectorAll(".mode-btn").forEach((btn) => {
            btn.addEventListener("click", () => {
                selectedMode = btn.getAttribute("data-mode");
                applyModeUI();
            });
        });

        document.querySelectorAll(".pa-card").forEach((card) => {
            card.addEventListener("click", () => {
                selectedPaId = card.getAttribute("data-pa-id");
                document.querySelectorAll(".pa-card").forEach((c) => {
                    const active = c === card;
                    c.classList.toggle("active", active);
                    c.setAttribute("aria-pressed", String(active));
                });
                document.getElementById("pa-error-box").classList.add("hidden");
                updateAvailableHint();
            });
        });

        document
            .getElementById("setup-form")
            .addEventListener("change", updateAvailableHint);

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

        document
            .getElementById("handbook-difficulty")
            .addEventListener("change", updateHandbookView);

        document
            .getElementById("btn-handbook-reset-filters")
            .addEventListener("click", () => {
                document.getElementById("handbook-category").value = "all";
                document.getElementById("handbook-difficulty").value = "all";
                document.getElementById("handbook-search").value = "";
                updateHandbookView();
            });

        document
            .getElementById("btn-handbook-toggle-answers")
            .addEventListener("click", () => {
                handbookState.hideAnswers = !handbookState.hideAnswers;
                updateHandbookView();
            });

        document
            .getElementById("btn-handbook-toggle-compact")
            .addEventListener("click", () => {
                handbookState.compact = !handbookState.compact;
                updateHandbookView();
            });

        const handbookPdfBtn = document.getElementById("btn-handbook-pdf");
        if (handbookPdfBtn) {
            handbookPdfBtn.addEventListener("click", () => {
                if (
                    COSExam.pdf &&
                    typeof COSExam.pdf.exportHandbookToPDF === "function"
                ) {
                    COSExam.pdf.exportHandbookToPDF();
                } else {
                    window.print();
                }
            });
        }

        const htmlExportBtn = document.getElementById("btn-handbook-html");
        if (htmlExportBtn) {
            htmlExportBtn.addEventListener("click", () => {
                if (
                    COSExam.pdf &&
                    typeof COSExam.pdf.exportHandbookToHTML === "function"
                ) {
                    COSExam.pdf.exportHandbookToHTML();
                }
            });
        }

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
            .addEventListener("submit", async (e) => {
                e.preventDefault();

                if (selectedMode === "pa") {
                    const errorBox = document.getElementById("pa-error-box");
                    errorBox.classList.add("hidden");

                    const startBtn = document.getElementById("btn-start-exam");
                    startBtn.disabled = true;
                    startBtn.textContent = "Indlæser PA-spørgsmål…";

                    try {
                        const paMeta = COSExam.CONFIG.PA_ACTIVITIES.find(
                            (a) => a.id === selectedPaId,
                        );
                        const paQuestions =
                            await COSExam.loader.fetchPAQuestions(selectedPaId);

                        const config = {
                            mode: "pa",
                            paId: selectedPaId,
                            paLabel: paMeta ? paMeta.label : selectedPaId,
                            scoringMode: (paMeta && paMeta.scoringMode) || "pa",
                            timeMinutes: (paMeta && paMeta.timeMinutes) || 45,
                            questionCount:
                                (paMeta && paMeta.questionCount) || 15,
                            bonusEnabled: false,
                            bonusPoints: 0,
                            practiceMode:
                                document.getElementById("cfg-practice-mode")
                                    .checked,
                            shuffleOptions: document.getElementById(
                                "cfg-shuffle-options",
                            ).checked,
                        };

                        const selectedQuestions = prepareQuestionsForExam(
                            paQuestions,
                            config,
                        );

                        COSExam.state.set({
                            status: "exam",
                            config,
                            questions: selectedQuestions,
                            answers: {},
                            flagged: [],
                            currentIndex: 0,
                            remainingSeconds: 45 * 60,
                            frozen: false,
                            startedAt: Date.now(),
                        });

                        showView("view-exam");
                        renderCurrentExamView();
                        startTimerForState();
                    } catch (err) {
                        errorBox.textContent = `Kunne ikke indlæse PA-aktiviteten (${selectedPaId}): ${err.message}`;
                        errorBox.classList.remove("hidden");
                    } finally {
                        startBtn.disabled = false;
                        startBtn.textContent = "Start PA-simulation";
                    }
                    return;
                }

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
                    mode: "exam",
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
            const st = COSExam.state.get();
            const nextFrozen = !st.frozen;
            if (nextFrozen) {
                COSExam.timer.pause();
            } else {
                COSExam.timer.resume();
            }
            COSExam.state.update({ frozen: nextFrozen });
            updateFreezeButton(nextFrozen);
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

        const reviewPdfBtn = document.getElementById("btn-review-pdf");
        if (reviewPdfBtn) {
            reviewPdfBtn.addEventListener("click", () => {
                if (
                    COSExam.pdf &&
                    typeof COSExam.pdf.exportReviewToPDF === "function"
                ) {
                    COSExam.pdf.exportReviewToPDF();
                } else {
                    window.print();
                }
            });
        }

        const reviewHtmlBtn = document.getElementById("btn-review-html");
        if (reviewHtmlBtn) {
            reviewHtmlBtn.addEventListener("click", () => {
                if (
                    COSExam.pdf &&
                    typeof COSExam.pdf.exportReviewToHTML === "function"
                ) {
                    COSExam.pdf.exportReviewToHTML();
                }
            });
        }
    }

    async function init() {
        if (
            COSExam.theme &&
            typeof COSExam.theme.initThemeToggle === "function"
        ) {
            COSExam.theme.initThemeToggle();
        }
        bindEvents();

        if (COSExam.shortcuts && typeof COSExam.shortcuts.init === "function") {
            COSExam.shortcuts.init();
        }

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
