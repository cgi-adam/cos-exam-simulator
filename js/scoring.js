(function (global) {
    const COSExam = (global.COSExam = global.COSExam || {});

    function gradeQuestion(question, userAnswer) {
        if (userAnswer === undefined || userAnswer === null) return 0;

        if (question.type === "mcq") {
            return userAnswer === question.correct_option ? 1 : 0;
        }

        if (question.type === "multi_select") {
            if (!Array.isArray(userAnswer)) return 0;
            const correctSet = new Set(question.correct_options);
            let correctSelected = 0;
            let wrongSelected = 0;
            userAnswer.forEach((idx) => {
                if (correctSet.has(idx)) correctSelected++;
                else wrongSelected++;
            });
            const totalCorrect = correctSet.size || 1;
            return Math.max(
                0,
                (correctSelected - wrongSelected) / totalCorrect,
            );
        }

        if (question.type === "drag_match") {
            if (typeof userAnswer !== "object") return 0;
            const prompts = question.prompts || [];
            if (prompts.length === 0) return 0;
            let correctPairs = 0;
            prompts.forEach((p) => {
                if (userAnswer[p] === question.correct_mapping[p])
                    correctPairs++;
            });
            return correctPairs / prompts.length;
        }

        if (question.type === "fill_blank") {
            if (!Array.isArray(userAnswer)) return 0;
            const expected = question.correct_values || [];
            if (expected.length === 0) return 0;
            let correctBoxes = 0;
            expected.forEach((val, idx) => {
                const given = (userAnswer[idx] || "").trim().toLowerCase();
                if (given === String(val).trim().toLowerCase()) correctBoxes++;
            });
            return correctBoxes / expected.length;
        }

        if (question.type === "ordering") {
            if (!Array.isArray(userAnswer)) return 0;
            const expected = question.correct_order || [];
            if (expected.length === 0) return 0;
            let correctPositions = 0;
            expected.forEach((val, idx) => {
                if (userAnswer[idx] === val) correctPositions++;
            });
            return correctPositions / expected.length;
        }

        return 0;
    }

    function lookupGrade(totalScore) {
        const rounded = Math.round(totalScore);
        const scale = COSExam.CONFIG.GRADE_SCALE;
        for (const row of scale) {
            if (rounded >= row.min && rounded <= row.max) return row.grade;
        }
        return rounded > 110 ? "12" : "-3";
    }

    function evaluateExam(questions, answers, bonusPoints) {
        let totalWeight = 0;
        let earnedWeight = 0;
        let correctSum = 0;
        const categoryStats = {};
        const details = [];

        questions.forEach((q) => {
            const w = q.weight || 1;
            const ratio = gradeQuestion(q, answers[q.id]);
            const earned = ratio * w;

            totalWeight += w;
            earnedWeight += earned;
            correctSum += ratio;

            if (!categoryStats[q.category]) {
                categoryStats[q.category] = {
                    category: q.category,
                    earned: 0,
                    total: 0,
                    count: 0,
                };
            }
            categoryStats[q.category].earned += earned;
            categoryStats[q.category].total += w;
            categoryStats[q.category].count += 1;

            details.push({
                question: q,
                userAnswer: answers[q.id],
                ratio,
                earned,
                weight: w,
            });
        });

        const totalQuestions = questions.length;
        const correctCount = Math.round(correctSum * 100) / 100;
        const percentage =
            totalWeight > 0
                ? Math.round((earnedWeight / totalWeight) * 100)
                : 0;
        const examScore =
            totalWeight > 0
                ? Math.round((earnedWeight / totalWeight) * 1000) / 10
                : 0;
        const bonus = Math.max(0, Math.min(10, Number(bonusPoints) || 0));
        const finalTotal = Math.round((examScore + bonus) * 10) / 10;
        const grade = lookupGrade(finalTotal);

        return {
            correctCount,
            totalQuestions,
            percentage,
            examScore,
            bonusPoints: bonus,
            finalTotal,
            grade,
            earnedWeight: Math.round(earnedWeight * 100) / 100,
            totalWeight,
            categories: Object.values(categoryStats),
            details,
        };
    }

    function lookupPAScore(correctCount) {
        const rounded = Math.max(0, Math.min(15, Math.round(correctCount)));
        const scale = COSExam.CONFIG.PA_SCORE_SCALE;
        for (const row of scale) {
            if (rounded >= row.min && rounded <= row.max) return row.points;
        }
        return 0;
    }

    function evaluatePA(questions, answers) {
        let correctSum = 0;
        const categoryStats = {};
        const details = [];

        questions.forEach((q) => {
            const ratio = gradeQuestion(q, answers[q.id]);
            correctSum += ratio;

            if (!categoryStats[q.category]) {
                categoryStats[q.category] = {
                    category: q.category,
                    earned: 0,
                    total: 0,
                    count: 0,
                };
            }
            categoryStats[q.category].earned += ratio;
            categoryStats[q.category].total += 1;
            categoryStats[q.category].count += 1;

            details.push({
                question: q,
                userAnswer: answers[q.id],
                ratio,
                earned: ratio,
                weight: 1,
            });
        });

        const totalQuestions = questions.length;
        const correctCount = Math.round(correctSum * 100) / 100;
        const percentage =
            totalQuestions > 0
                ? Math.round((correctCount / totalQuestions) * 100)
                : 0;
        const paPoints = lookupPAScore(correctCount);

        return {
            correctCount,
            totalQuestions,
            percentage,
            paPoints,
            categories: Object.values(categoryStats),
            details,
        };
    }

    COSExam.scoring = {
        gradeQuestion,
        lookupGrade,
        evaluateExam,
        lookupPAScore,
        evaluatePA,
    };
})(window);
