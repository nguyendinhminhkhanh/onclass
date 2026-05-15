const mongoose = require("mongoose");

const attendanceSessionSchema = new mongoose.Schema(
  {
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "class",
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true },
);

// Mỗi lớp chỉ có 1 session điểm danh mỗi ngày
attendanceSessionSchema.index({ classId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("attendanceSession", attendanceSessionSchema);
