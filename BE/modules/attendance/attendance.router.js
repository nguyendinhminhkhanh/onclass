const express = require("express");
const {
  getAttendanceByClassAndDate,
  getAttendanceStats,
  saveAttendance,
  getSubmittedClassIds,
} = require("./attendance.controler");

const router = express.Router();

router.get("/stats", getAttendanceStats);
router.get("/sessions", getSubmittedClassIds);
router.get("/", getAttendanceByClassAndDate);
router.put("/", saveAttendance);

module.exports = router;
