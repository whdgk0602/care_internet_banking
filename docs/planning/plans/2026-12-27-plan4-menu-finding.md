# 계획 4: 메뉴 찾기 — "무엇을 하고 싶으세요?"에서 그 기능까지 길 안내

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 실제 앱처럼 복잡한 가상 은행 앱(늘봄뱅크)에서, 어르신이 고르거나 말한 할 일(목적지 4개)까지 한 단계씩 길을 안내하고, 길을 잃으면 되돌아오게 돕는다. 앱별 경로는 AI 초안 + 사람 승인으로 만든다.

**Architecture:** 화면을 아는 새 순수 상태 머신 `navigatorMachine`이 지금 화면(제목·팝업 여부·보이는 요소)과 승인된 경로 연결표를 보고 `onPath / popup / offPath / arrived`를 정한다. 안내 화면은 탭을 막지 않고 가리키기와 말풍선만 한다(길을 잃어 보는 것도 연습). 경로 연결표는 세 부분이 나눠 만든다: 화면 수집이 **화면 사이 연결(지도)**을 기록하고, AI가 **목적지가 어느 화면인지**(뜻)만 정하고, 서버가 지도에서 **최단 경로**를 계산한다. 사람이 승인한다.

**Tech Stack:** 계획 1~3과 같음 (Spring Boot 4.2.1 · Java 17 · JPA · Flyway · Postgres 16 / Next.js 16.5.3 · React 19 · Tailwind 4 · Vitest). 새로 쓰는 것: 브라우저 Web Speech API(`ko-KR`).

**Spec:** `docs/planning/specs/2026-12-27-menu-finding-design.md` (상위: `2026-12-18-senior-banking-guide-design.md`)

## Global Constraints

- 계획 1~3의 Global Constraints 전부 유지: 가상 은행만, 상단 `연습용 · 진짜 돈이 아니에요` 고정, 개인정보 미수집, 익명 측정, 본문 20px·버튼 56px 이상, 관리 API는 `@AdminOnly` + `X-Admin-Token`, AI에 3자리 이상 숫자·정답 값·`guideKey`를 보내지 않음, 커밋에 Claude 서명 금지, Claude 작업 파일 커밋 금지.
- 앱 이름은 `늘봄뱅크 (가상)`, 앱 ID는 `neulbom-bank`. 실존 은행의 이름·로고·색·배치를 쓰지 않는다.
- 목적지 키와 버튼 문구는 이 넷으로 고정한다: `transfer` "돈 보내기", `balance` "잔액 보기", `history` "거래내역 보기", `bills` "공과금 내기".
- 메뉴 찾기 시나리오 ID는 `find-menu`. 측정 이벤트의 `scenarioId`, AI 캐시의 `scenario_id`에 쓴다.
- 목적지 4개 말고 다른 메뉴는 공용 빈 화면(제목 `연습용 앱이라 비어 있어요`)으로 간다. 기능을 구현하지 않는다(클론 반목표).
- 안내는 **탭을 막지 않는다.** 이체 안내(`GuideProvider`)의 잘못 누름 차단을 메뉴 찾기에 쓰지 않는다.
- 말한 문장은 저장하지 않는다. AI 분류에는 숫자를 가린 문장만, 100자 이하로 보낸다. 측정에는 고른 방법(`button`/`keyword`/`ai`)만 남긴다.
- 공개 API인 말하기 분류는 서버에서 횟수를 제한한다(아래 Task 6). 실제 AI 호출은 사용자 승인 후에만 한다.
- 브랜치 `feat/plan4-menu-finding`. 작업마다 커밋·푸시, `docs/portfolio/dev-log.md`에 섹션과 표 행 추가(다음 커밋에서 이전 행 해시 채움). main 병합은 전체 리뷰 뒤 사용자 확인.

## Review Focus

1. **다른 길로 앞질러 옴** (홈 퀵메뉴로 바로 '입출금내역'에 가는 등) → 안내가 멈추지 않고 그 자리에서 이어지거나 바로 도착이 된다. → Task 1 테스트.
2. **팝업 위의 팝업 / 팝업을 닫지 않고 뒤의 버튼을 누름** → 팝업이 떠 있는 동안은 늘 닫기를 가리킨다. 닫으면 원래 안내로 돌아온다. → Task 1·2 테스트.
3. **지도에 길이 없는 목적지 / AI가 없는 화면 제목을 답함** → 초안에서 그 목적지가 빠지고 이유가 보이며 승인이 막힌다. 지어낸 경로가 저장되지 않는다. → Task 4·5 테스트.
4. **음성 인식이 없는 브라우저 / 말을 못 알아들음 / AI 불가** → 마이크 버튼이 숨거나 "아래 버튼에서 골라 주세요"로 끝나고, 큰 버튼은 언제나 쓸 수 있다. → Task 6 테스트.
5. **같은 제목의 다른 화면** (빈 메뉴 화면 여러 번, 팝업 열림/닫힘 같은 제목) → 화면 정체는 `제목 + 팝업 여부`로 정하고, 빈 메뉴 화면은 하나의 길 밖 화면으로 다룬다. 순환 링크가 있어도 경로 계산이 끝난다. → Task 3·4 테스트.

