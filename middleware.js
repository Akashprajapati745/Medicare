const ExpressError = require("./utils/ExpressError.js");
const { medicalShopSchema } = require("./schema.js");

/*
 * MIGRATION NOTE (EJS -> React/JSON)
 * ----------------------------------
 * Every check below is the SAME check, in the SAME order, with the SAME
 * messages as the original EJS version (see legacy-ejs/middleware.js).
 * The only difference is HOW a failed check is reported:
 *
 *   before:  req.flash("error", msg);  res.redirect(path);
 *   now:     res.status(code).json({ success:false, message: msg, redirect: path });
 *
 * The React client shows `message` as a toast and navigates to `redirect`.
 */

const deny = (res, status, message, redirect, code) =>
    res.status(status).json({
        success: false,
        message,
        redirect,
        code
    });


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

        return deny(
            res,
            400,
            message,
            "/medicare/medical-shop/register",
            "VALIDATION_ERROR"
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

            return deny(
                res,
                401,
                "Please login first.",
                "/medicare/user/login",
                "AUTH_REQUIRED"
            );
        }


        if (
            req.user.constructor.modelName !==
            "User"
        ) {

            return deny(
                res,
                403,
                "User access required.",
                "/medicare/medical-shop/dashboard",
                "WRONG_ROLE"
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

                return deny(
                    res,
                    403,
                    "Your account is suspended.",
                    "/medicare/user/suspended",
                    "SUSPENDED"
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

        return deny(
            res,
            401,
            "Please login as a medical shop first.",
            "/medicare/medical-shop/login",
            "AUTH_REQUIRED"
        );
    }


    if (
        !req.user ||
        req.user.constructor.modelName !==
            "MedicalShop"
    ) {

        return deny(
            res,
            403,
            "Medical shop access required.",
            "/medicare/user/dashboard",
            "WRONG_ROLE"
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

        return deny(
            res,
            401,
            "Please login as a medical shop first.",
            "/medicare/medical-shop/login",
            "AUTH_REQUIRED"
        );
    }


    if (
        !req.user ||
        req.user.constructor.modelName !==
            "MedicalShop"
    ) {

        return deny(
            res,
            403,
            "Medical shop access required.",
            "/medicare/user/dashboard",
            "WRONG_ROLE"
        );
    }


    const dashboard = "/medicare/medical-shop/dashboard";

    // =================================
    // PENDING
    // =================================

    if (
        req.user.status ===
        "pending"
    ) {

        return deny(
            res,
            403,
            "Your license verification is still pending.",
            dashboard,
            "SHOP_PENDING"
        );
    }


    // =================================
    // REJECTED  (original: silent redirect)
    // =================================

    if (
        req.user.status ===
        "rejected"
    ) {

        return deny(
            res,
            403,
            "",
            dashboard,
            "SHOP_REJECTED"
        );
    }


    // =================================
    // SUSPENDED
    // =================================

    if (
        req.user.status ===
        "suspended"
    ) {

        return deny(
            res,
            403,
            "Your medical shop account is suspended.",
            dashboard,
            "SHOP_SUSPENDED"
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

        return deny(
            res,
            403,
            "Your verification is complete. Please wait while your features are enabled.",
            dashboard,
            "SHOP_WAITING"
        );
    }


    // =================================
    // MUST BE APPROVED
    // =================================

    if (
        req.user.status !==
        "approved"
    ) {

        return deny(
            res,
            403,
            "Your medical shop is not approved.",
            dashboard,
            "SHOP_NOT_APPROVED"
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

            return deny(
                res,
                403,
                "You are already logged in as a user.",
                "/medicare/user/dashboard",
                "WRONG_ROLE"
            );
        }

        // Medical shop is logged in
        if (
            req.isAuthenticated() &&
            req.user &&
            req.user.constructor.modelName ===
                "MedicalShop"
        ) {

            return deny(
                res,
                403,
                "You are already logged in as a medical shop.",
                "/medicare/medical-shop/dashboard",
                "WRONG_ROLE"
            );
        }

        // Nobody is logged in
        return deny(
            res,
            401,
            "Admin access required.",
            "/medicare/admin/login",
            "AUTH_REQUIRED"
        );
    };

module.exports.isAdminLoginPageAllowed =
    (req, res, next) => {

        // Admin already logged in
        if (
            req.session &&
            req.session.isAdmin
        ) {

            return deny(
                res,
                409,
                "",
                "/medicare/admin/dashboard",
                "ALREADY_ADMIN"
            );
        }

        // Normal user logged in
        if (
            req.isAuthenticated() &&
            req.user &&
            req.user.constructor.modelName ===
                "User"
        ) {

            return deny(
                res,
                403,
                "You are already logged in as a user.",
                "/medicare/user/dashboard",
                "WRONG_ROLE"
            );
        }

        // Medical shop logged in
        if (
            req.isAuthenticated() &&
            req.user &&
            req.user.constructor.modelName ===
                "MedicalShop"
        ) {

            return deny(
                res,
                403,
                "You are already logged in as a medical shop.",
                "/medicare/medical-shop/dashboard",
                "WRONG_ROLE"
            );
        }

        // Nobody logged in
        next();
    };
