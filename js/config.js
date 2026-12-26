(function (global) {
    const COSExam = (global.COSExam = global.COSExam || {});

    COSExam.CONFIG = {
        STORAGE_KEY: "sdu_cos_exam_state_v1",
        DEFAULT_TIME_MINUTES: 90,
        EXTRA_TIME_MINUTES: 120,
        DEFAULT_COUNT_MIN: 24,
        DEFAULT_COUNT_MAX: 30,

        CATEGORY_ORDER: [
            "Bits & logik",
            "VOLE/Computerarkitektur",
            "Operativsystemer",
            "Netværk",
            "Algoritmer",
            "Python",
        ],

        CATEGORY_LABELS: {
            "Bits & Logic": "Bits & logik",
            "Bits & logik": "Bits & logik",
            "VOLE/Architecture": "VOLE/Computerarkitektur",
            "VOLE/Computerarkitektur": "VOLE/Computerarkitektur",
            OS: "Operativsystemer",
            Operativsystemer: "Operativsystemer",
            Networks: "Netværk",
            Netværk: "Netværk",
            Algorithms: "Algoritmer",
            Algoritmer: "Algoritmer",
            Python: "Python",
        },

        QUESTION_TYPES: [
            { value: "mcq", label: "Multiple choice" },
            { value: "multi_select", label: "Multiple select" },
            { value: "drag_match", label: "Træk og match" },
            { value: "fill_blank", label: "Udfyld felter" },
        ],

        // Dansk 7-trinsskala (Total = normaliseret 0-100 eksamensscore + 0-10 PA-bonus)
        GRADE_SCALE: [
            { min: 95, max: 110, grade: "12" },
            { min: 85, max: 94, grade: "10" },
            { min: 73, max: 84, grade: "7" },
            { min: 60, max: 72, grade: "4" },
            { min: 50, max: 59, grade: "02" },
            { min: 25, max: 49, grade: "00" },
            { min: 0, max: 24, grade: "-3" },
        ],
    };
})(window);
