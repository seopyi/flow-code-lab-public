# 협업 웹사이트의 최종 스택 선택

## Problem / Evidence

전환 전 앱은 Node.js 기본 HTTP 서버·정적 JavaScript·SQLite의 초기 인증 구현이었다. 사용자는 이 협업 웹사이트를 취업 준비용 프로젝트로 확장하려 하며, NestJS는 어느 정도 이해하고 있다고 밝혔다. DI와 계층 설계가 Spring과 유사하다는 점을 고려한 뒤 React·TypeScript·Spring Boot·MySQL 조합을 명시적으로 선택했다. 기존 계정 1개와 인증 동작을 보존하면서 구조를 바꾸는 것이 실제 문제였다.

## Goal / Requirements

선택한 스택으로 기존 회원가입·로그인·로그아웃·계정 조회를 옮기고, 향후 협업 기능을 추가하기 좋은 기능별 구조를 마련한다. 사용자 접속 포트 2005, 계정 데이터 보존, 기본 로그인 유지 동작을 요구사항으로 삼는다. 사용자가 디자인 검증을 맡으므로 AI 검증은 빌드·런타임·인증 흐름에 한정한다.

## Alternatives

- 초기 Node.js·SQLite 구성 유지: 추가 환경 구성 없이 실행 가능하나 사용자가 최종 선택한 학습 스택과 다르다.
- React·TypeScript·NestJS·관계형 DB: 사용자의 기존 NestJS 이해를 활용하고 언어를 통일할 수 있다.
- React·TypeScript·Java/Spring Boot·MySQL: Java/Spring 기반 회사의 요구 기술을 학습할 수 있으나 Java·Spring·JPA에 대한 추가 학습과 실행 환경 구성이 필요하다.

## Decision / Trade-offs

사용자는 React + TypeScript + Vite, Java + Spring Boot, MySQL, Spring Data JPA, Spring Security와 세션·HttpOnly 쿠키를 확정했다. Node.js 학습이 불필요해지거나 Spring이 무조건 더 우수하다는 결론은 아니다. DI·Controller/Service 분리 경험은 이전할 수 있지만 실행 모델과 DB 접근 도구는 별도 학습이 필요하다. 채용 가능성 개선 및 전환 학습 시간은 Not measured.

## User Contribution / AI Assistance

사용자가 포트 2005, 인증 우선 구현, 디자인 검증 제외, 중소기업을 포함한 첫 취업 목표, 기존 NestJS 이해 및 최종 Spring 선택을 제시하고 “구현시작해”로 계획 실행을 승인했다. AI는 전환 계획 작성, React·Spring 구현, 로컬 DB 구성, 데이터 이전 및 아래 검증을 수행했다.

## Implementation

2026-10-08에 [승인된 전환 계획](../refactoring/2026-10-08-react-spring-mysql.md)을 완료했다.

- [React 인증 요청](../../frontend/src/api/auth.ts)과 [라우팅](../../frontend/src/App.tsx): 기존 한국어 화면을 React 19·TypeScript로 옮기고 CSRF 토큰·쿠키 인증을 연결했다. npm workspaces와 루트 잠금 파일을 사용한다.
- [인증 Controller](../../backend/src/main/java/dev/flow/auth/AuthController.java), [Service](../../backend/src/main/java/dev/flow/auth/AuthService.java), [Repository](../../backend/src/main/java/dev/flow/user/AccountRepository.java): Java 21·Spring Boot 4.1.1에서 입력 검증과 계정 저장을 계층으로 분리했다. 기존 API 계약을 유지하고 CSRF 조회 API를 추가했다.
- [보안 설정](../../backend/src/main/java/dev/flow/security/SecurityConfig.java): Spring Security 인증 컨텍스트 명시적 저장, 세션 ID 교체, CSRF·출처 확인, HttpOnly/SameSite 쿠키 및 JDBC 세션을 적용했다. 기본 1일·선택 시 7일의 유휴·절대 만료를 구현했다.
- [DB 변경 이력](../../backend/src/main/resources/db/migration/V1__accounts_and_sessions.sql): Flyway로 계정·세션 테이블을 생성하고 JPA는 스키마를 검증한다. 기존 MySQL 설치 바이너리로 프로젝트 전용 인스턴스를 3307에서 실행하며 무작위 비밀번호는 제외된 로컬 설정에 저장한다.
- [계정 이전](../../scripts/migrate-legacy.mjs)과 [해시 호환](../../backend/src/main/java/dev/flow/security/FlowPasswordEncoder.java): SQLite를 읽기 전용으로 조회하고 이메일이 없는 계정만 이전한다. 기존 salt의 UTF-8 문자열 해석을 유지한다. 기존 Node 소스와 일관된 SQLite 백업을 보존했다.
- [실행 도구](../../scripts/run.ps1): 기본 실행은 React 빌드 결과를 Spring에 포함하여 2005에서 제공한다. 개발 구성은 Vite 2005·Spring 2006을 사용한다.

