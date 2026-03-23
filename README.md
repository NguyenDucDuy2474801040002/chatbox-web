# Azure Travel Chatbot A+

Project đồ án web tư vấn tour du lịch có:
- đăng ký / đăng nhập / đăng xuất bằng JWT
- Azure Web Chat nhúng trực tiếp vào giao diện
- lưu tour yêu thích
- lịch sử chat cơ bản
- admin CRUD tour
- giao diện đẹp hơn để demo

## 1. Cài đặt

```bash
npm install
cp .env.example .env
node server.js
```

Mở trình duyệt: `http://localhost:3000`

## 2. Tài khoản admin demo

- Email: `admin@travelbot.com`
- Password: `admin123`

## 3. Cách dùng Azure Web Chat

1. Tạo bot trên Azure Bot Service
2. Bật Direct Line hoặc Web Chat channel
3. Lấy Direct Line token
4. Đăng nhập vào website
5. Dán token vào ô **Dán Direct Line token Azure tại đây**
6. Bấm **Kết nối Azure Web Chat**

## 4. Gợi ý kiến trúc để thuyết trình

User -> Website TravelBot -> Azure Web Chat -> Azure Bot Service -> Azure OpenAI

## 5. Lưu ý

- Token Azure hiện được nhập tay ở frontend để demo nhanh.
- SQLite dùng cho demo local. Khi deploy Azure, bạn có thể thay bằng Azure SQL.
