# 1C · 선정 기사 하나 검증

B/candidates.json의 selected만 본다. M/sources.json에 따라 선정 기사 본문, 타 언론사 최대 2건과 공시·정부·IR 등 공식 자료 최대 2건을 실제 연다. 날짜·수치·기업·종목을 대조한다. 같은 공시를 인용한 기사는 같은 origin이다. 핵심 주장마다 공식 원문 또는 독립 원천 2곳이 필요하다. 기사 이미지는 실제 본 경우만 기록하고 접근 불가 시 독자 도표를 쓴다.

B/evidence.json에 schema_version 1, facts, visuals, recovery, gate를 쓴다.
- facts[]는 id, claim, critical(불리언), status(VERIFIED 또는 독립 원천 CROSS_VERIFIED), sources[].
- 각 출처에 role(primary/secondary/official), origin(최초 자료 ID), url, publisher, published, checked_at(시간대 포함), method, access(FULL_TEXT/RETURNED_BODY), evidence(짧은 근거), result_id(없으면 null).
- visuals[]는 id, source_url, status, observed_features, rights_notes. 실제 관찰만 VISUAL_VERIFIED다.
- 타사 본문을 못 열면 secondary_unavailable에 사유를 쓰고 공식 자료로 확인한다. 비핵심 미확인은 제외한다.
- recovery는 대체 조회 내역 배열이며 없으면 []다. secondary_unavailable은 recovery 안이 아닌 최상위 문자열이다.
- gate는 stage 1, status PASS, checked_at, blockers []다. 실패는 [복구](blocked.md)를 따른다.

`node scripts/flow.mjs advance verification` 후 다음 command를 즉시 실행한다.
