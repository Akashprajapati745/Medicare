const mongoose = require("mongoose");


// =====================================
// MEDICINE SCHEMA
// =====================================

const medicineSchema =
    new mongoose.Schema({

        medicineId: {
            type: String
        },


        name: {
            type: String,
            required: true,
            index: true
        },


        price: {
            type: Number
        },


        is_discontinued: {
            type: String
        },


        manufacturer_name: {
            type: String
        },


        type: {
            type: String
        },


        pack_size_label: {
            type: String
        },


        short_composition1: {
            type: String
        },


        short_composition2: {
            type: String
        },

        compositionKey: {
            type: String,
            index: true
        },


        salt_composition: {
            type: String
        },


        medicine_desc: {
            type: String
        },


        side_effects: {
            type: String
        },


        drug_interactions: {
            type: String
        }

    });


// =====================================
// MODEL
// =====================================

const Medicine = mongoose.model( "Medicine",medicineSchema);


module.exports = Medicine;