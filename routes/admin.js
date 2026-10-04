const express = require("express");

const wrapAsync = require("../utils/wrapAsync");

const adminController =
    require("../controllers/admin");

const {isAdminLoggedIn,isAdminLoginPageAllowed} = require("../middleware");

const router = express.Router();

// Mounted at /api/admin  (was /medicare/admin)

// =====================================
// ADMIN LOGIN
// =====================================

router.post(
    "/login",
    isAdminLoginPageAllowed,
    adminController.login
);


// =====================================
// ADMIN DASHBOARD
// =====================================

router.get(
    "/dashboard",
    isAdminLoggedIn,
    wrapAsync(adminController.renderDashboard)
);


// =====================================
// APPROVE SHOP
// =====================================

router.post(
    "/shops/:id/approve",
    isAdminLoggedIn,
    wrapAsync(adminController.approveShop)
);


// =====================================
// REJECT SHOP
// =====================================

router.post(
    "/shops/:id/reject",
    isAdminLoggedIn,
    wrapAsync(adminController.rejectShop)
);


// =====================================
// ADMIN LOGOUT
// =====================================

router.get(
    "/logout",
    isAdminLoggedIn,
    adminController.logout
);
router.post(
    "/logout",
    isAdminLoggedIn,
    adminController.logout
);


module.exports = router;
