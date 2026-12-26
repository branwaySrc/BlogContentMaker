# HTML 기준

- B/content.md와 metadata.json의 제목, 수치, 문단, 출처, 해시태그를 그대로 유지한다. 한국어 UTF-8, viewport, title, main > article, h1, h2, p, ol과 기존 [스타일](article.css)을 사용한다. CSS는 style에 넣는다. 새 복사 버튼이나 변환 도구를 추가하지 않는다.
- B/writing-profile.json의 disclaimer.enabled가 true이면 h1 바로 아래 aside.notice에 heading과 body를 한 번 넣는다. {date}는 selected.published_at을 시장 시간대로 바꾼 YYYY.MM.DD다.
- 그림은 예정 위치에 figure 안의 원본 링크 a와 img를 넣는다. href와 src는 동일한 images/id.svg, alt는 계획과 일치시킨다. 외부·원본 링크는 target="_blank" rel="noopener noreferrer"를 쓴다.
- 출처 링크는 해시태그 직전 한 문단에 둔다. 내부 사실 ID·미확인 링크·실행 스크립트를 제외한다. 제목과 출처 URL을 근거와 최종 대조한다.
