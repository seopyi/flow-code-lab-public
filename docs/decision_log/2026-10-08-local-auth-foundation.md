# 로컬 협업 웹사이트의 인증 기반

후속 선택: [Spring 기반 최종 스택](2026-10-08-spring-stack-selection.md). 이 문서는 최초 Node 구현의 선택 이유와 당시 검증 이력을 보존한다. 2026-10-08에 새 스택으로 전환했으며 아래 내용은 최초 구현의 기록이다.

## Problem / Evidence

작업 폴더가 비어 있었으며 기존 서버, 프런트엔드, 데이터베이스 및 Git 메타데이터가 없었다. 사용자 요구는 포트 2005의 협업 웹사이트와 기본 회원가입·로그인이다.

## Goal / Requirements

한국어 회원가입·로그인, 서버의 입력값 검증, 영속 계정 저장, 로그인 유지, 로그아웃, 인증된 사용자 화면을 구현한다. 사용자 후속 요청에 따라 디자인 검증은 사용자가 맡고, 구현 확인은 구문 오류와 인증 실행 흐름에 한정한다.

## Alternatives

- 프런트엔드 프레임워크와 별도 인증 서버: 향후 기능 확장에 유리하지만 초기 범위보다 설치·구성 부담이 크다.
- 브라우저 저장소의 계정 처리: 간단한 화면 시연에는 가능하지만 서버 인증과 영속 계정 저장 요구를 만족하지 않는다.
- Node.js 기본 HTTP 서버와 파일 SQLite: 별도 패키지나 DB 서비스 없이 현재 요구를 구현할 수 있다.

## Decision / Trade-offs

Node.js 기본 HTTP 서버, 정적 HTML/CSS/JavaScript 및 내장 SQLite를 선택했다. 현재 환경 Node.js 22.15.0에서 SQLite 3.49.1 사용을 직접 확인했다. Node.js 22.13 이상이 필요하며 이 버전대의 내장 SQLite는 실험적 API이다. 동기 DB 호출과 단일 프로세스의 메모리 기반 요청 제한은 로컬 초기 구현에 적합하지만 고부하·다중 서버 환경 검증을 대신하지 않는다. 성능 비교는 Not measured.

## User Contribution / AI Assistance

사용자가 협업 웹사이트라는 방향, 인증 우선 구현, 포트 2005를 지정했다. 이후 디자인 확인을 직접 맡겠다고 명시하고 AI의 검증 범위를 런타임 및 디버깅으로 좁혔다. AI는 초기 구조 선택, 인증 구현, 문서 작성 및 실행 확인을 수행했다.

## Implementation

최초 소스는 새 구현 검증 후 실행 경로에서 제거하고 로컬 복구용 백업에 보관했다. 백업과 계정 DB는 버전 관리 제외 대상이다.

- 당시 `server.js`: scrypt 비밀번호 해시, 무작위 세션과 토큰 해시 저장, 만료 및 로그아웃, origin 검증, IP별 시도 제한, 고정 정적 파일 경로.
- 당시 `public/index.html`, `public/auth.js`: 회원가입·로그인과 오류 안내.
- 당시 `public/workspace.html`, `public/workspace.js`: 인증된 사용자 정보와 로그아웃.
- 당시 `package.json`: 기본 포트 2005, 개발 자동 재시작, 구문 및 인증 흐름 확인.
- 당시 `test/auth.test.js`: 실제 HTTP 요청과 임시 파일 데이터베이스 사용.

## Verification / Result

2026-10-08에 `npm run check`가 성공했다. `npm test`의 인증 실행 시나리오 1개가 통과했고 실패는 0개였다. 회원가입, 이메일 정규화·중복 거부, 비밀번호 확인, 잘못된 출처 거부, 비로그인 접근 차단, 잘못된 비밀번호 거부, 서버 재시작 후 세션 복원, 세션 만료 및 로그아웃 후 접근 차단을 실제 HTTP 요청으로 확인했다. 테스트는 임시 데이터베이스를 사용했고 실제 앱 계정 데이터는 변경하지 않았다. 변경된 서버를 다시 시작한 뒤 포트 2005의 `/login`, `/signup`에서 HTTP 200 응답을 확인했다. 부하·성능·다중 프로세스·전체 브라우저 자동화는 Not measured. Git 저장소가 없으므로 커밋 및 추적 상태는 Unknown. 결정 기록은 프로젝트 안에 저장되며 `.gitignore`의 제외 대상에 포함되지 않는다.

## Failed Attempts and Changes

브라우저 확인 도중 사용자가 디자인 검증을 제외하도록 요청했다. 그 이후 화면 검증을 중단하고 인증 실행 확인으로 범위를 조정했다. JSON 입력은 개별 네트워크 청크가 한글 문자 중간에서 분리되어도 정상 처리하도록 바이트를 합친 뒤 UTF-8로 디코딩한다.

## Remaining Risks / Retrospective

공개 서비스 운영 검증은 하지 않았다. HTTPS 및 실제 서비스 origin 설정, 이메일 소유 확인, 비밀번호 재설정은 향후 배포 범위에서 필요하다. 요청 제한은 서버 재시작 시 초기화된다. 팀·프로젝트 협업 기능은 이번 범위 밖이다. 이후 요구가 커지면 인증 라이브러리, DB 접근 계층 및 프런트엔드 구조를 재평가한다.

## Sources

- [Node.js 22.15 SQLite API](https://nodejs.org/download/release/v22.15.0/docs/api/sqlite.html)
- [Node.js 22.15 Crypto API](https://nodejs.org/download/release/v22.15.0/docs/api/crypto.html)
