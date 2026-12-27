# 7 · SVG 고도화와 발행

B/content.md, image-prompts.yaml, metadata.yaml, writing-profile.yaml, candidates.yaml과 필요한 근거를 읽는다. selected는 객체다. 이전 문자열 형식은 ranked에서 같은 event_id의 객체를 찾는다.

1. B의 계획과 각 SVG를 [디자인 기준](design.md)에 맞춰 대조한다. 숫자·단위·축·화살표 방향·대비·여백·글자 겹침과 잘림을 확인한다. 가독성이나 정보 전달이 약한 그림은 같은 경로에서 개선하고 재점검한다. 이미 충분하면 유지 사유를 쓴다. 렌더링이 불가능하면 좌표와 코드로 확인하고 그 범위를 명시한다.
2. image-review.yaml에 그림별 id, 검사 방법, 문제, 실제 변경 또는 유지 사유, 재확인 결과를 남긴다. 미해결 오류가 있으면 발행하지 않는다. 빈 계획은 사유를 기록한다.
3. [HTML 기준](html.md)으로 원고를 한 번 변환한다. public/B/index.html과 public/B/images에 최종본만 둔다. B는 실제 contents/시장/날짜-사건 경로로 치환한다. SVG는 B/images의 최종본과 같은 Git blob을 재사용한다. 점검 도중 중단할 때는 public을 수정하지 않는다.
4. public/archive.json의 entries에 date, title, path(B/index.html), test=false 새 글 한 건을 배열 맨 앞에 삽입한다. 최신 발행 커밋 순서를 유지한다. 같은 path의 수정·재시도는 제자리에서 갱신하고 날짜나 제목으로 다시 정렬하지 않는다. M/events.yaml에 selected의 event_id, title, url과 path(B)를 기록한다. 중복 추가하지 않는다. M/queue.yaml의 pending에서 selected와 event_id 또는 URL이 같은 항목만 제거한다(없으면 유지). 다른 후보는 보존한다. 모든 파일과 링크를 대조한다.
5. next=1과 active_content=B를 두 workflow에 남기고 [발행 규칙](release.md)을 실행하고 종료한다.
