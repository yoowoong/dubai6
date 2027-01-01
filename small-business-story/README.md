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

## 매달 추첨 운영
1. 추첨 후 `content.js` 의 `draw` 에서 `status` 를 `"done"`, `videoUrl`(유튜브 일부 공개 링크), `winners`(가린 이름·번호)를 채웁니다. 예: `{ name: "김○○", phone: "010-****-**34" }`
2. 가리지 않은 이름·번호가 있으면 `node build.js` 가 멈춥니다.
3. 다음 달에는 `month`, `facts`, `status: "upcoming"` 으로 되돌립니다.
4. 인쇄용 안내판: `print/draw-sign-a5.pdf` (QR 주소에 `utm_campaign=draw-2612` 가 들어 있어 구글 애널리틱스에서 QR 방문만 따로 볼 수 있습니다. 달이 바뀌면 `print/` 의 QR과 문구를 새로 만드세요.)

## 구글 애널리틱스 켜기
1. analytics.google.com 에서 속성을 만들고 웹 데이터 스트림에 이 사이트 주소를 등록합니다.
2. 측정 ID(`G-`로 시작)를 `content.js` 의 `analytics.gaId` 에 넣고 `node build.js` 를 실행합니다.
3. 켜지면 페이지 아래에 통계 사용 안내가 자동으로 표시됩니다.

## 홈 화면 추가 · 알림
- `manifest.webmanifest`, `sw.js`, `result-reminder.ics` 는 `node build.js` 가 만듭니다. 직접 고치지 마세요.
- 아이콘은 `icons/` 의 임시 디자인입니다. 로고를 받으면 같은 이름으로 바꿔 넣으세요(192, 512, maskable 512, 애플 180).
- 홈 화면 추가: 안드로이드 크롬은 버튼 한 번, 아이폰 사파리는 안내 문구, 카카오톡 같은 앱 안 브라우저는 기본 브라우저로 열도록 안내합니다.
- 캘린더 알림: `content.js` 의 `alerts.reminder` 에서 일시·문구를 고칩니다(한국 시간).
- 푸시 알림(OneSignal) 켜기:
  1. onesignal.com 에서 앱을 만들고 플랫폼은 Web, 사이트 주소는 `https://yoowoong.github.io` 로 입력합니다.
  2. 앱 ID 를 `alerts.oneSignalAppId` 에 넣고 `node build.js` 를 실행해 올립니다.
  3. 보낼 때는 OneSignal 의 Messages → New Push 에서 보냅니다(예약 발송 가능).
- 알림 소리는 웹에서 지정할 수 없고 휴대폰 설정(무음, 방해 금지)을 따릅니다.
- 아이폰은 홈 화면에 추가한 뒤 그 아이콘으로 열었을 때만 푸시를 받을 수 있습니다(iOS 16.4 이상).
- 밤 9시~아침 8시 사이 광고성 정보 전송은 별도 동의가 필요하니, 야간 발송 전에 확인하세요.

## 메뉴별 한 화면 보기 (`view.js`)
- 메뉴 단추를 누르면 그 칸만 보이고, 위에 "‹ 메뉴" 줄과 맨 아래 "메뉴로 돌아가기 · 맨 위로" 단추가 붙습니다.
- 맨 앞 "소식" 단추는 매장 소식 칸을 엽니다. 관리자 화면에서 새 소식을 올리면 손님이 볼 때까지 빨간 점이 찍힙니다.
- 자바스크립트가 없는 검색·AI 로봇에게는 지금처럼 모든 칸이 한 페이지로 보입니다(`index.html` 글 그대로).

## 이벤트 소식 알림 (파이어베이스, 무료 Spark)
- 손님: 홈 화면 추가 옆 "이벤트 소식 알림 받기" → 허락 창 → 기기 토큰만 파이어스토어 `pushTokens` 에 저장(이름·번호 없음).
- 대표님: `admin.html` 에서 구글 로그인 → 제목·내용 쓰고 "보내기" → 확인 창(받을 사람 수) → 소식란(`news`)에 올라가고 알림 발송. 알림을 누르면 소식 화면이 열립니다.
- 잠금: 파이어베이스 프로젝트 권한이 있는 구글 계정만 소식을 쓰고 보낼 수 있습니다(구글 권한 확인). 규칙은 `firebase/firestore.rules.txt`.
- 연결 순서(한 번만): ① 파이어베이스 웹 앱 설정값을 `content.js` 의 `push.firebase` 에 넣기 ② 파이어스토어 만들고 규칙 붙여 넣기 ③ Authentication → Google 사용 설정, 승인된 도메인에 `yoowoong.github.io` 추가 ④ `node build.js` 후 커밋.
