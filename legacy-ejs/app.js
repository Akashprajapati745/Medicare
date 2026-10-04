if(process.env.NODE_ENV != "production"){
    require("dotenv").config();
}


const express = require("express");
const path = require("path");
const ejsMate = require("ejs-mate");
const mongoose = require("mongoose");
const session = require("express-session");
const { MongoStore } = require("connect-mongo"); // Stores sessions inside MongoDB
const flash = require("connect-flash");
const ExpressError = require("./utils/ExpressError.js");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user.js")
const MedicalShop = require("./models/medicalShop.js");
const medicineController = require("./controllers/medicine");

const app = express();
const dbUrl = process.env.ATLASDB_URL;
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
store.on("error" , () => {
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
app.use(flash());

app.use(passport.initialize());
app.use(passport.session())
app.use((req, res, next) => {

    // =========================
    // USER
    // =========================

    res.locals.isUserLoggedIn =
        !!req.user &&
        req.user.constructor.modelName === "User";

    res.locals.userName =
        req.user &&
        req.user.constructor.modelName === "User"
            ? req.user.username
            : "";

    res.locals.userEmail =
        req.user &&
        req.user.constructor.modelName === "User"
            ? req.user.email
            : "";


    // =========================
    // MEDICAL SHOP
    // =========================

    res.locals.isMedicalShopLoggedIn =
        !!req.user &&
        req.user.constructor.modelName === "MedicalShop";

    res.locals.shopName =
        req.user &&
        req.user.constructor.modelName === "MedicalShop"
            ? req.user.shopName
            : "";

    res.locals.shopEmail =
        req.user &&
        req.user.constructor.modelName === "MedicalShop"
            ? req.user.email
            : "";


    next();

});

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

app.use((req,res,next) =>{
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");
    next();
})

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
// EJS MATE
// =====================================

app.engine("ejs", ejsMate);

app.set("view engine", "ejs");

app.set(
    "views",
    path.join(__dirname, "views")
);


// =====================================
// STATIC FILES
// =====================================

app.use( express.static(path.join(__dirname, "public")));


// =====================================
// ROUTES
// =====================================

const medicineRoutes = require("./routes/medicine.js");

const locationRoutes = require("./routes/location.js");

const medicalShopRoutes = require("./routes/medicalShop.js");

const userRoutes = require("./routes/user.js");

const adminRoutes = require("./routes/admin");

// =====================================
// MEDICARE ROUTES
// =====================================


app.use("/medicare", medicineRoutes);

app.use("/medicare/location", locationRoutes);

app.use("/medicare/medical-shop",medicalShopRoutes);

app.use("/medicare/user", userRoutes);

app.use("/medicare/admin",adminRoutes);

app.all("/*splat",(req, res, next) => {
     next(new ExpressError(404,"Page Not Found!"));
});

app.use((err, req, res, next) => {
    let { statusCode = 500, message = "Something went wrong!"} = err;


    res.status(statusCode).render("error.ejs", { message });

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