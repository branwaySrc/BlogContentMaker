# 이미지 한 장의 작업 순서

1. 초안 SVG 자체를 브라우저나 SVG 뷰어에 표시한다. 실패 시 다른 뷰어를 시도한다. 실제 표시가 불가능하면 도구 이름과 오류를 남긴다. PNG 변환·저장 없이 편집 가능한 SVG 원본으로 진행한다.
2. 구성과 정보 관계를 개선한다. 비교는 동일 기준 축과 단위, 기술 구조는 부품·신호 흐름과 부분 확대, 일정은 사건 순서와 변경 조건을 명확히 한다. 독자적 도형을 쓰고 미확인 구조는 개념도로 표시한다. 분류 배너와 반복 박스를 없앤다. 출처 또는 개념도 표기를 넣는다. 새 기사·사진 검색은 하지 않는다.
3. viewBox="0 0 1600 900", 첫 요소는 전체 불투명 흰색 rect(#FFFFFF). 여백 80, 선 3, 모서리 16. Pretendard/Noto Sans KR/Malgun Gothic, 제목·소제목·본문·보조·주석 52/36/28/24/20px. 본문 #0F172A, 보조 #475569, 강조 #2563EB, 면 #F1F5F9, 선 #CBD5E1. 자체 포함 SVG로 유지한다.
4. 결과를 다시 실제 표시해 한글, 잘림·겹침, 사실, 연결, 배경을 대조한다. 기술 정확성·구조 구체성·정보 전달·시각 완성·참고 활용·일관성을 각각 25/25/20/15/10/5점 만점으로 평가한다. 85점 이상이며 개선되어야 한다. 우수 초안 동점은 tie_reason 필수. 결함이 있으면 점수와 무관하게 실패다. 최대 2회 개선하고 실패 원인을 남긴다.
5. image-review.json은 schema_version 1, status, images, gate {status, blockers}로 기록한다. 통과 시 status와 gate.status 모두 PASS. 빈 계획은 images []와 empty_reason, images/.gitkeep을 둔다. 각 이미지에 아래 필드를 남긴다.

```json
{"id":"...","relative_path":"images/....svg","references":[],"before_scores":[],"after_scores":[],"changes":[],"render_checks":{"before":false,"after":false,"passed":false},"blockers":[],"sha256":"..."}
```

references는 계획의 reference_ids, 각 점수는 위 순서의 숫자 6개, changes는 실제 개선 내역 배열이다. 직접 확인한 항목만 true로 쓴다. sha256은 최종 파일 바이트의 소문자 해시(`sha256sum`). 중단 시 이미 통과한 항목을 보존한다.
