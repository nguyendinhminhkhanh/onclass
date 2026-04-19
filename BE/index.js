const express = require("express");
const ClassRouter = require("./modules/class");
const StudentRouter = require("./modules/student");
const AttendanceRouter = require("./modules/attendance");
const mongoose = require("mongoose");
const cors = require("cors");
const app = express();

async function main() {
  await mongoose.connect("mongodb://localhost:27017/onclass");
  console.log("Connected to MongoDB");
  app.use(cors());
  app.use(express.json());

  app.use("/api/classes", ClassRouter);
  app.use("/api/students", StudentRouter);
  app.use("/api/attendance", AttendanceRouter);

  app.get("/api/health", (_req, res) => {
    res.json({
      success: true,
      message: "OnClass API is running",
    });
  });

  app.listen(3000, () => {
    console.log("Example app listening on port http://localhost:3000");
  });
}

main();
