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
| 0 | 기획: 문제 발견 → 방향 전환 → 설계 | - | `2795b3e` |
| 1 | 저장소 · Spring 백엔드 뼈대 · DB | 백엔드 2 | `770beb2` |
| 2 | 시나리오 · 연결표 API (검증 · 승인 · 시드) | 백엔드 21 | `a005de4` |
| 3 | 익명 이벤트 수집 · 지표 | 백엔드 40 | `7448e25` |
| 4 | 프론트 뼈대 · API 클라이언트 · 초대 이름 | 프론트 19 | `11a68e6` |
| 5 | 가이드 엔진 로직 (단계 진행 · 잘못 누름 · 이벤트 큐) | 프론트 44 | `41abdb8` |
| 6 | 가이드 모듈 UI (끼워 넣는 코치마크 · 오버레이) | 프론트 55 | `f87f15b` |
| 7 | 연습은행 화면 (송금 9단계 · 숫자 패드 · 연습 카드) | 프론트 64 | `d23d650` |
| 8 | 전체 흐름 · 초대 링크 · 마지막 질문 + 실제 브라우저 검증 | 프론트 77 · 백엔드 40 | `59d0b47` |
| 9 | 지표 화면 + 관리 API의 CORS 결함 수정 | 프론트 86 · 백엔드 43 | `51b30ff` |
| 10 | 브랜치 전체 리뷰 반영 (관리 토큰 우회 등 8건) | 프론트 88 · 백엔드 57 | `59a972f` |
| 11 | [계획 2] 의미 기반 위치 지정자 + 화면 구조 찍기 | 프론트 102 | `c4f14a2` |
| 12 | [계획 2] 돈 단계 확신도 안전장치 + 혼자 해보기 보강 + 식별자 없는 앱의 탭 판정 | 프론트 115 · 백엔드 59 | `b6b9934` |
| 13 | [계획 2] 도토리뱅크 (가상) + 시연 화면 `/demo/[appId]` | 프론트 123 | `32eacb7` |
| 14 | [계획 2] 바다은행 (가상) + 세 앱 나란히 보는 `/demo` | 프론트 129 | `277162e` |
| 15 | [계획 2] 화면 구조 저장 API + AI 관련 테이블 | 백엔드 71 | `bff899d` |
| 16 | [계획 2] 수집 모드: 앱을 한 번 눌러 화면 구조를 서버로 | 프론트 136 · 백엔드 72 | `d3ddc63` |
| 17 | [계획 2] AI 연결표 조립 · 캐시 · 감사 기록 · 정확도 + 승인 잠금 | 백엔드 90 | `93fc8a9` |
| 18 | [계획 2] OpenRouter 연결(무료 모델) + 공용 프롬프트 | 백엔드 107 | `3694b3a` |
| 19 | [계획 2] AI 연결표 검토·승인 화면 | 프론트 147 · 백엔드 107 | `8e1c98d` |
| 20 | [계획 2] 무료 모델로 전체 시연 — 정확도 · 조정 · 처음 보는 앱 | 프론트 148 · 백엔드 108 | `0dc68ad` |
| 21 | [계획 2] 브랜치 전체 리뷰 반영 | 프론트 151 · 백엔드 111 | `f1f722c` |
| 22 | [계획 3] 운영 설정 · Docker 이미지 · Render 설정 파일 | 백엔드 114 | `6263b08` |
| 23 | [계획 3] 잠든 서버 깨우기 화면 | 프론트 163 | `15f4ea6` |
| 24 | [계획 3] 브랜치 전체 리뷰 반영 | 프론트 165 · 백엔드 114 | `d2578e7` |
| 25 | [계획 3] 실제 배포 · 공개 주소 확인 · README | — | `5b0171b` |
| 26 | [계획 3] 운영 AI 연결표 생성·승인 · 무료 모델 교체 | — | `7ab31f0` |
| 27 | [계획 4] 길 안내 상태 머신 + 단서 규칙 | Task 1 | `ad619ac` |
| 28 | [계획 4] 늘봄뱅크 (가상) · 팝업 인식 · 탭한 요소 찾기 | Task 2 | `c37f1b6` |
| 29 | [계획 4] 화면 사이 연결(앱 지도) 수집 | Task 3 | `b66c161` |
| 30 | [계획 4] 수집한 지도에서 최단 경로 계산 | Task 4 | `3f6e6b0` |
| 31 | [계획 4] AI 목적지 고르기 + 경로 연결표 초안·승인 | Task 5 | `fea8234` |
| 32 | [계획 4] 할 일 고르기 — 큰 버튼 + 말하기 | Task 6 | `25b3341` |
| 33 | [계획 4] 길 안내 화면 — 한 단계씩, 길을 잃어도 돌아오게 | Task 7 | `24f811e` |
| 34 | [계획 4] 메뉴 찾기 측정 — 이벤트 + 측정 화면 | Task 8 | `77b0bfe` |
| 35 | [계획 4] 관리 화면 "경로 연결표" 탭 — 생성·초안 목록·승인 | Task 9 | `674d3ce` |
| 36 | [계획 4] 로컬 끝까지 점검 — 자동 스크롤, Suspense | Task 10 전 | `846b15a` |
| 37 | [계획 4] 전체 리뷰 반영 — 숨은 페이지, 새로 시작, 따라갈 수 있는 경로 | Task 10 | `106daae` |
| 38 | [계획 4] 배포 빌드 429 — Maven Central 미러 | Task 10 | (다음 작업 때 기입) |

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

## 8. 전체 흐름 · 초대 링크 · 마지막 질문 + 실제 브라우저 검증

### 무엇을 했나
- `/` 첫 화면, `/invite` 손주용 링크 만들기, `/practice?name=민수[&guide=off]` 연습.
- `PracticeFlow`: 불러오기 → **가이드 따라 하기** → "이번엔 혼자 해볼까요?" → **혼자 해보기** → "진짜 은행 앱에서도 해보시겠어요?"(예 / 아직은 / 모르겠어요) → 고맙습니다.
- 회차(run)마다 새 runId, 새 상태 기계, 새 이벤트 큐. 새로고침하면 처음부터(진행 상태를 저장하지 않음).
- 불러오기 실패 → "잠시 후 다시 열어주세요" + `다시 시도`. 이벤트 전송이 전부 실패해도 연습은 끝까지 진행.
- 중간에 나가면(탭 닫기 또는 앱 안에서 다른 페이지로 이동) `abandoned` 기록 후 남은 이벤트 전송. 한 회차에 한 번만.
- 테스트 13개 추가(누적 프론트 77개). **실제 서버(Spring + PostgreSQL) + 실제 브라우저로 가이드 → 혼자 해보기 → 질문까지 끝까지 진행**하고, 지표 API로 기록을 확인했다.

### 실제 브라우저에서 발견하고 고친 것 (테스트로는 못 잡은 것)
| 발견 | 원인 | 조치 |
|---|---|---|
| Next 16 경고: 쿼리 읽기가 페이지 미리 만들기를 막음 | `searchParams`를 `Suspense` 밖에서 `await` | 쿼리를 읽는 부분만 `Suspense`로 감싸고 "준비하고 있어요" 화면 |
| 연습 화면이 좁게 쪼그라듦 | `body`가 flex 컨테이너라 `mx-auto` 상자가 내용 크기로 줄어듦 | `w-full` 추가 |
| **계좌번호 단계에서 말풍선이 연습 카드를 가림** | 아래 공간이 없어 말풍선이 위로 가며 카드 위에 겹침 | 안내 문구 자체에 계좌번호를 넣음 ("연습 카드의 계좌번호 321-0123-4567을 그대로 눌러요") |
| 값을 다 넣어도 말풍선은 "계좌번호를 눌러요" 그대로 | 강조만 '다음'으로 옮겨가고 문구는 그대로 | "잘 넣었어요! 이제 '다음'을 눌러요." — 버튼의 실제 글자를 읽고 을/를까지 맞춤 |
| 혼자 해보기에서 도움을 눌러도 어디를 누를지 표시 없음 | 노란 테두리를 가이드 모드에서만 그림 | 도움 요청 시에도 테두리 표시(화면은 어둡게 하지 않음) |
| 혼자 해보기 하단 바가 창 전체 폭 | 폭 제한 없음 | 연습 화면 폭(max-w-md)에 맞춤 |
| 화면이 바뀌어도 스크롤 위치가 남음 | SPA 화면 전환 | 화면이 바뀌면 맨 위로 |

### 실제 측정 결과 (브라우저로 한 번씩 진행한 뒤 지표 API)
```json
{ "guideCompleted": 1, "soloCompletedWithoutHelp": 0, "soloCompletedWithHelp": 1,
  "steps": [{ "intentKey": "id-check-info", "wrongTaps": 1 }, { "intentKey": "open-transfer", "wrongTaps": 1 }, ...],
  "answers": { "yes": 1, "not_yet": 0, "unsure": 0 } }
```
가이드 모드에서 어두운 곳을 누른 1회, 혼자 해보기에서 '거래내역'을 누른 1회가 정확히 해당 단계의 잘못 누름으로 잡혔다. 이름 "민수"는 어떤 이벤트에도 없다.

### 핵심 코드
```tsx
// PracticeFlow.tsx — 회차마다 상태 기계 + 큐를 새로 만든다. 모드는 큐가 기계에게 그때그때 묻는다
function startRun(steps: ResolvedStep[], mode: GuideMode): Run {
  const runId = crypto.randomUUID();
  let machine: GuideMachine | null = null;
  const queue = createEventQueue({ sessionId: getSessionId(), runId, scenarioId, appId,
    getMode: () => machine?.state().mode ?? mode });  // 혼자 하다 가이드로 돌아가면 그대로 기록
  machine = createGuideMachine({ steps, mode, emit: (type, extra) => queue.push(type, extra) });
  return { runId, machine, queue };
}
```
```tsx
// PracticeFlow.tsx — 탭을 닫든(pagehide) 앱 안에서 이동하든(unmount) 한 번만 "중간에 그만둠"
useEffect(() => {
  const exited = new WeakSet<Run>();
  const onLeave = () => {
    const current = runRef.current;
    if (!current || exited.has(current)) return;
    exited.add(current);
    if (!current.machine.state().completed) current.queue.push("abandoned", { ... });
    current.queue.flushOnExit();
  };
  window.addEventListener("pagehide", onLeave);
  return () => { window.removeEventListener("pagehide", onLeave); onLeave(); };
}, []);
```
```tsx
// app/practice/page.tsx — Next 16: 쿼리는 Promise. Suspense 안에서만 읽어 나머지를 미리 만든다
<Suspense fallback={<준비중 />}>
  <PracticeFromQuery searchParams={props.searchParams} />
</Suspense>
```

### 면접 포인트
- **"테스트가 다 통과했는데 왜 브라우저로 또 확인했나?"** (가장 좋은 사례) → jsdom에는 화면 배치가 없다. 실제 브라우저에서 7가지 문제를 찾았고, 가장 중요한 것은 "말풍선이 어르신이 봐야 할 연습 카드를 가린다"였다. 자동 테스트는 기능이 맞는지를, 실제 화면 확인은 사람이 쓸 수 있는지를 검증한다. 둘은 대체 관계가 아니다.
- **"말풍선이 카드를 가리는 문제를 왜 위치 계산이 아니라 문구로 풀었나?"** → 작은 휴대폰 화면에서는 어디에 두어도 무언가를 가린다. 그래서 가려질 정보를 말풍선 안으로 옮겼다. 계좌번호는 시나리오의 정답값(`expected`)과 이미 같은 값이라 시나리오 데이터에 넣는 것이 자연스럽다. 화면 배치 문제를 콘텐츠 설계로 푼 기획 판단이다.
- **"테스트 실패에서 실제 버그를 찾은 사례?"** → run이 2개여야 하는데 4개가 기록됐다. 원인은 앞 테스트의 화면이 사라진 뒤에도 이벤트 큐의 2초 타이머가 살아 있던 것. 테스트끼리 섞인 문제로 넘기지 않고 보니 실제 결함이었다: 앱 안에서 다른 페이지로 이동하면 `pagehide`가 일어나지 않아 남은 이벤트와 "중간에 그만둠"이 유실된다. unmount에서도 같은 처리를 하고, 중복 기록을 막는 테스트를 추가했다.
- **"측정이 기획에 어떻게 쓰이나?"** → 이 서비스의 핵심 질문은 "가이드가 혼자 하기로 이어지는가"다. 그래서 지표를 가이드 완료 / 혼자 완료(도움 없이) / 혼자 완료(도움 받음)로 나눴고, 마지막 질문으로 "진짜 앱에서도 해볼 의향"을 받는다. 오프라인 교육이 전환 데이터를 남기지 못한다는 문제의식(기획 단계)에 대한 답이다.
- **"초대 링크의 안전성?"** → 이름은 허용 목록(한글·영문 10자)만 통과하고, 위반 시 링크를 만들지 않는다. 연습 화면에서도 다시 검사해서(`parseInviteName`) 링크를 직접 고쳐도 `<script>` 같은 값은 "손주"로 바뀐다. 이름은 화면 텍스트로만 쓰이고 측정 데이터에는 없다(테스트로 확인).
- **"새 Next.js 버전을 어떻게 다뤘나?"** → 학습 데이터보다 새 버전이라 설치된 패키지의 공식 문서(`node_modules/next/dist/docs`)를 먼저 읽었다. `searchParams`가 Promise로 바뀐 것, 미리 만들기를 위해 `Suspense` 경계가 필요한 것을 문서와 개발 서버 경고로 확인하고 맞췄다.

### 내린 결정
- 가이드 회차를 마치고 다시 '가이드로' 돌아간 혼자 회차는 가이드 회차로 본다(완료 시점의 모드 기준).
- `한 번 더 따라 하기`, 고맙습니다 화면의 `처음부터 다시 연습하기` 추가.
- `PageProps<"/practice">` 대신 직접 타입: 개발 서버가 경로 타입을 생성하기 전에도 타입 검사가 통과하도록.
- 흐름 테스트는 9단계를 실제 타이머로 진행하므로 제한 시간 20초.
- 다크 모드 끔(고대비 흰 바탕 고정), `lang="ko"`.
- "같은 단계 안 순서 바꾸기"(계좌번호 먼저 → 은행 나중)도 동작함을 확인하는 회귀 테스트 추가. 클릭마다 현재 단계의 값을 다시 읽기 때문에 이미 동작했고, 코드는 바꾸지 않았다.
- 브라우저 창을 390px로 줄일 수 없어(크롬 창 제한) 연습 화면 최대 폭(448px) 기준으로 확인했다. 실제 휴대폰 확인은 배포 후 남은 과제.

---

## 9. 지표 화면 + 관리 API의 CORS 결함 수정

### 무엇을 했나
- `/admin/metrics`: 관리 토큰을 넣으면 지표를 보여준다. 토큰은 이 탭이 열려 있는 동안만 기억한다(`sessionStorage`).
  - 숫자 카드: 시도 / 가이드 완료 / 혼자 완료(도움 없이) / 혼자 완료(도움 받고)
  - 단계별 표: 시작, 완료, **이탈률(1 − 완료 ÷ 시작)**, 잘못 누름. 아무도 도달하지 않은 단계는 `-`.
  - 이탈률이 가장 높은 단계에 **"가장 많이 멈춤" 배지**.
  - 마지막 질문 응답 수(예 / 아직은 / 모르겠어요).
- 토큰이 틀리면 "토큰을 확인해주세요"를 띄우고 저장된 토큰을 지운다. 서버가 꺼져 있으면 별도 안내.
- **백엔드 결함 수정**: 토큰이 틀린 401 응답에 CORS 헤더가 없어서 브라우저가 응답을 읽지 못하던 문제(Task 3부터 있던 결함).
- 테스트: 프론트 9개(누적 86), 백엔드 CORS 3개(누적 43). 실제 브라우저에서 틀린 토큰 → 안내, 맞는 토큰 → 지표 표시까지 확인.

### 계획을 읽다가 찾은 결함: 401이 브라우저에 보이지 않는다
- 관리 토큰 검사는 서블릿 필터(`AdminTokenFilter`)이고, Spring MVC의 CORS 처리는 그보다 안쪽(DispatcherServlet)에서 실행된다.
- 그래서 토큰 검사가 401을 돌려주면 CORS 헤더가 붙기 전에 응답이 끝난다. 브라우저는 이 응답을 읽을 수 없어 "네트워크 오류"로만 보이고, 화면은 "토큰을 확인해주세요"를 띄울 수 없다.
- `curl`로 401 응답에 `Access-Control-Allow-Origin`이 없는 것을 먼저 확인했고, 이것을 재현하는 테스트(RED)를 쓴 뒤 고쳤다.

```java
// ApiCorsFilter.java — CORS를 가장 먼저 실행되는 서블릿 필터로 옮긴다
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class ApiCorsFilter extends CorsFilter { ... }

// AdminTokenFilter.java — 토큰 검사는 그 다음
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class AdminTokenFilter extends OncePerRequestFilter { ... }
```
```java
// CorsTest.java — 실패한 응답에도 CORS 헤더가 붙어야 브라우저가 읽을 수 있다
mockMvc.perform(get("/api/metrics/...").header("Origin", ORIGIN).header("X-Admin-Token", "wrong"))
       .andExpect(status().isUnauthorized())
       .andExpect(header().string("Access-Control-Allow-Origin", ORIGIN));
```

