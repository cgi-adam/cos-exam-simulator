(function (global) {
    const COSExam = (global.COSExam = global.COSExam || {});

    function exportHandbookToPDF() {
        const originalTitle = document.title;
        const countEl = document.getElementById("handbook-count");
        const subtitle = document.getElementById("handbook-print-meta");

        // Opdatér print-metadata (vises kun i PDF'en)
        if (subtitle) {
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

            subtitle.textContent = `${countText} · Emne: ${catText} · Sværhedsgrad: ${diffText} · Eksporteret ${dateStr}`;
        }

        // Giver PDF'en et fornuftigt filnavn, når brugeren vælger "Gem som PDF"
        document.title = "SDU-COS-Spoergsmaalshaandbog";

        window.print();

        // Gendan sidetitlen bagefter
        setTimeout(() => {
            document.title = originalTitle;
        }, 200);
    }

    COSExam.pdf = { exportHandbookToPDF };
})(window);
