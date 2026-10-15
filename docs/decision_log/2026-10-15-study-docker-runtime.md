# 학습실 Docker 실행

## Problem / Evidence

사용자는 기존 학습실을 24시간 켜둔 맥에서 운영하고 구매한 도메인으로 접속하기를 원했다. 도메인 작업보다 Docker 실행을 먼저 진행하는 방향을 제시했다. 저장소에는 Windows PowerShell 실행 도구와 Node 정적 서버가 있었지만 Dockerfile·Compose 구성은 없었다.

기존 [학습실 결정](2026-10-15-flow-study-workspace.md)을 유지한다. 학습실은 검토한 소스와 설명을 포함한 정적 앱이며 기존 협업 앱의 Spring·MySQL을 실행할 필요는 없다.

## Goal / Requirements

- 학습실을 컨테이너로 빌드·실행하고 같은 구성을 맥으로 가져갈 수 있게 한다.
- 빌드에서 실제 소스 생성·타입 검사·기존 학습 경로 테스트를 유지한다.
- 개인 메모의 브라우저 저장 방식을 유지한다.
- 도메인과 맥의 기존 운영 구성을 알기 전에는 로컬에서 실행·확인한다.

## Alternatives

1. Node를 호스트에 직접 설치: 기존 파일 서버를 재사용하지만 호스트별 설치·실행 관리가 필요하다.
2. 빌드와 기존 Node 파일 서버를 Docker로 묶기: 실행 환경과 명령을 보존한다. 정적 파일만 제공해도 Node 런타임이 포함된다.
3. Nginx 또는 Caddy 실행 이미지 추가: 정적 파일 제공에 사용할 수 있으나 별도 서버 구성과 HTTP 동작 검토가 필요하다. 현재 맥의 프록시 구성도 아직 알 수 없다.

## Decision / Trade-offs

두 단계 Docker 빌드와 기존 Node 정적 서버를 사용한다. Node 22 이미지에서 루트 잠금 파일로 설치하고 `npm run study:build`를 수행한다. 학습 소스 생성에 필요한 기존 프론트 소스, Java 소스, DB 마이그레이션을 빌드 입력으로 복사한다. 실행 단계는 `study/dist`와 `study/scripts/serve.mjs`만 복사하므로 개발 의존성을 설치하지 않는다.

Compose는 학습실 컨테이너 하나를 호스트의 `127.0.0.1:2010`에 연결한다. 도메인 연결은 추후 맥의 프록시·터널을 확인한 뒤 정한다. 일반 사용자·읽기 전용 파일시스템으로 실행하며 HTTP healthcheck와 `unless-stopped` 재시작 정책을 사용한다. Docker 자체가 켜져 있어야 하며 맥의 절전·자동 시작을 이 정책이 대신하지는 않는다.

메모·읽음은 계속 localStorage이므로 서버 볼륨과 새 데이터 API는 추가하지 않았다. Node와 다른 서버의 이미지 크기·성능·신뢰성을 비교 측정하지 않았고 개선 효과를 주장하지 않는다.

## User Contribution / AI Assistance

사용자는 맥·도메인 운영 목표와 Docker를 먼저 실행하는 방향을 제시했다. AI는 저장소를 확인하고 Dockerfile·Compose·제외 규칙과 문서를 작성했으며 Windows의 Linux 컨테이너에서 실행을 검증했다. 맥 서버에 실제 접속하거나 배포하지 않았다.

## Verification / Result

2026-10-15 Windows의 Docker Desktop Linux 엔진, linux/amd64 환경에서:

- `docker compose config --quiet` 성공.
- `docker compose up -d --build --wait --wait-timeout 60` 성공, 컨테이너 `healthy` 확인.
- 이미지 빌드 중 실제 소스 18개 생성, TypeScript 검사, 기존 학습 테스트 10개와 Vite 빌드 성공.
- 로컬 Node 환경의 `npm run study:build`도 성공.
- 호스트의 `localhost:2010`에서 HTML·JS·CSS 응답 200과 Content-Type 확인.
- `/.env` 403, `/package.json`·`/scripts/serve.mjs` 404 확인.
- 실행 UID 1000, `/app/study`에 `dist`·`scripts`만 존재함을 확인.

## Failed Attempts and Changes

처음에는 설치된 Docker Desktop 4.77.0이 꺼져 있었다. 시작 시 기존 `dockerInference`, 이어서 `engine.sock` 소켓을 처리하지 못해 엔진 초기화가 실패했다. 로그와 [동일 증상 보고](https://github.com/docker/desktop-feedback/issues/460)를 대조하고, 소켓 항목만 있는 임시 폴더를 백업 이름으로 보존한 뒤 다시 시작하여 엔진이 정상 실행됐다. 폴더 위치와 처리 범위는 [인수인계 14절](../HANDOFF.md#14-2026-10-15-업데이트--학습실-docker-실행)에 기록했다. 이 우회 처리를 Docker 자체의 영구 수정으로 표현하지 않는다.

## Remaining Risks / Retrospective

맥 및 ARM64 실기기 실행, 새 브라우저 화면 검증, 외부 도메인·HTTPS, 재부팅 후 복구, 성능은 이번에 확인하지 않았다. 도메인과 맥 환경 정보가 아직 없어 외부 배포는 미완료다. Docker 변경은 현재 체크아웃에만 있으며 원격 저장소로 푸시하지 않았다. 주소·기기가 바뀌면 브라우저 기록은 JSON으로 이동해야 한다.
