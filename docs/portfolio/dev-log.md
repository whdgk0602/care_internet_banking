# 개발 기록 · 면접 포인트

> 어르신 디지털 금융 첫걸음 — 공용 가이드 엔진 + 은행 연습장 (작업명 `firststep`)
>
> 작업 하나가 끝날 때마다 이 문서에 기록을 추가한다. 각 작업마다 **무엇을 했나 / 핵심 코드 / 면접 포인트 / 내린 결정**을 남긴다.
>
> - 설계: `docs/planning/specs/2026-12-18-senior-banking-guide-design.md`
> - 계획 1: `docs/planning/plans/2026-12-18-plan1-foundation.md`

---

## 한눈에 보기

| 작업 | 내용 | 테스트 | 커밋 |
|---|---|---|---|
| 0 | 기획: 문제 발견 → 방향 전환 → 설계 | - | `7afb74b` |
| 1 | 저장소 · Spring 백엔드 뼈대 · DB | 백엔드 2 | `38cfdd4` |
| 2 | 시나리오 · 연결표 API (검증 · 승인 · 시드) | 백엔드 21 | `9fa705a` |
| 3 | 익명 이벤트 수집 · 지표 | 백엔드 40 | `34a7f1c` |
| 4 | 프론트 뼈대 · API 클라이언트 · 초대 이름 | 프론트 19 | `5299505` |
| 5 | 가이드 엔진 로직 (단계 진행 · 잘못 누름 · 이벤트 큐) | 프론트 44 | `d7d3595` |
| 6 | 가이드 모듈 UI (끼워 넣는 코치마크 · 오버레이) | 프론트 55 | `6525720` |
| 7 | 연습은행 화면 (송금 9단계 · 숫자 패드 · 연습 카드) | 프론트 64 | (다음 작업 때 기입) |

**기술 스택:** Java 17 · Spring Boot 4.2 · Spring Data JPA · Flyway · PostgreSQL 16 (Docker) · H2(테스트) · Next.js 16 · TypeScript · Tailwind · Vitest · Testing Library

---

## 0. 기획 — 문제를 어떻게 찾았나

### 흐름
1. **목표 설정**: 은행권 IT 직무 공고는 프론트/백 구분보다 "금융 플랫폼 기획·운영·유지보수"를 요구한다. 기존 포트폴리오엔 금융이 없다.
2. **첫 후보 폐기**: 미니 은행 + 백오피스 같은 안은 "모든 은행이 이미 가진 기능 = 클론"이라 버림.
3. **조사**: 은행의 고민(AI 전환, 보이스피싱 1.26조, 점포 14% 감소)과 고객 불편을 조사.
4. **가설 검증**: "어르신 사용자가 줄었을 것" → 데이터상 **틀림**. 60대 이상 이용 경험은 28.9% → 53.8%로 증가. 하지만 절반은 여전히 안 쓰고, 미이용 사유 1위는 "불편함/어려움".
5. **문제 재정의**: 조부모님 관찰 — 카카오톡·유튜브는 친구 추천으로 자연스럽게 익혔지만 은행 앱은 "배우는 과정 자체가 무섭고 어렵고 귀찮다".
6. **빈칸 발견**: 은행 대응은 고령자 모드(인증 통과 후에야 켤 수 있음)와 오프라인 교육(효과 측정 없음)뿐. 앱 안에서 막혔을 때 도와줄 길이 없다.
7. **아이디어 → 벽 → 전환**: "아무 은행 앱 위에 띄우는 공용 코치마크" → 그 기술(오버레이·접근성 권한)이 **보이스피싱 악성앱 기법과 동일**해 은행이 차단 → **은행 앱에 내장되는 공용 모듈 + AI 자동 연결표**로 전환.

### 면접 포인트
- **"왜 이 주제인가?"** → 데이터로 가설을 세웠다가 틀린 걸 확인하고, 관찰로 문제를 다시 정의한 과정을 이야기한다. "사용자가 줄었다"가 아니라 "절반이 배우는 문턱을 못 넘는다"가 진짜 문제.
- **"기존 은행 서비스와 뭐가 다른가?"** → 은행은 앱을 쉽게 만드는 데 집중, 나는 "배우는 경험"과 "틀려도 괜찮은 첫 경험"에 집중. 그리고 은행이 안 재는 "정말 혼자 쓰게 됐나"를 잰다.
- **"오버레이를 왜 포기했나?"** → 금융 보안 이해를 보여주는 장면. 어르신을 돕는 기술이 어르신을 노리는 사기 기술과 같은 모양이 된다.

