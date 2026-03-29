const createStudent = async (req, res) => {
  try {
    const student = await Student.create(req.body);

    res.json({
      success: true,
      data: student,
    });
  } catch (err) {
    res.status(500).json({ message: "Lỗi tạo học sinh" });
  }
};

module.exports = { createStudent };
