const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// SQLite 데이터베이스 초기화
const db = new sqlite3.Database(path.join(__dirname, 'chat.db'), (err) => {
  if (err) {
    console.error('데이터베이스 연결 오류:', err);
  } else {
    console.log('SQLite 데이터베이스 연결 성공');
  }
});

// 테이블 생성
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS rooms (
      id TEXT PRIMARY KEY,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      user_count INTEGER DEFAULT 0
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_id TEXT NOT NULL,
      username TEXT NOT NULL,
      message TEXT NOT NULL,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (room_id) REFERENCES rooms(id)
    )
  `);

  db.run(`CREATE INDEX IF NOT EXISTS idx_room_id ON messages(room_id)`);
});

// 채팅방 생성
const createRoom = (roomId, callback) => {
  db.run('INSERT INTO rooms (id) VALUES (?)', [roomId], callback);
};

// 채팅방 존재 여부 확인
const roomExists = (roomId, callback) => {
  db.get('SELECT id FROM rooms WHERE id = ?', [roomId], (err, row) => {
    if (err) {
      callback(err, false);
    } else {
      callback(null, row !== undefined);
    }
  });
};

// 채팅방 사용자 수 업데이트
const updateUserCount = (roomId, count, callback) => {
  db.run('UPDATE rooms SET user_count = ? WHERE id = ?', [count, roomId], callback);
};

// 채팅방 사용자 수 조회
const getUserCount = (roomId, callback) => {
  db.get('SELECT user_count FROM rooms WHERE id = ?', [roomId], (err, row) => {
    if (err) {
      callback(err, 0);
    } else {
      callback(null, row ? row.user_count : 0);
    }
  });
};

// 메시지 저장
const saveMessage = (roomId, username, message, callback) => {
  db.run(
    'INSERT INTO messages (room_id, username, message) VALUES (?, ?, ?)',
    [roomId, username, message],
    callback
  );
};

// 채팅방의 모든 메시지 조회
const getMessages = (roomId, callback) => {
  db.all(
    'SELECT * FROM messages WHERE room_id = ? ORDER BY timestamp ASC',
    [roomId],
    callback
  );
};

module.exports = {
  db,
  createRoom,
  roomExists,
  updateUserCount,
  getUserCount,
  saveMessage,
  getMessages
};
