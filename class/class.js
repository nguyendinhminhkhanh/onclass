const mongoose = require("mongoose");

const classSchema = new mongoose.Schema({
  name: String,
  yob: Date,
  sex: String,
});

module.exports = mongoose.model("Class", classSchema);
