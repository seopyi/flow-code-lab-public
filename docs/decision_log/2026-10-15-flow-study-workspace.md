# 실제 코드와 연결한 별도 학습 사이트

## Problem / Evidence

사용자는 Flow를 실제 코드로 학습하면서 파일 간 호출뿐 아니라 인자, 반환값, 돌아온 다음 줄, 조건 분기와 오류 응답을 함께 읽기를 원했다. 대화의 정적 그림과 문서는 보존되어 있지만 패드에서 단계와 소스를 오가며 공부할 화면은 없었다. 사용자가 같은 폴더에 웹사이트를 만들고 향후 Git으로 옮기길 요청했으며, 구현 전에 기술 스택을 설명하라고 했다.

관련 배경: [인수인계](../HANDOFF.md), [보존한 그림](../study/auth-flow-diagrams.md), [기존 Spring 스택 선택](2026-10-08-spring-stack-selection.md). 기존 협업 앱의 인증 구현을 다시 설계하는 요청은 아니다.

## Goal / Requirements

- 패드에서 읽을 수 있는 학습 화면과 터치 가능한 단계 선택.
- 실제 소스와 정확한 코드 위치, 전달값·반환값·후속 코드 연결.
- 회원가입·로그인·세션 확인의 정상 경로와 실패 분기.
- 설계 이유·비용·면접 설명과 개인 필기.
- 같은 저장소에서 빌드·실행·다른 PC로 이동 가능.
- 기존 Flow API·DB와 분리하여 학습 화면 때문에 Spring·MySQL을 구동하지 않아도 됨.

## Alternatives

1. 기존 App에 학습 Route 추가: 기존 화면과 배포를 공유하지만 App의 /me 확인과 인증·런타임에 학습 화면이 결합된다.
2. 별도 React·TypeScript·Vite 정적 앱: 기존 프론트 기술을 사용하면서 실행·포트를 분리한다. 빌드·학습 데이터 관리는 하나 더 생긴다.
3. Spring API·DB를 새로 붙인 학습 서비스: 메모 동기화 등을 구현할 수 있으나 인증·데이터 관리·배포 범위가 늘어난다.
4. 정적 문서·Mermaid만 제공: 단순한 배포가 가능하지만 단계 선택과 실제 코드 강조·필기 연결을 별도 구성해야 한다.

## Decision / Trade-offs