---

## 1. 저장소 · Spring 백엔드 뼈대 · DB

### 무엇을 했나
- git 저장소(`main`에는 문서만, 작업은 `feat/plan1-foundation`).
- Spring Boot 백엔드 생성, PostgreSQL을 `docker-compose.yml`로 실행.
- Flyway 마이그레이션 `V1__init.sql`: 연결표 테이블 `app_mapping`, 측정 이벤트 테이블 `guide_event`.
- 상태 확인 API `GET /api/health`.

### 핵심 코드
```sql
-- backend/src/main/resources/db/migration/V1__init.sql
CREATE TABLE app_mapping (
  id BIGSERIAL PRIMARY KEY,
  app_id VARCHAR(50) NOT NULL,
  scenario_id VARCHAR(50) NOT NULL,
  steps_json TEXT NOT NULL,
  status VARCHAR(20) NOT NULL,      -- DRAFT | APPROVED | RETIRED
  source VARCHAR(20) NOT NULL,      -- MANUAL | AI
  ...
);
```
```yaml
# application.yml — 스키마는 Flyway가 만들고 JPA는 검증만
spring.jpa.hibernate.ddl-auto: validate
```

### 면접 포인트
- **"왜 Flyway를 썼나? JPA 자동 생성(ddl-auto)이 편하지 않나?"** → 금융 시스템에서 운영 DB 스키마가 코드 실행 중에 자동으로 바뀌는 건 위험하다. 마이그레이션 파일로 버전을 남기고 리뷰할 수 있어야 한다. JPA는 `validate`로 엔티티와 스키마가 어긋나면 기동 자체를 막는다.
- **"테스트는 어떤 DB로?"** → 테스트는 H2(PostgreSQL 호환 모드)로 빠르게, 실제 기동은 Docker Postgres로 마이그레이션까지 확인.
- **"왜 Spring Boot 4인가?"** → 공식 생성기가 3.x를 더 이상 제공하지 않고, 3.5는 2026년 중반 무료 지원 종료. 지원 끝난 버전으로 새 프로젝트를 시작하지 않았다.

### 내린 결정
- Spring Boot 4.2.1 (계획은 3.x) — 위 이유.
- H2는 테스트 전용 의존성으로 제한.

---

## 2. 시나리오 · 연결표 API (검증 · 승인 · 시드)

### 무엇을 했나
- **시나리오**를 화면이 아니라 **할 일(의도) 단위**로 정의: "손주에게 용돈 보내기" = 할 일 9개 / 단계(stage) 7개.
- **연결표**: 은행 앱마다 "이 할 일은 우리 앱의 이 화면, 이 요소"를 적은 표. 앱의 실제 순서대로 나열.
- **검증기**: 할 일 누락·중복·모르는 할 일·단계 역행·빈 요소 이름을 거부.
- **승인 절차**: 새 연결표는 `DRAFT` → 승인해야 `APPROVED`로 서비스 노출, 기존 승인본은 `RETIRED`.
- **관리자 토큰 필터**, **CORS**, 기동 시 연습은행 연결표 **자동 시드**.

### 핵심 코드
```json
// scenarios/send-allowance.json — 단계 사이 순서는 고정, 같은 단계 안은 자유
"stages": [
  [{ "key": "id-check-info", ... }],
  [{ "key": "login", "completion": { "type": "value", "expected": "1234" } }],
  [{ "key": "open-transfer", ... }],
  [ { "key": "select-bank" }, { "key": "enter-account" }, { "key": "enter-amount" } ],
  [{ "key": "confirm", "moneyCritical": true }], ...
]
```
```java
// MappingValidator — 같은 단계 안에서는 순서 자유, 단계는 거꾸로 갈 수 없음
if (stage < lastStage) {
    errors.add("Intent " + key + " must not come after " + lastKey);
}
```
```java
// MappingService.approve — 승인하면 같은 앱·시나리오의 기존 승인본은 은퇴
repository.findByAppIdAndScenarioIdAndStatus(appId, scenarioId, APPROVED).forEach(AppMapping::retire);
mapping.approve();
```
```java
// AdminTokenFilter — 토큰 비교는 상수 시간
MessageDigest.isEqual(adminToken, given.getBytes(UTF_8))
```

