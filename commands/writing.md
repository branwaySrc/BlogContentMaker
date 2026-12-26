# 2 · 집필

B의 insight.json, evidence.json, writing-profile.json과 선정 기사의 발행일을 읽는다. 기존 사실을 다시 검색하지 않는다.

- content.md 한 벌만 쓴다. 제목 → 도입 → 핵심 요약 → 소제목별 해설 → 선택 기업 → 관전 포인트 → 결론 → 출처 → 해시태그 순이다. 설정의 문체와 개수를 지킨다. 내부 ID는 본문에 쓰지 않는다.
- 수치·기준일·단위를 대조하고 전망과 사실을 구분한다. 확인된 기업만 넣는다. 한국은 확인된 네이버증권 링크, 미국은 해당 기업 공식 IR 링크만 사용한다. 거래 권유는 금지한다.
- 출처는 실제 인용한 원문만 [매체명](URL) 형식으로 한 줄에 · 로 구분한다. 안내문은 4단계에서 넣는다.
- image-prompts.json의 images에 핵심을 설명하는 그림만(기본 1~2장) 계획한다. 각 항목은 id, position, relative_path(images/id.svg), alt, composition, fact_ids, source_urls, factual_constraints를 포함한다. 그림이 없으면 empty_reason을 쓴다. 원고에 같은 상대 경로로 이미지를 배치한다.
- metadata.json에 date, title, test=false를 기록한다. 원고·제목·출처·계획이 맞으면 완료한다.