### 핵심 코드 (프론트)
```tsx
// MetricsView.tsx — 이탈률과 "가장 많이 멈춘 단계"
export function dropOff(step: StepMetric): number | null {
  return step.started === 0 ? null : 1 - step.completed / step.started;  // 도달한 사람이 없으면 계산하지 않음
}
```
```tsx
// MetricsView.tsx — 상태를 돌려주기만 하는 순수 비동기 함수. effect에서는 Promise 콜백에서만 상태를 바꾼다
async function resolveStatus(token: string): Promise<Status> {
  try {
    const metrics = await fetchMetrics(SCENARIO_ID, APP_ID, token);
    sessionStorage.setItem(TOKEN_KEY, token);
    return { kind: "ready", metrics };
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) { sessionStorage.removeItem(TOKEN_KEY); return { kind: "unauthorized" }; }
    return { kind: "failed" };
  }
}
```

### 면접 포인트
- **"CORS와 인증 필터 순서 문제를 설명해 보라"** (가장 좋은 사례) → 서버는 401을 정상적으로 보내고 있었고 `curl`이나 MockMvc로는 문제가 안 보였다. 브라우저만 CORS 헤더가 없는 응답을 막는다. 필터 실행 순서 때문에 생긴 결함이라, CORS를 가장 앞의 필터로 옮기고 순서를 명시했다. "실패 응답에도 CORS 헤더가 붙는가"를 테스트로 고정했다. 기능 테스트만으로는 보이지 않는, 브라우저와 서버 사이의 계약 문제다.
- **"지표 화면에서 무엇을 보려고 했나?"** → 기획의 핵심 질문 두 가지. ① 어느 단계에서 가장 많이 멈추는가(이탈률 + 잘못 누름) → 안내 문구와 화면을 고칠 곳. ② 가이드가 혼자 하기로 이어지는가(가이드 완료 대비 혼자 완료, 도움 여부) → 서비스의 가치 검증. 숫자를 나열하는 대신 이 두 질문에 바로 답하도록 화면을 짰다.
- **"강조를 왜 글자 배지로 했나?"** → 색만으로 표시하면 색각 이상이 있거나 흑백으로 인쇄하면 구분이 안 된다. "가장 많이 멈춤"이라는 글자를 함께 붙였다.
- **"관리 토큰을 브라우저에 저장해도 되나?"** → `localStorage`가 아니라 `sessionStorage`를 써서 탭을 닫으면 사라진다. 틀린 토큰은 즉시 지운다. 본인용 화면이라 로그인 체계 대신 토큰으로 충분하다고 판단했고, 이 화면은 검색엔진 노출을 막았다(`robots: noindex`).
- **"실제 데이터를 보고 느낀 점?"** → 첫 단계의 이탈률이 56%로 높았는데, 개발 중에 페이지를 새로 불러온 회차들이 "중간에 그만둠"으로 쌓인 것이었다. 측정을 설계할 때 개발·테스트 데이터와 실제 사용 데이터를 분리해야 한다(배포 시 DB 분리, 또는 테스트 세션 표시). 배포 전 과제로 남겼다.
- **"React 린트 규칙(set-state-in-effect)에 걸렸을 때?"** → 규칙을 끄지 않고 구조를 바꿨다. 상태를 바꾸지 않고 결과만 돌려주는 순수 함수(`resolveStatus`)를 만들고, effect에서는 Promise 콜백에서만 상태를 바꾸고 취소 처리도 넣었다.

### 내린 결정
- `WebConfig`(MVC CORS 설정)를 지우고 `ApiCorsFilter`로 대체. 계획에 없던 백엔드 수정.
- 단계 이름은 지금은 `intentKey`를 그대로 보여준다. 한글 단계명은 시나리오 데이터를 함께 불러오는 방식으로 계획 3에서 검토.
- 앱·시나리오는 연습은행·용돈 보내기로 고정. 계획 2에서 가상 은행 앱이 늘어나면 선택 상자 추가.
- 개발 중에 쌓인 측정 데이터와 실제 데이터의 분리 → 배포(계획 3) 때 처리.

---

## 10. 브랜치 전체 리뷰 반영 (관리 토큰 우회 등 8건)

### 무엇을 했나
- 대화 맥락이 없는 별도 리뷰 에이전트에게 브랜치 전체(커밋 11개, 파일 120개)를 맡겼다. 판정은 "지금은 합치지 말 것"이었고, 치명 1건·중요 3건·사소 7건·작은 지적 2건이 나왔다.
- 리뷰 내용을 그대로 믿지 않고, 항목마다 **실패하는 테스트를 먼저 써서 재현**한 뒤 고쳤다. 8건을 고쳤다.

| 번호 | 문제 | 고친 방법 |
|---|---|---|
| C1 (치명) | `/api/metrics;x=1/...`, `/api/%6Detrics/...`처럼 주소를 살짝 바꾸면 토큰 없이 관리 API가 열림. 실제 서버에서 200 응답 확인 | 주소 글자를 비교하는 필터를 없애고, Spring이 요청을 컨트롤러에 연결한 **뒤에** 검사하는 인터셉터 + `@AdminOnly` 표시로 교체 |
| I1 | 혼자 하다 "가이드로 돌아가기"로 끝낸 회차가 "도움 없이 혼자 완료"로 집계 | 회차 모드는 `run_started` 기준으로 정하고, 중간에 가이드 이벤트가 하나라도 있으면 "도움 받고 완료"로 분류 |
| I2 | 서버가 연결만 받고 응답하지 않으면 "준비하고 있어요"에서 영원히 멈춤 | 불러오기에 8초 제한. 넘으면 기존 "잠시 후 다시 열어주세요" 화면으로 |
| I3 | 관리 토큰 기본값이 공개된 `dev-admin` | 기본값을 없앰. dev·test 프로필이 아니면서 토큰이 없거나 공개값이면 **서버가 아예 시작하지 않음**. `bootRun`은 dev 프로필로 실행 |
| M1 | 연결표가 잘못되어 대상 버튼이 없으면 가이드 오버레이에서 빠져나갈 수 없음 | 5초간 대상이 안 보이면 "가이드 없이 계속하기" 버튼 표시 |
| M4 | 가이드 통합 테스트가 5초 제한에 가까워 컴퓨터가 바쁘면 실패 | 제한 15초 |
| M5 | `[null]` 이벤트·`null` 연결표 단계·50자 넘는 앱 이름이 500 오류 | 400으로 거절 |
| 작은 지적 | 돈 단계 경고 글자 18px | 20px |

### 핵심 코드
```java
// 주소 글자가 아니라 "어느 컨트롤러로 연결됐는가"로 판단한다
@Override
public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) throws Exception {
    if (!(handler instanceof HandlerMethod method) || !isAdminOnly(method)) return true;
    String given = req.getHeader("X-Admin-Token");
    if (given != null && MessageDigest.isEqual(adminToken, given.getBytes(UTF_8))) return true;
    res.setStatus(401);
    ...
}
```
```ts
// 서버가 응답을 미루면 8초 뒤 포기 → 다시 시도 화면
const controller = new AbortController();
const timer = setTimeout(() => controller.abort(), LOAD_TIMEOUT_MS);
try { response = await fetch(url, { signal: controller.signal }); ... } finally { clearTimeout(timer); }
```

### 면접 포인트
- **"보안 결함을 찾아 고친 경험?"** (가장 좋은 사례) → 인증 필터가 요청 주소를 글자 그대로 비교했는데, Spring은 `;` 뒤를 버리고 `%6D` 같은 인코딩을 풀어서 경로를 해석한다. 검사하는 쪽과 실행하는 쪽이 주소를 **다르게 읽어서** 생긴 틈이다. 주소 패턴으로 막는 대신, 라우팅이 끝난 뒤 "이 컨트롤러가 관리용인가"로 판단하게 바꿨다. 금융권에서 중요한 "검사와 실행의 기준을 일치시킨다"는 원칙의 사례다.
- **"리뷰를 어떻게 받아들였나?"** → 지적을 그대로 받지 않고 재현부터 했다. MockMvc에서는 400이던 요청이 실제 Tomcat에서는 500이었고, 리뷰어가 확인하지 못한 "실제 서버에서도 뚫리는가"도 직접 확인했다. 그래서 실제 서버를 띄우는 테스트(`RealServerTest`)를 추가했다. 그 과정에서 내가 쓴 타임아웃 테스트가 **엉뚱한 이유로 통과하는 것**도 발견해 고쳤다(가짜 fetch가 자체 오류로 거절하고 있었다).
- **"설정 실수를 어떻게 막나?"** → 배포할 때 환경변수를 빠뜨려도 공개된 기본 토큰으로 돌아가지 않게, 아예 시작을 거부하게 했다(fail-fast). 조용히 위험한 상태로 도는 것보다 시작을 못 하는 게 낫다.
- **"지표가 틀리면?"** → "도움 없이 혼자 완료"는 서비스의 핵심 지표다. 이벤트가 남지 않는 행동(가이드로 돌아가기)도 다른 흔적(가이드 모드 이벤트)으로 판단해서 부풀려지지 않게 했다.
- **"어르신이 막히면?"** → 연결표가 잘못되어도 화면이 영원히 잠기지 않도록 빠져나갈 길을 만들었다. 기술 오류가 사용자에게 "갇힌 화면"으로 보이면 안 된다.

### 내린 결정
- 리뷰 지적 중 M2(혼자 해보기의 잘못 누름 과다 집계, 비활성 버튼 안내), M3(뒤로 가기 캐시에서 "그만둠" 기록, 모바일 백그라운드 손실)는 동작을 다시 설계해야 해서 계획 2·3으로 넘긴다.
- 알려진 한계로 남김: M6(연결표 동시 승인 시 승인 2개 가능 → DB 부분 유니크 인덱스로 해결 예정), M7(이벤트 수집 API에 요청 제한 없음 → 배포 시 검토).
- `AdminTokenFilter`를 지우고 `AdminTokenInterceptor` + `@AdminOnly`로 바꿈. CORS는 계속 가장 앞의 필터라서 401에도 CORS 헤더가 붙는 것을 실제 서버에서 다시 확인했다.

---

## 11. [계획 2] 의미 기반 위치 지정자 + 화면 구조 찍기

> 계획 2 시작. 계획서: `docs/planning/plans/2026-12-19-plan2-ai-mapping.md`. 목표는 `data-guide-key`가 하나도 없는 앱에서도 AI가 만든 연결표로 가이드가 동작하게 하는 것.

### 무엇을 했나
- 지금까지 가이드는 앱이 붙인 `data-guide-key`로만 요소를 찾았다. 식별자가 없는 앱을 가리키려고, 사람이 보는 그대로 **역할과 이름**으로 요소를 가리키는 **의미 기반 위치 지정자**를 만들었다. 예: `@button:보내기`, `@field:보낼 금액`.
- 같은 규칙으로 **화면 구조 찍기**(`takeSnapshot`)도 만들었다. 다음 작업들에서 이 구조를 AI에 보내고, AI가 답한 `@...`를 다시 화면 요소로 찾는다. 찍는 쪽과 찾는 쪽이 같은 함수를 쓰므로 둘이 어긋날 수 없다.
- 개인정보 보호: 숫자가 3개 이상 이어진 글자(잔액, 계좌번호, 입력 중인 금액)는 `#`로 바꾼다. 입력값 자체는 아예 읽지 않는다.
- 같은 이름이 둘이면 `@button:다음#2`처럼 문서 순서로 번호를 붙인다.
- 숫자 패드 칸(`NumberField`)과 비밀번호 칸(`PinEntry`)에 `label`을 붙여 `role="group"` + 이름을 갖게 했다. 패드의 숫자 버튼 12개는 칸의 일부로 보고 목록에서 뺀다.
- `findGuideElement`는 `@`로 시작하면 위치 지정자, 아니면 기존 `data-guide-key`로 찾는다. 연습은행은 그대로 동작한다.

### 핵심 코드
```ts
export function sanitizeText(text: string): string {
  return text.replace(/\s+/g, " ").trim().replace(DIGIT_RUN, "#").slice(0, MAX_TEXT); // "잔액 1,250,000원" → "잔액 #원"
}
function collect(root: ParentNode): Located[] {            // 찍기와 찾기가 함께 쓰는 단 하나의 규칙
  for (const el of root.querySelectorAll(CANDIDATES)) {
    if (isExcluded(el)) continue;                          // 가이드 자신의 UI, 숨김, 숫자 패드 버튼
    const base = `@${roleOf(el)}:${sanitizeText(rawName(el))}`;
    ...ref = count === 1 ? base : `${base}#${count}`;
  }
}
export function findGuideElement(key: string) {
  if (key.startsWith("@")) return locate(key);              // 식별자 없는 앱
  return document.querySelector(`[data-guide-key="${CSS.escape(key)}"]`);
}
```

### 면접 포인트
- **"AI가 화면 요소를 어떻게 가리키게 했나?"** → 좌표나 CSS 선택자는 화면이 조금만 바뀌어도 깨지고, AI가 지어내기도 쉽다. 사람이 보는 정보(역할 + 이름)로 가리키면 테스트 도구들(Playwright의 `getByRole`)처럼 화면 배치가 바뀌어도 버틴다. 접근성 이름을 쓰므로 **접근성을 잘 지킨 앱일수록 AI 연결이 잘 된다**는 부수 효과도 있다.
- **"AI에 화면을 보내면 개인정보가 새지 않나?"** → 입력값은 읽지 않고, 보이는 글자 중 숫자 열은 보내기 전에 지운다. 테스트로 "찍은 결과에 숫자 3개 이상 열이 없다"를 고정했다. 다음 작업에서 서버도 한 번 더 검사해 거절한다(이중 방어).
- **"찍을 때와 찾을 때 결과가 다르면?"** → 둘이 같은 `collect` 함수를 쓰게 해서 구조적으로 어긋날 수 없게 했다. 같은 이름의 버튼은 문서 순서 번호로 구분한다.

### 내린 결정
- 역할은 4가지(`button`, `link`, `textbox`, `field`)만. 값 칸은 `data-guide-value`가 있는 요소(`field`)로 본다. 값 노출 규약은 식별자가 아니라 "값을 읽게 해 주는 약속"이라 식별자 없는 앱에도 남긴다.
- 화면 크기·보임 여부 계산은 하지 않는다(테스트 환경에 레이아웃이 없음). `hidden`·`aria-hidden`만 본다.
- 브랜치를 옮기는 과정에서 Next가 만든 타입 파일(`.next/types`)이 낡아 `tsc`가 실패했다. `next typegen`으로 다시 만들었다(저장소에 들어가지 않는 생성 파일).

---

## 12. [계획 2] 돈 단계 확신도 안전장치 + 혼자 해보기 보강 + 식별자 없는 앱의 탭 판정

### 무엇을 했나
- **확신도 안전장치**: 연결표 단계에 AI 확신도(`confidence`, 0~1)를 붙일 수 있게 했다(사람이 만든 단계는 없음). 돈이 오가는 단계인데 확신도가 **0.9 미만**이면 가이드는 아무 곳도 가리키지 않고 "이 단계는 안내가 확실하지 않아요. 가족이나 상담원에게 물어보세요."만 띄운다. 화면을 어둡게 하거나 막지 않고, 잘못 누름도 세지 않는다. 사람이 제대로 하면 정상 완료된다.
- 백엔드 검증기는 확신도가 0~1 밖이면 거절한다.
- **혼자 해보기 보강 (리뷰 M2)**: 같은 단계 묶음 안의 다른 할 일(예: 은행보다 계좌번호를 먼저 누름)이나 이미 끝낸 단계를 다시 누르는 것은 잘못 누름으로 세지 않는다. 묶음 밖은 여전히 센다.
- 값은 맞았는데 제출 버튼이 비활성이면(예: 다른 은행을 고름) "잘 넣었어요! 이제 '다음'을 눌러요" 대신 원래 안내 문구를 보여준다.
- **식별자 없는 앱의 탭 판정 (계획에 없던 수정)**: 가이드는 누른 요소를 `data-guide-key`로만 알아냈다. 그래서 Task 11의 위치 지정자로 요소를 찾을 수는 있어도, 그 앱에서 누르는 탭은 모두 "모르는 요소"가 되어 잘못 누름으로 막혔을 것이다. 누른 곳이 어느 단계 요소 안인지 단계 키(식별자든 위치 지정자든)로 직접 확인하게 바꿨다.
- **빠른 제출 탭 (전체 테스트 중 발견)**: 마지막 숫자를 누른 직후 다음 화면 갱신 전에 '다음'을 누르면, 가이드가 아직 값을 못 읽어서 그 탭을 막았다. 제출 버튼을 누른 순간 값을 그 자리에서 읽게 고쳤다.

### 핵심 코드
```ts
export function needsHandoff(step: ResolvedStep): boolean {
  return step.intent.moneyCritical && step.confidence !== null && step.confidence < MONEY_CONFIDENCE_MIN;
}
function keyOfTarget(target: Element, keys: string[]): string | null {   // 식별자·위치 지정자 공통
  for (const key of keys) {
    const el = findGuideElement(key);
    if (el && el.contains(target) && (best === null || best.el.contains(el))) best = { key, el }; // 가장 안쪽
  }
}
// 제출 탭이면 값부터 읽고 판단
if (before.current?.intent.completion.type === "value" && key === before.current.submitElementKey) {
  machine.onValue(before.current.elementKey, readGuideValue(findGuideElement(before.current.elementKey)!));
}
```

### 면접 포인트
- **"AI가 틀리면 돈이 잘못 갈 수 있는데?"** (가장 좋은 사례) → 금융분야 AI 가이드라인의 "AI는 보조, 최종 판단은 사람"을 코드로 옮겼다. AI는 버튼을 누르지 않고 가리키기만 한다. 그마저도 돈이 오가는 단계에서 확신이 낮으면 **틀린 안내보다 안내 없음**을 택하고 사람(가족·상담원)에게 넘긴다. 기준값 0.9는 프론트와 백엔드에 같은 이름으로 두었다.
- **"계획에 없던 결함을 어떻게 찾았나?"** → 다음 작업에서 쓸 기능을 준비하다가, 요소를 "찾는" 경로와 누른 요소를 "알아내는" 경로가 따로 있다는 걸 코드에서 발견했다. 한쪽만 고치면 식별자 없는 앱에서 모든 탭이 막혔을 것이다. 테스트로 재현하고 두 경로가 같은 함수를 쓰게 했다.
- **"불안정한 테스트를 어떻게 다뤘나?"** → 전체 테스트에서만 한 번 실패하고 단독으로는 통과했다. 그냥 다시 돌리지 않고 원인을 찾았다. 값을 한 프레임 뒤에 읽는 구조 때문에, 빠른 탭이 실제로 막힐 수 있는 경합이었다. 실패하는 테스트로 재현한 뒤 고쳤다. "테스트가 느려서"가 아니라 제품 결함이었다.
- **"혼자 해보기에서 잘못 누름을 어떻게 정의했나?"** → 실제 은행 앱은 같은 화면에서 순서가 자유롭다. 시나리오의 "단계 묶음"이 그 자유를 표현하므로, 묶음 안에서 순서를 바꾸는 것은 실수로 보지 않는다. 지표가 사람을 탓하지 않게 하는 것이 목적이다.

### 내린 결정
- `MappingStep`에 4인자 생성자를 남겼다(사람이 만든 단계용). 계획은 "호출부에 null을 넘긴다"였지만, 15곳을 바꾸는 대신 의미가 분명한 보조 생성자를 두는 편이 읽기 쉽다.
- 가이드 모드에서는 묶음 안 순서 바꾸기를 여전히 막고 센다(가이드가 정한 순서를 따르는 모드라서). 혼자 모드에서만 세지 않는다.
- 연결표에 없는 `data-guide-key` 요소를 누르면 예전처럼 그 키를 기계에 넘긴다(기존 동작 유지).

---

## 13. [계획 2] 도토리뱅크 (가상) + 시연 화면 `/demo/[appId]`

### 무엇을 했나
- **두 번째 가상 은행 앱 "도토리뱅크 (가상)"**: 연습은행과 생김새도 순서도 다르다. 따뜻한 갈색·노랑, 둥근 버튼이고, 이체는 아래 탭(`홈`·`이체`·`내역`)에서 시작한다. **금액을 먼저** 넣고 받는 분을 넣으며, 받는 분 화면은 계좌번호가 위, 은행 고르기가 아래다. 8화면(안내 → 간편비밀번호 → 홈 → 금액 → 받는 분 → 확인 → 이체 비밀번호 → 완료)이 시나리오 할 일과 1:1로 맞는다.
- 이 앱에는 **`data-guide-key`가 하나도 없다.** 가이드는 Task 11·12의 "역할 + 이름" 위치 지정자(`@button:이체`, `@field:보낼 금액`)로만 이 앱을 찾는다. AI가 연결표를 만들어야 하는 바로 그 상황이다.
- 손으로 쓴 `@` 연결표로 9단계 가이드가 잘못 누름 0번으로 끝나는 것을 테스트로 증명했다. 식별자 없는 앱에서도 가이드 엔진이 그대로 동작한다는 뜻이다.
- **시연 화면**: `/demo/practice-bank`, `/demo/dotori-bank`처럼 앱 하나를 띄우는 페이지를 만들었다. 승인된 연결표가 있으면 가이드를 씌우고, 없거나(404) 불러오기에 실패하면 앱은 그대로 두고 위에 "아직 안내가 준비되지 않았어요" 띠만 보인다. `?capture=1`이면 가이드 없이 앱만 띄운다(화면 구조 수집은 Task 6에서 붙임).
- 모르는 앱 이름은 **진짜 404 상태 코드**로 답한다(아래 "계획에 없던 수정").

### 계획에 없던 수정: 404 화면인데 상태 코드는 200
처음에는 앱 이름 검사를 주소 읽기와 함께 Suspense 안에 두었다. 브라우저 확인 중 `curl`로 `/demo/nope`를 찔러 보니, 404 화면은 그려지지만 **상태 코드는 200**이었다. 스트리밍이 시작된 뒤에는 상태 코드를 바꿀 수 없기 때문이다. 앱 이름 검사를 Suspense 밖으로 옮기고, Next 16의 `instant = false`(주소만 기다리는 막는 라우트)로 바꿨다. 기다리는 것은 주소뿐이라 느려지지 않는다.

### 핵심 코드
```tsx
// 연결표: 식별자 없이 역할과 이름만. 받는 분 화면은 은행 → 계좌번호(제출 '다음') 순서
{ intentKey: "open-transfer", screen: "home", elementKey: "@button:이체" },
{ intentKey: "enter-amount", screen: "amount", elementKey: "@field:보낼 금액", submitElementKey: "@button:다음" },
{ intentKey: "select-bank", screen: "recipient", elementKey: "@button:새싹은행" },
{ intentKey: "enter-account", screen: "recipient", elementKey: "@field:받는 분 계좌번호", submitElementKey: "@button:다음" },

