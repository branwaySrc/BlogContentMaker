# HTML 기준

- B/content.md와 metadata.yaml의 제목, 수치, 문단, 출처, 해시태그를 그대로 유지한다. 한국어 UTF-8, viewport, title, main > article, h1, h2, p, ol과 기존 [스타일](article.css)을 사용한다. CSS를 그대로 style에 넣고 모든 h2의 위에만 구분선을 둔다. 새 복사 버튼이나 변환 도구를 추가하지 않는다.
- B/writing-profile.yaml의 disclaimer.enabled가 true이면 h1 바로 아래 aside.notice에 heading과 body를 한 번 넣는다. {date}는 candidates.yaml의 selected.published_at을 시장 시간대로 바꾼 YYYY.MM.DD다.
- 그림은 예정 위치에 figure 안의 원본 링크 a와 img를 넣는다. href와 src는 동일한 images/id.svg, alt는 계획과 일치시킨다. 외부·원본 링크는 target="_blank" rel="noopener noreferrer"를 쓴다.
- 항목별 인용은 해당 문단 직후 `<p class="source-note">` 안에 짧은 원문(선택)과 매체명 원문 링크 순으로 넣는다. 긴 원문은 한 문장·40자 이내로 줄여 생략 위치에 [...]를 쓴다. 화면 줄바꿈은 허용한다.
- 기존 초안에 항목별 링크가 빠졌다면 evidence.yaml의 사실과 출처 ID를 따라 인용·요약 문단 뒤에 해당 매체·기관 원문 링크만 보완한다. 여러 출처는 · 로 연결하고 항목별 중복은 제거한다. 인용문을 추측하지 않는다. 출처가 불명확한 주장은 발행 전 확인한다.
- 항목 링크의 URL을 근거 및 마지막 출처 목록과 대조한다. 마지막 출처 링크는 해시태그 직전 한 문단에 둔다. 내부 사실 ID·미확인 링크·실행 스크립트를 제외한다. 제목과 출처 URL을 근거와 최종 대조한다.
