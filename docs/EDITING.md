# 웹사이트 직접 관리하기 (Sanity Studio)

주소: `https://bttbmovement.com/studio` 에서 로그인합니다. 고친 뒤 오른쪽 아래 **Publish** 를 누르면 사이트에 바로 반영됩니다.

## 보면서 고치기 (Preview)

Studio 맨 위에서 **Preview · 보면서 고치기**를 누르면 오른쪽에 실제 사이트가, 왼쪽에 입력칸이 나옵니다.

- 사이트 화면의 글이나 이미지를 누르면 그 입력칸이 열립니다.
- 입력하면 발행 전(초안) 상태로 오른쪽 화면에 바로 반영됩니다. **Publish**를 눌러야 실제 사이트에 나갑니다.
- 방주, 성전 같은 3D 장면 안쪽과 성경 본문(/bible)은 눌러서 고칠 수 없습니다.
- 이 기능은 Vercel 환경 변수 `SANITY_API_READ_TOKEN`(Sanity의 Viewer 토큰)이 있어야 동작합니다.

## 왼쪽 메뉴

| 메뉴 | 무엇을 바꾸나 |
| --- | --- |
| **Ark page** | 예전 첫 화면(방주). 지금은 bttbmovement.com/ark 에 있습니다. 섹션을 추가·삭제하고 끌어서 순서를 바꿉니다. |
| **Site Settings** | 사이트 이름, 상단 메뉴(Menu), 이메일, 인스타그램, 푸터 문구, 검색엔진 설명 |
| **Pages** | 새 페이지 만들기. Address 에 `about` 을 넣으면 bttbmovement.com/about 이 됩니다. |
| **Works** | 작품(프로젝트). 목록과 상세 페이지가 자동으로 만들어집니다. |
| **Journal** | 글. 목록, 상세, 홈의 "최신 글" 섹션에 자동으로 나옵니다. |
| **My Album** | 앨범 사진 |
| **Site wording** | 사이트 곳곳의 짧은 고정 문구 전부: 메뉴 단어, 페이지 제목, 버튼, 안내, 빈 화면 글, The Bible 첫 화면과 읽기 화면의 글, My Album 글, 브라우저 탭 제목. 탭으로 나뉘어 있습니다. |
| **Temple journey** | Works 맨 위 성전 여정의 장면별 글 |
| **Word for today** | The Bible 첫 화면 "오늘의 말씀"의 영어 본문과 한글 번역 |

**Site wording, Temple journey, Word for today** 는 처음 한 번 열어서 **Publish** 를 눌러야 Preview 에서 글을 눌러 바로 고칠 수 있습니다. 누르기 전에도 사이트에는 처음 문구가 그대로 나옵니다.

코드에 남아 있는 글 (Studio 에서 못 고침): 성경 본문 자체(히브리어·헬라어), 단어 사전 풀이(Strong, Dodson), 품사 분석 이름, 성경 66권의 책 이름, BTTB 단어 해설(`data/lexicon/lemmas.ts`), 마태복음 1장 번역(`data/bible/notes`).

## 섹션 종류 (Home Page 와 Pages 공통)

- **Opening (hero)**: 큰 제목, 부제, 성경 구절, 배경 이미지, 버튼 최대 3개. **Moving background** 에서 움직이는 배경을 고릅니다.
  - *Noah's Ark in the Flood* (기본값): 창세기 6:15–16 치수(300×50×30 규빗, 3층, 옆문, 지붕 아래 1규빗 창)대로 만든 방주가 폭풍 속 파도 위에서 부력 계산에 따라 흔들립니다. 마우스를 빠르게 움직이면 그 방향으로 바람이 불고, 클릭하면 번개가 칩니다.
  - *River of the Word*: 요한복음 1:1 그리스어 글자들이 끝없이 흐르는 강.
  - *None*: 움직이는 배경 없이 이미지만, 또는 단색.
