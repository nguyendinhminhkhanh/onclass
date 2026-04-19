const express = require("express");
const multer = require("multer");
const { importClasses, listClasses } = require("./class.controler");

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get("/", listClasses);
router.post("/import", upload.single("file"), importClasses);

module.exports = router;
