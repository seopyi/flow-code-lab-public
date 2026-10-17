# PR 기반 Git 관리와 자동 검사

## Problem / Requirements

사용자가 기능별 커밋·필요한 브랜치·협업용 Git 규칙을 정리해 원격에 올리길 요청했다. 확인 시 이 저장소는 main과 원격이 같고 미커밋 앱 변경은 없었다. 기존 2개 공유 커밋을 다시 나누거나 force push하지 않고 앞으로의 변경을 검토 가능한 방식으로 관리한다. 기존 Git 운영 기록이 없어 추가하며 engineering-decision-log 스킬이 제공되지 않아 기존 결정 형식을 따른다.

## Decision / Trade-offs

main + 짧은 codex/<topic> 작업 브랜치 + PR을 사용한다. 별도 develop은 추가하지 않는다. type(scope): 결과 형식의 커밋, 구간별 stage/검토, 검사 후 PR, 기존 공유 이력 보존을 docs/git-workflow.md와 PR 템플릿에 명시한다. 이번에는 소스 기능을 바꾸지 않으므로 Git 관리/CI 한 커밋으로 구성한다.

CI는 프론트 타입/프로덕션 빌드와 Java 21·MySQL 8.0 기반 기존 백엔드 테스트를 분리한다. MySQL은 CI 실행용 flow_test DB이며 일회성 테스트 자격 증명만 사용한다. 로컬 DB·.env·실제 사용자 자료를 복사하지 않는다. 자동 배포·모델 호출은 추가하지 않는다. contents:read·timeout·중복 실행 취소를 설정한다. 브랜치 보호·필수 승인자·공개 범위는 임의 변경하지 않는다.

## Verification / Result

프론트 로컬 빌드와 GitHub PR CI의 실제 결과는 HANDOFF 최신 Git 관리 항목에 기록한다. 워크플로 파일이 있다는 사실을 실제 CI 성공으로 대신하지 않는다. 학습 사이트와 원본 앱의 분리·소스 동기화 경계를 유지한다.
