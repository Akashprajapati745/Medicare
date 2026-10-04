const fs = require("fs");
const path = require("path");
const passport = require("passport");

const User = require("../models/user");
const MedicalShop = require("../models/medicalShop");
const PrescriptionRequest =
    require("../models/prescription");
const PrescriptionResponse =
    require("../models/prescriptionResponse");

/*
 * MIGRATION NOTE (EJS -> React/JSON)
 * Business logic, queries and messages are the same as
 * legacy-ejs/controllers/users.js. Only the transport changed:
 *   res.render(view, locals)            -> res.json(locals)
 *   req.flash(..) + res.redirect(..)    -> res.status(..).json({ message, ... })
 */

const fail = (res, status, message) =>
    res.status(status).json({ success: false, message });


// =====================================
// SIGNUP
// =====================================

module.exports.signup = async (req, res) => {

    const {
        username,
        email,
        password
    } = req.body.user || {};

    if (
        typeof username !== "string" ||
        typeof email !== "string" ||
        typeof password !== "string" ||
        !username.trim() ||
        !email.trim() ||
        !password
    ) {
        return fail(res, 400, "Please fill in all fields.");
    }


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

        return fail(
            res,
            400,
            "Please enter a valid email address."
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

        return fail(
            res,
            409,
            "User with this email already exists."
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


    return res.status(201).json({
        success: true,
        message: "Welcome to MEDICARE!",
        redirect: "/medicare/user/login"
    });

};


// =====================================
// LOGIN
// (passport "user-local" strategy, same as before; failure is now JSON
//  instead of failureRedirect + failureFlash)
// =====================================

module.exports.authenticate = (req, res, next) => {

    passport.authenticate(
        "user-local",
        (err, user, info) => {

            if (err) {
                return next(err);
            }

            if (!user) {
                return fail(
                    res,
                    401,
                    (info && info.message) ||
                        "Invalid username or password."
                );
            }

            req.logIn(user, (loginErr) => {

                if (loginErr) {
                    return next(loginErr);
                }

                return module.exports.login(req, res);

            });

        }
    )(req, res, next);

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

            return res.json({
                success: true,
                suspended: true,
                redirect: "/medicare/user/suspended"
            });

        }

        return res.json({
            success: true,
            message: "Welcome back to MEDICARE!",
            redirect: "/medicare/user/dashboard"
        });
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


        res.json(
            {
                user,
                responses
            }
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

            return fail(
                res,
                400,
                "Please upload a prescription image."
            );

        }


        // ================================
        // CHECK CITY
        // ================================

        if (!city || !city.trim()) {

            return fail(
                res,
                400,
                "Please enter your city."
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
        // MESSAGE (was a flash message)
        // ================================

        const hasShops = medicalShops.length > 0;

        return res.status(201).json({

            success: true,

            prescriptionId:
                prescription._id,

            shopsNotified:
                medicalShops.length,

            // original flashed "success" when shops were found and
            // "error" when none were found; `level` keeps that distinction
            level:
                hasShops ? "success" : "error",

            message:
                hasShops
                    ? `Prescription sent to ${medicalShops.length} medical shop(s) in ${city.trim()}.`
                    : `No registered medical shops found in ${city.trim()}.`

        });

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

            return fail(
                res,
                404,
                "Prescription not found."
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


        res.json(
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


        res.json(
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

            return fail(
                res,
                404,
                "Prescription not found."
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


        return res.json({
            success: true,
            message: "Prescription deleted successfully."
        });
    };

// =====================================
// Suspended
// =====================================

module.exports.renderSuspended =
    async (req, res) => {

        return res.json({
            success: true,
            status: req.user.status
        });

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


            return res.json({
                success: true,
                message: "Logged out successfully!",
                redirect: "/medicare"
            });

        });

    };
