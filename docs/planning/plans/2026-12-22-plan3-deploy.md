# 계획 3: 무료 배포 — Vercel(프론트) · Render(백엔드, Docker) · Neon(DB)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 어르신이 카톡 링크 하나로 연습장을 열 수 있게, 비용 0원으로 프론트·백엔드·DB를 공개 배포한다. 면접에서는 같은 주소로 관리자 AI 연결표 생성까지 시연한다.

**Architecture:** 프론트(Next.js)는 Vercel이 `frontend/`를 빌드해 올린다. 백엔드(Spring Boot)는 Render 무료 웹 서비스에 Docker 이미지로 올리고, 설정은 저장소의 `render.yaml`(Blueprint)로 남긴다. DB는 만료 없는 Neon 무료 Postgres를 쓰고 Flyway가 스키마를 만든다. Render 무료 서비스는 15분 동안 요청이 없으면 잠들고 깨는 데 1분쯤 걸리므로, 프론트는 백엔드를 부르기 전에 `/api/health`로 깨우고 기다리는 화면을 보여준다.

**Tech Stack:** 계획 1·2와 같음 + Docker(멀티 스테이지, `eclipse-temurin:17`), Render Blueprint(`render.yaml`), Neon Postgres(SSL), Vercel.

**Spec:** `docs/planning/specs/2026-12-18-senior-banking-guide-design.md` (2절 "실제 배포해서 실제 어르신이 쓴다", 8절 기술 "배포는 프론트 Vercel, 백엔드는 컨테이너를 올릴 수 있는 곳", README 배포 링크)

**배포 결정 (사용자 선택, 2026-12-22):**

| 항목 | 결정 | 이유 |
|---|---|---|
| 프론트 | Vercel 무료 | 스펙 그대로. Next.js 기본 지원 |
| 백엔드 | Render 무료 웹 서비스, Docker | Render에 Java 전용 런타임이 없어 Docker로 올림. 512MB·15분 미사용 시 잠듦 |
| DB | Neon 무료 Postgres | Render 무료 Postgres는 만든 지 30일 뒤 만료 → 면접 기간 동안 유지 불가 |
| AI 생성 | 켜되 관리자만 | 면접에서 직접 시연. OpenRouter 키와 관리자 토큰은 Render 환경변수에만 |
| 지역 | Render `singapore`, Neon AWS `ap-southeast-1`(싱가포르) | 한국에서 가장 가깝고 두 서비스가 같은 지역 |

## Global Constraints

- 계획 1·2의 Global Constraints 전부 유지 (가상 은행만, `연습용 · 진짜 돈이 아니에요` 상단 고정, 개인정보 미수집, 익명 측정, 본문 20px·버튼 56px 이상, 관리 API는 `@AdminOnly` + `X-Admin-Token`, AI에 숫자·정답·`guideKey`를 보내지 않음).
- 비밀값(`DATABASE_PASSWORD`, `ADMIN_TOKEN`, `OPENROUTER_API_KEY`)은 Render 대시보드 환경변수에만 둔다. 저장소·Docker 이미지·로그·대화창에 쓰지 않는다. `render.yaml`에는 `sync: false` 또는 `generateValue: true`로만 적는다.
- 계정 생성, 키·토큰 입력, 대시보드 설정, 배포 주소의 관리자 화면에 토큰 넣기는 **사용자가 직접** 한다. Claude는 단계를 안내하고, 공개 주소로 결과를 확인한다.
- `prod` 프로필은 DB 접속 정보가 없거나 관리자 토큰이 개발용 값이면 **시작하지 않는다** (조용히 localhost에 붙지 않는다).
- CORS는 Vercel 프로덕션 주소 하나만 허용한다 (`CORS_ORIGINS`). 미리보기 배포 주소는 허용하지 않는다.
- 운영 주소에서의 실제 AI 호출은 사용자 승인 후에만 한다.
- Task 1·2는 `feat/plan3-deploy` 브랜치에서 하고, 전체 리뷰와 main 병합(사용자 확인) 뒤에 Task 3(실제 배포)을 main에서 한다. Render·Vercel은 main만 배포한다.
- 매 작업 끝에 `docs/portfolio/dev-log.md`에 섹션과 표 행을 추가하고 같은 커밋에 넣는다. 커밋에 Claude 서명 금지.

