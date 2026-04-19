const Class = require("./class");
const XLSX = require("xlsx");

const normalizeHeader = (value = "") =>
  value
    .toString()
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "");

const listClasses = async (_req, res) => {
  try {
    const classes = await Class.find().sort({ grade: 1, name: 1 });

    res.json({
      success: true,
      data: classes,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Khong the lay danh sach lop",
    });
  }
};

const importClasses = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Can file Excel danh sach lop",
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

    const classesToCreate = rows
      .map((row) => {
        const mappedRow = Object.entries(row).reduce((accumulator, [key, value]) => {
          accumulator[normalizeHeader(key)] = value;
          return accumulator;
        }, {});

        const name =
          mappedRow.name || mappedRow.tenlop || mappedRow.classname || mappedRow.lop;

        if (!name) {
          return null;
        }

        const gradeValue = mappedRow.grade || mappedRow.khoi || mappedRow.block;
        const grade = gradeValue ? Number(String(gradeValue).replace(/[^\d]/g, "")) : null;

        return {
          name: String(name).trim(),
          grade: Number.isNaN(grade) ? null : grade,
        };
      })
      .filter(Boolean);

    if (classesToCreate.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Khong tim thay cot ten lop hop le trong file",
      });
    }

    const existingClasses = await Class.find({
      name: { $in: classesToCreate.map((item) => item.name) },
    }).select("name");

    const existingNames = new Set(existingClasses.map((item) => item.name.toLowerCase()));
    const newClasses = classesToCreate.filter(
      (item) => !existingNames.has(item.name.toLowerCase()),
    );

    if (newClasses.length > 0) {
      await Class.insertMany(newClasses, { ordered: false });
    }

    const allClasses = await Class.find().sort({ grade: 1, name: 1 });

    return res.json({
      success: true,
      data: {
        importedCount: newClasses.length,
        skippedCount: classesToCreate.length - newClasses.length,
        classes: allClasses,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Khong the import danh sach lop",
    });
  }
};

module.exports = {
  listClasses,
  importClasses,
};