## 공용 데이터 형식 (Task 1에서 만들고 이후 모든 작업이 따름)

```ts
// frontend/src/nav/types.ts
export type DestinationKey = "transfer" | "balance" | "history" | "bills";
export type Destination = { key: DestinationKey; label: string; emoji: string; description: string };
export type NavStep = { screen: string; elementRef: string };          // 이 화면에서 이 요소를 누른다
export type NavRoute = { destination: DestinationKey; targetScreen: string; steps: NavStep[]; confidence?: number };
export type NavMapping = { id: number; appId: string; routes: NavRoute[]; source: "MANUAL" | "AI" };
export type ScreenNow = { title: string; popup: boolean; refs: string[] }; // 지금 화면 (locator.takeSnapshot에서)
export type ClueKind = "menu" | "search" | "tab" | "back" | "close" | "item";
```

서버의 `NavRoute`/`NavStep` 레코드와 JSON 필드 이름이 같다. 단서 종류는 경로에 저장하지 않고 **프론트가 요소 이름으로 그때그때 정한다**(`clueOf`). 스펙 5.3의 "경로[화면, 누를 요소, 단서 종류]"를 이렇게 줄였다: 단서는 앱 데이터가 아니라 공통 규칙이라 서버에 둘 이유가 없다.

---

### Task 1: 네비게이터 상태 머신 + 단서 규칙 (프론트, 순수 로직)

**Files:**
- Create: `frontend/src/nav/types.ts`, `frontend/src/nav/destinations.ts`, `frontend/src/nav/clues.ts`, `frontend/src/nav/navigatorMachine.ts`
- Test: `frontend/src/nav/clues.test.ts`, `frontend/src/nav/navigatorMachine.test.ts`

**Interfaces:**
- Produces:
  - `DESTINATIONS: Destination[]` (위 4개, 순서 고정)
  - `clueOf(ref: string): ClueKind` — 이름 규칙: `전체메뉴|메뉴|≡` → menu, `검색` → search, `뒤로` → back, `닫기|오늘 하루 보지 않기|X` → close, `@button:` 중 하단 탭(이름이 `홈|조회|이체|상품|전체`) → tab, 나머지 item.
  - `clueText(kind: ClueKind, name: string): string` — 예: menu → "≡ 모양은 '전체 메뉴'예요. 다른 은행 앱에도 있어요.", back → "여기는 다른 화면이에요. 왼쪽 위 ←를 눌러 돌아가요.", close → "광고예요. X나 '닫기'를 누르면 사라져요.", item → "'{name}'을 눌러요."
  - `createNavigator({ route, emit }): Navigator` with `update(now: ScreenNow): NavState`, `onTap(ref: string | null): void`, `state(): NavState`, `subscribe(fn)`.
  - `NavState = { kind: "onPath" | "popup" | "offPath" | "arrived"; pointRef: string | null; text: string; taps: number; offPathCount: number }`
  - `emit(type: "nav_started" | "nav_off_path" | "nav_recovered" | "nav_popup_closed" | "nav_arrived", detail?: string)`

- [ ] **Step 1: 실패하는 테스트 작성** — `navigatorMachine.test.ts`, 경로 픽스처 `홈 →(@button:전체메뉴) 전체메뉴 →(@button:입출금내역) 입출금내역`:
  - `points at the route element on a route screen` — 홈에서 `kind: "onPath"`, `pointRef: "@button:전체메뉴"`, 텍스트에 "전체 메뉴".
  - `jumps ahead when a later route screen is reached another way` — 홈에서 바로 `입출금내역` 화면이 오면 `arrived`.
  - `points at close while a popup is shown, then resumes` — `popup: true`면 `kind: "popup"`, `pointRef`는 화면의 close 요소. 닫힌 화면이 오면 `onPath`로 돌아오고 `nav_popup_closed`가 한 번 나간다.
  - `sends the person back from a screen off the route` — 제목 `연습용 앱이라 비어 있어요`면 `offPath`, `pointRef`는 back 요소, `nav_off_path`에 그 제목이 detail로, `offPathCount` 1.
  - `counts a return to the route as recovered` — offPath 다음 경로 화면이면 `nav_recovered`.
  - `arrives once and reports taps` — 도착 시 `nav_arrived`가 한 번, detail은 누른 횟수(`onTap` 호출 수, 문자열).
  - `offPath with no back element falls back to a plain notice` — back 요소가 없으면 `pointRef: null`, 텍스트 "처음 화면으로 돌아가 볼까요?".
  - `clues.test.ts`: 위 규칙별 1개씩, `@button:홈` → tab, `@button:입출금내역` → item.
