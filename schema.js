const Joi = require("joi");
const MedicalShop = require("./models/medicalShop");

module.exports.medicalShopSchema = Joi.object({

    medicalShop: Joi.object({

        shopName: Joi.string()
            .trim()
            .min(5)
            .max(100)
            .pattern(/^[A-Za-z0-9 .,&'()-]+$/)
            .required()
            .messages({
                "string.pattern.base":
                    "Shop name contains invalid characters."
            }),


        ownerName: Joi.string()
            .trim()
            .min(3)
            .max(60)
            .pattern(/^[A-Za-z ]+$/)
            .required()
            .messages({
                "string.pattern.base":
                    "Owner name can contain only letters and spaces."
            }),


        phone: Joi.string()
            .trim()
            .pattern(/^[0-9]{10}$/)
            .required()
            .messages({
                "string.pattern.base":
                    "Phone number must be exactly 10 digits."
            }),


        email: Joi.string()
    .trim()
    .lowercase()
    .pattern(
        /^[A-Za-z0-9][A-Za-z0-9._%+-]*@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/
    )
    .required()
    .messages({
        "string.pattern.base":
            "Please enter a valid email address.",
        "any.required":
            "Email is required."
    }),


        address: Joi.string()
            .trim()
            .min(10)
            .max(200)
            .required(),


        city: Joi.string()
            .trim()
            .min(2)
            .max(50)
            .pattern(/^[A-Za-z ]+$/)
            .required()
            .messages({
                "string.pattern.base":
                    "City can contain only letters and spaces."
            }),


        licenseNumber: Joi.string()
            .trim()
            .uppercase()
            .min(5)
            .max(30)
            .pattern(/^[A-Z0-9]+([/-][A-Z0-9]+)*$/)
            .required()
            .messages({
                "string.pattern.base":
                    "License number can contain only letters, numbers, / or - and cannot start or end with a special character."
            }),


        password: Joi.string()
            .min(6)
            .max(50)
            .required()

    }).required()

});