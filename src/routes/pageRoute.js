const route = require("express").Router();
const pageCont = require("../controllers/pageCont");


route.get("/", pageCont.get_home);
route.get("/all", pageCont.get_all);
// route.get("/club/:clubId", pageCont.getClubJerseys);
// // route.get("/payment-success", pageCont.paymentSuccess);


// route.get("/all-product", pageCont.get_all_product);
// route.get("/other-jersey", pageCont.get_others);
// route.get("/about-us", pageCont.get_about);


module.exports = route;