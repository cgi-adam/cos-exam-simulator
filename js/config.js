(function (global) {
    const COSExam = (global.COSExam = global.COSExam || {});

    COSExam.CONFIG = {
        STORAGE_KEY: "sdu_cos_exam_state_v1",
        DEFAULT_TIME_MINUTES: 90,
        EXTRA_TIME_MINUTES: 120,
        DEFAULT_COUNT_MIN: 24,
        DEFAULT_COUNT_MAX: 30,

        QUESTION_TYPES: [
            { value: "mcq", label: "Multiple Choice" },
            { value: "multi_select", label: "Multiple Select" },
            { value: "drag_match", label: "Drag to Match" },
            { value: "fill_blank", label: "Fill in the Blank" },
        ],

        // Danish 7-point grading scale (Total = normalized 0-100 exam score + 0-10 PA bonus)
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
