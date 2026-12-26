(function (global) {
    const COSExam = (global.COSExam = global.COSExam || {});

    COSExam.SAMPLE_QUESTIONS = [
        {
            id: "sample-1",
            title: "2's Complement-interval",
            category: "Bits & Logic",
            difficulty: "easy",
            weight: 1,
            type: "mcq",
            text: "Hvad er decimalintervallet for et 8-bit fortegnsbelagt heltal i 2's complement-repræsentation?",
            options: [
                "-127 til 127",
                "-128 til 127",
                "0 til 255",
                "-128 til 128",
            ],
            correct_option: 1,
            explanation:
                "Med n bits i 2's complement er intervallet -2^(n-1) til 2^(n-1) - 1, hvilket giver -128 til 127 for n=8.",
        },
        {
            id: "sample-2",
            title: "Mutable typer i Python",
            category: "Python",
            difficulty: "medium",
            weight: 1,
            type: "multi_select",
            text: "Hvilke af følgende indbyggede datatyper i Python er mutable (kan ændres in-place)?",
            options: ["list", "tuple", "dict", "str", "set"],
            correct_options: [0, 2, 4],
            explanation:
                "Lister, dictionaries og sets kan ændres in-place. Tuples og strings er immutable.",
        },
        {
            id: "sample-3",
            title: "VOLE-registre og enheder",
            category: "VOLE/Architecture",
            difficulty: "medium",
            weight: 2,
            type: "drag_match",
            text: "Match hver CPU-komponent til dens primære rolle i VOLE-maskinarkitekturen.",
            prompts: [
                "Program Counter (PC)",
                "Instruction Register (IR)",
                "ALU",
            ],
            matches: [
                "Indeholder adressen på næste instruktion, der skal hentes",
                "Indeholder den instruktion, der udføres i øjeblikket",
                "Udfører aritmetiske og logiske operationer",
            ],
            correct_mapping: {
                "Program Counter (PC)":
                    "Indeholder adressen på næste instruktion, der skal hentes",
                "Instruction Register (IR)":
                    "Indeholder den instruktion, der udføres i øjeblikket",
                ALU: "Udfører aritmetiske og logiske operationer",
            },
            explanation:
                "PC holder styr på næste instruktionsadresse, IR gemmer den hentede instruktion, og ALU beregner resultater.",
        },
        {
            id: "sample-4",
            title: "Binær til hexadecimal",
            category: "Bits & Logic",
            difficulty: "easy",
            weight: 1,
            type: "fill_blank",
            text: "Omregn det 8-bit binære tal 10101111 til hexadecimal (uden 0x-præfiks) og decimal.",
            boxes: ["Hex", "Decimal"],
            correct_values: ["AF", "175"],
            explanation:
                "1010 er A (10) og 1111 er F (15), så 10101111₂ = AF₁₆ = 10*16 + 15 = 175₁₀.",
        },
    ];
})(window);