개인정보·비밀번호 해시·접속 비밀은 이 기록에 포함하지 않는다.

## Verification / Result

2026-10-08 검증 결과:

- 프론트 TypeScript 검사와 Vite 빌드 성공. Maven Wrapper의 verify 및 실행 JAR 패키징 성공.
- [MySQL HTTP 인증 테스트](../../backend/src/test/java/dev/flow/FlowApplicationTests.java)와 [해시 호환 테스트](../../backend/src/test/java/dev/flow/security/FlowPasswordEncoderTest.java): 총 2개, 실패 0·오류 0·건너뜀 0. 별도 flow_test DB에서 가입·내 계정·중복 거부·출처/CSRF 거부·잘못된 비밀번호·로그아웃·로그인 유지 쿠키를 확인했고 가상 계정만 제거했다. 합성 Node scrypt 해시를 Java로 검증했다.
- [실행 서버 확인](../../scripts/runtime-check.mjs): 실제 2005에서 가입과 인증 요청 성공. 서버를 재시작한 뒤 같은 세션으로 내 계정 조회 성공, 로그아웃 후 401 확인. 가상 검증 계정과 임시 세션 자료는 제거했다. `/login`, `/signup`은 HTTP 200이었다.
- [이전 결과 확인](../../scripts/verify-import.mjs): 기존 계정 1개의 이름·해시·생성 시각이 일치했다. 재실행 시 추가 0개·기존 1개로 중복 이전을 피했다. 원본 SQLite와 백업을 보존했다.
- 별도 MySQL 연결 성공, 기존 MySQL80 서비스는 계속 실행 중이었다. Spring 서버를 2005에서 실행 상태로 전달했다.

디자인·브라우저 상호작용 전체 검증은 사용자 요청에 따라 제외했다. 부하·성능·다중 서버 동작과 채용 효과는 Not measured. Git 저장소가 없으므로 커밋·추적 상태는 Unknown이며 결정 기록은 `.gitignore` 제외 대상이 아니다.

## Failed Attempts and Changes

- 루트 postinstall에서 프론트 설치를 호출하는 방식은 Windows npm에서 설치를 반복했다. npm workspaces와 루트 공용 잠금 파일로 바꾸고 설치·빌드 성공을 확인했다.
- Jackson 3에서 로그인 요청의 생략된 primitive boolean 필드가 400을 만들었다. `remember`를 nullable Boolean으로 받고 생략 시 false를 적용했다. 유지 옵션을 생략한 정상 로그인 테스트가 통과했다.
- 초안 JDBC 세션의 principal 길이 100은 이메일 최대 길이 254와 달랐다. 실제 사용자 DB 적용 전에 스키마를 254로 맞추고 비어 있는 전용 테스트 DB만 재생성했다. 최종 스키마의 Flyway·JPA 검증이 통과했다.

## Remaining Risks / Retrospective

