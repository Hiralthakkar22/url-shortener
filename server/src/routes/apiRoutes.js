const express = require("express");
const controller = require("../controllers/urlController");

const router = express.Router();

router.post("/shorten", controller.shorten);
router.get("/urls", controller.list);
router.delete("/urls/:shortCode", controller.remove);
router.get("/analytics/:shortCode", controller.analytics);

module.exports = router;
