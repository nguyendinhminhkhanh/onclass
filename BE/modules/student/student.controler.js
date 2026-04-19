const Student = require("./student");
const Class = require("../class/class");
const XLSX = require("xlsx");

const normalizeHeader = (value = "") =>
  value
    .toString()
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "");

const mapSex = (value = "") => {
  const normalizedValue = normalizeHeader(value);

  if (["nam", "male", "boy"].includes(normalizedValue)) {
    return "Nam";
  }

  if (["nu", "female", "girl"].includes(normalizedValue)) {
    return "Nu";
  }

  return undefined;
};

const parseExcelDate = (value) => {
  if (!value) {
    return null;
  }

  if (value instanceof Date) {
    return value;
  }

  if (typeof value === "number") {
    const parsed = XLSX.SSF.parse_date_code(value);

    if (!parsed) {
      return null;
    }

    return new Date(parsed.y, parsed.m - 1, parsed.d);
  }

  if (typeof value === "string") {
    const normalizedValue = value.trim();

    const vnDateMatch = normalizedValue.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (vnDateMatch) {
      const [, dayText, monthText, yearText] = vnDateMatch;
      const day = Number(dayText);
      const month = Number(monthText);
      const year = Number(yearText);

      const date = new Date(year, month - 1, day);
      const isValid =
        date.getFullYear() === year &&
        date.getMonth() === month - 1 &&
        date.getDate() === day;

      return isValid ? date : null;
    }
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const listStudents = async (req, res) => {
  try {
    const { classId } = req.query;
    const filter = classId ? { classId } : {};
    const students = await Student.find(filter).sort({ name: 1 });

    res.json({
      success: true,
      data: students,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Khong the lay danh sach hoc sinh",
    });
  }
};

const createStudent = async (req, res) => {
  try {
    const { name, dob, sex, classId } = req.body;

    if (!name || !classId) {
      return res.status(400).json({
        success: false,
        message: "Ten hoc sinh va lop la bat buoc",
      });
    }

    const student = await Student.create({
      name,
      dob: dob || null,
      sex: sex || null,
      classId,
    });

    return res.status(201).json({
      success: true,
      data: student,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Khong the tao hoc sinh",
    });
  }
};

const importStudents = async (req, res) => {
  try {
    const { classId, className, grade } = req.body;

    if ((!classId && !className) || !req.file) {
      return res.status(400).json({
        success: false,
        message: "Can chon lop hoac nhap ten lop, kem file Excel",
      });
    }

    let targetClassId = classId;
    let targetClass = null;

    if (targetClassId) {
      targetClass = await Class.findById(targetClassId);
    } else {
      const normalizedClassName = String(className).trim();

      if (!normalizedClassName) {
        return res.status(400).json({
          success: false,
          message: "Ten lop khong hop le",
        });
      }

      targetClass = await Class.findOne({ name: normalizedClassName });

      if (!targetClass) {
        targetClass = await Class.create({
          name: normalizedClassName,
          grade: grade ? Number(grade) : null,
        });
      }

      targetClassId = targetClass._id;
    }

    if (!targetClass) {
      return res.status(404).json({
        success: false,
        message: "Khong tim thay lop hoc",
      });
    }

    const workbook = XLSX.read(req.file.buffer, {
      type: "buffer",
      cellDates: true,
    });
    const firstSheetName = workbook.SheetNames[0];

    if (!firstSheetName) {
      return res.status(400).json({
        success: false,
        message: "File Excel khong co du lieu",
      });
    }

    const rows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheetName], {
      defval: "",
      raw: false,
    });

    const studentsToCreate = rows
      .map((row) => {
        const mappedRow = Object.entries(row).reduce((accumulator, [key, value]) => {
          accumulator[normalizeHeader(key)] = value;
          return accumulator;
        }, {});

        const name =
          mappedRow.name ||
          mappedRow.hoten ||
          mappedRow.fullname ||
          mappedRow.studentname ||
          mappedRow.ten;

        if (!name) {
          return null;
        }

        return {
          name: String(name).trim(),
          sex: mapSex(mappedRow.sex || mappedRow.gioitinh || mappedRow.gender),
          dob: parseExcelDate(mappedRow.dob || mappedRow.ngaysinh || mappedRow.birthday),
          classId: targetClassId,
        };
      })
      .filter(Boolean);

    if (studentsToCreate.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Khong tim thay cot ten hoc sinh hop le trong file",
      });
    }

    const existingStudents = await Student.find({
      classId: targetClassId,
      name: { $in: studentsToCreate.map((student) => student.name) },
    }).select("name");

    const existingNames = new Set(existingStudents.map((student) => student.name.toLowerCase()));
    const newStudents = studentsToCreate.filter(
      (student) => !existingNames.has(student.name.toLowerCase()),
    );

    if (newStudents.length > 0) {
      await Student.insertMany(newStudents, { ordered: false });
    }

    const classStudents = await Student.find({ classId: targetClassId }).sort({ name: 1 });
    const classes = await Class.find().sort({ grade: 1, name: 1 });

    return res.json({
      success: true,
      data: {
        importedCount: newStudents.length,
        skippedCount: studentsToCreate.length - newStudents.length,
        class: targetClass,
        classes,
        students: classStudents,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Khong the import danh sach hoc sinh",
    });
  }
};

module.exports = {
  listStudents,
  createStudent,
  importStudents,
};
