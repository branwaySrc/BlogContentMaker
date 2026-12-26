# 2 · 원고와 근거 확정

1. 시작 main SHA의 active_content에서 research.json과 evidence.json을 연다. 검증된 사실은 재검색하지 않는다. 누락·상충·신규 주장과 실제 종목 링크만 확인한다. 대체 조회는 ID당 최대 2회로 제한하고 recovery에 누적한다. 비핵심 미확인 내용·링크는 제외한다. 핵심 실패는 gate에 ID와 사유를 남기고 완료하지 않는다.
2. 한국어 content.md 초안과 final.md, index.html을 작성한다. 제목·도입 → 핵심 요약 3~5개 → 각 소제목 아래 번호 요약 2~4개와 충분한 상세 해설 → 관련 기업 → 관전 포인트·한 줄 정리·출처·해시태그 순서다. 사실 ID와 기준일을 연결하고 배경·영향·불확실성을 구분한다. 수치와 출처를 세 파일에서 대조한다.
3. 직접·간접 관계를 확인한 국내외 기업(통상 3~6곳)을 번호 소제목과 일반 문단으로 쓴다. 시장·티커·사업·기회·위험을 설명한다. 검증된 네이버증권 링크만 회사명에 건다. 고객·수혜·주가를 단정하거나 거래를 권유하지 않는다. HTML은 요약을 구분하고 본문을 펼친다. metadata.json은 date(YYYY-MM-DD), title, test:false.
4. image-prompts.json에 status "planned", theme "white", images 배열을 쓴다. 각 항목에 고유 id, position, relative_path(`images/<id>.svg`), alt, visual_type, composition, motif, fact_ids, factual_constraints, source_urls, reference_ids, fallback을 넣는다. 실제 관찰한 VISUAL_VERIFIED만 참조하며 없으면 []와 독자 도표를 쓴다. 빈 계획은 empty_reason 필수.
5. 세 파일에 예정 상대 경로를 미리 연결한다. Markdown은 이미지 문법, HTML은 원본 a 안에 img와 alt. 외부·원본 링크에 target="_blank" rel="noopener noreferrer"를 쓴다. 미완료 글은 빌드에서 제외된다. SVG는 아직 만들지 않는다.
6. evidence.json의 gate를 stage 2, status PASS, checked_at, blockers []로 확정한다. 근거·원고·계획 연결이 모두 맞아야 한다. [저장](../save.md) 후 종료한다.
