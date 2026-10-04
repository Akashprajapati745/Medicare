const express = require("express");

const wrapAsync = require("../utils/wrapAsync");
const medicalShopController =
    require("../controllers/medicalShop");

const {validateMedicalShop , isMedicalShopLoggedIn , isMedicalShopApproved} = require("../middleware");

const router = express.Router();

// Mounted at /api/medical-shop  (was /medicare/medical-shop)

router.post(
    "/register",
    validateMedicalShop,
    wrapAsync(medicalShopController.register)
);


router.post(
    "/login",
    medicalShopController.authenticate
);

// =====================================
// LOGOUT
// =====================================

router.get("/logout", medicalShopController.logout);
router.post("/logout", medicalShopController.logout);


router.get("/dashboard", isMedicalShopLoggedIn, wrapAsync(medicalShopController.renderDashboard));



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
