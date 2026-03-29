const express = require("express");
const ClassRouter = require("./modules/class");
const mongoose = require("mongoose");
const cors = require("cors");
const app = express();

async function main() {
  await mongoose.connect("mongodb://localhost:27017/onclass");
   console.log("Connected to MongoDB");
  app.use(cors());
  app.use(express.json());

  // app.use("/api/class", ClassRouter);
  // app.use("/api/class", ClassRouter);

  app.listen(3000, () => {
    console.log(`Example app listening on port http://localhost:3000"`);
  });
}

main();