// DemoHost: 연결표가 없거나 실패하면 앱은 그대로, 띠만
Promise.all([fetchScenario(id), fetchMapping(appId, id)])
  .then(([scenario, mapping]) => setLoad({ kind: "guided", machine: createGuideMachine({ ..., emit: () => {} }) }))
  .catch(() => setLoad({ kind: "unguided" }));
```

### 면접 포인트
- **"가이드 모듈이 정말 아무 앱에나 붙나?"** → 식별자를 하나도 넣지 않은 앱을 따로 만들어 증명했다. 테스트가 매 화면마다 `[data-guide-key]` 0개를 확인하고, 그 상태에서 9단계 가이드가 끝까지 돈다. "우리 앱에 표시를 넣어 주세요"라는 요구 없이 붙는다는 것이 모듈 재사용성의 핵심이다.
- **"AI 연결이 실패하면 서비스가 멈추나?"** → 아니다. 연결표가 없거나 서버가 응답하지 않아도 앱은 그대로 쓸 수 있고, 안내만 빠진다. AI는 부가 기능이고 핵심 기능(앱 사용)을 막지 않는다.
- **"테스트는 다 통과했는데 무엇을 더 봤나?"** → 브라우저와 `curl`로 실제 응답을 확인하다가 404 화면의 상태 코드가 200인 것을 찾았다. 화면만 보면 모르는 결함이다. 검색엔진이나 모니터링은 상태 코드로 판단한다.

### 내린 결정
- **시연 화면은 측정 이벤트를 보내지 않는다.** 지표가 앱별로 집계되므로, 시연에서 연습은행을 돌리면 어르신의 실제 연습으로 섞인다. 시연 측정이 필요해지면 "시연" 표시를 붙여 따로 모은다(계획 3의 개발·실제 데이터 분리).
- 받는 분 화면의 연결표 순서는 "은행 → 계좌번호"다. 화면에서는 계좌번호가 위지만, 탭 단계는 제출 버튼을 가질 수 없어서 값 단계가 그 화면의 '다음'을 맡아야 한다. AI 프롬프트(Task 8)에도 이 규칙을 알려야 한다.
- 앱 목록 파일은 JSX가 들어가서 계획의 `demoApps.ts` 대신 `demoApps.tsx`로 만들었다(불러오는 경로 `@/demo/demoApps`는 같음).
- `bada-bank`는 목록에 자리만 두고 "준비 중" 화면을 보인다(Task 4에서 채움).
- 도토리뱅크는 연습 카드·숫자판·비밀번호 칸을 연습은행과 함께 쓴다. 숫자와 연습 값이 같아야 시나리오 하나로 세 앱을 비교할 수 있다.

---

## 14. [계획 2] 바다은행 (가상) + 세 앱 나란히 보는 `/demo`

### 무엇을 했나
- **세 번째 가상 은행 앱 "바다은행 (가상)"**: 파랑·청록, 목록형 메뉴(`돈 보내기`·`통장 보기`·`공과금`). 가장 큰 차이는 **은행·계좌번호·금액을 한 화면에서** 넣고 맨 아래 `다음` 하나로 넘어간다는 점이다. 그래서 계좌번호 단계에는 제출 버튼이 없고(번호가 맞으면 바로 다음 할 일로), 금액 단계가 `다음`을 맡는다. 7화면.
- 이 앱은 **AI가 마지막 작업 전까지 한 번도 보지 않는 앱**이다(프롬프트를 도토리뱅크로 다듬은 뒤, 처음 보는 앱에서도 맞히는지 확인하는 용도).
- 도토리뱅크와 같은 네 가지를 테스트로 확인했다: 끝까지 진행, 식별자 0개, 화면마다 위치 지정자 중복 없음, 손 연결표로 9단계 가이드가 잘못 누름 없이 끝남.
- **`/demo` 페이지**: 세 앱을 휴대폰 틀(390×780) 안에 나란히 띄운다. 앱마다 연결표 출처(`수동`/`AI`/`없음`)를 보여 준다. 지금은 연습은행만 가이드가 붙고, 나머지 둘은 "아직 안내가 준비되지 않았어요"가 뜬다. AI 연결표를 승인하면 같은 화면에서 세 앱 모두 안내된다.
- 앱마다 `iframe`을 쓴 이유: 가이드는 문서 전체의 클릭을 가로채므로, 한 문서에 앱 셋을 두면 서로 간섭한다.

### 계획에 없던 수정: 장식 글자가 버튼 이름에 섞임
가이드 모드 테스트에서 '돈 보내기'를 눌러도 막혔다. 메뉴 버튼 안의 장식용 화살표 `›`(`aria-hidden`)까지 이름에 들어가서 위치 지정자가 `@button:돈 보내기›`가 된 것이다. 화면 읽기 프로그램이 읽는 이름은 `aria-hidden` 글자를 뺀다. 그래서 위치 지정자도 같은 규칙(사람에게 "들리는" 글자만)을 쓰게 고쳤다. AI에 보내는 화면 구조에서도 장식 글자가 빠진다.

### 핵심 코드
```ts
/** 화면 읽기 프로그램이 읽는 글자: 장식(aria-hidden)·숨김 부분은 뺀다 */
function spokenText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
  if (node instanceof Element && (node.getAttribute("aria-hidden") === "true" || node.hasAttribute("hidden"))) return "";
  let text = "";
  for (const child of node.childNodes) text += spokenText(child);
  return text;
}
// 바다은행 손 연결표: 한 화면 세 할 일, 제출은 마지막 금액 단계만
{ intentKey: "enter-account", screen: "send", elementKey: "@field:받는 분 계좌번호" },
{ intentKey: "enter-amount", screen: "send", elementKey: "@field:보낼 금액", submitElementKey: "@button:다음" },
```

### 면접 포인트
- **"왜 앱을 세 개나 만들었나?"** → 하나는 기준선(사람이 만든 연결표), 하나는 AI 프롬프트를 다듬는 용도, 하나는 **처음 보는 앱**이다. 다듬는 데 쓴 앱으로만 평가하면 "그 앱에 맞춘 것"인지 알 수 없다. 머신러닝의 학습·검증 분리와 같은 생각이다.
- **"위치 지정자 이름은 어떤 기준으로 정했나?"** → 접근성 표준의 "접근 가능한 이름"을 따른다. 화면 읽기 프로그램 사용자에게 들리는 이름과 가이드가 쓰는 이름이 같으면, 접근성을 잘 지킨 앱일수록 가이드도 잘 붙는다. 실제로 장식 글자 하나 때문에 가이드가 막히는 것을 테스트가 잡았다.
- **"iframe은 왜?"** → 가이드는 앱을 고치지 않고 문서 전체 클릭을 듣는 방식이라, 문서 하나에 앱 하나가 원칙이다. 시연 페이지에서도 그 원칙을 지켰다.

### 내린 결정
- 바다은행 보내기 화면에는 숫자판이 두 개(계좌번호, 금액) 있다. 화면이 길어지지만 "한 화면에 다 넣는 앱"을 그대로 보여 주는 것이 목적이다. 숫자판 버튼은 각 칸에 속하므로 위치 지정자는 칸 두 개만 잡는다.
- 시연 앱의 마지막 버튼(`확인`/`처음으로`)은 아무 일도 하지 않는다. 다시 해보려면 새로고침한다(시연용이라 단순하게 둠).

---

## 15. [계획 2] 화면 구조 저장 API + AI 관련 테이블

### 무엇을 했나
- 시연 앱을 한 번 끝까지 누르면서 찍은 **화면 구조**(제목 + 요소의 역할·이름)를 서버에 저장하는 관리자 API를 만들었다. AI는 이 저장된 구조만 보고 연결표를 만든다(Task 7·8).
  - `PUT /api/apps/{appId}/screens`: 그 앱의 화면을 통째로 바꾼다. `GET`은 화면 순서·제목·요소 수·화면 지문(hash)을 보여 준다. 둘 다 관리 토큰 필요.
- **화면 지문**: 요소 위치 지정자들을 정렬해 이은 문자열의 SHA-256. 제목은 뺀다. 같은 버튼들이면 순서나 문구가 바뀌어도 같은 화면으로 본다. Task 7에서 "같은 화면이면 AI를 다시 부르지 않는" 캐시 열쇠로 쓴다.
- **입력 검사(400)**: 화면 1~30개, 화면당 요소 1~150개, 역할은 네 가지만, 위치 지정자는 반드시 `@역할:이름`(같은 이름이면 `#2`…)과 일치, 글자 40자 이하. 그리고 **숫자가 3개 이상 이어진 글자(잔액·계좌번호)가 있으면 거절**한다. 프론트가 이미 `#`으로 가리지만, 빠져나온 것이 있어도 서버가 저장하지 않는다(이중 방어).
- 마이그레이션 `V2__ai_mapping.sql`: 화면 테이블, AI 판단 기록(감사 로그) 테이블과 캐시 인덱스, 연결표의 "승인한 사람" 열.

### 계획에 없던 수정: 테스트는 통과, 실제 DB에서는 서버가 안 뜸
테스트(H2 메모리 DB)는 모두 통과했다. 그런데 실제 PostgreSQL로 서버를 띄우니 스키마 검증에서 멈췄다. 지문 열이 `CHAR(64)`인데 Hibernate는 문자열을 `VARCHAR`로 기대했기 때문이다. H2는 이 차이를 너그럽게 넘겼다. 필드에 JDBC 타입 `CHAR`를 명시해 고쳤고, PostgreSQL에서 저장·조회까지 확인했다.

### 핵심 코드
```java
public String hashOf(ScreenSnapshot screen) {           // 캐시 열쇠: 정렬한 ref들의 SHA-256 (제목 제외)
    String joined = String.join("\n", screen.elements().stream().map(SnapshotElement::ref).sorted().toList());
    return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(joined.getBytes(UTF_8)));
}
/** 일괄 삭제는 즉시 실행된다. 파생 삭제는 새 행 삽입 뒤에 반영돼 UNIQUE(app_id, seq)에 걸린다 */
@Modifying @Query("delete from AppScreen s where s.appId = :appId")
int deleteAllOfApp(@Param("appId") String appId);

@JdbcTypeCode(SqlTypes.CHAR)                             // 없으면 PostgreSQL 스키마 검증 실패
@Column(name = "screen_hash", nullable = false, length = 64)
private String screenHash;
```

### 면접 포인트
- **"AI에 고객 정보가 넘어가지 않나?"** → 넘어가는 것은 버튼 이름 같은 화면 구조뿐이다. 숫자 열은 프론트가 가리고, 서버가 한 번 더 막는다. 입력값·잔액·계좌번호는 구조상 저장될 수 없다. 금융권의 "가명·최소 수집" 원칙을 코드로 강제한 것이다.
- **"테스트가 다 통과하면 끝인가?"** → 테스트 DB와 운영 DB가 다르면 테스트가 못 잡는 결함이 있다. 실제 DB로 서버를 띄워 보는 확인을 단계에 넣어 둔 덕분에 찾았다. 다음에 개선한다면 Testcontainers로 테스트도 PostgreSQL에서 돌리겠다.
- **"화면을 다시 올리면 왜 지우고 다시 넣나?"** → 수집은 "이 앱의 현재 화면 전체"를 뜻하므로 부분 갱신보다 통째 교체가 단순하고 정확하다. 이때 JPA의 쓰기 순서(삽입이 삭제보다 먼저) 때문에 유일 제약에 걸리는 함정이 있어, 즉시 실행되는 일괄 삭제를 썼다.

### 내린 결정
- 검증 오류 메시지는 `Screen 0: element 2 name ...`처럼 위치를 담는다. 관리자가 어느 화면 어느 요소가 문제인지 바로 알 수 있다.
- `ai_decision` 테이블은 이번에 만들고, 엔티티는 실제로 쓰는 Task 7에서 만든다. 그때도 `CHAR(64)` 열에 같은 타입 지정이 필요하다.
- 확인용으로 개발 DB에 넣은 화면 한 줄은 확인 뒤 지웠다.

---

## 16. [계획 2] 수집 모드: 앱을 한 번 눌러 화면 구조를 서버로