같은 npm workspace에 [study](https://github.com/seopyi/flow-study/blob/main/package.json)를 추가했다. React·TypeScript·Vite와 CSS를 사용하고 새 데이터 API·DB는 만들지 않았다. 단계 선택은 React 상태와 URL hash, 다이어그램은 DOM 버튼과 SVG 연결선을 사용한다. 별도 그래프 패키지나 외부 이미지·글꼴 다운로드에 의존하지 않는다.

로컬 2010에서 개발하거나 정적 빌드 결과를 Node 정적 서버로 제공한다. 이는 학습 콘텐츠를 제공하는 파일 서버이며 계정·메모용 백엔드 API는 아니다. 기존 Flow의 2005·2006은 유지한다. 외부 Sites 등록·호스팅은 사용자가 요청한 로컬/Git 작업 범위에 포함하지 않았다.

[소스 생성 도구](https://github.com/seopyi/flow-study/blob/main/scripts/sources.mjs)는 명시한 18개 파일만 빌드 입력으로 만든다. 각 단계의 문자열 앵커로 실제 줄을 찾고 코드 변경에 따라 위치를 갱신한다. 설명과 호출 경로는 검토해 작성한 데이터이며 AST 분석·런타임 계측·Java 프레임워크 내부 코드 자동 추출은 아니다. 앵커가 남아 있어도 설명 의미가 맞는지는 사람이 검토해야 한다.

메모·읽음은 localStorage, 기기 이동은 확인 후 JSON 가져오기·내보내기로 처리한다. 서버 관리가 없지만 기기·주소·브라우저 간 자동 동기화가 없고 브라우저 데이터 삭제 시 손실될 수 있다. 동기화 서버나 계정 기능은 추후 별도 판단이다.

## User Contribution / AI Assistance

사용자는 학습 대상, 호출·반환·후속 코드 중심 설명, 패드 접속, 설계 트레이드오프 학습, 같은 폴더에 구현해 향후 Git으로 이동하는 목표를 제시했다. 기술 스택을 먼저 설명하고 구현하라고 승인했다. AI는 현재 구조를 조사하고 대안을 비교한 뒤 별도 정적 앱 구성을 설명했으며 코드·학습 데이터·실행 도구·테스트·문서를 작성하고 검증했다. 사용자가 직접 전체 구현·검증했다고 표현하지 않는다.

## Implementation

- [학습 경로](https://github.com/seopyi/flow-study/blob/main/src/lessons.ts): 3개 주제·10개 시나리오·공유 단계 포함 고유 단계 78개. 정상 경로 단계 수는 가입 38, 로그인 33, 세션 확인 16이다.
- [학습 화면](https://github.com/seopyi/flow-study/blob/main/src/App.tsx): 호출·반환 연결선, 실제 코드 강조·전체 파일, 입력·결과·다음 실행, 설계 탭, 관련 주제로 이동, 메모·읽음·가져오기·내보내기.
- [소스 위치](https://github.com/seopyi/flow-study/blob/main/src/model.ts): 실제 파일 문자열로 위치를 찾아 행 번호 생성. 같은 문장이 logout과 establish에 반복되는 경우 scope로 구분.
- [설계 설명](https://github.com/seopyi/flow-study/blob/main/src/designs.ts): 계층·DI·DTO·UNIQUE·트랜잭션·세션·해시 갱신·오류·프론트 상태의 비용과 경계.
- [학습 기록](https://github.com/seopyi/flow-study/blob/main/src/storage.ts): 버전·형식·크기·항목 검사 후 확인된 파일을 합친다. 같은 항목은 가져온 메모로 대체하고 읽음은 합집합.
- [실행 도구](https://github.com/seopyi/flow-study/blob/main/scripts/study.ps1): 숨김 백그라운드 실행, 프로젝트 경로와 Node 명령을 확인한 PID만 종료. 실행 정보·로그는 제외된 data/runtime에 저장.
- [파일 서버](https://github.com/seopyi/flow-study/blob/main/scripts/serve.mjs): study/dist만 GET/HEAD로 제공. .env·DB·원본 디렉터리를 런타임에 임의 조회하는 API 없음.

## Verification / Result

2026-10-15 수행한 현재 검증:

- `npm run study:build`: 실제 소스 생성, TypeScript 검사, 아래 테스트 10개, Vite 빌드 성공. 소스 앵커 불일치도 빌드 단계에서 실패하도록 연결했다.
- [Node 테스트](https://github.com/seopyi/flow-study/blob/main/test/content.test.ts): 10개 통과. 실제 앵커·설계 연결, 중복 없는 경로와 관련 링크, 반복 문장의 함수 범위, 잘못된 입력의 조기 종료, 중복 가입과 인증 실패의 경로 중단, Service 반환 뒤 인증 순서, 세션 복원의 미인증 경계, 포함 소스의 허용 목록, 북마크 복구, 백업 형식·병합 확인.
- 기존 프론트의 TypeScript 검사 성공. 기존 백엔드 인증 테스트는 이 작업에서 다시 실행하지 않았다.
- 브라우저에서 Controller 호출의 실제 줄, 중복 이메일 실패 경로, 해시 갱신 경쟁 실패, 세션 만료의 Controller 이전 401을 확인했다.
- 임시 메모·읽음 표시가 새로고침 뒤 복원됨을 확인하고 임시 내용을 UI에서 지웠다. 합성 JSON의 가져오기 확인·병합·목록 표시와 내보내기 다운로드도 확인했다.
- DOM 기준 1024·768·320px 폭에서 문서 가로 넘침 없음, 태블릿의 접힌 목차, 작은 화면의 코드 이동 버튼 표시를 확인했다. 반응형 브라우저 검증이지 태블릿 실기기 접속 검증은 아니다.
- 개발 서버의 localhost HTML 응답 200 확인. 정적 서버 실행·LAN 주소 응답·종료 및 기존 프론트 빌드의 최종 결과는 아래 후속 확인에 기록한다.

실제 패드 실기기 접속, 필기 서버 동기화, 외부 호스팅, 자동 의미 분석, 학습 효과·채용 효과·성능 비교는 Not measured 또는 미구현이다. 현재 저장소에는 Git 메타데이터와 원격이 없어 커밋·푸시는 수행하지 않았다.

## Failed Attempts and Changes

- 초기 소스 위치 찾기는 문자열의 첫 일치를 사용했다. CSRF 제거 문장이 logout과 establish에 모두 있어 잘못된 함수를 가리킬 수 있음을 코드 검사에서 발견했다. 함수 scope를 추가하고 정확한 범위를 확인하는 테스트를 넣었다.
- 첫 반응형 배치에서는 좁은 패드 화면에도 목차가 고정되어 읽을 공간이 줄었다. 브라우저 확인 후 1100px 이하에서 목차를 접고 작은 화면에 코드·흐름 이동 버튼을 추가했다. 가독성 개선 효과 자체를 수치로 측정하지는 않았다.
- 초기 백업 파일명은 UTC 날짜를 썼다. 한국 기준 학습 문맥에 맞춰 Asia/Seoul 날짜로 변경했다.

## Remaining Risks / Retrospective

검토된 수동 경로이므로 코드를 수정할 때 설명도 함께 검토해야 한다. 실제 파일 내용을 번들에 포함하므로 공개 호스팅을 원하면 소스 공개 범위를 별도로 결정해야 한다. 필기는 브라우저에만 있고 파일 가져오기는 같은 항목을 덮어쓰므로 확인 대화상자와 내보내기를 제공한다.

정적 파일 서버의 LAN 수신과 실제 다른 기기에서의 접근 가능성은 다르다. PC 상태·네트워크·방화벽을 확인해야 하며 이 작업에서 방화벽 설정을 자동 변경하지 않는다. 사용자 메모 백업·생성 소스·빌드 출력·런타임 정보는 Git 제외 대상이다.

## Final local runtime verification

- 기존 프론트 `npm --prefix frontend run build` 성공. 타입 검사와 Vite 빌드를 완료했다.
- 개발 서버를 종료하고 숨김 백그라운드 정적 서버를 시작했다. localhost와 현재 PC LAN 주소의 HTML 200, 빌드 JS의 200과 JavaScript Content-Type 확인.
- 이미 실행 중인 상태의 start는 새 프로세스를 만들지 않고 기존 실행을 알렸다. stop 후 2010 리스너 0개, 재시작 후 정상 실행을 확인했다.
- 정적 빌드로 전환 후 브라우저를 새로고침하고 Controller로 Account가 반환되는 단계의 실제 28번째 줄을 확인했다. [화면](../study/flow-study-preview.jpg)을 저장했다.
- 보조 HTTP 경계 검사 명령은 자동 승인 검토에서 거부되어 실행하지 않았다. 해당 검사 결과를 성공으로 주장하지 않는다. 포함 소스 허용 목록은 코드와 위 Node 테스트로 확인했다.

## References

- [Vite 문자열 소스 가져오기](https://vite.dev/guide/assets.html#importing-asset-as-string): 현재 구현은 파일 생성 방식을 택했고 raw import는 대안으로 확인했다.
- [Vite 서버 호스트 설정](https://vite.dev/config/server-options.html#server-host): 개발 중 LAN 수신 설정을 확인했다.
