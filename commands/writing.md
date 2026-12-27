# 5 · 집필

B의 insight.yaml, evidence.yaml, writing-profile.yaml과 candidates.yaml의 reader_question과 selected.published_at을 읽는다. 누락 시 실제 경로를 보고한다. 기존 사실을 다시 검색하지 않는다. 사용자에게 노출할 안내문 날짜는 선정 기사 발행일이다. [키워드 선택](keywords.md)을 한 번만 수행한다.

- content.md 한 벌만 쓴다. 제목 → 도입 → 핵심 요약 → 소제목별 해설 → 선택 기업 → 관전 포인트 → 결론 → 출처 → 해시태그 순이다. 설정의 문체와 개수를 지킨다. 내부 ID는 본문에 쓰지 않는다.
- 수치·기준일·단위를 대조하고 전망과 사실을 구분한다. insight의 관련 기업은 관전 포인트 직전에 업종·직접/간접·관련성·이유와 근거 링크를 한 줄씩 쓴다. 없으면 생략한다. 별도 종목 링크는 확인된 한국 네이버증권·미국 공식 IR만 쓴다. 거래 권유는 금지한다.
- 기사나 공식 자료를 인용·요약한 각 항목에서 해당 문단 바로 뒤에 [매체명 원문](URL)을 붙인다. 여러 출처는 · 로 연결하고 같은 항목의 같은 링크는 한 번만 쓴다. 자체 해석에는 붙이지 않는다.
- 직접 인용은 evidence의 verbatim만 사용한다. 예시 형식은 “짧은 원문 [...]” [매체명 원문](URL)이다. 한 문장, 40자 이내로 하고 의미가 달라지거나 원문이 없으면 링크만 쓴다. 번역·요약에는 따옴표를 쓰지 않는다.
- 글 끝 출처는 기존대로 실제 인용 원문 전체를 [매체명](URL) 형식으로 한 문단에 · 로 구분한다. 안내문은 7단계에서 넣는다.
- image-prompts.yaml의 images에 핵심을 설명하는 그림만(기본 1~2장) 계획한다. 각 항목은 id, position, relative_path(images/id.svg), alt, composition, fact_ids, source_urls, factual_constraints를 포함한다. 그림이 없으면 empty_reason을 쓴다. 원고에 같은 상대 경로로 이미지를 배치한다.
- metadata.yaml에 date(candidates와 동일), title, test=false를 기록한다. 원고·제목·출처·계획이 맞으면 next=6.
