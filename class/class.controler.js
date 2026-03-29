const XLSX = require("xlsx");
const fs = require("fs");
const Class = require("./class");

const importClass = async (req, res) => {
  try {
    console.log("req.file:", req.file);

    // ✅ check file
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Không có file được upload",
      });
    }

    const filePath = req.file.path;

    // ✅ đọc file excel
    const workbook = XLSX.readFile(filePath);

    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];

    const data = XLSX.utils.sheet_to_json(sheet);

    console.log("Data Excel:", data);

    // ✅ convert + clean data
    const formattedData = data.map((item, index) => {
      let dob = null;
      let year = null;

      // convert Excel date → JS Date
      if (typeof item.yob === "number") {
        const d = XLSX.SSF.parse_date_code(item.yob);
        dob = new Date(d.y, d.m - 1, d.d);
        year = d.y;
      }

      return {
        name: item.name?.trim(),
        yob: dob, // lưu Date
        yearOfBirth: year, // thêm field phụ (optional)
        sex: item.sex,
      };
    });

    // ✅ lọc dữ liệu lỗi (optional)
    const validData = formattedData.filter((item) => item.name);

    // insert MongoDB
    await Class.insertMany(validData, { ordered: false });

    // xoá file
    fs.unlinkSync(filePath);

    res.json({
      success: true,
      message: "Import thành công",
      count: validData.length,
    });
  } catch (error) {
    console.error("IMPORT ERROR:", error);

    // xoá file nếu lỗi
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({
      success: false,
      message: "Import thất bại",
    });
  }
};

module.exports = {
  importClass,
};
