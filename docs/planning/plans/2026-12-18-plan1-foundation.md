# 계획 1: 기반 — Spring 백엔드 · 가이드 엔진 · 연습장 "용돈 보내기" · 측정


**Goal:** 어르신이 카톡 링크로 열어 가짜 돈으로 "손주에게 용돈 보내기"를 가이드 따라 연습하고, 그 과정이 익명으로 측정되는 웹 서비스를 만든다. 가이드는 앱에 끼워 넣는 모듈 형태로, 수동 연결표로 동작한다.

**Architecture:** Spring Boot 백엔드가 시나리오(할 일 단위)·은행별 연결표·측정 이벤트를 관리한다. Next.js 프론트의 가이드 엔진은 시나리오 + 승인된 연결표를 받아 앱의 실제 화면 순서대로 단계를 만들고, 문서 전체의 클릭/입력을 가로채 `data-guide-key`가 붙은 요소 기준으로 진행을 판정한다. 앱(연습은행)은 엔진을 직접 호출하지 않는다 — 계획 2의 "어느 앱에든 붙는 모듈"의 전제.

**Tech Stack:** Java 17, Spring Boot 3.x (Initializr 기본 3.x), Gradle, Spring Web/Data JPA/Validation, Flyway, PostgreSQL 16 (docker compose) · 테스트 H2(PostgreSQL 모드) · Next.js (create-next-app 최신) + TypeScript + Tailwind, Vitest + Testing Library + jsdom.

**Spec:** `docs/planning/specs/2026-12-18-senior-banking-guide-design.md`

**작업명:** 서비스명은 미정이므로 코드상 작업명 `firststep`(첫걸음)을 쓴다. Java 패키지 `com.firststep`.

## Global Constraints

- 실존 은행 이름·로고·색·화면 배치를 쓰지 않는다. 가상 은행 이름: 내 은행 `연습은행`, 받는 은행 목록 `새싹은행`, `든든은행`, `연습은행`.
- 연습 화면 상단에 항상 고정 문구: `연습용 · 진짜 돈이 아니에요`.
- 어르신에게서 개인정보를 받지 않는다. 계좌번호·비밀번호는 화면에 보여준 연습용 값만 통과한다.
- 측정 데이터는 익명(세션 UUID). 초대 이름은 측정 데이터에 절대 포함하지 않는다.
- 초대 이름: 한글·영문만, 1~10자. 그 외에는 기본값 `손주`.
- AI는 이 계획에 없다 (계획 2). 외부 오버레이/접근성 권한 방식 금지.
- 어르신용 UI 기본값 (내 판단, 스펙의 "큰 글씨·큰 터치 영역"을 수치화): 본문 20px 이상, 버튼 높이 56px 이상, 한 화면에 주요 행동 하나.
- 관리 API(연결표 생성·승인, 지표)는 `X-Admin-Token` 헤더 필요. 값은 환경변수 `ADMIN_TOKEN`.

## Review Focus

1. **초대 링크에 이상한 이름**(태그, 이모지, 11자 이상, 빈 값) → 기본값 `손주`로 표시, 화면에 HTML로 해석되지 않음. → Task 8 테스트.
2. **백엔드가 꺼져 있거나 느림** → 연습은 끝까지 정상 진행, 이벤트 전송 실패는 조용히 버림(예외가 화면으로 새지 않음). 시나리오/연결표 로딩 실패 시에는 "잠시 후 다시 열어주세요" 화면. → Task 5, Task 8 테스트.
3. **다음 단계의 대상 요소가 아직 화면에 없음**(화면 전환 직후) → 코치마크가 깨지지 않고 요소가 나타나면 그때 표시. → Task 6 테스트.
4. **같은 곳을 계속 잘못 누름** → 막히거나 벌주지 않고 매번 같은 안내 재표시, 잘못 누른 횟수만 기록. → Task 5 테스트.
5. **확인 버튼 연타** → 단계 완료·`scenario_completed`가 한 번만 기록됨. → Task 5 테스트.

---

## 파일 구조

```
project006/
├─ docker-compose.yml                 # postgres 16
├─ .gitignore
├─ backend/                           # Spring Boot
│  └─ src/main/java/com/firststep/
│     ├─ FirstStepApplication.java
│     ├─ common/HealthController.java
│     ├─ common/AdminTokenFilter.java
│     ├─ common/WebConfig.java        # CORS
│     ├─ scenario/{Intent,Completion,Scenario,ScenarioRepository,ScenarioController}.java
│     ├─ mapping/{MappingStep,AppMapping,MappingStatus,MappingSource,AppMappingRepository,
│     │           MappingValidator,MappingService,MappingController,MappingSeeder}.java
│     ├─ event/{EventType,EventRequest,GuideEvent,GuideEventRepository,EventController}.java
│     └─ metrics/{ScenarioMetrics,MetricsService,MetricsController}.java
│  └─ src/main/resources/
│     ├─ application.yml, application-test.yml
│     ├─ db/migration/V1__init.sql
│     ├─ scenarios/send-allowance.json
│     └─ mappings/practice-bank/send-allowance.json
└─ frontend/                          # Next.js
   └─ src/
      ├─ lib/{api.ts,session.ts,inviteName.ts}
      ├─ guide/{types.ts,resolveSteps.ts,guideMachine.ts,eventQueue.ts,
      │         GuideProvider.tsx,Coachmark.tsx}
      ├─ practice/{PracticeBank.tsx,screens/*.tsx,practiceValues.ts}
      └─ app/{page.tsx,practice/page.tsx,invite/page.tsx,admin/metrics/page.tsx}
```

## 공용 데이터 형식 (모든 Task가 따름)

**시나리오** (`scenarios/send-allowance.json`): 할 일은 `stages`로 묶는다. 단계(stage) 사이 순서는 고정, 같은 단계 안의 할 일은 은행마다 순서가 달라도 된다.