## Review Focus

1. **백엔드가 잠든 상태에서 어르신이 링크를 엶** → 8초 만에 "다시 열어주세요"가 뜨지 않고, 3초 뒤부터 "서버를 깨우는 중이에요" 안내와 함께 최대 90초 기다린 뒤 연습이 시작된다. → Task 2 테스트.
2. **운영 설정 누락** (DB 주소 없음, 관리자 토큰이 `dev-admin`) → 앱이 시작을 거부하고 이유를 로그에 남긴다. → Task 1 테스트 + 컨테이너 실행 확인.
3. **비밀값 유출** → 이미지 안에 `.env*`가 없고, 시작 로그에 키·비밀번호가 찍히지 않는다. → Task 1 확인 단계.
4. **다른 출처에서 API 호출** → Vercel 주소에서는 관리자 401까지 읽히고, 다른 출처에는 CORS 헤더가 붙지 않는다. → Task 3 공개 주소 확인 단계.
5. **Neon이 쉬다가 깨어남 / AI 생성이 2~3분 걸림** → 쉬고 난 첫 요청도 성공하고, 긴 AI 생성 요청이 Render를 거쳐 끝까지 응답하거나 이유가 보이는 오류로 끝난다. → Task 3 확인 단계.

---

### Task 1: 운영 프로필 · Docker 이미지 · Render Blueprint

**Files:**
- Create: `backend/src/main/resources/application-prod.yml`
- Modify: `backend/src/main/resources/application.yml` (`server.port`)
- Create: `backend/Dockerfile`, `backend/.dockerignore`
- Create: `render.yaml` (저장소 최상위)
- Test: `backend/src/test/java/com/firststep/common/ProdConfigTest.java`
- Modify: `docs/portfolio/dev-log.md` (섹션 22)

**Interfaces:**
- Consumes: 계획 1 `AdminTokenSettings.check(token, profiles)` (dev·test 밖에서 빈 토큰·공개 토큰 거부), `GET /api/health`, `app.cors.allowed-origins = ${CORS_ORIGINS:…}`
- Produces: 환경변수 이름 `PORT`, `SPRING_PROFILES_ACTIVE=prod`, `DATABASE_URL`(JDBC 형식), `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `ADMIN_TOKEN`, `CORS_ORIGINS`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`. Task 3 안내 문서가 이 이름을 그대로 쓴다.

- [ ] **Step 1: 실패하는 테스트 작성** — `ProdConfigTest`는 `YamlPropertySourceLoader`로 yml을 읽어 값만 확인한다 (DB 없이 돈다).

```java
@Test void prodTakesTheDatabaseOnlyFromTheEnvironment() {
    var prod = load("application-prod.yml");
    assertThat(prod.getProperty("spring.datasource.url")).isEqualTo("${DATABASE_URL}");
    assertThat(prod.getProperty("spring.datasource.username")).isEqualTo("${DATABASE_USERNAME}");
    assertThat(prod.getProperty("spring.datasource.password")).isEqualTo("${DATABASE_PASSWORD}");
}
@Test void prodKeepsTheConnectionPoolSmall() {
    var prod = load("application-prod.yml");
    assertThat(prod.getProperty("spring.datasource.hikari.maximum-pool-size")).isEqualTo(3);
    assertThat(prod.getProperty("spring.datasource.hikari.minimum-idle")).isEqualTo(0);
}
@Test void listensOnThePortTheHostGives() {
    assertThat(load("application.yml").getProperty("server.port")).isEqualTo("${PORT:8080}");
}
@Test void prodRefusesTheDevAdminToken() {
    assertThatThrownBy(() -> AdminTokenSettings.check("dev-admin", List.of("prod")))
        .isInstanceOf(IllegalStateException.class);
}
```