### 무엇을 했나
- `/demo/{앱}?capture=1`로 열면 앱 위에 **수집 패널**이 붙는다. 관리자가 앱을 처음부터 끝까지 한 번 누르면, 화면이 바뀔 때마다 그 화면의 구조(제목 + 요소의 역할·이름)를 찍어 둔다. 패널의 `보내기`로 서버(Task 5 API)에 올린다.
  - 화면이 600ms 동안 멈춰 있을 때 찍는다(그리는 중인 화면은 건너뜀).
  - 요소 목록이 같은 화면은 한 번만 찍는다. 숫자만 바뀌는 재렌더(금액 입력 중 등)나 가짜 버튼을 눌러 뜬 안내 글자는 새 화면이 아니다.
  - 토큰이 없으면 "관리자 화면에서 토큰을 먼저 넣어 주세요"와 관리자 화면 링크만 보인다.
- 실제로 도토리뱅크를 끝까지 눌러 **8화면이 저장**되는 것을 확인했다. 저장된 데이터에 숫자 3개 이상 이어진 글자는 하나도 없다(완료 화면 제목의 금액도 `#원`).

### 계획에 없던 수정 두 가지 (브라우저 확인에서 발견)
1. **CORS가 PUT을 막음**: 테스트는 모두 통과했는데 실제 브라우저에서 `보내기`가 실패했다. 프론트(3000번)와 백엔드(8080번) 주소가 달라 브라우저가 사전 요청(OPTIONS)을 보내는데, CORS 설정이 GET·POST만 허용해 403이 났다. 테스트(MockMvc)는 브라우저처럼 사전 요청을 보내지 않으니 못 잡았다. 사전 요청 테스트를 먼저 추가해 실패를 확인하고 PUT을 허용했다.
2. **하이드레이션 불일치**: 서버는 sessionStorage를 읽을 수 없어 "토큰을 넣어 주세요"를 그리고, 브라우저는 토큰을 읽어 "수집 모드"를 그려서 React가 경고하며 화면을 다시 만들었다. `useSyncExternalStore`로 읽어, 서버에서는 "아직 모름"(패널 없음)으로 그리게 했다. "서버 렌더 결과가 토큰 유무와 상관없이 같다"는 테스트로 재현하고 고쳤다.

### 핵심 코드
```tsx
const token = useSyncExternalStore(noSubscribe, readToken, () => undefined); // 서버: 모름 → 패널 없음
const observer = new MutationObserver((mutations) => {
  if (mutations.every((m) => inGuideUi(m.target))) return;   // 패널 자신의 숫자 변화는 무시
  schedule();                                                 // 600ms 조용하면 takeSnapshot()
});
const keyOf = (s: ScreenSnapshot) => s.elements.map((e) => e.ref).sort().join("\n"); // 서버 지문과 같은 기준
```
```java
config.setAllowedMethods(List.of("GET", "POST", "PUT"));   // 화면 올리기(PUT) 사전 요청 허용
```

### 면접 포인트
- **"AI 학습 데이터를 어떻게 모았나?"** → 사람이 앱을 한 번 사용하는 것만으로 모은다. 앱 코드를 고치거나 개발자가 화면 정의를 따로 쓰지 않는다. 그리고 모으는 것은 구조뿐이라 개인정보가 섞일 수 없다(프론트 마스킹 + 서버 거절).
- **"테스트가 통과했는데 브라우저에서 실패한 경험은?"** → 이번 작업에서 두 번 겪었다. CORS 사전 요청과 SSR 하이드레이션은 단위 테스트 환경이 실제 브라우저와 다른 지점이다. 그래서 각 작업 끝에 실제 서버 둘을 띄우고 브라우저로 끝까지 해보는 단계를 넣었다. 찾은 뒤에는 둘 다 실패하는 테스트로 고정해서, 같은 결함이 다시 생기면 테스트가 잡는다.
- **"화면이 '바뀌었다'는 걸 어떻게 아나?"** → DOM 변화를 감시하되, 변화가 600ms 멈출 때까지 기다린다(디바운스). 그리고 "같은 화면"은 요소 목록으로 판단한다. 서버의 화면 지문과 같은 기준이라 프론트와 서버의 판단이 어긋나지 않는다.

### 내린 결정
- 수집 패널은 화면 아래에 고정하지 않고 앱 **위에** 일반 블록으로 둔다. 아래에 고정하면 도토리뱅크의 아래 탭을 가린다. 패널은 가이드 UI 표시(`data-guide-ui`)를 달아 스냅숏에 섞이지 않는다.
- 관리 토큰 키(`firststep.adminToken`)를 지표 화면과 수집 패널이 같은 상수로 쓰게 묶었다.
- 브라우저 확인에서 화면 이동은 페이지 스크립트로 눌렀다(마우스 확인은 Task 3에서 함). 이번 확인의 목적은 수집과 전송이다.
- 수집한 도토리뱅크 8화면은 개발 DB에 남겨 둔다. Task 10에서 AI 연결표를 만들 때 쓴다.

---

## 17. [계획 2] AI 연결표 조립 · 캐시 · 감사 기록 · 정확도 + 승인 잠금

### 무엇을 했나
AI 모델을 실제로 붙이기 전에, AI 답을 **믿지 않고 검사해서 조립하는 부분**을 먼저 만들었다. 테스트는 가짜 AI로 한다. 실제 모델(Task 8)은 "화면 하나 → 답 하나"만 하면 된다.

- **AI에게 맡기는 일은 작게**: 화면 하나를 보여 주고 "이 화면에서 일어나는 할 일과 그 요소"만 묻는다(`MappingAi.mapScreen`). AI에게는 제목과 요소의 역할·이름만 보낸다. 앱이 가진 식별자(`guideKey`)는 **정답지**라서 보내지 않는다.
- **조립 규칙** (`AiMappingService.generate`)
  1. 수집한 화면을 순서대로 하나씩 AI에 묻는다.
  2. **환각 버림**: 시나리오에 없는 할 일, 그 화면에 없는 요소, 0~1 밖의 확신도는 버린다. 제출 버튼만 없으면 제출만 비운다.
  3. 같은 할 일을 두 화면이 주장하면 확신도가 높은 쪽을 쓴다.
  4. 순서는 화면 순서 → 시나리오 순서. 그래서 도토리뱅크는 금액이 받는 분보다 앞에 온다.
  5. 기존 검증기(`MappingValidator`)를 그대로 통과해야 초안이 된다. 빠진 할 일이 있으면 **초안을 만들지 않고 422**로 무엇이 빠졌는지 보여 준다.
  6. 초안은 사람이 승인해야 서비스에 쓰인다.
- **안전장치**: 돈이 오가는 단계인데 확신도가 0.9 미만이면 `handoff: true`. 프론트(Task 12)는 이 단계에서 아무것도 가리키지 않고 사람에게 넘긴다.
- **캐시 + 감사 기록**: AI의 답은 화면마다 `ai_decision`에 저장한다. 무엇을 보여 줬는지(제목·위치 지정자만), 무엇이라 답했는지, 어떤 모델·프롬프트 버전인지, 어느 초안에 쓰였는지가 남는다. 같은 화면 구조·시나리오·프롬프트·모델이면 저장된 답을 다시 쓴다. 두 번째 요청은 AI 호출이 0번이다.
- **정확도**: 그 앱에 사람이 만든(수동) 승인 연결표가 있으면, AI가 고른 요소의 식별자가 사람이 고른 것과 같은지 세어 `9개 중 n개`를 낸다. 연습은행이 기준선이다.
- **오류 응답**: AI를 쓸 수 없음(키 없음·한도 초과·형식 오류) → 503 "지금은 AI를 쓸 수 없어요", 화면 미수집 → 409, 모르는 시나리오 → 404. 어떤 경우에도 이미 승인된 연결표와 앱은 그대로 동작한다.
- **승인 잠금 (리뷰 M6)**: 같은 앱의 초안 두 개를 동시에 승인하면 승인본이 **두 개**가 되던 문제를 고쳤다. 두 스레드가 동시에 승인하는 테스트로 먼저 재현했고(2개), 같은 앱·시나리오의 행을 `SELECT … FOR UPDATE`로 잠근 뒤 승인하게 바꿨다. 이제 정확히 1개다. 승인한 사람(`approved_by`)도 남긴다.

### 핵심 코드
```java
// 환각 버림: 그 화면에 실제로 있는 요소만, 할 일마다 가장 확신 높은 것 하나
if (p == null || !intentKeys.contains(p.intentKey()) || !refs.contains(p.elementRef())
        || !(p.confidence() >= 0 && p.confidence() <= 1)) continue;
String submit = refs.contains(p.submitElementRef()) ? p.submitElementRef() : null;

// 승인 잠금: 키만 먼저 읽고(엔티티를 미리 읽으면 잠금 조회가 옛 상태를 돌려줌), 같은 앱의 행을 잠근 뒤 승인
MappingKey key = repository.findKeyById(id).orElseThrow(...);
List<AppMapping> rows = repository.findForUpdateByAppIdAndScenarioId(key.appId(), key.scenarioId()); // @Lock(PESSIMISTIC_WRITE)
rows.stream().filter(m -> m != mapping && m.getStatus() == APPROVED).forEach(AppMapping::retire);
mapping.approve("admin");
```

### 면접 포인트
- **"AI가 틀린 답(환각)을 내면?"** → AI 답을 믿지 않는다. 화면에 실제로 있는 요소인지, 시나리오에 있는 할 일인지 코드가 하나씩 검사한다. 빠진 게 있으면 초안 자체를 만들지 않는다. 통과해도 초안일 뿐이고 사람이 승인해야 쓰인다. 확신이 낮은 돈 단계는 승인 후에도 사람에게 넘긴다. **검증 → 사람 승인 → 실행 중 안전장치**의 3중 구조다.
- **"AI 판단을 나중에 설명할 수 있나?"** → 화면마다 AI가 본 것, 답한 것, 이유(`reason`), 모델·프롬프트 버전, 그 답으로 만든 초안 번호를 남긴다. 금융권의 "AI 판단 설명 가능성·기록 보관" 요구를 의식한 설계다. 고객 정보는 애초에 AI에 가지 않으니 기록에도 없다.
- **"AI 비용은?"** → 같은 화면 구조면 저장된 답을 쓰므로 다시 묻지 않는다. 캐시 열쇠에 프롬프트 버전과 모델이 들어 있어, 프롬프트를 고치면 자동으로 새로 묻는다.
- **"AI가 잘하는지 어떻게 아나?"** → 사람이 만든 연결표를 정답지로 두고 자동 채점한다. 정답지(식별자)는 AI에게 보여 주지 않는다. 시험지와 답안지를 분리한 것이다.
- **"동시성 문제를 다뤄 봤나?"** → 리뷰에서 지적된 "동시 승인 시 승인본 2개"를, 스레드 두 개를 `CountDownLatch`로 동시에 출발시키는 테스트로 먼저 재현했다. 비관적 잠금으로 고쳤는데, 함정이 있었다. 승인할 행을 먼저 읽어 두면 잠금 조회를 해도 JPA는 이미 읽은 엔티티의 옛 값을 돌려준다(1차 캐시). 그래서 키만 먼저 읽고, 엔티티는 잠금 조회로 처음 읽게 했다.

### 내린 결정
- AI 호출 전체를 한 트랜잭션으로 묶지 않았다. AI 호출은 느리고, 답은 오는 대로 저장해야(감사·캐시) 연결표가 결국 불완전해도 비용이 낭비되지 않는다.
- 감사 행의 `mapping_id`는 **그 답을 처음 쓴 초안**을 가리킨다. 나중에 캐시로 재사용되어도 바꾸지 않는다. 재사용 여부는 결과의 `cacheHits`로 알 수 있다.
- 실제 AI 연결 전까지는 "항상 AI를 쓸 수 없음"을 내는 임시 구현을 둔다(앱 시작이 깨지지 않게). Task 8에서 교체한다.
- 정확도는 422일 때도 계산해서 보여 준다(무엇이 틀렸는지 보는 데 도움이 됨).
- 테스트 DB(H2)의 잠금 대기 시간을 10초로 늘렸다(기본 1초면 동시 승인 테스트가 대기 초과로 실패할 수 있음).
- 실제 PostgreSQL로 서버를 띄워 새 엔티티의 스키마 검증과 잠금 승인을 확인했다(Task 15의 교훈).

---

## 18. [계획 2] OpenRouter 연결(무료 모델) + 공용 프롬프트

### 무엇을 했나
Task 17의 `MappingAi` 자리에 실제 AI(OpenRouter의 무료 모델)를 꽂았다. 서비스를 완성해 동작을 본 뒤, 결제 후 Claude로 바꿀 계획이라 **프롬프트와 답 해석은 공용**으로 떼어 냈다.

- **`MappingPrompt` (공용 프롬프트, 버전 `v1`)**
  - system: 규칙 8개. 목록에 있는 ref만 쓰기, 없는 할 일은 지어내지 않기, tap 할 일은 제출 버튼 없음, 확신도는 정직하게 등. 한 화면에 입력이 여럿이면 "다음" 버튼은 마지막 입력 하나에만 붙인다(도토리뱅크에서 배운 규칙).
  - user: 할 일(key·안내 문구·완료 방식·stage)과 화면(제목·요소)을 JSON으로 보낸다. **정답 값(`expected`)과 식별자(`guideKey`)는 보내지 않는다.** 안내 문구 속 숫자 3개 이상(예: 연습 계좌번호)도 `#`으로 가린다.
  - answerSchema: 답의 JSON 스키마. 모든 필드가 필수이고 다른 필드는 허용하지 않는다.
- **`AiAnswerParser`**: AI가 보낸 글을 답 레코드로 바꾼다. JSON이 아니거나 필드가 빠지면 "AI를 쓸 수 없음"으로 처리한다. 무료 모델이 자주 붙이는 코드 블록 표시(```)는 벗겨 낸다.
- **`OpenRouterMappingAi`**
  - `POST /chat/completions`에 `response_format: json_schema(strict)`로 형식을 강제한다. 제한 시간은 60초.
  - 다음 경우는 모두 `AiUnavailableException`(화면에는 503 "지금은 AI를 쓸 수 없어요")으로 처리한다: 키·모델 없음, 연결 실패, 429(무료 한도 초과), 5xx, 빈 답, 형식 오류.
  - 오류 메시지에는 원인 종류만 남기고, **키 값은 절대 넣지 않는다**(테스트로 확인).
- **설정과 빌드**
  - 키는 환경변수(`OPENROUTER_API_KEY`, `OPENROUTER_MODEL`)로만 받는다.
  - 실제 API를 부르는 테스트는 `live` 태그를 달아 평소 `./gradlew test`에서는 빼고, `./gradlew liveTest`로만 따로 돌린다.
- **확인**
  - 가짜 서버(`MockRestServiceServer`)로 요청 내용(Bearer 헤더·모델·스키마)과 오류 처리를 검증했다.
  - 키 없이 서버를 띄우면 앱은 정상으로 뜨고, AI 요청만 503이 된다.

### 핵심 코드
```java
"response_format", Map.of("type", "json_schema", "json_schema",
        Map.of("name", "screen_mapping", "strict", true, "schema", prompt.answerSchema()))
...
} catch (RestClientResponseException e) {
    throw new AiUnavailableException("OpenRouter answered HTTP " + e.getStatusCode().value()); // 키·본문은 안 남김
}
```

### 면접 포인트
- **"AI 회사를 바꾸면?"** → `MappingAi` 인터페이스 하나만 구현하면 된다. 프롬프트·스키마·답 해석은 공용이라 무료 모델과 Claude의 결과를 같은 기준으로 비교할 수 있다. 캐시 열쇠에 모델 이름이 들어 있어 섞이지도 않는다.
- **"AI 답 형식이 깨지면?"** → 1차로 JSON 스키마(strict)로 형식을 강제한다. 2차로 파서가 다시 검사한다. 3차로 조립기가 화면에 실제 있는 요소인지 확인한다. 어디서 실패하든 서비스는 멈추지 않고, 이미 승인된 연결표로 계속 동작한다.
- **"고객 정보나 비밀번호가 AI로 가지 않나?"** → AI에 가는 것은 화면 구조(버튼 이름)와 안내 문구뿐이다. 연습용 숫자조차 가린다. 정답 값은 보내지 않는다. API 키는 환경변수로만 받고 로그·오류 메시지에 남기지 않는다.
- **"외부 API 테스트는 어떻게?"** → 평소 테스트는 가짜 서버로 돌리고(무료·빠름·결정적), 실제 호출 테스트는 태그로 분리해 승인을 받고 한 번씩만 돌린다. 비용과 비밀키를 관리하는 방식이다.

### 내린 결정
- 앱의 실제 빈은 설정값(`@Value`)으로 만들고, 테스트용으로는 `RestClient`를 주입받는 생성자를 따로 둔다.
- `reason`이 빠진 답은 빈 문장으로 받아 준다(설명이 없을 뿐 연결표는 쓸 수 있음). 반면 할 일·요소·확신도가 빠진 답은 거부한다.
- 실제 무료 모델 호출(`liveTest`)은 사용자가 키를 넣고 승인한 뒤 Task 10에서 한다.

---

## 19. [계획 2] AI 연결표 검토·승인 화면

### 무엇을 했나
AI가 만든 초안을 **사람이 읽어 보고 승인하는** 관리자 화면 `/admin/mappings`를 만들었다. "AI는 제안만, 결정은 사람"이 화면으로 드러나는 곳이다.

- **흐름**
  1. 토큰을 입력한다.
  2. 앱 세 개 중 하나를 고르면 `수집한 화면 N개 (마지막 수집 시각)`이 나온다. 0개면 `/demo/{앱}?capture=1`로 가는 "화면 수집하러 가기" 링크를 보여 준다.
  3. `AI 연결표 만들기`를 누르면 결과 표가 나온다.
  4. `승인하기`를 누르면 "승인했어요. 이제 /demo에서 이 연결표로 안내해요."가 나온다.
- **결과 표**: 순서, 할 일(시나리오의 안내 문구), 화면, 요소(제출 버튼 포함), 확신도 %, 표시, AI가 댄 이유. 표 위에는 `AI 호출 n · 캐시 n`과 `9개 중 n개 일치`(수동 연결표가 있을 때)를 보여 준다.
- **강조는 색만 쓰지 않는다**: "돈이 오가는 단계", "확신 낮음 → 상담 안내"를 글자 배지로 단다. 색을 구분하기 어려운 사람도 읽을 수 있다.
- **오류 문구**
  - 422: 빠진 단계 목록을 보여 주고 `승인하기`는 숨긴다(불완전한 연결표는 승인 자체가 불가능).
  - 503: "지금은 AI를 쓸 수 없어요"
  - 409: "화면을 먼저 수집해 주세요"
- **`AdminGate`로 정리**: 지표 화면에 있던 토큰 입력과 기억·삭제 로직을 공용 컴포넌트로 옮겼다. 각 페이지는 "토큰으로 무엇을 확인할지(`check`)"만 넘긴다. 지표 화면의 기존 테스트 6개는 고치지 않고 그대로 통과했다.
- **API 함수**: `fetchScreens`, `generateAiMapping`(201·422는 결과로, 409·503은 오류로), `approveMapping`
- **확인**: 실제 서버(AI 키 없음)로 브라우저에서 확인했다. 도토리뱅크는 "수집한 화면 8개"가 나오고, 만들기를 누르면 "지금은 AI를 쓸 수 없어요"가 나온다. 바다은행은 수집 링크가 나온다. 콘솔 오류는 없었다.

### 핵심 코드
```tsx
<AdminGate check={async (token) => void (await fetchScreens(APP_IDS[0], token))}>
  {(token) => <Review token={token} />}
