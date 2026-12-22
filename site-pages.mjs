import { countryProfile } from "./country-profiles.mjs";
import {guideLinks,sections,renderGuide} from './guide-pages.mjs';
import {intros} from './intro-copy.mjs';
import {languages} from './languages.mjs';
import { t } from "./i18n.mjs";

export const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export function normalizeSiteUrl(value = "") {
  if (!value.trim()) return "";
  const u = new URL(value);
  if (u.protocol !== "https:" || u.username || u.password || u.search || u.hash)
    throw Error(
      "SITE_URL must be an HTTPS base URL without credentials, query or fragment",
    );
  return u.href.replace(/\/+$/, "") + "/";
}
const COPY = {
  ko: {
    title: "KEEP LEFT | 좌측통행 운전 연습과 무료 레이싱 게임",
    description:
      "일본·호주·뉴질랜드 19개 코스에서 좌측통행과 주차를 연습하세요. 에이펙스 스프린트에서는 도심 야경, 해안, 숲길을 달리며 AI 차량 19대와 경쟁합니다. 설치 없이 즐기는 무료 웹게임.",
    eyebrow: "좌측통행 운전 연습",
    headline: "왼쪽 차로에서<br><em>첫 드라이브</em>",
    lede: "복잡한 도시부터 조용한 해안 마을까지.<br>한 번에 10분 이내, 새로운 길에 익숙해지는 드라이브.",
    play: "무료로 플레이",
    browse: "코스 둘러보기",
    beta: "개발 중인 테스트 버전",
    image: "실제 게임 플레이 화면 — 우핸들 운전석과 교차로",
    countries: "개국",
    courses: "개 코스",
    minutes: "분 이내 예상",
    choose: "국경보다, 달리고 싶은 길.",
    chooseText:
      "국가 선택 단계 없이 코스를 고르세요. 나라와 지역, 예상 시간과 별점이 함께 보입니다.",
    all: "전체 코스",
    select: "이 코스 선택",
    time: "분",
    difficulty: "난이도",
    featuresTitle: "출발에서 주차까지, 하나의 드라이브.",
    features: [
      [
        "01",
        "왼쪽 차로를 찾는 감각",
        "교차로에서 좌회전하고, 대향차를 기다린 뒤 우회전하세요. 횡단보도에서는 보행자에게 양보합니다.",
      ],
      [
        "02",
        "네 차량, 다른 시야",
        "승용차·승합차·해치백·SUV의 차폭과 눈높이 차이를 느껴 보세요. 사이드미러와 후방카메라로 주차를 마무리합니다.",
      ],
      [
        "03",
        "내 속도로, 내 난이도로",
        "한산·보통·혼잡 중 교통량을 고르세요. 안전운전 점수를 쌓고 완료 후 잘한 점과 개선할 점을 확인합니다.",
      ],
    ],
    raceTitle:"결승선을 먼저 통과하세요!",
    raceCopy:"네온 시티의 빌딩 사이, 블루 코스트의 해안 고속도로, 파인 리지의 산길에서 약 5분간 펼쳐지는 에이펙스 스프린트. 가상 폐쇄 코스에서 AI 차량 19대와 기록을 겨루세요. 추월과 무충돌 코너 통과로 충전하고 스페이스바나 BOOST 버튼으로 가속하세요. 결승선 통과 즉시 기록이 확정됩니다.",
    racePlay:"레이싱 게임 시작",
    devices: "키보드로도. 터치로도.",
    deviceText:
      "PC는 방향키로 가속·제동·조향. 정차 중 브레이크를 누른 채 C로 전후진을 전환하고 V로 파킹을 조작하세요. 스마트폰·태블릿은 화면 버튼과 가로 전체화면을 이용할 수 있습니다.",
    scopeTitle: "짧은 코스, 분명한 재현 범위.",
    scopeText:
      "도로·건물·해안선은 OpenStreetMap, 지형은 공개 표고 자료를 참고했습니다. 지역별 거리 사진에서 건축·수목의 특징을 반영했습니다. 개별 건물의 실사 복제는 아니며 교통·신호 주기·주차면은 연습용입니다. 실제 플레이 시간은 교통량과 운전 방식에 따라 달라집니다.",
    scopeNote:
      "일본·호주·뉴질랜드의 모든 운전 규칙을 다루는 교육 과정은 아닙니다. 실제 운전 전에는 현지 도로 규칙을 확인하세요. 최신 WebGL 지원 브라우저와 그래픽 가속이 필요합니다.",
    ready: "다음 모퉁이에서 만나요.",
    faqTitle: "플레이 전에 궁금한 점",
    faqs: [
      [
        "기록은 어디에 저장되나요?",
        "레이싱 최고 기록은 이 브라우저에 저장됩니다. 운전 연습이나 레이싱에서 랭킹에 등록하면 Firebase에 익명 사용자 ID와 코스, 1~6자리 태그, 등록 시각과 함께 연습 교통량·점수 또는 레이스 완주 시간이 저장됩니다. 상위 기록은 공개 조회되며 응답에 익명 ID와 시각도 포함됩니다. 개인 정보가 들어간 이니셜은 피하세요.",
      ],
      [
        "설치하거나 가입해야 하나요?",
        "아니요. 브라우저에서 무료로 플레이할 수 있으며 회원가입은 필요하지 않습니다.",
      ],
      [
        "실제 목적지까지 몇 시간씩 운전하나요?",
        "아니요. 실제 도로 형태에서 짧은 구간을 골랐습니다. 모든 코스의 예상 소요 시간은 10분 이내이며, 정체나 주차에 따라 실제 플레이 시간은 더 길어질 수 있습니다.",
      ],
      [
        "모바일에서도 할 수 있나요?",
        "터치 조작을 지원하며 가로 화면을 권장합니다. 기기 성능에 따라 속도가 달라집니다. 일부 iPhone·iPad는 Safari에서 홈 화면에 추가한 뒤 전체화면으로 실행할 수 있습니다.",
      ],
    ],
    credit:
      "지도: © OpenStreetMap 기여자 · 일본 지형·항공사진: 국토지리원 · 해외 지형: Mapzen Terrain Tiles (Geoscience Australia·LINZ·USGS)",
    back: "게임으로",
    source: "프로젝트",
    lang: "언어",
    courseCount: (n) => `${n}개의 짧은 드라이브`,
  },
  en: {
    title:
      "KEEP LEFT | Free left-side driving simulator and racing game",
    description:
      "Practise driving on the left and parking on 19 routes in Japan, Australia and New Zealand. Race 19 rivals on three closed tracks. Play free in your browser.",
    eyebrow: "LEFT-SIDE DRIVING PRACTICE",
    headline: "Learn to drive<br><em>on the left.</em>",
    lede: "From busy city blocks to quiet coastal towns.<br>Get familiar with the left side, one short drive at a time.",
    play: "Play for free",
    browse: "Explore courses",
    beta: "Test version · in development",
    image:
      "Actual gameplay — a right-hand-drive cockpit approaching a junction",
    countries: "countries",
    courses: "courses",
    minutes: "min estimated maximum",
    choose: "Pick a road. Find your rhythm.",
    chooseText:
      "Choose a course directly. Each card shows its country, location, estimated duration and difficulty.",
    all: "All courses",
    select: "Choose this course",
    time: "min",
    difficulty: "Difficulty",
    featuresTitle: "One drive. All the way to parking.",
    features: [
      [
        "01",
        "Build a feel for the left lane",
        "Turn left, wait for oncoming traffic before turning right, and give people time to cross.",
      ],
      [
        "02",
        "Four cars. Different perspectives.",
        "Try the four fictional KL cars to experience different widths and eye heights. Use the door mirrors and reversing camera to park.",
      ],
      [
        "03",
        "Find your own pace",
        "Choose light, normal or busy traffic. Earn points for safe driving and review your strengths and areas to improve.",
      ],
    ],
    raceTitle:"First across the line!",
    raceCopy:"Race 19 AI rivals through Neon City, along Blue Coast or around Pine Ridge. Each fictional closed track takes about five minutes. Charge by passing and cornering cleanly, then press Space or tap BOOST. Your time locks in as you cross the finish line.",
    racePlay:"Start racing",
    devices: "Keys or touch. Your choice.",
    deviceText:
      "On a computer, use the arrow keys to accelerate, brake and steer. Hold the brake while stopped, then press C to switch drive/reverse or V for parking hold. Phones and tablets have touch controls and a landscape fullscreen option.",
    scopeTitle: "Short courses. An honest view of the world.",
    scopeText:
      "Roads, building footprints and coastlines use OpenStreetMap; terrain uses public elevation data. Local street photos inform architecture and vegetation. Individual buildings are interpretations, while traffic, signal timing and parking bays are practice arrangements. Actual play time varies with traffic and driving style.",
    scopeNote:
      "This is not a complete driving course or a substitute for the local road code. Check local rules before driving in real life. A recent WebGL-capable browser with graphics acceleration is required.",
    ready: "See you at the next corner.",
    faqTitle: "Before you set off",
    faqs: [
      [
        "Where are my records stored?",
        "Race bests are saved in this browser. Submitting a practice score or race time to Firebase records an anonymous user ID, course, 1–6 character tag, submission time and either traffic level and score or race time. Top records are public, including the anonymous ID and time in the response. Avoid personal information in your tag.",
      ],
      [
        "Do I need to install anything or sign up?",
        "No. Play for free in your browser, with no account required.",
      ],
      [
        "Will a drive take hours in real time?",
        "No. Courses use short sections of real road layouts. All estimated durations are within 10 minutes; queues and parking can make actual play take longer.",
      ],
      [
        "Can I play on my phone?",
        "Yes, touch controls are available. Landscape mode is recommended and performance depends on your device. On some iPhones and iPads, use Safari’s Add to Home Screen to play fullscreen.",
      ],
    ],
    credit:
      "Map: © OpenStreetMap contributors · Japanese elevation and aerial imagery: GSI Japan · Overseas terrain: Mapzen Terrain Tiles (Geoscience Australia, LINZ, USGS)",
    back: "Play",
    source: "Project",
    lang: "Language",
    courseCount: (n) => `${n} short drives`,
  },
};
function routeSvg(course) {
  const coords = course.preview || [],
    xs = coords.map((p) => p[0]),
    ys = coords.map((p) => p[1]);
  const lat = (course.origin[1] * Math.PI) / 180,
    cos = Math.cos(lat),
    xmin = Math.min(...xs),
    xmax = Math.max(...xs),
    ymin = Math.min(...ys),
    ymax = Math.max(...ys);
  const scale = Math.min(
    240 / ((xmax - xmin) * cos || 1),
    130 / (ymax - ymin || 1),
  );
  const points = coords.map(([x, y]) => [
    160 + (x - (xmin + xmax) / 2) * cos * scale,
    88 - (y - (ymin + ymax) / 2) * scale,
  ]);
  const path = points
      .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`)
      .join(" "),
    a = points[0] || [0, 0],
    z = points.at(-1) || a;
  return `<svg viewBox="0 0 320 176" aria-hidden="true"><path class="map-grid" d="M0 44H320M0 88H320M0 132H320M80 0V176M160 0V176M240 0V176"/><path class="route-shadow" d="${path}"/><path class="route-line" d="${path}"/><circle cx="${a[0]}" cy="${a[1]}" r="5" class="route-start"/><circle cx="${z[0]}" cy="${z[1]}" r="5" class="route-end"/></svg>`;
}
const locales={ko:'ko_KR',en:'en_GB',ja:'ja_JP',zh:'zh_CN',es:'es_ES',fr:'fr_FR',pt:'pt_BR',ar:'ar_SA',hi:'hi_IN',bn:'bn_BD',ru:'ru_RU',id:'id_ID'};
export const variants=section=>section?['ko','en']:Object.keys(languages);
function languageLinks(lang){
  return '<nav class="guide-links" aria-label="Languages">'+variants('').map(code=>'<a href="../'+code+'/" lang="'+code+'" dir="auto"'+(code===lang?' aria-current="page"':'')+'>'+languages[code].split(' ').slice(1).join(' ')+'</a>').join('')+'</nav>';
}
export function seoHead({
  lang,
  title,
  description,
  siteUrl = "",
  verification = "",
  preview = false,
  path = `${lang}/`,
}) {
  const base = normalizeSiteUrl(siteUrl),
    e = escapeHtml;
  const url = base ? new URL(path, base).href : "",
    image = base ? new URL("screenshots/drive-world-014.jpg", base).href : "";
  return `<meta name="description" content="${e(description)}">
<meta name="robots" content="${preview ? "noindex,follow" : "index,follow,max-image-preview:large"}">
<meta property="og:type" content="website"><meta property="og:site_name" content="KEEP LEFT">
<meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(description)}"><meta property="og:locale" content="${locales[lang]}">
<meta name="twitter:card" content="summary_large_image">
${
  base
    ? `<link rel="canonical" href="${e(url)}"><meta property="og:url" content="${e(url)}"><meta property="og:image" content="${e(image)}"><meta property="og:image:alt" content="KEEP LEFT gameplay">
${variants(path.slice(3)).map((l) => `<link rel="alternate" hreflang="${l}" href="${e(new URL(l + "/" + path.slice(3), base).href)}">`).join("\n")}
<link rel="alternate" hreflang="x-default" href="${e(new URL("en/" + path.slice(3), base).href)}">`
    : ""
}
${verification ? `<meta name="google-site-verification" content="${e(verification)}">` : ""}`;
}
export function renderLanding({
  lang = "ko",
  courses,
  siteUrl = "",
  verification = "",
  preview = false,
}) {
  const c = COPY[lang],
    e = escapeHtml,
    base = normalizeSiteUrl(siteUrl),
    play = `../?lang=${lang}`;
  const schema = {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: "KEEP LEFT",
    description: c.description,
    inLanguage: Object.keys(languages),
    genre: ["Driving simulation", "Racing"],
    gamePlatform: "Web browser",
    isAccessibleForFree: true,
    playMode: "SinglePlayer",
    ...(base
      ? {
          url: new URL(lang + "/", base).href,
          image: new URL("screenshots/drive-world-014.jpg", base).href,
        }
      : {}),
  };
  const cards = courses
    .map((course) => {
      const name = t(course.name, lang),
        where = `${lang === "en" ? countryProfile(course.country).english : countryProfile(course.country).name} · ${t(course.region, lang)}`;
      return `<article class="road-card" data-country="${course.country}"><div class="route-art">${routeSvg(course)}<span>${e(t(course.category, lang))}</span></div><div class="road-body"><p class="place">${e(where)}</p><h3>${e(name)}</h3><div class="road-stats"><b>${course.minutes.join("–")} ${c.time}</b><span aria-label="${c.difficulty} ${course.stars} / 5">${"★".repeat(course.stars)}<i>${"☆".repeat(5 - course.stars)}</i></span></div><p class="road-features">${course.features
        .slice(0, 3)
        .map((f) => e(t(f, lang)))
        .join(
          " · ",
        )}</p><a href="${play}&amp;course=${encodeURIComponent(course.id)}">${c.select}<span aria-hidden="true">↗</span></a></div></article>`;
    })
    .join("");
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#101a23"><title>${e(c.title)}</title>${seoHead({ lang, title: c.title, description: c.description, siteUrl, verification, preview })}<link rel="icon" href="../app-icon.svg" type="image/svg+xml"><link rel="stylesheet" href="../landing.css"><script type="application/ld+json">${JSON.stringify(schema).replace(/</g, "\\u003c")}</script></head><body>
<a class="skip-link" href="#courses">${c.browse}</a><header class="site-header"><a class="wordmark" href="./">KEEP LEFT<span>DRIVING EXPERIENCE</span></a><nav aria-label="${c.lang}"><a href="../ko/" lang="ko" ${lang === "ko" ? 'aria-current="page"' : ""}>한국어</a><a href="../en/" lang="en" ${lang === "en" ? 'aria-current="page"' : ""}>English</a><a class="nav-play" href="${play}">${c.back} ↗</a></nav></header>
<main><section class="landing-hero"><img class="hero-shot" src="../screenshots/drive-world-014.jpg" width="1440" height="900" alt="${e(c.image)}" fetchpriority="high"><div class="hero-shade"></div><div class="hero-copy"><p class="eyebrow">${c.eyebrow}</p><h1>${c.headline}</h1><p class="lede">${c.lede}</p><div class="hero-actions"><a class="cta" href="${play}">${c.play} <span>→</span></a><a class="quiet-link" href="#courses">${c.browse} ↓</a></div><small class="beta"><i></i>${c.beta}</small></div><div class="hero-caption">IN-GAME FOOTAGE / KEEP LEFT</div></section>
<div class="quick-facts"><div><strong>03</strong><span>${c.countries}</span></div><div><strong>${courses.length}</strong><span>${c.courses}</span></div><div><strong>10</strong><span>${c.minutes}</span></div><div class="fact-note">JAPAN / AUSTRALIA / NEW ZEALAND</div></div>
<section class="section racing-intro"><p class="eyebrow">APEX SPRINT　/　TIME ATTACK</p><h2>${c.raceTitle}</h2><p>${c.raceCopy}</p><a class="cta" href="${play}&amp;mode=race">${c.racePlay} →</a></section>
${guideLinks(lang)}<section id="courses" class="section courses-section"><div class="section-heading"><div><p class="eyebrow">CHOOSE YOUR DRIVE</p><h2>${c.choose}</h2><p>${c.chooseText}</p></div><span class="course-count">${c.courseCount(courses.length)}</span></div><div class="road-grid">${cards}</div></section>
<section class="section experience"><p class="eyebrow">THE DRIVE</p><h2>${c.featuresTitle}</h2><div class="feature-grid">${c.features.map(([n, title, body]) => `<article><span class="feature-number">${n}</span><h3>${title}</h3><p>${body}</p></article>`).join("")}</div></section>
<section class="section details-section"><div><p class="eyebrow">PLAY YOUR WAY</p><h2>${c.devices}</h2><p>${c.deviceText}</p><div class="key-art" aria-hidden="true"><span>←</span><span>↑<br>↓</span><span>→</span><b>C</b><b>V</b></div></div><div class="scope"><h3>${c.scopeTitle}</h3><p>${c.scopeText}</p><p>${c.scopeNote}</p></div></section>
<section class="section faq"><h2>${c.faqTitle}</h2>${c.faqs.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</section><section class="final-invite"><h2>${c.ready}</h2><a class="cta" href="${play}">${c.play} <span>→</span></a></section></main>
${languageLinks(lang)}<footer class="site-footer"><strong>KEEP LEFT</strong><p>${c.credit}</p><a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a><a href="https://github.com/simon11006/japandrive">${c.source} ↗</a></footer></body></html>`;
}
export function renderInternational(options,pack){
  const {lang,courses,siteUrl}=options;
  const [heading,description,practice,racing,play,race,choose]=intros[lang];
  const title=heading+' | KEEP LEFT',e=escapeHtml;
  const start='../?lang='+lang;
  const schema={'@context':'https://schema.org','@type':'VideoGame',name:'KEEP LEFT',description,
    inLanguage:variants(''),gamePlatform:'Web browser',isAccessibleForFree:true,
    ...(siteUrl?{url:new URL(lang+'/',siteUrl).href,image:new URL('screenshots/drive-world-014.jpg',siteUrl).href}:{})};
  const cards=courses.map(c=>{
    const name=pack[t(c.name,'en')],country=pack[countryProfile(c.country).english];
    if(!name||!country)throw Error(lang+' missing '+c.id);
    return '<article class="road-card"><div class="route-art">'+routeSvg(c)+'</div><div class="road-body"><p class="place">'+e(country)+'</p><h3>'+e(name)+'</h3><p>'+c.minutes.join('–')+' '+e(pack.min)+' · '+(c.distance/1000).toFixed(1)+' km · '+'★'.repeat(c.stars)+'</p><a href="'+start+'&amp;course='+c.id+'">'+e(play)+' ↗</a></div></article>';
  }).join('');
  return '<!doctype html><html lang="'+lang+'" dir="'+(lang==='ar'?'rtl':'ltr')+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+e(title)+'</title>'+seoHead({...options,title,description})+'<link rel="icon" href="../app-icon.svg"><link rel="stylesheet" href="../landing.css"><script type="application/ld+json">'+JSON.stringify(schema)+'</script></head><body><main><div class="guide international"><a href="'+start+'">KEEP LEFT ↗</a><h1>'+e(heading)+'</h1><p>'+e(description)+'</p><a class="cta" href="'+start+'">'+e(play)+' →</a><img src="../screenshots/drive-world-014.jpg" alt="KEEP LEFT" width="1440" height="900"><h2>'+e(pack['Driving practice'])+'</h2><p>'+e(practice)+'</p><h2>APEX SPRINT</h2><p>'+e(racing)+'</p><a class="cta" href="'+start+'&amp;mode=race">'+e(race)+' →</a></div><section class="section"><h2>'+e(choose)+'</h2><div class="road-grid">'+cards+'</div></section></main>'+languageLinks(lang)+'<footer class="guide-links"><a href="../en/privacy/" lang="en" hreflang="en"><span lang="'+lang+'">'+e(pack.privacyLink)+'</span> (EN)</a><a href="../en/terms/" lang="en" hreflang="en"><span lang="'+lang+'">'+e(pack.termsLink)+'</span> (EN)</a><a href="../en/contact/" lang="en" hreflang="en"><span lang="'+lang+'">'+e(pack.contactLink)+'</span> (EN)</a><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a></footer></body></html>';
}
export function renderSection(options,section){return renderGuide(options,section,seoHead,routeSvg,escapeHtml)}
export function renderSitemap(siteUrl) {
  const base = normalizeSiteUrl(siteUrl);
  if (!base) return null;
  const entries=sections.flatMap(section=>{
    const codes=variants(section);
    const link=lang=>escapeHtml(new URL(lang+'/'+section,base).href);
    const alternates=[...codes,'x-default'].map(code=>'<xhtml:link rel="alternate" hreflang="'+code+'" href="'+link(code==='x-default'?'en':code)+'"/>').join('');
    return codes.map(lang=>'<url><loc>'+link(lang)+'</loc>'+alternates+'</url>');
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml"><url><loc>'+escapeHtml(base)+'</loc></url>\n'+entries.join('\n')+'</urlset>\n';
}
export function renderRobots(siteUrl = "", preview = false) {
  const base = normalizeSiteUrl(siteUrl),
    prefix = base ? new URL(base).pathname : "/";
  return `User-agent: *\n${preview ? "Disallow: /" : `Allow: /\nDisallow: ${prefix}tests/\nDisallow: ${prefix}scripts/\nDisallow: ${prefix}data/course-sources/`}${base && !preview ? "\nSitemap: " + new URL("sitemap.xml", base).href : ""}\n`;
}
