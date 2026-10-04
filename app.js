if(process.env.NODE_ENV != "production"){
    require("dotenv").config();
}


const express = require("express");
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const session = require("express-session");
const { MongoStore } = require("connect-mongo"); // Stores sessions inside MongoDB
const ExpressError = require("./utils/ExpressError.js");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user.js")
const MedicalShop = require("./models/medicalShop.js");

const app = express();
const dbUrl = process.env.ATLASDB_URL;

/*
 * MIGRATION NOTE (EJS -> MERN)
 * ----------------------------
 * The session store, session options, passport strategies, serializeUser and
 * deserializeUser below are UNCHANGED from the original app.js
 * (see legacy-ejs/app.js). What changed:
 *   - EJS / ejs-mate / connect-flash / res.locals were removed. React renders
 *     the UI and GET /api/auth/me replaces res.locals.
 *   - Routes are mounted under /api (JSON). The React app owns /medicare/*.
 *   - The error handler returns JSON instead of rendering error.ejs.
 *   - In production the built React app (client/dist) is served by Express.
 */

// ===========================
//  SESSION
// ===========================

const store = MongoStore.create({
    mongoUrl : dbUrl,
    crypto: {
        secret: process.env.SECRET,
    },
    touchAfter : 24*3600,
});
store.on("error" , (err) => {
    console.log("ERROR IN MONGO STORE" , err);
});
const sessionOptions = {
    store,
    secret: process.env.SECRET,
    resave: false,
    saveUninitialized: true,
    cookie:{
        expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        httpOnly: true
    },
};

app.use(session(sessionOptions));

app.use(passport.initialize());
app.use(passport.session())

passport.use(
    "user-local",
    new LocalStrategy(
        User.authenticate()
    )
);

passport.use(
    "medical-shop-local",
    new LocalStrategy(
        MedicalShop.authenticate()
    )
);

passport.serializeUser((user, done) => {

    if (user.constructor.modelName === "User") {
        return done(null, {
            id: user._id,
            type: "user"
        });
    }

    if (user.constructor.modelName === "MedicalShop") {
        return done(null, {
            id: user._id,
            type: "medicalShop"
        });
    }

    done(new Error("Unknown user type"));
});

passport.deserializeUser(async (data, done) => {

    try {

        if (data.type === "user") {
            const user = await User.findById(data.id);
            return done(null, user);
        }

        if (data.type === "medicalShop") {
            const shop = await MedicalShop.findById(data.id);
            return done(null, shop);
        }

        return done(new Error("Unknown user type"));

    } catch (error) {
        return done(error);
    }

});

// =====================================
// MONGODB
// =====================================

// const MONGO_URL = "mongodb://127.0.0.1:27017/medicare";



const PORT = 8080;


// =====================================
// EXPRESS MIDDLEWARE
// =====================================

app.use(express.urlencoded({ extended: true }));
app.use(express.json());


// =====================================
// DATABASE CONNECTION
// =====================================

async function connectDB() {

    await mongoose.connect(dbUrl);

    console.log("Connected to MongoDB");

}


// =====================================
// STATIC FILES
// (icon + any locally stored uploads)
// =====================================

app.use( express.static(path.join(__dirname, "public")));


// =====================================
// API ROUTES  (JSON)
// Same route modules as before, now mounted under /api
// =====================================

const authRoutes = require("./routes/auth.js");

const medicineRoutes = require("./routes/medicine.js");

const locationRoutes = require("./routes/location.js");

const medicalShopRoutes = require("./routes/medicalShop.js");

const userRoutes = require("./routes/user.js");

const adminRoutes = require("./routes/admin");

// auth state must never be served from a browser cache
app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

app.use("/api/auth", authRoutes);

app.use("/api", medicineRoutes);

app.use("/api/location", locationRoutes);

app.use("/api/medical-shop", medicalShopRoutes);

app.use("/api/user", userRoutes);

app.use("/api/admin", adminRoutes);

// unknown API route -> JSON 404
app.all("/api/*splat", (req, res, next) => {
    next(new ExpressError(404, "Page Not Found!"));
});


// =====================================
// REACT APP (production build)
// Any other GET is answered with the React index.html so that
// React Router can handle /medicare/... URLs (refresh / deep links work).
// =====================================

const clientDist = path.join(__dirname, "client", "dist");

if (fs.existsSync(path.join(clientDist, "index.html"))) {

    app.use(express.static(clientDist));

    app.get("/*splat", (req, res) => {
        res.sendFile(path.join(clientDist, "index.html"));
    });

}

app.all("/*splat", (req, res, next) => {
     next(new ExpressError(404,"Page Not Found!"));
});


// =====================================
// ERROR HANDLER (JSON)
// =====================================

app.use((err, req, res, next) => {

    if (res.headersSent) {
        return next(err);
    }

    let { statusCode, message } = err;

    // known, user-safe errors from libraries
    if (!statusCode) {

        if (err.name === "UserExistsError") {
            statusCode = 400;
        }
        else if (err.name === "CastError") {
            statusCode = 404;
            message = "Not found.";
        }
        else if (err.type === "entity.parse.failed") {
            statusCode = 400;
            message = "Invalid request body.";
        }

    }

    // anything unexpected: log it, never leak internals to the browser
    if (!statusCode || statusCode >= 500 && !err.statusCode) {
        console.error(err);
        statusCode = 500;
        message = "Something went wrong!";
    }

    res.status(statusCode).json({
        success: false,
        message: message || "Something went wrong!"
    });

});

// =====================================
// START SERVER
// =====================================

async function startServer() {

    try {

        // Connect MongoDB first
        await connectDB();


        // Start server only after DB connects
        app.listen(PORT, () => {

            console.log(
                `MEDICARE running on Port ${PORT}`
            );

        });

    }

    catch (error) {

        console.error(
            "Failed to start server:",
            error
        );

    }

}



startServer();
