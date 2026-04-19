const express = require("express");
const {
  getAttendanceByClassAndDate,
  getAttendanceStats,
  saveAttendance,
} = require("./attendance.controler");

const router = express.Router();

router.get("/stats", getAttendanceStats);
router.get("/", getAttendanceByClassAndDate);
router.put("/", saveAttendance);

module.exports = router;
