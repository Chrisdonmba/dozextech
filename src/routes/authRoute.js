const route = require("express").Router();
const authCont = require("../controllers/authCont");


route.get("/login", authCont.get_login);

route.post("/signup", authCont.adminSignup);

route.post("/signin", authCont.adminLogin);





module.exports = route; 