</AdminGate>
...
{mappingId !== null && approval !== "done" && <button onClick={() => onApprove(mappingId)}>승인하기</button>}
```

### 면접 포인트
- **"AI가 만든 결과를 그대로 서비스에 쓰나?"** → 아니다. 사람이 단계마다 AI의 이유와 확신도를 읽고 승인해야 쓰인다. 불완전한 초안(422)은 승인 버튼 자체가 없다. 확신이 낮은 돈 단계는 승인 후에도 상담 안내로 넘어간다고 표에 미리 보여 준다. 금융권의 "AI 결과에 대한 사람의 최종 확인" 원칙을 화면 설계로 옮긴 것이다.
- **"AI 성능을 운영자가 어떻게 판단하나?"** → 사람이 만든 연결표와 비교한 일치 수(9개 중 n개)를 표 바로 위에 보여 준다. 비용 감각을 위해 AI 호출 수와 캐시 사용 수도 함께 보여 준다.
- **"리팩터링을 안전하게 했나?"** → 토큰 처리를 공용 컴포넌트로 옮길 때 기존 지표 화면 테스트를 손대지 않고 통과시키는 것을 기준으로 삼았다. 테스트가 사용자 관점(라벨·문구)으로 쓰여 있어서 내부 구조를 바꿔도 깨지지 않았다.

### 내린 결정
- `AdminGate`의 children에 `reload` 함수도 넘긴다(지표 화면의 "새로고침" 버튼용). 브리프의 `(token) => ReactNode`를 넓힌 것이고, 검토 화면은 token만 쓴다.
- 토큰 확인(check)은 연습은행 화면 목록 조회로 한다(관리자 전용 GET 중 가장 가벼움).
- 데모 앱 이름은 `DEMO_APPS`에서 가져와 데모 페이지와 같은 이름을 쓴다.

---

## 20. [계획 2] 무료 모델로 전체 시연 — 정확도 · 조정 · 처음 보는 앱

### 무엇을 했나
OpenRouter 무료 모델(`z-ai/glm-5.3:free`)을 실제로 붙여 세 앱으로 시험했다. 자세한 표는 [ai-mapping-results.md](ai-mapping-results.md)에 있다.

- **① 정확도**: 연습은행은 사람이 만든 연결표와 **9개 중 9개 일치**(자동 채점). 사람 기준선을 지키려고 승인하지 않았다.
- **② 조정**: 도토리뱅크도 **9단계 모두 정답**이라 프롬프트는 v1 그대로 두었다. 승인 후 `/demo/dotori-bank`에서 AI 연결표로 가이드가 끝까지 도는 것을 확인했다.
- **③ 처음 보는 앱**: 바다은행은 프롬프트를 고정한 채 한 번만 돌렸다. 8단계는 맞았지만 첫 화면의 `id-check-info`가 빠져서 **422(초안 없음)**가 나왔다.
  - 원인: 단서가 본문 글에 있었는데, AI는 제목과 버튼 이름만 본다.
  - 결과: 검증기가 초안을 막았고, 승인 버튼도 없다. `/demo`에서는 틀린 안내 대신 "아직 안내가 준비되지 않았어요"를 띄운다.
- **시연하다 찾아 고친 문제 3가지** (모두 테스트를 먼저 실패시키고 고침)
  1. **캐시**: 버튼 구성이 같으면 다른 앱 화면의 답을 재사용했다(도토리가 연습은행 답 6개를 받아 씀). 캐시 열쇠에 화면 제목을 넣었다.
  2. **시간 초과**: 무료 모델 대기열 때문에 화면 하나가 60초를 넘었다. 제한 시간을 120초로 늘리고, 실패 원인 종류를 로그에 남기게 했다.
  3. **가이드 엔진(원래 있던 약점)**: 그리기 주기가 느린 환경에서 비밀번호 화면이 넘어간 뒤에야 값을 읽으러 가서 로그인 단계에 멈췄다. 값을 '다음 프레임'이 아니라 '탭 처리 직후'에 읽게 바꿨다.

### 핵심 코드
```java
// 캐시 열쇠 = 제목 + 화면 구조. AI는 제목도 읽으니, 버튼만 같은 다른 화면과 답을 나누면 안 된다.
static String cacheKeyOf(AppScreen screen) {
    byte[] digest = MessageDigest.getInstance("SHA-256")
            .digest((screen.getTitle() + "\n" + screen.getScreenHash()).getBytes(StandardCharsets.UTF_8));
    return HexFormat.of().formatHex(digest);
}
```
```ts
// 비밀번호 화면은 마지막 숫자 300ms 뒤 넘어간다: 프레임을 기다리지 않고 탭 처리 직후 값을 읽는다.
function afterThisTap(cb: () => void) { setTimeout(cb, 0); }
```

### 면접 포인트
- **"AI가 처음 보는 앱에서 틀리면?"** → 실제로 틀렸고, 그 과정을 그대로 기록했다. 빠진 단계가 있으면 서버가 초안을 만들지 않는다. 그래서 승인할 것이 없고, 서비스는 틀린 안내 대신 "아직 준비되지 않았어요"를 띄운다. "AI가 실패해도 고객에게 잘못된 안내가 나가지 않는다"를 말이 아니라 실험 결과로 보여 줄 수 있다.
- **"왜 틀렸는지 설명할 수 있나?"** → 감사 기록에서 그 화면에 대한 AI 답이 빈 배열인 것을 확인했다. 화면 본문에 단서가 있는데 수집 단계가 본문을 보내지 않는다는 것까지 추적했다. 모델 탓이 아니라 입력 설계의 한계라서, 다음 개선(본문 일부 전송, 프롬프트 v2)이 분명하다.
- **"실제로 돌려 보니 뭐가 달랐나?"** → 단위 테스트는 모두 통과했지만, 실제 시연에서 세 가지가 드러났다. 다른 앱 답을 재사용하는 캐시, 무료 모델의 느린 응답, 느린 기기에서 값을 놓치는 가이드다. 각각 실패하는 테스트로 재현한 뒤 고쳤다. "테스트 통과 ≠ 실제로 동작"을 체감했고, 실제 환경 검증을 꼭 거치는 습관의 근거가 됐다.
- **"정확도를 어떻게 쟀나?"** → 사람이 만든 연결표를 정답지로 두고 서버가 자동 채점했다. 정답지(내부 식별자)는 AI에게 보여 주지 않았다.

### 내린 결정
- 연습은행 AI 초안은 승인하지 않는다(사람이 만든 기준선 유지). 도토리뱅크만 승인했다.
- 바다은행은 브리프대로 한 번만 돌리고 고치지 않았다. 본문 전송은 다음 계획의 개선 후보로 남긴다.
- 캐시 열쇠 변경으로 이전 캐시는 모두 무효가 된다. 시연 초기의 캐시 기록은 감사용으로만 남는다.
- API 키는 `backend/.env.openrouter`(git 제외 `.env*` 규칙)에서 환경변수로만 읽는다. 로그에 키가 없음을 매번 확인했다.

---

## 21. [계획 2] 브랜치 전체 리뷰 반영

### 무엇을 했나
계획 2 전체(13개 커밋)를 새 리뷰 에이전트가 처음부터 읽고 검토했다. 심각(Critical)은 없었고 중요 2개, 경미 10개가 나왔다. 리뷰어의 등급은 그대로 따르지 않고 **실제 사용자에게 미치는 영향**으로 다시 매겼다. 그 결과 5개를 고쳤고, 모두 실패하는 테스트를 먼저 만들었다.

| # | 문제 | 실제 영향 | 고친 방법 |
|---|---|---|---|
| I1 | AI 결과를 2~3분 기다리는 사이 다른 앱을 고르면, 이전 앱의 초안이 새 앱 아래에 뜨고 승인 버튼이 살아 있음 | **사람 승인이라는 안전장치가 엉뚱한 초안에 작동** | 요청마다 번호를 매겨 늦게 온 답은 버림. 결과에 앱 이름 표시 |
| I2 | 수집 패널이 버튼 구성만 보고 화면을 구분해서, 제목만 다른 화면(안내/완료의 '확인')을 버림 | 완료 단계가 빠져 연결표를 못 만듦 | 수집 구분 기준에도 제목 포함(서버 캐시 열쇠와 같은 기준) |
| M1→중요 | 모델 이름이 50자를 넘으면 AI 호출이 끝난 뒤 DB 저장에서 500 | 모델만 바꿔도 운영 중 오류 | V3 마이그레이션으로 `model` 칸을 100자로 |
| M2→중요 | 탭 단계에 잘못 붙은 제출 버튼 하나 때문에 초안 전체가 거부됨 | "틀린 것만 버린다"는 원칙 위반 | 값 입력 단계가 아니면 제출 버튼만 비움 |
| M3→중요 | 두 할 일이 한 요소를 가리킨 채 승인될 수 있음 | **어르신이 그 단계에서 막힘** | 한 요소에는 확신이 더 높은 할 일 하나만 남김. 나머지는 빠진 것으로 처리해 초안을 막음 |

나머지 경미 7개는 기록만 해 두었다.
- AI 빈 답의 재시도 수단
- 긴 동기 요청(프록시 시간 제한)
- 답 하나의 형식 오류가 전체를 503으로 만듦
- 주석 하나
- 저장소 접근 예외 처리
- `guideKey` 숫자 검사
- 초안 누적

### 면접 포인트
- **"리뷰 의견을 어떻게 받아들였나?"** → 등급표를 그대로 따르지 않았다. 리뷰어가 경미로 본 것 중 "어르신이 막힌다", "모델만 바꿔도 터진다"는 실제 영향이 커서 중요로 올렸다. 반대로 데모 환경에서 영향이 작은 것은 이유를 적고 미뤘다. 각 수정은 실패하는 테스트로 문제를 먼저 증명한 뒤 고쳤다.
- **"비동기 경쟁 상태를 다뤄 봤나?"** → 느린 AI 응답과 사용자의 화면 전환이 겹치는 경쟁 상태(I1)를 테스트로 재현했다. 응답을 일부러 붙잡아 두고, 다른 앱을 고른 뒤에 풀어 주는 방식이다. 고친 방법은 요청 번호로 마지막 요청의 답만 받는 것이다.
- **"테스트가 실패했는데 제품 버그가 아니었던 경우는?"** → I2 테스트가 처음에 수정 후에도 실패했다. 따져 보니 화면 변경 감지(MutationObserver) 알림이 오기 전에 테스트가 가짜 시계를 먼저 돌린 것이었다. 테스트 순서를 바로잡은 뒤, 수정 전 코드에서는 실패하고 수정 후에는 통과하는 것까지 확인했다.

---

## 22. [계획 3] 운영 설정 · Docker 이미지 · Render 설정 파일

### 무엇을 했나
무료 배포(Vercel 프론트 · Render 백엔드 · Neon DB)를 위해 백엔드를 컨테이너로 올릴 준비를 했다.

- **운영 프로필(`prod`)**: DB 주소·계정·비밀번호를 환경변수에서만 받는다. 기본값이 없어서, 값을 빠뜨리면 localhost에 조용히 붙지 않고 시작 자체를 멈춘다. 관리자 토큰이 개발용 값(`dev-admin`)이면 시작하지 않는 규칙(계획 1)도 운영에서 그대로 작동하는 것을 컨테이너로 확인했다.
- **연결 풀**: 최대 3개, 쉬는 연결 0개. Neon 무료 DB의 연결 한도를 지키고, 아무도 연습하지 않을 때는 Neon이 쉴 수 있게 한다. Neon이 쉬다가 깨는 시간을 감안해 연결 대기는 20초로 잡았다.
- **포트**: `server.port: ${PORT:8080}`. Render가 정해 주는 포트를 따른다.
- **Docker 이미지**: 빌드 단계(JDK)에서 jar만 만들고, 실행 단계는 JRE만 담는다. 루트가 아닌 사용자로 실행한다. 무료 인스턴스 512MB에 맞춰 힙 비율·직렬 GC·작은 스레드 스택·C1 컴파일러만 쓰도록 JVM 옵션을 넣었다.
- **`render.yaml`(Blueprint)**: Render 설정을 대시보드에서 손으로 하지 않고 저장소에 코드로 남겼다. 비밀값은 `sync: false`로 칸만 만들고 값은 적지 않는다. 관리자 토큰은 Render가 무작위로 만든다.

컨테이너 확인 결과 (메모리 512MB 제한):

| 확인 | 결과 |
|---|---|
| 환경변수 없이 시작 | 시작 거부 (`'url' must start with "jdbc"`) |
| 관리자 토큰 `dev-admin` | 시작 거부 (`public dev/test value`) |
| 정상 시작 | 7.9초, `/api/health` 응답 |
| 메모리 | 약 202MiB / 512MiB |
| 이미지 안 파일 | `/app/app.jar`만, `.env*` 없음, 실행 사용자 `app` |
| 시작 로그 | 비밀번호·키 문자열 0건 |
| CORS | 허용한 주소만 `Access-Control-Allow-Origin`, 다른 주소는 헤더 없음 |

### 핵심 코드
```yaml
# application-prod.yml — 기본값이 없어서 빠뜨리면 시작하지 않는다
spring:
  datasource:
    url: ${DATABASE_URL}
    username: ${DATABASE_USERNAME}
    password: ${DATABASE_PASSWORD}
    hikari:
      maximum-pool-size: 3
      minimum-idle: 0
