# Working AI Supabase 테스트 환경

- 브랜치: supabase-dev (main 운영 환경과 분리)
- 프로젝트: workingai-dev (서울)
- 테스트 진입: /supabase-test.html
- 운영 Google Sheets/GAS의 실제 가입 데이터 및 API 키는 아직 이전하지 않음.
- 가상 계정만 사용. 개인접속코드는 12자 이상. 인증 결과는 기존 페이지 경로만 표시하고 실제 HTML 보호/자동 이동은 다음 단계.
- 기존 수강생용 짧은 코드 이전 방식, 추가 수강 연결, 관리자 화면, 자료 권한 및 기존 실습/API는 후속 구현 대상.
- SQL과 Edge 함수 소스는 버전 관리용. Supabase CLI 미설치 상태에서 공식 MCP migration으로 테스트 프로젝트에 적용함.
- 운영 전환 전에 rate limiting, token/session 정책, 가입 허가, 기존 데이터 이전 및 권한 테스트를 재검토.
- main에 병합하지 말 것. Vercel Preview 배포에서 검증 후 승인받아 운영 전환.

- Vercel preview 전용 라우팅: 기존 GAS 페이지로 들어가지 않게 테스트 화면 및 필수 정적 파일만 허용. 운영 배포 전에 main 라우팅과 통합할 것.
- 테스트 결과: 4가지 과정 신규 가입/로그인/세션 검증/로그아웃, 다른 클래스 및 중복 가입 거부 확인. RLS와 익명/인증 클라이언트의 직접 조회 차단 확인.
- 자동 RLS 이벤트 트리거 함수의 일반 사용자 EXECUTE 권한은 별도 migration으로 회수.
