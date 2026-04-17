# Word Battle — 3주차 브리프: 실시간 멀티플레이

> 작성: 2026-04-17
> 전제: 2주차까지 싱글플레이(봇 대전) 완성. 엔진·스토어·UI 안정.

---

## 목표

**브라우저 두 대를 열면 1:1 끝말잇기 실시간 대전이 되는 것.**
봇 대전도 유지한다(오프라인 플레이).

---

## 핵심 결정

### 서버 기술 스택

| 선택지 | 장단점 |
|---|---|
| **Next.js Route Handler + WebSocket (Socket.IO / Partykit)** | App Router 안에서 소켓 서버를 함께 돌림. 배포 단순. |
| **별도 Node 서버 (Express/Fastify + ws)** | 소켓 전용 서버. Next.js는 프론트만. 스케일 분리 쉬움. |
| **Partykit (Cloudflare Durable Objects 기반)** | 방 단위 상태 관리가 내장. 엣지 배포. 무료 티어 넉넉. |

**추천: Partykit** — 방(room) 개념이 1:1 대전과 딱 맞고, 엣지에서 돌아 레이턴시 낮음. 프론트는 기존 Next.js 그대로.

### 게임 상태 소유권

현재 구조: `Battle` 클래스가 클라이언트에서 상태를 소유.
멀티플레이: **서버가 Battle을 소유**, 클라이언트는 이벤트만 받아서 UI 갱신.

```
[Player A]                [Server (Partykit)]             [Player B]
    │ submit("사과")  ──→      │                                │
    │                          │ Battle.submit()                │
    │                          │ → accepted                     │
    │  ←── event: submit ──    │ ── event: submit ──→           │
    │  ←── event: hit    ──    │ ── event: hit    ──→           │
    │  ←── projected state ──  │ ── projected state ──→         │
```

**스토어 변경 범위**: `runBotTurn`, `submitPlayerWord`, `timeout` 내부의 `battle.submit()` / `battle.timeout()` 호출을 서버 메시지 송수신으로 교체. `project()` 헬퍼와 events 큐 구조는 그대로 유지.

---

## Section 분할 (예상)

| Section | 내용 | 예상 분량 |
|---|---|---|
| 10 | Partykit 셋업 + 방 생성/참여 API | 반나절 |
| 11 | 서버에 Battle 엔진 이식, 메시지 프로토콜 정의 | 반나절 |
| 12 | 클라이언트 소켓 연결 + 스토어 분기 (로컬 봇 vs 서버) | 하루 |
| 13 | 매칭 UI — 방 코드 입력 or 랜덤 매칭 | 반나절 |
| 14 | 타이머 서버 권위 — 서버가 제한시간을 돌리고 클라이언트 타이머는 표시용 | 반나절 |
| 15 | 연결 끊김 처리 — 재접속, 포기, 타임아웃 | 반나절 |
| 16 | 통합 플레이테스트 + 폴리싱 | 하루 |

---

## 메시지 프로토콜 (초안)

### 클라이언트 → 서버

```typescript
type ClientMsg =
  | { type: 'join'; name: string }
  | { type: 'submit'; word: string }
  | { type: 'rematch' };
```

### 서버 → 클라이언트

```typescript
type ServerMsg =
  | { type: 'waiting' }                              // 상대 대기 중
  | { type: 'start'; you: 0 | 1; state: GameState }  // 게임 시작, 당신은 몇 번 플레이어
  | { type: 'event'; event: BattleEvent }             // 연출 이벤트
  | { type: 'state'; state: GameState }               // 전체 상태 동기화
  | { type: 'ended'; winner: 0 | 1 };                 // 게임 종료

type GameState = {
  players: [UIPlayer, UIPlayer];
  currentTurn: 0 | 1;
  prevWord: string | null;
  wordLog: WordLogEntry[];
  timerLeft: number;
};
```

---

## 스토어 리팩터 방향

현재 `battleStore.ts`는 `Battle` 인스턴스를 직접 호출한다.
멀티플레이에서는 두 가지 모드를 분기:

```
useBattleStore
  ├─ mode: 'bot'    → 기존 로직 (Battle 로컬 실행)
  └─ mode: 'online' → 소켓으로 submit 전송, 서버 이벤트로 상태 갱신
```

**공유되는 것**: `events` 큐, `project()`, UI 컴포넌트 전부.
**달라지는 것**: `submitPlayerWord`, `runBotTurn`(온라인에선 불필요), `timeout`(서버 권위).

---

## 사전(Dictionary) 처리

현재: 클라이언트가 3.5MB words.txt를 fetch.
멀티플레이: **서버가 사전을 보유**. 클라이언트는 사전 없이도 동작(서버가 유효성 검증).
봇 모드에서만 클라이언트 사전 로딩 유지.

---

## 매칭 UI (Section 13)

타이틀 화면에 세 번째 버튼 추가:

```
[EASY 봇]
[HARD 봇]
[온라인 대전]  ← 새로 추가
```

온라인 대전 진입 시:
1. 이름 입력 (기본값: 랜덤 닉네임)
2. "방 만들기" → 4자리 코드 표시 + 대기
3. "방 참여" → 코드 입력 → 입장
4. (추후) "랜덤 매칭" → 서버가 짝을 지어줌

---

## 연결 끊김 처리 (Section 15)

- 상대가 5초 이상 무응답 → "상대 연결 확인 중…" 표시
- 15초 이상 무응답 → 자동 패배 처리
- 재접속 시 서버가 현재 GameState를 전송 → UI 복원
- 한쪽이 탭을 닫으면 Partykit `onClose`에서 타이머 시작

---

## 건드리지 않는 것

- 엔진(`lib/engine/`) — 서버에 그대로 복사. API 변경 없음.
- UI 컴포넌트 — 이벤트 큐 기반이라 소스 불문. 수정 없음.
- 봇 AI — 오프라인 모드에서 그대로 사용. 수정 없음.
- CSS / 디자인 토큰 — 변경 없음.

---

## 리스크

| 리스크 | 대응 |
|---|---|
| Partykit 무료 티어 제한 | 동시 접속 100명까지 무료. 프로토타입엔 충분. |
| 타이머 드리프트 (네트워크 지연) | 서버 타이머 기준 + 클라이언트 보정. 1초 단위라 큰 문제 안 됨. |
| 사전 파일 서버 메모리 | ~3.5MB. Partykit Durable Object 메모리 128MB 내. |
| 두 탭으로 혼자 테스트 시 혼동 | 시크릿 모드 활용. 닉네임 표시로 구분. |