- [ ] **Step 2: 실행해 실패 확인** — `cd frontend && npx vitest run src/nav` → FAIL (모듈 없음)
- [ ] **Step 3: 구현** — 판단 순서는 스펙 5.3 그대로(팝업 → 목적지 → 경로 위(뒤쪽 화면 우선) → 길 밖). `nav_started`는 첫 `update`에서 한 번.
- [ ] **Step 4: 통과 확인** — 같은 명령 → PASS, `npx tsc --noEmit` 깨끗함
- [ ] **Step 5: 커밋** — `feat: navigator state machine and clue rules`

### Task 2: 늘봄뱅크 (가상) + 사람이 만든 경로로 끝까지

**Files:**
- Create: `frontend/src/demo/neulbom/NeulbomBank.tsx`, `screens.tsx`, `ui.ts`, `menu.ts` (전체메뉴 카테고리·항목 표), `NeulbomBank.test.tsx`
- Modify: `frontend/src/demo/demoApps.tsx` (`neulbom-bank` 추가, 수집 모드용), `frontend/src/guide/locator.ts`
- Test: `frontend/src/guide/locator.test.ts` (추가)

**Interfaces:**
- Consumes: Task 1 `NavRoute`, `createNavigator`.
- Produces:
  - `NeulbomBank({ onArrive?: () => void })` — 화면 제목(h1)이 화면 정체다: `홈`, `조회`, `이체하기`, `상품`, `전체메뉴`, `메뉴 검색`, `내 계좌`, `입출금내역`, `지로/공과금`, `연습용 앱이라 비어 있어요`, `이벤트 안내`.
  - 시작 팝업은 `role="dialog" aria-modal="true"`, 버튼 `aria-label="닫기"`(X)와 `오늘 하루 보지 않기`.
  - 하위 화면은 왼쪽 위 `aria-label="뒤로 가기"`. 하단 탭은 `<nav aria-label="하단 메뉴">` 안의 버튼 5개. 홈 오른쪽 위 `aria-label="전체메뉴"`.
  - `NEULBOM_HAND_ROUTES: NavRoute[]` (테스트 픽스처, 목적지 4개): transfer `홈 →이체`, balance `홈 →조회 →내 계좌`… (실제 화면 구성대로).
  - `locator.ts`: `takeSnapshot()` 결과에 `popup: boolean` 추가(`[role=dialog][aria-modal=true]`가 보이면 true, 그때 `title`은 그 대화상자의 제목). `refOf(el: Element, root?): string | null` 추가(탭한 요소의 ref, 수집과 안내가 같이 씀).
- [ ] **Step 1: 실패하는 테스트** —
  - `locator.test.ts`: `marks a snapshot taken under a modal dialog as popup`, `refOf returns the same ref takeSnapshot gives`.
  - `NeulbomBank.test.tsx`: `opens with the event popup and closes it`, `every menu outside the four destinations leads to the shared empty screen`, `has no guide keys and no 3+ digit runs in any snapshot`, `reaches each destination by its hand route` (네비게이터를 붙여 4개 목적지 각각 `arrived`까지, 매 화면 `pointRef`가 실제로 `locate()`됨), `the quick menu reaches history another way and the navigator follows`.
- [ ] **Step 2: 실패 확인** — `npx vitest run src/demo/neulbom src/guide/locator.test.ts` → FAIL
- [ ] **Step 3: 구현** — 홈: 광고 배너(자동 넘김은 넣지 않음; 손가락으로 넘기는 카드 3장), 계좌 카드(누르면 `내 계좌`), 퀵메뉴 8개(그중 `입출금내역`, `이체`만 실제 목적지, 나머지는 빈 화면). 전체메뉴: 카테고리 8개 × 3~5개 = 약 30개, 위에 `메뉴 검색` 버튼. 검색 화면은 입력 칸 + 결과 목록(메뉴 이름 부분 일치). 목적지 화면은 연습 값만(가짜 잔액, 가짜 내역 5줄, 공과금 목록 2줄). 이체하기는 첫 화면만(`받는 분 계좌` 칸과 `다음`, 누르면 "이체 연습은 연습장에서 해 볼 수 있어요" 안내). 색은 초록 계열, 실존 은행과 겹치지 않게.
- [ ] **Step 4: 통과 확인** — 위 명령 + `npx vitest run` 전체 + `tsc` + `eslint` → PASS
- [ ] **Step 5: 커밋** — `feat: Neulbom Bank, a busy virtual bank for menu finding`

