const express = require("express");

const adminController =
    require("../controllers/admin");

const {isAdminLoggedIn,isAdminLoginPageAllowed} = require("../middleware");

const router = express.Router();


// =====================================
// ADMIN LOGIN
// =====================================

router.get(
    "/login",
    isAdminLoginPageAllowed,
    adminController.renderLogin
);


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
    adminController.renderDashboard
);



// =====================================
// APPROVE SHOP
// =====================================

router.post(
    "/shops/:id/approve",
    isAdminLoggedIn,
    adminController.approveShop
);



// =====================================
// REJECT SHOP
// =====================================

router.post(
    "/shops/:id/reject",
    isAdminLoggedIn,
    adminController.rejectShop
);



// =====================================
// ADMIN LOGOUT
// =====================================

router.get(
    "/logout",
    isAdminLoggedIn,
    adminController.logout
);


module.exports = router;