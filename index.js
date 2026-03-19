const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors")
const supplier = require("./app/controller/supplier.controller");
const Account = require("./app/models/account.model");
const app = express();
const mustacheExpress = require("mustache-express")
const favicon = require('serve-favicon');
const session = require("express-session");

// parse requests of content-type: application/json
app.use(bodyParser.json());
// parse requests of content-type: application/x-www-form-urlencoded
app.use(bodyParser.urlencoded({extended: true}));
app.use(cors());
app.options("*", cors());
app.engine("html", mustacheExpress())
app.set("view engine", "html")
app.set("views", __dirname + "/views")
app.use(express.static('public'));
app.use(favicon(__dirname + "/public/img/favicon.ico"));
app.use(session({
    secret: process.env.SESSION_SECRET || "coffee-supplier-secret",
    resave: false,
    saveUninitialized: false
}));

const requireAuth = (req, res, next) => {
    if (req.session && req.session.loggedin) {
        return next();
    }
    return res.redirect("/?error=auth");
};

app.get("/", (req, res) => {
    if (req.session && req.session.loggedin) {
        return res.redirect("/home");
    }

    let error = "";
    if (req.query.error === "missing") {
        error = "Please enter username and password.";
    } else if (req.query.error === "invalid") {
        error = "Incorrect username and/or password.";
    } else if (req.query.error === "auth") {
        error = "Please login to continue.";
    }

    res.render("login", {error: error});
});

app.post("/auth", (req, res) => {
    const username = req.body.username;
    const password = req.body.password;

    if (!username || !password) {
        return res.redirect("/?error=missing");
    }

    Account.login(username, password, (err, account) => {
        if (err) {
            return res.render("500", {message: "An error occurred while authenticating user."});
        }

        if (!account) {
            return res.redirect("/?error=invalid");
        }

        req.session.loggedin = true;
        req.session.userId = account.id;
        req.session.username = account.username;
        return res.redirect("/home");
    });
});

app.get("/home", requireAuth, (req, res) => {
    res.render("home", {username: req.session.username});
});

app.get("/logout", (req, res) => {
    req.session.destroy(() => {
        res.redirect("/");
    });
});

app.get("/suppliers/", requireAuth, supplier.findAll);
// show the add suppler form
app.get("/supplier-add", requireAuth, (req, res) => {
    res.render("supplier-add", {});
});
// receive the add supplier POST
app.post("/supplier-add", requireAuth, supplier.create);
// show the update form
app.get("/supplier-update/:id", requireAuth, supplier.findOne);
// receive the update POST
app.post("/supplier-update", requireAuth, supplier.update);
// receive the POST to delete a supplier
app.post("/supplier-remove/:id", requireAuth, supplier.remove);
// handle 404
app.use(function (req, res, next) {
    res.status(404).render("404", {});
})


// set port, listen for requests
const app_port = process.env.APP_PORT || 3000
app.listen(app_port, () => {
    console.log(`Server is running on port ${app_port}.`);
});