## Refactor Plan: React·TypeScript / Spring Boot / MySQL 인증 기반 전환

사용자의 “구현시작해” 승인 후 2026-10-08에 전환을 완료했다. 아래 Current State와 Risks는 계획 당시의 기준이며 체크리스트는 완료 상태다. 실제 결과는 [결정 기록](../decision_log/2026-10-08-spring-stack-selection.md)에 남겼다. 프론트 빌드, MySQL 기반 테스트 2개, 계정 1개 이전, 포트 2005 실행 및 서버 재시작 후 세션 유지 확인이 통과했다. 디자인 검증은 사용자 요청에 따라 제외했다.

### Current State

- `server.js`가 정적 화면, 인증 API, 입력 검증, 세션 및 SQLite 접근을 함께 담당한다.
- `public/index.html`, `public/auth.js`가 `/login`, `/signup` 화면을 구성하고 `public/workspace.html`, `public/workspace.js`가 `/app`을 구성한다.
- 회원가입·로그인·로그아웃·내 계정 API는 `/api/auth/signup`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`이다.
- 가입 데이터는 이름·이메일·비밀번호·비밀번호 확인이며 성공 응답은 `{ user: { id, name, email, createdAt } }`, 오류 응답은 `{ message, field? }`이다.
- 이메일은 소문자로 정규화하고 비밀번호 길이는 8~128자이다. 신규 가입은 자동 로그인한다. 기본 로그인 기간은 1일, 상태 유지 선택 시 7일이다.
- 계정과 세션은 `data/flow.sqlite`에 저장된다. 계획 작성 시 계정 1개와 세션 1개가 존재했다. 개인정보 및 비밀번호 해시는 문서에 기록하지 않는다.
- 비밀번호는 Node scrypt의 salt 문자열과 64바이트 파생키를 `salt:hash`로 저장한다. 기존 계정은 비밀번호 원문 없이 이전해야 한다.
- Node.js 22.15.0과 Java/Javac 21.0.8이 설치되어 있다. Maven/Gradle 전역 명령은 없다.
- MySQL 8.0 서비스가 실행 중이며 설치 폴더가 있다. Docker 명령은 있지만 엔진은 실행 중이 아니다. 기존 MySQL 서비스의 계정 및 데이터베이스 설정을 변경하지 않는다.
- Git 저장소가 없으므로 복구는 파일 백업을 기준으로 한다.

### Target State

- 프론트엔드: React + TypeScript + Vite. 기존 한국어 화면과 CSS를 React 컴포넌트로 옮긴다.
- 백엔드: Java 21 + Spring Boot의 정식 릴리스 + Spring Security. Controller → Service → Repository를 생성자 주입으로 연결한다.
- 데이터: MySQL + Spring Data JPA. 계정 테이블의 이메일 고유 제약을 유지한다. DB 변경 이력은 Flyway로 관리한다.
- 인증: Spring Security의 인증 컨텍스트와 HttpOnly/SameSite 세션 쿠키. Spring Session JDBC로 세션을 MySQL에 보관해 재시작 후 유지한다. 기본 1일·선택 시 7일의 사용자 동작을 유지하고 절대 만료와 유휴 만료 정책을 명시한다.
- CSRF 토큰 조회 및 요청 헤더를 프론트와 함께 연결한다. 인증 성공 시 세션 ID를 교체하고 로그아웃 시 세션을 제거한다. 비인증 API는 JSON 401을 반환한다.
- 개발 접속은 Vite의 2005, 내부 Spring API는 2006으로 두고 `/api` 프록시를 사용한다. 빌드 결과는 Spring에서 제공할 수 있도록 구성하며 단일 실행에서는 Spring이 2005를 사용한다. 사용자 접속 주소는 `http://localhost:2005`이다.
- 프로젝트 전용 MySQL은 가능한 경우 기존 설치 바이너리와 `data/mysql/`을 이용해 로컬 3307에서 별도로 실행한다. 프로젝트용 계정과 무작위 비밀번호를 생성하고 로컬 비밀 설정에 저장한다. 기존 MySQL80 서비스 및 기존 DB는 건드리지 않는다. 3307이 사용 중이면 실행 설정을 조정한다.
- 기존 계정은 읽기 전용 SQLite 조회와 재실행 가능한 일회성 이전 도구로 MySQL에 옮긴다. 기존 Node scrypt를 검증하는 호환 인코더를 마련하고 신규 해시는 알고리즘 식별자를 포함해 저장한다. 원문 비밀번호는 요구하거나 저장하지 않는다.
- 기존 Node 세션은 Spring 세션 형식이 달라 자동 이전하지 않는다. 사용자는 기존 계정으로 한 번 다시 로그인한다.
- 팀·프로젝트·채팅 등 새 기능은 이번 전환에 추가하지 않는다.

