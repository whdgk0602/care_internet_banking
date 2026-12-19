# 계획 2: AI 자동 연결표 — 식별자 없는 앱 2개 · 화면 수집 · AI 연결표 · 승인 · 시연

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 가이드 모듈을 `data-guide-key`가 하나도 없는 가상 은행 앱에 붙이고, 모듈이 읽은 화면 구조로 AI가 연결표 초안을 만들고, 사람이 승인하면 같은 "용돈 보내기" 시나리오가 그 앱에서 바로 돌아가게 한다.

**Architecture:** 프론트 가이드 엔진에 **의미 기반 위치 지정자**(`@역할:이름`, 예 `@button:보내기`)를 더해, 식별자 없는 요소도 가리킬 수 있게 한다. 관리자가 앱을 "수집 모드"로 한 번 훑으면 모듈이 화면마다 구조(역할·이름만, 숫자 지움)를 찍어 백엔드에 저장한다. 백엔드는 화면마다 AI에 "이 화면에서 각 할 일에 해당하는 요소는?"을 구조화된 응답으로 묻고(화면 단위 캐시 + 감사 기록), 결과를 앱 순서대로 조립해 기존 검증기를 통과한 것만 초안으로 만든다. 승인은 기존 승인 흐름을 그대로 쓴다. 돈이 오가는 단계는 확신도가 기준 미만이면 가이드 대신 "가족이나 상담원에게 물어보세요"를 띄운다.

**Tech Stack:** 계획 1과 같음 + AI 제공자 두 갈래: 개발·1차 시연은 OpenRouter 무료 모델(Spring `RestClient`, OpenAI 호환 채팅 API, JSON 스키마 응답), 결제 후 최종 측정은 Claude(`com.anthropic:anthropic-java:3.24.0`, 모델 `claude-opus-5-5`). 둘 다 `MappingAi` 인터페이스 뒤에 있고 `app.ai.provider`로 고른다.

**Spec:** `docs/planning/specs/2026-12-18-senior-banking-guide-design.md` (5.2 연결표, 5.3 AI 활용, 5.5 공용 모듈 시연)

**앱 세 개 (내 판단, 사용자 확인 필요):**

| 앱 | appId | 연결표 | 역할 |
|---|---|---|---|
| ① 연습은행 (기존) | `practice-bank` | 수동 (이미 승인됨) | 기준선. AI가 이 앱을 매핑한 결과를 수동 연결표와 비교해 **정확도** 측정 |
| ② 도토리뱅크 (가상) | `dotori-bank` | AI | 프롬프트 조정에 쓰는 앱. 금액 먼저 → 받는 분 |
| ③ 바다은행 (가상) | `bada-bank` | AI | **처음 보는 앱**. 마지막 작업 전까지 AI에 한 번도 보여주지 않음. 은행·계좌·금액을 한 화면에서 |

스펙은 새 앱 3개를 말하지만, 연습은행이 이미 수동 연결표를 가진 기준선이라 ①로 쓰고 새 앱은 2개만 만든다 (계획 1 dev-log의 "다음 작업" 표와 같음).

## Global Constraints

