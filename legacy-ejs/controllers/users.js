const fs = require("fs");
const path = require("path");

const User = require("../models/user");
const MedicalShop = require("../models/medicalShop");
const PrescriptionRequest =
    require("../models/prescription");
const PrescriptionResponse =
    require("../models/prescriptionResponse");

// =====================================
// SIGNUP FORM
// =====================================

module.exports.renderSignupForm = (req, res) => {

    res.render("user/signup.ejs");

};



// =====================================
// SIGNUP
// =====================================

module.exports.signup = async (req, res) => {

    const {
        username,
        email,
        password
    } = req.body.user;


    // =====================================
    // NORMALIZE EMAIL
    // =====================================

    const normalizedEmail =
        email.trim().toLowerCase();


    // =====================================
    // VALIDATE EMAIL
    // =====================================

    const emailPattern =
        /^[A-Za-z0-9][A-Za-z0-9._%+-]*@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;


    if (!emailPattern.test(normalizedEmail)) {

        req.flash(
            "error",
            "Please enter a valid email address."
        );

        return res.redirect(
            "/medicare/user/signup"
        );
    }


    // =====================================
    // CHECK EXISTING USER
    // =====================================

    const existingUser =
        await User.findOne({
            email: normalizedEmail
        });


    if (existingUser) {

        req.flash(
            "error",
            "User with this email already exists."
        );

        return res.redirect(
            "/medicare/user/signup"
        );

    }


    // =====================================
    // CREATE USER
    // =====================================

    const user =
        new User({
            username,
            email: normalizedEmail
        });


    await User.register(
        user,
        password
    );


    req.flash(
        "success",
        "Welcome to MEDICARE!"
    );


    return res.redirect(
        "/medicare/user/login"
    );

};



// =====================================
// LOGIN FORM
// =====================================

module.exports.renderLoginForm = (req, res) => {

    res.render("user/login.ejs");

};



// =====================================
// LOGIN SUCCESS
// =====================================

module.exports.login =
    (req, res) => {

        // Check suspended user
        if (
            req.user.status ===
            "suspended"
        ) {

            return res.redirect(
                "/medicare/user/suspended"
            );

        }


        req.flash(
            "success",
            "Welcome back to MEDICARE!"
        );

        return res.redirect(
            "/medicare/user/dashboard"
        );
    };


// dashboard
module.exports.renderDashboard =
    async (req, res) => {

        const responses =
            await PrescriptionResponse
                .find({
                    prescription: {
                        $in:
                            await PrescriptionRequest
                                .find({
                                    user: req.user._id
                                })
                                .distinct("_id")
                    }
                })
                .populate(
                    "medicalShop",
                    "shopName city address"
                )
                .populate(
                    "prescription",
                    "location createdAt"
                )
                .sort({
                    respondedAt: -1
                });


        const user = {
            username: req.user.username,
            email: req.user.email
        };


        res.render(
            "user/dashboard.ejs",
            {
                user,
                responses
            }
        );

    };


// =====================================
// UPLOAD PRESCRIPTION PAGE
// =====================================

module.exports.renderUploadPrescriptions =
    (req, res) => {

        res.render(
            "user/uploadPrescription.ejs"
        );

    };



// =====================================
// UPLOAD PRESCRIPTION
// =====================================

module.exports.uploadPrescription =
    async (req, res) => {

        const {
            city,
            latitude,
            longitude
        } = req.body;


        // ================================
        // CHECK IMAGE
        // ================================

        if (!req.file) {

            req.flash(
                "error",
                "Please upload a prescription image."
            );

            return res.redirect(
                "/medicare/user/prescription/new"
            );

        }


        // ================================
        // CHECK CITY
        // ================================

        if (!city || !city.trim()) {

            req.flash(
                "error",
                "Please enter your city."
            );

            return res.redirect(
                "/medicare/user/prescription/new"
            );

        }


        // ================================
        // FIND MEDICAL SHOPS
        // IN SAME CITY
        // ================================

        const medicalShops =
            await MedicalShop.find({

                city: {
                    $regex:
                        `^${city.trim()}$`,
                    $options: "i"
                },

                status: "approved"

            }).select("_id");


        // ================================
        // CREATE PRESCRIPTION REQUEST
        // ================================

        const prescription =
            new PrescriptionRequest({

                user:
                    req.user._id,

                prescriptionImage:
                        req.file.path,

                location: {

                    city:
                        city.trim(),

                    latitude:
                        latitude
                            ? Number(latitude)
                            : undefined,

                    longitude:
                        longitude
                            ? Number(longitude)
                            : undefined

                },

                medicalShops:
                    medicalShops.map(
                        shop =>
                            shop._id
                    ),

                status:
                    "pending"

            });


        await prescription.save();


        // ================================
        // FLASH MESSAGE
        // ================================

        if (medicalShops.length > 0) {

            req.flash(
                "success",
                `Prescription sent to ${medicalShops.length} medical shop(s) in ${city.trim()}.`
            );

        } else {

            req.flash(
                "error",
                `No registered medical shops found in ${city.trim()}.`
            );

        }


        // ================================
        // PRESCRIPTION DETAILS
        // ================================

        return res.redirect(
            `/medicare/user/prescriptions/${prescription._id}`
        );

    };

