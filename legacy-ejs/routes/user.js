const express = require("express");
const passport = require("passport");

const {
    isLoggedIn
} = require("../middleware.js");

const router =
    express.Router();

const upload =
    require("../utils/upload");

const wrapAsync =
    require("../utils/wrapAsync");

const userController =
    require("../controllers/users");



// =====================================
// SIGNUP
// =====================================

router.get(
    "/signup",
    userController.renderSignupForm
);

router.post(
    "/signup",
    wrapAsync(
        userController.signup
    )
);



// =====================================
// LOGIN
// =====================================

router.get(
    "/login",
    userController.renderLoginForm
);

router.post(
    "/login",

    passport.authenticate(
        "user-local",
        {
            failureRedirect:
                "/medicare/user/login",

            failureFlash: true
        }
    ),

    userController.login
);



// =====================================
// DASHBOARD
// =====================================

router.get(
    "/dashboard",
    isLoggedIn,
    userController.renderDashboard
);



// =====================================
// UPLOAD PRESCRIPTION PAGE
// =====================================

router.get(
    "/prescription/new",
    isLoggedIn,
    userController.renderUploadPrescriptions
);



// =====================================
// UPLOAD PRESCRIPTION
// =====================================

router.post(
    "/prescription/upload",

    isLoggedIn,

    upload.single(
        "prescription"
    ),

    wrapAsync(
        userController.uploadPrescription
    )
);

// =====================================
// PRESCRIPTION DETAILS
// =====================================

router.get(
    "/prescriptions/:id",

    isLoggedIn,

    wrapAsync(
        userController.renderPrescriptionDetails
    )
);


// =====================================
// MY PRESCRIPTIONS
// =====================================

router.get(
    "/prescriptions",

    isLoggedIn,

    wrapAsync(
        userController.renderPrescriptions
    )
);

// delete prescription
router.post(
    "/prescriptions/:id/delete",
    isLoggedIn,
    wrapAsync(
        userController.deletePrescription
    )
);


// =====================================
// LOGOUT
// =====================================

router.get("/logout",userController.logout);


router.get("/suspended",isLoggedIn,userController.renderSuspended);


router.post("/complete-suspension",isLoggedIn,wrapAsync( userController.completeSuspension));

module.exports = router;