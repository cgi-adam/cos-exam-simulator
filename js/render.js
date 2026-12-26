(function (global) {
    const COSExam = (global.COSExam = global.COSExam || {});

    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = text;
        return node;
    }

    function renderSetupFilters(questions) {
        const categories = Array.from(
            new Set(questions.map((q) => q.category)),
        ).sort();
        const catContainer = document.getElementById("cfg-categories");
        catContainer.innerHTML = "";
        categories.forEach((cat) => {
            const label = el("label");
            const input = document.createElement("input");
            input.type = "checkbox";
            input.name = "category";
            input.value = cat;
            input.checked = true;
            label.appendChild(input);
            label.appendChild(document.createTextNode(cat));
            catContainer.appendChild(label);
        });

        const typeContainer = document.getElementById("cfg-types");
        typeContainer.innerHTML = "";
        COSExam.CONFIG.QUESTION_TYPES.forEach((t) => {
            const label = el("label");
            const input = document.createElement("input");
            input.type = "checkbox";
            input.name = "qtype";
            input.value = t.value;
            input.checked = true;
            label.appendChild(input);
            label.appendChild(document.createTextNode(t.label));
            typeContainer.appendChild(label);
        });
    }

    function formatUserAnswer(q, ans) {
        if (ans === undefined || ans === null) return "Unanswered";
        if (q.type === "mcq") return q.options[ans] ?? "Unanswered";
        if (q.type === "multi_select") {
            return ans.length
                ? ans.map((i) => q.options[i]).join(", ")
                : "Unanswered";
        }
        if (q.type === "drag_match") {
            const entries = q.prompts.map(
                (p) => `${p} → ${ans[p] || "(empty)"}`,
            );
            return entries.join(" | ");
        }
        if (q.type === "fill_blank") {
            return q.boxes
                .map((b, i) => `${b}: ${ans[i] || "(empty)"}`)
                .join(" | ");
        }
        return String(ans);
    }

    function formatCorrectAnswer(q) {
        if (q.type === "mcq") return q.options[q.correct_option];
        if (q.type === "multi_select")
            return q.correct_options.map((i) => q.options[i]).join(", ");
        if (q.type === "drag_match") {
            return q.prompts
                .map((p) => `${p} → ${q.correct_mapping[p]}`)
                .join(" | ");
        }
        if (q.type === "fill_blank") {
            return q.boxes
                .map((b, i) => `${b}: ${q.correct_values[i]}`)
                .join(" | ");
        }
        return "";
    }

    function renderFeedback(container, q, userAnswer) {
        const ratio = COSExam.scoring.gradeQuestion(q, userAnswer);
        container.className = "feedback-box";
        if (ratio >= 1) container.classList.add("correct");
        else if (ratio > 0) container.classList.add("partial");
        else container.classList.add("incorrect");

        container.innerHTML = "";
        const pct = Math.round(ratio * 100);
        container.appendChild(
            el("strong", "", `Practice Feedback: ${pct}% credit. `),
        );
        container.appendChild(
            el("span", "", `Correct answer: ${formatCorrectAnswer(q)}`),
        );
        if (q.explanation) {
            container.appendChild(el("div", "explanation", q.explanation));
        }
    }

    function renderQuestion(q, state, onAnswerChange) {
        const total = state.questions.length;
        const isLast = state.currentIndex === total - 1;

        document.getElementById("q-progress").textContent =
            `Question ${state.currentIndex + 1} / ${total}`;
        document.getElementById("q-category").textContent = q.category;
        document.getElementById("q-difficulty").textContent = q.difficulty;
        document.getElementById("q-type").textContent = q.type.replace(
            "_",
            " ",
        );
        document.getElementById("q-weight").textContent =
            `${q.weight} pt${q.weight === 1 ? "" : "s"}`;
        document.getElementById("q-title").textContent = q.title;

        const flagBtn = document.getElementById("btn-flag");
        const flagged = state.flagged.includes(q.id);
        flagBtn.classList.toggle("active", flagged);
        flagBtn.textContent = flagged ? "Flagged" : "Flag for Review";

        const body = document.getElementById("q-body");
        body.innerHTML = "";
        body.appendChild(el("p", "", q.text));

        if (q.code) {
            const pre = el("pre", "code-block");
            pre.appendChild(el("code", "", q.code));
            body.appendChild(pre);
        }

        if (q.image) {
            const img = el("img", "q-image");
            img.src = q.image;
            img.alt = q.title;
            body.appendChild(img);
        }

        const ans = state.answers[q.id];

        if (q.type === "mcq") {
            const list = el("div", "option-list");
            q.options.forEach((optText, idx) => {
                const label = el("label", "option-item");
                const input = document.createElement("input");
                input.type = "radio";
                input.name = `mcq-${q.id}`;
                input.checked = ans === idx;
                input.addEventListener("change", () => onAnswerChange(idx));
                label.appendChild(input);
                label.appendChild(el("span", "", optText));
                list.appendChild(label);
            });
            body.appendChild(list);
        } else if (q.type === "multi_select") {
            const selected = new Set(Array.isArray(ans) ? ans : []);
            const list = el("div", "option-list");
            q.options.forEach((optText, idx) => {
                const label = el("label", "option-item");
                const input = document.createElement("input");
                input.type = "checkbox";
                input.checked = selected.has(idx);
                input.addEventListener("change", () => {
                    if (input.checked) selected.add(idx);
                    else selected.delete(idx);
                    onAnswerChange(Array.from(selected).sort((a, b) => a - b));
                });
                label.appendChild(input);
                label.appendChild(el("span", "", optText));
                list.appendChild(label);
            });
            body.appendChild(list);
        } else if (q.type === "drag_match") {
            const currentMap = typeof ans === "object" && ans ? { ...ans } : {};
            const usedMatches = new Set(
                Object.values(currentMap).filter(Boolean),
            );
            const wrapper = el("div", "match-container");
            wrapper.appendChild(
                el(
                    "p",
                    "hint",
                    "Drag an option from the pool into each matching box below. Each option can only be used once.",
                ),
            );

            const pool = el("div", "match-pool");
            const remainingMatches = q.matches.filter(
                (m) => !usedMatches.has(m),
            );
            if (remainingMatches.length === 0) {
                pool.appendChild(
                    el(
                        "span",
                        "hint",
                        "All options placed. Remove one with × to reassign.",
                    ),
                );
            } else {
                remainingMatches.forEach((matchText) => {
                    const chip = el("div", "match-chip", matchText);
                    chip.draggable = true;
                    chip.addEventListener("dragstart", (e) => {
                        e.dataTransfer.setData("text/plain", matchText);
                    });
                    pool.appendChild(chip);
                });
            }
            wrapper.appendChild(pool);

            const rows = el("div", "match-rows");
            q.prompts.forEach((promptText) => {
                const row = el("div", "match-row");
                row.appendChild(el("strong", "", promptText));

                const zone = el("div", "drop-zone");
                if (currentMap[promptText]) {
                    zone.classList.add("filled");
                    const placed = el(
                        "span",
                        "match-placed",
                        currentMap[promptText],
                    );
                    placed.draggable = true;
                    placed.addEventListener("dragstart", (e) => {
                        e.dataTransfer.setData(
                            "text/plain",
                            currentMap[promptText],
                        );
                    });
                    zone.appendChild(placed);

                    const clearBtn = el("button", "clear-match", "×");
                    clearBtn.type = "button";
                    clearBtn.addEventListener("click", () => {
                        delete currentMap[promptText];
                        onAnswerChange({ ...currentMap });
                    });
                    zone.appendChild(clearBtn);
                } else {
                    zone.appendChild(el("span", "hint", "Drop here"));
                }

                zone.addEventListener("dragover", (e) => {
                    e.preventDefault();
                    zone.classList.add("drag-over");
                });
                zone.addEventListener("dragleave", () =>
                    zone.classList.remove("drag-over"),
                );
                zone.addEventListener("drop", (e) => {
                    e.preventDefault();
                    zone.classList.remove("drag-over");
                    const dropped = e.dataTransfer.getData("text/plain");
                    if (dropped) {
                        // Ensure each match can only belong to one prompt
                        Object.keys(currentMap).forEach((key) => {
                            if (currentMap[key] === dropped)
                                delete currentMap[key];
                        });
                        currentMap[promptText] = dropped;
                        onAnswerChange({ ...currentMap });
                    }
                });

                row.appendChild(zone);
                rows.appendChild(row);
            });
            wrapper.appendChild(rows);
            body.appendChild(wrapper);
        } else if (q.type === "fill_blank") {
            const currentVals = Array.isArray(ans)
                ? [...ans]
                : q.boxes.map(() => "");
            const line = el("div", "fill-blank-line");
            q.boxes.forEach((boxLabel, idx) => {
                const wrap = el("label");
                wrap.appendChild(document.createTextNode(`${boxLabel}: `));
                const input = el("input", "fill-blank-input");
                input.type = "text";
                input.value = currentVals[idx] || "";
                input.addEventListener("input", () => {
                    currentVals[idx] = input.value;
                    // skipRerender keeps keyboard focus intact while typing
                    onAnswerChange([...currentVals], { skipRerender: true });
                });
                wrap.appendChild(input);
                line.appendChild(wrap);
            });
            body.appendChild(line);
        }

        const fb = document.getElementById("q-feedback");
        if (state.config.practiceMode && COSExam.state.isAnswered(q)) {
            renderFeedback(fb, q, ans);
        } else {
            fb.classList.add("hidden");
        }

        document.getElementById("btn-prev").disabled = state.currentIndex === 0;

        const nextBtn = document.getElementById("btn-next");
        nextBtn.disabled = false;
        if (isLast) {
            nextBtn.textContent = "End Exam";
            nextBtn.classList.remove("btn-primary");
            nextBtn.classList.add("btn-danger");
        } else {
            nextBtn.textContent = "Next";
            nextBtn.classList.remove("btn-danger");
            nextBtn.classList.add("btn-primary");
        }
    }

    function renderOverviewGrid(state, onSelectIndex) {
        const grid = document.getElementById("overview-grid");
        grid.innerHTML = "";
        state.questions.forEach((q, idx) => {
            const btn = el("button", "grid-btn", String(idx + 1));
            btn.type = "button";
            if (state.flagged.includes(q.id)) btn.classList.add("flagged");
            else if (COSExam.state.isAnswered(q)) btn.classList.add("answered");
            if (idx === state.currentIndex) btn.classList.add("current");
            btn.addEventListener("click", () => onSelectIndex(idx));
            grid.appendChild(btn);
        });
    }

    function renderReview(results, config) {
        const summary = document.getElementById("review-summary");
        summary.innerHTML = "";

        const addStat = (label, value) => {
            const card = el("div", "stat-card");
            card.appendChild(el("div", "stat-value", value));
            card.appendChild(el("div", "stat-label", label));
            summary.appendChild(card);
        };

        addStat("Exam Score (0–100)", String(results.examScore));
        if (config.bonusEnabled) {
            addStat("PA Bonus (0–10)", `+${results.bonusPoints}`);
        }
        addStat("Final Total", String(results.finalTotal));
        addStat("Danish 7-Point Grade", results.grade);
        addStat(
            "Weighted Points",
            `${results.earnedWeight} / ${results.totalWeight}`,
        );

        const catDiv = document.getElementById("review-categories");
        catDiv.innerHTML = "";
        const table = el("table", "review-table");
        const thead = el("thead");
        thead.innerHTML =
            "<tr><th>Category</th><th>Questions</th><th>Weighted Score</th><th>Accuracy</th></tr>";
        table.appendChild(thead);
        const tbody = el("tbody");
        results.categories.forEach((c) => {
            const tr = el("tr");
            const pct =
                c.total > 0 ? Math.round((c.earned / c.total) * 100) : 0;
            tr.appendChild(el("td", "", c.category));
            tr.appendChild(el("td", "", String(c.count)));
            tr.appendChild(
                el(
                    "td",
                    "",
                    `${Math.round(c.earned * 100) / 100} / ${c.total}`,
                ),
            );
            tr.appendChild(el("td", "", `${pct}%`));
            tbody.appendChild(tr);
        });
        table.appendChild(tbody);
        catDiv.appendChild(table);

        const list = document.getElementById("review-questions");
        list.innerHTML = "";
        results.details.forEach((item, idx) => {
            const q = item.question;
            const cls =
                item.ratio >= 1
                    ? "correct"
                    : item.ratio > 0
                      ? "partial"
                      : "incorrect";
            const box = el("div", `review-item ${cls}`);
            box.appendChild(
                el(
                    "strong",
                    "",
                    `Q${idx + 1}: ${q.title} (${Math.round(item.earned * 100) / 100} / ${item.weight} pts)`,
                ),
            );
            box.appendChild(el("p", "", q.text));
            box.appendChild(
                el(
                    "div",
                    "",
                    `Your answer: ${formatUserAnswer(q, item.userAnswer)}`,
                ),
            );
            box.appendChild(
                el("div", "", `Correct answer: ${formatCorrectAnswer(q)}`),
            );
            if (q.explanation) {
                box.appendChild(el("div", "explanation", q.explanation));
            }
            list.appendChild(box);
        });
    }

    COSExam.render = {
        renderSetupFilters,
        renderQuestion,
        renderOverviewGrid,
        renderReview,
        renderFeedback,
    };
})(window);
