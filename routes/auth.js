const express = require("express");
const router = express.Router();
const authController = require("../controllers/auth");

// Who is logged in right now? (user / medical shop / admin)
router.get("/me", authController.me);

module.exports = router;
