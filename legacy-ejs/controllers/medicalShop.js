const MedicalShop = require("../models/medicalShop");

module.exports.renderRegisterForm = (req, res) => {
    res.render("medicalShop/register.ejs");
};

const User = require("../models/user")
const PrescriptionRequest = require("../models/prescription");

const PrescriptionResponse = require("../models/prescriptionResponse");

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
        req.flash(
            "error",
            "Medical shop is already registered."
        );

        return res.redirect(
            "/medicare/medical-shop/register"
        );
    }

    const existingLicense = await MedicalShop.findOne({ licenseNumber });

    if (existingLicense) {

        req.flash("error","License number is already registered.");

        return res.redirect("/medicare/medical-shop/register");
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

    req.flash("success","Registration submitted. Your medical license is pending verification.");

    return res.redirect("/medicare/medical-shop/dashboard");
};  

module.exports.renderLoginForm = (req, res) => {
    res.render("medicalShop/login.ejs");
};

module.exports.login = (req, res) => {

    req.session.medicalShopEmail = req.user.email.toLowerCase();

    req.flash(
        "success",
        "Login successful!"
    );

    return res.redirect(
        "/medicare/medical-shop/dashboard"
    );
};

module.exports.logout = (req, res, next) => {

    req.logout((err) => {

        if (err) {
            return next(err);
        }

        req.flash(
            "success",
            "Logged out successfully!"
        );

        return res.redirect("/medicare");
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
        // RENDER DASHBOARD
        // =================================

        res.render(
            "medicalShop/dashboard.ejs",
            {
                shop,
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
        // RENDER
        // =================================

        res.render(
            "medicalShop/prescriptionRequests.ejs",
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
            req.flash(
                "error",
                "Prescription request not found."
            );

            return res.redirect(
                "/medicare/medical-shop/prescriptions"
            );
        }

        const existingResponse =
            await PrescriptionResponse.findOne({
                prescription:
                    prescription._id,

                medicalShop:
                    req.user._id
            });

        res.render(
            "medicalShop/prescriptionRequest.ejs",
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
            req.flash(
                "error",
                "Prescription request not found."
            );

            return res.redirect(
                "/medicare/medical-shop/prescriptions"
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
            req.flash(
                "error",
                "You have already responded to this prescription."
            );

            return res.redirect(
                `/medicare/medical-shop/prescriptions/${prescription._id}`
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
                    medicine.name &&
                    medicine.name.trim() !== ""
            )
            .map(
                medicine => ({
                    name:
                        medicine.name.trim(),

                    available:
                        medicine.available ===
                        "true"
                })
            );


        if (medicines.length === 0) {
            req.flash(
                "error",
                "Please add at least one medicine."
            );

            return res.redirect(
                `/medicare/medical-shop/prescriptions/${prescription._id}`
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
                    req.body.note
                        ? req.body.note.trim()
                        : ""

            });


        await response.save();




        req.flash(
            "success",
            "Prescription response submitted successfully."
        );


        return res.redirect(
            `/medicare/medical-shop/prescriptions/${prescription._id}`
        );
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

            req.flash(
                "error",
                "Prescription not found."
            );

            return res.redirect(
                "/medicare/medical-shop/prescriptions"
            );
        }


        const imageUrl =
            prescription.prescriptionImage;


        if (!imageUrl) {

            req.flash(
                "error",
                "Only prescription images can be reported."
            );

            return res.redirect(
                `/medicare/medical-shop/prescriptions/${req.params.id}`
            );
        }


        const user =
            prescription.user;


        if (!user) {

            req.flash(
                "error",
                "User not found."
            );

            return res.redirect(
                `/medicare/medical-shop/prescriptions/${req.params.id}`
            );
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

            req.flash(
                "error",
                "You have already reported this user."
            );

            return res.redirect(
                `/medicare/medical-shop/prescriptions/${req.params.id}`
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

            req.flash(
                "success",
                "This user has reached the report limit and has been suspended."
            );

        } else {

            req.flash(
                "success",
                `User reported successfully. Total reports: ${reportCount}/5`
            );

        }


        return res.redirect(
            `/medicare/medical-shop/prescriptions/${req.params.id}`
        );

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


        res.render(
            "medicalShop/responses.ejs",
            {
                responses
            }
        );

    };