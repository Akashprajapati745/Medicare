const express = require("express");
const wrapAsync = require("../utils/wrapAsync");
const router = express.Router();
const aiController = require("../controllers/ai");
const medicineController = require("../controllers/medicine");

const homeController = require("../controllers/home");


// =====================================
// HOME
// =====================================

router.get("/",homeController.index);


// =====================================
// MEDICINE SUGGESTIONS
// IMPORTANT:
// This must come before /medicines/:name
// =====================================

router.get(
    "/medicines/suggestions",
    wrapAsync(medicineController.suggestions)
);


// =====================================
// SEARCH
// =====================================

router.get(
    "/medicines/search",
    wrapAsync(medicineController.search)
);

router.get(
    "/ai/:name",
    wrapAsync(aiController.askMedicineAI)
);

// =====================================
// MEDICINE DETAILS
// =====================================

router.get(
    "/medicines/:name",
    wrapAsync(medicineController.show)
);


module.exports = router;