```json
{
  "id": "send-allowance",
  "title": "손주에게 용돈 보내기",
  "stages": [
    [{ "key": "id-check-info", "guideText": "진짜 은행 앱에선 처음에 신분증을 확인해요. 여기선 '다음'을 눌러보세요.", "moneyCritical": false, "completion": { "type": "tap" } }],
    [{ "key": "login", "guideText": "연습 비밀번호 1234를 눌러 들어가요.", "moneyCritical": false, "completion": { "type": "value", "expected": "1234" } }],
    [{ "key": "open-transfer", "guideText": "'보내기' 버튼을 눌러요.", "moneyCritical": false, "completion": { "type": "tap" } }],
    [
      { "key": "select-bank", "guideText": "받는 사람 은행을 골라요. 연습 카드에 적힌 '새싹은행'이에요.", "moneyCritical": true, "completion": { "type": "tap" } },
      { "key": "enter-account", "guideText": "연습 카드의 계좌번호를 보고 그대로 눌러요.", "moneyCritical": true, "completion": { "type": "value", "expected": "32101234567" } },
      { "key": "enter-amount", "guideText": "보낼 돈 50000원을 넣어요.", "moneyCritical": true, "completion": { "type": "value", "expected": "50000" } }
    ],
    [{ "key": "confirm", "guideText": "받는 사람과 금액이 맞는지 보고 '보내기'를 눌러요.", "moneyCritical": true, "completion": { "type": "tap" } }],
    [{ "key": "enter-pin", "guideText": "연습 이체 비밀번호 5678을 눌러요.", "moneyCritical": true, "completion": { "type": "value", "expected": "5678" } }],
    [{ "key": "check-done", "guideText": "다 보냈어요! '확인'을 눌러요.", "moneyCritical": false, "completion": { "type": "tap" } }]
  ]
}
```

**연결표** (앱의 실제 순서대로 나열): `{ "appId", "scenarioId", "steps": [{ "intentKey", "screen", "elementKey", "submitElementKey"? }] }`. `elementKey`는 화면 요소의 `data-guide-key` 값. `submitElementKey`(선택)는 value 완료형에서 값을 다 넣은 뒤 눌러야 하는 버튼(예: `다음`). 있으면 "값 일치 → 그 버튼 탭"까지가 한 단계이고, 값이 맞는 순간 강조가 그 버튼으로 옮겨간다. 없으면 값이 맞는 즉시 완료(비밀번호 패드처럼 4자리면 자동으로 넘어가는 화면).

**value 완료 판정:** 대상 요소의 현재 값 = 요소가 `input`이면 `.value`, 아니면 `data-guide-value` 속성. 숫자만 비교(하이픈·공백·쉼표 제거 후 비교).

**이벤트:** `{ sessionId: uuid, runId: uuid, scenarioId, appId, mode: "guide"|"solo", type, intentKey?, answer?, clientTs: ISO-8601 }`
`type` ∈ `run_started, step_started, step_completed, wrong_tap, help_requested, scenario_completed, abandoned, intent_answer`. `answer` ∈ `yes, not_yet, unsure` (`intent_answer`일 때만).

---

### Task 1: 저장소 · 백엔드 뼈대 · DB

**Files:**
- Create: `.gitignore`, `docker-compose.yml`, `backend/**` (Initializr), `backend/src/main/java/com/firststep/common/HealthController.java`, `backend/src/main/resources/application.yml`, `backend/src/main/resources/application-test.yml`, `backend/src/main/resources/db/migration/V1__init.sql`
- Test: `backend/src/test/java/com/firststep/common/HealthControllerTest.java`

**Interfaces:**
- Produces: `GET /api/health` → `200 {"status":"ok"}`. DB 테이블 `app_mapping`, `guide_event` (V1).

- [ ] **Step 1: git 저장소 만들고 스펙·계획 커밋**

```bash
cd "E:/사이드프로젝트/project006" && git init && git add docs && git commit -m "docs: add design spec and plan 1"
```
`.gitignore`: `node_modules/`, `.next/`, `backend/build/`, `backend/.gradle/`, `.env*`, `.omc/`.

- [ ] **Step 2: Initializr로 백엔드 생성**

```bash
curl -s https://start.spring.io/starter.zip -d type=gradle-project -d language=java -d javaVersion=17 \
  -d groupId=com.firststep -d artifactId=backend -d name=FirstStep -d packageName=com.firststep \
  -d dependencies=web,data-jpa,validation,flyway,postgresql,h2 -o backend.zip && unzip backend.zip -d backend && rm backend.zip
```
Expected: `backend/gradlew` 존재. 생성된 메인 클래스명이 `FirstStepApplication`인지 확인.

- [ ] **Step 3: `docker-compose.yml`** — 서비스 `db`: `postgres:16`, DB/유저/비번 `firststep`, 포트 `5432:5432`.

- [ ] **Step 4: 설정 파일**
  - `application.yml`: postgres 접속(`jdbc:postgresql://localhost:5432/firststep`), `spring.jpa.hibernate.ddl-auto: validate`, `app.admin-token: ${ADMIN_TOKEN:dev-admin}`, `app.cors.allowed-origins: ${CORS_ORIGINS:http://localhost:3000}`.
  - `application-test.yml`: `jdbc:h2:mem:test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE`, `app.admin-token: test-admin`.
  - 테스트 클래스는 `@ActiveProfiles("test")`.

- [ ] **Step 5: `V1__init.sql`**

