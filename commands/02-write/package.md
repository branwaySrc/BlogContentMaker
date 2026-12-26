# 2 · 이미지 계획과 저장

1. image-prompts.json에 status "planned", theme "white", images 배열을 쓴다. 각 항목에 고유 id, position, relative_path(`images/<id>.svg`), alt, visual_type, composition, motif, fact_ids, factual_constraints, source_urls, reference_ids, fallback을 넣는다. 실제 관찰한 VISUAL_VERIFIED만 참조하며 없으면 []와 독자 도표를 쓴다. 빈 계획은 empty_reason 필수.
2. 세 파일에 예정 상대 경로를 미리 연결한다. Markdown은 이미지 문법, HTML은 원본 a 안에 img와 alt. 외부·원본 링크에 target="_blank" rel="noopener noreferrer"를 쓴다. 미완료 글은 빌드에서 제외된다. SVG는 아직 만들지 않는다.
3. evidence.json의 gate를 stage 2, status PASS, checked_at, blockers []로 확정한다. 근거·원고·계획 연결이 모두 맞아야 한다. [저장](../save.md) 후 종료한다.
