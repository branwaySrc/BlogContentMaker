# 검수 기록

image-review.json은 schema_version 1, status, images, gate {status, blockers}로 기록한다. 통과 시 status와 gate.status 모두 PASS. 빈 계획은 images []와 empty_reason, images/.gitkeep을 둔다. 각 이미지에 아래 필드를 남긴다.

```json
{"id":"...","relative_path":"images/....svg","references":[],"before_scores":[],"after_scores":[],"changes":[],"render_checks":{"before":false,"after":false,"passed":false},"blockers":[],"sha256":"..."}
```

references는 계획의 reference_ids, 각 점수는 위 순서의 숫자 6개, changes는 실제 개선 내역 배열이다. 직접 확인한 항목만 true로 쓴다. sha256은 최종 파일 바이트의 소문자 해시(`sha256sum`). 중단 시 이미 통과한 항목을 보존한다.

별도 시각 검수 생략 시 review_skipped: true, 점수 배열은 빈 배열, render_checks는 false, blockers는 빈 배열로 기록한다. SHA256은 생략 가능하다. 파일 규격과 참조 일치는 빌드에서 확인한다.