```
```dockerfile
FROM eclipse-temurin:17-jre
RUN useradd --system --uid 10001 app
USER app
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+UseSerialGC -Xss512k -XX:TieredStopAtLevel=1"
```

### 면접 포인트
- **"설정 실수를 어떻게 막았나?"** → 운영 설정에 기본값을 두지 않았다. DB 주소를 빠뜨리면 개발용 localhost로 붙는 대신 시작을 멈춘다. 관리자 토큰이 공개된 개발용 값이면 역시 시작하지 않는다. "조용히 잘못 동작"하는 대신 "시끄럽게 실패"하게 했다.
- **"512MB에서 Spring Boot가 도나?"** → JVM이 컨테이너 메모리 제한을 인식하게 하고(힙 비율 75%), 작은 서버에 맞는 직렬 GC와 빠른 시작을 위한 C1 컴파일러만 쓰게 했다. `--memory=512m`으로 직접 띄워 약 200MiB에서 도는 것을 확인했다.
- **"비밀값은 어디에 두나?"** → 저장소·이미지·로그 어디에도 없다. `.dockerignore`로 `.env*`를 빼고, 이미지 안을 직접 뒤져 확인했다. Render 설정 파일에는 칸만 있고 값은 대시보드에서 본인만 넣는다.
- **"왜 Render 무료 DB가 아니라 Neon인가?"** → Render 무료 Postgres는 만든 지 30일이 지나면 만료된다. 면접 기간 내내 데모가 살아 있어야 해서 만료 없는 Neon을 골랐다.

### 내린 결정
- 계획에 있던 "운영에서 `dev-admin` 거부" 테스트는 기존 `AdminTokenSettingsTest`가 이미 같은 경우를 검사하고 있어서 새로 만들지 않았다. 대신 컨테이너로 실제 거부를 확인했다.
- 환경변수 없이 띄우면 "DATABASE_URL이 없다"가 아니라 "`url`이 jdbc로 시작해야 한다"는 메시지로 멈춘다. 시작을 막는다는 목표는 지켜지고, 메시지도 URL 문제를 가리키므로 별도 검사 코드는 넣지 않았다. 배포 안내 문서에 이 메시지의 뜻을 적는다.
- 첫 Docker 빌드는 기본 이미지와 Gradle 의존성을 처음 받느라 10분 넘게 걸렸다. 이후 빌드는 캐시로 몇 초면 끝난다.

---

## 23. [계획 3] 잠든 서버 깨우기 화면

### 무엇을 했나
Render 무료 서버는 15분 동안 요청이 없으면 잠들고, 깨는 데 1분쯤 걸린다. 그런데 연습 화면은 8초 안에 답이 없으면 "잠시 후 다시 열어주세요"를 띄운다. 그대로 배포하면 **카톡 링크를 처음 연 어르신이 가장 먼저 오류 화면을 본다.** 그래서 백엔드를 부르기 전에 먼저 깨우고 기다리게 했다.

- `waitForBackend()`: `/api/health`를 3초 간격으로 부른다. 한 번 부를 때는 5초까지만 기다린다. 답이 오면 끝내고, 90초가 지나면 포기한다.
- `BackendGate`: 서버가 답하기 전에는 안쪽 화면을 아예 그리지 않는다. 처음 3초는 "화면을 준비하고 있어요…"만 보이고, 그 뒤에 "서버를 깨우는 중이에요 / 처음 여실 때는 1분쯤 걸릴 수 있어요. 창을 닫지 말고 기다려 주세요."를 띄운다. 90초가 지나면 "다시 시도" 버튼을 보여준다. 안내 영역은 `role="status"`라서 화면낭독기도 읽는다.
- `WakeBackend`: 홈과 초대 링크 만들기 화면에서 미리 서버를 한 번 부른다. 손주가 링크를 만드는 동안, 또는 어르신이 첫 화면 글을 읽는 동안 서버가 깨어난다. 화면에는 아무것도 그리지 않는다.
- 적용한 화면: 연습(`/practice`), 시연(`/demo`, `/demo/[앱]`), 관리자 지표·연결표 검토.

브라우저 확인: 백엔드를 끈 채 `/practice`를 열자 3초 뒤 깨우는 안내가 떴다. 백엔드를 켰지만 로컬 `bootRun`이 1분 넘게 걸려 90초를 넘겼고, "다시 시도" 화면이 나왔다. 버튼을 누르자 바로 연습 첫 화면(본인 확인 + 가이드)으로 넘어갔다. 기다리던 중에 서버가 깨어나 자동으로 넘어가는 경우는 단위 테스트로 확인했다.

### 핵심 코드
```ts
export async function waitForBackend(opts = {}): Promise<boolean> {
  const deadline = Date.now() + deadlineMs;
  while (!signal?.aborted) {
    const left = deadline - Date.now();
    if (left <= 0) return false;
    // 한 번 부를 때도 남은 시간보다 오래 기다리지 않는다: 응답 없는 서버여도 90초에 끝난다
    if (await pingHealth(Math.min(HEALTH_TIMEOUT_MS, left), signal)) return true;
    if (signal?.aborted || Date.now() >= deadline) return false;
    await pause(Math.min(retryMs, deadline - Date.now()), signal);
  }
  return false;
}
```

### 면접 포인트
- **"무료 서버의 한계를 어떻게 다뤘나?"** → 한계를 숨기지 않고 사용자 경험으로 풀었다. 잠든 서버는 비용 0원의 대가라서 받아들였다. 대신 어르신이 오류로 오해하지 않게 "깨우는 중"이라고 말해 주고, 손주가 링크를 만드는 순간부터 미리 깨운다.
- **"응답 없는 서버를 기다릴 때 조심한 점은?"** → 요청이 실패하는 경우와 **아예 답이 없는 경우**를 따로 테스트했다. 답이 없는 요청도 남은 시간 안에서 끊기 때문에, 어떤 경우에도 90초 안에 "다시 시도"로 넘어간다. 화면을 떠나면 기다리던 요청도 멈춘다.
- **"테스트에서 시간은 어떻게 다뤘나?"** → 가짜 시계로 2,999ms에는 안내가 없고 3,000ms에 나타나는 것까지 경계값으로 확인했다.

### 내린 결정
- 계획에는 "기존 페이지 테스트의 fetch 가짜 응답에 `/api/health` 추가"라고 썼다. 실제로는 시연 페이지 테스트에서 `waitForBackend`를 "깨어 있음"으로 바꿔 끼웠다. 그 테스트의 관심사는 연결표 출처 표시이고, 기다림 동작은 `BackendGate` 자체 테스트가 맡는다.
- 연습 화면의 기존 8초 시간 제한(`LOAD_TIMEOUT_MS`)은 그대로 두었다. 깨우기를 통과한 뒤의 요청은 빠르게 와야 정상이므로, 그때 막히면 여전히 오류로 보여주는 게 맞다.

---

## 24. [계획 3] 브랜치 전체 리뷰 반영

### 무엇을 했나
계획 3의 코드 작업(운영 설정·Docker, 깨우기 화면)을 새 리뷰 에이전트가 처음부터 읽었다. 심각 0, 중요 1, 경미 6이 나왔다. 실제 사용자에게 미치는 영향으로 다시 등급을 매겨 2개를 고쳤고, 둘 다 실패하는 테스트를 먼저 만들었다.

| # | 문제 | 실제 영향 | 고친 방법 |
|---|---|---|---|
| I1 | 기다림 한도 90초 | Render 무료 인스턴스는 CPU가 아주 작아서 Spring Boot 첫 시작이 1~3분 걸릴 수 있다. 로컬에서도 90초를 넘겼다. **어르신이 결국 오류 화면을 먼저 본다** | 한도를 180초로. 실제 값은 배포 후 잰 첫 시작 시간으로 다시 정한다 |
| M3→중요 | 한도를 넘긴 화면이 이유 없이 "잠시 후 다시 열어주세요"만 보여주고, 안내 영역이 사라져 화면낭독기가 알리지 못함 | 포기할지 정하는 순간에 어르신이 이유를 모른다 | 같은 `role="status"` 영역 안에서 실패를 알리고 "서버가 아직 깨어나는 중이에요. 다시 시도를 눌러 주세요."를 덧붙임 |

배포 안내에 넣을 내용도 하나 나왔다. Neon은 기본으로 연결 풀러(`-pooler`) 주소를 보여주는데, Flyway가 쓰는 세션 잠금은 PgBouncer 뒤에서 깨질 수 있다. 그래서 운영 설정 주석과 배포 안내에 **직접 연결 주소를 쓰라**고 적었다.

나머지 경미 항목은 기록만 했다.
- 512MB에서 JVM 메모리 여유 (부하가 몰리면 컨테이너가 재시작될 수 있음)
- 가짜 시계 테스트가 느린 환경에서 가끔 실패할 가능성
- 서버가 깨어 있어도 화면마다 잠깐 "준비하고 있어요"가 보임
- 페이지 테스트가 깨우기 게이트 누락을 잡지 못함

### 면접 포인트
- **"리뷰에서 가장 중요했던 지적은?"** → 내 컴퓨터에서 잰 7.9초 시작 시간을 믿고 한도를 90초로 잡은 것이었다. 무료 인스턴스는 CPU 몫이 작아서 같은 앱이 훨씬 느리게 뜬다. 측정 환경과 운영 환경이 다르다는 걸 놓쳤고, 배포 뒤 실제 시간을 재서 다시 정하기로 했다.
- **"접근성은 어떻게 챙겼나?"** → 안내 영역을 기다리는 동안 계속 같은 `role="status"`로 유지했다. 그래서 "깨우는 중"과 "다시 시도" 안내 모두 화면낭독기가 읽는다.

---

## 25. [계획 3] 실제 배포 · 공개 주소 확인 · README

### 무엇을 했나
계획 3의 코드를 main에 병합한 뒤 실제로 배포했다. 비용은 0원이다.

| 구분 | 서비스 | 주소 |
|---|---|---|
| 프론트 | Vercel | https://care-internet-banking.vercel.app |
| 백엔드 | Render (Docker, 무료, 싱가포르) | https://firststep-api-isyx.onrender.com |
| DB | Neon (PostgreSQL 16.10, 싱가포르, 직접 연결) | — |

순서는 `docs/deploy.md`에 그대로 적었다: Neon DB → Render Blueprint(`render.yaml`) → Vercel(Root `frontend`, `NEXT_PUBLIC_API_BASE_URL`) → Render `CORS_ORIGINS`를 Vercel 주소로. 계정 가입, 비밀값 입력, 2단계 인증은 본인이 직접 했다.

공개 주소에서 확인한 것:

| 확인 | 결과 |
|---|---|
| `/api/health` | 첫 배포 약 50초 뒤 응답. Flyway가 V1~V3을 Neon에 적용, 연습은행 수동 연결표 자동 입력 |
| CORS | Vercel 주소에서는 관리자 401까지 읽힘. 다른 출처에는 허용 헤더 없음 |
| 연습 9단계 | `/practice?name=손주`에서 가이드대로 본인 확인 → 송금 완료 → "이번엔 혼자 해볼까요?"까지 |
| `/demo` | 연습은행 "수동", 도토리·바다 "없음" (운영 DB는 새로 시작했으므로 예상대로) |
| **첫 시작 시간** | 18분 동안 요청 없이 둔 뒤 **65초** 만에 응답. 로그상 Spring Boot 시작 52초 |
| 운영 화면 수집 | 관리자 토큰으로 도토리뱅크 화면 8개 수집·저장 |
| 운영 AI 생성 | **OpenRouter가 HTTP 429로 거절** → 화면에 "지금은 AI를 쓸 수 없어요" |

### 면접 포인트
- **"무료 인프라의 한계를 어떻게 확인했나?"** → 짐작하지 않고 쟀다. 18분 동안 아무 요청도 보내지 않고 둔 뒤 깨어나는 시간을 재니 65초였다. 리뷰 때 90초에서 180초로 늘린 기다림 한도가 약 2.7배의 여유를 갖는다는 걸 숫자로 확인했다. 내 컴퓨터에서 잰 7.9초와는 8배 이상 차이가 났다.
- **"외부 API가 막히면?"** → 무료 AI 모델이 429(요청 과다)로 거절했다. 서비스는 죽지 않고 "지금은 AI를 쓸 수 없어요"를 보여줬고, 로그에는 원인(`OpenRouter answered HTTP 429`)이 남았다. 이 문구는 계획 2에서 오류 원인을 로그에 남기게 고쳐 둔 덕분이다. 같은 요청을 반복해 한도를 더 줄이지 않고, 다음 날 다시 시도하기로 했다. 수집한 화면은 서버에 남아 있어 버튼만 다시 누르면 된다.
- **"비밀값은 누가 넣었나?"** → DB 비밀번호, OpenRouter 키, 관리자 토큰은 본인이 각 대시보드에 직접 넣었다. 저장소의 `render.yaml`에는 칸 이름만 있다.

### 내린 결정
- 기다림 한도는 180초를 유지한다. 실측 65초의 약 2.7배다.
- 운영 AI 생성은 다음 날 다시 시도한다. 계속 막히면 다른 무료 모델로 바꾸거나 OpenRouter 크레딧을 충전한다.
- 미리보기 배포는 CORS로 막힌 채 둔다. 프로덕션 주소 하나만 허용한다.

---

## 26. [계획 3] 운영 AI 연결표 생성·승인 · 무료 모델 교체

### 무엇을 했나
다음 날 운영 주소에서 도토리뱅크 AI 연결표 생성을 다시 시도했다.

| 시도 | 모델 | 결과 |
|---|---|---|
| 1 | `z-ai/glm-5.3:free` | 약 5초 만에 **HTTP 429** (전날과 같음). 다시 누르지 않음 |
| 2 | `nvidia/nemotron-3.5-super-vl:free` | Render `OPENROUTER_MODEL`만 바꾸고 재배포 → 생성 성공 |
| 3 | (같은 모델) | 2의 결과 화면이 닫혀 다시 누름 → **AI 호출 0 · 캐시 8**, 즉시 초안 |

새 모델은 OpenRouter 공개 모델 목록에서 `structured_outputs`(json_schema 응답)를 지원하는 무료 모델 중에서 골랐다. 우리 서버가 `response_format: json_schema`로 답을 요구하기 때문이다.

결과:

| 항목 | 결과 |
|---|---|
| 사람 연결표와 일치 | **9 / 9** (`DotoriBank.test.tsx`의 수동 연결표와 대조) |
| 확신도 | 0.60 ~ 0.95. 돈이 오가는 5단계는 모두 0.90 이상 |
| 낮은 단계 | 본인확인 0.70, 로그인 0.60, 이체 열기 0.60 (버튼 이름이 '이체'라 안내 문구 '보내기'와 다름) |
| 승인 | 관리자 화면에서 승인 → 공개 API에 승인된 연결표 id 3 |
| `/demo` | 연습은행 "수동", 도토리뱅크 **"AI"**, 바다은행 "없음" |
| `/demo/dotori-bank` | 가이드가 9단계를 끝까지 안내. 돈 단계 표시, "잘 넣었어요! 이제 '다음'을 눌러요" 확인 |

같은 앱을 계획 2에서 `glm-5.3`으로 돌렸을 때도 9/9였다. 모델이 바뀌어도 고른 요소는 같았다.

### 면접 포인트
- **"외부 AI가 계속 막히면?"** → 코드를 고치지 않고 환경변수 하나(`OPENROUTER_MODEL`)로 모델을 바꿨다. 모델 이름을 코드에 박지 않고 설정으로 뺀 덕분이다. 바꾸기 전에 새 모델이 우리 응답 형식(json_schema)을 지원하는지 공개 목록으로 확인했다.
- **"AI 응답을 다시 받을 때 비용은?"** → 화면 구조·시나리오·프롬프트 버전·모델로 캐시해 두어, 결과 화면을 놓치고 다시 눌렀을 때 AI 호출 없이(0 · 캐시 8) 같은 답을 받았다.
- **"모델이 바뀌면 결과도 바뀌나?"** → 이번 표본에서는 같았다(9/9 → 9/9). 확신도는 조금 달랐다. 그래서 사람이 승인하는 단계를 없애지 않는다.

### 내린 결정
- 운영 모델은 `nvidia/nemotron-3.5-super-vl:free`로 바꾼다. Render 서비스가 Blueprint로 관리되므로 `render.yaml`도 같은 값으로 고쳐, 다음 Blueprint 동기화 때 예전 모델로 되돌아가지 않게 한다.
- 승인했다. 사람 연결표와 9단계가 모두 같고, 돈 단계 확신도가 모두 0.9 이상이기 때문이다.
- 알게 된 약점: 관리자 화면은 생성 응답으로 받은 초안만 보여 준다. 창을 닫으면 그 초안을 다시 볼 API가 없다. 이번에는 캐시 덕분에 비용 없이 다시 받았지만, "아직 승인 안 된 초안 목록"을 다음 개선 후보로 둔다.

---

## 27. [계획 4] 길 안내 상태 머신 + 단서 규칙 (Task 1)

### 왜 계획 4를 시작했나
전체를 다시 점검하면서 사용자가 지적했다. 어르신이 금융 앱을 켰을 때 처음 막히는 곳은 이체 화면이 아니라 **"원하는 메뉴가 어디 있는지 못 찾는 것"**이다. 지금 연습 앱들은 홈에 큰 '이체' 버튼이 바로 보여서 이 첫 어려움을 건너뛰고 있었다. 그래서 실제 앱처럼 복잡한 가상 앱에서 "무엇을 하고 싶으세요?"부터 그 기능 화면까지 길을 안내하는 기능을 설계했다(스펙 `2026-12-27-menu-finding-design.md`, 계획 `2026-12-27-plan4-menu-finding.md`).

### 무엇을 했나
- `nav/navigatorMachine.ts`: **지금 어느 화면인지 아는** 새 순수 상태 머신. 화면(제목, 팝업 여부, 보이는 요소)을 받을 때마다 `onPath`(길 위) / `popup` / `offPath`(길 밖) / `arrived`(도착)를 정한다.
  - 팝업이면 닫기 버튼을 가리킨다. 닫히면 원래 안내로 돌아온다.
  - 다른 길로 경로의 뒤쪽 화면에 오면 그 자리부터 이어서 안내한다(가장 뒤의 경로 단계를 고름).
  - 길 밖이면 ← 버튼을 가리킨다. 길 밖 화면을 여러 개 지나도 "한 번 길 잃음"으로 센다.
  - 탭은 세기만 하고 **막지 않는다**. 이체 안내는 잘못 누름을 막았지만, 메뉴 찾기에서는 길을 잃어 보고 돌아오는 것 자체가 연습이다.
- `nav/clues.ts`: 버튼 이름으로 단서 종류(전체메뉴, 검색, 하단 탭, 뒤로, 닫기, 일반)를 정하고, 어느 은행 앱에서나 통하는 설명 문구를 만든다. 예: "≡ 모양은 '전체 메뉴'예요. 다른 은행 앱에도 있어요."
- 받침에 따라 '을/를', '이에요/예요'를 고른다. "'조회'를 눌러요", "여기가 입출금내역이에요".

### 핵심 코드
```ts
if (now.popup) { /* 닫기 가리키기 */ }
if (previous === "popup") emit("nav_popup_closed");
if (now.title === route.targetScreen) { /* 도착, 누른 횟수 보고 */ }
const index = stepIndexOf(now.title);   // 가장 뒤의 경로 단계 → 앞질러 와도 이어짐
if (index >= 0) { /* 길 위 */ }
/* 길 밖: ← 가리키기, 이어진 길 밖은 한 번만 셈 */
```

### 면접 포인트
- **"왜 기존 안내 엔진을 고치지 않았나?"** → 이체 안내는 "정해진 순서의 탭"이고, 메뉴 찾기는 "지금 어느 화면인가"가 핵심이다. 판단 기준이 달라서 하나에 섞으면 둘 다 복잡해진다. 대신 코치마크 표시와 요소 찾기는 같이 쓴다.
- **"왜 잘못 누름을 막지 않나?"** → 실제 앱에는 막아 주는 사람이 없다. 엉뚱한 메뉴에 들어갔다 돌아오는 법을 연습해야 실제로 도움이 된다. 그 횟수를 측정한다.
- **"앱마다 다른데 왜 연습이 도움이 되나?"** → 앱 하나를 외우게 하지 않고, 매번 단서에 이름을 붙여 알려 준다(≡, 돋보기, ←, X).

### 내린 결정
- 스펙의 "길 밖에서 지도상 더 짧은 길로 바꾸기"는 뺐다. 네비게이터는 자기 경로만 알고 앱 전체 지도는 모르기 때문이다. 대신 ←로 돌아오게 안내한다. 대가는 많이 벗어났을 때 몇 번 더 눌러야 한다는 것이다.
- 첫 화면을 받기 전 상태 `waiting`을 두었다(계획의 상태 목록에 하나 추가).
- 단서 종류는 경로 연결표에 저장하지 않고 화면에서 이름으로 정한다. 단서는 앱 데이터가 아니라 공통 규칙이다.

---

## 28. [계획 4] 늘봄뱅크 (가상) · 팝업 인식 · 탭한 요소 찾기 (Task 2)

### 무엇을 했나
- **늘봄뱅크 (가상)**(`demo/neulbom/`): 메뉴 찾기 연습용으로 일부러 복잡하게 만든 네 번째 가상 앱이다.
  - 시작하면 이벤트 팝업이 뜬다(✕ 닫기, "오늘 하루 보지 않기", "자세히 보기").
  - 홈에는 넘기는 광고, 계좌 카드, 자주 쓰는 메뉴 8개가 있고, 아래에 탭 5개(홈/조회/이체/상품/전체)가 있다.
  - 전체메뉴는 8개 묶음에 24개 메뉴가 있고, 위에 메뉴 검색이 있다.
  - 실제로 무언가 보이는 곳은 목적지 4개(이체하기, 내 계좌, 입출금내역, 지로/공과금)와 이벤트뿐이다. 나머지 19개 메뉴는 공용 화면 "연습용 앱이라 비어 있어요"로 간다. 길 찾기만 현실적이고 기능은 만들지 않았다(클론이 되지 않게).
  - 이름도 다른 앱과 다르게 했다. 자주 쓰는 메뉴에는 '이체' 대신 '송금'이 있고, 잔액은 '내 계좌'다.
  - ←는 온 화면으로 돌아가고, 아래 탭은 새로 시작한다.
- **사람이 만든 경로**(`handRoutes.ts`): 목적지 4개까지의 최단 경로. 테스트에서 네비게이터를 붙여 4개 모두 팝업 닫기부터 도착까지 따라간다. 나중에 AI 경로와 비교하는 기준이 된다.
- **locator 확장**
  - `takeSnapshot()`이 열린 모달 대화상자를 알아본다. `popup: true`, 제목은 대화상자의 제목이다. 팝업이 없으면 필드 자체가 없어서 기존 결과와 같다.
  - `refOf(요소)`: 탭이 떨어진 요소의 ref를 돌려준다. 수집(어느 버튼으로 어디 갔나)과 안내(누른 횟수)에 같이 쓴다.
- **네비게이터 보강**: ← 버튼이 없는 길 밖 화면(예: '상품' 탭)에서는 아래 '홈' 탭을 가리킨다. "여기는 다른 화면이에요. 아래 '홈'을 눌러 처음 화면으로 가요."
- 시연 목록에 늘봄뱅크를 넣되(수집 모드용), "세 앱 나란히" 이체 시연과 이체 연결표 검토에서는 뺐다(`TRANSFER_APP_IDS`).

### 면접 포인트
- **"얼마나 현실적이어야 하나?"** → 어르신이 실제로 길을 잃는 요소(팝업, 광고, 탭, 많은 메뉴, 다른 이름)는 넣고, 은행 기능은 넣지 않았다. 목적지가 아닌 메뉴도 실제로 들어가 볼 수 있어서 "길을 잃고 돌아오는" 연습이 된다.
- **"AI 결과는 무엇과 비교하나?"** → 사람이 그린 최단 경로(`NEULBOM_HAND_ROUTES`)다. 테스트로 그 경로가 실제 앱에서 끝까지 이어지는지 먼저 확인했다.

### 내린 결정
- 홈의 자주 쓰는 메뉴에서 '입출금내역'을 뺐다. 넣으면 거래내역까지 한 번에 가서 메뉴 찾기 연습이 되지 않는다. 거래내역은 '조회' 탭이나 전체메뉴로 간다.
- 홈 제목(h1 "홈")은 화면에서는 숨기고(sr-only) 화면 정체로만 쓴다. 실제 앱 홈에는 "홈"이라는 큰 제목이 없다.
- 팝업 안의 "자세히 보기"는 팝업을 닫고 이벤트 화면으로 간다. 길 밖 화면이 되어 ←로 돌아오는 연습이 된다.

---

## 29. [계획 4] 화면 사이 연결(앱 지도) 수집 (Task 3)

### 무엇을 했나
경로를 AI가 지어내지 않게 하려면, "이 화면에서 이 버튼을 누르면 저 화면으로 간다"는 **사실**을 먼저 모아야 한다. 수집 모드가 이것도 기록하게 했다.

- **프론트 수집기**(`CaptureRecorder`)
  - 문서 캡처 단계에서 클릭을 듣고, 탭한 요소의 ref(`refOf`)와 지금 화면 번호를 기억한다.
  - 다음에 기록되는 화면이 다르면 `{from, elementRef, to}` 연결을 하나 남긴다. 이미 본 화면으로 돌아가도(←) 그 화면 번호로 연결된다.
  - 같은 연결은 한 번만 남기고, 화면이 바뀌지 않은 탭은 버린다.
  - 팝업이 뜬 화면과 팝업 없는 같은 화면은 다른 화면으로 센다(열쇠에 `popup` 포함). 그래야 "닫기 → 홈" 연결이 생긴다.
- **보내는 형식**: `PUT /api/apps/{appId}/screens` 본문이 `{ screens, transitions }`가 됐다. transitions를 빼면 예전 앱처럼 화면만 저장한다.
- **백엔드**
  - `V4__screen_transition.sql`: `app_screen.popup` 열과 `screen_transition` 표를 추가했다.
  - 검증을 추가했다. 연결의 from/to가 화면 범위 안이어야 하고, 자기 자신으로 가는 연결은 받지 않는다. elementRef는 from 화면에 실제로 있는 요소여야 하고, 연결은 300개까지다.
  - 화면을 다시 보내면 연결도 통째로 바뀐다. 목록 API는 연결을 수집 순서대로 돌려준다(경로 계산에서 같은 길이일 때 먼저 수집한 연결을 고르기 위해).
  - 화면 수 한도를 30에서 60으로 늘렸다. 늘봄뱅크는 광고를 넘기거나 검색어를 바꿀 때마다 구조가 다른 화면이 생겨 30개를 넘을 수 있다.

### 시행착오
- 새 테스트 두 개가 "화면 1개"에서 멈췄다. 화면 변화 감시(MutationObserver)는 마이크로태스크라서, 가짜 타이머로 시간을 먼저 돌리면 아직 변화를 못 본 상태였다. 코드 문제가 아니라 테스트 순서 문제여서, 테스트 도우미 `settle`이 마이크로태스크를 먼저 비우고 시간을 돌리게 고쳤다. 실제 브라우저에서는 감시가 먼저 돈다.

### 면접 포인트
- **"AI가 존재하지 않는 경로를 만들면?"** → 경로는 AI가 아니라 수집한 연결로만 만든다. 서버는 연결의 버튼이 그 화면에 정말 있는지도 확인한다.
- **"수집은 누가 하나?"** → 관리자가 앱을 한 번 둘러보면 된다. 화면 구조와 연결이 같이 모인다. 은행에서 쓴다면 테스트 자동화가 앱을 둘러보며 같은 일을 할 수 있다.

### 내린 결정
- 서버 연결 형식은 `ScreenTransition(from, elementRef, to)` 하나로 저장과 응답에 함께 쓴다(계획의 `ScreenTransitionRecord`와 이름만 다름).
- 화면 한도 60. 대가는 한 번에 보내는 양이 조금 늘어나는 것뿐이다.

---

## 30. [계획 4] 수집한 지도에서 최단 경로 계산 (Task 4)

### 무엇을 했나
- `nav/RouteFinder`: Task 3에서 모은 연결(앱 지도)로 시작 화면에서 목적지 화면까지의 **최단 경로**를 구한다(너비 우선 탐색).
  - **장소 = 화면 제목 + 팝업 여부.** 광고만 바뀐 홈 두 장은 같은 장소다. 그래서 두 번째 홈에서 수집한 연결도 홈의 길로 쓴다.
  - 시작은 팝업이 아닌 첫 화면이다. 팝업은 경로에 넣지 않는다(뜨면 네비게이터가 그때 닫기를 안내).
  - 같은 길이의 길이 여럿이면 먼저 수집한 연결로 만든 길을 고른다. 같은 지도면 언제나 같은 경로가 나온다.
  - 길이 없거나 모르는 제목이면 빈 결과를 돌려준다. 순환 링크(화면끼리 서로 가리킴)가 있어도 끝난다.
- `Destinations`: 목적지 4개(키, 버튼 문구, AI에게 줄 설명). 프론트 `DESTINATIONS`와 키와 순서가 같은지 테스트한다.
- `NavStep(screen, elementRef)`, `NavRoute(destination, targetScreen, steps, confidence)`: 프론트 형식과 같은 이름이다.

### 면접 포인트
- **"AI가 할 일과 코드가 할 일을 어떻게 나눴나?"** → 지도에서 길 찾기는 정답이 하나인 계산이라 코드가 한다. AI는 "이 앱에서 '잔액 보기'가 어느 화면인가"처럼 뜻을 읽어야 하는 부분만 맡는다(다음 작업). 그래서 AI가 틀려도 **없는 길**은 나오지 않는다.
- **"결과가 매번 같나?"** → 같은 길이일 때 고르는 규칙(먼저 수집한 연결)이 정해져 있어서, 같은 지도로는 늘 같은 경로가 나온다. 승인한 경로가 다시 만들 때 바뀌지 않는다.

### 내린 결정
- 계획은 '빈 메뉴 화면'도 경로에서 빼라고 했지만, 앱마다 다른 제목을 코드에 박아야 해서 넣지 않았다. 빈 화면에서 나가는 길은 ←(온 곳)뿐이라 최단 경로에 들어갈 수 없다. 팝업만 뺀다.

---

## 31. [계획 4] AI 목적지 고르기 + 경로 연결표 초안·승인 (Task 5)

### 무엇을 했나
- **AI는 "뜻"만 맡는다.** `DestinationAi.findDestinations(화면 목록)`이 목적지 4개(돈 보내기, 잔액, 거래내역, 공과금)마다 "그 일을 하는 화면의 제목"만 고른다. 한 번의 요청으로 4개를 모두 답한다.
  - 프롬프트 `NavPrompt`(버전 `nav-v1`): 제목은 목록에 있는 글자 그대로만 쓰고, 없으면 빼며 지어내지 않는다.
  - AI가 보는 것: 제목, 요소의 역할과 이름. 팝업, 공용 빈 화면, 같은 제목의 두 번째 사본, 안내 키는 빼고, 숫자 3개 이상은 `#`로 가린다.