- **Noah's Ark journey (3D, scroll)**: 화면 전체에 3D 방주가 고정되고, 챕터마다 한 화면씩 스크롤됩니다. 챕터의 **Camera stop** 에서 카메라가 갈 곳을 고릅니다: 바다 위 항해, 치수, 옆문, 3층 단면, 칸(우리), 생물과 양식, 여덟 사람, 창과 비둘기. 각 챕터의 제목, 본문, 구절, **Note (본문에 없는 부분)** 와 버튼을 고칠 수 있습니다. 첫 챕터 제목이 페이지의 큰 제목(h1)이 됩니다.
  - 방주 모델은 `blender/build_ark.py` 로 Blender에서 만들어 `public/models/ark.glb` 로 내보냅니다(1단위 = 1규빗). 모델을 고치면 `python blender/build_ark.py` 를 다시 실행하세요.
  - 선체 모양(배 모양 선체, 선미 스케그, 지붕 채광창)은 켄터키 Ark Encounter(Answers in Genesis)의 재구성을 따랐습니다. Ark Encounter 의 뱃머리 지느러미는 요청에 따라 뺐습니다. 성경 본문에는 치수만 있습니다. 실내 조명은 선반 위 토기 기름등(본문에 없음)이고, 조명까지 다시 굽으려면 `--bake` 를 붙이세요(약 25분). 내보낸 뒤 `blender/quantize_glb.py` 가 파일을 자동으로 압축합니다.
  - 바다와 폭풍(파도, 거품, 비, 물보라, 번개)은 `components/three/journey/storm.ts` 에서 실시간으로 계산됩니다. 챕터마다 폭풍 세기는 `stops.ts` 의 `sea` 값(0 잔잔함 – 1 폭풍)입니다. 화면을 클릭하면 번개가 칩니다. 마우스를 움직이면 시선이 그쪽으로 조금 돌아갑니다.
  - 마지막 챕터의 카메라 위치를 **Resting on Ararat** 로 두면, 산(`components/three/journey/ararat.ts`)이 방주 밑에서 솟아오르고 물이 빠진 뒤 맑은 하늘, 햇살, 무지개가 나옵니다. 그다음 스크롤을 더 내리면 카메라가 멀어지며 **Closing title**(비워 두면 BTTB MOVEMENT)과 **Closing line** 이 크게 뜨고, 아래로 사이트가 이어집니다. 본문은 산 하나가 아니라 "아라랏 산들"(우라르투 지역)이라고만 하므로, 눈 덮인 화산 모양은 후대 전승을 따른 표현입니다.
- **Text**: 제목과 본문. 첫 글자가 붉은 장식 대문자로 나옵니다.
- **Verse / quotation**: 스크롤하면 한 단어씩 밝아지는 큰 인용문
- **Latest works / Latest journal entries**: 최신 항목을 자동으로 보여줍니다. 개수만 정하면 됩니다.
- **Cards (links to pages)**: 다른 페이지로 들어가는 카드 묶음
- **Image**: 스크롤에 따라 천천히 움직이는 큰 이미지
- **Contact**: 이메일과 인스타그램(Site Settings 값)을 크게 보여줍니다.

## 자주 하는 일

- **메뉴에 링크 추가**: Site Settings → Menu → Add item → Label 과 Where it goes(`/works`, `/about`, `/#contact`, 또는 `https://...`).
- **어떤 섹션으로 바로 이동하는 링크**: 섹션의 Anchor id 에 `contact` 처럼 적고, 링크는 `/#contact`.
- **About 페이지 바꾸기**: Pages 에서 새 페이지를 만들고 Address 를 `about` 으로. 만들기 전까지는 예전 About 문구가 대신 보입니다.
- **Home Page 가 비어 있으면** 예전 Site Settings 문구로 만든 기본 홈이 보입니다. Home Page 에 섹션을 하나라도 넣고 Publish 하면 그때부터 Home Page 내용이 쓰입니다.

## 디자인 규칙 (개발자용)

- 색: 먹색 `#0e0d0b`, 종이색 `#f1ebdf`, 루브리카 레드 `#b3361f`, 금색 `#c6a25a` (`app/globals.css`)
- 서체: EB Garamond(제목·성경, 그리스어 지원), Inter(본문 UI)
- 각 섹션의 `data-tone="ink|paper"` 가 화면 중앙에 오면 페이지 전체 색이 그 톤으로 바뀝니다 (`components/motion/ToneController.tsx`).
- 모든 애니메이션은 기기의 "동작 줄이기" 설정을 따릅니다.

## 성경 리더 (/bible)

- 신약 27권 전체가 `/bible/책/장` 주소로 열립니다(예: `/bible/john/1`). 본문은 Robinson-Pierpont 2018 비잔틴 다수사본 본문(2023 보정)이고, 편집자들이 권리를 공개해 둔 본문입니다. 품사 분석과 Strong 번호는 Maurice A. Robinson, 사전 뜻은 Strong(1890)과 Dodson 사전(둘 다 퍼블릭 도메인)입니다.
- 데이터는 `data/bible/` 에 있고, `python3 scripts/bible/build_rp2018.py <byztxt 경로> <openscriptures/strongs 경로> <Dodson 경로>` 로 다시 만듭니다.
- 구약 39권은 히브리어 웨스트민스터 레닌그라드 사본(WLC 4.20, 퍼블릭 도메인)이고, 원형과 품사 분석은 Open Scriptures Hebrew Bible(CC BY 4.0), 사전은 OSHB가 교정한 Strong 히브리어 사전(CC BY 4.0)입니다. CC BY라서 출처 표시를 지워서는 안 됩니다. 장·절 번호는 히브리어 성경 기준이라 요엘, 말라기, 시편 표제 등에서 한글·영어 성경과 다릅니다. `python3 scripts/bible/build_wlc.py <morphhb 경로> <HebrewLexicon 경로>` 로 다시 만듭니다.
- `/bible` 은 성경 목록으로 바로 열립니다. 홍해 화면은 2026-12-25에 뺐습니다. "오늘의 말씀"은 신문 16면에 나오고, 번역은 Studio 의 **Word for today** 에서 고칩니다.
- 단어 카드의 "BTTB 해설"은 `data/lexicon/lemmas.ts` 의 한·영 해설을 원형(lemma)으로 찾아 붙입니다. 여기에 원형을 추가하면 신약 전체에서 그 단어에 해설이 붙습니다.
- 헬라어 단어 카드의 "어원"은 `scripts/bible/origins_greek.txt` 에 있습니다 (265단어, 베이커스의 『헬라어 어원 사전』을 바탕으로 새로 쓴 글). 고친 뒤 `python3 scripts/bible/build_origins.py` 를 돌리면 성경에, 이어서 `python3 scripts/paper/build_days.py` 를 돌리면 신문에 반영됩니다. 이 어원이 있는 단어에서는 BTTB 해설의 옛 어원 줄이 보이지 않습니다. 제목과 출처 문구는 Studio 의 **Site wording** 에서 고칩니다.
- 장별 한·영 번역은 `data/bible/notes/<책코드>-<장>.json` 에 넣으면 그 장 아래에 나옵니다(지금은 마태복음 1장).