기존 scrypt 호환과 MySQL 영속 세션은 위 방법으로 확인했다. Node 세션 자체는 Spring 형식으로 이전하지 않으므로 기존 사용자는 한 번 다시 로그인해야 한다. 현재 실행 보조 도구는 Windows·설치된 MySQL 바이너리를 전제로 한다. 공개 배포의 HTTPS·origin·프록시 설정, 이메일 소유 확인·비밀번호 재설정, 다중 서버의 공유 요청 제한은 향후 범위다. 설계 경험의 이전 가능성은 선택 이유이고, 학습 속도나 취업 효과를 실측한 결과는 아니다.

## Follow-up / Design Review Evidence

### 2026-10-12: 비밀번호 설계 학습 중 확인한 제약 — 변경 전 검토

사용자는 초기 AI 구현을 바탕으로 대안·실패 상황·설계 이유까지 직접 이해하며 웹·모바일 서비스를 설계하기를 원한다고 명시했다. 코드 검사상 `FlowPasswordEncoder`는 기존 Node 해시 호환을 위해 scrypt `N=32768, r=8, p=1`과 기존 salt 문자열 해석을 유지한다. 저장 형식에는 비용 인자가 없고 코드에 고정되어 있다.

확인한 OWASP scrypt 권고에는 같은 N·r의 `p=3` 조합이 있으며 현재 조합은 이에 미치지 않는다. 기존 계정 호환은 적정 비용의 근거가 아니다. 적정 비용·동시 부하·로그인 지연은 Not measured. 새 정책과 기존 해시의 버전 구분·재해시 이전 설계는 Pending이며 서버 코드는 변경하지 않았다. 기존 테스트 통과를 비용 설정의 적정성 검증으로 해석하지 않는다.

