(function (global) {
    const COSExam = (global.COSExam = global.COSExam || {});

    function getHandbookMetaText() {
        const countEl = document.getElementById("handbook-count");
        const categorySelect = document.getElementById("handbook-category");
        const diffSelect = document.getElementById("handbook-difficulty");
        const catText =
            categorySelect.options[categorySelect.selectedIndex]?.text ||
            "Alle emner";
        const diffText =
            diffSelect.options[diffSelect.selectedIndex]?.text ||
            "Alle niveauer";
        const countText = countEl ? countEl.textContent : "";
        const dateStr = new Date().toLocaleDateString("da-DK", {
            year: "numeric",
            month: "long",
            day: "numeric",
        });

        return `${countText} · Emne: ${catText} · Sværhedsgrad: ${diffText} · Eksporteret ${dateStr}`;
    }

    function getReviewMetaText() {
        const dateStr = new Date().toLocaleDateString("da-DK", {
            year: "numeric",
            month: "long",
            day: "numeric",
        });
        return `Eksporteret ${dateStr}`;
    }

    function exportHandbookToPDF() {
        const originalTitle = document.title;
        const subtitle = document.getElementById("handbook-print-meta");

        if (subtitle) {
            subtitle.textContent = getHandbookMetaText();
        }

        document.title = "SDU-COS-Spoergsmaalshaandbog";
        window.print();

        setTimeout(() => {
            document.title = originalTitle;
        }, 200);
    }

    function exportReviewToPDF() {
        const originalTitle = document.title;
        document.title = "SDU-COS-Eksamensresultat";
        window.print();

        setTimeout(() => {
            document.title = originalTitle;
        }, 200);
    }

    function imageElementToDataUrl(imgEl) {
        return new Promise((resolve) => {
            if (!imgEl || !imgEl.src) {
                resolve(null);
                return;
            }
            if (imgEl.src.startsWith("data:")) {
                resolve(imgEl.src);
                return;
            }

            try {
                if (imgEl.complete && imgEl.naturalWidth > 0) {
                    const canvas = document.createElement("canvas");
                    canvas.width = imgEl.naturalWidth;
                    canvas.height = imgEl.naturalHeight;
                    const ctx = canvas.getContext("2d");
                    ctx.drawImage(imgEl, 0, 0);
                    resolve(canvas.toDataURL("image/png"));
                    return;
                }
            } catch {
                // Falder tilbage på fetch herunder
            }

            fetch(imgEl.src)
                .then((res) => res.blob())
                .then((blob) => {
                    const reader = new FileReader();
                    reader.onloadend = () => resolve(String(reader.result));
                    reader.onerror = () => resolve(imgEl.getAttribute("src"));
                    reader.readAsDataURL(blob);
                })
                .catch(() => resolve(imgEl.getAttribute("src")));
        });
    }

    async function collectStylesCss() {
        // 1. Prøv at læse CSS direkte fra browserens indlæste stylesheets (virker på file://)
        try {
            let css = "";
            for (const sheet of Array.from(document.styleSheets)) {
                if (sheet.href && sheet.href.includes("styles.css")) {
                    const rules = sheet.cssRules || sheet.rules;
                    if (rules) {
                        for (const rule of Array.from(rules)) {
                            css += rule.cssText + "\n";
                        }
                        return css;
                    }
                }
            }
        } catch {
            // Falder tilbage på fetch hvis cssRules blokeres
        }

        // 2. Fallback til fetch (virker hvis siden køres over http/https)
        try {
            const link = document.querySelector(
                'link[rel="stylesheet"][href*="styles.css"]',
            );
            if (link) {
                const res = await fetch(link.href, { cache: "no-store" });
                if (res.ok) return await res.text();
            }
        } catch {
            // Ignorér hvis fetch blokeres
        }

        return "";
    }

    function downloadHtmlFile(filename, title, metaText, contentHtml, cssText) {
        const isDark = document.body.classList.contains("dark-theme");
        const html = `<!doctype html>
<html lang="da">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
    <style>
${cssText}
/* Ekstra standalone-justering */
.export-header {
    max-width: 1120px;
    margin: 1.5rem auto 1rem;
    padding: 0 1rem 0.85rem;
    border-bottom: 1px solid var(--border);
}
.export-header h1 {
    margin: 0 0 0.25rem;
    font-size: 1.5rem;
}
.export-header p {
    margin: 0;
    color: var(--muted);
    font-size: 0.9rem;
}
    </style>
</head>
<body class="${isDark ? "dark-theme" : ""}">
    <header class="export-header">
        <h1>${title}</h1>
        <p>${metaText}</p>
    </header>
    <main class="container" style="margin-top: 0;">
        ${contentHtml}
    </main>
</body>
</html>`;

        const blob = new Blob([html], { type: "text/html;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    async function exportHandbookToHTML() {
        const listEl = document.getElementById("handbook-list");
        if (!listEl) return;

        const clone = listEl.cloneNode(true);

        const liveImgs = Array.from(listEl.querySelectorAll("img"));
        const clonedImgs = Array.from(clone.querySelectorAll("img"));
        await Promise.all(
            liveImgs.map(async (liveImg, idx) => {
                const dataUrl = await imageElementToDataUrl(liveImg);
                if (dataUrl && clonedImgs[idx]) {
                    clonedImgs[idx].setAttribute("src", dataUrl);
                }
            }),
        );

        const cssText = await collectStylesCss();
        downloadHtmlFile(
            "SDU-COS-Spoergsmaalshaandbog.html",
            "SDU COS — Spørgsmålshåndbog",
            getHandbookMetaText(),
            clone.outerHTML,
            cssText,
        );
    }

    async function exportReviewToHTML() {
        const reviewEl = document.getElementById("view-review");
        if (!reviewEl) return;

        const clone = reviewEl.cloneNode(true);
        clone.classList.remove("hidden");

        // Fjern interaktive knapper og filtre i den eksporterede fil
        clone
            .querySelectorAll(".review-header-actions, #review-controls")
            .forEach((el) => el.remove());

        // Fold alle spørgsmål ud i den eksporterede HTML, så alt kan læses offline
        clone.querySelectorAll(".review-item").forEach((item) => {
            item.classList.add("open");
        });
        clone.querySelectorAll(".review-item-body").forEach((body) => {
            body.classList.remove("hidden");
        });
        clone.querySelectorAll(".review-chevron").forEach((chev) => {
            chev.remove();
        });

        const liveImgs = Array.from(reviewEl.querySelectorAll("img"));
        const clonedImgs = Array.from(clone.querySelectorAll("img"));
        await Promise.all(
            liveImgs.map(async (liveImg, idx) => {
                const dataUrl = await imageElementToDataUrl(liveImg);
                if (dataUrl && clonedImgs[idx]) {
                    clonedImgs[idx].setAttribute("src", dataUrl);
                }
            }),
        );

        const headingEl = reviewEl.querySelector(".review-header h2");
        const title = headingEl
            ? headingEl.textContent.trim()
            : "SDU COS — Eksamensresultat";

        const cssText = await collectStylesCss();
        downloadHtmlFile(
            "SDU-COS-Eksamensresultat.html",
            title,
            getReviewMetaText(),
            clone.innerHTML,
            cssText,
        );
    }

    COSExam.pdf = {
        exportHandbookToPDF,
        exportHandbookToHTML,
        exportReviewToPDF,
        exportReviewToHTML,
    };
})(window);