- **경로는 코드가 만든다.** 고른 제목까지의 길은 Task 4의 `RouteFinder`가 수집한 지도에서 찾는다. 서버는 이렇게 검증한다.
  - AI가 고르지 않은 목적지 → "AI가 화면을 고르지 못함"
  - 수집한 화면에 없는 제목 → "수집한 화면에 없는 제목"
  - 지도에 길이 없음 → "지도에 길이 없음"
  - 하나라도 빠지면 저장하지 않고 422로 빠진 목록만 돌려준다. 확신도는 0~1로 자른다.
- **캐시와 감사 기록**: 기존 `ai_decision` 표를 같이 쓴다(`scenario_id = "find-menu"`). 키는 보이는 화면 전체(제목과 정렬한 ref)의 SHA-256이다. 같은 앱 구조, 모델, 프롬프트면 AI를 다시 부르지 않는다.
- **저장과 승인**: `V5__nav_mapping.sql`의 `nav_mapping` 표. 초안(DRAFT)이 승인되면 같은 앱의 이전 승인본은 RETIRED가 된다(앱 단위 잠금으로 동시 승인을 막는 것은 기존 연결표와 같은 방식).
  - `POST /api/apps/{appId}/nav-mappings`(관리자): 201 초안 / 422 빠진 목적지 / 503 AI 불가 / 409 수집 화면 없음
  - `GET /api/apps/{appId}/nav-mappings?status=DRAFT`(관리자): 최신순
  - `POST /api/nav-mappings/{id}/approve`(관리자)
  - `GET /api/apps/{appId}/nav-mapping`(공개): 승인본만, 없으면 404
- **리팩터링**: OpenRouter HTTP 부분을 `OpenRouterClient`로 뺐다. 기존 화면 연결 AI와 새 목적지 AI가 같은 클라이언트를 쓴다. 기존 테스트는 고치지 않고 그대로 통과한다(동작 변화 없음).

### 면접 포인트
- **"AI 환각을 어떻게 막았나?"** → AI 답은 세 번 걸러진다: ① 수집한 화면 제목 중 하나여야 하고, ② 실제로 누른 연결로 그 화면까지 갈 수 있어야 하며, ③ 사람이 승인해야 어르신에게 보인다. AI가 틀리면 "빠진 목적지"로 드러나고, 틀린 길이 저장되지는 않는다.
- **"비용은?"** → 앱 하나에 요청 한 번이다(화면마다 부르던 이체 연결표와 다름). 같은 구조면 캐시로 0번이다.

### 내린 결정
- 수집 화면이 없으면 계획의 400 대신 **409**로 답한다. 기존 AI 연결표 API와 같게 해서 관리자 화면이 같은 문구를 쓸 수 있다.
- 공용 빈 화면은 제목(`연습용 앱이라 비어 있어요`)으로 알아본다. 이 프로젝트의 가상 앱 규칙이다.
- 같은 목적지를 AI가 두 번 답하면 확신도가 높은 쪽을 쓴다.
- 목적지 답은 `ai_decision.mapping_id`에 연결하지 않는다. 그 열은 이체 연결표(app_mapping)를 가리키므로, 섞으면 감사 기록이 헷갈린다.

---

## 32. [계획 4] 할 일 고르기 — 큰 버튼 + 말하기 (Task 6)

### 무엇을 했나
- **`/find` "무엇을 하고 싶으세요?"** 화면(`DestinationPicker`): 큰 버튼 4개(💸 돈 보내기, 💰 잔액 보기, 📄 거래내역 보기, 🧾 공과금 내기). 버튼은 누르면 바로 간다. 홈에 "앱에서 메뉴 찾기 연습" 버튼을 추가했다.
- **말하기**(`useSpeech`): 브라우저 내장 음성 인식(`ko-KR`, 한 문장)을 쓴다. 지원하지 않는 브라우저에서는 🎤 버튼을 아예 숨긴다. 마이크 옆에 "말한 내용은 음성 인식을 위해 브라우저 회사 서버로 보내져요. 저장하지 않아요."를 알린다.
- **말을 읽는 순서**
  1. 키워드 사전(`matchDestination`): 띄어쓰기를 빼고 비교한다("남은 돈" = "남은돈"). 하나만 걸리면 바로 확인 단계로 간다.
  2. 아무것도 안 걸리거나 둘 이상 걸리면 서버 AI에 묻는다(`POST /api/destinations/classify`).
  3. 어느 쪽이든 "잔액 보기를 하실 건가요? [예] [아니요]"로 확인한다.
  - AI도 모르거나 쓸 수 없거나 음성 인식이 실패하면 "잘 못 알아들었어요. 아래 버튼에서 골라 주세요."를 보여 준다. 어떤 실패도 막다른 길이 되지 않는다.
- **분류 API**(공개)
  - 1~100자만 받는다. 숫자 3개 이상은 가린 뒤 AI에 보내고, 문장은 로그에도 DB에도 남기지 않는다.
  - `RateLimiter`: IP당 분당 5회, 전체 하루 200회. 넘으면 429 `{destination: null}`.
  - AI를 쓸 수 없으면 200 `{destination: null}`. AI가 목록에 없는 키를 말해도 null이다.
  - AI는 `transfer|balance|history|bills|none` 중 하나만 고르게 했다(JSON 스키마 enum).

### 면접 포인트
- **"공개 AI 엔드포인트는 남용될 텐데?"** → 문장 길이 제한, IP당 분당 5회, 전체 하루 200회로 비용 상한을 코드로 걸었다. 넘으면 버튼으로 돌아갈 뿐 서비스가 멈추지 않는다.
- **"어르신이 기다리는 시간은?"** → 무료 AI는 10~20초 걸려서 마지막 수단으로만 쓴다. 대부분의 말은 키워드 사전에서 바로 끝난다.
- **"개인정보는?"** → 말한 문장은 화면 안에서만 쓰고 저장하지 않는다. 서버로 갈 때도 숫자(계좌번호 등)는 가린다. 음성이 브라우저 회사 서버로 간다는 사실은 숨기지 않고 알린다.