### Task 3: 화면 사이 연결(지도) 수집 — 프론트 + 백엔드

**Files:**
- Modify: `frontend/src/demo/CaptureRecorder.tsx`, `frontend/src/lib/adminApi.ts`, `backend/.../screen/{ScreenSnapshot,ScreenController,ScreenService,ScreenValidator,AppScreen}.java`
- Create: `backend/.../screen/{ScreenTransition,ScreenTransitionRecord,ScreenTransitionRepository}.java`, `backend/src/main/resources/db/migration/V4__screen_transition.sql`
- Test: `frontend/src/demo/CaptureRecorder.test.tsx`, `frontend/src/lib/adminApi.test.ts`, `backend/.../screen/ScreenControllerTest.java`, `ScreenValidatorTest.java`

**Interfaces:**
- Consumes: Task 2 `refOf`, `takeSnapshot().popup`.
- Produces:
  - 수집 화면 정체 = `title + popup + 정렬된 ref` (기존 keyOf에 popup 추가).
  - 프론트 `putScreens(appId, screens, token, transitions: ScreenTransition[] = [])`, `ScreenTransition = { from: number; elementRef: string; to: number }` (화면 배열 인덱스).
  - 서버 `PUT /api/apps/{appId}/screens` 본문 `{ screens, transitions }` (transitions 생략 가능 → 기존 앱 그대로). `ScreenSnapshot(title, elements, popup)`(popup 생략 시 false).
  - `V4`: `ALTER TABLE app_screen ADD COLUMN popup BOOLEAN NOT NULL DEFAULT FALSE;` + `CREATE TABLE screen_transition (id BIGSERIAL PK, app_id VARCHAR(50) NOT NULL, from_seq INT NOT NULL, element_ref VARCHAR(60) NOT NULL, to_seq INT NOT NULL, UNIQUE(app_id, from_seq, element_ref, to_seq));`
  - `ScreenService.transitions(appId): List<ScreenTransitionRecord(fromSeq, elementRef, toSeq)>`.
  - 검증: `from/to`가 화면 범위 안, `elementRef`가 `from` 화면의 요소 ref 중 하나, 연결 최대 300개, `from == to` 금지.
- [ ] **Step 1: 실패하는 테스트** —
  - 프론트: `records which element led from one screen to the next` (화면 A에서 버튼 탭 → 화면 B 수집 → transitions `[{from:0, elementRef, to:1}]`), `a tap that changes nothing records no transition`, `a tap back to a seen screen records a transition to its index`, `sends transitions with the screens`.
  - 백엔드: `storesTransitionsWithScreens`, `rejectsTransitionFromAnElementNotOnThatScreen`, `rejectsTransitionOutOfRange`, `acceptsScreensWithoutTransitions` (기존 앱 호환), `popupDefaultsToFalse`.
- [ ] **Step 2: 실패 확인** — `npx vitest run src/demo/CaptureRecorder.test.tsx src/lib/adminApi.test.ts`, `./gradlew test --tests "*Screen*"` → FAIL
- [ ] **Step 3: 구현** — 수집기: 문서 캡처 단계 `click`에서 `refOf(target)`와 지금 화면 인덱스를 기억해 두고, 다음에 수집되는(또는 이미 본) 화면이 다르면 연결을 기록. 같은 연결은 한 번만.
- [ ] **Step 4: 통과 확인** — 프론트 전체 `npx vitest run`, 백엔드 `./gradlew test` → PASS
- [ ] **Step 5: 커밋** — `feat: capture which tap leads to which screen`

### Task 4: 경로 계산 (백엔드, 순수 로직)

**Files:**
- Create: `backend/.../nav/{Destination,Destinations,NavStep,NavRoute,RouteFinder}.java`
- Test: `backend/.../nav/RouteFinderTest.java`, `DestinationsTest.java`