- [ ] **Step 2: 실패 확인**

Run: `cd backend && ./gradlew test --tests com.firststep.common.ProdConfigTest`
Expected: 앞의 세 테스트 FAIL (파일·키 없음). 네 번째는 이미 통과할 수 있다 — 기존 동작을 고정하는 테스트라 그대로 둔다.

- [ ] **Step 3: 설정 작성**
  - `application.yml`에 `server.port: ${PORT:8080}`.
  - `application-prod.yml`: 위 테스트의 세 값(기본값 없음), Hikari `maximum-pool-size: 3`, `minimum-idle: 0`, `connection-timeout: 20000`(Neon이 깨는 시간), `spring.jpa.show-sql`은 끈 채로 둔다.

- [ ] **Step 4: 통과 확인**

Run: `cd backend && ./gradlew test`
Expected: 전체 PASS (111 + 4).

- [ ] **Step 5: Docker 이미지** — `backend/Dockerfile`
  - 빌드 단계 `eclipse-temurin:17-jdk`: `./gradlew bootJar -x test --no-daemon` (테스트는 CI가 아니라 로컬에서 이미 돌림).
  - 실행 단계 `eclipse-temurin:17-jre`: 루트가 아닌 사용자로 실행, `ENV SPRING_PROFILES_ACTIVE=prod`, `ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+UseSerialGC -Xss512k -XX:TieredStopAtLevel=1"` (512MB에 맞추고 시작을 빠르게), `EXPOSE 8080`, `ENTRYPOINT ["java","-jar","/app/app.jar"]`.
  - `backend/.dockerignore`: `build/`, `.gradle/`, `.env*`, `*.log`.

- [ ] **Step 6: 컨테이너로 운영 프로필 확인** (로컬 `docker compose`의 `project006-db-1` 사용, 값은 로컬 개발용)

```bash
cd backend && docker build -t firststep-api .
# 1) 설정이 없으면 시작 거부
docker run --rm firststep-api            # Expected: DATABASE_URL 해석 실패로 종료
docker run --rm -e DATABASE_URL=jdbc:postgresql://host.docker.internal:5432/firststep \
  -e DATABASE_USERNAME=firststep -e DATABASE_PASSWORD=firststep -e ADMIN_TOKEN=dev-admin firststep-api
                                         # Expected: "public dev/test value" 로 종료
# 2) 정상 시작 (512MB 제한)
docker run -d --name fs-api --memory=512m -p 8081:8080 -e PORT=8080 \
  -e DATABASE_URL=jdbc:postgresql://host.docker.internal:5432/firststep \
  -e DATABASE_USERNAME=firststep -e DATABASE_PASSWORD=firststep \
  -e ADMIN_TOKEN="$(openssl rand -hex 24)" -e CORS_ORIGINS=https://example.vercel.app firststep-api
curl -s localhost:8081/api/health        # Expected: {"status":"ok"}
docker stats --no-stream fs-api          # Expected: MEM USAGE 512MiB 미만
docker exec fs-api sh -c 'ls -a /app'    # Expected: app.jar 만, .env* 없음
docker logs fs-api | grep -ci "password\|sk-or" # Expected: 0
docker rm -f fs-api
```

- [ ] **Step 7: Render Blueprint** — 최상위 `render.yaml`: 웹 서비스 하나(`name: firststep-api`, `runtime: docker`, `rootDir: backend`, `plan: free`, `region: singapore`, `branch: main`, `healthCheckPath: /api/health`). 환경변수: `SPRING_PROFILES_ACTIVE=prod`, `OPENROUTER_MODEL=z-ai/glm-5.3:free`는 값으로, `ADMIN_TOKEN`은 `generateValue: true`, `DATABASE_URL`·`DATABASE_USERNAME`·`DATABASE_PASSWORD`·`CORS_ORIGINS`·`OPENROUTER_API_KEY`는 `sync: false`.

