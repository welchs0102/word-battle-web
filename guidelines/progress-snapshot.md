# Word Battle Web — 작업 스냅샷

> 마지막 업데이트: 2026-04-17
> 이 문서는 작업을 잠시 중단했다가 **나중에 이어서 진행할 때 Claude Code에 바로 붙여줄 수 있는 핸드오프 노트**.

---

## 지금 어디까지 됐나 (Section 기준)

| Section | 내용 | 상태 |
|---|---|---|
| 0 | Next.js 16 App Router + Tailwind v4 + Framer Motion + Zustand 셋업 | ✅ |
| 1 | 만화풍 디자인 토큰 (배경/노랑/빨강/파랑, `.wb-card`/`.wb-btn`, Black Han Sans) | ✅ |
| 2 | 타이틀 화면 (`app/page.tsx`), 난이도 선택 → `/battle` 라우팅 | ✅ |
| 3 | 엔진 포팅 (`lib/engine/` — dictionary/rules/game, fetch 기반 사전 로딩) | ✅ |
| 4 | Zustand 스토어 (`lib/store/battleStore.ts`, 엔진 호출 → events 큐 번역) | ✅ |
| 5 | HPBar + ScreenShake (피격/적중/K.O. 타격감 분화, HP 파편 연출) | ✅ |
| 6 | WordStrike + HitEffect + MissEffect (단어 발사/명중/실패 오버레이) | ✅ |
| 7 | TurnTimer + WordInput (IME 안전), 턴 오케스트레이션, ChatLog로 기록 | ✅ |
| 7.5 | ChatLog 말풍선 UX, 단어 탭 → 네이버 국어사전 | ✅ |
| 8 | KOScreen (K.O. 연출 + 다시하기/난이도 바꾸기 + 단어 뜻 보기) | ✅ |
| 9 | 최종 통합: 데모 툴바 제거, 채팅 UI 개편, 폴리싱 | ✅ |

---

## Section 9에서 수정된 것들

- **데모 툴바 제거**: `ShakeDemoToolbar` 및 관련 함수 전부 삭제
- **봇 턴 버그 수정**: 봇 실패 시 턴이 넘어가는 문제 → 재시도 루프(최대 3회), `wordLog`로 화자 추적
- **채팅 UI 개편**: 카카오톡 스타일 — 입력 하단, 메시지 아래→위 쌓임, 자동 스크롤
- **레이아웃 방향 통일**: BOT 왼쪽 / YOU 오른쪽, 공격 방향도 맞춤
- **타이머 양턴 카운트다운**: 봇 턴에도 시간 표시, 레이스 컨디션 방지
- **K.O. 화면 개선**: 회전 배경 200vmax 풀 커버, 단어 뜻 보기 섹션 추가
- **Logo 컴포넌트**: 공유 로고, 배틀 페이지 상단에서 홈 링크
- **봇 튜닝**: easy 1~3초, hard 0.8~1.8초, 랜덤 포기 제거

---

## 파일 지도

### 엔진 (순수 TS, 브라우저/노드 공용)
- `lib/engine/dictionary.ts` — fetch 기반 Dictionary, `wordsByHead` 맵으로 봇 후보 검색
- `lib/engine/rules.ts` — 두음법칙, 한방 단어, 재사용 금지, `getAcceptableHeads()` export
- `lib/engine/game.ts` — `Battle` 클래스 (1주차 그대로 포팅)
- `lib/bot/bot.ts` — easy(랜덤) / hard(followup 카운트 스코어링)

### 상태
- `lib/store/battleStore.ts` — Zustand. `wordLog`로 화자 추적. 봇 재시도 루프 포함.

### 페이지
- `app/layout.tsx` — Black Han Sans + Noto Sans KR
- `app/globals.css` — 팔레트/카드/버튼 토큰
- `app/page.tsx` — 타이틀/난이도 선택
- `app/battle/page.tsx` — 전투 화면 (채팅 UI, h-dvh 풀 뷰포트)

### 컴포넌트
- `components/Logo.tsx` — 공유 로고 (lg/sm), sm은 홈 링크
- `components/HPBar.tsx` — 스프링 바 + 파편 튐 + 저체력 떨림
- `components/ScreenShake.tsx` — self/enemy/ko 3프리셋
- `components/WordStrike.tsx` — charge→hold→fly→hit, 방향 BOT←→YOU
- `components/HitEffect.tsx` — 의성어, 별, 방사선, 임팩트 링
- `components/MissEffect.tsx` — 단어 확대→빨강→X 마크→이유 자막
- `components/TurnTimer.tsx` — 컴팩트 인라인, 양턴 카운트다운
- `components/WordInput.tsx` — `isComposing` 가드로 IME 안전 Enter
- `components/ChatLog.tsx` — 카카오톡 스타일, 아래→위 쌓임, 탭→네이버 사전
- `components/KOScreen.tsx` — K.O. 컷 + 단어 뜻 보기 + 버튼

---

## 핵심 설계 원칙 (회귀 방지용)

- **엔진은 순수, 스토어는 번역기**. 3주차에 서버 응답으로 갈아끼우기 쉬움.
- **애니메이션 이벤트는 단발성 큐**. `processingRef` + `find()` + `consumeEvent()` 패턴 유지.
- **플래시/쉐이크는 `useAnimationControls`**. React state + setTimeout은 re-render 시 cleanup으로 끊김.
- **IME Enter**: `e.nativeEvent.isComposing`로 가드.
- **타이머 리셋**: 부모에서 `key` 바꿔 remount.
- **공격 방향**: BOT(왼쪽) / YOU(오른쪽). target=1→왼쪽, target=0→오른쪽.
- **wordLog**: 화자 추적은 인덱스 기반이 아닌 `speaker` 필드로.
