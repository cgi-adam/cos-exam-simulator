(function (global) {
    const COSExam = (global.COSExam = global.COSExam || {});

    const DIFFICULTY_LABELS = {
        easy: "Let",
        medium: "Middel",
        hard: "Svær",
    };

    const ICONS = {
        list: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M5 4h8M5 8h8M5 12h8M2.5 4h.01M2.5 8h.01M2.5 12h.01"/></svg>',
        check: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13.2 4.3 6.5 11.2 2.8 7.6"/></svg>',
        cross: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>',
        warning:
            '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.2 14.2 13H1.8L8 2.2Z"/><path d="M8 6.4v3.2M8 11.2h.01"/></svg>',
        chevronDown:
            '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l4 4 4-4"/></svg>',
        info: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="6.2"/><path d="M8 7.2v3.6M8 5h.01"/></svg>',
    };

    function createIconSpan(name, className) {
        const span = document.createElement("span");
        if (className) span.className = className;
        span.setAttribute("aria-hidden", "true");
        span.innerHTML = ICONS[name] || "";
        return span;
    }

    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = text;
        return node;
    }

    function appendFormattedText(container, text) {
        if (text === undefined || text === null) return container;
        const str = String(text);
        const tokenRegex = /<(code|i)>([\s\S]*?)<\/\1>/gi;
        let lastIndex = 0;
        let match;

        while ((match = tokenRegex.exec(str)) !== null) {
            if (match.index > lastIndex) {
                container.appendChild(
                    document.createTextNode(str.slice(lastIndex, match.index)),
                );
            }
            const tag = match[1].toLowerCase(); // kun "code" eller "i"
            const node = document.createElement(tag);
            node.textContent = match[2];
            container.appendChild(node);
            lastIndex = tokenRegex.lastIndex;
        }

        if (lastIndex < str.length) {
            container.appendChild(
                document.createTextNode(str.slice(lastIndex)),
            );
        }
        return container;
    }

    function elFormatted(tag, className, text) {
        const node = el(tag, className);
        return appendFormattedText(node, text);
    }

    const HIGHLIGHT_KEYWORDS = {
        python: new Set([
            "def",
            "return",
            "if",
            "elif",
            "else",
            "while",
            "for",
            "in",
            "and",
            "or",
            "not",
            "True",
            "False",
            "None",
            "break",
            "continue",
            "pass",
            "import",
            "from",
            "as",
            "class",
        ]),
        pseudocode: new Set([
            "def",
            "function",
            "procedure",
            "return",
            "if",
            "then",
            "else",
            "elseif",
            "while",
            "do",
            "for",
            "to",
            "repeat",
            "until",
            "and",
            "or",
            "not",
            "true",
            "false",
        ]),
        vole: new Set([
            "LOAD",
            "STORE",
            "MOVE",
            "ADDI",
            "ADDF",
            "OR",
            "AND",
            "XOR",
            "ROT",
            "JMP",
            "HALT",
        ]),
    };

    const HIGHLIGHT_BUILTINS = {
        python: new Set([
            "print",
            "len",
            "range",
            "min",
            "max",
            "int",
            "str",
            "float",
            "bool",
            "list",
            "dict",
            "set",
            "abs",
            "sum",
        ]),
    };

    function appendHighlightedCode(codeEl, codeStr, language) {
        const lang = String(language || "text").toLowerCase();
        if (lang === "text" || lang === "plain" || !HIGHLIGHT_KEYWORDS[lang]) {
            codeEl.textContent = codeStr;
            return;
        }

        const keywords = HIGHLIGHT_KEYWORDS[lang];
        const builtins = HIGHLIGHT_BUILTINS[lang] || new Set();

        // Sikker regex-tokenizer: kommentarer, strenge, tal, hex/VOLE-koder, ord
        const tokenPattern =
            lang === "vole"
                ? /(;[^\n]*|#[^\n]*)|(\b[0-9A-Fa-f]{4}\b)|(\bR[0-9A-Fa-f]\b)|(\b0x[0-9A-Fa-f]+\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/g
                : /(#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

        const frag = document.createDocumentFragment();
        let lastIndex = 0;
        let match;

        while ((match = tokenPattern.exec(codeStr)) !== null) {
            if (match.index > lastIndex) {
                frag.appendChild(
                    document.createTextNode(
                        codeStr.slice(lastIndex, match.index),
                    ),
                );
            }

            const token = match[0];
            let cls = null;

            if (match[1]) {
                cls = "tok-comment";
            } else if (lang === "vole") {
                if (match[2] || match[4]) cls = "tok-number";
                else if (match[3]) cls = "tok-builtin";
                else if (keywords.has(token.toUpperCase())) cls = "tok-keyword";
            } else {
                if (match[2]) {
                    cls = "tok-string";
                } else if (match[3]) {
                    cls = "tok-number";
                } else if (match[4]) {
                    if (keywords.has(token)) {
                        cls = "tok-keyword";
                    } else if (builtins.has(token)) {
                        cls = "tok-builtin";
                    }
                }
            }

            if (cls) {
                const span = document.createElement("span");
                span.className = cls;
                span.textContent = token;
                frag.appendChild(span);
            } else {
                frag.appendChild(document.createTextNode(token));
            }

            lastIndex = tokenPattern.lastIndex;
        }

        if (lastIndex < codeStr.length) {
            frag.appendChild(document.createTextNode(codeStr.slice(lastIndex)));
        }

        codeEl.appendChild(frag);
    }

    function normalizeCodeBlocks(q) {
        if (Array.isArray(q.codeBlocks) && q.codeBlocks.length > 0) {
            return q.codeBlocks;
        }
        if (typeof q.code === "string" && q.code.length > 0) {
            return [{ code: q.code }];
        }
        return [];
    }

    function renderCodeSection(q) {
        const blocks = normalizeCodeBlocks(q);
        if (blocks.length === 0) return null;

        const layout = q.codeLayout === "grid" ? "grid" : "stack";
        const wrapper = el("div", `code-blocks-container is-${layout}`);

        blocks.forEach((block) => {
            const card = el("div", "code-block-card");

            if (block.title || block.language) {
                const header = el("div", "code-block-header");
                header.appendChild(
                    el("span", "code-block-title", block.title || ""),
                );
                if (block.language) {
                    header.appendChild(
                        el("span", "code-block-lang", block.language),
                    );
                }
                card.appendChild(header);
            }

            const pre = el("pre", "code-block");
            const codeEl = document.createElement("code");
            appendHighlightedCode(codeEl, block.code, block.language);
            pre.appendChild(codeEl);
            card.appendChild(pre);
            wrapper.appendChild(card);
        });

        return wrapper;
    }

    function getSearchableCodeText(q) {
        return normalizeCodeBlocks(q)
            .map((b) =>
                [b.title || "", b.language || "", b.code || ""].join(" "),
            )
            .join(" ");
    }

    function createCheckIcon(style = "light") {
        const span = document.createElement("span");
        span.className = style === "regular" ? "handbook-check" : "chip-check";
        span.setAttribute("aria-hidden", "true");
        const strokeWidth = style === "regular" ? "2" : "1.5";
        const size = style === "regular" ? "14" : "12";
        span.innerHTML = `<svg viewBox="0 0 16 16" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"><path d="M13.2 4.3 6.5 11.2 2.8 7.6"/></svg>`;
        if (style === "regular") {
            span.style.display = "inline-flex";
            span.style.alignItems = "center";
            span.style.marginLeft = "0.35rem";
            span.style.verticalAlign = "middle";
        }
        return span;
    }

    function getCategoryLabel(category) {
        const labels = (COSExam.CONFIG && COSExam.CONFIG.CATEGORY_LABELS) || {};
        return labels[category] || category;
    }

    function sortCategories(categories) {
        const order = (COSExam.CONFIG && COSExam.CONFIG.CATEGORY_ORDER) || [];
        const rank = new Map(order.map((cat, idx) => [cat, idx]));

        return categories.slice().sort((a, b) => {
            const labelA = getCategoryLabel(a);
            const labelB = getCategoryLabel(b);
            const rankA = rank.has(labelA)
                ? rank.get(labelA)
                : Number.MAX_SAFE_INTEGER;
            const rankB = rank.has(labelB)
                ? rank.get(labelB)
                : Number.MAX_SAFE_INTEGER;
            if (rankA !== rankB) return rankA - rankB;
            return labelA.localeCompare(labelB, "da");
        });
    }

    function renderSetupFilters(questions) {
        const categories = sortCategories(
            Array.from(new Set(questions.map((q) => q.category))),
        );
        const catContainer = document.getElementById("cfg-categories");
        catContainer.innerHTML = "";
        categories.forEach((cat) => {
            const label = el("label", "chip-option");
            const input = document.createElement("input");
            input.type = "checkbox";
            input.name = "category";
            input.value = cat;
            input.checked = true;
            label.appendChild(input);
            label.appendChild(createCheckIcon("light"));
            label.appendChild(el("span", "", getCategoryLabel(cat)));
            catContainer.appendChild(label);
        });

        const typeContainer = document.getElementById("cfg-types");
        typeContainer.innerHTML = "";
        COSExam.CONFIG.QUESTION_TYPES.forEach((t) => {
            const label = el("label", "chip-option");
            const input = document.createElement("input");
            input.type = "checkbox";
            input.name = "qtype";
            input.value = t.value;
            input.checked = true;
            label.appendChild(input);
            label.appendChild(createCheckIcon("light"));
            label.appendChild(el("span", "", t.label));
            typeContainer.appendChild(label);
        });
    }

    function formatUserAnswer(q, ans) {
        if (ans === undefined || ans === null) return "Ubesvaret";
        if (q.type === "mcq") return q.options[ans] ?? "Ubesvaret";
        if (q.type === "multi_select") {
            return ans.length
                ? ans.map((i) => q.options[i]).join(", ")
                : "Ubesvaret";
        }
        if (q.type === "drag_match") {
            const entries = q.prompts.map((p) => `${p} → ${ans[p] || "(tom)"}`);
            return entries.join(" | ");
        }
        if (q.type === "fill_blank") {
            return q.boxes
                .map((b, i) => `${b}: ${ans[i] || "(tom)"}`)
                .join(" | ");
        }
        if (q.type === "ordering") {
            return Array.isArray(ans) && ans.length
                ? ans.map((item, i) => `${i + 1}. ${item}`).join(" → ")
                : "Ubesvaret";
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
        if (q.type === "ordering") {
            return q.correct_order
                .map((item, i) => `${i + 1}. ${item}`)
                .join(" → ");
        }
        return "";
    }

    function renderReviewMatchAnswer(answerBox, q, userAnswer, cls) {
        const isUnanswered =
            !userAnswer ||
            typeof userAnswer !== "object" ||
            Object.values(userAnswer).filter(Boolean).length === 0;

        // Status-overskrift (beholder ikon)
        const statusRow = el("div", "review-answer-row");
        let iconName = "cross";
        let statusText = "Ubesvaret";

        if (cls === "correct") {
            iconName = "check";
            statusText = "Korrekt";
        } else if (cls === "partial") {
            iconName = "warning";
            statusText = "Delvist korrekt";
        }

        statusRow.appendChild(createIconSpan(iconName, "review-answer-icon"));
        const statusSpan = el("span");
        statusSpan.appendChild(el("strong", "", "Dit svar: "));
        statusSpan.appendChild(document.createTextNode(statusText));
        statusRow.appendChild(statusSpan);
        answerBox.appendChild(statusRow);

        // 3-kolonne liste: prompt -> chip (+ evt. korrekt svar)
        const grid = el("div", "review-match-list");
        q.prompts.forEach((promptText) => {
            const correctVal = q.correct_mapping[promptText];
            const userVal = isUnanswered ? null : userAnswer[promptText];
            const isRowCorrect = !isUnanswered && userVal === correctVal;

            grid.appendChild(
                elFormatted("div", "review-match-prompt", promptText),
            );
            grid.appendChild(el("div", "review-match-arrow", "→"));

            const valueCell = el("div", "review-match-value");
            if (isUnanswered) {
                valueCell.appendChild(
                    elFormatted(
                        "span",
                        "match-result-chip is-incorrect",
                        correctVal,
                    ),
                );
            } else if (isRowCorrect) {
                valueCell.appendChild(
                    elFormatted(
                        "span",
                        "match-result-chip is-correct",
                        userVal,
                    ),
                );
            } else {
                valueCell.appendChild(
                    elFormatted(
                        "span",
                        "match-result-chip is-incorrect",
                        userVal || "(tom)",
                    ),
                );
                const correction = el("span", "match-result-correction");
                correction.appendChild(document.createTextNode("(Korrekt: "));
                appendFormattedText(correction, correctVal);
                correction.appendChild(document.createTextNode(")"));
                valueCell.appendChild(correction);
            }

            grid.appendChild(valueCell);
        });

        answerBox.appendChild(grid);
    }

    function renderFeedback(container, q, userAnswer) {
        const ratio = COSExam.scoring.gradeQuestion(q, userAnswer);
        container.className = "feedback-box";
        if (ratio >= 1) container.classList.add("correct");
        else if (ratio > 0) container.classList.add("partial");
        else container.classList.add("incorrect");

        container.innerHTML = "";
        const pct = Math.round(ratio * 100);
        container.appendChild(el("strong", "", `Øvefeedback: ${pct}% point. `));
        const correctSpan = el("span");
        correctSpan.appendChild(document.createTextNode("Korrekt svar: "));
        appendFormattedText(correctSpan, formatCorrectAnswer(q));
        container.appendChild(correctSpan);
        if (q.explanation) {
            container.appendChild(
                elFormatted("div", "explanation", q.explanation),
            );
        }
    }

    function renderQuestion(q, state, onAnswerChange) {
        const total = state.questions.length;
        const isLast = state.currentIndex === total - 1;

        document.getElementById("q-progress").textContent =
            `Spørgsmål ${state.currentIndex + 1} / ${total}`;
        document.getElementById("q-category").textContent = getCategoryLabel(
            q.category,
        );
        document.getElementById("q-difficulty").textContent =
            DIFFICULTY_LABELS[q.difficulty] || q.difficulty;
        document.getElementById("q-title").textContent = q.title;

        const flagBtn = document.getElementById("btn-flag");
        const flagged = state.flagged.includes(q.id);
        flagBtn.classList.toggle("active", flagged);
        flagBtn.textContent = flagged ? "Markeret" : "Markér til gennemsyn";

        const body = document.getElementById("q-body");
        body.innerHTML = "";
        body.appendChild(elFormatted("p", "", q.text));

        const codeSection = renderCodeSection(q);
        if (codeSection) {
            body.appendChild(codeSection);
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
                label.appendChild(elFormatted("span", "", optText));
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
                label.appendChild(elFormatted("span", "", optText));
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
                    "Træk en svarmulighed fra puljen ind i hvert felt herunder. Hver mulighed kan kun bruges én gang.",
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
                        "Alle muligheder er placeret. Fjern en med × for at flytte den.",
                    ),
                );
            } else {
                remainingMatches.forEach((matchText) => {
                    const chip = elFormatted("div", "match-chip", matchText);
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
                row.appendChild(elFormatted("strong", "", promptText));

                const zone = el("div", "drop-zone");
                if (currentMap[promptText]) {
                    zone.classList.add("filled");
                    const placed = elFormatted(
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
                    zone.appendChild(el("span", "hint", "Slip her"));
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
                    onAnswerChange([...currentVals], { skipRerender: true });
                });
                wrap.appendChild(input);
                line.appendChild(wrap);
            });
            body.appendChild(line);
        } else if (q.type === "ordering") {
            const currentOrder =
                Array.isArray(ans) && ans.length === q.items.length
                    ? ans.slice()
                    : q.items.slice();

            const wrapper = el("div", "ordering-container");
            wrapper.appendChild(
                el(
                    "p",
                    "hint",
                    "Træk elementerne i den rigtige rækkefølge (øverst til nederst), eller brug pilene.",
                ),
            );

            const list = el("div", "ordering-list");
            let dragIdx = null;

            const moveItem = (fromIdx, toIdx) => {
                if (
                    fromIdx === toIdx ||
                    fromIdx < 0 ||
                    toIdx < 0 ||
                    fromIdx >= currentOrder.length ||
                    toIdx >= currentOrder.length
                ) {
                    return;
                }
                const updated = currentOrder.slice();
                const [moved] = updated.splice(fromIdx, 1);
                updated.splice(toIdx, 0, moved);
                onAnswerChange(updated);
            };

            currentOrder.forEach((itemText, idx) => {
                const row = el("div", "ordering-item");
                row.draggable = true;

                const handle = el("span", "ordering-handle", "☰");
                handle.setAttribute("aria-hidden", "true");

                const indexBadge = el(
                    "span",
                    "ordering-index",
                    String(idx + 1),
                );
                const textSpan = elFormatted("span", "ordering-text", itemText);

                const controls = el("div", "ordering-controls");
                const upBtn = el("button", "ordering-btn", "▲");
                upBtn.type = "button";
                upBtn.title = "Flyt op";
                upBtn.disabled = idx === 0;
                upBtn.addEventListener("click", (e) => {
                    e.stopPropagation();
                    moveItem(idx, idx - 1);
                });

                const downBtn = el("button", "ordering-btn", "▼");
                downBtn.type = "button";
                downBtn.title = "Flyt ned";
                downBtn.disabled = idx === currentOrder.length - 1;
                downBtn.addEventListener("click", (e) => {
                    e.stopPropagation();
                    moveItem(idx, idx + 1);
                });

                controls.appendChild(upBtn);
                controls.appendChild(downBtn);

                row.appendChild(handle);
                row.appendChild(indexBadge);
                row.appendChild(textSpan);
                row.appendChild(controls);

                row.addEventListener("dragstart", (e) => {
                    dragIdx = idx;
                    row.classList.add("is-dragging");
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", String(idx));
                });

                row.addEventListener("dragend", () => {
                    dragIdx = null;
                    row.classList.remove("is-dragging");
                    list.querySelectorAll(".drag-over").forEach((n) =>
                        n.classList.remove("drag-over"),
                    );
                });

                row.addEventListener("dragover", (e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    row.classList.add("drag-over");
                });

                row.addEventListener("dragleave", () => {
                    row.classList.remove("drag-over");
                });

                row.addEventListener("drop", (e) => {
                    e.preventDefault();
                    row.classList.remove("drag-over");
                    const from =
                        dragIdx !== null
                            ? dragIdx
                            : Number(e.dataTransfer.getData("text/plain"));
                    if (!Number.isNaN(from)) {
                        moveItem(from, idx);
                    }
                });

                list.appendChild(row);
            });

            wrapper.appendChild(list);
            body.appendChild(wrapper);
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
            nextBtn.textContent = "Afslut eksamen";
            nextBtn.classList.remove("btn-primary");
            nextBtn.classList.add("btn-danger");
        } else {
            nextBtn.textContent = "Næste";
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
        const isWeightedPrevExam =
            config && config.mode === "pa" && config.scoringMode === "weighted";
        const isPA = config && config.mode === "pa" && !isWeightedPrevExam;
        const heading = document.querySelector(
            "#view-review .review-header h2",
        );
        if (heading) {
            if (isWeightedPrevExam) {
                heading.textContent =
                    "Resultat og gennemgang — Tidligere eksamenssæt";
            } else if (isPA) {
                heading.textContent = `PA-resultat og gennemgang${config.paLabel ? ` (${config.paLabel})` : ""}`;
            } else {
                heading.textContent = "Eksamensresultat og gennemgang";
            }
        }

        const summary = document.getElementById("review-summary");
        summary.innerHTML = "";

        const addStat = (label, value, subtext) => {
            const card = el("div", "stat-card");
            card.appendChild(el("div", "stat-value", value));
            card.appendChild(el("div", "stat-label", label));
            if (subtext) {
                card.appendChild(el("div", "stat-subtext", subtext));
            }
            summary.appendChild(card);
        };

        if (isWeightedPrevExam) {
            addStat(
                "Rigtige svar",
                `${results.correctCount} / ${results.totalQuestions}`,
            );
            addStat("Procent", `${results.percentage}%`);
            addStat(
                "Vægtede point",
                `${results.earnedWeight} / ${results.totalWeight}`,
            );
        } else if (isPA) {
            addStat(
                "Rigtige svar",
                `${results.correctCount} / ${results.totalQuestions}`,
            );
            addStat("Procent", `${results.percentage}%`);
            addStat("PA-score", `${results.paPoints} / 5 point`);
        } else if (config && config.bonusEnabled && results.bonusPoints > 0) {
            const maxWithBonus = 100 + results.bonusPoints;
            addStat(
                "Rigtige svar",
                `${results.correctCount} / ${results.totalQuestions}`,
            );
            addStat(
                `Eksamensscore (${results.examScore} + ${results.bonusPoints} PA-bonus)`,
                `${results.finalTotal} / ${maxWithBonus}`,
            );
            addStat("7-trinskarakter", results.grade);
        } else {
            addStat(
                "Rigtige svar",
                `${results.correctCount} / ${results.totalQuestions}`,
            );
            addStat("Eksamensscore", `${results.examScore} / 100`);
            addStat("7-trinskarakter", results.grade);
        }

        const catDiv = document.getElementById("review-categories");
        catDiv.innerHTML = "";
        const table = el("table", "review-table");
        const thead = el("thead");
        thead.innerHTML =
            "<tr><th>Emne</th><th>Spørgsmål</th><th>Vægtet score</th><th>Præcision</th></tr>";
        table.appendChild(thead);
        const tbody = el("tbody");
        const sortedCategories = results.categories.slice().sort((a, b) => {
            const order =
                (COSExam.CONFIG && COSExam.CONFIG.CATEGORY_ORDER) || [];
            const rank = new Map(order.map((cat, idx) => [cat, idx]));
            const labelA = getCategoryLabel(a.category);
            const labelB = getCategoryLabel(b.category);
            const rankA = rank.has(labelA)
                ? rank.get(labelA)
                : Number.MAX_SAFE_INTEGER;
            const rankB = rank.has(labelB)
                ? rank.get(labelB)
                : Number.MAX_SAFE_INTEGER;
            if (rankA !== rankB) return rankA - rankB;
            return labelA.localeCompare(labelB, "da");
        });

        sortedCategories.forEach((c) => {
            const tr = el("tr");
            const pct =
                c.total > 0 ? Math.round((c.earned / c.total) * 100) : 0;
            tr.appendChild(el("td", "", getCategoryLabel(c.category)));
            tr.appendChild(el("td", "", String(c.count)));
            tr.appendChild(
                el(
                    "td",
                    "score-mono",
                    `${Math.round(c.earned * 100) / 100} / ${c.total}`,
                ),
            );
            const precisionTd = el("td");
            const barWrap = el("div", "precision-bar-wrap");
            const track = el("div", "precision-track");
            const fill = el("div", "precision-fill");
            fill.style.width = `${pct}%`;
            track.appendChild(fill);
            barWrap.appendChild(track);
            barWrap.appendChild(
                el("span", "precision-pct score-mono", `${pct}%`),
            );
            precisionTd.appendChild(barWrap);
            tr.appendChild(precisionTd);
            tbody.appendChild(tr);
        });
        table.appendChild(tbody);
        catDiv.appendChild(table);

        const controls = document.getElementById("review-controls");
        const list = document.getElementById("review-questions");

        const correctCount = results.details.filter((d) => d.ratio > 0).length;
        const incorrectCount = results.details.length - correctCount;

        const filterState = {
            status: "all",
            category: "all",
            expanded: new Set(),
        };

        const reviewCategories = sortCategories(
            Array.from(
                new Set(results.details.map((d) => d.question.category)),
            ),
        );

        function getVisibleItems() {
            return results.details
                .map((item, idx) => ({ item, idx }))
                .filter(({ item }) => {
                    if (filterState.status === "correct" && item.ratio <= 0)
                        return false;
                    if (filterState.status === "incorrect" && item.ratio > 0)
                        return false;
                    if (
                        filterState.category !== "all" &&
                        item.question.category !== filterState.category
                    )
                        return false;
                    return true;
                });
        }

        function renderReviewControls() {
            if (!controls) return;
            controls.innerHTML = "";

            const toolbar = el("div", "review-toolbar");
            const leftGroup = el("div", "review-toolbar-left");
            const chipGroup = el("div", "review-filter-chips");

            const filterDefs = [
                {
                    key: "all",
                    label: `Alle (${results.details.length})`,
                    icon: "list",
                    cls: "",
                },
                {
                    key: "correct",
                    label: `Kun rigtige (${correctCount})`,
                    icon: "check",
                    cls: "filter-chip-correct",
                },
                {
                    key: "incorrect",
                    label: `Kun forkerte (${incorrectCount})`,
                    icon: "cross",
                    cls: "filter-chip-incorrect",
                },
            ];

            filterDefs.forEach((f) => {
                const btn = el(
                    "button",
                    `filter-chip ${f.cls} ${filterState.status === f.key ? "active" : ""}`.trim(),
                );
                btn.type = "button";
                btn.appendChild(createIconSpan(f.icon));
                btn.appendChild(document.createTextNode(f.label));
                btn.addEventListener("click", () => {
                    filterState.status = f.key;
                    renderReviewControls();
                    renderReviewList();
                });
                chipGroup.appendChild(btn);
            });

            const divider = el("span", "toolbar-divider");
            divider.setAttribute("aria-hidden", "true");

            const select = document.createElement("select");
            select.id = "review-category-filter";
            select.className = "review-category-select";
            select.setAttribute("aria-label", "Filtrér efter emne");

            const allOpt = el("option", "", "Alle emner");
            allOpt.value = "all";
            select.appendChild(allOpt);
            reviewCategories.forEach((cat) => {
                const opt = el("option", "", getCategoryLabel(cat));
                opt.value = cat;
                select.appendChild(opt);
            });
            select.value = filterState.category;
            select.addEventListener("change", (e) => {
                filterState.category = e.target.value;
                renderReviewList();
            });

            leftGroup.appendChild(chipGroup);
            leftGroup.appendChild(divider);
            leftGroup.appendChild(select);

            const expandActions = el("div", "review-expand-actions");
            const btnExpandAll = el("button", "filter-chip", "+ Udvid alle");
            btnExpandAll.type = "button";
            btnExpandAll.addEventListener("click", () => {
                getVisibleItems().forEach(({ idx }) =>
                    filterState.expanded.add(idx),
                );
                renderReviewList();
            });

            const btnCollapseAll = el(
                "button",
                "filter-chip",
                "− Fold alle sammen",
            );
            btnCollapseAll.type = "button";
            btnCollapseAll.addEventListener("click", () => {
                filterState.expanded.clear();
                renderReviewList();
            });

            expandActions.appendChild(btnExpandAll);
            expandActions.appendChild(btnCollapseAll);

            toolbar.appendChild(leftGroup);
            toolbar.appendChild(expandActions);
            controls.appendChild(toolbar);
        }

        function renderReviewList() {
            list.innerHTML = "";
            const visible = getVisibleItems();

            if (visible.length === 0) {
                list.appendChild(
                    el(
                        "p",
                        "hint",
                        "Ingen spørgsmål matcher det valgte filter.",
                    ),
                );
                return;
            }

            visible.forEach(({ item, idx }) => {
                const q = item.question;
                const cls =
                    item.ratio >= 1
                        ? "correct"
                        : item.ratio > 0
                          ? "partial"
                          : "incorrect";
                const earnedRounded = Math.round(item.earned * 100) / 100;
                const isOpen = filterState.expanded.has(idx);

                const box = el(
                    "div",
                    `review-item ${cls}${isOpen ? " open" : ""}`,
                );

                const header = el("button", "review-item-header");
                header.type = "button";
                header.setAttribute("aria-expanded", String(isOpen));

                const titleRow = el("div", "review-item-title-row");
                titleRow.appendChild(el("span", "q-num-pill", `Q${idx + 1}`));
                titleRow.appendChild(el("span", "review-item-title", q.title));

                const scoreIcon =
                    cls === "incorrect"
                        ? "cross"
                        : cls === "partial"
                          ? "warning"
                          : "check";
                const scorePill = el("span", `review-pill review-pill-${cls}`);
                scorePill.appendChild(createIconSpan(scoreIcon));
                scorePill.appendChild(
                    document.createTextNode(
                        `${earnedRounded} / ${item.weight} point`,
                    ),
                );
                titleRow.appendChild(scorePill);

                titleRow.appendChild(
                    el(
                        "span",
                        "review-pill review-pill-category",
                        getCategoryLabel(q.category),
                    ),
                );

                header.appendChild(titleRow);
                header.appendChild(
                    createIconSpan("chevronDown", "review-chevron"),
                );

                const body = el(
                    "div",
                    `review-item-body${isOpen ? "" : " hidden"}`,
                );
                body.appendChild(
                    elFormatted("p", "review-question-text", q.text),
                );

                const codeSection = renderCodeSection(q);
                if (codeSection) {
                    body.appendChild(codeSection);
                }

                const answerBox = el("div", `review-answer-box ${cls}`);

                if (q.type === "drag_match") {
                    renderReviewMatchAnswer(answerBox, q, item.userAnswer, cls);
                } else {
                    const userRow = el("div", "review-answer-row");
                    userRow.appendChild(
                        createIconSpan(
                            cls === "incorrect" ? "cross" : "check",
                            "review-answer-icon",
                        ),
                    );
                    const userText = el("span");
                    userText.appendChild(el("strong", "", "Dit svar: "));
                    appendFormattedText(
                        userText,
                        formatUserAnswer(q, item.userAnswer),
                    );
                    userRow.appendChild(userText);

                    const correctRow = el("div", "review-answer-row");
                    const spacer = el("span", "review-answer-icon");
                    spacer.style.width = "13px";
                    correctRow.appendChild(spacer);
                    const correctText = el("span");
                    correctText.appendChild(el("strong", "", "Korrekt svar: "));
                    appendFormattedText(correctText, formatCorrectAnswer(q));
                    correctRow.appendChild(correctText);

                    answerBox.appendChild(userRow);
                    answerBox.appendChild(correctRow);
                }

                body.appendChild(answerBox);

                if (q.explanation) {
                    const exp = el("div", "explanation explanation-row");
                    exp.appendChild(createIconSpan("info", "explanation-icon"));
                    const expText = el("span");
                    expText.appendChild(el("strong", "", "Forklaring: "));
                    appendFormattedText(expText, q.explanation);
                    exp.appendChild(expText);
                    body.appendChild(exp);
                }

                header.addEventListener("click", () => {
                    const nowOpen = !filterState.expanded.has(idx);
                    if (nowOpen) filterState.expanded.add(idx);
                    else filterState.expanded.delete(idx);
                    box.classList.toggle("open", nowOpen);
                    body.classList.toggle("hidden", !nowOpen);
                    header.setAttribute("aria-expanded", String(nowOpen));
                });

                box.appendChild(header);
                box.appendChild(body);
                list.appendChild(box);
            });
        }

        renderReviewControls();
        renderReviewList();
    }

    function renderHandbookCategories(questions) {
        const select = document.getElementById("handbook-category");
        const categories = sortCategories(
            Array.from(new Set(questions.map((q) => q.category))),
        );
        select.innerHTML = "";
        const allOpt = el("option", "", "Alle emner");
        allOpt.value = "all";
        select.appendChild(allOpt);
        categories.forEach((cat) => {
            const opt = el("option", "", getCategoryLabel(cat));
            opt.value = cat;
            select.appendChild(opt);
        });
    }

    function renderHandbookList(
        questions,
        categoryFilter,
        searchQuery,
        options = {},
    ) {
        const difficultyFilter = options.difficulty || "all";
        const hideAnswers = Boolean(options.hideAnswers);
        const compact = Boolean(options.compact);

        const query = (searchQuery || "").trim().toLowerCase();
        const filtered = questions.filter((q) => {
            if (
                categoryFilter &&
                categoryFilter !== "all" &&
                q.category !== categoryFilter
            ) {
                return false;
            }
            if (
                difficultyFilter !== "all" &&
                q.difficulty !== difficultyFilter
            ) {
                return false;
            }
            if (!query) return true;
            const haystack = [
                q.id,
                q.title,
                q.category,
                getCategoryLabel(q.category),
                q.difficulty,
                q.type,
                q.text,
                getSearchableCodeText(q),
                q.explanation || "",
                formatCorrectAnswer(q),
            ]
                .join(" ")
                .toLowerCase();
            return haystack.includes(query);
        });

        document.getElementById("handbook-count").textContent =
            `Viser ${filtered.length} ud af ${questions.length} spørgsmål`;

        const list = document.getElementById("handbook-list");
        list.innerHTML = "";
        list.classList.toggle("is-compact", compact);

        if (filtered.length === 0) {
            const empty = el("div", "card");
            empty.appendChild(
                el(
                    "p",
                    "hint",
                    "Ingen spørgsmål matcher dit nuværende filter.",
                ),
            );
            list.appendChild(empty);
            return;
        }

        filtered.forEach((q, idx) => {
            const card = el("article", "card handbook-item");

            const meta = el("div", "question-meta");
            meta.appendChild(el("span", "badge badge-num", `#${idx + 1}`));
            meta.appendChild(
                el(
                    "span",
                    "badge badge-category",
                    getCategoryLabel(q.category),
                ),
            );
            meta.appendChild(
                el(
                    "span",
                    "badge badge-difficulty",
                    DIFFICULTY_LABELS[q.difficulty] || q.difficulty,
                ),
            );
            card.appendChild(meta);

            card.appendChild(el("h3", "", q.title));
            card.appendChild(elFormatted("p", "", q.text));

            const codeSection = renderCodeSection(q);
            if (codeSection) {
                card.appendChild(codeSection);
            }

            if (q.image) {
                const img = el("img", "q-image");
                img.src = q.image;
                img.alt = q.title;
                card.appendChild(img);
            }

            if (
                (q.type === "mcq" || q.type === "multi_select") &&
                Array.isArray(q.options)
            ) {
                const ul = el("ul", "handbook-options");
                q.options.forEach((optText, i) => {
                    const isCorrect =
                        q.type === "mcq"
                            ? i === q.correct_option
                            : Array.isArray(q.correct_options) &&
                              q.correct_options.includes(i);
                    const li = el("li");
                    li.appendChild(el("span", "handbook-option-dot"));

                    const textSpan = elFormatted("span", "", optText);
                    li.appendChild(textSpan);

                    if (isCorrect && !hideAnswers) {
                        li.classList.add("is-correct");
                        li.appendChild(createCheckIcon("regular"));
                    }
                    ul.appendChild(li);
                });
                card.appendChild(ul);
            }

            if (hideAnswers) {
                card.appendChild(
                    el(
                        "div",
                        "handbook-hidden-notice",
                        "Svar og forklaring er skjult.",
                    ),
                );
            } else {
                const answerBox = el("div", "handbook-answer");
                if (q.type === "drag_match") {
                    answerBox.appendChild(el("strong", "", "Svar:"));
                    const grid = el("div", "review-match-list");
                    q.prompts.forEach((promptText) => {
                        const correctVal = q.correct_mapping[promptText];
                        grid.appendChild(
                            elFormatted(
                                "div",
                                "review-match-prompt",
                                promptText,
                            ),
                        );
                        grid.appendChild(el("div", "review-match-arrow", "→"));
                        const valueCell = el("div", "review-match-value");
                        valueCell.appendChild(
                            elFormatted(
                                "span",
                                "match-result-chip is-correct",
                                correctVal,
                            ),
                        );
                        grid.appendChild(valueCell);
                    });
                    answerBox.appendChild(grid);
                } else {
                    answerBox.appendChild(el("strong", "", "Svar: "));
                    appendFormattedText(answerBox, formatCorrectAnswer(q));
                }
                card.appendChild(answerBox);

                if (q.explanation) {
                    const exp = el("div", "explanation explanation-row");
                    exp.appendChild(createIconSpan("info", "explanation-icon"));
                    const expText = el("span");
                    expText.appendChild(el("strong", "", "Forklaring: "));
                    appendFormattedText(expText, q.explanation);
                    exp.appendChild(expText);
                    card.appendChild(exp);
                }
            }

            list.appendChild(card);
        });
    }

    COSExam.render = {
        renderSetupFilters,
        renderQuestion,
        renderOverviewGrid,
        renderReview,
        renderFeedback,
        renderHandbookCategories,
        renderHandbookList,
    };
})(window);
