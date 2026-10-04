const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");

const Medicine = require("../models/medicine");


// =====================================
// MONGODB URL
// =====================================

const MONGO_URL = "mongodb://127.0.0.1:27017/medicare";


// =====================================
// CSV FILE PATH
// =====================================

const CSV_PATH = path.join(__dirname,"updated_indian_medicine_data.csv" );


// =====================================
// STORE CSV DATA
// =====================================

const medicines = [];


// =====================================
// GET COMPLETE COMPOSITION
// =====================================

function getComposition(row) {

    const compositions = [];


    if (row.short_composition1) {

        compositions.push(
            row.short_composition1
        );

    }


    if (row.short_composition2) {

        compositions.push(
            row.short_composition2
        );

    }


    return compositions

        .join(" + ")

        .replace(/\s+/g, " ")

        .trim()

        .toLowerCase();

}


// =====================================
// IMPORT MEDICINES
// =====================================

async function importMedicines() {

    try {

        // =================================
        // CONNECT MONGODB
        // =================================

        await mongoose.connect(MONGO_URL);


        console.log("Connected to MongoDB");


        // =================================
        // READ CSV
        // =================================

        fs.createReadStream(CSV_PATH)

            .pipe(csv())

            .on("data",(row) => {

                    const compositionKey = getComposition(row);


                    medicines.push({

                        medicineId:
                            row.id,


                        name:
                            row.name,


                        price:
                            Number(row.price) || 0,


                        is_discontinued:

                            row.is_discontinued ||

                            row.Is_discontinued ||

                            "",


                        manufacturer_name:
                            row.manufacturer_name,


                        type:
                            row.type,


                        pack_size_label:
                            row.pack_size_label,


                        short_composition1:
                            row.short_composition1,


                        short_composition2:
                            row.short_composition2,


                        // =========================
                        // COMPLETE NORMALIZED
                        // COMPOSITION
                        // =========================

                        compositionKey:
                            compositionKey,


                        salt_composition:
                            row.salt_composition,


                        medicine_desc:
                            row.medicine_desc,


                        side_effects:
                            row.side_effects,


                        drug_interactions:
                            row.drug_interactions

                    });

                }
            )


            // =================================
            // CSV FINISHED
            // =================================

            .on(
                "end",
                async () => {

                    try {

                        console.log(`CSV loaded: ${medicines.length} medicines`);

                        // =============================
                        // REMOVE OLD DATA
                        // =============================

                        await Medicine.deleteMany({});


                        console.log("Old medicine data deleted");


                        // =============================
                        // INSERT MEDICINES
                        // =============================

                        await Medicine.insertMany(medicines);


                        console.log("Medicines imported successfully!");


                        // =============================
                        // CLOSE CONNECTION
                        // =============================

                        await mongoose.connection.close();


                        console.log("MongoDB connection closed");

                    }

                    catch (error) {

                        console.error("Database import error:",error);


                        await mongoose.connection.close();

                    }

                }
            )


            // =================================
            // CSV ERROR
            // =================================

            .on(
                "error",
                (error) => {

                    console.error("CSV read error:",error);
                }
            );

    }

    catch (error) {

        console.error("Import error:",error);

    }

}


// =====================================
// RUN IMPORT
// =====================================

importMedicines();