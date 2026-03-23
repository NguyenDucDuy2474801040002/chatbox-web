const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');

const db = new sqlite3.Database('./travel_a_plus.db');

function seedAdmin() {
  const passwordHash = bcrypt.hashSync('admin123', 10);
  db.run(
    `INSERT OR IGNORE INTO users (full_name, email, password, role) VALUES (?, ?, ?, ?)`,
    ['Administrator', 'admin@travelbot.com', passwordHash, 'admin']
  );
}

function seedTours() {
  db.get('SELECT COUNT(*) AS count FROM tours', (err, row) => {
    if (err) return console.error(err.message);
    if (row.count > 0) return;

    const stmt = db.prepare(`
      INSERT INTO tours (name, destination, duration, price, category, description, image_url, featured)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    [
      ['Đà Lạt Săn Mây Premium', 'Đà Lạt', '3 ngày 2 đêm', 4590000, 'Nghỉ dưỡng', 'Check-in đồi chè, săn mây Cầu Đất, hồ Tuyền Lâm, chợ đêm và cà phê view đồi.', 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&q=80', 1],
      ['Phú Quốc Resort Biển Đảo', 'Phú Quốc', '4 ngày 3 đêm', 8990000, 'Biển', 'Bãi Sao, Hòn Thơm, cáp treo, nghỉ dưỡng resort và hải sản địa phương.', 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80', 1],
      ['Đà Nẵng - Hội An Gia Đình', 'Đà Nẵng', '3 ngày 2 đêm', 6290000, 'Gia đình', 'Biển Mỹ Khê, Bà Nà Hills, Hội An, lịch trình nhẹ nhàng phù hợp gia đình.', 'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1200&q=80', 1],
      ['Nha Trang Cuối Tuần', 'Nha Trang', '3 ngày 2 đêm', 5790000, 'Biển', 'Tắm biển, VinWonders, food tour hải sản và nghỉ dưỡng cuối tuần.', 'https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1200&q=80', 0],
      ['Sa Pa Khám Phá Núi Rừng', 'Sa Pa', '3 ngày 2 đêm', 5390000, 'Khám phá', 'Fansipan, Cát Cát, chợ đêm Sa Pa, trải nghiệm không khí vùng cao.', 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80', 0],
      ['Quy Nhơn Chill & Food Tour', 'Quy Nhơn', '3 ngày 2 đêm', 4890000, 'Cặp đôi', 'Kỳ Co, Eo Gió, food tour và không gian biển yên bình cho cặp đôi.', 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80', 0]
    ].forEach((tour) => stmt.run(tour));

    stmt.finalize();
  });
}

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS tours (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      destination TEXT NOT NULL,
      duration TEXT NOT NULL,
      price INTEGER NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      image_url TEXT,
      featured INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS favorites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      tour_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, tour_id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS chat_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      question TEXT,
      answer TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  seedAdmin();
  seedTours();
});

module.exports = db;
