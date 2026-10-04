const passport = require("passport");

const MedicalShop = require("../models/medicalShop");
const User = require("../models/user")
const PrescriptionRequest = require("../models/prescription");

const PrescriptionResponse = require("../models/prescriptionResponse");

/*
 * MIGRATION NOTE (EJS -> React/JSON)
 * Business logic, queries and messages are the same as
 * legacy-ejs/controllers/medicalShop.js. Only the transport changed:
 *   res.render(view, locals)            -> res.json(locals)
 *   req.flash(..) + res.redirect(..)    -> res.status(..).json({ message, ... })
 *
 * SECURITY: the logged-in shop document contains passport-local-mongoose
 * `hash` and `salt`. Server-side EJS never sent those to the browser, but a
 * JSON API would, so `publicShop()` returns only the fields the old views used.
 */

const fail = (res, status, message, extra = {}) =>
    res.status(status).json({ success: false, message, ...extra });

const publicShop = (shop) => ({
    _id: shop._id,
    shopName: shop.shopName,
    ownerName: shop.ownerName,
    phone: shop.phone,
    email: shop.email,
    address: shop.address,
    city: shop.city,
    licenseNumber: shop.licenseNumber,
    status: shop.status,
    featuresAvailableAt: shop.featuresAvailableAt
});


module.exports.register = async (req, res) => {

    const {
        shopName,
        ownerName,
        phone,
        email,
        address,
        city,
        licenseNumber,
        password
    } = req.body.medicalShop;

    const existingShop = await MedicalShop.findOne({ email });

    if (existingShop) {
        return fail(res, 409, "Medical shop is already registered.");
    }

    const existingLicense = await MedicalShop.findOne({ licenseNumber });

    if (existingLicense) {
        return fail(res, 409, "License number is already registered.");
    }

    const shop = new MedicalShop({
        shopName,
        ownerName,
        phone,
        email,
        address,
        city,
        licenseNumber,
        ststus : "pending"
    });

    await MedicalShop.register(shop, password);

    await new Promise(
    (resolve, reject) => {

        req.login(
            shop,
            (err) => {

                if (err) {
                    return reject(err);
                }

                resolve();

            }
        );

    }
);
    req.session.medicalShopEmail = shop.email.toLowerCase();

    return res.status(201).json({
        success: true,
        message: "Registration submitted. Your medical license is pending verification.",
        redirect: "/medicare/medical-shop/dashboard"
    });
};

// =====================================
// LOGIN
// (passport "medical-shop-local" strategy, same as before; failure is now
//  JSON instead of failureRedirect + failureFlash)
// =====================================

module.exports.authenticate = (req, res, next) => {

    passport.authenticate(
        "medical-shop-local",
        (err, shop, info) => {

            if (err) {
                return next(err);
            }

            if (!shop) {
                return fail(
                    res,
                    401,
                    (info && info.message) ||
                        "Invalid email or password."
                );
            }

            req.logIn(shop, (loginErr) => {

                if (loginErr) {
                    return next(loginErr);
                }

                return module.exports.login(req, res);

            });

        }
    )(req, res, next);

};

module.exports.login = (req, res) => {

    req.session.medicalShopEmail = req.user.email.toLowerCase();

    return res.json({
        success: true,
        message: "Login successful!",
        redirect: "/medicare/medical-shop/dashboard"
    });
};