- [ ] **Step 8: dev-log 섹션 22 작성 후 커밋·푸시**

```bash
git add backend/src/main/resources/application.yml backend/src/main/resources/application-prod.yml \
  backend/Dockerfile backend/.dockerignore render.yaml \
  backend/src/test/java/com/firststep/common/ProdConfigTest.java docs/portfolio/dev-log.md
git commit -m "build: prod profile, Docker image and Render blueprint"
git push origin feat/plan3-deploy
```

---

### Task 2: 잠든 백엔드 깨우기 — 기다림 화면

**Files:**
- Create: `frontend/src/lib/backendWake.ts`, `frontend/src/lib/backendWake.test.ts`
- Create: `frontend/src/components/BackendGate.tsx`, `frontend/src/components/BackendGate.test.tsx`
- Create: `frontend/src/components/WakeBackend.tsx`, `frontend/src/components/WakeBackend.test.tsx`
- Modify: `frontend/src/app/practice/page.tsx`, `frontend/src/app/demo/page.tsx`, `frontend/src/app/demo/[appId]/page.tsx`, `frontend/src/app/admin/metrics/page.tsx`, `frontend/src/app/admin/mappings/page.tsx` (백엔드를 부르는 화면을 `BackendGate`로 감쌈)
- Modify: `frontend/src/app/page.tsx`, `frontend/src/app/invite/page.tsx` (`WakeBackend`로 미리 깨움)
- Modify: 위 페이지를 렌더링하는 기존 테스트의 fetch 가짜 응답에 `/api/health` → `200 {"status":"ok"}` 추가
- Modify: `docs/portfolio/dev-log.md` (섹션 23)

**Interfaces:**
- Consumes: 계획 1 `API_BASE_URL`, `LOAD_TIMEOUT_MS`(8000, 그대로 둠), `practice/screens/ui`의 `title`·`primaryButton`, Task 1 `GET /api/health`
- Produces:
  - `HEALTH_TIMEOUT_MS = 5000`, `WAKE_RETRY_MS = 3000`, `WAKE_DEADLINE_MS = 90000`, `WAKING_NOTICE_AFTER_MS = 3000`
  - `pingHealth(timeoutMs?: number): Promise<boolean>` — `/api/health`가 2xx면 true, 실패·시간 초과면 false (던지지 않음)
  - `waitForBackend(opts?: { deadlineMs?: number; retryMs?: number; signal?: AbortSignal }): Promise<boolean>` — true가 될 때까지 `retryMs` 간격으로 ping, 마감이면 false, signal이 끊기면 false
  - `<BackendGate>{children}</BackendGate>` — 준비되기 전에는 children을 렌더링하지 않음
  - `<WakeBackend />` — 마운트 때 `pingHealth()` 한 번, 화면에는 아무것도 안 그림

- [ ] **Step 1: 실패하는 테스트 작성** (vitest 가짜 타이머, `fetch`는 `vi.stubGlobal`)