// =====================================
// PRESCRIPTION DETAILS
// =====================================

module.exports.renderPrescriptionDetails =
    async (req, res) => {

        const prescription =
            await PrescriptionRequest
                .findOne({

                    _id:
                        req.params.id,

                    user:
                        req.user._id

                });


        if (!prescription) {

            req.flash(
                "error",
                "Prescription not found."
            );

            return res.redirect(
                "/medicare/user/prescriptions"
            );

        }


        // ================================
        // FIND SHOP RESPONSES
        // ================================

        const responses =
            await PrescriptionResponse
                .find({

                    prescription:
                        prescription._id

                })
                .populate(
                    "medicalShop",
                    "shopName ownerName city address phone"
                );


        res.render(
            "user/prescriptionDetails.ejs",
            {
                prescription,
                responses
            }
        );

    };

// =====================================
// MY PRESCRIPTIONS
// =====================================

module.exports.renderPrescriptions =
    async (req, res) => {

        const prescriptions =
            await PrescriptionRequest
                .find({
                    user: req.user._id
                })
                .populate(
                    "medicalShops",
                    "shopName city"
                )
                .sort({
                    createdAt: -1
                });


        // =================================
        // GET ALL RESPONSES
        // =================================

        const prescriptionIds =
            prescriptions.map(
                prescription =>
                    prescription._id
            );


        const responses =
            await PrescriptionResponse
                .find({
                    prescription: {
                        $in: prescriptionIds
                    }
                })
                .select(
                    "prescription medicalShop"
                );


        // =================================
        // PREPARE DATA FOR VIEW
        // =================================

        const prescriptionData =
            prescriptions.map(
                prescription => {

                    const relatedResponses =
                        responses.filter(
                            response =>
                                response.prescription
                                    .toString() ===
                                prescription._id
                                    .toString()
                        );


                    return {

                        ...prescription.toObject(),

                        totalShops:
                            prescription.medicalShops
                                ? prescription.medicalShops.length
                                : 0,

                        responseCount:
                            relatedResponses.length,

                        respondedShopIds:
                            relatedResponses.map(
                                response =>
                                    response.medicalShop
                                        .toString()
                            )

                    };

                }
            );


        res.render(
            "user/prescriptions.ejs",
            {
                prescriptions:
                    prescriptionData
            }
        );

    };

// delete prescription
module.exports.deletePrescription =
    async (req, res) => {

        const prescription =
            await PrescriptionRequest.findOne({
                _id: req.params.id,
                user: req.user._id
            });

        if (!prescription) {
            req.flash(
                "error",
                "Prescription not found."
            );

            return res.redirect(
                "/medicare/user/prescriptions"
            );
        }


        // delete uploaded image
        if (prescription.prescriptionImage) {

            const imagePath =
                path.join(
                    __dirname,
                    "..",
                    "public",
                    prescription.prescriptionImage
                        .replace(/^\/+/, "")
                );

            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }


        // delete all shop responses
        await PrescriptionResponse.deleteMany({
            prescription:
                prescription._id
        });


        // delete prescription request
        await PrescriptionRequest.deleteOne({
            _id:
                prescription._id
        });


        req.flash(
            "success",
            "Prescription deleted successfully."
        );


        return res.redirect(
            "/medicare/user/prescriptions"
        );
    };

// =====================================
// Suspended
// =====================================

    module.exports.renderSuspended =
    async (req, res) => {

        return res.render(
            "user/suspended.ejs"
        );

    };

    module.exports.completeSuspension =
    async (req, res, next) => {

        try {

            const email =
                req.user.email
                    .trim()
                    .toLowerCase();


            const userId =
                req.user._id;


            // =================================
            // FIND USER'S PRESCRIPTIONS
            // =================================

            const prescriptions =
                await PrescriptionRequest.find(
                    {
                        user: userId
                    }
                ).select("_id");


            const prescriptionIds =
                prescriptions.map(
                    prescription =>
                        prescription._id
                );


            // =================================
            // DELETE RESPONSES
            // =================================

            if (
                prescriptionIds.length > 0
            ) {

                await PrescriptionResponse.deleteMany(
                    {
                        prescription: {
                            $in: prescriptionIds
                        }
                    }
                );

            }


            // =================================
            // DELETE PRESCRIPTIONS
            // =================================

            await PrescriptionRequest.deleteMany(
                {
                    user: userId
                }
            );


            // =================================
            // DELETE USER BY EMAIL
            // =================================

            await User.deleteOne(
                {
                    email: email
                }
            );


            // =================================
            // LOGOUT
            // =================================

            req.logout(
                (err) => {

                    if (err) {
                        return next(err);
                    }


                    return res.json({

                        success: true,

                        redirect:
                            "/medicare"

                    });

                }
            );


        } catch (err) {

            next(err);

        }

    };

// =====================================
// LOGOUT
// =====================================

module.exports.logout =
    (req, res, next) => {

        req.logout((err) => {

            if (err) {
                return next(err);
            }


            req.flash(
                "success",
                "Logged out successfully!"
            );


            return res.redirect(
                "/medicare"
            );

        });

    };