```sql
CREATE TABLE app_mapping (
  id BIGSERIAL PRIMARY KEY,
  app_id VARCHAR(50) NOT NULL,
  scenario_id VARCHAR(50) NOT NULL,
  steps_json TEXT NOT NULL,
  status VARCHAR(20) NOT NULL,      -- DRAFT | APPROVED | RETIRED
  source VARCHAR(20) NOT NULL,      -- MANUAL | AI
  created_at TIMESTAMP NOT NULL,
  approved_at TIMESTAMP
);
CREATE TABLE guide_event (
  id BIGSERIAL PRIMARY KEY,
  session_id UUID NOT NULL,
  run_id UUID NOT NULL,
  scenario_id VARCHAR(50) NOT NULL,
  app_id VARCHAR(50) NOT NULL,
  mode VARCHAR(10) NOT NULL,
  type VARCHAR(30) NOT NULL,
  intent_key VARCHAR(50),
  answer VARCHAR(10),
  client_ts TIMESTAMP NOT NULL,
  received_at TIMESTAMP NOT NULL
);
CREATE INDEX idx_event_scenario ON guide_event (scenario_id, app_id, run_id);
```

- [ ] **Step 6: 실패하는 테스트** — `HealthControllerTest`(`@SpringBootTest` + `@AutoConfigureMockMvc`): `GET /api/health` → status 200, `$.status == "ok"`.

- [ ] **Step 7: 실행해 실패 확인** — `cd backend && ./gradlew test --tests '*HealthControllerTest'` → FAIL (404).

- [ ] **Step 8: `HealthController` 구현** — `@GetMapping("/api/health") Map<String,String> health()`.

- [ ] **Step 9: 통과 확인** — 같은 명령 → PASS. 추가로 `docker compose up -d db && ./gradlew bootRun` 후 `curl localhost:8080/api/health` → `{"status":"ok"}` (Flyway가 V1 적용).

- [ ] **Step 10: 커밋** — `git add -A && git commit -m "feat(backend): scaffold Spring Boot with health endpoint and schema"`

---

### Task 2: 시나리오 · 연결표 API (검증 · 승인 · 시드)

**Files:**
- Create: `backend/src/main/java/com/firststep/scenario/*.java`, `backend/src/main/java/com/firststep/mapping/*.java`, `backend/src/main/java/com/firststep/common/AdminTokenFilter.java`, `backend/src/main/java/com/firststep/common/WebConfig.java`, `backend/src/main/resources/scenarios/send-allowance.json` (위 공용 형식 그대로), `backend/src/main/resources/mappings/practice-bank/send-allowance.json`
- Test: `backend/src/test/java/com/firststep/mapping/MappingValidatorTest.java`, `backend/src/test/java/com/firststep/mapping/MappingControllerTest.java`, `backend/src/test/java/com/firststep/scenario/ScenarioControllerTest.java`

**Interfaces:**
- Consumes: Task 1 테이블 `app_mapping`.
- Produces:
  - `record Completion(String type, String expected)`, `record Intent(String key, String guideText, boolean moneyCritical, Completion completion)`, `record Scenario(String id, String title, List<List<Intent>> stages)`
  - `ScenarioRepository.find(String id): Optional<Scenario>` — `classpath:scenarios/*.json`을 기동 시 로드.
  - `record MappingStep(String intentKey, String screen, String elementKey, String submitElementKey)` — `submitElementKey`는 null 허용, tap 완료형 intent에 있으면 검증 오류.
  - `MappingValidator.validate(Scenario s, List<MappingStep> steps): List<String>` — 오류 메시지 목록(빈 목록 = 통과).
  - `MappingService.createDraft(String appId, String scenarioId, List<MappingStep> steps, MappingSource source): AppMapping` (검증 실패 시 `InvalidMappingException(List<String> errors)`), `approve(long id): AppMapping` (같은 app+scenario의 기존 APPROVED는 RETIRED로), `findApproved(String appId, String scenarioId): Optional<AppMapping>`
  - HTTP:
    - `GET /api/scenarios/{id}` → Scenario JSON / 404
    - `GET /api/apps/{appId}/scenarios/{scenarioId}/mapping` → `{ id, appId, scenarioId, steps, source }` (APPROVED만) / 404
    - `POST /api/apps/{appId}/scenarios/{scenarioId}/mappings` (admin) body `{ steps, source }` → 201 `{ id, status:"DRAFT" }` / 400 `{ errors: [...] }`
    - `POST /api/mappings/{id}/approve` (admin) → 200 `{ id, status:"APPROVED" }`
  - 계획 2의 AI는 `createDraft(..., MappingSource.AI)`로 들어온다.

- [ ] **Step 1: 실패하는 테스트 — `MappingValidatorTest`**

```java
@Test void acceptsAppOrderWithinStage() {   // 같은 stage 안에서 금액을 먼저
  var steps = steps("id-check-info","login","open-transfer","enter-amount","select-bank","enter-account","confirm","enter-pin","check-done");
  assertThat(validator.validate(scenario, steps)).isEmpty();
}
@Test void rejectsStageOrderViolation() {   // confirm이 금액보다 앞
  var steps = steps("id-check-info","login","open-transfer","confirm","select-bank","enter-account","enter-amount","enter-pin","check-done");
  assertThat(validator.validate(scenario, steps)).anyMatch(e -> e.contains("confirm"));
}
@Test void rejectsMissingIntent()   { /* enter-pin 빠짐 → 오류에 "enter-pin" 포함 */ }
@Test void rejectsDuplicateIntent() { /* login 두 번 → 오류에 "login" 포함 */ }
@Test void rejectsUnknownIntent()   { /* "hack" → 오류에 "hack" 포함 */ }
@Test void rejectsBlankElementKey() { /* elementKey "" → 오류 */ }
@Test void rejectsSubmitKeyOnTapIntent() { /* confirm에 submitElementKey → 오류에 "confirm" 포함 */ }
```
`steps(...)`는 `new MappingStep(k, "s", "el-"+k, null)` 목록을 만드는 테스트 헬퍼. `scenario`는 `ScenarioRepository`로 로드한 `send-allowance`.

