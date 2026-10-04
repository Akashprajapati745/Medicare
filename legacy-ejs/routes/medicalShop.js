const express = require("express");
const passport = require("passport");

const wrapAsync = require("../utils/wrapAsync");
const medicalShopController =
    require("../controllers/medicalShop");

   

const {validateMedicalShop , isMedicalShopLoggedIn , isMedicalShopApproved} = require("../middleware");

const router = express.Router();


router.get(
    "/register",
    medicalShopController.renderRegisterForm
);


router.post(
    "/register",
    validateMedicalShop,
    wrapAsync(medicalShopController.register)
);


router.get(
    "/login",
    medicalShopController.renderLoginForm
);


router.post(
    "/login",

    passport.authenticate(
        "medical-shop-local",
        {
            failureRedirect:
                "/medicare/medical-shop/login",

            failureFlash: true
        }
    ),

    medicalShopController.login
);

// =====================================
// LOGOUT
// =====================================

router.get(
    "/logout",
    medicalShopController.logout
);


router.get("/dashboard", isMedicalShopLoggedIn ,medicalShopController.renderDashboard);



// prescription requests
router.get( "/prescriptions", isMedicalShopApproved,  wrapAsync( medicalShopController .renderPrescriptionRequests ));

// prescription request details
router.get( "/prescriptions/:id", isMedicalShopApproved, wrapAsync( medicalShopController.renderPrescriptionRequest));

router.post("/prescriptions/:id/respond", isMedicalShopApproved, wrapAsync( medicalShopController .respondToPrescription));

// =====================================
// VERIFICATION STATUS
// =====================================

router.get("/verification-status",isMedicalShopLoggedIn,wrapAsync(medicalShopController.verificationStatus));


// =====================================
// COMPLETE REJECTION
// =====================================

router.post("/complete-rejection",isMedicalShopLoggedIn,wrapAsync(medicalShopController.completeRejection));

router.post("/prescriptions/:id/report-user",isMedicalShopApproved,wrapAsync(medicalShopController.reportUser));

// =====================================
// RESPONSES HISTORY
// =====================================

router.get("/responses",isMedicalShopApproved,wrapAsync(medicalShopController.renderResponses));

module.exports = router;