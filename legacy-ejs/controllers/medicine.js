const Medicine =
    require("../models/medicine");

const ExpressError =
    require("../utils/ExpressError");


// =====================================
// NORMALIZE MEDICINE NAME
// =====================================

function normalizeName(name) {

    return name
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "")
        .trim();

}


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
// HOME PAGE
// =====================================

module.exports.index = (req, res) => {

    res.render(
        "medicare/index.ejs",
        {
            medicines: [],
            search: "",
            original: null,
            alternatives: [],
            type: "original",
            shopRejected: req.query.shopRejected === "1"
        }
    );

};


// =====================================
// MEDICINE SUGGESTIONS
// =====================================

module.exports.suggestions =
    async (req, res) => {

        const query =
            req.query.q;


        // =================================
        // EMPTY QUERY
        // =================================

        if (
            !query ||
            !query.trim()
        ) {

            return res.json([]);

        }


        const searchQuery =
            query.trim();


        // =================================
        // FIND MATCHING MEDICINES
        // =================================

        const medicines =
            await Medicine.find({

                name: {

                    $regex:
                        escapeRegex(
                            searchQuery
                        ),

                    $options: "i"

                }

            })
            .select("name")
            .limit(20);


        // =================================
        // REMOVE DUPLICATES
        // =================================

        const uniqueMedicines = [];

        const addedNames =
            new Set();


        for (
            const medicine of medicines
        ) {

            const normalizedName =
                medicine.name
                    .toLowerCase()
                    .replace(/\s+/g, " ")
                    .trim();


            if (
                !addedNames.has(
                    normalizedName
                )
            ) {

                addedNames.add(
                    normalizedName
                );


                uniqueMedicines.push({
                    name:
                        medicine.name
                });

            }


            // =================================
            // MAXIMUM 8 SUGGESTIONS
            // =================================

            if (
                uniqueMedicines.length >= 8
            ) {

                break;

            }

        }


        // =================================
        // SEND RESPONSE
        // =================================

        return res.json(
            uniqueMedicines
        );

    };


// =====================================
// SEARCH MEDICINES
// =====================================

module.exports.search =
    async (req, res) => {

        const query =
            req.query.q;

        const type =
            req.query.type ||
            "original";


        // =================================
        // NO SEARCH
        // =================================

        if (
            !query ||
            !query.trim()
        ) {

            return res.render(
                "medicare/index.ejs",
                {
                    medicines: [],
                    search: "",
                    original: null,
                    alternatives: [],
                    type: "original"
                }
            );

        }


        const searchQuery =
            query.trim();

        const searchName =
            normalizeName(
                searchQuery
            );


        // =================================
        // FIND POSSIBLE MATCHES
        // =================================

        const possibleMatches =
            await Medicine.find({

                name: {

                    $regex:
                        escapeRegex(
                            searchQuery
                        ),

                    $options: "i"

                }

            })
            .limit(100);


        // =================================
        // FIND EXACT MATCH
        // =================================

        const exactMatches =
            possibleMatches.filter(
                (medicine) => {

                    const medicineName =
                        normalizeName(
                            medicine.name
                        );


                    // Exact normalized match

                    if (
                        medicineName ===
                        searchName
                    ) {

                        return true;

                    }


                    return false;

                }
            );


        // =================================
        // NO EXACT MATCH
        // SHOW SEARCH RESULTS
        // =================================

        if (
            exactMatches.length === 0
        ) {

            return res.render(
                "medicare/index.ejs",
                {
                    medicines:
                        possibleMatches.slice(
                            0,
                            15
                        ),

                    search:
                        searchQuery,

                    original:
                        null,

                    alternatives: [],

                    type:
                        type
                }
            );

        }


        // =================================
        // EXACT MEDICINE FOUND
        // =================================

        const medicine =
            exactMatches[0];


        // =================================
        // NO COMPOSITION
        // =================================

        if (
            !medicine.compositionKey
        ) {

            return res.render(
                "medicare/index.ejs",
                {
                    medicines: [],

                    search:
                        searchQuery,

                    original:
                        medicine,

                    alternatives: [],

                    type:
                        type
                }
            );

        }


        // =================================
        // FIND ALTERNATIVES
        // =================================

        let alternatives =
            await Medicine.find({

                compositionKey:
                    medicine.compositionKey,

                _id: {

                    $ne:
                        medicine._id

                },

                is_discontinued: {

                    $ne: "TRUE"

                }

            })
            .sort({

                price: 1

            })
            .limit(15);


        // =================================
        // ORIGINAL / ALTERNATIVE TYPE
        // =================================

        let original =
            medicine;


        // =================================
        // ORIGINAL
        // =================================

        if (
            type === "original"
        ) {

            alternatives = [];

        }


        // =================================
        // ALTERNATIVE
        // =================================

        if (
            type === "alternative"
        ) {

            original = null;

        }


        // =================================
        // RENDER PAGE
        // =================================

        return res.render(
            "medicare/index.ejs",
            {
                medicines: [],

                search:
                    searchQuery,

                original:
                    original,

                alternatives:
                    alternatives,

                type:
                    type
            }
        );

    };


// =====================================
// SHOW MEDICINE DETAILS
// =====================================

module.exports.show =
    async (req, res) => {

        const name =
            req.params.name;

        const type =
            req.query.type ||
            "original";


        // =================================
        // FIND MEDICINE
        // =================================

        const medicine =
            await Medicine.findOne({

                name: {

                    $regex:
                        new RegExp(
                            `^${escapeRegex(
                                name
                            )}$`,
                            "i"
                        )

                }

            });


        // =================================
        // MEDICINE NOT FOUND
        // =================================

        if (!medicine) {
            req.flash("error" , "Medicine not found!");
            return res.redirect("/medicare/medicines/search");
        }


        // =================================
        // RENDER MEDICINE DETAILS
        // =================================

        return res.render(
            "medicare/medicine.ejs",
            {
                original:
                    medicine,

                type:
                    type
            }
        );

    };