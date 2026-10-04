// =====================================
// CURRENT SESSION
// -------------------------------------
// Replaces the EJS `res.locals` middleware that used to live in app.js
// (isUserLoggedIn / userName / userEmail / isMedicalShopLoggedIn / shopName /
// shopEmail). React calls this once on load to know who is logged in.
// Only non-sensitive fields are returned (never hash / salt).
// =====================================

module.exports.me = (req, res) => {

    const modelName =
        req.user && req.user.constructor.modelName;

    const isUser =
        !!req.user && modelName === "User";

    const isShop =
        !!req.user && modelName === "MedicalShop";

    res.json({

        isAdmin:
            !!(req.session && req.session.isAdmin),

        user:
            isUser
                ? {
                    username: req.user.username,
                    email: req.user.email,
                    status: req.user.status
                }
                : null,

        shop:
            isShop
                ? {
                    shopName: req.user.shopName,
                    email: req.user.email,
                    status: req.user.status,
                    featuresAvailableAt: req.user.featuresAvailableAt
                }
                : null
    });

};
