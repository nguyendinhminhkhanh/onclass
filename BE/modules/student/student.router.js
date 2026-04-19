const express = require("express");
const multer = require("multer");
const { createStudent, importStudents, listStudents } = require("./student.controler");

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get("/", listStudents);
router.post("/", createStudent);
router.post("/import", upload.single("file"), importStudents);

module.exports = router;
