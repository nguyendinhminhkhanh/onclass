const mongoose = require("mongoose");

const classSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    grade: Number,
  },
  { timestamps: true },
);

module.exports = mongoose.model("class", classSchema);
