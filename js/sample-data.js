(function (global) {
    const COSExam = (global.COSExam = global.COSExam || {});

    COSExam.SAMPLE_QUESTIONS = [
        {
            id: "sample-1",
            title: "Two's Complement Range",
            category: "Bits & Logic",
            difficulty: "easy",
            weight: 1,
            type: "mcq",
            text: "What is the decimal range of an 8-bit signed integer using two's complement representation?",
            options: ["-127 to 127", "-128 to 127", "0 to 255", "-128 to 128"],
            correct_option: 1,
            explanation:
                "With n bits in two's complement, the range is -2^(n-1) to 2^(n-1) - 1, giving -128 to 127 for n=8.",
        },
        {
            id: "sample-2",
            title: "Python Mutable Types",
            category: "Python",
            difficulty: "medium",
            weight: 1,
            type: "multi_select",
            text: "Which of the following built-in Python data types are mutable?",
            options: ["list", "tuple", "dict", "str", "set"],
            correct_options: [0, 2, 4],
            explanation:
                "Lists, dictionaries, and sets can be modified in place. Tuples and strings are immutable.",
        },
        {
            id: "sample-3",
            title: "VOLE Registers & Units",
            category: "VOLE/Architecture",
            difficulty: "medium",
            weight: 2,
            type: "drag_match",
            text: "Match each CPU component to its primary role in the VOLE machine architecture.",
            prompts: [
                "Program Counter (PC)",
                "Instruction Register (IR)",
                "ALU",
            ],
            matches: [
                "Holds the address of the next instruction to fetch",
                "Holds the instruction currently being executed",
                "Performs arithmetic and logical operations",
            ],
            correct_mapping: {
                "Program Counter (PC)":
                    "Holds the address of the next instruction to fetch",
                "Instruction Register (IR)":
                    "Holds the instruction currently being executed",
                ALU: "Performs arithmetic and logical operations",
            },
            explanation:
                "PC tracks the next instruction address, IR stores the fetched instruction, and the ALU computes results.",
        },
        {
            id: "sample-4",
            title: "Binary to Hexadecimal",
            category: "Bits & Logic",
            difficulty: "easy",
            weight: 1,
            type: "fill_blank",
            text: "Convert the 8-bit binary number 10101111 to hexadecimal (no 0x prefix) and decimal.",
            boxes: ["Hex", "Decimal"],
            correct_values: ["AF", "175"],
            explanation:
                "1010 is A (10) and 1111 is F (15), so 10101111₂ = AF₁₆ = 10*16 + 15 = 175₁₀.",
        },
    ];
})(window);
