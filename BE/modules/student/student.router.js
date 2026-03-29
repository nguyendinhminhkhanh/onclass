const express = require("express");
const multer = require("multer");
const router = express.Router();
const Class = require("./class.controler");

const upload = multer({ dest: "uploads/" });

// router.get("/create", Class.createClass);
router.post(
  "/import",
  upload.single("file"), // ✅ chỉ có ở đây
  Class.importClass,
);

module.exports = router;
qq