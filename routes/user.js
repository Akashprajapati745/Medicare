const express = require("express");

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

// Mounted at /api/user  (was /medicare/user)

// The original passed multer errors straight to the error page. Here they are
// tagged so the JSON error handler can return a clean 4xx/5xx message.
// (utils/upload.js itself is untouched.)
const uploadPrescriptionImage = (req, res, next) => {

    upload.single("prescription")(req, res, (err) => {

        if (!err) {
            return next();
        }

        const isClientError =
            err.name === "MulterError" ||
            /^Only JPG, JPEG and PNG/.test(err.message || "");

        if (isClientError) {
            err.statusCode = 400;

            if (err.code === "LIMIT_FILE_SIZE") {
                err.message =
                    "Image is too large. Maximum file size is 5 MB.";
            }
        } else {
            console.error("Prescription upload error:", err);
            err.statusCode = 502;
            err.message =
                "Unable to upload the image right now. Please try again.";
        }

        return next(err);

    });

};


// =====================================
// SIGNUP
// =====================================

router.post(
    "/signup",
    wrapAsync(
        userController.signup
    )
);


// =====================================
// LOGIN
// =====================================

router.post(
    "/login",
    userController.authenticate
);


// =====================================
// DASHBOARD
// =====================================

router.get(
    "/dashboard",
    isLoggedIn,
    wrapAsync(
        userController.renderDashboard
    )
);


// =====================================
// UPLOAD PRESCRIPTION
// =====================================

router.post(
    "/prescription/upload",

    isLoggedIn,

    uploadPrescriptionImage,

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

router.get("/logout", userController.logout);
router.post("/logout", userController.logout);


router.get("/suspended", isLoggedIn, wrapAsync(userController.renderSuspended));


router.post("/complete-suspension", isLoggedIn, wrapAsync(userController.completeSuspension));

module.exports = router;
