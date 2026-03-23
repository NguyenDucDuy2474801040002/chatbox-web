require('dotenv').config();
const axios = require("axios");
const path = require('path');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'change_me';

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function signUser(user) {
  return jwt.sign(
    { id: user.id, email: user.email, fullName: user.full_name, role: user.role },
    JWT_SECRET,
    { expiresIn: '1d' }
  );
}

function auth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Bạn chưa đăng nhập.' });

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ.' });
  }
}

function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Bạn không có quyền admin.' });
  }
  next();
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, app: 'azure-travel-chatbot-a-plus' });
});

app.post('/api/register', async (req, res) => {
  const { fullName, email, password } = req.body;
  if (!fullName || !email || !password) {
    return res.status(400).json({ message: 'Vui lòng nhập đầy đủ họ tên, email, mật khẩu.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: 'Mật khẩu phải từ 6 ký tự.' });
  }

  const hash = await bcrypt.hash(password, 10);
  db.run(
    'INSERT INTO users (full_name, email, password, role) VALUES (?, ?, ?, ?)',
    [fullName, email.trim().toLowerCase(), hash, 'user'],
    function (err) {
      if (err) {
        return res.status(400).json({ message: 'Email đã tồn tại hoặc không hợp lệ.' });
      }
      res.json({ message: 'Đăng ký thành công.' });
    }
  );
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Vui lòng nhập email và mật khẩu.' });
  }

  db.get('SELECT * FROM users WHERE email = ?', [email.trim().toLowerCase()], async (err, user) => {
    if (err) return res.status(500).json({ message: 'Lỗi server.' });
    if (!user) return res.status(400).json({ message: 'Tài khoản không tồn tại.' });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ message: 'Sai mật khẩu.' });

    const token = signUser(user);
    res.json({
      message: 'Đăng nhập thành công.',
      token,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        role: user.role
      }
    });
  });
});

app.get('/api/me', auth, (req, res) => {
  res.json(req.user);
});

app.get('/api/tours', (req, res) => {
  const q = (req.query.q || '').trim();
  const params = [];
  let sql = 'SELECT * FROM tours';
  if (q) {
    sql += ' WHERE name LIKE ? OR destination LIKE ? OR category LIKE ?';
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  sql += ' ORDER BY featured DESC, price ASC';

  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ message: 'Không lấy được danh sách tour.' });
    res.json(rows);
  });
});

app.get('/api/favorites', auth, (req, res) => {
  db.all(
    `SELECT t.* FROM favorites f JOIN tours t ON f.tour_id = t.id WHERE f.user_id = ? ORDER BY f.created_at DESC`,
    [req.user.id],
    (err, rows) => {
      if (err) return res.status(500).json({ message: 'Không lấy được danh sách yêu thích.' });
      res.json(rows);
    }
  );
});

app.post('/api/favorites/:tourId', auth, (req, res) => {
  db.run(
    'INSERT OR IGNORE INTO favorites (user_id, tour_id) VALUES (?, ?)',
    [req.user.id, req.params.tourId],
    function (err) {
      if (err) return res.status(500).json({ message: 'Không thể thêm yêu thích.' });
      res.json({ message: 'Đã thêm vào danh sách yêu thích.' });
    }
  );
});

app.delete('/api/favorites/:tourId', auth, (req, res) => {
  db.run(
    'DELETE FROM favorites WHERE user_id = ? AND tour_id = ?',
    [req.user.id, req.params.tourId],
    function (err) {
      if (err) return res.status(500).json({ message: 'Không thể xóa yêu thích.' });
      res.json({ message: 'Đã xóa khỏi danh sách yêu thích.' });
    }
  );
});

app.get('/api/history', auth, (req, res) => {
  db.all(
    'SELECT * FROM chat_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 20',
    [req.user.id],
    (err, rows) => {
      if (err) return res.status(500).json({ message: 'Không lấy được lịch sử chat.' });
      res.json(rows);
    }
  );
});
app.delete('/api/history', auth, (req, res) => {
  db.run(
    "DELETE FROM chat_history WHERE user_id = ?",
    [req.user.id],
    function (err) {
      if (err) return res.status(500).json({ message: "Không xóa được lịch sử." });
      res.json({ message: "Đã xóa toàn bộ lịch sử." });
    }
  );
});
app.post('/api/history', auth, (req, res) => {
  const { question, answer } = req.body;
  db.run(
    'INSERT INTO chat_history (user_id, question, answer) VALUES (?, ?, ?)',
    [req.user.id, question || '', answer || ''],
    function (err) {
      if (err) return res.status(500).json({ message: 'Không lưu được lịch sử chat.' });
      res.json({ ok: true });
    }
  );
});

app.get('/api/admin/tours', auth, adminOnly, (_req, res) => {
  db.all('SELECT * FROM tours ORDER BY created_at DESC', (err, rows) => {
    if (err) return res.status(500).json({ message: 'Không lấy được dữ liệu tour.' });
    res.json(rows);
  });
});

app.post('/api/admin/tours', auth, adminOnly, (req, res) => {
  const { name, destination, duration, price, category, description, imageUrl, featured } = req.body;
  if (!name || !destination || !duration || !price || !category || !description) {
    return res.status(400).json({ message: 'Thiếu dữ liệu tour.' });
  }
  db.run(
    `INSERT INTO tours (name, destination, duration, price, category, description, image_url, featured)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [name, destination, duration, Number(price), category, description, imageUrl || '', featured ? 1 : 0],
    function (err) {
      if (err) return res.status(500).json({ message: 'Không thêm được tour.' });
      res.json({ message: 'Đã thêm tour mới.', id: this.lastID });
    }
  );
});

app.put('/api/admin/tours/:id', auth, adminOnly, (req, res) => {
  const { name, destination, duration, price, category, description, imageUrl, featured } = req.body;
  db.run(
    `UPDATE tours SET name=?, destination=?, duration=?, price=?, category=?, description=?, image_url=?, featured=? WHERE id=?`,
    [name, destination, duration, Number(price), category, description, imageUrl || '', featured ? 1 : 0, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ message: 'Không cập nhật được tour.' });
      res.json({ message: 'Đã cập nhật tour.' });
    }
  );
});

app.delete('/api/admin/tours/:id', auth, adminOnly, (req, res) => {
  db.run('DELETE FROM tours WHERE id = ?', [req.params.id], function (err) {
    if (err) return res.status(500).json({ message: 'Không xóa được tour.' });
    res.json({ message: 'Đã xóa tour.' });
  });
});
app.post("/api/chat", async (req, res) => {
  const userMessage = req.body.message || "";

  try {
    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        contents: [
          {
            parts: [
              {
                text:
                  "Bạn là chatbot tư vấn tour du lịch. Hãy trả lời bằng tiếng Việt, ngắn gọn, rõ ràng, hữu ích. " +
                  "Nếu người dùng hỏi về điểm đến, thời gian, ngân sách thì hãy tư vấn tour phù hợp. Câu hỏi: " +
                  userMessage,
              },
            ],
          },
        ],
      }
    );

    const reply =
      response.data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Mình chưa có câu trả lời phù hợp.";

    res.json({ reply });
  } catch (error) {
  console.error("Gemini error:", error.response?.data || error.message);

  res.status(500).json({
    reply: "❌ Lỗi Gemini",
    debug: error.response?.data || error.message
  });
}
});
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`A+ app running at http://localhost:${PORT}`);
});