### Affected Files

| File | Change Type | Dependencies |
|------|-------------|--------------|
| `frontend/package.json`, `frontend/tsconfig*.json`, `frontend/vite.config.ts`, `frontend/index.html` | create | React·TS 빌드와 2005 프록시; 잠금 파일은 루트 npm workspace 공용 |
| `frontend/src/types/auth.ts`, `frontend/src/api/auth.ts` | create | API DTO 및 CSRF 계약 확정 후 |
| `frontend/src/App.tsx`, `frontend/src/pages/*`, `frontend/src/components/*` | create | API 클라이언트 및 기존 화면 |
| `frontend/src/styles.css`, `frontend/public/favicon.svg` | create/reuse | 기존 스타일과 아이콘 |
| `backend/pom.xml`, `backend/mvnw*`, `backend/.mvn/*` | create | Java 21, 공식 Maven Wrapper |
| `backend/src/main/java/**/FlowApplication.java` | create | 서버 진입점 |
| `backend/src/main/java/**/auth/*` | create | DTO, Controller, Service, 입력 검증 |
| `backend/src/main/java/**/user/*` | create | JPA Entity/Repository, MySQL |
| `backend/src/main/java/**/security/*` | create | 인증·CSRF·세션·해시 호환·요청 제한 |
| `backend/src/main/java/**/common/*` | create | 오류 응답 계약 |
| `backend/src/main/resources/application*.yml`, `db/migration/*` | create | DB 연결·세션·포트·테이블 변경 이력 |
| `backend/src/test/java/**/*` | create | 인증 HTTP 흐름 및 해시 호환 확인 |
| `scripts/run.ps1`, `scripts/mysql.ps1`, `scripts/migrate*.mjs`, MySQL 초기화 보조 스크립트 | create | 프로젝트 DB 및 로컬 실행·데이터 이전 |
| `package.json`, `package-lock.json`, `.env.example`, `.gitignore`, `README.md` | modify | 새 실행 및 빌드·비밀 설정 제외 |
| `server.js`, `public/*`, `test/auth.test.js` | retire after validation | 완료 전에는 원본 백업 유지 |
| `docs/decision_log/*` | update/create | 선택 이유와 실제 검증 결과 |

### Execution Plan

#### Phase 1: Types and Interfaces

- [x] 기존 소스 및 SQLite를 프로젝트 내부의 제외된 백업 위치에 보관한다. SQLite는 일관된 백업 API를 사용하고 기존 DB를 수정하지 않는다.
- [x] 기존 네 가지 인증 API의 URL·필드·상태코드 계약을 DTO/TS 타입으로 정의한다. CSRF 토큰 조회 계약을 추가한다.
- [x] Java 21과 맞는 Spring Boot 정식 릴리스, Maven Wrapper 및 React·TS·Vite 구성을 생성하고 버전을 고정한다.
- [x] 로컬 DB 실행 방식과 환경 설정을 마련한다. 이미 실행 중인 MySQL 서비스의 사용자·포트·DB를 바꾸지 않는다.
- [x] Verify: Java 컴파일과 TS 타입 검사, 전용 MySQL 연결을 확인한다. 이 단계에서는 기존 기능을 제거하지 않는다.

#### Phase 2: Implementation

- [x] MySQL 계정 및 세션 스키마를 변경 이력으로 작성하고 JPA Entity/Repository를 연결한다. 자동 스키마 업데이트 대신 검증을 사용한다.
- [x] 인증 Service와 Controller를 작성한다. 이메일 정규화·고유 제약·확인 비밀번호·비밀번호 길이·오류 메시지를 유지한다.
- [x] Spring Security 인증 컨텍스트의 명시적 저장, 세션 ID 교체, CSRF, 로그아웃, 세션 만료를 구현한다. 로컬 HTTP와 배포 HTTPS의 쿠키 설정을 구분한다.
- [x] 기존 scrypt 형식의 검증 호환성을 확인한다. 신규 저장 형식과 이전 계정 구분을 명시한다.
- [x] 기존 계정을 중복 생성 없이 이전한다. 입력 SQLite는 읽기 전용으로 연다. 검증 로그에는 계정 개수만 출력한다.
- [x] React로 인증 및 계정 화면을 옮기고 CSRF·API 클라이언트를 연결한다. 로그인하지 않은 사용자의 `/app` 진입과 로그인한 사용자의 `/login` 진입을 처리한다.
- [x] Verify: DB에 계정 저장, 가입 직후 인증 및 `/api/auth/me` 응답을 확인한다.