### 내린 결정
- `useSpeech`는 결과를 돌려주는 것에 더해 `onResult`/`onError` 콜백을 받는다. 결과를 effect로 지켜보다 상태를 바꾸는 방식을 피하려는 것이다(React 규칙).
- 나중에 온 AI 답이 이전 말에 대한 것이면 버린다(마지막 말만 유효).
- 고른 방법(button/keyword/ai)은 `/find/{목적지}?by=…`로 넘긴다. Task 8 측정에서 쓴다.
- IP는 `X-Forwarded-For`의 첫 값을 쓴다(Render 프록시 뒤라서). 위조로 IP당 제한을 피해도 하루 전체 상한은 그대로다.

---

## 33. [계획 4] 길 안내 화면 — 한 단계씩, 길을 잃어도 돌아오게 (Task 7)

### 무엇을 했나
- **`/find/{목적지}`**: 서버가 깨어나기를 기다린 뒤(`BackendGate`) 늘봄뱅크의 승인된 경로 연결표를 불러와 그 목적지로 안내한다. 승인본이 없거나 그 목적지 경로가 없으면 "아직 길 안내가 준비되지 않았어요"와 함께 앱만 보여 준다. 위쪽 띠에 "🧾 공과금 내기 찾아가기"와 [그만하기]가 있다.
- **`NavigatorProvider`**: 안에 있는 앱이 무엇이든 동작한다.
  - 화면이 600ms 멈추면 그 화면을 읽어(제목, 팝업 여부, 요소 ref) Task 1의 네비게이터에 넘긴다.
  - 문서 캡처 단계에서 클릭을 듣고 탭 수를 센다. **탭은 절대 막지 않는다.** 이체 연습의 가이드와 다른 점이다. 길을 잘못 들어 보고 돌아오는 것도 연습이다.
- **`NavigatorOverlay`**: 가리킬 요소에 노란 테두리를 두르고 말풍선(22px)으로 설명한다. 팝업이나 길 밖이면 호박색으로 바꾼다. 앱을 덮는 판이 없고 말풍선도 탭을 통과시킨다(`pointer-events-none`).
- **`ArrivedCard`**: "찾았어요! 여기가 입출금내역 화면이에요." + "다음엔 '조회' → '입출금내역' 순서로 누르면 돼요." + [다른 것 찾아보기] [처음으로]. 돈 보내기에서는 [이체 연습하기]로 기존 연습장(`/practice`)을 잇는다. 스펙 §9의 확장 지점이다.
- **리팩터링**: 이체 가이드의 `useTargetBox`를 `guide/useTargetBox.ts`로 옮기고, 요소를 찾는 함수를 바꿔 끼울 수 있게 했다(기본값은 기존 guide key). 네비게이터는 locator의 `locate(ref)`로 찾는다. 기존 가이드 테스트 67개는 그대로 통과한다.

### 테스트로 확인한 흐름 (실제 늘봄뱅크 위에서)
- 시작하면 팝업의 '닫기'를 가리키고, 닫으면 '이체'를 가리킨다.
- '상품' 탭(길 밖, ← 없음)을 누르면 앱이 그대로 반응하고, 말풍선이 아래 '홈'을 가리킨다.
- 빈 메뉴('환전')에 들어가면 '←'를 가리키고, 돌아오면 다시 길 위로 안내한다.
- 이벤트 순서: started → popup_closed → off_path(화면 제목) → recovered → arrived(탭 수 4).
- 2단계 경로(거래내역)도 끝까지 따라간다.

### 시행착오
- React 린트(`react-hooks/refs`, `immutability`)가 콜백을 ref나 상태 객체에 넣는 두 방법을 모두 막았다. 네비게이터와 함께 `connect()` 메서드를 가진 작은 연결 객체를 만들고, effect에서 `connect({emit, onArrive})`로 최신 콜백을 넘기게 해서 해결했다.

### 내린 결정
- 측정 이벤트는 아직 서버로 보내지 않고 `emit` 콜백까지만 연결했다. 서버의 이벤트 종류와 `detail` 열은 Task 8에서 함께 추가한다(지금 보내면 서버가 모르는 종류라서 거절한다).
- 페이지 테스트는 `app/find/[destination]` 대신 `nav/FindRoute.test.tsx`에 두었다. 페이지는 `BackendGate`로 감싸기만 한다.

---

## 34. [계획 4] 메뉴 찾기 측정 — 이벤트 + 측정 화면 (Task 8)

### 무엇을 했나
- **이벤트 종류 6개**: `nav_started`, `nav_off_path`, `nav_recovered`, `nav_popup_closed`, `nav_arrived`, `nav_abandoned`. 이체 연습과 같은 `guide_event` 표에 `scenario_id = "find-menu"`, `intent_key = 목적지`로 쌓는다.
- **`V6__event_detail.sql`**: `guide_event.detail VARCHAR(40)`. 서버가 종류마다 허용하는 값을 엄격하게 검사한다.
  - `nav_started`: `button|keyword|ai`만(어떻게 골랐나)
  - `nav_off_path`: 들어간 화면 제목. 40자 이하, 숫자 3개 이상 금지
  - `nav_arrived`: 탭 수(1~3자리 숫자)
  - 다른 종류는 detail이 있으면 거절한다. 모르는 필드를 거절하는 기존 원칙에 맞춰, 자유 글이 몰래 쌓일 틈을 없앴다.
- **프론트 연결**: `FindRoute`가 시도마다 run을 만든다. 네비게이터 이벤트에 detail을 서버 규칙대로 다듬어 싣는다(숫자는 `#`, 40자 자름, 탭 수는 999 상한). 도착 전에 창을 닫거나 다른 곳으로 가면 `nav_abandoned`를 남기고 남은 이벤트를 보낸다.
- **`GET /api/metrics/navigation?appId=neulbom-bank`**(관리자): 목적지별로 시작, 도착, 길 잃음(시작 1회당 길 밖 진입 수), 되돌아옴(길을 잃은 회차 중 돌아온 비율), 걸린 시간·누른 횟수(도착한 회차의 중앙값), 고른 방법(버튼/말/AI).
- **측정 화면**: 기존 "연습 지표" 아래에 "메뉴 찾기" 표를 추가했다. 아무도 시작하지 않은 칸은 `-`로 보인다.

### 면접 포인트
- **"무엇을 재나?"** → "찾았나"(도착률)만이 아니라 "얼마나 헤맸고, 헤맨 뒤 돌아왔나"(길 잃음, 되돌아옴)를 잰다. 스펙의 목표는 길을 잃어도 돌아오는 경험이다. 또 버튼과 말하기 중 어느 쪽이 쓰이는지 보고 음성 기능의 값어치를 판단한다.
- **"평균이 아니라 중앙값인 이유?"** → 한 명이 창을 열어 두고 10분 자리를 비우면 평균이 크게 흔들린다. 시간과 누른 횟수는 중앙값으로 본다.

### 내린 결정
- 메뉴 찾기 run의 `mode`는 항상 `guide`다(탭을 막지 않는 안내 하나뿐이다).
- 지표 응답은 목적지 4개짜리 배열이다(버튼 순서). 아무도 안 해 본 목적지도 0으로 나온다.
- 전체 테스트를 다른 검사와 동시에 돌리면, 늘봄뱅크의 "빈 메뉴 19개 모두 들어갔다 나오기" 테스트가 기본 5초를 넘겼다(혼자 돌리면 통과). 실제 사용자 이벤트로 19번 오가는 테스트라 제한을 20초로 늘렸다.

---

## 35. [계획 4] 관리 화면 "경로 연결표" 탭 — 생성·초안 목록·승인 (Task 9)

### 무엇을 했나
- `/admin/mappings`에 탭 [이체 연결표 | 경로 연결표]를 두었다. 이체 쪽은 그대로이고, 경로 쪽이 새로 생겼다(`RouteReview`).
- **경로 연결표 탭**
  - 늘봄뱅크의 "수집한 화면 N개 · 연결 M개"를 보여 준다. 수집이 없으면 수집 화면으로 가는 링크를 준다.
  - [AI 경로 만들기]를 누르면 결과 표가 나온다: 목적지, 목적지 화면, 경로("홈 › 전체메뉴 › 입출금내역"), 누를 것('전체메뉴' → '입출금내역'), 확신도, AI가 고른 이유. **확신도 70% 미만은 "확신 낮음"**으로 표시하고 줄 색을 바꾼다.
  - 빠진 목적지가 있으면 "빠진 목적지가 있어서 초안을 만들지 않았어요." 아래에 "잔액 보기: 수집한 화면에 없는 제목"처럼 이유를 보여 주고, 승인 버튼은 없다.
  - **승인 전 초안 목록**은 서버에서 읽으므로 새로 고쳐도 남는다(이체 연결표에서는 결과를 놓치면 다시 만들어야 했던 점을 고쳤다). 초안마다 [승인하기]가 있다.
  - 503은 "지금은 AI를 쓸 수 없어요", 409는 "화면을 먼저 수집해 주세요".
- **서버**: 경로에 AI가 그 화면을 고른 이유(`reason`)를 함께 저장한다. 검토하는 사람이 이유를 읽고 판단하게 하려는 것이다.

### 면접 포인트
- **"사람의 승인은 형식 아닌가?"** → 승인 화면에서 판단할 근거(경로 전체, 확신도, 이유, 낮은 확신 표시)를 한눈에 보여 준다. 빠진 것이 있으면 아예 승인할 수 없다. AI는 초안만 만들고, 어르신에게 보이는 것은 사람이 승인한 것뿐이다.

### 내린 결정
- 앱은 늘봄뱅크 하나라서 고르기 버튼도 하나만 둔다(나중에 앱이 늘면 목록만 늘리면 된다).
- 숫자 뒤 조사를 피하려고 "#5 초안을 승인했어요"처럼 쓴다.

---

## 36. [계획 4] 로컬에서 끝까지 점검하고 고친 것 (Task 10 전)

### 무엇을 했나
- 로컬 PostgreSQL(Docker)에 서버를 띄워 V4~V6 이관이 실제 DB에서 도는 것을 확인했다(테스트는 H2라서 따로 확인이 필요했다).
- 사람이 만든 경로를 승인 상태로 넣고, 브라우저에서 `/find` → "공과금 내기"를 끝까지 따라갔다.
  - 시작하자마자 뜨는 광고 팝업의 ✕를 가리키고 "광고예요. X나 '닫기'를 누르면 사라져요."라고 알려 준다.
  - ≡를 가리키며 "≡ 모양은 '전체 메뉴'예요"라는 단서를 준다.
  - 일부러 '상품' 탭으로 빠지면, 누르는 것은 막지 않고 홈 탭을 가리키며 돌아오는 길을 알려 준다.
  - 전체메뉴 → 지로/공과금에서 "찾았어요!" 카드와 다음에 누를 순서를 보여 준다.
  - 저장된 이벤트: `nav_started(button) → nav_popup_closed → nav_off_path(상품) → nav_recovered → nav_arrived(5)`. 누른 횟수 5번이 실제와 맞다.

### 고친 것
- **목적지가 화면 아래에 있을 때**: 긴 전체메뉴에서 '지로/공과금'이 화면 밖에 있어 고리가 반쯤 잘려 보였다. 가리키는 대상이 바뀌면 그 요소를 화면 안으로 부드럽게 스크롤한다(이미 보이면 움직이지 않는다). 테스트를 먼저 써서 실패를 보고 고쳤다.
- **Next.js 경고**: `/find/[destination]`이 요청 값(params, searchParams)을 Suspense 밖에서 읽어 미리 그리기를 막는다는 경고가 났다. 읽는 부분을 Suspense 안으로 옮기고 "화면을 준비하고 있어요…"를 대신 보여 준다.

### 면접 포인트
- **"테스트가 다 통과했는데 왜 직접 돌려 봤나?"** → 테스트는 jsdom이라 화면 크기와 스크롤이 없다. 어르신은 화면 밖 메뉴를 스스로 찾지 못하므로, 실제 브라우저에서만 보이는 문제를 찾으려고 끝까지 따라가 봤다.

---

## 37. [계획 4] 전체 리뷰에서 나온 문제 고치기 (Task 10)

브랜치 전체를 새 눈으로 리뷰받았다. 리뷰어는 코드를 읽는 데 그치지 않고 빌드한 화면을 헤드리스 크롬으로 직접 움직여 봤고, jsdom 테스트로는 보이지 않는 문제를 찾았다. 문제마다 실패하는 테스트를 먼저 쓰고 고쳤다.

### 고친 것
- **(심각) 안내가 숨겨진 페이지를 읽었다.** Next.js는 최근 본 페이지 세 개를 `display:none`으로 숨긴 채 남겨 둔다. 안내는 `hidden` 속성만 확인해서, 뒤로 간 페이지의 광고 팝업을 계속 "열려 있다"고 보고 닫기만 가리키며 멈췄다. 이제 실제로 화면에 보이는 요소만 다룬다. 화면 수집도 같은 함수를 쓰므로 함께 고쳐졌다(숨은 관리자 화면의 버튼이 AI로 가지 않는다).
- **(심각) 같은 목적지를 다시 고르면 지난 시도가 이어졌다.** 다 찾은 뒤 같은 메뉴를 다시 고르면 곧바로 "찾았어요!"가 떴고, 측정에는 시작 기록이 남지 않았다. 새로 이동할 때마다 바뀌는 `bfcacheId`를 키로 써서, 새 이동이면 처음부터, 뒤로/앞으로면 그대로 두게 했다.
- **(중요) 따라갈 수 없는 경로가 만들어질 수 있었다.**
  - '뒤로 가기'는 어디서 왔는지에 따라 가는 곳이 달라서 경로에 쓰지 않는다.
  - 같은 이름의 화면을 수집할 때마다 늘 보였던 버튼만 경로에 쓴다. 검색 결과처럼 글자를 쳐야 나오는 버튼은 빠진다.
- **(중요) 빠르게 두 번 누르면 수집 전체가 거부됐다.** 화면이 기록되기 전(0.6초 안)에 누른 버튼은 엉뚱한 화면의 링크가 되어 서버가 업로드 전체를 거절했다. 누른 버튼이 기록된 화면에 없으면 그 링크만 버린다.
- **(중요) "되돌아옴"이 적게 세졌다.** 길에서 벗어났다가 목적지로 바로 가거나, 중간에 팝업을 거쳐 돌아오면 세지 않았다. "길을 잃은 상태"를 따로 기억해서 경로에 다시 오르거나 도착하면 센다.

### 나중으로 미룬 것 (작은 문제)
- 팝업 위에 팝업이 겹치면 아래 팝업의 닫기를 가리킬 수 있다(지금 앱에는 팝업이 하나뿐이다).
- 분류 API의 IP 제한이 `X-Forwarded-For` 첫 값을 믿는다. 버튼과 키워드는 늘 쓸 수 있다.
- 음성 분류 요청에 클라이언트 쪽 시간 제한이 없다.
- 목적지가 빠진 AI 답도 캐시되어, 다시 수집하기 전에는 같은 결과가 나온다.

### 면접 포인트
- **"테스트가 다 통과했는데 왜 이런 문제가 남았나?"** → 테스트 환경(jsdom)은 페이지를 하나씩만 그려서, 프레임워크가 숨겨 둔 이전 페이지를 재현하지 못한다. 그래서 마지막에 실제 브라우저로 끝까지 돌려 보는 리뷰를 따로 두었고, 거기서 찾은 문제는 같은 상황을 테스트로 만든 뒤 고쳤다.

---

## 38. [계획 4] 배포 빌드가 429로 실패한 것 (Task 10)

### 무엇이 일어났나
- 계획 4를 main에 병합한 뒤 Render 배포가 계속 실패했다. 로컬에서는 git에 있는 내용만으로 캐시 없이 빌드해도 성공했다.
- Render 로그를 보니 원인은 코드가 아니었다. 라이브러리를 받는 단계에서 Maven Central이 **429 Too Many Requests**로 거절했다. Render 빌드 서버들은 IP를 나눠 쓰기 때문에, 다른 사용자들의 요청까지 합쳐져 한도에 걸린다.
- 실패한 배포는 서비스에 영향을 주지 않았다. Render는 새 버전이 뜨기 전까지 이전 버전을 그대로 띄워 둔다.

### 고친 것
- Gradle이 라이브러리와 플러그인을 **Google이 운영하는 Maven Central 미러**에서 먼저 받고, 없을 때만 원래 저장소로 가게 했다(`settings.gradle`, `build.gradle`). 코드는 바뀌지 않는다.

### 면접 포인트
- **"배포가 실패하면 어떻게 원인을 찾나?"** → 먼저 "내 코드인가, 환경인가"를 나눈다. git에 있는 내용만으로 로컬에서 깨끗하게 빌드해서 코드는 문제없음을 확인했고, 그다음 배포 로그에서 외부 저장소의 429를 찾았다. 한 저장소에만 기대는 구조가 단일 장애점이라 미러를 앞에 두었다.

---

## 다음 작업 (예정)

| 작업 | 내용 |
|---|---|
| 계획 2 Task 11 | 결제 후 Claude로 다시 측정해 무료 모델과 비교 (사용자가 마지막에 요청) |
| 이후 | 승인 전 초안 목록 API, 두 번째 시나리오(입금 확인), AI 자연어 도움. 리뷰 M3 · M7, 개발·실제 데이터 분리 |