### 면접 포인트
- **"왜 화면 단위가 아니라 할 일 단위인가?"** → 은행마다 화면 순서가 다르다(받는 사람 먼저 vs 금액 먼저). 할 일로 정의하고 은행별 연결표로 풀면 시나리오 하나로 모든 은행을 지원한다. 이 구조가 "공용 표준" 제안의 실체.
- **"단계(stage) 개념은 왜 필요했나?"** → "확인 → 비밀번호"처럼 순서가 바뀌면 안 되는 것과, "은행 고르기 / 계좌 / 금액"처럼 은행마다 달라도 되는 것을 구분하기 위해.
- **"왜 승인 절차를 두었나?"** → 계획 2에서 AI가 연결표를 만든다. 금융에서 AI 결과를 그대로 서비스에 내보내면 안 된다. 2026년 금융위 AI 가이드라인(사람의 최종 승인)과 맞물리는 설계를 처음부터 넣었다.
- **"토큰 비교를 왜 MessageDigest.isEqual로?"** → 일반 문자열 비교는 앞에서부터 다르면 바로 끝나서, 응답 시간으로 토큰을 한 글자씩 추측할 수 있다(타이밍 공격).

### 내린 결정
- 없는 시나리오/연결표 → 404, 빈 연결표 거부 (계획에 없던 보강).

---

## 3. 익명 이벤트 수집 · 지표

### 무엇을 했나
- `POST /api/events`: 1~50개 묶음, 하나라도 잘못되면 묶음 전체 거부.
- **개인정보 차단**: 약속된 필드 외의 필드가 오면 거부(초대 이름 등이 실수로 저장되는 것을 원천 차단).
- `GET /api/metrics/...`: 시도 수, 가이드 완료, 혼자 완료(도움 없이/도움 받고), 단계별 시작·완료·잘못 누름, 마지막 질문 응답.

### 핵심 코드
```java
// EventRequest — 모르는 필드를 모아 두었다가 하나라도 있으면 검증 실패
@JsonAnySetter
public void collectUnknown(String name, Object value) { unknownFields.put(name, value); }

@AssertTrue(message = "unknown fields are not allowed")
public boolean isFreeOfUnknownFields() { return unknownFields.isEmpty(); }

@AssertTrue(message = "answer is only allowed on intent_answer, and required there")
public boolean isAnswerConsistent() { return (type == INTENT_ANSWER) == (answer != null); }
```
```java
// MetricsService — 시도(run) 단위로 묶어서 완료 유형 분류
if (!hasType(run, "scenario_completed")) continue;
if ("guide".equals(mode)) guideCompleted++;
else if (hasType(run, "help_requested")) soloWithHelp++;
else soloWithoutHelp++;
```

### 면접 포인트
- **"개인정보는 어떻게 다뤘나?"** → 세 겹: ① 프론트는 이름을 이벤트에 넣지 않는다 ② 백엔드는 모르는 필드가 오면 거부한다 ③ DB 스키마에 이름 컬럼 자체가 없다. "실수해도 저장될 수 없는 구조"를 만들었다.
- **"`@JsonIgnoreProperties(ignoreUnknown = false)`면 되지 않나?"** → 그 값은 기본값이라 Spring의 전역 설정(모르는 필드 무시)을 이기지 못한다. 직접 모아서 검증하는 방식으로 확실하게 막았다. (실제로 계획 단계에서 틀렸던 부분)
- **"왜 '도움 없이 완료'와 '도움 받고 완료'를 나눴나?"** → 은행 교육의 맹점은 "교육 후 정말 혼자 쓰게 됐는지"를 안 재는 것. 이 구분이 그 질문에 대한 답이 된다.
- **"중복 이벤트는?"** → 같은 시도에서 완료가 두 번 와도 한 번으로 센다(테스트로 보장). 단계별 시작·완료도 "시도 수" 기준으로 센다.

### 내린 결정
- 모르는 필드 거부 방식 변경(위 이유).
- 마지막 질문 이벤트에는 응답 값 필수.