```ts
// backendWake.test.ts
it("waits through two failed pings and resolves once health answers", ...)
  // fetch: reject, 503, 200 → waitForBackend() === true, fetch 3회, 각 호출 URL `${API_BASE_URL}/api/health`
it("gives up at the deadline", ...)
  // fetch 항상 reject, advance 90_000 → false
it("abandons a ping that hangs past HEALTH_TIMEOUT_MS", ...)
  // fetch가 signal abort 때까지 대기 → pingHealth() 는 5000ms 뒤 false
it("stops when the caller aborts", ...)

// BackendGate.test.tsx
it("shows the children once the backend answers")
it("does not render the children before the backend answers")
it("says the server is waking only after 3 seconds")
  // 2999ms: "서버를 깨우는 중이에요" 없음 / 3000ms: 있음, role="status"
  // 함께 "처음 여실 때는 1분쯤 걸릴 수 있어요. 창을 닫지 말고 기다려 주세요." 표시
it("offers a retry after the deadline, and retry waits again")
  // 90초 뒤 "잠시 후 다시 열어주세요" + "다시 시도" 버튼 → 누르면 다시 기다림, 이번엔 200 → children

// WakeBackend.test.tsx
it("pings health once on mount and renders nothing")
```

- [ ] **Step 2: 실패 확인**

Run: `cd frontend && npx vitest run src/lib/backendWake.test.ts src/components`
Expected: FAIL (모듈 없음)

- [ ] **Step 3: 구현** — `backendWake.ts`(위 시그니처, `AbortController`로 ping마다 시간 제한), `BackendGate.tsx`(`"use client"`; 처음 3초는 "준비하고 있어요…", 그 뒤 깨우는 안내, 마감 뒤 다시 시도. 글자는 `title`·`text-[20px]` 이상, 버튼은 `primaryButton`), `WakeBackend.tsx`.

- [ ] **Step 4: 페이지에 적용** — 위 Files의 다섯 페이지에서 백엔드를 부르는 클라이언트 컴포넌트를 `BackendGate`로 감싼다 (practice는 `Suspense` 안쪽). 홈과 초대 페이지에 `WakeBackend`를 넣는다. `demo` 갤러리의 iframe 세 개는 각자 `demo/[appId]` 페이지라 각자 깨움을 기다린다 — 그대로 둔다.

- [ ] **Step 5: 전체 확인**

Run: `cd frontend && npx vitest run && npx next typegen && npx tsc --noEmit && npx eslint`
Expected: 전체 PASS (151 + 새 테스트), 타입·린트 오류 0

- [ ] **Step 6: 브라우저 확인** — 백엔드를 끈 채 `npm run dev`로 `/practice`를 열어 3초 뒤 깨우는 안내가 뜨는지 보고, 그 상태에서 `./gradlew bootRun`을 켜면 기다리던 화면이 연습으로 넘어가는지 본다.

- [ ] **Step 7: dev-log 섹션 23 작성 후 커밋·푸시**

```bash
git add frontend/src docs/portfolio/dev-log.md
git commit -m "feat: wait for a sleeping backend with a waking notice"
git push origin feat/plan3-deploy
```

**→ Task 2 다음: 브랜치 전체 리뷰 → 사용자 확인 후 main 병합. Task 3은 병합 뒤 main에서.**

---

### Task 3: 실제 배포 · 공개 주소 확인 · README

**Files:**
- Create: `docs/deploy.md` (사용자가 따라 하는 단계별 안내)
- Modify: `README.md` (한 줄 소개 → 프로젝트 요약 + 배포 주소 + 문서 링크)
- Modify: `docs/portfolio/dev-log.md` (섹션 24)

**Interfaces:**
- Consumes: Task 1 환경변수 이름과 `render.yaml`, Task 2 깨움 화면, 계획 2 `/admin/mappings` 수집·생성·승인 흐름
- Produces: 공개 주소 두 개 (Vercel 프론트, Render 백엔드)

