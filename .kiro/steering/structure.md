# Cấu trúc dự án

```
/
├── BE/                         # Backend Node.js/Express
│   ├── index.js                # Điểm khởi động — kết nối DB, middleware, mount route
│   ├── .env                    # Biến môi trường (không commit)
│   ├── package.json
│   └── modules/                # Các module theo domain
│       ├── class/
│       │   ├── class.js            # Mongoose model
│       │   ├── class.controler.js  # Các hàm xử lý route
│       │   ├── class.router.js     # Express router
│       │   └── index.js            # Re-export router
│       ├── student/            # Cùng cấu trúc với class/
│       └── attendance/         # Cùng cấu trúc với class/
│
├── FE/                         # Frontend React/TypeScript
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── src/
│       ├── main.tsx            # Điểm khởi động React
│       ├── App.tsx             # Component gốc duy nhất — toàn bộ UI và state ở đây
│       ├── App.css             # Style của component
│       └── index.css           # Style global / reset
│
└── .kiro/
    └── steering/               # Quy tắc hướng dẫn cho AI assistant
```

## Quy ước Backend

- **Cấu trúc module**: mỗi domain có `<tên>.js` (model), `<tên>.controler.js` (handler), `<tên>.router.js` (route), `index.js` (export router).
- **Lưu ý**: cách viết "controler" (một chữ l) là quy ước đã có trong codebase — giữ nguyên để nhất quán.
- **Tiền tố API**: tất cả route được mount dưới `/api/<resource>` trong `index.js`.
- **Cấu trúc response**: luôn trả về `{ success: true, data: ... }` khi thành công, `{ success: false, message: "..." }` khi lỗi.
- **Thông báo lỗi**: chuỗi `message` viết bằng tiếng Việt không dấu (ví dụ: `"Khong the luu diem danh"`).
- **Chuẩn hóa ngày**: ngày được reset về nửa đêm (`setHours(0,0,0,0)`) trước khi truy vấn DB để tránh lệch giờ.
- **Upsert pattern**: lưu điểm danh dùng `bulkWrite` với `updateOne + upsert: true` để xử lý tạo mới hoặc cập nhật trong một lần gọi.

## Quy ước Frontend

- **Kiến trúc một file**: toàn bộ state, fetch dữ liệu và UI nằm trong `App.tsx`. Không thêm thư viện routing hay state manager nếu chưa thảo luận.
- **Helper `fetchJson`**: mọi lời gọi API đều đi qua hàm `fetchJson<T>` cục bộ — xử lý `Content-Type`, unwrap lỗi và ép kiểu.
- **Chuyển view**: state `currentView` (`'attendance' | 'stats'`) điều khiển panel nào được render — không dùng router.
- **Đặt tên CSS class**: flat class name theo kiểu BEM (ví dụ: `stats-row`, `class-item`, `hero-panel`). Không dùng CSS modules hay utility framework.
- **Kiểu dữ liệu**: tất cả kiểu response API được định nghĩa cục bộ trong `App.tsx` bằng `type` alias (không dùng `interface`).

## Danh sách API

| Method | Đường dẫn              | Mô tả                                      |
|--------|------------------------|--------------------------------------------|
| GET    | /api/classes           | Lấy danh sách lớp học                      |
| POST   | /api/classes           | Tạo lớp học mới                            |
| GET    | /api/students          | Lấy danh sách học sinh (lọc theo `classId`)|
| POST   | /api/students          | Tạo học sinh mới                           |
| POST   | /api/students/import   | Import hàng loạt từ Excel (multipart)      |
| GET    | /api/attendance        | Lấy điểm danh theo lớp + ngày             |
| PUT    | /api/attendance        | Lưu/upsert bản ghi điểm danh              |
| GET    | /api/attendance/stats  | Thống kê điểm danh tổng hợp               |
| GET    | /api/health            | Kiểm tra trạng thái server                 |
