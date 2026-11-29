# 소상공인 이야기 페이지 (독립 폴더)

앱으로 옮길 때는 이 폴더를 통째로 복사하세요.

| 파일 | 역할 |
|---|---|
| `content.js` | **매장 이름·소개 문구·메뉴·후기·위치** (여기만 고치면 됨) |
| `render.js` | content.js 내용을 화면에 그림 |
| `style.css` | 디자인 (`.story` 안에서만 적용) |
| `index.html` | 껍데기 |

앱의 기존 구조에 붙일 때: `<main id="store-story" class="story">` 와 위 스크립트 2개, CSS 1개만 가져가면 됩니다.
후기 추가: `content.js` 의 `reviews` 배열에 `{ text, author }` 한 줄 추가.
