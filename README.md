# 1:1 채팅 앱

Node.js와 Socket.io를 사용한 실시간 1:1 채팅 애플리케이션입니다.

## 주요 기능

- Admin이 채팅방을 생성하고 URL 공유
- 방당 최대 2명만 접속 가능
- 실시간 메시지 전송
- SQLite를 사용한 메시지 영구 저장
- 이전 대화 내역 자동 로드
- 사용자 입장/퇴장 알림
- 현재 접속 인원 표시

## 설치 방법

```bash
# 의존성 설치
npm install
```

## 실행 방법

```bash
# 개발 모드 (nodemon)
npm run dev

# 프로덕션 모드
npm start
```

서버가 시작되면 `http://localhost:3000`으로 접속하세요.

## 사용 방법

1. **Admin 페이지** (`http://localhost:3000`)
   - "새 채팅방 만들기" 버튼 클릭
   - 생성된 URL 복사
   - 상대방에게 URL 공유

2. **채팅 페이지**
   - 공유받은 URL로 접속
   - 이름 입력 후 입장
   - 실시간 채팅 시작

## 프로젝트 구조

```
chat-app/
├── server.js              # Express + Socket.io 서버
├── package.json           # 프로젝트 설정
├── database/
│   ├── db.js             # SQLite 데이터베이스 설정
│   └── chat.db           # SQLite 데이터베이스 파일 (자동 생성)
└── public/
    ├── admin.html        # 관리자 페이지
    └── chat.html         # 채팅 클라이언트 페이지
```

## 기술 스택

- **Backend**: Node.js, Express
- **실시간 통신**: Socket.io
- **데이터베이스**: SQLite (better-sqlite3)
- **고유 ID 생성**: UUID
- **Frontend**: HTML, CSS, JavaScript

## API 엔드포인트

- `POST /api/create-room` - 새 채팅방 생성
- `GET /api/messages/:roomId` - 채팅방 메시지 조회
- `GET /chat/:roomId` - 채팅 페이지 접속

## Socket.io 이벤트

### Client → Server
- `join-room` - 채팅방 입장
- `send-message` - 메시지 전송

### Server → Client
- `joined` - 입장 완료
- `previous-messages` - 이전 메시지 전송
- `user-joined` - 다른 사용자 입장
- `user-left` - 사용자 퇴장
- `new-message` - 새 메시지 수신
- `room-full` - 방이 가득 참
- `error` - 오류 발생

## 데이터베이스 스키마

### rooms 테이블
- `id` (TEXT) - 채팅방 고유 ID
- `created_at` (DATETIME) - 생성 시간
- `user_count` (INTEGER) - 현재 접속자 수

### messages 테이블
- `id` (INTEGER) - 메시지 ID
- `room_id` (TEXT) - 채팅방 ID
- `username` (TEXT) - 사용자 이름
- `message` (TEXT) - 메시지 내용
- `timestamp` (DATETIME) - 전송 시간

## 주의사항

- 한 채팅방에는 최대 2명만 접속할 수 있습니다
- 채팅방 URL은 한 번 생성되면 계속 사용 가능합니다
- 모든 메시지는 SQLite에 영구 저장됩니다
- 포트는 기본적으로 3000을 사용하며, 환경 변수 `PORT`로 변경 가능합니다
