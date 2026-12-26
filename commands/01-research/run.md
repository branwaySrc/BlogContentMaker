# 1 · 조사와 기획

1. 시작 main SHA를 고정한다. 미완료 경로가 있으면 그 건을 이어간다. 신규 순환은 이전 글의 배포 READY와 산출물 보존 확인 후에만 가능하다. 기존 제목과 겹치지 않는 `topic`의 최신 주요 이슈를 고른다. 한국 날짜로 고유한 `contents/YYYY-MM-DD-slug`를 정한다. 같은 날도 허용한다.
2. 원문·공시·공식 자료의 본문을 실제 열고 날짜, 금액, 단위, 조건, 기업·시장·티커와 종목 링크를 확인한다. 검색 제목이나 이전 답변은 근거로 쓰지 않는다. 동일 공시 전재는 한 원천이다.
3. 기사 이미지 외에 공식 사진·기술 자료도 검색한다. 적합하면 2~4개를 관찰한다. 캡션만 보이면 CAPTION_ONLY. 실제 픽셀을 본 경우만 VISUAL_VERIFIED. 원본은 복제하지 않는다. 실패하면 독자 도표로 계획한다.
4. 해당 경로의 `research.json`에 date, title, angle, outline, facts(사실 ID와 주장), companies, visual_strategy, visual_references(시각 ID, 발행자, 캡션, 관찰 특징, 용도, 권리)를 쓴다. 같은 경로에 아래 근거를 저장한다.

`evidence.json`은 schema_version 1, facts, visuals, recovery, gate로 구성한다.
- facts[]는 id, claim, critical(불리언), status(VERIFIED 또는 독립 원천 CROSS_VERIFIED), sources[]를 가진다. 각 출처에 url, publisher, published(미상 null), checked_at, method, access, evidence(짧은 실제 근거), result_id(없으면 null)를 쓴다.
- visuals[]에 id, source_url, image_url 또는 null, status, checked_at, method, observed_features, intended_use, rights_notes를 기록한다.
- 실패 시 해당 ID만 대체 조회 최대 2회. recovery에 시도와 결과를 남긴다. 비핵심은 제외하고 핵심 미확인·신규 이슈 없음은 BLOCKED로 둔다. 근거를 꾸며내지 않는다.
- gate는 stage 1, status PASS 또는 BLOCKED, checked_at, blockers 배열이다. 핵심 근거가 모두 있을 때만 PASS.

[저장](../save.md) 후 종료한다. 원고나 SVG를 만들지 않는다.
