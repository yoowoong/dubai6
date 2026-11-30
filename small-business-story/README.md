# 소상공인 이야기 페이지 (독립 폴더 · AI/검색 대비)

앱으로 옮길 때는 이 폴더를 통째로 복사하세요.

## 고치는 방법
1. `content.js` 에서 매장 이름, 소개, 메뉴, 질문, 후기 등을 고칩니다.
2. 터미널에서 `node build.js` 를 실행합니다. (Node.js 만 있으면 되고 설치할 것은 없습니다)
3. 아래 파일이 새로 만들어집니다. 직접 고치지 마세요.

| 파일 | 역할 |
|---|---|
| `content.js` | **모든 내용의 원본** (여기만 고침) |
| `build.js` | 원본 → 아래 파일들을 만드는 스크립트 |
| `index.html` | 글이 이미 들어 있는 완성 페이지 (JS 없이도 로봇이 읽음) + 구조화 데이터(JSON-LD) |
| `llms.txt` | AI 검색용 요약 문서 |
| `facts.json` | 매장 정보 JSON |
| `robots.txt` / `sitemap.xml` | 검색·AI 로봇 안내 (`sitemap.xml` 은 `siteUrl` 입력 시) |
| `style.css` | 디자인 (색은 맨 위 변수) |
| `reviews.js` | 손님 후기 입력창 (앱 연결 시 저장 함수 2개만 교체) |
| `images/` | 사진 |
| `review-request.md` | 지인·단골에게 보낼 후기 요청 글과 입력 방법 |

화면 글, 구조화 데이터, llms.txt 가 모두 `content.js` 에서 나오므로 서로 어긋나지 않습니다.
내용을 고칠 때는 `lastUpdated` 날짜도 같이 고쳐 주세요.

`robots.txt`, `llms.txt`, `sitemap.xml` 은 사이트 맨 위 주소(루트)에 있어야 읽힙니다.
앱 안의 한 페이지로 붙일 때는 앱 루트에 두거나, 앱이 만드는 방식에 맞게 옮기세요.

## 후기 켜기
공개 초기에는 후기 입력창이 꺼져 있습니다(`content.js` 의 `reviewForm.enabled: false`).
실제 방문 후기는 `reviews` 목록에 직접 넣으면(후기가 1건 이상이면) 후기 섹션이 나타납니다.
앱 서버에 연결해 손님이 남긴 후기가 모두에게 보이게 되면 `enabled: true` 로 바꾸세요.

## 공개 (GitHub Pages)
저장소 맨 위(`index.html`)는 이 폴더로 자동 이동합니다. 공개 주소: https://yoowoong.github.io/dubai6/small-business-story/
`content.js` 를 고친 뒤에는 반드시 `node build.js` 를 실행하고, 만들어진 파일(`index.html` 등)까지 함께 커밋해야 공개 페이지에 반영됩니다.
기존 할 일 목록 예제는 `todo-app/` 폴더로 옮겼습니다.