---

## 4. 프론트 뼈대 · API 클라이언트 · 초대 이름

### 무엇을 했나
- Next.js 16 + TypeScript + Tailwind, 테스트는 Vitest + Testing Library.
- 백엔드와 같은 데이터 형식(`src/guide/types.ts`).
- API 클라이언트: 시나리오·연결표 조회, 이벤트 전송.
- 익명 세션 ID(브라우저별 무작위 UUID).
- 초대 이름 규칙: 한글·영문 1~10자, 아니면 "손주".

### 핵심 코드
```ts
// api.ts — 측정 실패가 연습을 멈추게 하면 안 된다
export async function postEvents(events: GuideEvent[]): Promise<void> {
  if (events.length === 0) return;
  try {
    const response = await fetch(`${API_BASE_URL}/api/events`, { method: "POST", ... });
    if (!response.ok) console.warn(`postEvents failed with status ${response.status}`);
  } catch (e) {
    console.warn("postEvents failed", e);
  }
}
```
```ts
// inviteName.ts — 허용 목록 방식
const NAME_RULE = /^[가-힣A-Za-z]{1,10}$/;
export function parseInviteName(raw: string | null): string {
  const trimmed = (raw ?? "").trim();
  return NAME_RULE.test(trimmed) ? trimmed : "손주";
}
```

### 면접 포인트
- **"이벤트 전송이 실패하면?"** → 조용히 버린다. 측정은 부가 기능이고, 어르신의 연습 흐름이 주 기능이다. 주 기능이 부가 기능에 의존하지 않게 설계했다.
- **"초대 이름을 왜 이렇게 엄격하게?"** → 은행처럼 보이는 화면에 아무 글자나 넣을 수 있으면, 피싱처럼 보이는 링크를 만드는 데 악용될 수 있다. 금지 목록이 아니라 허용 목록 방식으로 막았다.
- **"세션 ID는 개인정보 아닌가?"** → 브라우저에서 만든 무작위 값이고 사람 정보와 연결되지 않는다. 같은 사람이 몇 번 시도했는지만 알 수 있다.

### 내린 결정
- `@types/node` 24로 상향(vitest 의존성 충돌 해결).
- 저장소 전체 줄바꿈 LF 통일(`.gitattributes`).

---

## 5. 가이드 엔진 로직 (단계 진행 · 잘못 누름 · 이벤트 큐)

### 무엇을 했나
- `resolveSteps`: 시나리오(무엇을 할지)와 앱별 연결표(어디서 할지)를 합쳐, 그 앱의 순서대로 단계 목록을 만든다.
- `createGuideMachine`: 가이드 한 번의 진행을 관리하는 상태 기계. 화면(DOM)을 전혀 모르고, "무엇이 눌렸다 / 값이 이렇게 바뀌었다"만 받아서 진행 여부를 판단하고 측정 이벤트를 낸다.
- `createEventQueue`: 측정 이벤트를 모아서 2초마다 또는 10개가 쌓이면 보낸다. 페이지를 닫을 때 남은 것을 보낸다.
- `postEventsOnExit`: 페이지 종료 시 전송(`fetch keepalive`).
- 테스트 25개 추가(누적 프론트 44개). 테스트 데이터로 **백엔드의 실제 시나리오·연결표 JSON 파일**을 그대로 불러 쓴다.

### 핵심 코드
```ts
// guideMachine.ts — 잘못 누름 판정: 막지도 벌주지도 않고 횟수만 기록
onTap(elementKey) {
  if (state.completed) return;                 // 다 끝난 뒤의 연타는 무시 → 완료 이벤트 1회 보장
  const step = state.current!;
  if (step.intent.completion.type === "value") {
    if (valueMatched && elementKey === step.submitElementKey) { completeStep(); return; }
    if (elementKey === step.elementKey) return; // 숫자 패드 누르기는 실수가 아니라 진행 중
  } else if (elementKey === step.elementKey) {
    completeStep(); return;
  }
  emit("wrong_tap", { intentKey: step.intent.key });
}
```
```ts
// guideMachine.ts — 값이 맞는 순간 강조를 '다음' 버튼으로 옮기고, 지우면 되돌린다
const matches = digitsOnly(value) === digitsOnly(completion.expected); // "5,678" == "5678"
if (matches !== valueMatched) {
  valueMatched = matches;
  update({ highlightKey: matches ? step.submitElementKey : step.elementKey });
}
```
```ts
// eventQueue.ts — 정해진 키만 필드 단위로 조립: 다른 값이 섞여 나갈 수 없다
const event: GuideEvent = { sessionId, runId, scenarioId, appId, mode: base.getMode(), type, clientTs };
if (extra?.intentKey !== undefined) event.intentKey = extra.intentKey;
```