- [ ] **Step 2: 실패 확인** — `./gradlew test --tests '*MappingValidatorTest'` → 컴파일 실패.

- [ ] **Step 3: 시나리오 레코드·저장소·`MappingValidator` 구현** — 규칙: 모든 intent가 정확히 한 번, 모르는 intent 없음, 각 step의 stage 번호가 앞 step보다 작아지지 않음, elementKey 비어 있지 않음.

- [ ] **Step 4: 통과 확인** — PASS.

- [ ] **Step 5: 실패하는 테스트 — `MappingControllerTest`, `ScenarioControllerTest`** (MockMvc)
  - `GET /api/scenarios/send-allowance` → 200, `$.stages.length() == 7`; `GET /api/scenarios/nope` → 404.
  - 토큰 없이 `POST .../mappings` → 401.
  - 유효 steps로 POST(토큰 `test-admin`) → 201, `$.status == "DRAFT"`; 이 상태에서 `GET .../mapping` → 404 (승인 전 미노출).
  - 잘못된 steps → 400, `$.errors` 비어 있지 않음.
  - approve → 200; 이후 `GET .../mapping` → 200, `$.steps[0].intentKey == "id-check-info"`.
  - 두 번째 draft를 approve → 첫 번째는 RETIRED, `GET`은 두 번째 id 반환.
  - 기동 시드: `GET /api/apps/practice-bank/scenarios/send-allowance/mapping` → 200, `$.source == "MANUAL"`.

- [ ] **Step 6: 실패 확인** → FAIL.

- [ ] **Step 7: 구현**
  - `AppMapping` 엔티티(`steps_json`은 Jackson으로 직렬화), `MappingService`, `MappingController`(`InvalidMappingException` → 400 `{errors}`).
  - `AdminTokenFilter`: `POST /api/apps/*/scenarios/*/mappings`, `POST /api/mappings/**`, `GET /api/metrics/**`에 `X-Admin-Token == app.admin-token` 요구, 아니면 401.
  - `WebConfig`: `/api/**` CORS, origins = `app.cors.allowed-origins`, 헤더 `X-Admin-Token` 허용.
  - `MappingSeeder`(`ApplicationRunner`): `practice-bank`+`send-allowance`에 APPROVED가 없으면 `mappings/practice-bank/send-allowance.json`으로 draft 생성 후 approve.
  - 연습은행 연결표 순서: `id-check-info(screen intro, el intro-next)`, `login(login, login-pin)`, `open-transfer(home, home-send)`, `select-bank(recipient, bank-saessak)`, `enter-account(recipient, account-input, submit recipient-next)`, `enter-amount(amount, amount-input, submit amount-next)`, `confirm(confirm, confirm-send)`, `enter-pin(pin, transfer-pin)`, `check-done(done, done-ok)`.

- [ ] **Step 8: 통과 확인** — `./gradlew test` → 전체 PASS.

- [ ] **Step 9: 커밋** — `git commit -am "feat(backend): scenarios, validated mappings with approval and seed"` (새 파일은 `git add` 먼저).

---

### Task 3: 이벤트 수집 · 지표

**Files:**
- Create: `backend/src/main/java/com/firststep/event/*.java`, `backend/src/main/java/com/firststep/metrics/*.java`
- Test: `backend/src/test/java/com/firststep/event/EventControllerTest.java`, `backend/src/test/java/com/firststep/metrics/MetricsServiceTest.java`

**Interfaces:**
- Consumes: Task 1 테이블 `guide_event`, Task 2 `AdminTokenFilter`.
- Produces:
  - `POST /api/events` body: 이벤트 배열(공용 형식), 1~50개 → 202. 알 수 없는 필드 포함 시 400 (DTO에 `@JsonIgnoreProperties(ignoreUnknown = false)` — 이름 같은 개인정보가 섞여 들어오는 것을 차단). `answer`는 `type == intent_answer`일 때만 허용.
  - `MetricsService.compute(String scenarioId, String appId): ScenarioMetrics`
  - `record ScenarioMetrics(long runs, long guideCompleted, long soloCompletedWithoutHelp, long soloCompletedWithHelp, List<StepMetric> steps, Map<String,Long> answers)`, `record StepMetric(String intentKey, long started, long completed, long wrongTaps)`
  - `GET /api/metrics/scenarios/{scenarioId}?appId=practice-bank` (admin) → ScenarioMetrics JSON.

- [ ] **Step 1: 실패하는 테스트 — `EventControllerTest`**
  - 유효 이벤트 2개 → 202, 저장 2건.
  - `"inviteName":"민수"` 필드 포함 → 400, 저장 0건.
  - 51개 → 400. 빈 배열 → 400.
  - `type: "bogus"` → 400. `type: step_started`인데 `answer` 있음 → 400.

- [ ] **Step 2: 실패 확인** → FAIL.

- [ ] **Step 3: 구현** — `EventType` enum, `EventRequest` record(+Bean Validation), `GuideEvent` 엔티티, `EventController`(배열 검증 후 일괄 저장, `received_at = now`).

- [ ] **Step 4: 통과 확인** → PASS.

- [ ] **Step 5: 실패하는 테스트 — `MetricsServiceTest`** (이벤트를 직접 저장해 놓고 계산)
  - run A(guide): run_started → … → scenario_completed ⇒ `guideCompleted == 1`.
  - run B(solo): help_requested 없이 scenario_completed ⇒ `soloCompletedWithoutHelp == 1`.
  - run C(solo): help_requested 1회 + scenario_completed ⇒ `soloCompletedWithHelp == 1`.
  - run D: run_started 후 abandoned ⇒ `runs == 4`, 완료 집계에 미포함.
  - `wrong_tap` 3건(intent `confirm`) ⇒ `steps`에서 confirm의 `wrongTaps == 3`.
  - 같은 run에서 `scenario_completed`가 2건 와도 1회로 셈.
  - intent_answer yes 2, unsure 1 ⇒ `answers == {yes=2, not_yet=0, unsure=1}`.
  - `steps` 순서는 연결표 순서(APPROVED 연결표 기준).

