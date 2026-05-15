const Attendance = require("./attendance");
const AttendanceSession = require("./attendance-session");
const Student = require("../student/student");
const Class = require("../class/class");
const mongoose = require("mongoose");

const normalizeDate = (dateValue) => {
  const date = dateValue ? new Date(dateValue) : new Date();
  date.setHours(0, 0, 0, 0);
  return date;
};

const getAttendanceByClassAndDate = async (req, res) => {
  try {
    const { classId, date } = req.query;

    if (!classId) {
      return res.status(400).json({
        success: false,
        message: "classId la bat buoc",
      });
    }

    const normalizedDate = normalizeDate(date);

    const [records, session] = await Promise.all([
      Attendance.find({ classId, date: normalizedDate }).sort({ createdAt: 1 }),
      AttendanceSession.findOne({ classId, date: normalizedDate }),
    ]);

    return res.json({
      success: true,
      data: {
        records,
        submitted: !!session,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Khong the lay du lieu diem danh",
    });
  }
};

const saveAttendance = async (req, res) => {
  try {
    const { classId, date, records } = req.body;

    if (!classId || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Du lieu diem danh khong hop le",
      });
    }

    const normalizedDate = normalizeDate(date);

    // Kiểm tra lớp này đã điểm danh ngày này chưa
    const existingSession = await AttendanceSession.findOne({
      classId,
      date: normalizedDate,
    });

    if (existingSession) {
      return res.status(409).json({
        success: false,
        message: "Lop nay da duoc diem danh trong ngay hom nay",
      });
    }

    const operations = records.map((record) => ({
      updateOne: {
        filter: {
          studentId: record.studentId,
          date: normalizedDate,
        },
        update: {
          $set: {
            classId,
            date: normalizedDate,
            status: record.status,
            reason: record.reason || "",
          },
        },
        upsert: true,
      },
    }));

    await Attendance.bulkWrite(operations);

    // Đánh dấu lớp đã điểm danh ngày này
    await AttendanceSession.create({ classId, date: normalizedDate });

    const savedRecords = await Attendance.find({
      classId,
      date: normalizedDate,
    }).sort({ createdAt: 1 });

    return res.json({
      success: true,
      data: {
        records: savedRecords,
        submitted: true,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Khong the luu diem danh",
    });
  }
};

const getAttendanceStats = async (req, res) => {
  try {
    const { from, to, classId, detailClassId } = req.query;
    const selectedDetailClassId = detailClassId || classId;

    const startDate = from ? new Date(from) : new Date("2000-01-01");
    const endDate = to ? new Date(to) : new Date();
    endDate.setHours(23, 59, 59, 999);

    const attendanceFilter = {
      date: {
        $gte: startDate,
        $lte: endDate,
      },
    };

    const classSummaries = await Attendance.aggregate([
      { $match: attendanceFilter },
      {
        $group: {
          _id: "$classId",
          totalRecords: { $sum: 1 },
          presentCount: {
            $sum: { $cond: [{ $eq: ["$status", "present"] }, 1, 0] },
          },
          absentCount: {
            $sum: { $cond: [{ $eq: ["$status", "absent"] }, 1, 0] },
          },
          lateCount: {
            $sum: { $cond: [{ $eq: ["$status", "late"] }, 1, 0] },
          },
        },
      },
      {
        $lookup: {
          from: "classes",
          localField: "_id",
          foreignField: "_id",
          as: "classInfo",
        },
      },
      {
        $unwind: {
          path: "$classInfo",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 0,
          classId: "$_id",
          className: "$classInfo.name",
          grade: "$classInfo.grade",
          totalRecords: 1,
          presentCount: 1,
          absentCount: 1,
          lateCount: 1,
        },
      },
      { $sort: { grade: 1, className: 1 } },
    ]);

    const overview = classSummaries.reduce(
      (accumulator, summary) => ({
        totalRecords: accumulator.totalRecords + summary.totalRecords,
        presentCount: accumulator.presentCount + summary.presentCount,
        absentCount: accumulator.absentCount + summary.absentCount,
        lateCount: accumulator.lateCount + summary.lateCount,
      }),
      {
        totalRecords: 0,
        presentCount: 0,
        absentCount: 0,
        lateCount: 0,
      },
    );

    let studentSummaries = [];

    if (selectedDetailClassId) {
      let detailClassObjectId;
      try {
        detailClassObjectId = new mongoose.Types.ObjectId(selectedDetailClassId);
      } catch {
        return res.status(400).json({
          success: false,
          message: "detailClassId khong hop le",
        });
      }

      const detailFilter = {
        ...attendanceFilter,
        classId: detailClassObjectId,
      };

      studentSummaries = await Attendance.aggregate([
        { $match: detailFilter },
        {
          $group: {
            _id: "$studentId",
            totalRecords: { $sum: 1 },
            presentCount: {
              $sum: { $cond: [{ $eq: ["$status", "present"] }, 1, 0] },
            },
            absentCount: {
              $sum: { $cond: [{ $eq: ["$status", "absent"] }, 1, 0] },
            },
            lateCount: {
              $sum: { $cond: [{ $eq: ["$status", "late"] }, 1, 0] },
            },
          },
        },
        {
          $lookup: {
            from: "students",
            localField: "_id",
            foreignField: "_id",
            as: "studentInfo",
          },
        },
        {
          $unwind: {
            path: "$studentInfo",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $project: {
            _id: 0,
            studentId: "$_id",
            studentName: "$studentInfo.name",
            sex: "$studentInfo.sex",
            dob: "$studentInfo.dob",
            totalRecords: 1,
            presentCount: 1,
            absentCount: 1,
            lateCount: 1,
          },
        },
        { $sort: { studentName: 1 } },
      ]);

      const studentsWithoutAttendance = await Student.find({
        classId: detailClassObjectId,
      }).sort({ name: 1 });
      const existingStudentIds = new Set(studentSummaries.map((item) => String(item.studentId)));

      const zeroStudents = studentsWithoutAttendance
        .filter((student) => !existingStudentIds.has(String(student._id)))
        .map((student) => ({
          studentId: student._id,
          studentName: student.name,
          sex: student.sex,
          dob: student.dob,
          totalRecords: 0,
          presentCount: 0,
          absentCount: 0,
          lateCount: 0,
        }));

      studentSummaries = [...studentSummaries, ...zeroStudents].sort((a, b) =>
        (a.studentName || "").localeCompare(b.studentName || ""),
      );
    }

    const availableClasses = await Class.find().sort({ grade: 1, name: 1 });

    return res.json({
      success: true,
      data: {
        overview,
        classes: classSummaries,
        students: studentSummaries,
        availableClasses,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Khong the lay thong ke diem danh",
    });
  }
};

const getSubmittedClassIds = async (req, res) => {
  try {
    const { date } = req.query;
    const normalizedDate = normalizeDate(date);

    const sessions = await AttendanceSession.find({ date: normalizedDate }).select("classId");

    return res.json({
      success: true,
      data: sessions.map((s) => String(s.classId)),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Khong the lay danh sach lop da diem danh",
    });
  }
};

module.exports = {
  getAttendanceByClassAndDate,
  saveAttendance,
  getAttendanceStats,
  getSubmittedClassIds,
};
