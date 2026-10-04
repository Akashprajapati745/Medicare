const MedicalShop = require("../models/medicalShop");

/*
 * MIGRATION NOTE (EJS -> React/JSON)
 * Same logic and messages as legacy-ejs/controllers/admin.js (credentials are
 * still checked against ADMIN_USERNAME / ADMIN_PASSWORD from .env on the
 * server; nothing is sent to the browser). Only the transport changed.
 */

// =====================================
// ADMIN LOGIN
// =====================================

module.exports.login =
    (req, res) => {

        const {
            username,
            password
        } = req.body;


        // ==============================
        // CHECK ADMIN CREDENTIALS
        // ==============================

        if (
            username !==
                process.env.ADMIN_USERNAME ||
            password !==
                process.env.ADMIN_PASSWORD
        ) {

            return res.status(401).json({
                success: false,
                message: "Invalid admin credentials."
            });
        }


        // ==============================
        // CREATE ADMIN SESSION
        // ==============================

        req.session.isAdmin = true;


        return res.json({
            success: true,
            message: "Welcome to Admin Dashboard.",
            redirect: "/medicare/admin/dashboard"
        });

    };



// =====================================
// ADMIN DASHBOARD
// =====================================

module.exports.renderDashboard =
    async (req, res) => {

        // `-hash -salt` added: the EJS page never exposed them, a JSON
        // response must not either.
        const pendingShops =
            await MedicalShop
                .find({
                    status: "pending"
                })
                .select("-hash -salt")
                .sort({
                    createdAt: -1
                });


        res.json(
            {
                pendingShops
            }
        );

    };


// =====================================
// APPROVE MEDICAL SHOP
// =====================================

module.exports.approveShop =
    async (req, res) => {

        const shop =
            await MedicalShop.findById(
                req.params.id
            );


        if (!shop) {

            return res.status(404).json({
                success: false,
                message: "Medical shop not found."
            });
        }


        // =================================
        // APPROVE
        // =================================

        shop.status =
            "approved";


        // =================================
        // FEATURES AFTER 10 SECONDS
        // =================================

        shop.featuresAvailableAt =
            new Date(
                Date.now() + 10000
            );


        // =================================
        // CLEAR REJECTION
        // =================================

        shop.rejectedAt =
            null;


        await shop.save();


        return res.json({
            success: true,
            message: `${shop.shopName} has been approved. Features will be enabled after 10 seconds.`
        });

    };




// =====================================
// REJECT MEDICAL SHOP
// =====================================

module.exports.rejectShop =
    async (req, res) => {

        const shop =
            await MedicalShop.findById(
                req.params.id
            );


        if (!shop) {

            return res.status(404).json({
                success: false,
                message: "Medical shop not found."
            });
        }


        // =================================
        // MARK AS REJECTED
        // =================================

        shop.status =
            "rejected";


        shop.rejectedAt =
            new Date();


        shop.featuresAvailableAt =
            null;


        await shop.save();


        return res.json({
            success: true,
            message: `${shop.shopName} has been rejected.`
        });

    };



// =====================================
// ADMIN LOGOUT
// =====================================

module.exports.logout =
    (req, res) => {

        req.session.isAdmin = false;


        return res.json({
            success: true,
            message: "Admin logged out successfully.",
            redirect: "/medicare/admin/login"
        });

    };