- [ ] **Step 6: 실패 확인** → FAIL.

- [ ] **Step 7: 구현** — run 단위 그룹핑은 JPA 조회 후 자바에서 계산(데이터 규모 작음). `MetricsController` 추가.

- [ ] **Step 8: 통과 확인** — `./gradlew test` → 전체 PASS.

- [ ] **Step 9: 커밋** — `git commit -m "feat(backend): anonymous event ingestion and scenario metrics"`

---

### Task 4: 프론트 뼈대 · API 클라이언트 · 세션 · 초대 이름

**Files:**
- Create: `frontend/**` (create-next-app), `frontend/vitest.config.ts`, `frontend/src/test/setup.ts`, `frontend/src/guide/types.ts`, `frontend/src/lib/api.ts`, `frontend/src/lib/session.ts`, `frontend/src/lib/inviteName.ts`, `frontend/.env.example`
- Test: `frontend/src/lib/inviteName.test.ts`, `frontend/src/lib/api.test.ts`

**Interfaces:**
- Consumes: Task 2·3 HTTP API.
- Produces:
  - `parseInviteName(raw: string | null): string` — 규칙 통과 시 trim한 값, 아니면 `"손주"`.
  - `getSessionId(): string` — localStorage `firststep.sessionId`, 없으면 `crypto.randomUUID()` 저장.
  - `fetchScenario(id: string): Promise<Scenario>`, `fetchMapping(appId: string, scenarioId: string): Promise<AppMapping>` — 실패 시 `ApiError` throw.
  - `postEvents(events: GuideEvent[]): Promise<void>` — **절대 throw하지 않음**(실패 시 false 반환 대신 조용히 종료, `console.warn`만).
  - 타입은 `src/guide/types.ts`(Task 5)에 정의하고 여기서 import. Task 4에서 `types.ts`를 먼저 만든다: `Completion`, `Intent`, `Scenario`, `MappingStep`, `AppMapping`, `GuideMode`, `GuideEventType`, `GuideEvent` — 필드는 공용 데이터 형식과 동일.
  - API 주소: `process.env.NEXT_PUBLIC_API_BASE_URL` (기본 `http://localhost:8080`).

- [ ] **Step 1: 생성** — `npx create-next-app@latest frontend --ts --tailwind --eslint --app --src-dir --use-npm --no-import-alias` 후 `npm i -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom`; `package.json`에 `"test": "vitest run"`.

- [ ] **Step 2: 실패하는 테스트 — `inviteName.test.ts`**

```ts
it.each([
  ["민수", "민수"], ["  Minsu ", "Minsu"], ["김민수바보야열한글자다", "손주"],
  ["<b>민수</b>", "손주"], ["민수😀", "손주"], ["", "손주"], [null, "손주"], ["민 수", "손주"],
])("parseInviteName(%s) → %s", (raw, expected) => expect(parseInviteName(raw)).toBe(expected));
```

- [ ] **Step 3: 실패하는 테스트 — `api.test.ts`** — `fetch`를 모킹: `postEvents`가 네트워크 오류·500에서도 resolve; `fetchMapping` 404 → `ApiError` reject.

- [ ] **Step 4: 실패 확인** — `cd frontend && npm test` → FAIL.

- [ ] **Step 5: 구현** — 이름 규칙 정규식 `^[가-힣A-Za-z]{1,10}$`(trim 후).

- [ ] **Step 6: 통과 확인** — `npm test` → PASS.

- [ ] **Step 7: 커밋** — `git add frontend && git commit -m "feat(frontend): scaffold Next.js with api client, session, invite name"`

---

### Task 5: 가이드 엔진 로직 (순수 TypeScript)

**Files:**
- Create: `frontend/src/guide/resolveSteps.ts`, `frontend/src/guide/guideMachine.ts`, `frontend/src/guide/eventQueue.ts`
- Test: `frontend/src/guide/resolveSteps.test.ts`, `frontend/src/guide/guideMachine.test.ts`, `frontend/src/guide/eventQueue.test.ts`

**Interfaces:**
- Consumes: Task 4 `types.ts`, `postEvents`.
- Produces:
  - `type ResolvedStep = { intent: Intent; screen: string; elementKey: string; submitElementKey: string | null }`
  - `resolveSteps(scenario: Scenario, mapping: AppMapping): ResolvedStep[]` — 연결표 순서대로 intent를 붙임. intent를 못 찾으면 `Error` throw (검증은 백엔드가 하지만 방어).
  - `createGuideMachine(opts: { steps: ResolvedStep[]; mode: GuideMode; emit: (type: GuideEventType, extra?: { intentKey?: string; answer?: string }) => void }): GuideMachine`
  - `interface GuideMachine { state(): GuideState; onTap(elementKey: string | null): void; onValue(elementKey: string, value: string): void; requestHelp(): void; setMode(mode: GuideMode): void; subscribe(fn: (s: GuideState) => void): () => void }`
  - `type GuideState = { index: number; current: ResolvedStep | null; highlightKey: string | null; mode: GuideMode; helpVisible: boolean; completed: boolean; usedHelp: boolean }`
  - 동작: 생성 시 `run_started` + 첫 `step_started`. tap 완료형은 현재 step의 elementKey 탭 시 완료. value 완료형은 숫자만 비교해 같아지면: `submitElementKey`가 없으면 완료, 있으면 `highlightKey`를 그 버튼으로 바꾸고 그 버튼 탭 시 완료. `highlightKey`는 기본적으로 현재 step의 `elementKey`. value 완료형에서 현재 `elementKey` 영역 안의 탭(숫자 패드 누르기)은 잘못 누름이 아니다. 그 외 탭(`highlightKey`·현재 입력 영역이 아닌 key 또는 null)은 `wrong_tap`(현재 intentKey). 완료 시 `step_completed` → 다음 `step_started`; 마지막 완료 시 `scenario_completed` 1회, 이후 입력 무시. solo 모드에서 `helpVisible`은 기본 false, `requestHelp()` 시 true + `help_requested` + `usedHelp=true`, 다음 step으로 넘어가면 false. guide 모드에서는 항상 `helpVisible=true`.
  - `createEventQueue(base: { sessionId; runId; scenarioId; appId; getMode: () => GuideMode }, send = postEvents): { push(type, extra?): void; flush(): Promise<void>; flushOnExit(): void }` — 2초마다 또는 10개 쌓이면 전송, `flushOnExit`은 `navigator.sendBeacon` 사용.

