const mongoose = require("mongoose");

const passportLocalMongoose =
    require("passport-local-mongoose").default;


const userSchema = new mongoose.Schema({

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },


    status: {
        type: String,
        enum: [
            "active",
            "suspended"
        ],
        default: "active"
    },


    suspendedAt: {
        type: Date,
        default: null
    },


    reportedByMedicalShops: {
    type: [
        {
            medicalShop: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "MedicalShop"
            },

            reportedAt: {
                type: Date,
                default: Date.now
            }
        }
    ],
    default: []
},

});


userSchema.plugin(
    passportLocalMongoose,
    {
        usernameField: "username"
    }
);


const User =
    mongoose.model(
        "User",
        userSchema
    );


module.exports = User;