**Interfaces:**
- Consumes: Task 3 `AppScreen`(title, popup), `ScreenTransitionRecord`.
- Produces:
  - `Destinations.ALL: List<Destination(key, label, description)>` — 프론트 `DESTINATIONS`와 키·순서 같음.
  - `RouteFinder.find(List<AppScreen> screens, List<ScreenTransitionRecord> transitions, String targetTitle): Optional<List<NavStep>>` — 노드 = `(title, popup)`. 시작 노드 = 팝업이 아닌 첫 화면. 너비 우선 탐색, 팝업 노드와 제목 `연습용 앱이라 비어 있어요` 노드는 경로에 넣지 않는다. 목적지 노드 = `(targetTitle, false)`. 같은 길이면 수집 순서가 앞선 연결 우선(결과가 늘 같게).
- [ ] **Step 1: 실패하는 테스트** — `findsTheShortestRoute`, `prefersEarlierCapturedLinkOnTies`, `skipsPopupAndEmptyScreens`, `endsOnCycles`, `returnsEmptyWhenNoRoute`, `returnsEmptyForUnknownTitle`, `startsAfterTheOpeningPopup`, `destinationsMatchTheFrontendKeys` (`transfer, balance, history, bills` 순서).
- [ ] **Step 2: 실패 확인** — `./gradlew test --tests "*nav*"` → FAIL
- [ ] **Step 3: 구현**
- [ ] **Step 4: 통과 확인** → PASS
- [ ] **Step 5: 커밋** — `feat: shortest route over captured screens`

### Task 5: AI 목적지 찾기 + 경로 연결표 저장·초안 목록·승인 (백엔드)

**Files:**
- Create: `backend/.../ai/OpenRouterClient.java` (기존 `OpenRouterMappingAi`의 HTTP 부분을 옮김), `backend/.../nav/{DestinationAi,NavPrompt,OpenRouterDestinationAi,AiDestinationAnswer,NavMapping,NavMappingRepository,NavMappingService,NavMappingController,NavMappingResult}.java`, `V5__nav_mapping.sql`
- Modify: `backend/.../ai/OpenRouterMappingAi.java` (OpenRouterClient 사용, 동작 그대로)
- Test: `OpenRouterClientTest.java` (기존 OpenRouterMappingAi 테스트의 HTTP 부분 이동), `NavPromptTest.java`, `NavMappingServiceTest.java`, `NavMappingControllerTest.java`

**Interfaces:**
- Consumes: Task 3 `ScreenService.list/transitions`, Task 4 `RouteFinder`, `Destinations`, 기존 `AiDecision` 캐시 테이블, `@AdminOnly`, `AiUnavailableException`.
- Produces:
  - `OpenRouterClient.complete(String system, String user, String schemaName, Map<String,Object> schema): String` — 오류 문구는 지금과 같음(키를 남기지 않음).
  - `DestinationAi.findDestinations(List<ScreenForAi> screens): AiDestinationAnswer(List<Pick(destination, screenTitle, confidence, reason)>)` + `model()`, `promptVersion()`.
  - `NavPrompt.VERSION = "nav-v1"`. 입력: 목적지 4개(key, 설명)와 팝업·빈 화면을 뺀 화면 목록(제목, 요소 role·name, 숫자 가림). 규칙: 목적지마다 그 일을 하는 화면의 **제목을 목록에 있는 글자 그대로** 고르고, 없으면 그 목적지를 빼며 지어내지 않는다. 한 번의 요청으로 4개 모두 답한다.
  - `V5`: `CREATE TABLE nav_mapping (id BIGSERIAL PK, app_id VARCHAR(50) NOT NULL, source VARCHAR(10) NOT NULL, status VARCHAR(10) NOT NULL, routes_json TEXT NOT NULL, created_at TIMESTAMP NOT NULL, approved_at TIMESTAMP, approved_by VARCHAR(50));`
  - API:
    - `POST /api/apps/{appId}/nav-mappings` (admin) → 201 `NavMappingResult{ id, routes, missing: [{destination, reason}], aiCalls, cacheHits }` / 422 (빠진 목적지가 있으면 저장하지 않고 `missing`만) / 503 (AI 불가) / 400 (수집 화면 없음)
    - `GET /api/apps/{appId}/nav-mappings?status=DRAFT` (admin) → 초안 목록 최신순
    - `POST /api/nav-mappings/{id}/approve` (admin) → 같은 앱의 이전 승인본은 `RETIRED`
    - `GET /api/apps/{appId}/nav-mapping` (공개) → 승인본 `NavMapping` / 404
  - 캐시: `ai_decision`에 `scenario_id = "find-menu"`, `screen_hash` = 화면 전체(제목+ref)의 SHA-256, 모델·프롬프트 버전 같으면 재사용(`aiCalls 0, cacheHits 1`).
  - 서버 검증: AI가 고른 제목이 수집 화면에 없으면 → missing("수집한 화면에 없는 제목"), 경로가 없으면 → missing("지도에 길이 없음"), 확신도는 0~1로 자름.
