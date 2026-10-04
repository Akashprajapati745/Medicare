const mongoose = require("mongoose");
const passportLocalMongoose = require("passport-local-mongoose").default;


const medicalShopSchema = new mongoose.Schema({

    shopName: {
        type: String,
        required: true
    },

    ownerName: {
        type: String,
        required: true
    },

    phone: {
        type: String,
        required: true
    },

    email: {
        type: String,
        required: true,
        unique: true
    },

    address: {
        type: String,
        required: true
    },

    city: {
        type: String,
        required: true
    },

    licenseNumber: {
        type: String,
        required: true,
        unique: true
    },

    status: {
        type: String,

        enum: [
            "pending",
            "approved",
            "rejected",
            "suspended"
        ],

        default: "pending"
    },

    // =====================================
    // FEATURES AVAILABLE AFTER APPROVAL
    // =====================================
    
    featuresAvailableAt: {
        type: Date,
        default: null
    },
    
    
    // =====================================
    // REJECTION DATE
    // =====================================
    
    rejectedAt: {
        type: Date,
        default: null
    },
    
    createAt:{
        type: Date,
        default: Date.now
    }

});


medicalShopSchema.plugin(
    passportLocalMongoose,
    {
        usernameField: "email"
    }
);


const MedicalShop =
    mongoose.model(
        "MedicalShop",
        medicalShopSchema
    );


module.exports = MedicalShop;