- [ ] **Step 1: 실패하는 테스트 — `resolveSteps.test.ts`** — 연습은행 연결표로 9단계, `steps[3].intent.key == "select-bank"`; 금액을 먼저 둔 연결표면 `steps[3].intent.key == "enter-amount"`; 시나리오에 없는 intentKey → throw.

- [ ] **Step 2: 실패하는 테스트 — `guideMachine.test.ts`** (3단계짜리 테스트 시나리오: tap `a` / value `b` expected `"5678"` / tap `c`)
  - 시작 시 emit 순서 `["run_started","step_started"]`.
  - `onTap("a")` → index 1, `step_completed` 후 `step_started`.
  - `onValue("b","56")` → 진행 안 함; `onValue("b","5,678")` → 진행.
  - `onTap("b")`(값 입력 중 패드 누르기) → `wrong_tap` 아님.
  - 단계 b에 `submitElementKey: "next"`: `onValue("b","5678")` → 아직 index 1, `highlightKey == "next"`; `onTap("next")` → index 2. 값이 맞기 전 `onTap("next")` → `wrong_tap`.
  - `onTap("x")` 5회 → index 그대로, `wrong_tap` 5회, 예외 없음 (Review Focus 4).
  - `onTap(null)` → `wrong_tap`.
  - 마지막 `onTap("c")` 두 번 → `scenario_completed` 정확히 1회, `completed == true` (Review Focus 5).
  - solo: `helpVisible == false`; `requestHelp()` → true, `usedHelp == true`, `help_requested` emit; 다음 단계로 가면 `helpVisible == false`.
  - `setMode("guide")` → `helpVisible == true`.

- [ ] **Step 3: 실패하는 테스트 — `eventQueue.test.ts`** (가짜 타이머) — 10개 push 시 즉시 send 1회, 2초 경과 시 남은 것 send; `send`가 reject해도 `flush()`는 resolve (Review Focus 2); 보낸 이벤트에 sessionId/runId/scenarioId/appId/mode/clientTs가 채워지고 다른 키는 없음.

- [ ] **Step 4: 실패 확인** — `npm test` → FAIL.

- [ ] **Step 5: 구현** — 위 Interfaces 그대로.

- [ ] **Step 6: 통과 확인** — PASS.

- [ ] **Step 7: 커밋** — `git commit -m "feat(guide): step resolution, guide state machine, event queue"`

---

### Task 6: 가이드 모듈 UI (GuideProvider · Coachmark)

**Files:**
- Create: `frontend/src/guide/GuideProvider.tsx`, `frontend/src/guide/Coachmark.tsx`
- Test: `frontend/src/guide/GuideProvider.test.tsx`

**Interfaces:**
- Consumes: Task 5 `GuideMachine`.
- Produces:
  - `<GuideProvider machine={GuideMachine}>{children}</GuideProvider>` — `document`에 capture 단계 `click`·`input` 리스너. 클릭 대상에서 가장 가까운 `[data-guide-key]`를 찾아 `machine.onTap(key | null)`. 단, 코치마크 UI 내부(`[data-guide-ui]`) 클릭은 무시. 버튼/링크/input/`[data-guide-key]`가 아닌 빈 곳 클릭도 무시. 클릭·입력 후 다음 프레임에 현재 대상 요소의 값(`input.value` 또는 `data-guide-value`)을 읽어 `machine.onValue` 호출 (value 완료형일 때).
  - guide 모드에서는 전체를 어둡게 하는 오버레이를 깔고 `highlightKey` 요소 영역만 뚫어 둔다 (value 단계에서 값이 맞기 전에는 입력 영역 전체가 뚫림). 오버레이 클릭은 실제 동작이 일어나지 않게 막고 `onTap(null)`로 처리(잘못 누름 → 같은 안내 재표시).
  - `<Coachmark>`: 대상 요소 옆 말풍선에 `intent.guideText`, 버튼 `다시 보기`(말풍선 강조 애니메이션 재생). solo 모드에서는 화면 하단 고정 버튼 `도와주세요`(→ `requestHelp`)와 `가이드로 돌아가기`(→ `setMode("guide")`). 모든 코치마크 요소에 `data-guide-ui` 속성.
  - 대상 요소 위치는 `MutationObserver` + `resize`/`scroll`로 추적. 요소가 없으면 말풍선을 그리지 않는다.
  - 훅 `useGuideState(): GuideState`.

- [ ] **Step 1: 실패하는 테스트 — `GuideProvider.test.tsx`** (Testing Library, 테스트용 2단계 machine + 간단한 버튼 화면)
  - guide 모드: 첫 단계 말풍선 문구가 보임.
  - 대상 버튼 클릭 → machine.onTap에 그 key 전달, 다음 단계 문구로 바뀜.
  - 다음 단계 요소가 처음엔 없다가 나중에 렌더링 → 그 전에는 말풍선 없음, 예외 없음, 렌더 후 말풍선 표시 (Review Focus 3).
  - 오버레이 클릭 → onTap(null), 대상 외 버튼의 onClick 핸들러는 호출되지 않음.
  - `[data-guide-ui]` 안의 `다시 보기` 클릭은 onTap을 부르지 않음.
  - solo 모드: 말풍선 없음, `도와주세요` 클릭 → 말풍선 등장.
  - `data-guide-value="5678"`인 요소에서 클릭 후 → onValue 호출.

