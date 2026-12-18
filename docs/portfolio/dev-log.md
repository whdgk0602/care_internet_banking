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

## 다음 작업 (예정)

| 작업 | 내용 |
|---|---|
| 5 | 가이드 엔진 로직: 단계 진행, 잘못 누름, 혼자 해보기, 이벤트 큐 |
| 6 | 가이드 모듈 UI: 앱에 끼우면 동작하는 코치마크 |
| 7 | 연습은행 화면 |
| 8 | 전체 흐름 연결: 초대 링크, 가이드 → 혼자 해보기, 마지막 질문 |
| 9 | 지표 화면 |