- [ ] **Step 1: 실패하는 테스트** (가짜 AI로) — `OpenRouterClientTest`(기존 HTTP 오류 문구 테스트 그대로 통과), `NavPromptTest.masksDigitsAndLeavesOutPopupAndEmptyScreens`, `NavPromptTest.neverSendsGuideKeys`, `NavMappingServiceTest.buildsRoutesForAllFour`, `rejectsATitleNotCaptured`, `rejectsADestinationWithoutRoute`, `reusesCachedAnswer`, `approveRetiresThePreviousOne`, `listsDraftsNewestFirst`, `NavMappingControllerTest.adminOnly`(토큰 없으면 401), `publicReadReturnsOnlyApproved`, `answers503WhenAiUnavailable`.
- [ ] **Step 2: 실패 확인** — `./gradlew test` → FAIL
- [ ] **Step 3: 구현** — `OpenRouterMappingAi` 리팩터링 후 기존 테스트가 그대로 통과해야 한다(동작 변경 없음).
- [ ] **Step 4: 통과 확인** — `./gradlew test` 전체 → PASS
- [ ] **Step 5: 커밋** — `feat: AI destination picks, route mappings, draft list and approval`

### Task 6: 할 일 고르기 화면 — 큰 버튼 + 말하기 (프론트 + 분류 API)

**Files:**
- Create: `frontend/src/nav/keywords.ts`, `frontend/src/nav/useSpeech.ts`, `frontend/src/nav/DestinationPicker.tsx`, `frontend/src/app/find/page.tsx`, `backend/.../nav/{ClassifyController,DestinationClassifier,RateLimiter}.java`
- Modify: `frontend/src/lib/api.ts` (`classifyDestination(text)`), `frontend/src/app/page.tsx` (홈에 "앱에서 메뉴 찾기 연습" 버튼)
- Test: `keywords.test.ts`, `DestinationPicker.test.tsx`, `useSpeech.test.ts`, `ClassifyControllerTest.java`, `RateLimiterTest.java`

**Interfaces:**
- Consumes: Task 1 `DESTINATIONS`, Task 5 `OpenRouterClient`.
- Produces:
  - `matchDestination(text: string): DestinationKey | "none" | "many"` — 사전(스펙 5.2). 둘 이상 걸리면 `"many"`.
  - `useSpeech(): { supported: boolean; listening: boolean; start(): void; result: string | null; error: string | null }` — `window.SpeechRecognition ?? window.webkitSpeechRecognition`, `lang = "ko-KR"`, 한 문장만.
  - `DestinationPicker({ onPick(key, method: "button" | "keyword" | "ai") })` — 큰 버튼 4개, 지원될 때만 🎤 "말로 하기"와 안내 한 줄("말한 내용은 음성 인식을 위해 브라우저 회사 서버로 보내져요. 저장하지 않아요."), 결과는 "○○를 하실 건가요? [예] [아니요]"로 확인.
  - `POST /api/destinations/classify` (공개) 본문 `{ text }` (1~100자) → `{ destination: "transfer"|...|null }`. 숫자 가린 문장만 AI로. 로그에 문장을 남기지 않는다. `RateLimiter`: IP당 분당 5회, 전체 하루 200회 → 넘으면 429 `{ destination: null }`. AI 불가 → 200 `{ destination: null }`.
  - `/find` 페이지: Picker → 고르면 `/find/{key}`로 이동(Task 7).
- [ ] **Step 1: 실패하는 테스트** — `keywords`: 보내/송금/이체 → transfer, 얼마/잔액/남은 돈 → balance, 내역/쓴 거 → history, 공과금/전기/관리비/세금 → bills, "잔액이랑 내역" → many, "안녕" → none. `DestinationPicker`: `hides the mic when speech is unsupported`, `asks to confirm before going`, `falls back to the buttons when nothing matched and AI has no answer` (문구 "잘 못 알아들었어요. 아래 버튼에서 골라 주세요."), `uses AI only when keywords give none or many`. 백엔드: `masksDigitsBeforeAi`, `rejectsLongText`(400), `limitsPerIp`(6번째 429), `answersNullWhenAiUnavailable`.
- [ ] **Step 2: 실패 확인** → FAIL
- [ ] **Step 3: 구현** — 분류 프롬프트는 `NavPrompt`에 `classifySystem()`/`classifySchema()`로 둔다(버전 `nav-v1` 공유).
- [ ] **Step 4: 통과 확인** — 프론트 전체, 백엔드 전체 → PASS
- [ ] **Step 5: 커밋** — `feat: pick what to do by button or by voice`

