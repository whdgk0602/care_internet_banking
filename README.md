# 어르신 디지털 금융 첫걸음 (care_internet_banking)

은행 앱이 낯선 어르신이 **가짜 돈으로 먼저 연습**하고, 화면 위 안내를 따라 송금을 끝까지 해 볼 수 있는 웹 서비스입니다.
손주가 만든 카카오톡 링크 하나로 설치 없이 열립니다.

- **연습장**: https://care-internet-banking.vercel.app
  - 손주 이름을 넣은 링크 예: https://care-internet-banking.vercel.app/practice?name=손주
- **세 은행 앱 나란히 보기 (시연)**: https://care-internet-banking.vercel.app/demo

> 무료 서버라 한동안 아무도 쓰지 않으면 잠듭니다. 처음 열 때 "서버를 깨우는 중이에요" 안내가 뜨고 1분 남짓 걸릴 수 있어요.

## 화면

**연습장**

| 보내기 누르기 | 받는 사람 넣기 | 보내기 전 확인 |
|---|---|---|
| <img src="docs/screenshots/01-home.png" width="260" alt="보내기 버튼을 강조해 안내하는 화면"> | <img src="docs/screenshots/02-recipient.png" width="260" alt="은행과 계좌번호를 넣는 단계를 안내하는 화면"> | <img src="docs/screenshots/03-confirm.png" width="260" alt="받는 사람과 금액을 확인하도록 안내하는 화면"> |

**세 은행 앱 나란히 보기**

![생김새가 다른 가상 은행 앱 세 개를 나란히 보여주는 시연 화면](docs/screenshots/04-demo.png)

## 무엇을 만들었나

| | 내용 |
|---|---|
| 연습장 | 가상 은행 화면에서 '손주에게 용돈 보내기'를 안내(코치마크)대로 따라 하고, 이어서 혼자 해 보는 흐름. 진짜 돈·개인정보는 쓰지 않음 |
| 공용 가이드 모듈 | 은행 앱마다 생김새와 순서가 달라도, **연결표**(할 일 ↔ 화면 요소)만 바꾸면 같은 안내가 돌아가는 엔진 |
| AI 연결표 | 처음 보는 은행 앱의 화면 구조를 읽어 AI가 연결표 초안을 만들고, **사람이 승인해야** 쓰임. 돈이 오가는 단계는 AI 확신도가 낮으면 안내 대신 "가족이나 상담원에게 물어보세요" |
| 측정 | 익명 이벤트로 단계별 막힘·완료율을 관리자 화면에서 확인 |

## 기술 구성

- **프론트**: Next.js 16 · React 19 · TypeScript · Tailwind 4 · Vitest — Vercel
- **백엔드**: Java 17 · Spring Boot 4 · JPA · Flyway — Render (Docker, 무료 512MB)
- **DB**: PostgreSQL 16 — Neon
- **AI**: OpenRouter 무료 모델 (구조화된 JSON 응답), 제공자 교체 가능한 인터페이스

## 문서

- [기획·설계 스펙](docs/planning/specs/2026-12-18-senior-banking-guide-design.md)
- [개발 일지 (작업별 기록·면접 포인트)](docs/portfolio/dev-log.md)
- [AI 연결표 결과](docs/portfolio/ai-mapping-results.md)
- [배포 안내](docs/deploy.md)

## 로컬에서 실행

```bash
docker compose up -d                  # PostgreSQL 16
cd backend && ./gradlew bootRun       # http://localhost:8080 (dev 프로필)
cd frontend && npm install && npm run dev   # http://localhost:3000
```
