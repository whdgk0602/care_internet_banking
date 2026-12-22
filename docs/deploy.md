# 배포 안내 — Neon(DB) · Render(백엔드) · Vercel(프론트)

모두 무료 요금제로 올린다. 순서대로 한 번만 하면 되고, 그 뒤로는 `main`에 푸시할 때마다 Render와 Vercel이 알아서 다시 배포한다.

> **비밀값 규칙:** DB 비밀번호, 관리자 토큰, OpenRouter 키는 각 서비스 대시보드의 입력칸에만 넣는다. 저장소, 채팅, 메모 앱에 붙여 넣지 않는다.

| 순서 | 서비스 | 하는 일 | 결과 |
|---|---|---|---|
| 1 | Neon | DB 만들기 | `DATABASE_URL` · `DATABASE_USERNAME` · `DATABASE_PASSWORD` |
| 2 | Render | 백엔드 올리기 (`render.yaml`) | 백엔드 주소 `https://….onrender.com` |
| 3 | Vercel | 프론트 올리기 | 프론트 주소 `https://….vercel.app` |
| 4 | Render | CORS에 프론트 주소 넣기 | 프론트에서 백엔드 호출 가능 |

---

## 1. Neon — DB

1. <https://neon.tech> 에서 GitHub 계정으로 가입한다.
2. **New Project**
   - Project name: `firststep` (아무 이름이나 괜찮음)
   - Postgres version: **16**
   - Region: **AWS Asia Pacific (Singapore)** — Render 백엔드와 같은 지역
3. 프로젝트 대시보드의 **Connect** 버튼을 누른다.
   - **Connection pooling(풀러) 스위치를 끈다.** 호스트 이름에 `-pooler`가 없어야 한다.
     이유: DB 마이그레이션 도구(Flyway)가 쓰는 세션 잠금이 풀러(PgBouncer) 뒤에서 깨질 수 있다. 백엔드 연결은 최대 3개라 풀러가 필요 없다.
   - 연결 문자열은 `postgresql://<사용자>:<비밀번호>@<호스트>/<DB이름>?sslmode=require` 모양이다.
4. 이 문자열을 아래 세 값으로 나눈다. (Render에 바로 입력하고, 다른 곳에는 적어 두지 않는다)

| Render 환경변수 | 값 |
|---|---|
| `DATABASE_URL` | `jdbc:postgresql://<호스트>/<DB이름>?sslmode=require` — 앞에 `jdbc:`를 붙이고 사용자·비밀번호 부분은 뺀다 |
| `DATABASE_USERNAME` | `<사용자>` |
| `DATABASE_PASSWORD` | `<비밀번호>` |

---

## 2. Render — 백엔드

1. <https://render.com> 에서 GitHub 계정으로 가입하고, 저장소 `care_internet_banking` 접근을 허용한다.
2. 대시보드에서 **New → Blueprint**를 누르고 이 저장소를 고른다. 저장소 최상위의 `render.yaml`을 읽어 `firststep-api` 서비스 하나(무료, 싱가포르, Docker)를 만든다.
3. 값을 물어보는 항목을 채운다.

| 항목 | 값 |
|---|---|
| `DATABASE_URL` · `DATABASE_USERNAME` · `DATABASE_PASSWORD` | 1단계에서 나눈 값 |
| `OPENROUTER_API_KEY` | OpenRouter 키 (로컬 `backend/.env.openrouter`에 있는 것) |
| `CORS_ORIGINS` | 아직 프론트 주소가 없으니 임시로 `https://localhost` (4단계에서 바꿈) |

   `ADMIN_TOKEN`은 Render가 무작위로 만들어 준다. `SPRING_PROFILES_ACTIVE=prod`, `OPENROUTER_MODEL`은 파일에 이미 들어 있다.
4. **Apply**를 누르면 Docker 이미지를 만들고 배포한다. 처음에는 5~10분 걸린다.
5. 서비스 페이지 위쪽의 주소(`https://firststep-api-xxxx.onrender.com`)를 확인한다. 브라우저로 `<그 주소>/api/health`를 열어 `{"status":"ok"}`가 보이면 성공이다.
6. 관리자 토큰 확인: 서비스 → **Environment** → `ADMIN_TOKEN` 값 보기. 관리자 화면에 넣을 때만 본인이 직접 복사한다.

### 로그에서 자주 보는 오류

| 로그 메시지 | 뜻 | 고치는 법 |
|---|---|---|
| `'url' must start with "jdbc"` | `DATABASE_URL`이 비었거나 `postgresql://`로 시작함 | 앞에 `jdbc:`를 붙인 형식으로 다시 넣기 |
| `password authentication failed` | 사용자·비밀번호가 틀림 | Neon에서 다시 확인 |
| `public dev/test value` | 관리자 토큰이 `dev-admin` | `ADMIN_TOKEN`을 Render가 만든 무작위 값으로 |
| Flyway에서 멈춤 / 시간 초과 | 풀러 주소를 씀 | `-pooler`가 없는 직접 연결 주소로 |

---

## 3. Vercel — 프론트

1. <https://vercel.com> 에서 GitHub 계정으로 가입한다.
2. **Add New → Project**에서 저장소 `care_internet_banking`을 **Import**한다.
3. 설정 화면:
   - **Root Directory: `frontend`** (Edit를 눌러 고름)
   - Framework Preset: Next.js (자동 인식)
   - **Environment Variables**: `NEXT_PUBLIC_API_BASE_URL` = 2단계의 Render 주소 (끝에 `/` 없이)
4. **Deploy**. 끝나면 프로덕션 주소(`https://<프로젝트>.vercel.app`)를 확인한다.

> `NEXT_PUBLIC_`로 시작하는 값은 빌드할 때 화면 코드에 박힌다. 나중에 백엔드 주소를 바꾸면 Vercel에서 **Redeploy**해야 반영된다.

---

## 4. Render — CORS 마무리

1. Render 서비스 → **Environment** → `CORS_ORIGINS`를 Vercel 프로덕션 주소로 바꾼다. 예: `https://<프로젝트>.vercel.app` (끝에 `/` 없이, 미리보기 주소가 아닌 프로덕션 주소)
2. 저장하면 백엔드가 다시 시작한다.
3. Vercel 주소의 `/practice`를 열어 연습이 시작되면 끝이다.

---

## 알아 둘 점

- **처음 열 때 1분 이상 걸릴 수 있다.** Render 무료 서버는 15분 동안 요청이 없으면 잠든다. 화면에는 "서버를 깨우는 중이에요"가 뜨고 최대 3분 기다린다.
- **운영 DB는 새로 시작한다.** 연습은행 수동 연결표는 서버가 시작할 때 자동으로 들어간다. 도토리뱅크·바다은행 AI 연결표는 `/demo/<앱>?capture=1`로 화면을 다시 수집하고, `/admin/mappings`에서 생성·승인해야 한다.
- **미리보기 배포(Preview)는 백엔드를 부르지 못한다.** CORS가 프로덕션 주소 하나만 허용하기 때문이다.
