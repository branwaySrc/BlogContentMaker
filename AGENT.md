# 실행 분기

- `mode host` 및 운영 규칙 수정은 [HOST.md](HOST.md), `mode content`는 모드 전환 후 대기한다.
- 기본 제작 명령은 `run content` 또는 `run content kr`이다. 최신 main SHA를 고정하고 [workflow.json](workflow.json)의 markets에서 지정한 시장(생략 시 default_market)의 상태 파일만 연다. 미등록 시장은 중단한다.
- 첫 미완료 단계의 command만 연다. 모두 true면 release.command에서 배포를 확인한다. 로컬에서는 `node scripts/flow.mjs next --market kr`가 같은 경로를 반환한다.
- 호출당 한 단계다. 조사 내부의 advance는 같은 호출에서 이어간다. 다른 시장·완료 문서·README를 미리 읽지 않는다.
