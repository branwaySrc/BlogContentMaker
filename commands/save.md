# 저장할 때만 읽기

- M은 markets/시장, B는 active_content다. 로컬은 `node scripts/flow.mjs finish N`으로 현재 번호만 지정한다. 성공 시 M과 B의 workflow.json이 동기화된다. 2단계는 원고를 잠그고 3단계는 M/events.json 갱신과 빌드 검증을 포함한다. 실패하면 완료 표시 없이 실제 진척과 오류만 저장한다.
- GitHub만 쓰면 outputs를 확인하고 해당 checked만 true로 바꾼다. 두 상태는 동일하게 쓴다. 2단계 editorial_blobs에 해당 outputs 6개의 파일명별 Git blob SHA를 넣는다. 3단계는 events.json에 selected의 event_id, title, url, path(B), 후속 정보만 추가하고 Vercel 빌드도 확인한다.
- 시작 main SHA와 최신 HEAD가 다르면 중단한다. M의 변경 파일과 현재 B만 하나의 tree·commit으로 저장한다. expected_sha=시작 SHA, force=false로 main을 갱신하고 결과를 확인한다. 루트 라우터, 기존 글, 다른 시장, tests, dist, 비공개 자료는 포함하지 않는다. 네이버에 발행하지 않는다.
- 성공한 3단계 커밋은 `Release <active_content>`로 고정하고 즉시 [배포](03-svg/deploy.md)한다. 나머지는 커밋과 다음 작업 또는 실패 원인만 보고한다.