- [ ] **Step 1: `docs/deploy.md` 작성** — 순서대로, 각 단계에서 사용자가 누를 곳과 넣을 값의 *이름*만 적는다 (값은 적지 않음):
  1. Neon: 가입 → 프로젝트 생성(지역 AWS Singapore, Postgres 16) → 연결 정보에서 호스트·DB 이름·사용자·비밀번호 확인 → JDBC 형식 `jdbc:postgresql://<호스트>/<DB>?sslmode=require`로 `DATABASE_URL` 만들기. 호스트는 **직접 연결 주소**(`-pooler`가 없는 것)를 쓴다 — Flyway 세션 잠금이 PgBouncer 뒤에서 깨질 수 있음(리뷰 M5). 앱이 `'url' must start with "jdbc"`로 멈추면 `DATABASE_URL`이 비었거나 `postgres://` 형식이라는 뜻.
  2. Render: 가입(GitHub 연결) → New → Blueprint → 이 저장소 선택 → `sync: false` 항목 입력(`DATABASE_*`, `OPENROUTER_API_KEY`. `CORS_ORIGINS`는 Vercel 주소가 아직 없으니 임시로 `https://localhost`) → 배포 → 백엔드 주소 확인. `ADMIN_TOKEN`은 Render가 만든 값을 대시보드에서 본인만 확인.
  3. Vercel: 가입(GitHub 연결) → 저장소 Import → Root Directory `frontend` → 환경변수 `NEXT_PUBLIC_API_BASE_URL` = Render 주소 → 배포 → 프론트 주소 확인. (`NEXT_PUBLIC_*`는 빌드 때 박히므로 바꾸면 다시 배포)
  4. Render의 `CORS_ORIGINS`를 Vercel 프로덕션 주소로 바꾸고 저장(자동 재시작).
- [ ] **Step 2: 멈춤 — 사용자가 1~4를 직접 진행.** Claude는 질문에 답하고, 키·토큰·비밀번호는 받지 않는다.
- [ ] **Step 3: 공개 주소 확인** (Claude)

```bash
curl -s https://<render>/api/health                                   # {"status":"ok"} (잠들어 있으면 1분쯤 뒤)
curl -s -o /dev/null -w "%{http_code}\n" https://<render>/api/metrics/scenarios/send-allowance \
  -H "Origin: https://<vercel>" -D - | grep -i "access-control-allow-origin"   # 401 + Vercel 주소
curl -s -D - -o /dev/null https://<render>/api/health -H "Origin: https://evil.example" \
  | grep -ci "access-control-allow-origin"                            # 0
```
  - 브라우저로 Vercel 주소의 `/practice?name=손주`를 열어 가이드 9단계를 끝까지 진행, `/demo`에서 연습은행 "수동" 표시 확인.
  - 15분 넘게 둔 뒤 다시 열어 깨우는 안내 → 연습 시작까지 걸린 시간을 잰다. 이 시간으로 `WAKE_DEADLINE_MS`(지금 180초)를 다시 정하고, 기다리는 중 서버가 깨어나 자동으로 연습이 시작되는지도 본다. AI 생성 중 메모리(Render Metrics)도 본다(리뷰 M1).
- [ ] **Step 4: 멈춤 — 운영 AI 생성 (사용자 승인 후).** 사용자가 `/admin/mappings`에 관리자 토큰을 넣고 도토리뱅크 화면 수집 → AI 생성 → 승인. Claude는 걸린 시간과 결과(201/422/503 문구)를 기록. Render를 거친 긴 요청이 끊기면 그 증상을 dev-log에 남기고, 계획 2의 미룬 항목 M5(생성을 한 요청으로 처리)를 다음 작업 후보로 올린다.
- [ ] **Step 5: README 갱신** — 한 줄 소개, 배포 주소(연습장 `/practice`, 시연 `/demo`), "처음 열 때 1분쯤 걸릴 수 있음(무료 서버가 잠듦)" 안내, 기술 구성 한 줄, `docs/` 주요 문서 링크(스펙, dev-log, AI 결과, 배포 안내).
- [ ] **Step 6: dev-log 섹션 25 작성 후 main에 커밋·푸시** (문서만 바뀌는 커밋이라 기능 브랜치 없이 main에 직접 — 사용자 확인 후)

```bash
git add docs/deploy.md README.md docs/portfolio/dev-log.md
git commit -m "docs: deployment guide and live links"
git push origin main
```
