const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },

    dob: { type: Date },

    sex: {
      type: String,
      enum: ["Nam", "Nữ"],
    },

    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "class",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("student", studentSchema);