module.exports.logout = (req, res, next) => {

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



// =====================================
// MEDICAL SHOP DASHBOARD
// =====================================

module.exports.renderDashboard =
    async (req, res) => {

        const shop = req.user;


        // =================================
        // ALL PRESCRIPTION REQUESTS
        // FOR THIS MEDICAL SHOP
        // =================================

        let prescriptions =
            await PrescriptionRequest
                .find({
                    medicalShops: shop._id
                })
                .populate(
                    "user",
                    "username email"
                )
                .sort({
                    createdAt: -1
                });


        // Remove prescriptions whose user
        // no longer exists
        prescriptions =
            prescriptions.filter(
                prescription =>
                    prescription.user !== null
            );


        // =================================
        // FIND WHICH PRESCRIPTIONS
        // THIS SHOP HAS ALREADY ANSWERED
        // =================================

        const shopResponses =
            await PrescriptionResponse
                .find({
                    medicalShop: shop._id,
                    prescription: {
                        $in:
                            prescriptions.map(
                                prescription =>
                                    prescription._id
                            )
                    }
                })
                .select("prescription");


        // Create a Set of prescription IDs
        // already answered by this shop

        const respondedPrescriptionIds =
            new Set(
                shopResponses.map(
                    response =>
                        response.prescription.toString()
                )
            );


        // =================================
        // PENDING FOR THIS SHOP ONLY
        // =================================

        const pendingPrescriptions =
            prescriptions.filter(
                prescription =>
                    !respondedPrescriptionIds.has(
                        prescription._id.toString()
                    )
            );


        // =================================
        // RESPONSES SUBMITTED BY THIS SHOP
        // =================================

        const responses =
            await PrescriptionResponse
                .find({
                    medicalShop: shop._id
                })
                .populate(
                    "prescription",
                    "location createdAt"
                )
                .sort({
                    respondedAt: -1
                });


        // =================================
        // RESPONSE
        // =================================

        res.json(
            {
                shop: publicShop(shop),
                prescriptions,
                pendingPrescriptions,
                responses,
                isPending:
                    shop.status === "pending"
            }
        );

    };


// =====================================
// PRESCRIPTION REQUESTS
// =====================================

module.exports.renderPrescriptionRequests =
    async (req, res) => {

        const shop = req.user;


        // =================================
        // ALL REQUESTS FOR THIS SHOP
        // =================================

        let prescriptions =
            await PrescriptionRequest
                .find({
                    medicalShops: shop._id
                })
                .populate(
                    "user",
                    "username email"
                )
                .sort({
                    createdAt: -1
                });


        // Remove requests whose user
        // no longer exists
        prescriptions =
            prescriptions.filter(
                prescription =>
                    prescription.user !== null
            );


        // =================================
        // FIND RESPONSES OF THIS SHOP
        // =================================

        const shopResponses =
            await PrescriptionResponse
                .find({
                    medicalShop: shop._id,

                    prescription: {
                        $in:
                            prescriptions.map(
                                prescription =>
                                    prescription._id
                            )
                    }
                })
                .select("prescription");


        // =================================
        // CREATE SET OF RESPONDED REQUESTS
        // =================================

        const respondedPrescriptionIds =
            new Set(
                shopResponses.map(
                    response =>
                        response.prescription.toString()
                )
            );


        // =================================
        // ADD PER-SHOP STATUS
        // =================================

        prescriptions =
            prescriptions.map(
                prescription => ({

                    ...prescription.toObject(),

                    hasResponded:
                        respondedPrescriptionIds.has(
                            prescription._id.toString()
                        )

                })
            );


        // =================================
        // RESPONSE
        // =================================

        res.json(
            {
                prescriptions
            }
        );

    };

    // prescription request details
module.exports.renderPrescriptionRequest =
    async (req, res) => {

        const prescription =
            await PrescriptionRequest
                .findOne({
                    _id: req.params.id,
                    medicalShops: req.user._id
                })
                .populate(
                    "user",
                    "username email"
                );

        if (!prescription) {
            return fail(
                res,
                404,
                "Prescription request not found.",
                { redirect: "/medicare/medical-shop/prescriptions" }
            );
        }

        const existingResponse =
            await PrescriptionResponse.findOne({
                prescription:
                    prescription._id,

                medicalShop:
                    req.user._id
            });

        res.json(
            {
                prescription,
                existingResponse
            }
        );
    };

    // respond to prescription
module.exports.respondToPrescription =
    async (req, res) => {

        const prescription =
            await PrescriptionRequest
                .findOne({
                    _id: req.params.id,
                    medicalShops: req.user._id
                });

        if (!prescription) {
            return fail(
                res,
                404,
                "Prescription request not found.",
                { redirect: "/medicare/medical-shop/prescriptions" }
            );
        }


        const existingResponse =
            await PrescriptionResponse.findOne({
                prescription:
                    prescription._id,

                medicalShop:
                    req.user._id
            });

        if (existingResponse) {
            return fail(
                res,
                409,
                "You have already responded to this prescription."
            );
        }


        let medicines =
            req.body.medicines || [];


        if (!Array.isArray(medicines)) {
            medicines = [
                medicines
            ];
        }


        medicines = medicines
            .filter(
                medicine =>
                    medicine &&
                    typeof medicine.name === "string" &&
                    medicine.name.trim() !== ""
            )
            .map(
                medicine => ({
                    name:
                        medicine.name.trim(),

                    // the HTML form posted the strings "true" / "false";
                    // the React client sends the same strings (a real
                    // boolean true is accepted too)
                    available:
                        medicine.available ===
                        "true" ||
                        medicine.available === true
                })
            );


        if (medicines.length === 0) {
            return fail(
                res,
                400,
                "Please add at least one medicine."
            );
        }


        const response =
            new PrescriptionResponse({

                prescription:
                    prescription._id,

                medicalShop:
                    req.user._id,

                medicines,

                note:
                    typeof req.body.note === "string" && req.body.note
                        ? req.body.note.trim()
                        : ""

            });


        await response.save();


        return res.status(201).json({
            success: true,
            message: "Prescription response submitted successfully."
        });
    };

    // =====================================
// VERIFICATION STATUS
// =====================================

module.exports.verificationStatus =
    async (req, res) => {

        const email =
            req.session.medicalShopEmail;


        if (!email) {

            return res.json({
                status: "logged_out"
            });
        }


        const shop =
            await MedicalShop.findOne({
                email:
                    email
                        .trim()
                        .toLowerCase()
            }).select(
                "status featuresAvailableAt rejectedAt"
            );


        if (!shop) {

            return res.json({
                status: "deleted"
            });
        }


        return res.json({

            status:
                shop.status,

            featuresAvailableAt:
                shop.featuresAvailableAt,

            rejectedAt:
                shop.rejectedAt

        });

    };

    // =====================================
// COMPLETE REJECTION
// DELETE SHOP + LOGOUT
// =====================================

module.exports.completeRejection =
    async (req, res, next) => {

        const email =
            req.session.medicalShopEmail;


        if (!email) {

            return res.json({
                success: true,
                redirect:
                    "/medicare"
            });
        }


        const normalizedEmail =
            email
                .trim()
                .toLowerCase();


        // =================================
        // DELETE BY EMAIL
        // =================================

        await MedicalShop.deleteOne({
            email:
                normalizedEmail
        });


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
                        "/medicare?shopRejected=1"

                });

            }
        );

    };
   module.exports.reportUser =
    async (req, res) => {

        const prescription =
            await PrescriptionRequest
                .findById(req.params.id)
                .populate(
                    "user",
                    "_id username email status reportedByMedicalShops"
                );


        if (!prescription) {

            return fail(
                res,
                404,
                "Prescription not found.",
                { redirect: "/medicare/medical-shop/prescriptions" }
            );
        }


        const imageUrl =
            prescription.prescriptionImage;


        if (!imageUrl) {

            return fail(
                res,
                400,
                "Only prescription images can be reported."
            );
        }


        const user =
            prescription.user;


        if (!user) {

            return fail(res, 404, "User not found.");
        }


        const reportedByMedicalShops =
            user.reportedByMedicalShops || [];


        const alreadyReported =
            reportedByMedicalShops.some(
                report =>
                    report.medicalShop &&
                    report.medicalShop.toString() ===
                    req.user._id.toString()
            );


        if (alreadyReported) {

            return fail(
                res,
                409,
                "You have already reported this user."
            );
        }


        if (!user.reportedByMedicalShops) {
            user.reportedByMedicalShops = [];
        }


        user.reportedByMedicalShops.push({
            medicalShop: req.user._id,
            reportedAt: new Date()
        });


        const reportCount =
            user.reportedByMedicalShops.length;


        if (
            reportCount >= 5 &&
            user.status !== "suspended"
        ) {

            user.status = "suspended";

            user.suspendedAt = new Date();

        }


        await user.save();


        if (user.status === "suspended") {

            return res.json({
                success: true,
                suspended: true,
                reportCount,
                message: "This user has reached the report limit and has been suspended."
            });

        }


        return res.json({
            success: true,
            suspended: false,
            reportCount,
            message: `User reported successfully. Total reports: ${reportCount}/5`
        });

    };
    // =====================================
// RESPONSE HISTORY
// =====================================

module.exports.renderResponses =
    async (req, res) => {

        const shop = req.user;


        const responses =
            await PrescriptionResponse
                .find({
                    medicalShop: shop._id
                })
                .populate({
                    path: "prescription",
                    select:
                        "location createdAt user",
                    populate: {
                        path: "user",
                        select:
                            "username email"
                    }
                })
                .sort({
                    respondedAt: -1
                });


        res.json(
            {
                responses
            }
        );

    };
