const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);
const path = require('path');
const {
  createRoom,
  roomExists,
  updateUserCount,
  getUserCount,
  saveMessage,
  getMessages
} = require('./database/db');

const PORT = process.env.PORT || 3000;

// 6글자 대문자 알파벳 랜덤 생성
function generateRoomId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// 방당 활성 사용자 추적 (메모리)
const roomUsers = new Map();

// 정적 파일 제공
app.use(express.static('public'));
app.use(express.json());

// 라우트
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/chat/:roomId', (req, res) => {
  const roomId = req.params.roomId;

  roomExists(roomId, (err, exists) => {
    if (err || !exists) {
      return res.status(404).send('채팅방을 찾을 수 없습니다.');
    }
    res.sendFile(path.join(__dirname, 'public', 'chat.html'));
  });
});

// 새 채팅방 생성 API
app.post('/api/create-room', (req, res) => {
  const roomId = generateRoomId();

  createRoom(roomId, (err) => {
    if (err) {
      return res.status(500).json({ error: '채팅방 생성 실패' });
    }
    const roomUrl = `${req.protocol}://${req.get('host')}/chat/${roomId}`;
    res.json({ roomId, roomUrl });
  });
});

// 채팅방 메시지 조회 API
app.get('/api/messages/:roomId', (req, res) => {
  const roomId = req.params.roomId;

  roomExists(roomId, (err, exists) => {
    if (err || !exists) {
      return res.status(404).json({ error: '채팅방을 찾을 수 없습니다.' });
    }

    getMessages(roomId, (err, messages) => {
      if (err) {
        return res.status(500).json({ error: '메시지 조회 실패' });
      }
      res.json({ messages });
    });
  });
});

// Socket.io 연결 처리
io.on('connection', (socket) => {
  console.log('새 사용자 연결:', socket.id);

  // 채팅방 입장
  socket.on('join-room', ({ roomId, username }) => {
    roomExists(roomId, (err, exists) => {
      if (err || !exists) {
        socket.emit('error', '존재하지 않는 채팅방입니다.');
        return;
      }

      // 방에 현재 연결된 사용자 수 확인
      if (!roomUsers.has(roomId)) {
        roomUsers.set(roomId, new Set());
      }

      const currentUsers = roomUsers.get(roomId);

      if (currentUsers.size >= 2 && !currentUsers.has(socket.id)) {
        socket.emit('room-full', '채팅방이 가득 찼습니다. (최대 2명)');
        return;
      }

      // 사용자 추가
      currentUsers.add(socket.id);
      socket.join(roomId);
      socket.roomId = roomId;
      socket.username = username;

      // DB 업데이트
      updateUserCount(roomId, currentUsers.size, (err) => {
        if (err) console.error('사용자 수 업데이트 오류:', err);
      });

      // 입장 알림
      socket.emit('joined', { roomId, username });
      socket.to(roomId).emit('user-joined', { username, userCount: currentUsers.size });

      // 이전 메시지 전송
      getMessages(roomId, (err, messages) => {
        if (!err && messages) {
          socket.emit('previous-messages', messages);
        }
      });

      console.log(`${username}님이 방 ${roomId}에 입장 (${currentUsers.size}/2)`);
    });
  });

  // 메시지 전송
  socket.on('send-message', ({ roomId, username, message }) => {
    if (!roomId || !username || !message) {
      return;
    }

    // 메시지 저장
    saveMessage(roomId, username, message, (err) => {
      if (err) {
        console.error('메시지 저장 오류:', err);
        return;
      }

      // 메시지 브로드캐스트
      const messageData = {
        username,
        message,
        timestamp: new Date().toISOString()
      };

      io.to(roomId).emit('new-message', messageData);
    });
  });

  // 연결 해제
  socket.on('disconnect', () => {
    if (socket.roomId) {
      const currentUsers = roomUsers.get(socket.roomId);

      if (currentUsers) {
        currentUsers.delete(socket.id);

        if (currentUsers.size === 0) {
          roomUsers.delete(socket.roomId);
        }

        // DB 업데이트
        updateUserCount(socket.roomId, currentUsers.size, (err) => {
          if (err) console.error('사용자 수 업데이트 오류:', err);
        });

        // 퇴장 알림
        socket.to(socket.roomId).emit('user-left', {
          username: socket.username,
          userCount: currentUsers.size
        });

        console.log(`${socket.username}님이 방 ${socket.roomId}에서 퇴장 (${currentUsers.size}/2)`);
      }
    }

    console.log('사용자 연결 해제:', socket.id);
  });
});

http.listen(PORT, () => {
  console.log(`서버가 포트 ${PORT}에서 실행 중입니다.`);
  console.log(`http://localhost:${PORT}`);
});
