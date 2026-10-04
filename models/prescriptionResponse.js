const mongoose = require("mongoose");

const prescriptionResponseSchema = new mongoose.Schema({

    prescription: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "PrescriptionRequest",
        required: true
    },

    medicalShop: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "MedicalShop",
        required: true
    },

    medicines: [

        {

            name: {
                type: String,
                required: true,
                trim: true
            },

            available: {
                type: Boolean,
                required: true
            }

        }

    ],

    note: {
        type: String,
        default: "",
        trim: true
    },

    respondedAt: {
        type: Date,
        default: Date.now
    }

});

const PrescriptionResponse =
    mongoose.model(
        "PrescriptionResponse",
        prescriptionResponseSchema
    );

module.exports = PrescriptionResponse;