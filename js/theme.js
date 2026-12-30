(function (global) {
    const COSExam = (global.COSExam = global.COSExam || {});
    const THEME_KEY = "sdu_cos_theme";

    function applyTheme(isDark) {
        document.body.classList.toggle("dark-theme", isDark);
        const moonIcon = document.getElementById("moon-icon");
        const sunIcon = document.getElementById("sun-icon");
        if (moonIcon) moonIcon.style.display = isDark ? "none" : "block";
        if (sunIcon) sunIcon.style.display = isDark ? "block" : "none";
    }

    function initThemeToggle() {
        const themeBtn = document.getElementById("theme-toggle");
        const saved = localStorage.getItem(THEME_KEY);
        const prefersDark =
            window.matchMedia &&
            window.matchMedia("(prefers-color-scheme: dark)").matches;

        applyTheme(saved ? saved === "dark" : prefersDark);

        if (themeBtn) {
            themeBtn.addEventListener("click", () => {
                const isDark = !document.body.classList.contains("dark-theme");
                applyTheme(isDark);
                localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
            });
        }
    }

    COSExam.theme = { initThemeToggle, applyTheme };
})(window);
