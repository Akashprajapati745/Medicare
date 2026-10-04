const ExpressError = require("./utils/ExpressError.js");
const { medicalShopSchema } = require("./schema.js");

module.exports.validateMedicalShop = (req, res, next) => {

    const { error } =
        medicalShopSchema.validate(
            req.body,
            {
                abortEarly: false
            }
        );

    if (error) {

        const message =
            error.details
                .map(
                    (detail) => detail.message
                )
                .join(", ");

        req.flash("error", message);

        return res.redirect(
            "/medicare/medical-shop/register"
        );
    }

    next();
};

// =====================================
// CHECK USER LOGIN
// =====================================

module.exports.isLoggedIn =
    (
        req,
        res,
        next
    ) => {

        if (!req.isAuthenticated()) {

            req.flash(
                "error",
                "Please login first."
            );

            return res.redirect(
                "/medicare/user/login"
            );
        }


        if (
            req.user.constructor.modelName !==
            "User"
        ) {

            req.flash(
                "error",
                "User access required."
            );

            return res.redirect(
                "/medicare/medical-shop/dashboard"
            );

        }


        /*
         * Suspended users can only access
         * the suspension page.
         */

        if (
            req.user.status ===
            "suspended"
        ) {

            if (
                req.path !==
                "/suspended" &&
                req.path !==
                "/complete-suspension"
            ) {

                return res.redirect(
                    "/medicare/user/suspended"
                );

            }

        }


        next();

    };
// =====================================
// MEDICAL SHOP LOGIN CHECK
// =====================================

module.exports.isMedicalShopLoggedIn = (
    req,
    res,
    next
) => {

    if (!req.isAuthenticated()) {

        req.flash(
            "error",
            "Please login as a medical shop first."
        );

        return res.redirect(
            "/medicare/medical-shop/login"
        );
    }


    if (
        !req.user ||
        req.user.constructor.modelName !==
            "MedicalShop"
    ) {

        req.flash(
            "error",
            "Medical shop access required."
        );

        return res.redirect(
            "/medicare/user/dashboard"
        );
    }


    next();
};
// =====================================
// APPROVED MEDICAL SHOP FEATURE CHECK
// =====================================

module.exports.isMedicalShopApproved = (
    req,
    res,
    next
) => {

    if (!req.isAuthenticated()) {

        req.flash(
            "error",
            "Please login as a medical shop first."
        );

        return res.redirect(
            "/medicare/medical-shop/login"
        );
    }


    if (
        !req.user ||
        req.user.constructor.modelName !==
            "MedicalShop"
    ) {

        req.flash(
            "error",
            "Medical shop access required."
        );

        return res.redirect(
            "/medicare/user/dashboard"
        );
    }


    // =================================
    // PENDING
    // =================================

    if (
        req.user.status ===
        "pending"
    ) {

        req.flash(
            "error",
            "Your license verification is still pending."
        );

        return res.redirect(
            "/medicare/medical-shop/dashboard"
        );
    }


    // =================================
    // REJECTED
    // =================================

    if (
        req.user.status ===
        "rejected"
    ) {

        return res.redirect(
            "/medicare/medical-shop/dashboard"
        );
    }


    // =================================
    // SUSPENDED
    // =================================

    if (
        req.user.status ===
        "suspended"
    ) {

        req.flash(
            "error",
            "Your medical shop account is suspended."
        );

        return res.redirect(
            "/medicare/medical-shop/dashboard"
        );
    }


    // =================================
    // APPROVAL WAITING PERIOD
    // =================================

    if (
        req.user.status ===
            "approved" &&
        req.user.featuresAvailableAt &&
        new Date() <
            new Date(
                req.user.featuresAvailableAt
            )
    ) {

        req.flash(
            "error",
            "Your verification is complete. Please wait while your features are enabled."
        );

        return res.redirect(
            "/medicare/medical-shop/dashboard"
        );
    }


    // =================================
    // MUST BE APPROVED
    // =================================

    if (
        req.user.status !==
        "approved"
    ) {

        req.flash(
            "error",
            "Your medical shop is not approved."
        );

        return res.redirect(
            "/medicare/medical-shop/dashboard"
        );
    }


    next();
};
module.exports.isAdminLoggedIn =
    (req, res, next) => {

        // Admin is already logged in
        if (
            req.session &&
            req.session.isAdmin
        ) {
            return next();
        }

        // Normal user is logged in
        if (
            req.isAuthenticated() &&
            req.user &&
            req.user.constructor.modelName ===
                "User"
        ) {

            req.flash(
                "error",
                "You are already logged in as a user."
            );

            return res.redirect(
                "/medicare/user/dashboard"
            );
        }

        // Medical shop is logged in
        if (
            req.isAuthenticated() &&
            req.user &&
            req.user.constructor.modelName ===
                "MedicalShop"
        ) {

            req.flash(
                "error",
                "You are already logged in as a medical shop."
            );

            return res.redirect(
                "/medicare/medical-shop/dashboard"
            );
        }

        // Nobody is logged in
        req.flash(
            "error",
            "Admin access required."
        );

        return res.redirect(
            "/medicare/admin/login"
        );
    };

    module.exports.isAdminLoginPageAllowed =
    (req, res, next) => {

        // Admin already logged in
        if (
            req.session &&
            req.session.isAdmin
        ) {

            return res.redirect(
                "/medicare/admin/dashboard"
            );
        }

        // Normal user logged in
        if (
            req.isAuthenticated() &&
            req.user &&
            req.user.constructor.modelName ===
                "User"
        ) {

            req.flash(
                "error",
                "You are already logged in as a user."
            );

            return res.redirect(
                "/medicare/user/dashboard"
            );
        }

        // Medical shop logged in
        if (
            req.isAuthenticated() &&
            req.user &&
            req.user.constructor.modelName ===
                "MedicalShop"
        ) {

            req.flash(
                "error",
                "You are already logged in as a medical shop."
            );

            return res.redirect(
                "/medicare/medical-shop/dashboard"
            );
        }

        // Nobody logged in
        next();
    };