### Task 7: 길 안내 화면 (네비게이터 UI)

**Files:**
- Create: `frontend/src/nav/NavigatorProvider.tsx`, `frontend/src/nav/NavigatorOverlay.tsx`, `frontend/src/nav/ArrivedCard.tsx`, `frontend/src/app/find/[destination]/page.tsx`
- Modify: `frontend/src/guide/Coachmark.tsx` (`useTargetBox`를 `frontend/src/guide/useTargetBox.ts`로 옮겨 export, 동작 그대로), `frontend/src/lib/api.ts` (`fetchNavMapping(appId)`)
- Test: `NavigatorProvider.test.tsx`, `ArrivedCard.test.tsx`, `frontend/src/app/find/page.test.tsx`

**Interfaces:**
- Consumes: Task 1 `createNavigator`, Task 2 `NeulbomBank`, `takeSnapshot`, `refOf`, Task 5 공개 API, 기존 `BackendGate`, `eventQueue`(이벤트 전송).
- Produces:
  - `NavigatorProvider({ route, onArrive, children })` — `MutationObserver`로 화면이 바뀔 때마다(600ms 안정 후) `takeSnapshot()` → `update({ title, popup, refs })`. 문서 캡처 단계 `click`에서 `refOf` → `onTap`. **탭을 막지 않는다.**
  - `NavigatorOverlay` — `pointRef` 요소 강조 + 말풍선(`text`). `offPath`/`popup`일 때 말풍선 색을 바꾼다. 글자 20px 이상.
  - `ArrivedCard({ destination, steps })` — "찾았어요! 여기가 {label}이에요. 다음엔 [{경로 요약}]으로 오면 돼요." + [다른 것 찾아보기](`/find`) [처음으로](`/`). transfer는 "이체 연습은 연습장에서 해 볼 수 있어요" + [이체 연습하기](`/practice`).
  - `/find/[destination]`: `BackendGate` → 승인된 `neulbom-bank` 경로 연결표를 불러와 그 목적지 경로로 안내. 연결표가 없으면 "아직 길 안내가 준비되지 않았어요"와 앱만 보여 줌.
  - 이벤트: `scenarioId "find-menu"`, `appId "neulbom-bank"`, `intentKey = 목적지 키`, `type = nav_*`, `detail`(Task 8).
- [ ] **Step 1: 실패하는 테스트** — `points at the first route element after the popup is closed`, `does not block a tap off the route`, `shows the way back on the empty screen and recovers`, `shows the arrived card with the route summary`, `sends nav events in order` (started → popup_closed → off_path → recovered → arrived), `find page shows not-ready when no mapping is approved`.
- [ ] **Step 2: 실패 확인** → FAIL
- [ ] **Step 3: 구현**
- [ ] **Step 4: 통과 확인** — 프론트 전체 + `tsc` + `eslint` → PASS. 로컬에서 `npm run dev`로 4개 목적지를 직접 따라가 본다(사람이 만든 경로를 임시로 넣거나 Task 9 전에 MANUAL 연결표를 개발 DB에 넣어서).
- [ ] **Step 5: 커밋** — `feat: step-by-step way finding with recovery`

### Task 8: 메뉴 찾기 측정 (이벤트 + 측정 화면)

**Files:**
- Modify: `backend/.../event/{EventType,EventRequest,GuideEvent}.java`, `backend/.../metrics/{MetricsController,MetricsService}.java`, `frontend/src/guide/types.ts`, `frontend/src/lib/adminApi.ts`, `frontend/src/admin/MetricsView.tsx`
- Create: `V6__event_detail.sql`, `backend/.../metrics/NavMetrics.java`
- Test: `EventControllerTest.java`, `MetricsServiceTest.java`, `MetricsView.test.tsx`

**Interfaces:**
- Produces:
  - `EventType`에 `NAV_STARTED, NAV_OFF_PATH, NAV_RECOVERED, NAV_POPUP_CLOSED, NAV_ARRIVED, NAV_ABANDONED`.
  - `V6`: `ALTER TABLE guide_event ADD COLUMN detail VARCHAR(40);`
  - `EventRequest.detail` 검증: `nav_started` → `button|keyword|ai` 필수, `nav_off_path` → 40자 이하·3자리 이상 숫자 금지, `nav_arrived` → `^\d{1,3}$`, 그 밖의 종류는 null만.
  - `GET /api/metrics/navigation?appId=neulbom-bank` (admin) → 목적지별 `{ destination, started, arrived, avgOffPath, recoveredRate, medianSeconds, medianTaps, byMethod: {button, keyword, ai} }`.
  - 측정 화면에 "메뉴 찾기" 표.