- [ ] **Step 2: 실패 확인** → FAIL.

- [ ] **Step 3: 구현** — 말풍선 글자 20px 이상, 버튼 높이 56px 이상, 고대비.

- [ ] **Step 4: 통과 확인** → PASS.

- [ ] **Step 5: 커밋** — `git commit -m "feat(guide): drop-in GuideProvider with coachmark overlay"`

---

### Task 7: 연습은행 화면

**Files:**
- Create: `frontend/src/practice/practiceValues.ts`, `frontend/src/practice/PracticeBank.tsx`, `frontend/src/practice/screens/{IntroScreen,LoginScreen,HomeScreen,RecipientScreen,AmountScreen,ConfirmScreen,PinScreen,DoneScreen,PracticeCard,NumberPad,PracticeBanner}.tsx`
- Test: `frontend/src/practice/PracticeBank.test.tsx`

**Interfaces:**
- Consumes: 없음 (가이드 엔진을 직접 부르지 않는다 — `data-guide-key`만 붙인다).
- Produces:
  - `practiceValues`: `LOGIN_PIN="1234"`, `TRANSFER_PIN="5678"`, `RECIPIENT_BANK="새싹은행"`, `ACCOUNT="321-0123-4567"`, `AMOUNT=50000`, `BALANCE=1250000`, `BANKS=["새싹은행","든든은행","연습은행"]`.
  - `<PracticeBank recipientName: string; onFinish: () => void />` — 화면 상태 `intro → login → home → recipient → amount → confirm → pin → done`. 각 화면은 정답일 때만 다음으로 넘어감(틀린 비밀번호는 "다시 눌러주세요" 표시, 진짜 앱처럼 잠그지 않음).
  - 요소 키(연결표와 일치해야 함): `intro-next`, `login-pin`, `home-send`, `bank-saessak`(+ `bank-dundeun`, `bank-yeonseup`), `account-input`, `recipient-next`, `amount-input`, `amount-next`, `confirm-send`, `transfer-pin`, `done-ok`.
  - 숫자 입력은 큰 `NumberPad`로 하고, **표시값과 숫자 패드를 함께 감싼 요소**에 `data-guide-key`와 `data-guide-value`(현재 입력값)를 붙인다 (`login-pin`, `account-input`, `amount-input`, `transfer-pin`). `다음` 버튼(`recipient-next`, `amount-next`)은 그 바깥에 둔다.
  - 비밀번호 화면(`login-pin`, `transfer-pin`)은 4자리가 맞으면 자동으로 다음 화면으로 넘어간다 (다음 버튼 없음).
  - `PracticeCard`: recipient/amount 화면에 항상 보이는 "연습 카드" — `받는 분: {recipientName}`, `새싹은행 321-0123-4567`, `보낼 돈: 50,000원`.
  - `PracticeBanner`: 모든 화면 상단 고정 `연습용 · 진짜 돈이 아니에요`.
  - `IntroScreen`: "진짜 은행 앱에서는 처음에 신분증을 찍어 본인 확인을 해요. 연습에서는 넘어갈게요." + `다음`.
  - `LoginScreen`: "연습 비밀번호는 1234예요" 안내 표시. `PinScreen`: "연습 이체 비밀번호는 5678이에요".
  - `ConfirmScreen`: `{recipientName}님(새싹은행 321-0123-4567)에게 50,000원을 보낼까요?`
  - `DoneScreen`: `{recipientName}님에게 50,000원을 보냈어요` + 남은 잔액 `1,200,000원`.
  - `recipientName`은 React 텍스트로만 렌더링(`dangerouslySetInnerHTML` 금지).

- [ ] **Step 1: 실패하는 테스트 — `PracticeBank.test.tsx`** (user-event로 끝까지 진행)
  - 모든 화면에 배너 문구 존재.
  - 로그인에서 `1111` → 다음으로 안 넘어가고 "다시 눌러주세요"; `1234` → 홈.
  - 계좌번호를 다르게 누르면 `recipient-next` 비활성.
  - 정답으로 끝까지 → 완료 화면에 `민수님에게 50,000원을 보냈어요`, `onFinish` 호출.
  - `recipientName="<b>x</b>"`를 넘겨도 `<b>` 요소가 생기지 않음.
  - 위 요소 키 11개가 각 화면에서 `data-guide-key`로 존재.

- [ ] **Step 2: 실패 확인** → FAIL.

- [ ] **Step 3: 구현** — 중립 디자인(실존 은행과 겹치지 않는 색), 본문 20px+, 버튼 56px+.

- [ ] **Step 4: 통과 확인** → PASS.

- [ ] **Step 5: 커밋** — `git commit -m "feat(practice): neutral practice bank screens for send-allowance"`

---

### Task 8: 연습 흐름 연결 · 초대 링크 · 마지막 질문

**Files:**
- Create: `frontend/src/app/practice/page.tsx`, `frontend/src/practice/PracticeFlow.tsx`, `frontend/src/app/invite/page.tsx`, `frontend/src/app/page.tsx`(덮어쓰기)
- Test: `frontend/src/practice/PracticeFlow.test.tsx`, `frontend/src/app/invite/invite.test.tsx`