### 면접 포인트
- **"왜 상태 기계를 화면과 분리했나?"** → 이 엔진은 연습은행뿐 아니라 다른 은행 앱에도 끼워 넣는 "공용 모듈"이 목표다. 화면을 모르는 순수 로직이라 어떤 앱의 화면이든 "눌림/값 변화"만 전달하면 동작한다. 그리고 브라우저 없이 빠르게 테스트할 수 있다(12개 테스트가 수 밀리초).
- **"같은 버튼을 연타하면 송금이 두 번 되나?"** → 마지막 단계 완료 뒤에는 모든 입력을 무시하게 만들어 `scenario_completed`가 정확히 한 번만 기록된다. 실제 금융 앱의 "이체 버튼 중복 클릭 방지"와 같은 문제의식이다. 테스트로 고정했다.
- **"어르신이 계속 잘못 누르면?"** → 진행을 막거나 경고를 띄우지 않는다. 같은 안내가 계속 보이고, 잘못 누른 횟수만 기록한다. 이 횟수가 "어느 단계가 어려운가"를 보여주는 기획 지표가 된다.
- **"숫자 패드를 누르는 것도 다른 곳을 누른 건데?"** → 값을 넣는 단계에서는 입력 영역 안의 탭을 실수로 세지 않는다. 이 구분이 없으면 지표가 전부 '실수'로 오염된다. 데이터 품질을 설계 단계에서 챙긴 사례.
- **"React에 어떻게 붙이나?"** → 상태가 바뀔 때마다 새 객체를 만들고 구독 함수를 제공한다. React의 `useSyncExternalStore`와 바로 연결되는 구조다(Task 6).
- **"왜 sendBeacon이 아니라 fetch keepalive?"** → 다른 도메인으로 보내는 beacon은 `application/json`을 실을 수 없고, 백엔드는 JSON만 받는다. `keepalive` fetch는 페이지가 닫혀도 요청이 살아남으면서 정상적인 CORS를 따른다. 계획을 그대로 따르지 않고 실제 제약을 확인해 바꾼 결정.
- **"프론트와 백엔드 데이터가 어긋나면?"** → 프론트 테스트가 백엔드 리소스 폴더의 실제 JSON을 읽는다. 백엔드에서 시나리오를 바꾸면 프론트 테스트가 바로 깨져서 알려준다.

### 내린 결정
- 종료 시 전송을 `navigator.sendBeacon` → `fetch keepalive`로 변경(위 이유). 계획의 "sendBeacon" 표기와 다름.
- `createEventQueue`에 종료용 전송 함수를 세 번째 인자로 주입 가능하게 함(테스트 용이성).
- 값이 맞은 뒤 다시 지우면 강조를 입력칸으로 되돌림(계획에 없던 경우를 추가로 처리하고 테스트함).
- solo 모드에서만 도움 요청이 의미 있음: guide 모드의 `requestHelp()`는 아무 일도 하지 않는다(안내가 이미 보이므로 이벤트도 내지 않음).
- 전송에 실패한 이벤트는 다시 시도하지 않고 버린다(측정은 부가 기능).
- 단계가 0개면 생성 시 에러(백엔드 검증이 막지만 방어).

---

## 6. 가이드 모듈 UI (끼워 넣는 코치마크 · 오버레이)

### 무엇을 했나
- `<GuideProvider machine={...}>`: 어떤 화면이든 이것으로 감싸고, 화면 요소에 `data-guide-key`만 붙이면 가이드가 동작한다. 앱 코드는 그 외에 바꿀 것이 없다.
- `<Coachmark>`: 화면을 어둡게 덮고 눌러야 할 곳만 구멍을 뚫는 오버레이, 대상 옆 말풍선(안내 문구 + `다시 보기`), 혼자 해보기 모드의 하단 버튼(`도와주세요` / `가이드로 돌아가기`).
- 대상 요소가 아직 화면에 없으면(화면 전환 직후) 말풍선을 그리지 않고, 나타나는 순간 표시한다(`MutationObserver`).
- `useGuideState()` 훅: React 컴포넌트에서 가이드 상태를 읽는다.
- 테스트 11개 추가(누적 프론트 55개).

