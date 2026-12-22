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
