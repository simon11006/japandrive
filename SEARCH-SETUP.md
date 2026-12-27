# 검색 노출 준비

현재 GitHub Pages 배포 주소를 임시 기준으로 사용합니다. 별도 도메인을 정하면 아래 설정으로 변경할 수 있습니다. 검색 등록과 색인 요청은 소유자가 진행합니다.

## Google Search Console 등록 순서

1. [Search Console](https://search.google.com/search-console/)에서 URL 접두어 속성을 선택하고 `https://simon11006.github.io/japandrive/`를 입력합니다.
2. HTML 태그 방식으로 발급된 메타 태그의 content 값만 [GitHub Actions 저장소 변수](https://github.com/simon11006/japandrive/settings/variables/actions)에 `GOOGLE_SITE_VERIFICATION` 이름으로 저장합니다.
3. [Publish game](https://github.com/simon11006/japandrive/actions/workflows/pages.yml)에서 main을 다시 배포합니다. 완료 후 Search Console에서 소유권 확인을 누릅니다. 배포가 끝난 뒤에도 변수를 유지합니다.
4. 사이트맵에 `sitemap.xml`을 제출합니다. 전체 주소는 https://simon11006.github.io/japandrive/sitemap.xml 입니다.
5. URL 검사에서 게임 기본 주소, `ko/`, `en/` 각각의 공개 URL을 검사하고 색인 생성을 요청합니다. 검색 등재와 순위는 보장되지 않습니다.

GitHub 프로젝트 경로의 robots.txt는 도메인 최상위 robots.txt를 대신할 수 없으므로 사이트맵을 직접 제출합니다. Google Play 스토어 등록과는 별개입니다.

## 준비한 것

- `/ko/`와 `/en/`: 서버에서 바로 읽을 수 있는 한국어·영어 HTML, 개별 제목·설명, 명시적인 언어 전환 링크, 플레이·코스 링크.
- 모바일 레이아웃, 실제 게임 스크린샷, 공유용 Open Graph 메타데이터, 사실에 근거한 `VideoGame` JSON-LD. 별점은 코스 난이도이며 리뷰 평점으로 등록하지 않습니다.
- `robots.txt`, 대표 주소(canonical), 상호 `hreflang`, XML 사이트맵 생성기.
- Netlify deploy preview는 `noindex` 처리. 개발 테스트와 지도 원자료는 정적 배포에서 제외.

## 언어와 색인

게임 메뉴는 한국어와 영어, 일본어, 중국어 간체, 스페인어, 프랑스어, 포르투갈어, 러시아어, 힌디어, 벵골어, 인도네시아어, 아랍어를 지원합니다. 추가 언어는 Argos Translate 모델로 오프라인 번역 후 주요 메뉴를 교정했습니다. 코스명과 주행 안내, 기록 화면까지 번역하며 브랜드·키 이름·현지 도로 표기는 유지합니다. 자동 번역 문구는 현지 사용자 검수를 권장합니다.

언어 링크, 직접 저장한 언어, 호스트의 접속 국가, 기기의 도시 시간대 순으로 확인합니다. 여러 언어가 가능한 지역에서는 브라우저 언어가 일치할 때만 사용하고 모호하면 영어를 적용합니다. GitHub Pages에는 국가 정보가 없어 기기 설정으로 추정합니다. Auto는 저장값을 지웁니다.

배포 후 `node scripts/audit-site.mjs https://simon11006.github.io/japandrive/`로 공개 페이지의 상태 코드와 대표 주소, 언어 연결, 내부 링크, 제목과 설명을 점검합니다. 도메인을 바꾸면 검사 주소도 새 주소로 바꿉니다.

색인 대상은 총 217개입니다. 게임 1개와 언어별 18개 페이지(소개, 국가 3곳, 도시·지역 10곳, 가이드, 개인정보 처리방침, 약관, 문의)를 12개 언어로 제공합니다. 각 페이지는 같은 주제의 번역본끼리만 연결합니다. GitHub Pages에서는 폴더 주소 끝의 슬래시가 빠지면 서버에서 보정하며, 명시적인 index.html은 브라우저에서 쿼리와 해시를 보존해 폴더 주소로 바꿉니다. 이때 대표 주소도 같은 폴더로 지정합니다. 언어, 모드, 코스 매개변수는 루트를 대표 주소로 사용합니다. 안내 페이지는 방문자 지역에 따라 이동하지 않습니다.

## 도메인 이전과 검색 등록

1. 새 도메인과 HTTPS를 먼저 준비합니다. Cloudflare Pages에서는 main, Node 22, 빌드 명령 `node scripts/build-site.mjs`, 출력 폴더 `_site`를 지정합니다. Functions가 활성화된 경우 /region 응답과 캐시 방지 설정을 확인합니다. 테스트 브랜치는 색인에서 제외합니다.
2. 새 호스트의 SITE_URL을 최종 HTTPS 주소로 설정하고 경로, 게임, 랭킹, 언어, 사이트맵을 확인합니다. Firebase에서 새 호스트의 익명 인증과 기록 등록도 확인합니다.
3. 새 주소 확인 후에만 GitHub 저장소 변수 SITE_URL을 변경합니다. 다른 호스트로 이전하면 기존 GitHub Pages의 각 HTML이 같은 경로로 이동하며 쿼리와 해시를 보존합니다. 새 도메인 루트의 _redirects는 /japandrive/ 경로를 제거합니다. 별도 도메인 별칭은 호스트에서 대표 주소로 경로와 쿼리를 보존하는 301을 설정하세요. [Cloudflare 리디렉션](https://developers.cloudflare.com/pages/configuration/redirects/)
4. [네이버](https://searchadvisor.naver.com/)의 NAVER_SITE_VERIFICATION과 [Bing](https://www.bing.com/webmasters/)의 BING_SITE_VERIFICATION에 발급 태그의 content 값만 각각 설정합니다. [다음](https://webmaster.daum.net/)은 DAUM_VERIFICATION에 #DaumWebMasterTool: 로 시작하는 공개 확인 줄만 넣습니다. PIN이나 계정 암호는 입력하지 않습니다. 다음 확인 줄은 도메인 루트에만 생성합니다.
5. 배포 후 각 도구에서 소유 확인을 완료하고 사이트맵 제출을 지원하는 곳에는 sitemap.xml을 제출합니다. [다음 검색등록](https://register.search.daum.net/)도 별도로 확인합니다. 기존과 새 주소에서 대표 URL과 리디렉션을 점검합니다.

## 애드센스 신청 전 확인

현재 공개 게임은 광고를 송출하지 않습니다. 아래 준비만으로 심사 통과가 보장되지는 않습니다.

12개 언어 모두 빈 광고 자리를 `hidden`으로 숨겨 두었습니다. 광고 코드가 없어 공간을 차지하거나 광고 서버에 접속하지 않습니다.

- `home-after-intro`와 `home-after-garage`는 첫 화면을 아래로 내렸을 때 운전 연습 소개 다음과 차량 소개 다음에 있습니다.
- `region-after-courses`는 국가·도시별 코스 목록 아래에 있고 `guide-after-parking`은 가이드의 주차 설명 다음에 있습니다.
- 신청 후에는 우선 한 곳에서만 표시를 확인하세요. 게임 메뉴나 주행 화면으로 바뀌면 광고가 남지 않도록 하고, 이용약관·개인정보처리방침·문의 페이지에는 광고 자리를 두지 않습니다.

1. 한국어 [가입 요건](https://support.google.com/adsense/answer/9724?hl=ko)에서 신청자 연령(만 19세 이상), 자체 콘텐츠와 정책 준수 여부를 확인합니다. 게임의 이미지, 지도, 폰트, 소리와 기타 외부 자료의 상업적 이용 범위와 출처 표기를 점검합니다.
2. [사이트 URL 규칙](https://support.google.com/adsense/answer/2784438?hl=ko)에 따라 /japandrive/ 같은 경로를 뺀 신청용 도메인을 정합니다. 도메인 루트에서 게임과 소개 페이지가 실제로 열리는지 먼저 확인합니다. [GitHub Pages의 상업적 사용 제한](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)을 검토하고 수익화 방식에 맞는 호스팅을 선택합니다. 도메인 주소만 바꿔도 기존 호스트 정책은 유지됩니다.
3. 운영자 정보와 비공개 문의 수단을 정합니다. 현재 GitHub 이슈는 공개되므로 민감한 정보를 요청하지 않습니다. 공개해도 되는 전용 지원 메일 주소를 site.config.json의 contactEmail에 지정하면 12개 언어의 문의와 개인정보 처리방침에 메일 링크가 표시됩니다. 비밀번호나 비공개 주소를 저장하지 마세요. 별도 메일이 없으면 빈 값으로 둡니다.
4. 공식 도메인 배포 설정의 SITE_URL을 정하고, 계정에서 발급받은 ca-pub-와 숫자 16자리로 된 게시자 ID를 ADSENSE_CLIENT에 넣습니다. [사이트 연결](https://support.google.com/adsense/answer/12169212?hl=ko)에서 메타 태그 방식으로 소유권을 확인합니다. 루트 운영 빌드에서는 google-adsense-account 태그와 [권장 ads.txt](https://support.google.com/adsense/answer/12171612?hl=ko)를 생성합니다. 광고 스크립트는 자동 삽입하지 않습니다. 예시 ID로 심사를 신청하지 마세요.
5. 실제 루트의 /ads.txt가 로그인 없이 열리고 계정의 DIRECT 항목과 일치하는지, 대표 주소와 사이트맵이 운영 도메인을 가리키는지 확인합니다. 사이트 연결과 결제 정보 등 계정 단계가 끝나면 심사를 요청합니다.

### 광고를 켜기 전

- 12개 언어의 help-copy.mjs에서 현재 광고가 없다는 문구를 실제 처리 내용으로 바꿉니다. [Google의 필수 고지](https://support.google.com/adsense/answer/1348695?hl=ko)에 맞춰 광고 파트너, 쿠키와 식별자 사용, 개인 맞춤 광고 설정 및 거부 방법을 안내하고 서비스 지역의 개인정보 의무를 확인합니다.
- 유럽경제지역·영국·스위스에서 개인 맞춤 광고를 제공할 경우 [Google 인증 CMP와 IAB TCF](https://support.google.com/adsense/answer/13554116?hl=ko)를 적용합니다. 동의·거부와 선택 변경이 실제로 동작하는지 확인합니다.
- [광고 게재위치 정책](https://support.google.com/adsense/answer/1346295?hl=ko)에 따라 게임 조작부, 시작 버튼, 링크 주변의 오클릭을 방지합니다. 첫 적용은 콘텐츠가 충분한 소개·코스 페이지로 한정하는 편을 권장합니다. 게임 내부 광고는 [H5 게임 광고](https://support.google.com/adsense/answer/9959170?hl=ko)의 이용 자격과 별도 연동 방식을 먼저 확인합니다.

## 로컬/빌드 확인

```text
node scripts/build-site.mjs --pages-only
node server.mjs
# http://127.0.0.1:8000/ko/ 와 /en/
node scripts/build-site.mjs
node --test tests/site-pages.test.mjs tests/world-courses.test.mjs
```

`_site`는 생성 산출물입니다. Netlify는 기존 Git 연결을 유지하며 이 폴더를 배포합니다. 실제 Netlify 주소·계정 상태는 저장소에서 확인할 수 없으므로 배포 결과는 Netlify 대시보드에서도 확인해야 합니다.

## 기준 자료

- [Google: 다국어 페이지의 별도 URL·hreflang](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites)
- [Google: 대표 URL](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls)
- [Google: 절대 주소를 사용하는 사이트맵](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- [NSW: 신호와 회전](https://www.nsw.gov.au/driving-boating-and-transport/driving-nsw/roads-safety-and-rules/stopping-giving-way-turning/traffic-lights)
- [NSW: 제한속도](https://www.nsw.gov.au/driving-boating-and-transport/driving-nsw/roads-safety-and-rules/safe-driving/speed-limits-and-cameras/speed-limits)
- [NZTA: 방문 운전자](https://www.nzta.govt.nz/travelling-on-our-roads/visitors-and-new-residents/visiting-new-zealand)
- [NZTA: 양보·신호 규칙](https://www.nzta.govt.nz/driving-skills/learn-to-drive/roadcode/general-road-code/about-driving/giving-way/the-give-way-rules)
- [OpenStreetMap 저작자 표시와 라이선스](https://www.openstreetmap.org/copyright)

원자료 파일의 `survey.url`, `bbox`, `retrievedAt`에 지도 출처와 조회 범위를 보존합니다. 국가 이름만 바꾼 일본 도로가 아닙니다. 모든 외벽·표고·시설의 현장 일치를 뜻하지는 않습니다.
