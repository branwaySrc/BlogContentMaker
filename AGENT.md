# 진입점

- `run content` → 최신 main의 [workflow.json](workflow.json)을 **먼저** 읽는다. 첫 `checked:false`의 `command` 하나만 연다. 모두 true면 `release.command`로 배포부터 확인한다.
- `mode content`는 모드 전환만 한다. 일반 제작 요청도 위 분기를 쓴다. 기본은 CONTENT.
- `mode host` 또는 운영 규칙 변경 요청은 [HOST.md](HOST.md)를 따른다.

README, 다른 단계, 과거 글을 일괄 로드하지 않는다. 단계별 지시서가 가리키는 하위 문서는 해당 조건에서만 연다.
