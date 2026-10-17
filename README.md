# Flow

협업 웹사이트의 회원가입·로그인 기반입니다.

## 학습 사이트는 별도 저장소에서 관리

코드·영어·일본어 공부 화면은 [flow-study](https://github.com/seopyi/flow-study)로 분리했습니다. Windows 폴더는 `C:\Androidapp_Project_Personal\flow-study`입니다. 실행·Docker·개인 메모·백업 안내는 [학습실 README](https://github.com/seopyi/flow-study#readme)를 따릅니다. 로컬 주소는 **http://localhost:2010/** 그대로입니다.

이 저장소는 공부 대상 Flow 협업 앱의 프론트·서버를 관리합니다. 학습실은 지정한 실제 코드 18개와 원본 버전을 보관해 독립적으로 빌드합니다. 이곳의 코드를 바꾼 뒤 공부 자료에도 반영하려면 학습실 폴더에서 실행합니다.

```sh
npm run sync:flow -- ../flow-code-lab
npm run build
```

학습 설명의 의미도 원본과 대조해 검토합니다. 기존 `study/` workspace와 학습용 Docker 설정은 새 저장소로 옮겼습니다.

- [현재 분리 상태와 이전 학습 진도](docs/HANDOFF.md)
- [호출·반환·화면 변화 그림](docs/study/auth-flow-diagrams.md)
- [설계·필기·면접 학습 노트](docs/portfolio/case_studies/auth-design-study.md)

새 대화에서는 AGENTS.md와 인수인계 문서를 먼저 읽습니다. Git으로 소스를 받아도 제외된 로컬 설정·DB·세션은 함께 이동하지 않습니다. 협업 앱 실행은 아래 안내를 따릅니다.

## 기술 스택

- 프론트엔드: React 19 + TypeScript + Vite
- 백엔드: Java 21 + Spring Boot 4.1.1 + Spring Security
- 데이터베이스: MySQL 8.0 + Spring Data JPA
- 스키마 변경 이력: Flyway
- 인증: HttpOnly·SameSite 쿠키, Spring Session JDBC의 MySQL 영속 세션

Controller → Service → Repository를 생성자 주입으로 연결합니다. 프론트의 API 계약은 frontend/src/types/auth.ts, 인증 요청은 frontend/src/api/auth.ts에 있습니다.

## 로컬 실행 (Windows)

필요한 환경: Node.js 22.13 이상, Java 21, PowerShell 7, MySQL 8.0 설치 바이너리. Maven은 Wrapper가 내려받으므로 전역 설치가 필요 없습니다.

```powershell
npm install
npm start
```

접속: **http://localhost:2005**

npm install은 npm workspaces를 통해 프론트와 실행 보조 도구를 함께 설치합니다. 의존성 잠금 파일은 루트 package-lock.json입니다.

npm start는 프로젝트 전용 MySQL을 시작하고 프론트를 빌드한 뒤 Spring에 포함하여 포트 2005에서 실행합니다. 창은 백그라운드로 실행됩니다. 처음에는 Maven 및 라이브러리 다운로드 시간이 필요합니다.

```powershell
npm stop        # 이 프로젝트의 웹 서버 종료
npm run dev     # Vite 2005 + Spring API 2006, 화면 변경 자동 반영
npm run db:stop # 이 프로젝트의 MySQL 종료
```

npm run dev 실행 전 이미 실행 중인 앱은 npm stop으로 종료합니다. 개발 모드의 Java 변경은 서버 재시작으로 반영합니다.

## MySQL과 설정

현재 실행 도구는 C:/Program Files/MySQL/MySQL Server 8.0/bin의 바이너리를 사용합니다. 다른 위치에 설치했다면 scripts/mysql.ps1의 경로를 수정합니다.

- 프로젝트 전용 DB: 로컬 3307, data/mysql/에 데이터 저장
- 앱 DB: flow, 격리된 인증 테스트 DB: flow_test
- 최초 실행 시 무작위 비밀번호와 .env 자동 생성
- 실행 중인 기존 MySQL 서비스와 다른 DB의 설정은 변경하지 않음
- .env, data/, 빌드 출력은 Git에서 제외

자동 생성한 .env를 .env.example로 덮어쓰지 마세요. 기존에 직접 관리하는 MySQL을 사용하려면 앱 DB와 테스트 DB 및 전용 계정을 준비하고 환경 예제를 참고해 연결합니다. 이 경우 전용 MySQL 자동 실행 대신 DB_URL 등 환경 설정을 로드하여 Maven Wrapper 또는 실행 JAR로 서버를 시작하세요. 자동 실행 도구는 프로젝트 전용 MySQL 및 현재 Windows 환경을 대상으로 합니다.

## 인증 동작

- 이름·이메일·비밀번호·확인 비밀번호 회원가입, 가입 직후 자동 로그인
- 이메일 소문자 정규화·중복 검사, 입력값 검증
- 기본 로그인 최대 1일, 상태 유지 선택 시 최대 7일
- 선택한 기간을 유휴 만료로도 적용하고 서버에서 절대 만료를 확인
- Spring Security 인증 컨텍스트를 JDBC 세션으로 저장하여 서버 재시작 후 복원
- CSRF 토큰·요청 출처 확인, 인증 시도 횟수 제한, 로그인 시 세션 ID 교체
- 서버가 보호하는 내 계정 API와 로그아웃

비밀번호는 scrypt 해시로 저장합니다. 새 해시는 `{scrypt}` 식별자와 Spring의 비용 인자·salt·계산 결과를 포함하는 형식이며, 현재 생성 정책은 N=32768, r=8, p=3입니다. 비용의 서비스 부하 적정성은 아직 측정하지 않았습니다. 기존 Node의 `salt:hash` 및 `{flow-scrypt}salt:hash`는 당시 설정과 salt 해석 방식으로 검증하고, 정상 로그인 시 새 형식으로 자동 갱신합니다. 저장된 비용으로 검증하므로 이후 정책 변경과 검증 조건을 분리할 수 있습니다. 비밀번호 원문은 저장하지 않습니다.

자동 갱신은 이전 해시가 DB에 그대로 있을 때만 수행합니다. 동시에 다른 요청이 비밀번호를 바꿨다면 해당 로그인을 거부하고 재시도를 요구하여 변경된 값을 덮어쓰지 않습니다. 로그인하지 않은 기존 계정의 해시는 그대로 남으며, 비밀번호 재설정은 별도 구현 범위입니다.

## 기존 계정 이전과 복구

기존 SQLite는 data/flow.sqlite에 보존되어 있습니다. 최초 Node 소스와 일관된 DB 백업은 data/legacy-backup/에 있습니다. 새 서버 시작 시 기존 계정만 MySQL로 이전하며 이메일이 이미 있으면 건너뜁니다. 기존 SQLite는 읽기 전용으로 접근합니다.

기존 Node 세션은 Spring 세션과 형식이 달라 이전하지 않습니다. **기존 계정으로 한 번 다시 로그인해 주세요.**

복구가 필요하면 새 앱을 종료하고 백업 소스·실행 설정을 복원하여 기존 SQLite를 사용하는 Node 서버를 실행할 수 있습니다. 전환 이후 MySQL에 새로 추가된 데이터는 자동 역이전하지 않습니다.

## 확인

```powershell
npm run check # TypeScript 검사
npm test      # 프론트 빌드 + MySQL flow_test에서 백엔드 verify
npm run build # 프론트와 Spring 실행 JAR 빌드
```

테스트는 가상 계정을 사용하고 해당 테스트 계정만 제거합니다. 기본 인증 흐름, 이전 해시 호환, 정상 로그인 시 자동 갱신, 잘못된 비밀번호의 갱신 차단, 저장된 비용을 이용한 검증 및 동시 변경 보호를 확인합니다. scripts/runtime-check.mjs는 실행 서버에서 테스트용 세션을 만든 뒤 --resume으로 서버 재시작 후 유지 및 로그아웃을 확인하는 보조 도구입니다. 실행 전 scripts/env.ps1로 프로세스 환경을 로드해야 합니다.

서버 로그: data/runtime/backend.log 및 backend.error.log. MySQL 로그도 같은 폴더에 저장됩니다. 서버는 data/runtime/flow-backend-running.jar 복사본으로 실행하여 Windows에서 실행 중인 JAR 잠금이 backend/target의 재패키징을 막지 않도록 합니다. 새 코드는 서버 재시작 후 반영됩니다.

디자인 및 반응형 화면 검증은 사용자가 맡습니다. 이메일 인증·비밀번호 재설정·팀·프로젝트 기능은 아직 포함하지 않습니다. 배포할 때는 실제 HTTPS APP_ORIGIN, DB 연결 및 프록시 구성을 적용해야 합니다. HTTPS origin이면 Secure 쿠키가 활성화됩니다. 실행 도구의 DB·서버 호스트는 로컬 접속으로 제한됩니다. IP별 시도 제한은 프로세스 메모리에 저장되어 재시작 시 초기화되며, 다중 서버 환경의 공유 제한은 별도 구성해야 합니다.

## 결정 기록

- [최초 Node 인증 기반](docs/decision_log/2026-10-08-local-auth-foundation.md)
- [최종 Spring 스택 선택 및 검증](docs/decision_log/2026-10-08-spring-stack-selection.md)
- [승인된 전환 계획](docs/refactoring/2026-10-08-react-spring-mysql.md)

## 기여와 Git 관리

브랜치·기능별 커밋·PR·병합은 [Git 작업 규칙](docs/git-workflow.md)을 따릅니다. PR 자동 검사와 템플릿을 제공하며 기존 원격 이력은 보존합니다.
