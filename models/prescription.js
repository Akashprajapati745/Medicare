const mongoose = require("mongoose");

const prescriptionRequestSchema = new mongoose.Schema({

    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    prescriptionImage: {
        type: String,
        required: true
    },

    location: {

        city: {
            type: String,
            required: true,
            trim: true
        },

        latitude: {
            type: Number
        },

        longitude: {
            type: Number
        }

    },

    medicalShops: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MedicalShop"
        }
    ],

    status: {
        type: String,

        enum: [
            "pending",
            "responses_received",
            "completed"
        ],

        default: "pending"
    },

    createdAt: {
        type: Date,
        default: Date.now
    }

});

const PrescriptionRequest =
    mongoose.model(
        "PrescriptionRequest",
        prescriptionRequestSchema
    );

module.exports = PrescriptionRequest;