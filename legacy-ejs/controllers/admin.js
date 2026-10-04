const MedicalShop = require("../models/medicalShop");


// =====================================
// ADMIN LOGIN PAGE
// =====================================

module.exports.renderLogin =
    (req, res) => {

        res.render(
            "admin/login.ejs"
        );

    };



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

            req.flash(
                "error",
                "Invalid admin credentials."
            );

            return res.redirect(
                "/medicare/admin/login"
            );
        }


        // ==============================
        // CREATE ADMIN SESSION
        // ==============================

        req.session.isAdmin = true;


        req.flash(
            "success",
            "Welcome to Admin Dashboard."
        );


        return res.redirect(
            "/medicare/admin/dashboard"
        );

    };



// =====================================
// ADMIN DASHBOARD
// =====================================

module.exports.renderDashboard =
    async (req, res) => {

        const pendingShops =
            await MedicalShop
                .find({
                    status: "pending"
                })
                .sort({
                    createdAt: -1
                });


        res.render(
            "admin/dashboard.ejs",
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

            req.flash(
                "error",
                "Medical shop not found."
            );

            return res.redirect(
                "/medicare/admin/dashboard"
            );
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


        req.flash(
            "success",
            `${shop.shopName} has been approved. Features will be enabled after 10 seconds.`
        );


        return res.redirect(
            "/medicare/admin/dashboard"
        );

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

            req.flash(
                "error",
                "Medical shop not found."
            );

            return res.redirect(
                "/medicare/admin/dashboard"
            );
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


        req.flash(
            "success",
            `${shop.shopName} has been rejected.`
        );


        return res.redirect(
            "/medicare/admin/dashboard"
        );

    };



// =====================================
// ADMIN LOGOUT
// =====================================

module.exports.logout =
    (req, res) => {

        req.session.isAdmin = false;


        req.flash(
            "success",
            "Admin logged out successfully."
        );


        return res.redirect(
            "/medicare/admin/login"
        );

    };