**Interfaces:**
- Consumes: Task 4 `fetchScenario`, `fetchMapping`, `parseInviteName`, `getSessionId`; Task 5 `resolveSteps`, `createGuideMachine`, `createEventQueue`; Task 6 `GuideProvider`; Task 7 `PracticeBank`.
- Produces:
  - `/practice?name=민수[&guide=off]` — appId `practice-bank`, scenarioId `send-allowance`.
  - `<PracticeFlow name: string | null; guideOff: boolean />`:
    1. 로딩: 시나리오·연결표 fetch. 실패 시 `잠시 후 다시 열어주세요` + `다시 시도` 버튼 (Review Focus 2).
    2. 1회차: `guideOff`면 solo, 아니면 guide. run마다 새 `runId`.
    3. 완료 후: guide 회차였다면 `이번엔 혼자 해볼까요?` [`혼자 해보기`] [`한 번 더 따라 하기`]. solo 회차였다면 질문 화면.
    4. 질문 화면: `진짜 은행 앱에서도 해보시겠어요?` [`예`] [`아직은`] [`모르겠어요`] → `intent_answer` (`yes`/`not_yet`/`unsure`) → `고맙습니다` 화면.
    5. `pagehide`에서 미완료 run이면 `abandoned` 후 `flushOnExit()`.
    6. 새로고침하면 처음부터 다시 시작(진행 상태 저장 안 함, 내 판단).
  - `/invite`: 이름 입력(최대 10자) → `parseInviteName` 통과 시 `/practice?name=...` 링크 생성 + `링크 복사` 버튼. 안내 문구: `할머니·할아버지께 이 링크를 카톡으로 보내주세요`. 규칙 위반 시 `한글이나 영문 10자까지 넣을 수 있어요`.
  - `/`: 서비스 소개 한 화면 + `연습 시작하기`(→ `/practice`), `손주용 링크 만들기`(→ `/invite`).

- [ ] **Step 1: 실패하는 테스트 — `PracticeFlow.test.tsx`** (api 모듈 모킹)
  - fetch 실패 → `잠시 후 다시 열어주세요`, `다시 시도` 클릭 시 재요청.
  - `name="<script>"` → 연습 카드에 `손주` (Review Focus 1).
  - guide 회차 완료 → `이번엔 혼자 해볼까요?` 표시, `혼자 해보기` → solo 모드로 새 run(runId 다름).
  - `guideOff=true` → 처음부터 말풍선 없음.
  - solo 완료 → 질문 → `예` → 큐에 `intent_answer`/`yes`.
  - `postEvents`가 계속 reject해도 끝까지 진행되고 화면에 오류 없음 (Review Focus 2).
  - 큐로 나간 어떤 이벤트에도 이름 문자열이 없음.

- [ ] **Step 2: 실패하는 테스트 — `invite.test.tsx`** — `민수` 입력 → 링크에 `name=%EB%AF%BC%EC%88%98`; `민수😀` → 안내 문구, 링크 없음.

- [ ] **Step 3: 실패 확인** → FAIL.

- [ ] **Step 4: 구현**

- [ ] **Step 5: 통과 확인** — `npm test` → 전체 PASS.

- [ ] **Step 6: 실제 동작 확인** — `docker compose up -d db`, `cd backend && ./gradlew bootRun`, `cd frontend && npm run dev`. 브라우저 모바일 크기(390px)로 `/invite` → 링크 → `/practice?name=민수`를 guide로 끝까지, 이어서 solo로 끝까지 진행. `curl -H "X-Admin-Token: dev-admin" "localhost:8080/api/metrics/scenarios/send-allowance?appId=practice-bank"` → `guideCompleted >= 1`, `soloCompletedWithoutHelp + soloCompletedWithHelp >= 1`.

- [ ] **Step 7: 커밋** — `git commit -m "feat(practice): end-to-end practice flow with invite link and final question"`

---

### Task 9: 지표 화면 (본인용)

**Files:**
- Create: `frontend/src/app/admin/metrics/page.tsx`, `frontend/src/admin/MetricsView.tsx`, `frontend/src/lib/adminApi.ts`
- Test: `frontend/src/admin/MetricsView.test.tsx`

**Interfaces:**
- Consumes: Task 3 `GET /api/metrics/scenarios/{id}?appId=`.
- Produces:
  - `fetchMetrics(scenarioId: string, appId: string, token: string): Promise<ScenarioMetrics>` (401 → `ApiError` status 401).
  - `/admin/metrics`: 토큰 입력(sessionStorage 보관) → 표시: 시도 수, 가이드 완료, 혼자 완료(도움 없이 / 도움 받고), 단계별 표(intentKey, 시작, 완료, 이탈률 = 1 - 완료/시작, 잘못 누름), 마지막 질문 응답 수. 단계 이탈률이 가장 높은 행 강조.

- [ ] **Step 1: 실패하는 테스트** — 고정 ScenarioMetrics를 넣으면 숫자·표가 보이고, 이탈률 최고 행에 강조 표시; 401이면 `토큰을 확인해주세요`; `started == 0`인 단계는 이탈률 `-`.

- [ ] **Step 2: 실패 확인** → FAIL.

- [ ] **Step 3: 구현**

- [ ] **Step 4: 통과 확인** — `npm test`, `cd backend && ./gradlew test` 둘 다 전체 PASS.

- [ ] **Step 5: 커밋** — `git commit -m "feat(admin): metrics dashboard for practice scenarios"`

---

## 이 계획에서 다루지 않는 것 (다음 계획)

- **계획 2**: AI 자동 연결표(Claude API, 화면 구조 직렬화·민감값 제거·화면 단위 캐시), 연결표 승인 화면, 돈이 움직이는 단계 확신도 기준·상담원 연결, AI 판단 감사 기록, 가상 은행 앱 ①②③과 나란히 보기 시연, AI 정확도 측정.
- **계획 3**: 시나리오 2 "입금 확인하기", 최근 보낸 사람에서 고르는 경로, AI 자연어 도움, 배포(프론트 Vercel, 백엔드 컨테이너), README.
- 계획 밖(문서·사람 작업): 문제 정의서·탐색 기록·규격 제안서·사용성 테스트 보고서.
