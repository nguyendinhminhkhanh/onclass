# Công nghệ sử dụng

## Backend (`BE/`)

- **Runtime**: Node.js
- **Framework**: Express 5
- **Cơ sở dữ liệu**: MongoDB qua Mongoose 9
- **Thư viện chính**:
  - `multer` — xử lý upload file (lưu vào bộ nhớ tạm khi import Excel)
  - `xlsx` — đọc và phân tích file Excel
  - `cors` — cho phép cross-origin request
  - `dotenv` — quản lý biến môi trường
  - `bcryptjs`, `jsonwebtoken` — tiện ích xác thực (có trong deps, chưa được kết nối)
  - `joi` — validation dữ liệu (có trong deps)
  - `socket.io` — real-time (có trong deps)
  - `cloudinary` + `multer-storage-cloudinary` — lưu trữ file trên cloud (có trong deps)
- **Dev**: `nodemon` với flag `--inspect`

## Frontend (`FE/`)

- **Framework**: React 19
- **Ngôn ngữ**: TypeScript 5.9
- **Build tool**: Vite 8
- **Styling**: CSS thuần (`App.css`, `index.css`)
- **Không dùng thư viện UI component** — tất cả component tự viết tay
- **Không dùng thư viện routing** — chuyển view bằng state cục bộ (`currentView`)
- **Không dùng thư viện quản lý state** — chỉ dùng `useState` / `useEffect` của React

## Các lệnh thường dùng

### Backend
```bash
# Khởi động server dev (nodemon, bật inspector)
cd BE && npm start

# MongoDB phải đang chạy ở cổng mặc định
# Chuỗi kết nối: mongodb://localhost:27017/onclass
```

### Frontend
```bash
# Khởi động server dev
cd FE && npm run dev

# Kiểm tra kiểu + build production
cd FE && npm run build

# Lint
cd FE && npm run lint

# Xem trước bản build production
cd FE && npm run preview
```

## Môi trường

- Backend chạy tại `http://localhost:3000`
- Frontend gọi API tới `http://localhost:3000/api` (hardcode trong `API_BASE_URL` ở `App.tsx`)
- Biến môi trường backend nằm trong `BE/.env` (load qua `dotenv`)