### 핵심 코드
```tsx
// GuideProvider.tsx — document의 capture 단계에서 듣는다: 앱의 버튼 코드를 하나도 고치지 않아도 된다
const onClick = (e: MouseEvent) => {
  const target = e.target instanceof Element ? e.target : null;
  if (!target || target.closest("[data-guide-ui]")) return;          // 가이드 자신의 UI는 무시
  const keyed = target.closest<HTMLElement>("[data-guide-key]");
  if (!keyed && !target.closest(INTERACTIVE)) return;                // 빈 곳 터치는 실수가 아님
  const key = keyed?.dataset.guideKey ?? null;

  const s = machine.state();
  if (s.mode === "guide" && !s.completed && !isAllowed(s, key)) {
    e.preventDefault();
    e.stopPropagation();   // 잘못 누른 버튼이 실제로 동작하지 않게 막고
    replay();              // 같은 안내를 다시 강조
  }
  machine.onTap(key);
  reportValueSoon();       // 앱이 다시 그려진 다음 프레임에 값을 읽는다
};
```
```tsx
// Coachmark.tsx — 판 4장으로 둘러싸 "진짜 구멍"을 만든다: 구멍 안의 터치는 앱에 그대로 전달
<div data-guide-ui onClick={wrongTap} style={{ top: 0, left: 0, right: 0, height: hole.top }} />
<div data-guide-ui onClick={wrongTap} style={{ top: hole.top + hole.height, left: 0, right: 0, bottom: 0 }} />
...
```
```ts
// guideContext.ts — 외부 상태 저장소(상태 기계)를 React에 안전하게 연결
return useSyncExternalStore(machine.subscribe, machine.state, machine.state);
```

### 면접 포인트
- **"공용 모듈이라는 게 구체적으로 뭔가?"** → 은행 앱이 해야 할 일은 두 가지뿐이다. 화면을 `GuideProvider`로 감싸고, 버튼에 `data-guide-key` 이름표를 붙이는 것. 클릭은 문서 전체에서 capture 단계로 듣기 때문에 기존 버튼의 이벤트 코드를 하나도 고치지 않는다. 이것이 "다른 은행 앱에도 들어가는 모듈"이라는 기획을 기술적으로 뒷받침한다.
- **"왜 외부 오버레이가 아니라 앱 안에 넣었나?"** → 다른 앱 위에 화면을 띄우거나 접근성 권한으로 남의 앱을 읽는 방식은 보이스피싱 악성 앱이 쓰는 기법과 같다. 은행이 직접 자기 앱에 넣는 내장형이어야 안전하다. 이 모듈은 대신 눌러주지 않고, 보고, 가리키고, 실수만 막는다.
- **"잘못 누르면 실제로 어떻게 되나?"** → 가이드 모드에서는 이중으로 막는다. ① 화면상으로는 어두운 판이 다른 버튼을 덮고 있고, ② 그래도 이벤트가 들어오면 capture 단계에서 `stopPropagation`으로 앱에 전달되지 않게 한다. 어르신이 엉뚱한 버튼을 눌러 길을 잃는 일이 없다.
- **"화면 전환 직후 버튼이 아직 없으면?"** → 말풍선을 그리지 않고 기다린다. `MutationObserver`가 DOM 변화를 감지하면 다음 프레임에 다시 찾아서 표시한다. 같은 위치면 다시 그리지 않도록 비교해서, 관찰과 그리기가 서로를 부르는 무한 반복도 막았다.
- **"왜 값을 다음 프레임에 읽나?"** → capture 단계 리스너는 앱의 클릭 처리보다 먼저 실행된다. 그 순간에는 숫자 패드에 아직 숫자가 반영되지 않았다. 한 프레임 뒤, 앱이 다시 그린 뒤에 읽어야 정확하다.
- **"어르신용 화면 기준은?"** → 말풍선 글자 22px, 버튼 높이 56px 이상, 흰 바탕에 검은 글자와 노란 테두리로 고대비. 돈이 오가는 단계에는 "천천히 확인해요" 문구를 추가했다. 움직임 줄이기 설정을 켠 사용자에게는 애니메이션을 끈다.
- **"테스트는 어떻게?"** → 2단계짜리 가짜 앱을 만들어, 실제 사용자처럼 클릭하고 화면 문구로 검증한다(Testing Library). 늦게 나타나는 버튼, 오버레이 클릭, 막힌 버튼의 핸들러가 호출되지 않는 것까지 테스트했다.