- [ ] **Step 1: 실패하는 테스트** — `acceptsNavEventsWithDetail`, `rejectsDetailOnOtherTypes`, `rejectsDigitRunsInOffPathDetail`, `computesArrivalRateAndMedians`, `countsRecoveredOverOffPath`, `MetricsView shows the navigation table`.
- [ ] **Step 2: 실패 확인** → FAIL
- [ ] **Step 3: 구현** — Task 7의 이벤트에 `detail`을 실어 보낸다.
- [ ] **Step 4: 통과 확인** — 프론트·백엔드 전체 → PASS
- [ ] **Step 5: 커밋** — `feat: measure way finding`

### Task 9: 관리 화면 "경로 연결표" 탭 (생성·초안 목록·승인)

**Files:**
- Modify: `frontend/src/admin/MappingReview.tsx`, `frontend/src/lib/adminApi.ts`
- Create: `frontend/src/admin/RouteReview.tsx`
- Test: `frontend/src/admin/RouteReview.test.tsx`, `adminApi.test.ts`

**Interfaces:**
- Consumes: Task 5 API.
- Produces: 탭 [이체 연결표 | 경로 연결표]. 경로 탭: 앱 고르기(`neulbom-bank`), 수집 화면·연결 수, [AI 경로 만들기], 결과(목적지, 목적지 화면, 경로 "홈 › 전체메뉴 › 입출금내역", 확신도(0.7 미만 강조), 이유), 빠진 목적지와 이유, **승인 전 초안 목록**(새로 열어도 보임) + 각 초안 [승인하기].
- [ ] **Step 1: 실패하는 테스트** — `shows drafts after reload`, `highlights low confidence`, `lists missing destinations and hides approve`, `approves a draft`, `shows 503 as AI unavailable`.
- [ ] **Step 2: 실패 확인** → FAIL
- [ ] **Step 3: 구현**
- [ ] **Step 4: 통과 확인** → PASS
- [ ] **Step 5: 커밋** — `feat: route mapping review with a draft list`

### Task 10: 전체 리뷰 → 병합 → 운영에서 끝까지 (사용자 확인 단계 포함)

- [ ] **Step 1: 전체 브랜치 리뷰** — 가장 좋은 모델의 리뷰어 하나, Review Focus 5개를 꼭 확인. Critical/Important는 한 번의 수정 패스(각각 실패 테스트 먼저).
- [ ] **Step 2: main 병합** — **사용자 확인 후** `--no-ff` 병합·푸시. Render·Vercel 자동 배포.
- [ ] **Step 3: 운영 수집** — 사용자가 관리자 토큰을 넣은 뒤, `/demo/neulbom-bank?capture=1` 수집 모드로 늘봄뱅크의 모든 탭·전체메뉴·목적지를 한 번씩 둘러보고 보낸다. 화면·연결 수를 기록한다.
- [ ] **Step 4: 운영 AI 경로 만들기** — **사용자 승인 후** 한 번 누른다. 걸린 시간, 4개 목적지 일치(사람 경로 `NEULBOM_HAND_ROUTES`와 대조), 확신도를 기록하고 사용자가 승인 여부를 정한다. 막히면(429 등) 다시 누르지 않고 보고한다.
- [ ] **Step 5: 운영에서 끝까지** — `/find`에서 버튼으로 4개 목적지, 말하기로 1개(사용자가 직접 말함), 일부러 빈 메뉴에 들어갔다 돌아오기, 팝업 닫기까지. 측정 화면 숫자 확인.
- [ ] **Step 6: 기록** — `dev-log.md` 섹션, `docs/portfolio/`에 메뉴 찾기 결과, README에 `/find` 링크. 커밋·푸시.

---

## 작업 사이 연결 점검 (실행 전에 확인)

| 만드는 작업 → 쓰는 작업 | 형식 |
|---|---|
| 1 → 2, 7 | `NavRoute`, `createNavigator`, `ScreenNow` |
| 2 → 3, 7 | `takeSnapshot().popup`, `refOf`, `NeulbomBank` 화면 제목 |
| 3 → 4, 5 | `AppScreen.popup`, `ScreenTransitionRecord` |
| 4 → 5 | `RouteFinder.find`, `Destinations.ALL` |
| 5 → 6 | `OpenRouterClient` |
| 5 → 7, 9 | 공개/관리 API JSON (`routes[].steps[].screen/elementRef`) |
| 7 → 8 | `nav_*` 이벤트 + `detail` |
