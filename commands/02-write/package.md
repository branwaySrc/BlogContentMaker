# 2 · 이미지 계획과 저장

1. image-prompts.json에 status "planned", theme "white", images 배열을 쓴다. 각 항목에 고유 id, position, relative_path(`images/<id>.svg`), alt, visual_type, composition, motif, fact_ids, factual_constraints, source_urls, reference_ids, fallback을 넣는다. 실제 관찰한 VISUAL_VERIFIED만 참조하며 없으면 []와 독자 도표를 쓴다. 빈 계획은 empty_reason 필수.
2. 세 파일에 예정 상대 경로를 미리 연결한다. Markdown은 이미지 문법, HTML은 원본 a 안에 img와 alt. 외부·원본 링크에 target="_blank" rel="noopener noreferrer"를 쓴다. 미완료 글은 빌드에서 제외된다. SVG는 아직 만들지 않는다.
3. 세 파일 모두 해시태그 직전 출처에 실제 인용한 원문 링크만 한 문단으로 넣는다. Markdown은 `## 출처` 아래 `[매체명](URL) · [기관명](URL)`, HTML은 `<h2>출처</h2>` 다음 p 안에 같은 링크를 쓴다. 같은 URL은 한 번만, 같은 매체의 다른 자료만 ① ②로 구분한다. 기사 제목·날짜·사실 ID·검증 설명·목록은 생략한다.
4. evidence.json의 gate를 stage 2, status PASS, checked_at, blockers []로 확정한다.
5. 초안에 안내나 날짜 행을 추가하지 않는다. finish 2가 final.md와 HTML 제목 아래에 투자 안내를 넣는다. GitHub만 쓰면 시장 writing.json 문구에 selected.published_at(현지 YYYY.MM.DD)을 적용해 한 번만 넣는다. [저장](../save.md) 후 종료한다.