## 신문 칼럼 (8면)

- 가장 쉬운 길은 [BTTB 편집국](https://claude.ai/artifact/FZe3uaryNwTqbhDz8QNzMp)입니다. 한국어로 쓰면 문단마다 1:1로 영어로 옮기고, **발행** 을 누르면 두 언어가 함께 8면에 실립니다. 사진이나 영상을 넣으려면 발행한 뒤 아래 관리자 화면에서 그 칼럼을 엽니다. 그 뒤에 편집국에서 다시 발행하면 넣은 사진이 빠지므로, 마지막 손질은 관리자 화면에서 합니다.
- 두 언어로 실린 칼럼에는 "원문과 영어 나란히 보기" 단추가 나옵니다.

- 관리자 화면(`/studio`) → **My column · 내 칼럼 쓰기** → 새로 만들기. 영어나 한국어, 또는 두 언어로 제목과 본문을 쓰고 **Publish** 하면 신문 8면에 실립니다.
- 본문에는 제목, 인용, 가운데 큰 글, 시·성경 구절, 목록, 굵게·기울임·밑줄·형광펜·붉은 글자·크기, 링크, 사진, 유튜브 영상, 구분선을 넣을 수 있습니다.
- **모양과 발행** 탭: 실을 날짜(앞날이면 그날 실림), 1면에 알리기, 제목 크기, 본문 단 수, 첫 글자 크게.
- 8면에 다 들어가지 않으면 "칼럼 전체 읽기" 버튼이 나옵니다. 지난 칼럼은 8면 아래에 모입니다.
- 칼럼란 이름, 글쓴이 이름, 소개, 사진은 **Column heading · 칼럼란 이름과 글쓴이** 에서 고칩니다.
- 발행한 칼럼이 하나도 없을 때는 `sanity/columnSample.json` 의 짧은 안내글이 보입니다.

## 신문의 다른 면

관리자 화면 → **Newspaper · 신문의 지면** 을 누르면 면마다 목록이 나옵니다. 하나를 누르면 지금 신문에 실린 글이 이미 채워져 있습니다. 고치고 **Publish** 를 누릅니다.

| 목록 | 어디에 나오나 |
| --- | --- |
| **Stories · 오늘 신문의 기사** | 1–7면, 9면 |
| **Calvin & Bavinck** | 7면. 매주 일요일에 다음 글로 바뀝니다. |
| **Groups · 단체 소개** | 10면. 새 단체는 **＋ 새 단체 넣기** 를 누르고, 목록 위쪽의 연필(+) 단추로 만듭니다. |
| **Ads · 광고** | 11면. 새 광고는 **＋ 새 광고 넣기** 에서 만듭니다. 시작하는 날과 마지막 날을 넣으면 그 사이에만 나옵니다. |
| **Westminster** | 12–13면. 2026년 12월 27일(일)부터 매주 한 문항. 지금 12주치가 있습니다. 해설과 낱말 풀이도 여기서 고칩니다. |
| **Hebrew & Greek** | 14–15면. 2026년 12월 25일부터 매일 한 과. 지금 28일치가 있고, 다 쓰면 처음으로 돌아갑니다. |
| **Newspaper wording** | 면 이름, 단추, 재생기 글자 등 고정 문구 |

- 단체나 광고를 빼려면 그 문서에서 **신문에서 빼기** 를 켭니다.
- 기사, 칼빈과 바빙크, 단체, 광고, 웨스트민스터, 히브리어·헬라어에는 모두 **사진** 칸이 있습니다. 마지막 면 사진은 **Newspaper wording** 의 "마지막 면" 탭에 있습니다. 사진은 흑백과 원래 색 가운데 고릅니다.
- 기사의 **큰 숫자나 목록** 칸에서 크게 찍힌 숫자, 책 목록, 연도별 글귀를 고칩니다. 빼려면 **큰 숫자나 목록 빼기** 를 켭니다.
- 하루치 신문을 만드는 규칙은 `docs/DAILY_PAPER.md` 에 있습니다.
- 영상은 처음 누른 자리에서 재생되고, 페이지를 넘기면 신문 위의 재생기로 옮겨 가 이어집니다. 재생한 영상은 그 재생 목록에 모입니다. 유튜브 규정에 따라 영상 화면은 가로세로 200픽셀보다 작게 하지 않습니다.
