const ai = require("../utils/gemini");
const Medicine = require("../models/medicine");


// =====================================
// ESCAPE REGEX
// =====================================

function escapeRegex(text) {

    return text.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
    );

}


// =====================================
// ASK AI ABOUT MEDICINE
// =====================================

module.exports.askMedicineAI =
    async (req, res) => {

        try {

            const medicineName =
                req.params.name;


            // =====================================
            // FIND MEDICINE
            // =====================================

            const medicine =
                await Medicine.findOne({

                    name: {

                        $regex:
                            new RegExp(
                                `^${escapeRegex(
                                    medicineName
                                )}$`,
                                "i"
                            )

                    }

                });


            // =====================================
            // MEDICINE NOT FOUND
            // =====================================

            if (!medicine) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Medicine not found."

                });

            }


            // =====================================
            // FIND ALTERNATIVES
            // SAME COMPOSITION
            // =====================================

            let alternatives = [];


            if (
                medicine.compositionKey
            ) {

                alternatives =
                    await Medicine.find({

                        compositionKey:
                            medicine.compositionKey,

                        _id: {

                            $ne:
                                medicine._id

                        },

                        is_discontinued: {

                            $ne:
                                "TRUE"

                        }

                    })

                    .sort({

                        price: 1

                    })

                    .limit(5)

                    .select(
                        "name manufacturer_name price"
                    );

            }


            // =====================================
            // ALTERNATIVE TEXT
            // =====================================

            const alternativeText =

                alternatives.length > 0

                    ?

                    alternatives
                        .map(
                            (item, index) =>

                                `${index + 1}. ${item.name} | Manufacturer: ${item.manufacturer_name || "N/A"} | Price: ${item.price ?? "N/A"}`
                        )
                        .join("\n")

                    :

                    "No alternatives found in the MEDICARE database.";


            // =====================================
            // COMPOSITION
            // =====================================

            let composition =

                medicine.short_composition1
                    || "";


            if (
                medicine.short_composition2
            ) {

                if (composition) {

                    composition +=
                        " + ";

                }

                composition +=
                    medicine.short_composition2;

            }


            if (!composition) {

                composition =
                    "Information not available.";

            }


            // =====================================
            // GEMINI PROMPT
            // =====================================

            const prompt = `

You are the AI Medicine Assistant
for the MEDICARE website.

Explain the medicine using the
database information provided below.

IMPORTANT RULES:

- Do not diagnose diseases.
- Do not prescribe medicines.
- Do not give dosage instructions.
- Do not tell the user to start or stop
  a medicine.
- Do not invent missing information.
- Clearly say when information is
  unavailable.
- For personal medical advice,
  recommend consulting a qualified
  doctor or pharmacist.

MEDICINE INFORMATION

Name:
${medicine.name || "N/A"}

Manufacturer:
${medicine.manufacturer_name || "N/A"}

Composition:
${composition}

Description:
${medicine.medicine_desc || "Information not available."}

Side Effects:
${medicine.side_effects || "Information not available."}


ALTERNATIVES FROM MEDICARE DATABASE

${alternativeText}


Give the answer in exactly this structure:

1. What is this medicine?
2. Composition
3. Common purpose
4. Possible side effects
5. Alternatives available in MEDICARE
6. Important note

Keep the explanation simple and easy
to understand.

Do not add dosage instructions.
`;


            // =====================================
            // CALL GEMINI
            // =====================================

            const response =
                await ai.models.generateContent({

                    model:
                        "gemini-3.5-flash-lite",

                    contents:
                        prompt

                });


            // =====================================
            // SEND RESPONSE
            // =====================================

            return res.json({

                success: true,

                medicine:
                    medicine.name,

                answer:
                    response.text

            });

        }


        catch (error) {

            console.error(
                "Gemini medicine AI error:",
                error
            );


            return res.status(500).json({

                success: false,

                message:
                    "Unable to get AI information right now."

            });

        }

    };