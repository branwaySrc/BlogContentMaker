# 실행 지침

- `run content`, `run content kr` 및 일반 제작 요청은 최신 main SHA를 고정하고 [workflow.json](workflow.json)에서 요청한 시장의 상태 파일만 연다. 시장 생략 시 default_market을 사용하고 미등록 시장은 중단한다.
- 첫 `checked=false`의 command만 실행한다. 모두 true면 release.command로 배포를 확인한다. 로컬에서는 `node scripts/flow.mjs next`로 같은 경로를 찾는다.
- 호출당 한 단계만 진행한다. 조사 중 advance가 반환한 다음 작업은 같은 호출에서 이어간다. 다른 시장·단계와 README를 미리 읽지 않는다.
- `mode content`는 모드 전환 후 대기한다. `mode host`와 운영 규칙 변경은 [HOST.md](HOST.md)를 따른다.