### 내린 결정
- 잘못 누름을 오버레이로만 막지 않고 capture 단계에서도 막음(계획보다 한 겹 추가). 화면 배치가 어긋나도 엉뚱한 동작이 일어나지 않게.
- 잘못 누르면 말풍선 강조 애니메이션을 다시 재생(Review Focus 4 "같은 안내 재표시").
- 컨텍스트와 훅을 `guideContext.ts`로 분리. Provider와 Coachmark가 서로를 import하는 순환을 피하려고.
- 돈이 오가는 단계(`moneyCritical`)에 경고 문구 추가(계획에 없음, 스펙의 금융 안전 원칙 반영).
- `GuideProvider`는 함수가 든 객체를 props로 받으므로 서버 컴포넌트에서 직접 쓰지 않고 클라이언트 컴포넌트 안에서만 쓴다(Task 8).
- jsdom에는 실제 레이아웃이 없어서 구멍 위치는 Task 8에서 실제 브라우저로 확인할 예정.

---

## 7. 연습은행 화면 (송금 9단계 · 숫자 패드 · 연습 카드)

### 무엇을 했나
- 실존 은행과 겹치지 않는 중립 디자인의 "연습은행"을 만들었다. 흐름은 본인 확인 안내 → 로그인 비밀번호 → 홈 → 받는 분(은행 선택 + 계좌번호) → 금액 → 확인 → 이체 비밀번호 → 완료.
- 모든 화면 위에 `연습용 · 진짜 돈이 아니에요` 배너를 고정했다.
- 받는 분·금액 화면에 항상 보이는 **연습 카드**: 받는 분 이름, `새싹은행 321-0123-4567`, `보낼 돈: 50,000원`. 어르신이 자기 정보를 입력하는 일이 없다.
- 큰 숫자 패드. 표시칸과 패드를 하나로 감싼 요소에 `data-guide-key`와 현재 값(`data-guide-value`)을 붙였다.
- 비밀번호가 틀리면 "다시 눌러주세요"만 띄운다. 진짜 앱처럼 잠그지 않는다.
- 홈에 `거래내역`·`공과금` 같은 다른 버튼도 둬서, "보내기 버튼 찾기"가 실제 앱처럼 하나의 과제가 되게 했다.
- 이 화면들은 가이드 엔진을 전혀 모른다. `data-guide-key` 이름표만 붙어 있다. 실제 은행 앱이 모듈을 넣을 때와 같은 조건이다.
- 테스트 9개(화면 단위 7 + **연결표·가이드 엔진·화면을 모두 붙인 통합 테스트 2**). 누적 프론트 64개.

### 핵심 코드
```tsx
// NumberPad.tsx — 표시칸 + 패드를 한 요소로 묶고 이름표와 현재 값을 붙인다
<div data-guide-key={guideKey} data-guide-value={value}>
  <div aria-live="polite">{display}</div>
  <NumberPad onDigit={(d) => value.length < maxLength && onChange(value + d)} ... />
</div>
```
```tsx
// PinEntry.tsx — 4자리가 차면 잠깐 보여준 뒤 판정: 맞으면 다음 화면, 틀리면 다시(잠그지 않음)
useEffect(() => {
  if (pin.length < PIN_LENGTH) return;
  const timer = setTimeout(() => {
    if (pin === expected) onSuccess();
    else { setWrong(true); setPin(""); }
  }, PIN_ADVANCE_DELAY_MS); // 300ms
  return () => clearTimeout(timer);
}, [pin, expected, onSuccess]);
```
```tsx
// PracticeBank.guide.test.tsx — 백엔드의 실제 연결표 + 실제 엔진 + 실제 화면으로 9단계 끝까지
expect(events.filter((e) => e.type === "wrong_tap")).toEqual([]);
expect(events.filter((e) => e.type === "step_completed").map((e) => e.intentKey))
  .toEqual(steps.map((s) => s.intent.key));
```

