const express = require("express");

const router = express.Router();

const locationController = require("../controllers/location");


// =====================================
// NEARBY PHARMACIES
// =====================================

router.get("/nearby",locationController.nearby);


module.exports = router;