#### Phase 3: Tests

- [x] 기존 인증 시나리오를 새 서버의 실제 HTTP 요청 기반 확인으로 옮긴다. 필요한 범위는 가입·중복·잘못된 비밀번호·보호 API·세션·로그아웃이다.
- [x] 기존 Node 비밀번호 해시가 Java 호환 인코더로 검증되는지 가상의 고정 입력으로 확인한다.
- [x] 실제 MySQL의 격리된 테스트 DB에서 인증 흐름을 확인한다. H2 등의 대체 DB만으로 MySQL 실행 성공을 주장하지 않는다.
- [x] 서버 재시작 후 세션 유지와 로그아웃 후 차단을 확인한다.
- [x] Verify: `npm --prefix frontend run build` 및 `backend/mvnw.cmd -f backend/pom.xml verify`의 성공 여부를 수집한다. 명령 경로는 실제 Wrapper 위치에 맞춘다.
- [x] Verify: 실제 실행 상태에서 `http://localhost:2005/login`, `/signup`의 응답과 `/api/auth/me`의 비인증 응답을 확인한다. 디자인·스크린샷·반응형 UI 검증은 사용자 요청에 따라 하지 않는다.

#### Phase 4: Cleanup

- [x] 새 스택 검증이 성공한 후 기존 Node 서버·정적 화면·Node 전용 테스트를 실행 경로에서 제거하고 복구용 백업을 보존한다.
- [x] 루트 실행 명령과 프론트 빌드·서버 실행 절차를 연결하고 실제 기본 접속 포트를 2005로 확인한다.
- [x] README와 환경 예제에 Java·MySQL·세션·최초 실행·기존 계정 재로그인을 명시한다.
- [x] 새로운 결정 기록을 작성하고 초기 Node 선택 기록을 보존·교차 연결한다. 미확인 내용은 Pending, 미측정 성능은 Not measured로 기록한다.
- [x] Final validation: 프론트 빌드·백엔드 verify 및 2005에서 최소 인증 실행 확인을 한 번 수행하고 서버를 실행 상태로 전달한다.

### Rollback Plan

If something fails:
1. 새 프로젝트 서버와 프로젝트 전용 MySQL 프로세스만 종료한다. 기존 MySQL80 서비스는 종료하지 않는다.
2. 백업한 루트 실행 설정과 기존 Node 소스를 복원한다.
3. 원래 SQLite 파일은 수정하지 않았으므로 기존 DB 경로로 Node 서버를 2005에서 시작한다.
4. 이전 MySQL 데이터는 덮어쓰거나 삭제하지 않는다. 새 스택에서 작성된 데이터가 있다면 이를 먼저 보존하고 자동 역이전 성공을 주장하지 않는다.
5. 실패 원인과 완료된 단계는 결정 기록에 남긴다. 문제를 해결한 뒤 같은 단계부터 재개한다.

### Risks

- 기존 계정의 scrypt salt는 원시 salt 바이트가 아니라 UTF-8 hex 문자열이다. 호환 구현에서 이 차이를 반영하고 검증한다.
- Node 쿠키와 Spring 세션은 호환되지 않는다. 계정은 이전하지만 한 번의 재로그인이 필요하다.
- Spring 인증 컨텍스트 저장을 누락하면 첫 응답 이후 로그인이 풀릴 수 있다. 후속 요청과 재시작 확인을 수행한다.
- JDBC 세션과 JPA 계정 스키마의 초기화 순서를 명확히 하고 테이블을 중복 생성하지 않는다.
- MySQL 접속 정보가 아직 없고 Docker 엔진도 실행 중이 아니다. 별도 데이터 디렉터리의 로컬 MySQL을 우선 사용한다. 기존 DB 설정을 덮어쓰는 방식으로 해결하지 않는다.
- 새 MySQL 및 서버 포트가 이미 사용 중이면 관련 프로세스를 임의 종료하지 않고 내부 포트 설정을 바꾼다. 사용자 접속 2005는 유지한다.
- 기존 저장소에 Git 메타데이터가 없으므로 기존 코드 삭제 전에 파일 백업과 복구 경로를 확보한다.
- 성능 개선과 채용 효과는 측정하지 않았다. 이번 전환은 사용자가 선택한 학습·취업 목표에 맞춘 구조 변경이다.