관련 코드: [해시 구현](../../backend/src/main/java/dev/flow/security/FlowPasswordEncoder.java), [호환 테스트](../../backend/src/test/java/dev/flow/security/FlowPasswordEncoderTest.java). 참고: [OWASP scrypt 설정](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#scrypt).

### 2026-10-12: 비용을 저장하는 형식과 로그인 시 자동 갱신 적용

**문제·요구사항:** 기존 형식에 비용이 없으므로 검증 상수만 바꾸면 정상 비밀번호도 검증에 실패한다. 기존 계정을 유지하면서 신규 저장 정책을 적용하고, 정상 비밀번호 검증 후에만 기존 해시를 교체해야 한다. 사용자가 실제 코드 변경과 Obsidian의 실제 코드·변경 이유 기록을 요청했다.

**대안·결정:** 상수만 변경하는 방법은 기존 로그인 호환을 깨고, 이전 설정을 계속 생성하는 방법은 확인한 비용 검토 사항을 해결하지 못한다. 모든 계정에 비밀번호 재설정을 요구할 수도 있지만 이번 변경에는 필수적이지 않다. Argon2id 전환은 추후 대안으로 남기고 scrypt의 형식·비용 이전부터 처리했다. AI가 아래 구현을 작성했으며 사용자 판단으로 알고리즘 최적성이 입증됐다고 해석하지 않는다.

- [FlowPasswordEncoder](../../backend/src/main/java/dev/flow/security/FlowPasswordEncoder.java): 신규 저장은 Spring `SCryptPasswordEncoder(32768, 8, 3, 64, 16)`의 파라미터 포함 형식에 `{scrypt}`를 붙인다. `{flow-scrypt}`와 무접두사 Node 형식은 고정된 이전 조건으로 읽는다. 표준 형식은 저장된 비용으로 검증하고 `upgradeEncoding`으로 재생성 필요 여부를 판단한다. 알 수 없는 형식·범위 밖 비용·잘못된 길이는 비싼 계산 전에 거부한다.
- [SecurityConfig](../../backend/src/main/java/dev/flow/security/SecurityConfig.java): `DaoAuthenticationProvider`에 `UserDetailsPasswordService`를 연결했다. 프레임워크가 비밀번호 검증에 성공한 경우에만 신규 해시를 생성하고 갱신 서비스를 호출한다.
- [PasswordUpgradeService](../../backend/src/main/java/dev/flow/security/PasswordUpgradeService.java)와 [AccountRepository](../../backend/src/main/java/dev/flow/user/AccountRepository.java): 이전 해시를 조건으로 갱신한다. MySQL의 대소문자 무시 정렬 규칙을 피하려고 해시는 `CAST(... AS BINARY)`로 정확히 비교한다. 동시 변경 시 갱신하지 않고 인증 예외를 내어 새 로그인 세션 생성을 막는다.

**검증·결과:** `npm test` 성공. Encoder 단위 테스트 3개와 실제 HTTP·격리 MySQL 테스트 3개, 총 6개 실패 0·오류 0·건너뜀 0. 이전 두 형식·낮은 비용의 표준 형식 로그인 후 DB 자동 갱신, 오입력 시 DB 불변, 다음 정상 로그인 시 불필요한 재해시 없음, p=3 저장값의 p=4 정책 검증·업그레이드 판단, 잘못된 형식 거부, 다른 비밀번호 및 대소문자만 다른 해시로의 동시 변경 보호를 확인했다. 동시 변경 테스트는 읽기와 쓰기 사이의 값 변경을 순차적으로 재현했으며 실제 병렬 부하 실험은 하지 않았다.

2005 실행 후 `/login`, `/api/auth/csrf` HTTP 200 및 시작 오류 로그 0바이트를 확인했다. 기존 계정 이전은 추가 0개·기존 1개였으며 실제 사용자 비밀번호를 이용한 로그인은 수행하지 않았다. 테스트는 합성 계정으로만 수행했다.

**실패와 수정:** 처음 `verify`에서 테스트는 통과했으나 실행 중인 target JAR의 Windows 파일 잠금 때문에 재패키징이 실패했다. [실행 스크립트](../../scripts/run.ps1)를 runtime 복사본 실행으로 변경했다. 서버를 재시작한 뒤 실행 상태에서 Maven package 성공을 확인했다.

**제약·회고:** 비용 정책은 OWASP의 제시 조합을 참고한 선택이며 실제 로그인 지연·최대 동시 부하·서비스에 적정한 비용은 Not measured. 신규 정책의 계산 작업은 이전 p=1보다 많다. 로그인하지 않은 계정은 이전 형식으로 남고, 이전 형식 판독 코드는 당분간 유지한다. 허용 비용 범위 밖 정책은 파서와 검증을 함께 변경해야 한다. 여러 비용 인자를 반대 방향으로 바꾸는 정책은 자동 판단에 맡기지 않고 별도 검토해야 한다. 동시 정상 로그인끼리도 갱신 경쟁에서 진 요청은 재시도가 필요할 수 있다. DB 갱신 장애 시 인증을 완료하지 않는 정책이며 별도 장애 주입은 Pending. 웹 세션·모바일 인증의 최종 재설계는 이번 변경 범위에 포함하지 않았다.

참고: [Spring SCryptPasswordEncoder](https://docs.spring.io/spring-security/site/docs/current/api/org/springframework/security/crypto/scrypt/SCryptPasswordEncoder.html), [UserDetailsPasswordService](https://docs.spring.io/spring-security/site/docs/current/api/org/springframework/security/core/userdetails/UserDetailsPasswordService.html). Obsidian의 이전 코드 노트는 변경 전 기록으로 보존하고, 별도 03 노트에 실제 변경 후 소스와 흐름을 기록했다.

## Related Records / Sources

- [최초 로컬 인증 기반](2026-10-08-local-auth-foundation.md): 당시 최소 의존성 선택의 배경과 검증 결과를 보존한다.
- [Spring Boot 공식 시스템 요구사항](https://docs.spring.io/spring-boot/system-requirements.html)
- [Spring Security 세션 관리](https://docs.spring.io/spring-security/reference/servlet/authentication/session-management.html)
- [Spring Session JDBC 구성](https://docs.spring.io/spring-session/reference/configuration/jdbc.html)