### 면접 포인트
- **"왜 진짜 은행처럼 안 만들었나?"** → 실존 은행의 이름·색·배치를 흉내 내면 피싱 화면으로 오해받거나 악용될 수 있다. 그래서 가짜 은행 이름(새싹은행·든든은행·연습은행), 어떤 은행 브랜드와도 겹치지 않는 보라·회색 계열, 모든 화면의 "연습용" 배너를 썼다. 기획 단계의 안티 목표를 화면에 그대로 반영한 것이다.
- **"개인정보는?"** → 어르신은 아무것도 입력하지 않는다. 계좌번호·금액·비밀번호는 모두 화면에 적힌 연습값이다. 손주가 링크에 넣은 이름도 화면 텍스트로만 쓰이고, React가 문자열로 처리하므로 `<b>` 같은 태그를 넣어도 HTML로 해석되지 않는다(테스트로 확인).
- **"통합 테스트에서 뭘 발견했나?"** (가장 좋은 사례) → 비밀번호 4자리째를 누르는 순간 바로 다음 화면으로 넘기면 가이드가 로그인 단계에서 멈춘다. 가이드는 앱이 다시 그린 다음 프레임에 값을 읽는데, 그때는 입력칸이 이미 사라졌기 때문이다. 지연을 0으로 바꿔 통합 테스트가 실제로 실패하는 것(`Expected "open-transfer", Received "login"`)을 확인했다. 그래서 4자리가 찬 상태를 300ms 보여준 뒤 넘어가게 했다. 어르신에게도 "다 눌렀다"는 확인이 된다. 이것은 **모듈을 넣는 앱이 지켜야 할 통합 조건**이다: "입력값이 화면에 반영된 뒤에 화면을 바꾼다." 은행에 모듈을 제공할 때 연동 가이드 문서에 들어갈 항목이다.
- **"틀린 비밀번호를 왜 안 잠그나?"** → 연습의 목적은 두려움을 줄이는 것이다. 잠금은 실제 앱의 보안 장치이지 연습에 필요한 경험이 아니다. 대신 화면에 연습 비밀번호를 항상 보여준다.
- **"쓸데없는 버튼은 왜 넣었나?"** → 실제 앱에는 버튼이 많다. 버튼이 하나뿐이면 연습이 실전으로 이어지지 않고, "잘못 누름" 지표도 의미가 없다. 가이드 모드에서는 이 버튼이 막히고 잘못 누름 1회로 기록되는 것도 통합 테스트로 확인했다.
- **"접근성은?"** → 숫자 표시칸은 `aria-live`, 비밀번호 점은 "2자리 눌렀어요" 같은 라벨, 지우기 버튼은 `한 칸 지우기` 라벨, 은행 선택은 `aria-pressed`. 테스트도 역할·이름으로 버튼을 찾기 때문에, 테스트가 통과한다는 것 자체가 화면 읽기 프로그램으로 쓸 수 있다는 근거가 된다.

### 내린 결정
- 비밀번호 화면은 4자리가 차면 300ms 뒤에 넘어감(위 이유, 계획에는 "자동으로 넘어감"만 있었음).
- 공통 스타일(`screens/ui.ts`)과 `PinEntry`·`NumberField` 컴포넌트를 추가로 분리(계획의 파일 목록에 없음).
- 홈에 연습용이 아닌 다른 버튼 2개 추가.
- 금액 앞의 0은 무시. 금액은 최대 7자리.
- 화면 단위 테스트 외에 가이드 통합 테스트 파일(`PracticeBank.guide.test.tsx`)을 추가함.
- 남은 과제: 앱이 지연 없이 바로 화면을 바꿔도 동작하도록, 가이드가 값 속성 변화를 `MutationObserver`로 즉시 읽는 방식을 계획 2에서 검토한다.

---

## 다음 작업 (예정)

| 작업 | 내용 |
|---|---|
| 8 | 전체 흐름 연결: 초대 링크, 가이드 → 혼자 해보기, 마지막 질문 |
| 9 | 지표 화면 |