- 계획 1의 Global Constraints 전부 유지 (가상 은행만, `연습용 · 진짜 돈이 아니에요` 상단 고정, 개인정보 미수집, 익명 측정, 본문 20px·버튼 56px 이상, 관리 API는 `@AdminOnly` + `X-Admin-Token`).
- 새 가상 은행 이름: `도토리뱅크`, `바다은행`. 화면에 `(가상)` 표기. 실존 은행 색·배치 흉내 금지. 받는 은행 목록은 계획 1과 같음.
- ②③ 앱 코드에는 `data-guide-key`를 **쓰지 않는다**. 값 노출 규약(`input.value` 또는 `data-guide-value`)과 접근성 이름(`aria-label`, 버튼 글자)만 쓴다.
- AI에 보내는 화면 구조에는 **입력값·잔액·계좌번호가 없다**: 숫자 3개 이상이 이어진 글자(`,` `-` `.` 포함)는 프론트에서 `#`로 바꾸고, 백엔드는 남아 있으면 400으로 거절한다. `guideKey`(앱 자체 식별자)는 정확도 채점용으로 저장만 하고 AI에는 보내지 않는다.
- AI는 가리키기만 한다. 버튼을 대신 누르는 코드는 없다. AI 연결표는 관리자가 승인해야만 쓰인다.
- 돈이 오가는 할 일(`moneyCritical: true`)은 AI 확신도가 **0.9 미만**이면 가이드하지 않고 `이 단계는 안내가 확실하지 않아요. 가족이나 상담원에게 물어보세요.`를 띄운다. 기준값은 프론트 `MONEY_CONFIDENCE_MIN`과 백엔드 `AiMappingService.MONEY_CONFIDENCE_MIN` 두 곳에 같은 값.
- AI 제공자 (사용자 결정): 먼저 OpenRouter 무료 모델로 서비스 전체를 완성하고(Task 8·10), 사용자가 결제한 뒤 Claude로 바꿔 포트폴리오용 숫자를 다시 잰다(Task 11). 설정 `app.ai.provider` = `openrouter`(기본) | `claude`. 프롬프트는 두 제공자가 같은 `MappingPrompt`를 쓴다. 프롬프트 버전 문자열 `v1`부터.
- Claude: 모델 `claude-opus-5-5`, 노력 수준 `HIGH` 명시, 서버 쪽 대체 모델(`fallbacks: default`) 사용.
- API 키는 환경변수로만 (`OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, Claude는 `ANTHROPIC_API_KEY` 또는 `ant auth login`). 코드·설정 파일·GitHub에 키를 쓰지 않는다.
- 실제 AI 호출은 자동 테스트에서 하지 않는다. 실제 호출은 `liveTest` Gradle 작업과 Task 10·11에서만, **사용자 승인 후** 실행한다 (Claude는 돈이 들고, 무료 모델도 한도가 있다).
- ③ `bada-bank`은 Task 10 전까지 어떤 AI에도 보내지 않는다. Claude에는 Task 11 전까지 보내지 않는다 (제공자마다 처음 보는 앱 증명).
- 매 작업 끝에 `docs/portfolio/dev-log.md`에 섹션과 표 행을 추가하고 같은 커밋에 넣는다. 커밋에 Claude 서명 금지.

## Review Focus

1. **AI가 화면에 없는 요소나 없는 할 일을 답함** → 그 답은 버려지고, 빠진 할 일이 있으면 초안을 만들지 않고 422로 무엇이 빠졌는지 보여준다. → Task 7 테스트.
2. **AI가 응답하지 않음·거절·인증 정보 없음·JSON 형식이 틀림·무료 한도 초과(429)** → 관리자 화면에 "지금은 AI를 쓸 수 없어요"(503), 이미 승인된 연결표와 앱은 그대로 동작. 승인된 연결표가 없는 앱은 가이드 없이 앱만 뜬다. → Task 7, Task 3 테스트.
3. **같은 이름의 버튼이 한 화면에 둘**(예: `다음` 두 개) → 위치 지정자가 `#2`로 구분하고, 수집과 실행에서 같은 요소를 가리킨다. → Task 1 테스트.
4. **수집 중 숫자가 화면에 보임**(잔액, 연습 카드 계좌번호, 입력 중인 금액) → 보내는 구조에 숫자 열이 없다. → Task 1, Task 5 테스트.
5. **같은 화면을 다시 수집하거나 AI를 다시 돌림** → 화면 지문(hash)이 같으면 AI를 다시 부르지 않고 캐시를 쓴다. → Task 7 테스트.

---

## 파일 구조

```
backend/src/main/java/com/firststep/
├─ screen/{SnapshotElement,ScreenSnapshot,AppScreen,AppScreenRepository,ScreenService,ScreenController}.java
├─ ai/{MappingAi,ScreenForAi,AiScreenAnswer,AiPlacement,AiUnavailableException,
│      AiDecision,AiDecisionRepository,AiMappingService,AiMappingController,
│      MappingPrompt,AiAnswerParser,OpenRouterMappingAi,ClaudeMappingAi(Task 11)}.java
└─ mapping/{MappingStep (confidence 추가), MappingValidator, MappingService (approve 잠금), AppMappingRepository}
backend/src/main/resources/db/migration/V2__ai_mapping.sql

frontend/src/
├─ guide/{locator.ts, guideContext.ts(수정), types.ts(수정), resolveSteps.ts(수정), guideMachine.ts(수정), Coachmark.tsx(수정)}
├─ practice/screens/{NumberPad.tsx, PinEntry.tsx}(label 추가)
├─ demo/{DemoHost.tsx, CaptureRecorder.tsx, demoApps.ts}
├─ demo/dotori/{DotoriBank.tsx, screens…}
├─ demo/bada/{BadaBank.tsx, screens…}
├─ admin/{AdminGate.tsx, MappingReview.tsx}
├─ lib/adminApi.ts(추가)
└─ app/{demo/page.tsx, demo/[appId]/page.tsx, admin/mappings/page.tsx}
docs/portfolio/ai-mapping-results.md   # Task 10 (무료 모델), Task 11 (Claude)
```

---

### Task 1: 의미 기반 위치 지정자 + 화면 구조 찍기

**Files:**
- Create: `frontend/src/guide/locator.ts`, `frontend/src/guide/locator.test.ts`
- Modify: `frontend/src/guide/guideContext.ts` (`findGuideElement`), `frontend/src/practice/screens/NumberPad.tsx`, `PinEntry.tsx`, 이 둘을 쓰는 연습은행 화면들

**Interfaces:**
- Produces (`guide/locator.ts`):
  - `type ElementRole = "button" | "link" | "textbox" | "field"`
  - `type SnapshotElement = { ref: string; role: ElementRole; name: string; guideKey?: string }`
  - `type ScreenSnapshot = { title: string; elements: SnapshotElement[] }`
  - `sanitizeText(text: string): string` — 공백 정리, 숫자 3개 이상 열 → `#`, 최대 40자
  - `takeSnapshot(root?: ParentNode): ScreenSnapshot`
  - `locate(ref: string, root?: ParentNode): HTMLElement | null`
- Produces: `findGuideElement(key)` — `@`로 시작하면 `locate`, 아니면 기존 `data-guide-key`
- Produces: `NumberField`/`PinEntry`에 필수 prop `label: string` (`role="group" aria-label={label}`), `guideKey`는 선택

규칙 (테스트가 고정):
- 후보: `button`, `[role=button]`, `a[href]`, `input`, `textarea`, `select`, `[data-guide-value]`. `[data-guide-ui]` 안, `[hidden]`·`[aria-hidden=true]` 안, `[data-guide-value]` 요소의 자손(숫자 패드 버튼)은 제외.
- 역할: button/[role=button] → `button`, a → `link`, input/textarea/select → `textbox`, `[data-guide-value]` → `field`.
- 이름: `aria-label` → `aria-labelledby` 글자 → (입력칸) 연결된 `label`·`placeholder` → `textContent`. 그다음 `sanitizeText`.
- `ref` = `@{role}:{name}`, 같은 ref가 문서 순서로 두 번째부터 `#2`, `#3`.
- `title` = 첫 `h1`, 없으면 첫 `h2`의 `sanitizeText`, 없으면 `""`.
- `guideKey` = 요소의 `data-guide-key` (있을 때만).

- [ ] **Step 1: 실패하는 테스트 작성** (`locator.test.ts`)
  - `sanitizeText("잔액 1,250,000원")` → `"잔액 #원"`; `"321-0123-4567"` → `"#"`; `"1"` → `"1"`; `"2단계"` → `"2단계"`; 50자 글자 → 길이 40.
  - 버튼 `보내기`, `aria-label="받는 분 계좌번호"`의 `data-guide-value` 칸(안에 숫자 버튼 1~9), `<input placeholder="이름">` → `elements`의 ref가 정확히 `["@button:보내기", "@field:받는 분 계좌번호", "@textbox:이름"]` (숫자 버튼 없음).
  - `다음` 버튼 두 개 → `@button:다음`, `@button:다음#2`; `locate("@button:다음#2")`가 두 번째 버튼.
  - `data-guide-ui` 안의 버튼, `hidden` 요소는 빠짐. `data-guide-key="x"` 버튼은 `guideKey: "x"`.
  - 화면에 `잔액 1,250,000원` 글자 버튼과 `data-guide-value="50000"` 칸이 있어도 `JSON.stringify(takeSnapshot())`에 `/\d{3,}/`가 없음 (Review Focus 4).
  - `findGuideElement("@button:보내기")`와 `findGuideElement("send")`(data-guide-key) 둘 다 찾음.
- [ ] **Step 2: 실행해서 실패 확인** — `cd frontend && npx vitest run src/guide/locator.test.ts` → `locator` 모듈 없음으로 FAIL
- [ ] **Step 3: `locator.ts` 구현, `findGuideElement` 분기, `NumberField`/`PinEntry`에 `label` 추가하고 연습은행 호출부에 이름 전달** (`받는 분 계좌번호`, `보낼 금액`, `간편비밀번호`, `이체 비밀번호`)
- [ ] **Step 4: 전체 확인** — `npm test`, `npx tsc --noEmit`, `npx eslint .` 모두 통과 (연습은행 기존 테스트 포함)
- [ ] **Step 5: dev-log 11번 섹션 + 커밋** — `feat(guide): semantic locator and screen snapshot`

---

### Task 2: 확신도 안전장치 + 혼자 해보기 보강 (리뷰 M2)

**Files:**
- Modify: `backend/.../mapping/MappingStep.java` (+`Double confidence`), `MappingValidator.java`; `frontend/src/guide/{types.ts,resolveSteps.ts,guideMachine.ts,GuideProvider.tsx,Coachmark.tsx}`
- Test: `MappingValidatorTest`(또는 기존 매핑 테스트), `resolveSteps.test.ts`, `guideMachine.test.ts`, `GuideProvider.test.tsx`

**Interfaces:**
- Produces: 백엔드 `record MappingStep(String intentKey, String screen, String elementKey, String submitElementKey, Double confidence)` — `confidence`는 null(수동) 또는 0~1, null이면 JSON에서 생략. 기존 4인자 생성 호출부는 `null`을 넘긴다.
- Produces: 프론트 `MappingStep.confidence?: number`, `ResolvedStep.confidence: number | null`, `export const MONEY_CONFIDENCE_MIN = 0.9` (`resolveSteps.ts`), `needsHandoff(step: ResolvedStep): boolean` = `intent.moneyCritical && confidence !== null && confidence < MONEY_CONFIDENCE_MIN`
- Produces: `GuideState.handoff: boolean` (현재 단계가 `needsHandoff`)
- Produces: `ResolvedStep.stage: number` — 시나리오 stage 번호, `resolveSteps`가 채움 (혼자 모드 잘못 누름 판정용)

- [ ] **Step 1: 실패하는 테스트 작성**
  - 검증기: `confidence` 1.2 또는 -0.1 → 오류 `Confidence must be between 0 and 1 for intent: <key>`; null·0.95 → 통과.
  - `resolveSteps`: `confidence` 없는 단계 → `null`; 0.5 → 0.5.
  - 기계: 돈 단계 `confidence: 0.5` → `state().handoff === true`, `highlightKey === null`; 그 단계의 요소를 눌러도 `wrong_tap` 없음, 값이 맞고 제출하면 정상 완료.
  - Provider(가이드 모드): handoff 단계에서 말풍선 글자 `이 단계는 안내가 확실하지 않아요. 가족이나 상담원에게 물어보세요.`, 오버레이 없음, 앱 버튼 클릭이 막히지 않음.
  - M2 기계(혼자 모드): 같은 단계 묶음(stage)의 다른 할 일 요소를 누르거나, 이미 끝난 단계 요소를 다시 눌러도 `wrong_tap` 없음. 묶음 밖 요소는 여전히 `wrong_tap`.
  - M2 말풍선: 값은 맞았지만 제출 버튼이 `disabled`면 `잘 넣었어요!` 대신 원래 안내 문구.
- [ ] **Step 2: 실행해서 실패 확인** — `./gradlew test --tests "*Mapping*"`, `npx vitest run src/guide`
- [ ] **Step 3: 구현** — 기계는 `onTap(key)`에서 현재 단계 앞의 완료 단계 키들과 현재 stage의 키 집합을 비교(`ResolvedStep.stage` 사용). Coachmark는 `state.handoff`이면 대상 위치에 말풍선만, 링·오버레이 없음.
- [ ] **Step 4: 전체 확인** — 프론트 `npm test`·tsc·eslint, 백엔드 `./gradlew test`
- [ ] **Step 5: dev-log 12번 섹션 + 커밋** — `feat(guide): money-step confidence handoff and solo tap fixes`

---

### Task 3: 도토리뱅크 (가상) + 시연 앱 껍데기

**Files:**
- Create: `frontend/src/demo/dotori/DotoriBank.tsx` + 화면 파일들, `frontend/src/demo/demoApps.ts`, `frontend/src/demo/DemoHost.tsx`, `frontend/src/app/demo/[appId]/page.tsx`
- Test: `frontend/src/demo/dotori/DotoriBank.test.tsx`, `frontend/src/demo/DemoHost.test.tsx`

**Interfaces:**
- Consumes: Task 1 `takeSnapshot`, `findGuideElement`; Task 2 상태; 계획 1 `createGuideMachine`, `createEventQueue`, `GuideProvider`, `fetchScenario`, `fetchMapping`, `PracticeBanner`, `PracticeCard`, `NumberField`, `PinEntry`, `practiceValues`
- Produces: `demoApps.ts` — `type DemoAppId = "practice-bank" | "dotori-bank" | "bada-bank"`, `DEMO_APPS: Record<DemoAppId, { name: string; render: () => ReactNode }>`, `isDemoAppId(x: string): x is DemoAppId` (`practice-bank`는 `<PracticeBank recipientName="손주" onFinish={() => {}} />`, `bada-bank` 항목은 Task 4에서 채움)
- Produces: `DemoHost({ appId, capture }: { appId: DemoAppId; capture: boolean })`
- Produces: 라우트 `/demo/[appId]?capture=1` (모르는 appId → `notFound()`), `robots: noindex`

도토리뱅크 화면 순서 (할 일과 1:1, 남는 탭 없음): 안내(본인확인 설명, `시작하기`) → 간편비밀번호 1234 → 홈(아래 탭 `홈`·`이체`·`내역`, 가짜 버튼 `내역`) → **금액**(`보낼 금액`, `다음`) → **받는 분**(계좌번호 칸 위, 은행 고르기 아래, `다음`) → 확인(`보내기`) → 이체 비밀번호 5678 → 완료(`확인`). 따뜻한 갈색·노랑 계열, 둥근 카드, 상단 `도토리뱅크 (가상)`.

`DemoHost` 동작: `capture`면 앱만(가이드 없음, `CaptureRecorder`는 Task 6에서 붙임). 아니면 시나리오·연결표를 불러와 가이드 모드로 감싼다. 연결표 404 또는 불러오기 실패 → 앱은 그대로, 위에 `아직 안내가 준비되지 않았어요` 띠.

- [ ] **Step 1: 실패하는 테스트 작성**
  - `DotoriBank`: user-event로 안내→1234→이체→50000 다음→계좌 32101234567, 새싹은행, 다음→보내기→5678→확인까지 가면 완료 콜백 1회.
  - 렌더된 모든 화면의 DOM에 `[data-guide-key]`가 0개.
  - 각 화면의 `takeSnapshot().elements` ref가 서로 겹치지 않음(중복은 `#2`로만).
  - 손으로 쓴 `@` 연결표(테스트 안 상수)로 `GuideProvider`에 감싸 9단계가 잘못 누름 없이 끝남 (Task 1·2가 식별자 없는 앱에서 동작함을 증명).
  - `DemoHost`: `fetchMapping`이 `ApiError(404)` → 띠 글자 보이고 앱 첫 화면 보임, 오버레이 없음 (Review Focus 2).
- [ ] **Step 2: 실행해서 실패 확인** — `npx vitest run src/demo`
- [ ] **Step 3: 구현**
- [ ] **Step 4: 전체 확인 + 브라우저로 `/demo/dotori-bank` 390px 폭에서 끝까지 눌러 봄**
- [ ] **Step 5: dev-log 13번 섹션 + 커밋** — `feat(demo): dotori-bank virtual app without guide keys`

---

### Task 4: 바다은행 (가상) + 시연 페이지

**Files:**
- Create: `frontend/src/demo/bada/BadaBank.tsx` + 화면 파일들, `frontend/src/app/demo/page.tsx`
- Modify: `frontend/src/demo/demoApps.ts`
- Test: `frontend/src/demo/bada/BadaBank.test.tsx`, `frontend/src/app/demo/page.test.tsx`

**Interfaces:**
- Consumes: Task 3 `DEMO_APPS`, `DemoHost`
- Produces: `DEMO_APPS["bada-bank"]`, 페이지 `/demo`

바다은행 화면 순서: 안내 → 간편비밀번호 1234 → 홈(목록형 메뉴 `돈 보내기`·`통장 보기`·`공과금`) → **보내기 한 화면**: 받는 은행 고르기, 계좌번호 칸(제출 버튼 없음), 금액 칸, 맨 아래 `다음` 하나 → 확인(`이대로 보내기`) → 이체 비밀번호 5678 → 완료(`처음으로`). 파랑·청록 계열, 목록형, 상단 `바다은행 (가상)`. 이 앱으로 테스트할 때 쓰는 손 연결표의 계좌번호 단계에는 `submitElementKey`가 없고 금액 단계의 제출이 `@button:다음`.

`/demo` 페이지: 앱 세 개를 390×780 휴대폰 틀 `iframe`(`/demo/{appId}`)으로 나란히. 앱마다 위에 이름과 연결표 출처(`수동`/`AI`/`없음`)를 `fetchMapping` 결과로 표시. iframe을 쓰는 이유: 가이드는 문서 전체 클릭을 가로채므로 한 문서에 앱 셋을 두면 서로 간섭한다.

- [ ] **Step 1: 실패하는 테스트 작성** — 도토리와 같은 네 가지(끝까지 진행, `data-guide-key` 0개, ref 중복 없음, 손 연결표 9단계). `/demo` 페이지: iframe 3개의 `src`가 `/demo/practice-bank`, `/demo/dotori-bank`, `/demo/bada-bank`; 출처 글자가 `fetchMapping` 가짜 응답대로.
- [ ] **Step 2: 실행해서 실패 확인**
- [ ] **Step 3: 구현**
- [ ] **Step 4: 전체 확인 + 브라우저로 `/demo` 확인 (연습은행만 가이드, 나머지는 `아직 안내가 준비되지 않았어요`)**
- [ ] **Step 5: dev-log 14번 섹션 + 커밋** — `feat(demo): bada-bank and side-by-side demo page`

---

### Task 5: 화면 수집 저장 API (백엔드)

**Files:**
- Create: `backend/src/main/resources/db/migration/V2__ai_mapping.sql`, `backend/.../screen/*`
- Test: `backend/src/test/java/com/firststep/screen/ScreenControllerTest.java`

**Interfaces:**
- Produces: `record SnapshotElement(String ref, String role, String name, String guideKey)`, `record ScreenSnapshot(String title, List<SnapshotElement> elements)`
- Produces: `ScreenService.replace(String appId, List<ScreenSnapshot> screens): int`, `ScreenService.list(String appId): List<AppScreen>` (seq 순), `ScreenService.hashOf(ScreenSnapshot): String` = 정렬한 ref들을 `\n`으로 이은 SHA-256 16진수 (title 제외)
- Produces: `AppScreen` 엔티티 — `getAppId() getSeq() getScreenHash() getTitle() getElements(): List<SnapshotElement> getCapturedAt()`
- Produces: `PUT /api/apps/{appId}/screens` `@AdminOnly` 본문 `{"screens":[ScreenSnapshot…]}` → 200 `{"count":N}` (그 앱의 기존 화면 전부 교체); `GET /api/apps/{appId}/screens` `@AdminOnly` → `{"screens":[{"seq","title","screenHash","elementCount","capturedAt"}]}`

`V2__ai_mapping.sql`:
```sql
CREATE TABLE app_screen (
  id BIGSERIAL PRIMARY KEY,
  app_id VARCHAR(50) NOT NULL,
  seq INT NOT NULL,
  screen_hash CHAR(64) NOT NULL,
  title VARCHAR(40) NOT NULL,
  elements_json TEXT NOT NULL,
  captured_at TIMESTAMP NOT NULL,
  UNIQUE (app_id, seq)
);
CREATE TABLE ai_decision (
  id BIGSERIAL PRIMARY KEY,
  app_id VARCHAR(50) NOT NULL,
  scenario_id VARCHAR(50) NOT NULL,
  screen_hash CHAR(64) NOT NULL,
  model VARCHAR(50) NOT NULL,
  prompt_version VARCHAR(20) NOT NULL,
  input_summary TEXT NOT NULL,
  output_json TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL,
  mapping_id BIGINT
);
CREATE INDEX idx_ai_decision_cache ON ai_decision (screen_hash, scenario_id, prompt_version, model);
ALTER TABLE app_mapping ADD COLUMN approved_by VARCHAR(50);
```

입력 검사 (위반 → 400 `{"errors":[…]}`): 화면 1~30개, 화면당 요소 1~150개, `role`은 `button|link|textbox|field`, `ref`는 `^@(button|link|textbox|field):.{0,40}(#\d+)?$`이고 `@{role}:{name}`로 시작, `title`·`name` 40자 이하, `guideKey` 50자 이하, **title·name·ref에 숫자 3개 이상 열(`\d[\d,.\-]*\d[\d,.\-]*\d`)이 있으면 거절**, appId 1~50자.

- [ ] **Step 1: 실패하는 테스트 작성** — 토큰 없음 401; 정상 2화면 저장 → GET이 seq 0,1 순서·요소 수·hash 64자; 같은 요소를 다른 순서로 보낸 두 화면은 같은 hash; 다시 PUT하면 이전 화면 사라짐; `name: "잔액 1,250,000원"` → 400; 31화면 → 400; 잘못된 role → 400; `ref`가 `name`과 안 맞음 → 400.
- [ ] **Step 2: 실행해서 실패 확인** — `./gradlew test --tests "*ScreenControllerTest"`
- [ ] **Step 3: 구현** (`AppMapping`에 `approvedBy` 필드 추가 — `ddl-auto: validate`가 열을 요구)
- [ ] **Step 4: `./gradlew test` 전체 통과**
- [ ] **Step 5: dev-log 15번 섹션 + 커밋** — `feat(screen): store captured screen structures`

---

### Task 6: 수집 모드 (프론트)

**Files:**
- Create: `frontend/src/demo/CaptureRecorder.tsx`, `CaptureRecorder.test.tsx`
- Modify: `frontend/src/lib/adminApi.ts` (+`putScreens`), `frontend/src/demo/DemoHost.tsx`

**Interfaces:**
- Consumes: Task 1 `takeSnapshot`, `ScreenSnapshot`; Task 5 PUT API; 계획 1 `ApiError`, sessionStorage 키 `firststep.adminToken`
- Produces: `putScreens(appId: string, screens: ScreenSnapshot[], token: string): Promise<{ count: number }>` (401 → `ApiError(401)`)
- Produces: `CaptureRecorder({ appId }: { appId: string })` — `data-guide-ui` 패널

동작: 토큰이 없으면 패널에 `관리자 화면에서 토큰을 먼저 넣어 주세요`와 `/admin/metrics` 링크. 있으면 `document.body` 변화를 600ms 묶어 `takeSnapshot()`, ref 집합이 처음 보는 것이면 목록 끝에 추가. 패널: `수집한 화면 N개`, `보내기`, `다시 수집`. 보내기 성공 → `N개 화면을 보냈어요`; 401 → `토큰을 확인해 주세요`.

- [ ] **Step 1: 실패하는 테스트 작성** (가짜 타이머) — 화면 A 렌더 → 600ms 뒤 1개; 같은 화면 재렌더(숫자만 바뀜) → 그대로 1개; 화면 B → 2개; 보내기 → `putScreens`가 두 스냅숏과 토큰으로 1회 호출, 성공 글자; 토큰 없음 → 안내 글자, 수집 안 함; 패널 자신의 버튼은 스냅숏에 없음.
- [ ] **Step 2: 실행해서 실패 확인**
- [ ] **Step 3: 구현, `DemoHost`의 `capture` 분기에 붙임**
- [ ] **Step 4: 전체 확인 + 브라우저: 개발 서버 둘을 띄우고 `/demo/dotori-bank?capture=1`을 끝까지 눌러 보낸 뒤 `GET /api/apps/dotori-bank/screens`로 8화면 확인**
- [ ] **Step 5: dev-log 16번 섹션 + 커밋** — `feat(demo): capture mode sends screen structures`

---

### Task 7: AI 연결표 조립 · 캐시 · 감사 기록 · 정확도 (가짜 AI로) + 승인 잠금 (리뷰 M6)

**Files:**
- Create: `backend/.../ai/{MappingAi,ScreenForAi,AiScreenAnswer,AiPlacement,AiUnavailableException,AiDecision,AiDecisionRepository,AiMappingService,AiMappingController}.java`
- Modify: `backend/.../mapping/{MappingService.java, AppMappingRepository.java}`
- Test: `backend/src/test/java/com/firststep/ai/AiMappingServiceTest.java`, `AiMappingControllerTest.java`, `backend/src/test/java/com/firststep/mapping/ConcurrentApproveTest.java`

**Interfaces:**
- Consumes: Task 5 `ScreenService.list`, `AppScreen`; Task 2 `MappingStep(…, confidence)`; 계획 1 `MappingValidator.validate`, `MappingService.createDraft(…, MappingSource.AI)`, `findApproved`, `stepsOf`, `ScenarioRepository.find`
- Produces:
  - `interface MappingAi { AiScreenAnswer mapScreen(Scenario scenario, ScreenForAi screen); String model(); String promptVersion(); }` — 실패는 `AiUnavailableException`(unchecked)
  - `record ScreenForAi(String title, List<Element> elements)`, `record Element(String ref, String role, String name)` (중첩) — **guideKey 없음**
  - `record AiScreenAnswer(List<AiPlacement> placements)`, `record AiPlacement(String intentKey, String elementRef, String submitElementRef, double confidence, String reason)`
  - `AiMappingService.generate(String appId, String scenarioId): AiMappingResult`
  - `record AiMappingResult(Long mappingId, List<AiStep> steps, List<String> errors, Accuracy accuracy, int aiCalls, int cacheHits)`, `record AiStep(String intentKey, String screen, String elementKey, String submitElementKey, double confidence, String reason, boolean moneyCritical, boolean handoff)`, `record Accuracy(int correct, int total)`
  - `public static final double MONEY_CONFIDENCE_MIN = 0.9`
  - `POST /api/apps/{appId}/scenarios/{scenarioId}/ai-mappings` `@AdminOnly` → 201(초안 생성) / 422(`mappingId` null, `errors` 있음) / 409 `{"error":"화면을 먼저 수집해 주세요"}` / 503 `{"error":"지금은 AI를 쓸 수 없어요"}` / 404(모르는 시나리오)

조립 규칙 (`generate`):
1. 화면을 seq 순으로. 없으면 409.
2. 화면마다 캐시 조회: 같은 `(screen_hash, scenario_id, prompt_version, model)`의 가장 최근 `ai_decision`이 있으면 `output_json`을 쓰고 `cacheHits++`. 없으면 `mapScreen` 호출 → `ai_decision` 저장(`input_summary` = 화면 제목 + ref 목록, 값 없음), `aiCalls++`.
3. 버림: 모르는 `intentKey`, 그 화면에 없는 `elementRef`, 그 화면에 없는 `submitElementRef`(이때는 submit만 null로), `confidence`가 0~1 밖.
4. 할 일마다 확신도가 가장 높은 하나 (같으면 앞 화면).
5. 순서: 화면 seq → 시나리오 안 순서(stage, stage 안 순서).
6. `MappingStep(intentKey, screen=title, elementKey=ref, submitElementKey, confidence)` → `MappingValidator.validate`. 빠진 할 일·순서 오류가 있으면 422(초안 없음). 통과하면 `createDraft(…, AI)` 후 사용한 `ai_decision`들의 `mapping_id` 채움, 201.
7. `handoff` = `moneyCritical && confidence < MONEY_CONFIDENCE_MIN`.
8. 정확도: 그 앱의 승인 연결표가 `MANUAL`이면, 수동 단계마다 AI 단계의 `elementKey`가 가리키는 수집 요소의 `guideKey`가 수동 `elementKey`와 같으면 정답. `total` = 수동 단계 수. 아니면 `accuracy: null`.

승인 잠금 (M6): `AppMappingRepository`에 `@Lock(PESSIMISTIC_WRITE)` 조회 `findForUpdateByAppIdAndScenarioId(appId, scenarioId)`를 추가하고 `approve`가 그것으로 같은 앱·시나리오 행을 잠근 뒤 기존 승인본을 retire. 승인 시 `approvedBy = "admin"`.

- [ ] **Step 1: 실패하는 테스트 작성** (`@MockitoBean MappingAi` 또는 테스트 설정의 가짜 구현)
  - 정상: 도토리 순서 3화면 가짜 답 → 201, 단계 순서가 화면 순서(금액이 받는 분보다 앞), `source=AI` 초안, `ai_decision` 3행에 `mapping_id`.
  - 캐시 (Review Focus 5): 같은 요청 두 번 → 두 번째 `aiCalls=0`, `cacheHits=3`, 가짜 AI 호출 총 3회.
  - 환각 (Review Focus 1): 없는 ref·없는 할 일을 섞은 답 → 그 답 버림; 그 때문에 `enter-pin`이 빠지면 422, `errors`에 `Missing intent: enter-pin`, `app_mapping` 행 늘지 않음.
  - 충돌: 같은 할 일 두 화면 → 확신도 높은 쪽.
  - 안전장치: `confirm` 0.7 → `handoff: true`; `check-done`(돈 아님) 0.5 → `handoff: false`.
  - 정확도: `practice-bank`의 수집 화면(guideKey 포함) + 시드 수동 연결표 → 9개 중 맞힌 개수가 계산대로.
  - 개인정보: 가짜 AI가 받은 `ScreenForAi`를 문자열로 만들어도 guideKey 값이 없음.
  - 503: 가짜 AI가 `AiUnavailableException` → 503, 초안 없음. 409: 화면 없음. 401: 토큰 없음.
  - M6: 같은 앱·시나리오 초안 두 개를 스레드 두 개가 `CountDownLatch`로 동시에 승인 → 끝난 뒤 `APPROVED`가 정확히 1개.
- [ ] **Step 2: 실행해서 실패 확인** — `./gradlew test --tests "com.firststep.ai.*" --tests "*ConcurrentApproveTest"`
- [ ] **Step 3: 구현** (`MappingAi`의 실제 구현은 아직 없으니, 앱 시작이 깨지지 않게 Task 8 전까지는 항상 `AiUnavailableException`을 던지는 임시 `@Component`를 둔다 — Task 8에서 교체)
- [ ] **Step 4: `./gradlew test` 전체 통과**
- [ ] **Step 5: dev-log 17번 섹션 + 커밋** — `feat(ai): assemble AI mappings with cache, audit and accuracy`

---

### Task 8: OpenRouter 연동 (무료 모델) + 공용 프롬프트

**Files:**
- Modify: `backend/build.gradle` (`test`에서 `live` 태그 제외, `liveTest` 작업 추가), `backend/src/main/resources/application.yml` (`app.ai.*`)
- Create: `backend/.../ai/{MappingPrompt,AiAnswerParser,OpenRouterMappingAi}.java` (Task 7 임시 구현 삭제), 테스트 `MappingPromptTest`, `AiAnswerParserTest`, `OpenRouterMappingAiTest`, `OpenRouterMappingAiLiveTest` (`@Tag("live")`)

**Interfaces:**
- Consumes: Task 7 `MappingAi`, `ScreenForAi`, `AiScreenAnswer`, `AiUnavailableException`
- Produces (Task 11이 재사용):
  - `MappingPrompt` — `static final String VERSION = "v1"`, `String system()`, `String user(Scenario scenario, ScreenForAi screen)`, `Map<String, Object> answerSchema()` (`AiScreenAnswer`의 JSON 스키마, `additionalProperties: false`, 모든 필드 required, `submitElementRef`는 string|null)
  - `AiAnswerParser.parse(String json): AiScreenAnswer` — JSON이 아니거나 필드가 빠지면 `AiUnavailableException`
- Produces: `OpenRouterMappingAi implements MappingAi` — `@ConditionalOnProperty(name = "app.ai.provider", havingValue = "openrouter", matchIfMissing = true)`, `model()` = 설정의 모델 이름, `promptVersion()` = `MappingPrompt.VERSION`

설정 (`application.yml`):
```yaml
app:
  ai:
    provider: ${AI_PROVIDER:openrouter}
    openrouter:
      base-url: https://openrouter.ai/api/v1
      api-key: ${OPENROUTER_API_KEY:}
      model: ${OPENROUTER_MODEL:}
```

구현 결정:
- `POST {base-url}/chat/completions`, 헤더 `Authorization: Bearer {api-key}`, 본문 `{model, messages:[{role:"system",content:system()},{role:"user",content:user(...)}], response_format:{type:"json_schema", json_schema:{name:"screen_mapping", strict:true, schema:answerSchema()}}}`. 응답 `choices[0].message.content`를 `AiAnswerParser.parse`.
- 키나 모델이 비었음, 연결 실패, 4xx/5xx(429 한도 초과 포함), 빈 `choices`, 파싱 실패 → `AiUnavailableException` (메시지에 원인 종류만, 키 값은 절대 안 넣음). 요청 제한 시간 60초.
- 프롬프트 내용 (`system()`): 가상 은행 앱의 한 화면 요소 목록과 시나리오 할 일 목록을 받아, 이 화면에 있는 할 일만 골라 요소 `ref`를 답한다. 목록에 있는 ref만 쓴다. 이 화면에 없는 할 일은 빼고 지어내지 않는다. 값 할 일(`value`)은 값을 넣는 요소(`field`/`textbox`)를 고르고, 같은 화면에서 그 값을 확정하는 버튼이 그 할 일 전용이면 `submitElementRef`, 아니면 null. `confidence`는 0~1로 정직하게, 애매하면 낮게. `reason`은 한국어 한 문장. JSON만 답한다. `user()`: 할 일(key, 안내 문구, 완료 방식, stage 번호)과 화면(title, 요소 ref·role·name)을 JSON으로.

- [ ] **Step 1: 실패하는 테스트 작성** (네트워크 없음)
  - `MappingPromptTest`: `user()` 글자에 모든 할 일 key와 모든 ref가 있음; guideKey 값·숫자 3개 이상 열이 없음; `answerSchema()`의 `required`에 다섯 필드 모두.
  - `AiAnswerParserTest`: 정상 JSON → 레코드; `"not json"`, `{}`, `placements` 원소에 `confidence` 없음 → `AiUnavailableException`.
  - `OpenRouterMappingAiTest` (`MockRestServiceServer`로 `RestClient` 가짜 서버): 요청에 Bearer 헤더·설정한 모델·`response_format.type=json_schema`가 들어감; 정상 응답 → 답 레코드; 429 → `AiUnavailableException`; 키가 빈 설정 → 요청 없이 `AiUnavailableException`; 예외 메시지에 키 글자가 없음.
  - `OpenRouterMappingAiLiveTest`: 도토리 금액 화면 스냅숏 하나로 실제 호출 → `enter-amount`가 `@field:보낼 금액`.
- [ ] **Step 2: 실행해서 실패 확인** — `./gradlew test --tests "com.firststep.ai.*"`
- [ ] **Step 3: 구현**
- [ ] **Step 4: `./gradlew test` 전체 통과 (`live` 제외)**. 그다음 사용자가 OpenRouter 키를 만들어 환경변수(`OPENROUTER_API_KEY`, 무료 모델 이름 `OPENROUTER_MODEL`)로 넣고 승인하면 `./gradlew liveTest` 1회 → 통과 여부와 응답 시간 기록. 무료 모델이 JSON 스키마를 지원하지 않으면 다른 무료 모델로 바꿔 보고 결과를 기록
- [ ] **Step 5: dev-log 18번 섹션 + 커밋** — `feat(ai): OpenRouter adapter and shared mapping prompt`

---

### Task 9: 연결표 검토·승인 화면

**Files:**
- Create: `frontend/src/admin/AdminGate.tsx`, `frontend/src/admin/MappingReview.tsx`, `MappingReview.test.tsx`, `frontend/src/app/admin/mappings/page.tsx`
- Modify: `frontend/src/admin/MetricsView.tsx` (토큰 입력을 `AdminGate`로 옮김, 동작 같음), `frontend/src/lib/adminApi.ts`

**Interfaces:**
- Consumes: Task 5 GET screens, Task 7 POST ai-mappings, 계획 1 `POST /api/mappings/{id}/approve`, `fetchMapping`
- Produces (`adminApi.ts`): `fetchScreens(appId, token): Promise<ScreenSummary[]>`, `generateAiMapping(appId, scenarioId, token): Promise<AiMappingResult>` (201·422 모두 결과로 돌려줌, 409·503은 `ApiError(status)`), `approveMapping(id, token): Promise<void>`; 타입 `ScreenSummary`, `AiStep`, `AiMappingResult`는 Task 7 JSON과 같은 이름
- Produces: `AdminGate({ check, children }: { check: (token: string) => Promise<void>; children: (token: string) => ReactNode })` — 기존 `resolveStatus`·sessionStorage 동작을 옮긴 것
- Produces: 페이지 `/admin/mappings` (`robots: noindex, nofollow`)

화면: 앱 고르기(세 개) → `수집한 화면 N개 (마지막 수집 시각)`, 0개면 `/demo/{appId}?capture=1` 링크 → `AI 연결표 만들기` → 결과 표(순서, 할 일 안내 문구, 화면, 요소, 확신도 %, 돈 단계면 `돈이 오가는 단계`, `handoff`면 `확신 낮음 → 상담 안내`, 이유) + `AI 호출 n · 캐시 n` + 정확도(`9개 중 n개 일치`) → 초안이 있으면 `승인하기` → `승인했어요. 이제 /demo에서 이 연결표로 안내해요.` 422면 오류 목록과 `승인하기` 없음. 409·503은 각 문구. 표의 강조는 색만 쓰지 않고 글자 배지.

- [ ] **Step 1: 실패하는 테스트 작성** — 201 결과 → 표 9행, 배지 글자, 승인 버튼 → `approveMapping(id)` 1회 후 성공 문구; 422 → 오류 목록, 승인 버튼 없음; 503 → `지금은 AI를 쓸 수 없어요`; 화면 0개 → 수집 링크 `href`; `MetricsView` 기존 테스트 그대로 통과.
- [ ] **Step 2: 실행해서 실패 확인**
- [ ] **Step 3: 구현**
- [ ] **Step 4: 전체 확인 + 브라우저: 가짜 AI 없이 실제 서버에서 503 문구 확인(자격 증명 없을 때)**
- [ ] **Step 5: dev-log 19번 섹션 + 커밋** — `feat(admin): review and approve AI mappings`

---

### Task 10: 무료 모델로 전체 시연 — 정확도 측정 · ② 조정 · ③ 처음 보는 앱

**Files:**
- Create: `docs/portfolio/ai-mapping-results.md`
- Modify: `MappingPrompt.java` (프롬프트 조정 시 `VERSION` 올림), `docs/portfolio/dev-log.md`

**실제 AI 호출(OpenRouter 무료 모델)이 있는 작업이다. 시작 전에 예상 호출 수(화면 약 8개 × 앱 3개 × 조정 횟수)를 알리고 사용자 승인을 받는다. 무료 한도에 걸리면 멈추고 알린다.**

- [ ] **Step 1: 수집** — 서버 둘을 띄우고 `/demo/practice-bank?capture=1`, `/demo/dotori-bank?capture=1`을 끝까지 눌러 보낸다. (`bada-bank`는 아직 수집만 하고 AI는 돌리지 않음 — 수집은 AI에 보내는 게 아님)
- [ ] **Step 2: ① 정확도** — `/admin/mappings`에서 `practice-bank` AI 연결표 만들기 → `9개 중 n개 일치` 기록 (승인하지 않음: 수동 기준선 유지)
- [ ] **Step 3: ② 조정** — `dotori-bank` 생성 → 틀린 단계가 있으면 프롬프트를 고치고 `promptVersion`을 `v2`…로 올려 다시. 각 버전의 결과를 기록. 9단계 모두 맞으면 승인 → `/demo`에서 도토리 가이드가 끝까지 도는지 확인
- [ ] **Step 4: ③ 처음 보는 앱** — 프롬프트를 고정한 채 `bada-bank` 생성 **딱 한 번** → 결과 그대로 기록(틀려도 고치지 않고 기록). 맞으면 승인 → `/demo`에서 세 앱 모두 같은 시나리오로 안내되는 장면 확인. 틀리면 무엇이 틀렸는지, 승인 단계가 그것을 어떻게 막았는지 기록
- [ ] **Step 5: `ai-mapping-results.md` 작성** — "무료 모델 (모델 이름)" 절: 앱별 결과 표(정답 수, 확신도, handoff 단계, 호출·캐시 수, 응답 시간), 프롬프트 버전 변화, ③ 첫 시도 결과, 한계. dev-log 20번 섹션 + 커밋 — `docs: AI mapping demo results (free model)`

---

### Task 11: Claude로 교체 · 최종 측정 (사용자 결제 후)

**사용자가 Claude 콘솔에 결제하고 진행을 승인한 뒤에만 시작한다. 예상 호출 수와 비용을 먼저 알린다.**

**Files:**
- Modify: `backend/build.gradle` (`implementation 'com.anthropic:anthropic-java:3.24.0'`)
- Create: `backend/.../ai/ClaudeMappingAi.java`, `ClaudeMappingAiTest.java`, `ClaudeMappingAiLiveTest.java` (`@Tag("live")`)
- Modify: `docs/portfolio/ai-mapping-results.md`, `docs/portfolio/dev-log.md`

**Interfaces:**
- Consumes: Task 8 `MappingPrompt`, `AiAnswerParser`; Task 7 `MappingAi`
- Produces: `ClaudeMappingAi implements MappingAi` — `@ConditionalOnProperty(name = "app.ai.provider", havingValue = "claude")`, `model()` = `"claude-opus-5-5"`, `promptVersion()` = `MappingPrompt.VERSION`; 패키지 전용 `buildParams(Scenario, ScreenForAi)` (단위 테스트용)

구현 결정:
- 클라이언트는 첫 호출 때 `AnthropicOkHttpClient.fromEnv()` (`ANTHROPIC_API_KEY` 또는 `ant auth login`). 만들기 실패·인증 실패·네트워크 오류·`stop_reason`이 `end_turn`이 아님(거절 포함) → `AiUnavailableException`. 제한 시간 60초.
- 요청: 베타 메시지 엔드포인트, `.fallbacksDefault()` + `AnthropicBeta.SERVER_SIDE_FALLBACK_2026_07_01`, effort `HIGH` 명시, thinking 생략(기본 adaptive), `maxTokens(16000)`, 시스템·사용자 글은 `MappingPrompt`, 응답은 `answerSchema()`의 JSON 스키마 구조화 출력 → `AiAnswerParser.parse`.
- SDK가 Jackson 2를 끌고 오므로(Spring Boot 4는 Jackson 3) 의존성 추가 직후 `./gradlew test`로 충돌부터 확인.

- [ ] **Step 1: 실패하는 테스트 작성** — `buildParams`의 모델 `claude-opus-5-5`, 시스템 글이 `MappingPrompt.system()`과 같음; 자격 증명 없는 클라이언트 팩토리 주입 → `AiUnavailableException`. Live: 도토리 금액 화면 → `enter-amount`가 `@field:보낼 금액`.
- [ ] **Step 2: 실행해서 실패 확인**
- [ ] **Step 3: 의존성 추가 → 전체 테스트로 충돌 없음 확인 → 구현**
- [ ] **Step 4: `./gradlew test` 통과 → 사용자 `! ant auth login` 후 `./gradlew liveTest` 1회, 토큰 사용량 기록**
- [ ] **Step 5: `AI_PROVIDER=claude`로 Task 10의 Step 2~4를 다시 실행** (캐시 기준에 모델이 들어 있어 무료 모델 결과를 재사용하지 않음). ③은 Claude로 **한 번만**. 결과를 `ai-mapping-results.md`의 "Claude" 절에 쓰고 무료 모델과 비교 표 추가. 승인된 연결표는 Claude 결과로 교체할지 사용자에게 묻는다
- [ ] **Step 6: dev-log 21번 섹션 + 커밋** — `feat(ai): Claude adapter and final accuracy results`
