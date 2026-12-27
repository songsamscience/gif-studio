# 송쌤과학 모션랩 V2.1.0 (옛 이름: GIF 스튜디오)

화면 녹화, 사진 여러 장, 영상 파일을 움직이는 GIF·MP4·WebP로 만드는 교사용 도구입니다. 파일은 모두 내 기기에서만 처리합니다.

- 여는 주소: <https://songsamscience.github.io/gif-studio/>
- 저장소: [songsamscience/gif-studio](https://github.com/songsamscience/gif-studio)

## 여는 법
- **웹 주소** 또는 `index.html`을 PC의 Chrome·Edge에서 엽니다. 설치도 로그인도 없습니다. 인터넷이 없어도 만들 수 있고, 그때는 기기 글꼴로 보입니다.
- **화면 녹화**는 웹 주소나 localhost에서 됩니다. 파일로 열어 녹화가 안 되면 `로컬실행.bat`(윈도우)·`로컬실행.command`(맥)를 두 번 눌러 엽니다(Python 3 필요).

## 만드는 순서
1. **가져오기** — 사진(PNG·JPEG·WebP), 움직이는 그림(GIF·WebP·PNG), 영상(MP4·WebM·MOV)을 넣거나 화면·창·탭·화면 일부를 녹화합니다. 영상과 녹화는 쓸 구간을 골라 장면으로 꺼냅니다. 「화면 일부만 녹화」와 「한 장씩 찍기」는 미리보기에서 끌어 고른 곳만 담습니다.
2. **다듬기** — 장면 순서·복제·지우기·솎기, 보여 줄 시간·빠르기·전체 길이, 자르기·크기, 글자·화살표·네모·가리기.
3. **저장** — 위의 저장 단추를 한 번 누르면 만들고 바로 내려받습니다. 형식은 「저장 설정」에서 GIF·MP4·WebP 가운데 고릅니다.

## 알아 두면 좋은 것
- **바뀐 곳만 담기**(기본 켬): 앞 장면과 같은 곳을 비워 화질 그대로 용량을 줄입니다.
- **색 띠 줄이기**(기본 끔): 사진·그라데이션에 켜면 띠가 줄고 용량은 커집니다.
- **용량 맞추기**: 정한 크기 아래가 되도록 크기·색 수·화질을 스스로 줄여 다시 만듭니다.
- **보내기**: 지금 장면을 PNG로 포토랩에 보냅니다.
- 한도: 장면 600장, 긴 쪽 1280 px, 사진 50 MB, 영상 500 MB, 녹화 60초·128 MB. 소리는 담지 않습니다.
- 사진과 녹화는 저장해 두지 않습니다. 창을 닫기 전에 결과를 저장하세요. 이 브라우저에 남는 것은 설정 값뿐입니다.

## 단축키
1~9·0 도구 고르기 · Ctrl/⌘+O 파일 · Ctrl/⌘+Enter 만들고 저장 · Ctrl/⌘+S 다시 저장 · Ctrl/⌘+Z·Y 되돌리기 · Space 재생 · ←→ 장면 옮기기 · Delete 지우기 · `[` 목록 접기 · D 화면 밝기 · F1 도움말

## 고치는 법
- 원본은 `_작업자료/`의 조각이고, `index.html`은 조립 결과입니다. **`index.html`을 직접 고치지 않습니다.**
- 조각: `shell.html`(뼈대) · `app.css`(이 도구만의 모양) · `app.js`(본체) · `capture.js`(녹화·장면 꺼내기) · `encoder.js`(GIF) · `media.js`(움직이는 그림 풀기·WebP·MP4) · `songsam-ui.css`·`songsam-ui.js`(공통 디자인 사본, 고치지 않음).
- 조립: `python3 "_작업자료/build.py"` → 이 폴더의 `index.html`이 바뀝니다.
- 이름은 `songsam-ui.js` 안의 목록(공통 `brand.json`과 같음)에서 읽습니다.

## 다른 프로그램 안에서 열기
- `index.html?embed=1`: 채널·도구 이름·테마 단추·아래 표시가 숨습니다.
- 받기: `ss:handoff`의 `frames`(사진 → 장면), `clip-to-gif`(영상, `meta.start`·`meta.end` 초), `open`. 결과는 `ss:handoff:ack`로 알립니다.
- 보내기: `image`로 PNG 한 장(`intent: open`).
- 설치판(`window.songsamHost`)이 있으면 `files.save`로 저장하고, `capture.choose`(대상 고르기)·`capture.region`(컴퓨터 화면 위에서 바로 고르기)·`capture.hotkey`(`motion-record`)·`media.run`(고운 GIF + WebP)을 씁니다.

바깥 구성요소와 고지는 `라이선스.md`에 있습니다.
