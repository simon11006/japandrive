// Regional packs use English as their fallback. Korean is the source language in the code; English is a
// dictionary of whole strings plus patterns for sentences that contain
// numbers or names. Any text that appears on screen is translated as it is
// inserted (MutationObserver), and canvas drawings call t() directly.

import {WORLD_EN} from './world-copy.mjs';
const requestedLanguage=new URLSearchParams(globalThis.location?.search||'').get('lang');
const saved = (() => {
  if(!globalThis.window)return null;
  try {
    return localStorage.getItem("keep-left-lang");
  } catch {
    return null;
  }
})();
import {chooseLanguage, detectCountry, languages} from './languages.mjs';
export {chooseLanguage};
function deviceZone() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone; }
  catch { return undefined; }
}
const country=globalThis.window && ![requestedLanguage,saved].some(k=>Object.hasOwn(languages,k)) ? await detectCountry() : '';
export const LANG = globalThis.window
  ? chooseLanguage(requestedLanguage, saved, deviceZone(), globalThis.navigator?.language,country)
  : 'ko';
let dictionary={};
if(!['en','ko'].includes(LANG)){
  const url=new URL('./languages/'+LANG+'.json',import.meta.url);
  url.search=new URL(import.meta.url).search;
  for(let attempt=0;attempt<2;attempt++){
    try {
      const response=await fetch(url,{signal:AbortSignal.timeout(5000),cache:attempt?'reload':'default'});
      if(response.ok===false)throw Error(response.status);
      dictionary=await response.json();
      break;
    } catch {
      if(attempt)console.warn('Language pack unavailable. Using English.');
    }
  }
}
function localize(value){
  if(typeof value!=='string') return value;
  const key=value.trim();
  if(!key || !dictionary.inDistance || (LANG==='ko'||LANG==='en'))return value;
  if(Object.hasOwn(dictionary,key))return value.replace(key,()=>dictionary[key]);
  const word=k=>dictionary[k]||k;
  const rules=[
    [/^In ([\d.,]+ ?k?m), ([^·]+?)(?: · (.+))?$/,(_,m,turn,street)=>{
      const action=turn.charAt(0).toUpperCase()+turn.slice(1);
      const label=word(action);
      const localized=['fr','es','pt','ru','id'].includes(LANG)?label.charAt(0).toLowerCase()+label.slice(1):label;
      return word('inDistance').replace('{m}',m).replace('{turn}',localized)+(street?' · '+street:'');
    }],
    [/^Arrive (\d\d:\d\d)$/,(_,time)=>word('etaTime').replace('{time}',time)],
    [/^Over the (\d+) km\/h limit · slow down\.$/,(_,n)=>word('overLimit').replace('{n}',n)],
    [/^([0-9.,–]+) min$/,(_,n)=>n+(['zh','ja'].includes(LANG)?'':' ')+word('min')],
    [/^([0-9.,–]+) (left|right) turns$/,(_,n,d)=>word(d==='left'?'Turn left':'Turn right')+' ×'+n],
    [/^([0-9.,–]+) (min|cars|pts)$/,(_,n,u)=>n+' '+word(u)],
    [/^(Test|Estimated|Arrive|Difficulty|Step|Route|forward|back|up|down) (.+)$/,(_,k,x)=>word(k)+' '+localize(x)],
    [/^([0-9:]+) \/ est\. (.+)$/,(_,clock,time)=>clock+' / '+word('Estimated')+' '+localize(time)],
    [/^(.+) to go on the route$/,(_,x)=>word('Distance')+' '+x],
    [/^Over the (.+) limit$/,(_,x)=>word('Speed limit')+' '+x],
    [/^Speed camera in (.+)$/,(_,x)=>word('Speed camera')+' '+x],
    [/^(Left|Right) turn ahead$/,(_,d)=>word('Turn '+d.toLowerCase())+' ↑'],
    [/^signal with ([ZX])\.$/,(_,k)=>word('Turn signal')+' '+k],
    [/^Signal at least 30 m before a (left|right) turn\.$/,(_,d)=>word('Turn '+d)+' · 30 m · '+word('Turn signal')],
    [/^([+−-]?\d+) pts$/,(_,n)=>n+' '+word('pts')],
    [/^(.+) target car park$/,(_,x)=>localize(x)+" · "+word("Car park")],
    [/^(.+) car park$/,(_,x)=>localize(x)+' · '+word('Parking')],
    [/^(.+) →$/,(_,x)=>localize(x)+' →'],
    [/^⚠ (.+)$/,(_,x)=>'⚠ '+localize(x)],
    [/^(Earned|Deductions) (.+) pts$/,(_,k,n)=>word(k)+' '+n+' '+word('pts')],
    [/^(\d+) min (\d+) s$/,(_,m,s)=>m+':'+s.padStart(2,'0')],
    [/^(.+) starting point$/,(_,x)=>word('Departure')+' · '+localize(x)],
    [/^(.+) \/ (.+)$/,(_,a,b)=>localize(a)+' / '+localize(b)],
    [/^(\d+)×$/,(_,n)=>n+"×"],
    [/^slow down\.$/,()=>word('Slow down')]
  ];
  for(const [pattern,format] of rules)if(pattern.test(key))return value.replace(key,()=>key.replace(pattern,format));
  if(key.includes(' · ')) return value.split(' · ').map(localize).join(' · ');
  return value;
}
export function raceStats(p,b,d){
  const template=LANG==='ko'?'추월 {p}회 · 부스트 {b}회 · 최장 무충돌 거리 {d} m':
    dictionary.raceStats||'Overtakes: {p} · Boosts: {b} · Longest clean run: {d} m';
  return template.replace('{p}',p).replace('{b}',b).replace('{d}',d);
}
export function tr(ko,en){ return LANG==='ko'?ko:localize(en); }
export function setLanguage(lang) {
  try {
    if(lang==="auto") localStorage.removeItem("keep-left-lang"); else localStorage.setItem("keep-left-lang", lang);
  } catch {}
  const url=new URL(location.href);if(lang==='auto') url.searchParams.delete('lang'); else url.searchParams.set('lang',lang);if(url.href===location.href)return location.reload();location.assign(url.href);
}

const EN = {
  "바다를 옆에 두고, 굽은 길에서 속도 유지하기": "Keep a steady speed through the coastal bends.",
  "수목과 옹벽 사이, 굽이와 좁은 길을 천천히": "Take the narrow bends between trees and retaining walls slowly.",
  "시내에서 출발해 고속도로를 거쳐 상점가 주차장까지": "Take the motorway from town to the shopping district car park.",
  "마을 좌측통행 출발점": "Village starting point",
  "온나 해안 마을": "Onna coastal village",
  "모토부 구릉 진입로": "Motobu hill road",
  "시내 주택가": "Residential district",
  "니시신주쿠 도심 주차장": "Nishi-Shinjuku car park",
  "신사이바시 GS 파크": "GS Park Shinsaibashi",
  "하카타역 동쪽 세이와 파크": "Seiwa Park, Hakata Station East",
  "고조자카 타임즈 주차장": "Times Gojozaka car park",
  "미나미 2조 주차장": "Minami 2-jo car park",
  "하나사키 마르셰 주차장": "Hanasaki Marche car park",
  "차탄 공영 주차장": "Chatan public car park",
  "나하 도심 주차장": "Central Naha car park",
  "해안 휴게 주차장": "Coastal rest area car park",
  "구릉 숙소 주차장": "Hillside hotel car park",
  "상점가 주차장": "Shopping district car park",
  "구릉 주차장": "Hillside car park",
  "언어":"Language",
  "운전석 시야와 좌석 위치를 조절합니다.":"Fit the driving seat to you",
  "조작 방법과 도로 규칙, 점수 안내":"Controls, starting and parking, Japanese road rules and penalties.",
  "이전 차량":"Previous car",
  "다음 차량":"Next car",
  "선택한 드라이브 코스 지도":"Course map",
  "드라이브 준비":"Drive setup",
  "주차 브레이크":"Parking brake",
  "시간대별 표지 확인":"Check signs",
  "연습용 제한속도":"Practice speed limit",
  "단속 구간을 포함해 도로에 표시된 제한속도를 지켜 주세요.":"Observe posted speed limits.",
  "랭킹 등록":"Rankings",
  "더 넓은 화면에서 운전하기": "Drive on a wider screen",
  "이 브라우저에서는 전체화면 전환을 지원하지 않습니다.": "This browser does not support full screen.",
  "iPhone·iPad에서는 Safari의 공유 메뉴에서": "On iPhone or iPad open the Safari share menu and choose",
  "홈 화면에 추가": "Add to Home Screen",
  "한 뒤 아이콘으로 실행하세요. 가로로 돌리면 앞 도로와 조작 버튼을 더 넓게 볼 수 있습니다.": "then launch from the icon. Rotate the device for more space.",
  "정차 후 처리 · Enter": "Stop first · Enter",
  "조향": "Steering",
  "주차": "Parking",
  "일반 요금소에서 정차 후 통행권 받기 / 모의 요금 정산": "Stop at the toll booth to collect a ticket or pay the simulated toll.",
  "초록색 P 주차면 안에 차체 전체를 넣고, 제동을 눌러 1초 동안 완전히 멈추면 완료입니다. 전진·후진 모두 가능합니다.": "Stop fully inside the green P bay and hold the brake for one second. You may enter forwards or in reverse.",
  "기어 변경:": "Changing gears",
  "완전히 멈추고": "Stop completely and hold",
  "또는 제동 버튼을 누른 채": "or the brake button while pressing",
  "R에서는 내비 화면이 후방카메라로 바뀝니다. 빨간 선은 약 0.5m, 노란 선은 약 1m입니다.": "In reverse the screen shows the rear camera. The red line is about 0.5 m away and the yellow line about 1 m.",
  "교차로 안내:": "Junctions",
  "흰 정지선 앞에서 신호를 확인하세요. 민트색 점선은 코스의 회전 방향을 알려주는 게임용 유도선입니다. 신호 주기는 짧은 연습 코스에 맞춰 조정되어 있습니다.": "Check the signal before the white stop line. Mint dashes show your turn. Signal cycles are shortened for practice.",
  "일본의 우회전 신호:": "Right turns in Japan",
  "일반 녹색 신호에서는 대향 직진·좌회전 차량을 확인하고 우회전합니다. 빨간 등 아래 녹색 → 화살표가 켜지면 화살표 방향으로 진행할 수 있습니다. 게임의 화살표 신호는 녹색 → 황색 → 빨강+우회전 화살표 → 황색 → 전방향 빨강 순서입니다.": "On green watch for oncoming traffic going straight or turning left. A green arrow below red permits travel in its direction. The game cycles through green, amber, red with a right arrow, amber and all red.",
  "일본 경찰청 지침": "Japan National Police Agency guidance",
  "고속도로:": "Motorways",
  "입구와 출구 요금소를 모두 통과합니다. ETC는 20 km/h 이하로 감속한 뒤 차단기 개방을 확인하세요. 일반 차로에서는 정차 후": "Pass the entry and exit tolls. In ETC lanes slow to 20 km/h or less and check that the gate opens. In regular lanes stop and use",
  "또는 화면 버튼으로 통행권·모의 정산을 처리합니다.": "or the screen button to collect a ticket or pay.",
  "빨간불에는 정지합니다. 노란불에는 안전하게 정지할 수 있는 경우 정지선 앞에 멈춥니다. 녹색 화살표가 켜지면 그 방향으로 진행할 수 있습니다.": "Stop at red. At amber stop before the line if safe. A green arrow permits movement in its direction.",
  "빨간 점멸은 일시정지 후 안전 확인, 노란 점멸은 주변 교통에 주의하며 진행합니다.": "At flashing red stop and check for traffic. At flashing amber proceed with caution.",
  "보행자:": "Pedestrians",
  "일본 경찰청 보행자 우선 안내": "Japan National Police Agency guidance on pedestrian priority",
  "도로의 속도 표지를 확인하세요. 지도에 등록된 값은 화면에 표시하며, 미확인 구간은 '표지 확인'으로 나옵니다.": "Check roadside speed signs. The display shows mapped limits where available.",
  "코스 준비:": "Course preparation",
  "짧은 코스는 저장된 도로·경로를 사용합니다. 외부 지도 서비스의 경로 계산을 기다릴 필요가 없습니다. 준비 오류가 나면 새로고침해 파일을 다시 불러오세요.": "Short courses use saved roads and routes without waiting for a map service.",
  "코스 선택:": "Course selection",
  "도심·자연·고속도로 필터를 사용하고 카드를 옆으로 넘겨 보세요. 지역과 예상 시간은 각 코스에 표시됩니다.": "Filter by city, nature or motorway and swipe through the courses.",
  "코스는 실제 지도를 참고해 만든 짧은 운전 연습용 구간입니다. 보행자·경찰관 배치와 일부 횡단보도는 운전 판단을 연습하도록 구성한 상황입니다. E58 코스는 실제 고속도로 선형을 일부 사용하고 진입·출구·요금소를 연습용으로 재구성했습니다. 실제 여행 경로 안내용이 아닙니다.": "Courses are short simulations based on real maps. Pedestrians, police and some crossings are staged. The E58 course includes simulated entrances, exits and tolls. Do not use it for navigation.",
  "선택한 코스의 도로와 주차장을 불러오는 중…": "Loading roads and parking…",
  "선택": "Select",
  "결정": "Confirm",
  "뒤로": "Back",
  "순위": "Rank",
  "전진": "Drive",
  "후진": "Reverse",
  ...WORLD_EN,
  "그래픽 품질":"Graphics quality", "저사양":"Low", "표준":"Standard", "고화질":"High",
  "시야 설정에서 그래픽 품질을 저사양으로 변경하세요.":"Select Low graphics quality in View settings.",
  "차량 선택": "Select car",
  "차량 미리보기": "Car preview",
  "드라이브 코스 선택": "Choose a driving course",
  "코스 카드": "Course cards",
  "이전 코스": "Previous course",
  "다음 코스": "Next course",
  "한산": "Light",
  "혼잡": "Heavy",
  "계속 운전을 눌러 돌아가세요": "Press Continue driving to return",
  "후방카메라 확인": "Check the reversing camera",
  "주차 포함": "Parking included",
  "선택한 코스 지도": "Selected course map",
  "코스 준비 완료 · 신호를 지키며 목적지에 도착해 주차하세요.": "Course ready · obey the signals and park at the destination.",
  "선택한 코스 경로 미리보기": "Selected course route preview",
  "드라이브 코스를 불러오는 중…": "Loading driving courses…",
  "코스와 차량을 고르고, 나만의 드라이브를 시작하세요.": "Choose a course and a car, then start your drive.",
  "좌측통행 운전 연습": "LEFT-SIDE DRIVING PRACTICE",
  "KL 엠버 R": "KL Ember R",
  "KL 포지 X": "KL Forge X",
  "화물트럭": "Light truck",
  "소형 트럭 · 개방형 적재함": "Light truck · open bed",
  "높은 운전석과 긴 적재함을 고려해 회전과 후진을 연습하세요.": "Allow for the raised seat and long bed when turning and reversing.",
  "해치백": "Hatchback",
  "3세대 PD · 호주형 · 17인치 기준": "PD generation · Australian model · 17-inch wheels",
  "2세대 KF · 뉴질랜드형 참고 · 17인치": "KF generation · NZ rental reference · 17-inch wheels",
  "짧고 경쾌한 차체": "Light, compact hatch",
  "중형 SUV · 높은 시점": "SUV · raised driving position",
  "짧은 차체와 운전석 계기판. 호주의 도심 골목에서 좌측통행 감각을 익혀보세요.": "A compact body and driver-side instruments. Practise keeping left on Australian city streets.",
  "높은 시점과 넓은 차폭. 굽은 산길에서 회전 반경을 익혀보세요.": "A high seat and a wide body. Practise mountain turns in an SUV.",
  "네 차량의 크기와 회전 반경 차이를 익혀 보세요.": "Explore the four cars' different sizes and turning circles.",
  "지형·사진 출처": "Terrain & photo sources",
  "© OpenStreetMap · GSI · Mapzen 지형": "© OpenStreetMap · GSI · Mapzen terrain",
  "실제 지도·표고와 거리 사진을 참고한 연습 환경": "Practice scenery based on real maps, elevation and street photographs",
  "도로·건물·해안선: OpenStreetMap. 일본 높이·바닥: 국토지리원. 호주·뉴질랜드 지형: Mapzen Terrain Tiles. KL 차량은 실차 제원을 참고해 만든 가상 차량입니다. 제조사와의 제휴 관계는 없습니다.": "Roads, building footprints and coastlines: OpenStreetMap. Japanese elevation and imagery: GSI. Australian and New Zealand terrain: Mapzen Terrain Tiles. KL cars are fictional designs informed by real dimensions. No manufacturer affiliation.",
  "건물 높이는 등록 높이·층수를 우선하고, 자료가 없는 높이와 외벽·상가·간판·식재·보도는 대표 형태로 추정해 표현했습니다. 현장 외관과 일치하는 사진 측량 모델이 아닙니다. 신호 주기·화살표·점멸 환경도 연습용으로 구성했습니다.": "Building heights use mapped heights or floor counts where available. Other heights, facades, shops, signs, vegetation and pavements use representative designs. These are not exact photogrammetry models. Signal timing, arrows and flashing signals are configured for practice.",
  "제동을 누른 채 ‘파킹’ 버튼을 눌러 출발하세요.": "Hold the brake and tap Park to release it.",
  "현재 선택": "Your selection",
  "다음 단계": "Next step",
  "다시 달리기": "Retry",
  "주차 완료!": "Parked!",
  "상세 기록": "Full record",
  "요약 보기": "Summary",
  "안전운전 기록을 쌓아 보세요.": "Build your safe driving record.",
  "기록된 위반이 없습니다.": "No violations recorded.",
  "다음에는 다른 코스나 교통량으로 도전해 보세요.": "Try a different course or traffic level next.",
  "전·후진 전환": "Drive / reverse",
  "파킹": "Park",
  "C키를 누를 때마다 전진과 후진 전환": "Press C to alternate drive and reverse",
  "V키: 주차 브레이크 잠금과 해제": "V: set or release the parking brake",
  "↓ 또는 제동 버튼을 누른 채 전·후진을 전환하세요.": "Hold ↓ or the brake pedal to change direction.",
  "완전히 멈춘 뒤 파킹을 사용하세요.": "Stop completely before using Park.",
  "↓ 또는 제동 버튼을 누른 채 파킹을 해제하세요.": "Hold ↓ or the brake pedal to release Park.",
  "파킹 · 주차 브레이크가 걸렸습니다.": "Park · parking brake is set.",
  "파킹 해제 · 브레이크를 천천히 놓으세요.": "Park released · ease off the brake.",
  "P 파킹 · ↓ + C로 전·후진 전환": "P Park · ↓ + C to change direction",
  "현재 후진 · ↑ 가속 / ↓ 브레이크": "Reverse · ↑ accelerate / ↓ brake",
  "현재 전진 · ↑ 가속 / ↓ 브레이크": "Drive · ↑ accelerate / ↓ brake",
  "↑ 가속 · ↓ 브레이크 · ←/→ 조향 (WASD 가능)": "↑ accelerate · ↓ brake · ←/→ steer (WASD also works)",
  "↑ 가속 · ↓ 브레이크 · ←/→ 조향 (WASD 가능) · Z/X 방향지시등 · Q/E 미러 확인": "↑ accelerate · ↓ brake · ←/→ steer · Z/X indicators · Q/E mirrors",
  "Q/E 좌우 · F 후방 · P 일시정지": "Q/E mirrors · F rear · P pause",
  "C 전·후진 전환 · V 파킹 · Q / E 미러 · F 후방 · P 일시정지 · M 지도": "C drive / reverse · V Park · Q/E mirrors · F rear view · P pause · M map",
  "파킹 · 주차 브레이크 걸기·풀기 (해제할 때는 제동 유지)": "Park · set/release the parking brake (hold the brake to release)",
  "전진 ↔ 후진 전환 (정차 후 브레이크를 누른 채, 누를 때마다 전환)": "Drive ↔ reverse (stop and hold the brake; each press switches direction)",
  "주차 브레이크가 걸려 있습니다 · ↓로 브레이크를 밟은 채 V로 해제하세요": "Parking brake on · hold ↓ and press V to release",
  "를 계속 누르세요.": "to remain stopped.",
  "를 떼면 차가 천천히 움직이기 시작합니다(크립).": "to let the car move slowly (creep).",
  "로 전후진을 번갈아 바꿉니다. 터치 화면에서는 제동을 누르는 손가락을 유지하고 다른 손가락으로 전·후진 전환을 누르세요.": "to alternate drive and reverse. On touchscreens, keep one finger on the brake and tap Drive / reverse with another.",

  "왼쪽으로, 새로운 드라이브.": "A new drive. Keep left.",
  "드라이브를 시작하세요": "Start your drive",
  "아무 키나 누르거나 터치하세요": "Press any key or tap to begin",
  "도시의 골목에서": "From city streets",
  "섬의 해안까지.": "to island shores.",
  "6개 지역": "6 regions",
  "11개 코스": "11 courses",
  "우회전 전 맞은편에서 오는 차량을 확인하세요.": "Check oncoming traffic before turning right.",
  "운전 연습": "Driving practice",
  "코스 둘러보기": "Explore courses",
  "세계 랭킹": "World rankings",
  "KEEP LEFT · 좌측통행 운전 연습과 레이싱 게임": "KEEP LEFT · Left-side driving practice and racing",
  "바로 출발 ↗": "Drive now ↗",
  "레이싱 게임": "Racing game",
  "일본·호주·뉴질랜드에서 좌측통행을 연습하세요": "Practice driving on the left in Japan, Australia and New Zealand",
  "20대 출전 · 결승선을 먼저 통과하세요!": "20 drivers · First across the line!",
  "레이스 시작 →": "Start race →",
  "가상 폐쇄 코스 · 속도 제한 없음 · AI 차량 19대와 경쟁": "Fictional closed tracks · No speed limit · 19 AI rivals",
  "← 돌아가기": "← Back",
  "5–10분": "5–10 min",
  "앞차가 감속합니다. 차간 거리를 확보하세요.": "Vehicle slowing ahead. Leave space.",
  "왼쪽에서 차량이 접근합니다. 교차로를 확인하세요.": "Vehicle approaching from the left. Check the intersection.",
  "오른쪽에서 차량이 접근합니다. 교차로를 확인하세요.": "Vehicle approaching from the right. Check the intersection.",
  "모토부 · 첫 드라이브 / 6–8분 / 바로 출발": "Motobu · First Drive / 6–8 min / Start now",
  "플레이 가이드": "Play guide",
  "크레딧": "Credits",
  "코스 선택": "Select course",
  "교통량 선택": "Select traffic",
  "코스 난이도": "Course difficulty",
  "주행 거리": "Distance",
  "외관": "Exterior",
  "운전석": "Cockpit",
  "회전 반경": "Turning radius",
  "시점": "Viewpoint",
  "승용차": "Car",
  "승합차": "Minivan",
  "낮은 시점": "Lower seat",
  "가벼운 차체": "Compact body",
  "높은 시점": "Higher seat",
  "넓은 차체": "Wide body",
  "낮은 운전 자세, 운전대 위 계기판. 골목에서 차폭 감각을 익히세요.": "A low seat and instruments above the wheel. Get a feel for the car in narrow streets.",
  "높은 운전 자세, 넉넉한 실내. 큰 차체와 회전 반경을 익히세요.": "A high seat and roomy cabin. Learn the larger body and turning circle.",
  "코스 난이도는 그대로, 함께 달리는 차량 수를 선택하세요.": "Keep the course difficulty and choose how busy the roads will be.",
  "목적지의 초록색 P 안에 주차하면 드라이브 완료": "Finish your drive by parking in the green P bay.",
  "점": "pts",
  "점수 합계": "Score total",
  "잘한 점": "What went well",
  "개선할 점": "What to improve",
  "안전운전 보상": "Safe driving rewards",
  "안전한 차로 주행 50m": "50 m of safe lane driving",
  "좌회전 후 왼쪽 차로 진입": "Correct lane after a left turn",
  "우회전 후 왼쪽 차로 진입": "Correct lane after a right turn",
  "신호 대기 후 출발": "Waited for the green light",
  "일시정지 준수": "Complete stop at a stop sign",
  "보행자에게 양보": "Yielding to pedestrians",
  "목표 주차 완료": "Parked in the marked bay",
  "회전 후 차로 확인 필요": "Check your lane after turning",
  "제한속도와 진행 방향을 지키며 올바른 차로로 주행했습니다.": "You kept to the correct lane, direction and speed limit.",
  "방향지시등을 켜고 좌회전한 뒤 왼쪽 차로로 진입했습니다.": "You indicated before turning left and entered the left-hand lane.",
  "방향지시등을 켜고 우회전한 뒤 왼쪽 차로로 진입했습니다.": "You indicated before turning right and entered the left-hand lane.",
  "정지선 앞에서 멈춰 기다린 뒤 진행 가능한 신호에 출발했습니다.": "You stopped before the line and waited for the light to turn green.",
  "일시정지 표지 앞에서 완전히 멈춘 뒤 출발했습니다.": "You stopped fully at the stop sign before continuing.",
  "횡단보도 앞에서 멈추고 보행자가 모두 건넌 뒤 진행했습니다.": "You stopped before the crossing and let pedestrians finish crossing.",
  "차량 전체를 목표 주차면 안에 넣고 완전히 정차했습니다.": "You brought the whole car to a stop inside the target bay.",
  "표시된 제한속도 전에 감속하고 속도계를 확인하세요.": "Slow down before the posted speed limit and check the speedometer.",
  "정지선 앞에서 멈추고, 녹색 신호 또는 자신의 진행 방향 화살표를 확인하세요.": "Stop before the line and wait for green or the arrow for your direction.",
  "회전 후에도 중앙선 왼쪽 차로로 진입하고 진행 방향을 확인하세요.": "After turning, enter the lane left of the centre line and check your direction.",
  "일시정지 표지 앞에서는 속도를 완전히 0으로 만든 뒤 출발하세요.": "Come to a complete stop before continuing past a stop sign.",
  "앞차와 거리를 두고, 좁은 길과 주차장에서는 미러를 보며 천천히 움직이세요.": "Leave a gap and check your mirrors while moving slowly in narrow streets and car parks.",
  "교차로 회전 전에 방향지시등을 미리 켜 주세요.": "Indicate in advance of your turn at an intersection.",
  "회전한 뒤 내비의 진행 방향과 왼쪽 차로를 다시 확인하세요.": "After turning, check the navigation direction and your left-hand lane.",
  "건너거나 건너려는 사람이 있으면 횡단보도 앞에서 멈추고 통행을 방해하지 마세요.": "Stop before the crossing for people crossing or waiting to cross.",
  "아직 평가할 안전운전 기록이 충분하지 않습니다.": "There are not yet enough observed safe driving actions to report.",
  "이번 코스에서 기록된 위반은 없습니다. 다음에는 다른 코스나 교통량으로 연습해 보세요.": "No violations were recorded on this course. Try another course or traffic level next.",
  "주행 중 확인된 행동을 정리한 연습 기록입니다. 코스 길이와 상황에 따라 얻을 수 있는 점수가 달라집니다.": "This report uses observed driving actions. Available points vary with course length and encounters.",
  "0점에서 시작합니다. 안전하게 운전하면 점수가 쌓이고, 위반하면 감점됩니다. 최종 점수는 획득 점수에서 감점을 뺀 값이며 음수가 될 수도 있습니다.": "Start at zero, earn points for safe driving, and lose points for violations. Your total is rewards minus deductions and may be negative.",
  "안전 주행은 새로 진행한 구간에서, 회전·양보·신호·주차 보상은 각 상황에서 한 번만 획득합니다. 정차 중이거나 같은 길을 반복해서 달리는 동안에는 주행 점수가 쌓이지 않습니다. 방향지시등·회전 후 차로 안내는 감점 없이 개선할 점에 기록합니다. 게임의 점수이며 실제 범칙금·벌점이 아닙니다.": "Earn driving points on new sections and each turn, yielding, signal or parking reward once. Waiting or retracing a route earns no driving points. Indicator and turn-exit reminders appear as advice without deductions. These are game points, not legal penalties.",
  "보행자 신호는 빨간색 서 있는 사람과 초록색 걷는 사람으로 표시됩니다. 사람은 자기 신호를 따르고, 운전자는 회전 중에도 횡단보도를 확인합니다. 신호 없는 횡단보도에서 건너려는 사람이 있으면 앞에서 멈추세요. 회전할 때에도 횡단 중인 보행자가 모두 지나간 뒤 출발합니다. 경찰관은 보도에서 순찰하는 인물이며 별도 수신호를 지시하지 않습니다.": "Pedestrian signals show a red standing figure and a green walking figure. Pedestrians follow their signal; turning drivers check crossings. Stop for people waiting at unsignalised crossings and let people finish crossing before turning. Officers patrol the pavement and do not direct traffic.",
  "보행자 횡단": "Pedestrian crossings",
  "경찰관 순찰 구간": "Roadside police patrol",
  "횡단보도 보행자에게 양보": "Yield to pedestrians at crossings",
  "횡단보도 보행자 보호 미준수": "Failure to yield to a pedestrian",
  "횡단보도 · 보행자가 건넌 뒤 출발": "Crosswalk · wait until pedestrians clear",
  "횡단보도 보행자 우선 · 건너는 사람이 모두 지나갈 때까지 기다리세요.": "Pedestrians first · wait until everyone has crossed.",
  "횡단보도에서 보행자에게 양보하세요.": "Yield to pedestrians at the crossing.",
  "보행자와 너무 가깝습니다. 완전히 정지해 보행자가 지나가게 하세요.": "Too close to a pedestrian. Stop and let them pass.",
  "진행 방향을 확인하고 왼쪽 차로로 진입하세요": "Check your direction and keep left",
  "테스트 0.9": "Test 0.9",
  "P 목표 주차": "P PARK HERE",
  "이어서":"Next",
  "지금": "Now",
  "지금 좌회전": "Turn left now",
  "지금 우회전": "Turn right now",
  "지금 유턴": "Make a U-turn now",
  "제동을 누른 채 다른 손가락으로 D 또는 R을 누르세요.": "Keep holding the brake and tap D or R with another finger.",
  "제동 버튼을 누른 채 다른 손가락으로 D 또는 R을 누르세요.": "Keep holding the brake and tap D or R with another finger.",
  "먼저 제동 버튼으로 완전히 정차한 뒤 기어를 바꿔 주세요.": "Use the brake to stop completely before changing gear.",
  "초록색 P 주차 칸 안에 차를 완전히 넣으세요": "Park fully inside the green bay marked P",
  "브레이크를 밟아 완전히 멈추세요": "Brake to a complete stop",
  "브레이크를 밟고 완전히 멈추면 주차가 완료됩니다.": "Come to a complete stop to finish parking.",
  "주차면 안입니다 · 1초 동안 정차를 유지하세요": "Inside the bay · hold still for one second",
  "우회전 · 맞은편 차에 양보 후 왼쪽 차로로": "Turn right · give way to oncoming traffic first",
  "우회전 화살표 · 진행 방향 확인": "Right arrow · check the turn direction",
  "좌회전 · 왼쪽으로 붙어 서행하세요": "Turn left · keep left and take it slowly",
  "녹색 우회전 화살표입니다. 우회전 차량만 진행 방향을 확인하세요.": "Green right arrow. Check the direction before turning right.",
  "목표 주차면 진입 · 완전 정차 완료. 점수는 게임의 연습 평가입니다.": "Target bay reached and stopped. This score is a practice assessment.",
  "KEEP LEFT: Japan Drive · 일본 첫 운전 연습": "KEEP LEFT: Japan Drive · Your first drive in Japan",
  "테스트 0.6": "Test 0.6",
  "전체 화면": "Full screen",
  "시야 설정": "View settings",
  설명서: "Manual",
  "목적지 변경": "Change destination",
  "일본 첫 운전 연습": "Your first drive in Japan",
  "실제 지도 위에서 익히는, 첫 일본 운전": "Learn to drive in Japan on real maps",
  "아무 키나 누르거나 화면을 클릭하세요": "Press any key or click the screen",
  "드라이브 시작": "Start drive",
  "빠른 출발": "Quick drive",
  "자료와 재현 범위": "Sources & accuracy",
  "오키나와 본섬": "Okinawa main island",
  "좌측통행 · 우핸들 · 추천 장소 28곳": "Keep left · Right-hand drive · 28 featured places",
  "오키나와 지도를 불러오는 중…": "Loading the Okinawa map…",
  선택: "Select",
  결정: "Confirm",
  뒤로: "Back",
  "어디로 떠날까요?": "Where would you like to go?",
  "달리고 싶은 지역부터 골라 주세요.": "Start by choosing a region.",
  "← 타이틀 화면": "← Title",
  "함께 달릴 차량": "Your car",
  "일본 사양 · 우핸들": "Japanese model · right-hand drive",
  "프리우스로 가볍게, 알파드로 여유롭게. 두 차량의 크기와 회전 반경 차이를 익혀 보세요.":
    "Nimble in the Prius, roomy in the Alphard. Get a feel for their size and turning circle.",
  "추천 지역": "Featured region",
  "장소 검색": "Search places",
  "지도에서 선택": "Pick on map",
  "장소 목록": "Place list",
  "추천 드라이브 장소": "Featured places",
  "본섬 전체 장소 찾기": "All places on the island",
  종류: "Type",
  전체: "All",
  숙소: "Stay",
  식당: "Restaurant",
  관광지: "Sight",
  "쇼핑·휴게소": "Shopping & rest stops",
  "공항·렌터카": "Airport & car rental",
  "목록 안에서 찾기": "Filter list",
  지역: "Area",
  "본섬 전체": "Whole island",
  "남부 · 나하·난조": "South · Naha, Nanjo",
  "중부 · 차탄·온나": "Central · Chatan, Onna",
  "북부 · 나고·모토부": "North · Nago, Motobu",
  "옆으로 넘겨 선택하세요": "Swipe to choose",
  "장소 더 불러오기": "Load more places",
  "출발 준비": "Ready to go",
  출발지: "Departure",
  "출발지를 선택하세요": "Choose a departure",
  "내비게이션을 따라 목적지 주차장으로": "Follow the navigation to the destination car park",
  목적지: "Destination",
  "목적지를 선택하세요": "Choose a destination",
  "주차장 확인": "Car park",
  "경로 계산": "Route",
  "주변 도로 준비": "Nearby roads",
  취소: "Cancel",
  "운전 시작": "Start driving",
  "좌측통행을 지키고, 다른 차량과 간격을 유지하세요.": "Keep left and keep your distance from other cars.",
  "목적지에서는 정차 후 주차 브레이크까지 마무리하세요.": "At the destination, stop and set the parking brake.",
  "추천 코스로 변경 · 모토부 숙소 → 카이호우마루": "Use the sample course · Motobu hotel → Kaihoumaru",
  "난이도가 높을수록 주변 도로의 차량이 늘어납니다. 가장 높은 난이도에서는 교차로와 차간 간격에 더 주의하세요.":
    "Higher levels add more traffic. On the hardest level, take extra care at junctions and with following distance.",
  이전: "Back",
  "차량 선택 →": "Choose car →",
  "실제 지도 위에서 익히는 일본 첫 운전. 교통 흐름과 신호 주기는 연습용으로 동작합니다.":
    "Your first drive in Japan, on real maps. Traffic and signal timing are simulated for practice.",
  "지도·차량 자료와 재현 범위": "Map & car sources and accuracy",
  "W 가속 · S 제동 · A/D 조향": "W accelerate · S brake · A/D steer",
  "출발 위치로 돌아가기": "Back to start",
  "표지 확인": "Check signs",
  "운전 점수": "Score",
  "같은 키(Z / X)를 다시 누르면 꺼집니다 · 회전 후 핸들을 풀면 자동으로 꺼짐":
    "Press the same key (Z / X) again to cancel · it also cancels after the turn",
  "D 전진": "D Drive",
  "R 후진": "R Reverse",
  "내비 확대 M": "Nav zoom M",
  "◀ 깜빡이": "◀ Signal",
  "주차 B": "Park B",
  "내비 확대": "Nav zoom",
  "깜빡이 ▶": "Signal ▶",
  일시정지: "Pause",
  제동: "Brake",
  가속: "Accel",
  속도: "Speed",
  기어: "Gear",
  "남은 거리": "Remaining",
  "W / ↑ 가속 · S / ↓ 제동 · A D / ← → 조향 · Z / X 방향지시등":
    "W / ↑ accelerate · S / ↓ brake · A D / ← → steer · Z / X turn signals",
  "R 전후진 · B 주차 브레이크 · Q / E 미러 · F 후방 · P 일시정지 · M 지도":
    "R drive/reverse · B parking brake · Q / E mirrors · C look back · P pause · M map",
  "© OpenStreetMap 기여자 · 경로: OSRM": "© OpenStreetMap contributors · Routing: OSRM",
  "설명서 · MANUAL": "MANUAL",
  "KEEP LEFT 설명서": "KEEP LEFT manual",
  조작키: "Controls",
  "출발과 주차": "Driving & parking",
  "일본 도로 규칙": "Japanese road rules",
  "감점 기준": "Penalties",
  "문제 해결": "Troubleshooting",
  "닫고 계속하기": "Close and continue",
  "운전석을 내 몸에 맞추세요": "Fit the driving seat to you",
  "실제 운전처럼 좌석과 시야를 먼저 맞추세요. 모니터가 가까울수록 시야각을 좁게, 멀수록 넓게 하면 거리감이 자연스럽습니다.":
    "Set your seat and view first, as in a real car. Sit close to the monitor → narrower view; further away → wider. Distances will feel natural.",
  시야각: "Field of view",
  "좌석 앞뒤": "Seat fore/aft",
  "좌석 높이": "Seat height",
  "왼쪽 미러 보조 화면 (Q로 직접 볼 때는 숨김)": "Left mirror inset (hidden while you look with Q)",
  "전방 경로 화살표 (AR HUD)": "Windshield directions (AR HUD)",
  "HEV · 2WD · 19인치": "HEV · 2WD · 19-inch wheels",
  "HEV 2WD · 18인치": "HEV 2WD · 18-inch wheels",
  "터보 · 2WD · 18인치": "Turbo · 2WD · 18-inch wheels",
  "터보 · 2WD · 17인치": "Turbo · 2WD · 17-inch wheels",
  "굵은 선과 반사 표지가 있는 중앙선 왼쪽으로 주행하세요. 가는 점선은 같은 방향 차로를 구분합니다.": "Keep left of the thick centre line with reflectors. Thin dashes separate lanes moving in the same direction.",
  "그래픽을 복구하고 있습니다.": "Restoring graphics…",
  "화면이 돌아오면 계속할 수 있습니다.": "Resume once the view returns.",
  "복구되지 않으면 게임 다시 열기": "Restart if the view does not return",
  "화면을 복구하지 못했습니다.": "Could not restore the display.",
  "저속 회전 시 진행 방향으로 시선 이동": "Look into slow turns",
  기본값: "Defaults",
  확인: "OK",
  "지도를 움직여 위치를 맞추세요": "Move the map to place the crosshair",
  "· 지도: 국토지리원 地理院タイル": "· Map: GSI Japan (地理院タイル)",
  "이 위치로 선택": "Use this spot",
  "잠시 쉬어가세요": "Take a break",
  "계속 운전": "Continue driving",
  "출발 위치로": "Back to start",
  "타이틀로 돌아가기": "Back to title",
  "지도와 차량 자료": "Map and car sources",
  "실제 자료를 바탕으로": "Based on real data",
  "일본 국토지리원": "GSI Japan",
  프리우스: "Prius",
  알파드: "Alphard",
  "주차장 배치도": "Car park layout",
  "일본 경찰청 속도 규정": "NPA speed rules",
  "오키나와 단속장비 운영": "Okinawa speed enforcement",
  돌아가기: "Back",
  "오키나와 3D 운전 화면": "Okinawa 3D driving view",
  "메인 메뉴": "Main menu",
  "지역 · 차량 · 출발지 · 목적지 · 교통량을 고르고 출발합니다.":
    "Choose region, car, departure, destination and traffic, then drive.",
  "모토부 숙소 → 카이호우마루 · 실제 도로 543m · 주차까지 바로 연습합니다.":
    "Motobu hotel → Kaihoumaru · 543 m of real road · straight into driving and parking.",
  "시야각과 좌석 위치를 내 모니터와 자세에 맞춥니다.": "Match the field of view and seat to your monitor and posture.",
  "조작키, 출발·주차 방법, 일본 도로 규칙, 감점 기준을 확인합니다.":
    "Controls, starting and parking, Japanese road rules and penalties.",
  "지도 · 차량 자료와 게임이 재현한 범위를 확인합니다.": "Map and car sources, and what the game reproduces.",
  "오키나와 본섬과 드라이브 목적지 지도": "Map of Okinawa and destinations",
  "드라이브 준비 단계": "Setup steps",
  "장소 이름·주소, 또는 구글맵 링크·좌표 붙여넣기": "Place name or address, or paste a Google Maps link / coordinates",
  "숙소, 식당, 관광지 이름": "Hotel, restaurant or sight name",
  "이전 장소": "Previous place",
  "장소 선택 슬라이드": "Place slides",
  "다음 장소": "Next place",
  "오키나와 지도": "Okinawa map",
  "드라이브 준비 진행 상황": "Preparation progress",
  "선택 단계 이동": "Step navigation",
  "경로 안내 지도": "Route map",
  "터치 운전 조작": "Touch controls",
  "왼쪽 조향": "Steer left",
  "오른쪽 조향": "Steer right",
  "위치 선택 지도": "Location picker map",
  남부: "South",
  중부: "Central",
  북부: "North",
  "입체 화면을 열지 못했습니다. 브라우저의 그래픽 가속을 켜고 다시 시도해 주세요.":
    "Could not start 3D graphics. Turn on hardware acceleration in your browser and try again.",
  차폭: "Width",
  "차 높이": "Height",
  "최소 회전 반경": "Turning radius",
  "차체 길이": "Length",
  "지도 서비스가 제한 시간 안에 응답하지 않았습니다. 다시 시도하거나 추천 코스를 선택해 주세요.":
    "The map service did not answer in time. Try again or choose the sample course.",
  "지도 연결이 끊겼습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.":
    "Lost the map connection. Check your internet connection and try again.",
  "지도 연결이 끊겼습니다. 연결을 확인한 뒤 다시 시도해 주세요.": "Lost the map connection. Check your connection and try again.",
  "지도 응답을 읽지 못했습니다. 잠시 후 다시 시도해 주세요.": "Could not read the map response. Please try again shortly.",
  "남부 · 중부 · 북부": "South · Central · North",
  "남부부터 북부까지, 숙소·식당·관광지를 골라 직접 운전하고 주차하세요.":
    "From south to north: pick hotels, restaurants and sights, drive there and park.",
  " · 기본 지도 테스트 범위": " · basic map test area",
  "목록에서 목적지를 고르면 경로를 계산할 수 있습니다.": "Pick a destination from the list to plan a route.",
  " · 지역 버튼을 눌러 다시 시도해 주세요.": " · press the region button to try again.",
  "대교로 연결되는 고우리섬": "Kouri Island (by bridge)",
  "시설 공용 주차장으로 안내": "Guides you to the public car park",
  "출발지·목적지로 선택": "Use as departure / destination",
  "위치 확인 중": "Locating",
  "검색 조건에 맞는 장소가 없습니다.": "No places match your search.",
  "내비게이션을 따라 목적지 주차장까지 이동합니다.": "Follow the navigation to the destination car park.",
  "검색 조건을 바꿔 주세요": "Try a different search",
  차량: "Car",
  교통량: "Traffic",
  "출발 확인": "Confirm",
  "함께 달릴 차량은?": "Which car will you drive?",
  "어디에서 출발할까요?": "Where will you start?",
  "어디까지 달려볼까요?": "Where are you heading?",
  "어떤 도로에서 연습할까요?": "How busy should the roads be?",
  "이제 출발할 준비가 됐어요.": "You're ready to go.",
  "두 차량의 크기와 회전 반경 차이를 익혀 보세요.": "Get a feel for the two cars' size and turning circle.",
  "카드를 옆으로 넘겨 출발할 장소를 선택하세요.": "Search, or swipe the cards to choose where to start.",
  "숙소·식당·관광지를 고르면 목적지 주차장으로 안내합니다.": "Pick a hotel, restaurant or sight; you'll be guided to its car park.",
  "교통량을 세 단계로 조절할 수 있습니다.": "Choose one of three traffic levels.",
  "선택한 코스를 확인하고 천천히 출발하세요.": "Check your course, then set off gently.",
  "안전하게 출발하세요": "Drive safely",
  "선택해 주세요": "Please choose",
  "← 타이틀": "← Title",
  "← 이전": "← Back",
  "지도를 불러오는 중…": "Loading map…",
  "준비를 취소했습니다. 코스를 바꾸거나 다시 시작할 수 있습니다.": "Cancelled. Change the course or start again.",
  "처음이라면 천천히": "Take it easy at first",
  "차간 간격과 신호 확인": "Watch gaps and signals",
  "혼잡한 도심 주행 연습": "Busy city driving",
  "출발지와 다른 목적지를 선택해 주세요.": "Choose a destination different from the departure.",
  출발: "Start",
  도착: "Finish",
  "실제 본섬 해안선 · OSM": "Real island coastline · OSM",
  "실제 지도 등록 위치": "Mapped location",
  나하: "Naha",
  차탄: "Chatan",
  모토부: "Motobu",
  헤도곶: "Cape Hedo",
  "길을 준비하는 중…": "Preparing the route…",
  "목적지 주차장으로 가는 길을 준비하고 있습니다…": "Preparing the route to the destination car park…",
  "드라이브를 준비하고 있습니다…": "Preparing your drive…",
  "하나사키 마르셰 공용 주차장": "Hanasaki Marché public car park",
  "출발 위치의 도로 데이터를 불러오지 못했습니다.": "Could not load the roads at the departure point.",
  "다시 시도": "Try again",
  "먼저 S 또는 제동 버튼으로 완전히 정차한 뒤 기어를 바꿔 주세요.": "Stop completely with S (brake) before changing gear.",
  "R 후진 · W / ↑ 또는 가속 버튼으로 천천히 후진하세요.": "R Reverse · back up slowly with W / ↑ or the accelerator.",
  "D 전진 · W / ↑ 또는 가속 버튼으로 출발하세요.": "D Drive · pull away with W / ↑ or the accelerator.",
  좌회전: "Turn left",
  우회전: "Turn right",
  직진: "Go straight",
  "완만한 좌회전": "Bear left",
  "완만한 우회전": "Bear right",
  "급한 좌회전": "Sharp left",
  "급한 우회전": "Sharp right",
  유턴: "U-turn",
  "목적지 도착": "Arrive",
  "도로를 따라 이동": "Follow the road",
  "주차장 안의 초록색 주차면에 주차하세요": "Park in the green bay inside the car park",
  "주차장 안의 빈 공간에 안전하게 정차하세요": "Stop safely in a free space in the car park",
  "주차 연습": "Parking practice",
  "주변 길을 불러오는 중": "Loading nearby roads",
  "안전거리를 유지하세요": "Keep a safe distance",
  "주차 완료 · 다음 드라이브를 선택하세요": "Parked · choose your next drive",
  "일시정지 · Esc로 계속": "Paused · Esc to continue",
  "주차 브레이크가 걸려 있습니다 · S로 브레이크를 밟은 채 V로 해제하세요":
    "Parking brake is on · hold S (brake) and press V to release it",
  "W 가속 · S 제동 · A/D 조향 · Z/X 방향지시등 · Q/E 미러 확인": "W accelerate · S brake · A/D steer · Z/X signals · Q/E mirrors",
  "주차 브레이크 작동 · 잠시 정차를 유지하세요": "Parking brake on · stay stopped for a moment",
  "정차한 뒤 B로 주차 브레이크를 걸어 주세요.": "Stop, then set the parking brake with B.",
  "차체를 주차선과 나란히 맞춰 주세요.": "Line the car up with the bay.",
  "차량 전체가 주차 구역 안에 들어가야 합니다.": "The whole car must be inside the parking area.",
  "주차 브레이크가 걸려 있습니다 · B로 해제": "Parking brake is on · B to release",
  "왼쪽 차선으로 달리고, 교차로에서는 신호와 주변 차량을 확인하세요.": "Keep to the left lane; check signals and traffic at junctions.",
  제한속도: "Limit",
  "주차 브레이크 작동": "Parking brake on",
  "R 후진 · W 가속 / S 제동": "R Reverse · W accel / S brake",
  "D 전진 · W 가속 / S 제동": "D Drive · W accel / S brake",
  "빨간 신호입니다. 정지선 앞에 멈추고 녹색 신호를 기다리세요.": "Red light. Stop before the line and wait for green.",
  "진행 방향과 왼쪽 차선을 확인하세요.": "Check your direction and keep to the left lane.",
  "단속카메라 지점에서 제한속도를 초과했습니다.": "You were over the limit at a speed camera.",
  "일시정지 표지 앞에서 완전히 멈춰 주세요.": "Come to a complete stop at the stop sign.",
  "전방 일시정지 · 정지선 앞에 완전히 멈춰 주세요.": "Stop sign ahead · stop completely before the line.",
  "드라이브 완료": "Drive complete",
  "주차까지, 잘 도착했습니다.": "You made it, all the way to parking.",
  " / 100점": " / 100",
  "주차 정렬 · 완전 정차 · 주차 브레이크 완료. 점수는 게임의 연습 평가입니다.":
    "Aligned · fully stopped · parking brake set. The score is a practice rating only.",
  "다음 드라이브": "Next drive",
  추천: "Featured",
  "주소 검색": "Address search",
  좌표: "Coordinates",
  "지도 데이터": "Map data",
  "찾지 못했습니다. 다른 이름이나 구글맵 링크·좌표를 붙여 넣거나 '지도에서 선택'을 눌러 주세요.":
    "Nothing found. Try another name, paste a Google Maps link or coordinates, or use 'Pick on map'.",
  "오키나와 본섬 안의 위치를 골라 주세요.": "Please pick a spot on Okinawa's main island.",
  "지도를 불러오는 중입니다. 잠시 후 다시 선택해 주세요.": "The map is still loading. Please try again in a moment.",
  "브라우저 창을 넓히면 운전석을 더 편하게 볼 수 있습니다.": "A wider browser window gives a better view from the driver's seat.",
  "일시적인 오류가 발생했지만 게임은 계속됩니다. 화면이 이상하면 일시정지 메뉴에서 출발 위치로 돌아가세요.":
    "A temporary error occurred but the game continues. If something looks wrong, use Back to start in the pause menu.",
  "주차 브레이크가 걸려 있습니다. B를 눌러 해제하세요.": "The parking brake is on. Press B to release it.",
  "시설물과 접촉했습니다. 후진해서 간격을 확보하세요.": "You touched a structure. Reverse to make space.",
  "도로 가장자리입니다. 천천히 차도로 돌아오세요.": "You're at the road edge. Ease back onto the road.",
  "차량과 접촉했습니다. 정차하고 주변을 확인하세요.": "You touched another car. Stop and check around you.",
  "차량과 접촉했습니다. 후진하거나 핸들을 돌려 간격을 확보하세요.": "You touched another car. Reverse or steer away to make space.",
  "빨간 신호에서는 정지선 앞에 멈춰 주세요.": "Stop before the line at a red light.",
  "목적지 주차장": "Destination car park",
  "주변을 직접 확인하세요": "Check your surroundings",
  "왼쪽 미러": "Left mirror",
  "오른쪽 미러": "Right mirror",
  "주행 준비": "READY",
  "하이브리드 시스템": "Hybrid system",
  "경제 운전": "Eco",
  "지도에 등록된 제한속도": "Mapped speed limit",
  "존 30": "Zone 30",
  "중앙선 없는 생활도로 · 2026.09 시행": "Residential road without centre line · from Sep 2026",
  "현장 제한속도 표지를 확인하세요": "Check the posted speed limit",
  "제한속도 초과": "Speeding",
  "신호 위반": "Red light violation",
  "역주행·대향차로 주행": "Driving on the wrong side",
  "일시정지 미준수": "Stop sign not obeyed",
  "차량·시설 접촉": "Contact with car/structure",
  "단속카메라 통과 중 속도 초과": "Speeding at camera",
  "방향지시등 미사용": "No turn signal",
  주차장: "Car park",
  패스트푸드: "Fast food",
  카페: "Café",
  디저트: "Dessert",
  푸드코트: "Food court",
  술집: "Bar",
  시장: "Market",
  주유소: "Fuel",
  충전소: "Charging",
  렌터카: "Car rental",
  화장실: "Toilets",
  편의점: "Convenience store",
  슈퍼마켓: "Supermarket",
  쇼핑몰: "Mall",
  백화점: "Department store",
  기념품: "Gifts",
  수산물: "Seafood",
  빵집: "Bakery",
  "자동차 판매": "Car dealer",
  호텔: "Hotel",
  게스트하우스: "Guest house",
  호스텔: "Hostel",
  모텔: "Motel",
  캠핑장: "Campsite",
  박물관: "Museum",
  전망대: "Viewpoint",
  테마파크: "Theme park",
  수족관: "Aquarium",
  동물원: "Zoo",
  안내소: "Information",
  피크닉장: "Picnic site",
  공원: "Park",
  해변: "Beach",
  워터파크: "Water park",
  골프장: "Golf course",
  마리나: "Marina",
  체육시설: "Sports centre",
  경기장: "Stadium",
  유적: "Historic site",
  공항: "Airport",
  장소: "Place",
  "지도 서버 응답 형식이 올바르지 않습니다.": "Unexpected map server response.",
  "지도 서버에 연결하지 못했습니다.": "Could not reach the map server.",
  "자동차 경로가 없습니다.": "No driving route.",
  "자동차 경로 서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.": "Could not reach the routing server. Please try again shortly.",
  "붙여 넣은 위치": "Pasted location",
  도쿄: "Tokyo",
  "도쿄역 주변 · 반경 2.5km": "Around Tokyo Station · 2.5 km radius",
  후쿠오카: "Fukuoka",
  "하카타 중심 · 반경 2.5km": "Central Hakata · 2.5 km radius",
  "본섬 전체 · 남부 / 중부 / 북부": "Whole island · south / central / north",
  "자동차 경로를 찾지 못했습니다. 출발지 또는 목적지를 바꿔 주세요.": "No driving route found. Change the departure or destination.",
  "배를 이용하는 경로입니다. 본섬 안의 다른 출발지·목적지를 선택해 주세요.":
    "That route needs a ferry. Choose a departure and destination on the main island.",
  "자동차 경로에 본섬 밖 구간이 있습니다. 본섬 안의 다른 출발지·목적지를 선택해 주세요.":
    "The route leaves the main island. Choose places on the main island.",
  "시설과 자동차 도로가 500m 이상 떨어져 있습니다. 진입 위치를 검증한 뒤 이용해야 합니다.":
    "This place is over 500 m from a road; its entrance has not been verified.",
  "KL 에어리스 GT": "KL Aeris GT",
  "KL 벨로라": "KL Velora",
  쉬움: "Easy",
  "여유 있는 도로": "Quiet roads",
  보통: "Normal",
  "일상적인 교통": "Everyday traffic",
  어려움: "Hard",
  "도심처럼 밀집된 차량": "Dense city traffic",
  "지도 서버가 조회를 완료하지 못했습니다.": "The map server could not finish the query.",
  "지원하지 않는 지도 조회입니다.": "Unsupported map query.",
  "지도 조회 범위가 너무 넓습니다.": "Map query area is too large.",
  "지도 요청이 완료되지 않았습니다. 잠시 후 다시 시도해 주세요.": "The map request did not complete. Please try again shortly.",
  "잘못된 지도 요청입니다.": "Invalid map request.",
  드라이브: "Drive",
  "주차면 안": "in bay",
  "주차면 밖": "outside bay",
  "주차 브레이크 해제": "parking brake off",
  "안전하게 출발하세요.": "Drive safely.",
  // featured places
  "오키나와 소바 미네": "Okinawa Soba Mine",
  카이호우마루: "Kaihoumaru",
  "이노 레스토랑": "Inoh Restaurant",
  "오션Boo! 미라우미점": "Ocean Boo! Miraumi",
  "블루 엔트런스 키친": "Blue Entrance Kitchen",
  "스테이크하우스88 차탄점": "Steak House 88 Chatan",
  "슈리 아야고항 우나이": "Shuri Ayagu-han Unai",
  "류큐노우시 차탄점": "Ryukyu no Ushi Chatan",
  "나하공항 국제선 푸드코트 / 포타마": "Naha Airport Intl. food court / Pork Tamago Onigiri",
  "나고 파인애플파크": "Nago Pineapple Park",
  "츄라우미 수족관": "Churaumi Aquarium",
  "고우리 오션타워": "Kouri Ocean Tower",
  고우리비치: "Kouri Beach",
  만좌모: "Cape Manzamo",
  류큐무라: "Ryukyu Mura",
  아메리칸빌리지: "American Village",
  슈리성공원: "Shurijo Castle Park",
  "오키나와 월드": "Okinawa World",
  "교쿠센도 종유동굴": "Gyokusendo Cave",
  "치넨미사키 · 치넨곶": "Chinen Misaki Park",
  온나노에키: "Onna no Eki",
  "이아스 오키나와 토요사키": "iias Okinawa Toyosaki",
  "도로휴게소 쿄다": "Michi-no-Eki Kyoda",
  "나하공항 국제선 터미널": "Naha Airport Intl. Terminal",
  "유아이렌터카 나하공항점": "U-i Rent-a-car Naha Airport",
  "오달렌터카 나하공항점": "ODAL Rent-a-car Naha Airport",
  "공식 주소와 지도 장소 일치 확인 · 주차장 입구 미검증": "Address matches the map · car park entrance not verified",
  "수족관 내부 식당 · 수족관 도착 지점을 공유": "Inside the aquarium · shares the aquarium's arrival point",
  "매장 운영 지도 좌표 · 공식 소개와 지도의 번지 표기가 달라 진입 위치 재확인 필요": "Shop's own map pin · address differs from the official page; entrance to be rechecked",
  "공항 내부 식당 · 공항 도착 지점을 공유": "Inside the airport · shares the airport's arrival point",
  "오키나와 월드 내부 동굴 · 공원 도착 지점을 공유": "Cave inside Okinawa World · shares the park's arrival point",
  "공식 공항점 지도 좌표 · 주차장 입구 미검증": "Official airport branch pin · car park entrance not verified",
  "공식 안내 주소 207-3 Zayasu, Tomigusuku · 지도 좌표는 장소 등록 위치 · 주차장 입구 미검증": "Official address 207-3 Zayasu, Tomigusuku · pin is the listed location · car park entrance not verified",
  // cars
  "4세대형 · 2WD · 15인치 기준": "4th gen · 2WD · 15-inch wheels",
  "4세대형 · 브라운 실내 · 18인치 기준": "4th gen · brown interior · 18-inch wheels",
  // manual
  "20대가 결승 순위를 겨룹니다. 카운트다운 후 ↑로 가속하고 ↓로 제동하세요. ← → 키를 길게 누르면 더 꺾입니다.": "Race 19 rivals to the finish. After the countdown use ↑ to accelerate and ↓ to brake. Hold ← or → to steer further.",
  "앞차 뒤에서 달리거나 추월하고, 충돌 없이 코너를 돌거나 청록색 패드를 지나면 충전됩니다. 패드는 35%p 충전과 함께 1.2초간 최대 18 km/h를 더합니다.": "Draft, overtake, clear corners without contact or hit cyan pads to build charge. Pads add 35 charge points and up to 18 km/h over 1.2 s.",
  "100%에서 버튼이 빛나면 SPACE 또는 BOOST를 누르세요. 3.5초간 최고속도가 12% 높아집니다. 이후 6초간 충전이 멈춥니다. 충돌하면 부스트가 꺼집니다.": "At 100%, press Space or tap the glowing boost button to raise your top speed by 12% for 3.5 seconds. Charging pauses for 6 seconds afterwards. A crash cancels the boost.",
  "왼쪽 지름길과 좁은 구간에 주의하세요. 오른쪽 두 차로에는 맞은편 차량이 옵니다. 도로 이탈 시 3초가 추가됩니다.": "Watch for the inside shortcut and narrowing road. The two right lanes carry oncoming traffic. Leaving the track adds three seconds.",
  "세계 랭킹은 코스와 난이도별로 나뉘며 페널티를 포함한 완주 시간으로 경쟁합니다. 완주 시 순위와 추월, 무충돌 보너스로 XP를 얻고 도색과 휠 색상을 해금합니다.": "World rankings compare full race times including penalties by track and difficulty. Finish to earn XP for position, passing and clean driving. Unlock paint and rim colors.",
  "운전 연습에서는 제동, 레이싱에서는 부스터": "Brake in practice, boost in racing",
  "가속. 누르는 시간만큼 페달이 깊어집니다.": "Accelerate. The longer you hold, the deeper the pedal.",
  "브레이크. 짧게 누르면 약하게, 길게 누르면 강하게.": "Brake. A tap is gentle, holding brakes harder.",
  "핸들. 누르는 동안 천천히 돌아갑니다.": "Steering. The wheel turns gradually while held.",
  "왼쪽 / 오른쪽 방향지시등.": "Left / right turn signal.",
  "같은 키를 다시 누르면 꺼집니다.": "Press the same key again to cancel it.",
  "회전한 뒤 핸들을 풀면 자동으로 꺼집니다.": "It also cancels when the wheel straightens after a turn.",
  "주차 브레이크 걸기·풀기 (정차 중에만)": "Set / release parking brake (only when stopped)",
  "D(전진) ↔ R(후진) 바꾸기 (완전히 멈춘 뒤)": "Switch D (drive) ↔ R (reverse) (after a full stop)",
  "누르는 동안 왼쪽 / 오른쪽 미러 쪽으로 고개 돌리기": "Hold to look toward the left / right mirror",
  뒤돌아보기: "Look back",
  "내비게이션 화면 가까이 보기": "Zoom in on the navigation screen",
  "이 설명서 열기": "Open this manual",
  "화면 아래 가운데에 속도, 제한속도, 기어(P·D·R), 운전 점수, 방향지시등이 표시됩니다.":
    "The bottom centre of the screen shows speed, speed limit, gear (P·D·R), score and turn signals.",
  "출발:": "Starting:",
  "처음에는 주차 브레이크가 걸려 있습니다.": "The parking brake is on when you start.",
  "(브레이크)를 누른 채": "(brake), press",
  "로 풀고,": "to release it, then let go of",
  "를 떼면 차가 천천히 움직이기 시작합니다(크립).": "and the car starts to creep forward.",
  "크립:": "Creep:",
  "하이브리드 자동변속 차는 D·R에서 브레이크를 떼면 시속 6km 정도로 움직입니다. 신호 대기 중에는":
    "An automatic hybrid moves at about 6 km/h in D or R when you release the brake. While waiting at lights, keep holding",
  "를 계속 누르세요.": ".",
  "내비게이션:": "Navigation:",
  "왼쪽 화면 위 초록 띠가 다음 회전과 남은 거리입니다. 아래 흰 띠는 남은 시간과 도착 예정 시각입니다.":
    "The green band at the top shows the next turn and its distance. The white band at the bottom shows time left and arrival time.",
  "회전:": "Turning:",
  "30m 전에 방향지시등을 켜고 속도를 줄입니다. 좌회전은 왼쪽 차선 그대로, 우회전은 대향차가 지나간 뒤에 합니다.":
    "Signal 30 m before and slow down. Left turns stay in the left lane; turn right only after oncoming traffic has passed.",
  "주차:": "Parking:",
  "목적지 주차장에 들어가 초록색 주차면(또는 주차장 구역) 안에 차체 전체를 넣고, 완전히 멈춘 뒤":
    "Enter the destination car park, get the whole car inside the green bay (or car park area), stop completely, press",
  "로 주차 브레이크를 걸고 2초 기다리면 완료입니다.": "for the parking brake and wait 2 seconds.",
  "후진 주차:": "Reverse parking:",
  "멈춘 뒤": "After stopping, press",
  ". 내비 화면이 후방카메라로 바뀝니다. 빨간 선은 약 0.5m, 노란 선은 약 1m입니다.":
    ". The nav screen becomes a rear camera. The red line is about 0.5 m, the yellow line about 1 m.",
  "좌측통행:": "Keep left:",
  "도로 왼쪽 차선으로 달립니다. 운전석은 오른쪽입니다.": "Drive in the left lane. The driver's seat is on the right.",
  "止まれ(일시정지):": "止まれ (Stop):",
  "빨간 역삼각형 표지 앞에서는 차가 없어도 반드시 완전히 멈춥니다.":
    "At the red inverted-triangle sign, always stop completely, even if the road is empty.",
  "신호:": "Signals:",
  "빨간불·노란불에는 정지선 앞에서 멈춥니다.": "Stop before the line on red and amber.",
  "제한속도:": "Speed limits:",
  "표지가 없는 생활도로는 2026년 9월부터 시속 30km입니다. 지도에 없는 제한속도는 '표지 확인'으로 나옵니다.":
    "Unsigned residential roads are 30 km/h from September 2026. Limits missing from the map show as 'Check signs'.",
  "방향지시등:": "Turn signals:",
  "회전 30m 전, 차선 변경 3초 전에 켭니다.": "On 30 m before a turn, 3 seconds before a lane change.",
  "미러:": "Mirrors:",
  "왼쪽 미러는 오른쪽 운전석에서 멀리 있습니다. 좌회전·주차 전에는": "The left mirror is far from the right-hand seat. Before turning left or parking, always check with",
  "로 꼭 확인하세요.": ".",
  "같은 위반이 이어지면 한 번만 감점합니다. 게임 안의 연습 평가이며 실제 범칙금·벌점이 아닙니다.":
    "A continuing violation is penalised once. This is a practice score, not a real fine or licence points.",
  "지도를 불러오지 못함:": "Map won't load:",
  "인터넷 연결을 확인하고 페이지를 새로고침하세요. 교실 서버(": "Check your internet connection and reload. If you joined a classroom server (",
  ")로 접속했다면 선생님 PC의 서버 창이 켜져 있는지 확인하세요.": "), make sure the server window on the teacher's PC is open.",
  "지도 서비스 시간 초과:": "Map service timeout:",
  "처음 가는 지역은 지도를 받는 데 시간이 걸립니다. 잠시 후 다시 시도하거나 추천 코스를 선택하세요.":
    "New areas take a while to download. Try again shortly or choose the sample course.",
  "화면이 느림:": "Slow screen:",
  "그래픽 품질이 자동으로 낮아집니다. '시야 설정'에서 시야각을 줄이면 더 가벼워집니다.":
    "Graphics quality lowers automatically. A narrower field of view in 'View settings' also helps.",
  "원하는 장소가 없음:": "Place not listed:",
  "장소 검색 칸에 구글맵 링크나 좌표를 붙여 넣거나 '지도에서 선택'으로 위치를 찍으세요.":
    "Paste a Google Maps link or coordinates into the search box, or use 'Pick on map'.",
  "소리가 안 남:": "No sound:",
  "화면을 한 번 클릭하거나 키를 누르면 소리가 켜집니다.": "Click the screen or press a key once to turn sound on.",
  "도로·건물 위치: OpenStreetMap. 테스트 구간 높이·주차선 참고: 국토지리원 표고·항공사진. 차량 크기: 토요타 공식 제원. 실내 배치와 색상: 첨부 사진·공식 사진.":
    "Roads and buildings: OpenStreetMap. Test-area heights and bay lines: GSI elevation and aerial photos. Car dimensions: Toyota specifications. Interior layout and colours: reference and official photos.",
  "건물 높이 일부는 층수 기반 추정이고, 외관과 실내 세부 치수는 단순화되어 있습니다. 주차면은 항공사진 판독값이며 현장 실측이 아닙니다. 지도 갱신 및 현장 차이가 있을 수 있습니다. 교통량·신호 주기는 실제 실시간 정보가 아닙니다.":
    "Some building heights are estimated from floor counts, and exterior and interior details are simplified. Parking bays are read from aerial photos, not surveyed. Maps may differ from the site. Traffic and signal timing are not real-time data.",
  "제한속도는 지도에 등록된 값을 사용하며, 미확인 도로는 숫자를 추측하지 않고 ‘표지 확인’으로 표시합니다. 2026년 9월 생활도로 법정속도 변경을 참고했습니다. 단속카메라·일시정지 위치는 공개 지도 등록 지점이며 누락되거나 변경되었을 수 있습니다. 일부 카메라의 현재 운영 여부는 확인되지 않았습니다. 장비와 표지 모양·도로변 배치는 단순화했습니다. 이동식 단속 위치는 임의로 추가하지 않았습니다. 화면의 경고·감점은 게임의 연습 평가이며 실제 단속이나 벌점 판정이 아닙니다.":
    "Speed limits come from the map; where unknown, the game shows 'Check signs' instead of guessing. The September 2026 residential-road limit change is included. Speed camera and stop sign positions are public map entries and may be missing or out of date; whether some cameras are active is unconfirmed. Equipment, sign shapes and roadside layout are simplified. No mobile speed traps were invented. Warnings and penalties are practice ratings, not real enforcement.",
};

// Sentences with numbers or names: [pattern, (match, t) => English].
const PATTERNS = [
  [/^(\d+)–(\d+)분$/, m=>`${m[1]}–${m[2]} min`],
  [/^테스트 ([\d.]+)$/, m=>`Test ${m[1]}`],
  [/^(\d+:\d+) \/ 예상 (.+)분$/, m=>`${m[1]} / est. ${m[2]} min`],
  [/^(좌회전|우회전) (\d+)회$/, m=>`${m[2]} ${m[1]==='좌회전'?'left':'right'} turns`],
  [/^(\d+)개국 · (\d+)개 코스 · (.+)분$/, m=>`${m[1]} countries · ${m[2]} courses · ${m[3]} min`],
  [/^(.+) 목표 주차장$/, (m,t)=>`${t(m[1])} target car park`],
  [/^(.+) 좌측통행 출발점$/, (m,t)=>t(m[1])+" starting point"],
  [/^(.+) 출발점$/, (m,t)=>`${t(m[1])} starting point`],
  [/^획득 \+(\d+)(?:점)?$/,m=>`Earned +${m[1]} pts`],
  [/^감점 −(\d+)(?:점)?$/,m=>`Deductions −${m[1]} pts`],
  [/^\+(\d+)점 · (.+)$/, (m,t)=>`+${m[1]} pts · ${t(m[2])}`],
  [/^(\d+)회 · ([+−]\d+점|안내)$/,m=>`${m[1]}× · ${m[2]==='안내'?'Advice':m[2].replace('점',' pts')}`],
  [/^\+(\d+)점$/,m=>`+${m[1]} pts`],
  [/^([\d.,]+ ?k?m) 후 (.+?)(?: · (.+))?$/, (m, t) => `In ${m[1]}, ${t(m[2]).toLowerCase()}${m[3] ? " · " + t(m[3]) : ""}`],
  [/^현도 (\d+)호선$/, (m) => `Pref. Route ${m[1]}`],
  [/^국도 (\d+)호선$/, (m) => `Route ${m[1]}`],
  [/^STEP (\d) \/ (\d) · (.+)$/, (m, t) => `STEP ${m[1]} / ${m[2]} · ${t(m[3])}`],
  [/^(\d+)대$/, m=>`${m[1]} cars`],
  [/^난이도 (\d+)$/, m=>`Difficulty ${m[1]}`],
  [/^예상 ([\d–-]+)분$/, m=>`Estimated ${m[1]} min`],
  [/^(\d+)단계 (.+?)( · 이전 단계를 먼저 완료하세요)?$/, (m, t) => `Step ${m[1]} ${t(m[2])}${m[3] ? " · finish the earlier steps first" : ""}`],
  [/^(.+) →$/, (m, t) => `${t(m[1])} →`],
  [/^(.+) 지도와 목적지를 불러오는 중…$/, (m, t) => `Loading ${t(m[1])} map and destinations…`],
  [/^(\d+)개 장소 · 추천 드라이브$/, (m) => `${m[1]} places · featured`],
  [/^(\d+)개 장소 · 전체 지역 검색$/, (m) => `${m[1]} places · whole-island search`],
  [/^(\d+) \/ (\d+)\s+·\s+(.+)$/, (m, t) => `${m[1]} / ${m[2]}   ·   ${t(m[3])}`],
  [/^장소를 선택하세요$/, () => "Choose a place"],
  [/^(.+) · (\d+)초( · 지도 서비스 응답을 기다리고 있습니다)?$/, (m, t) => `${t(m[1])} · ${m[2]} s${m[3] ? " · waiting for the map service" : ""}`],
  [/^주차장 진입 위치 확인 중$/, () => "Finding the car park entrance"],
  [/^주행 경로 계산 중$/, () => "Calculating the route"],
  [/^도로와 운전석 준비 중$/, () => "Preparing roads and cockpit"],
  [/^(.+) · 우핸들$/, (m, t) => `${t(m[1])} · right-hand drive`],
  [/^(.+) · 자동차 경로 연결됨$/, (m) => `${m[1]} · route ready`],
  [/^경로상 남은 거리 (.+)$/, (m) => `${m[1]} to go on the route`],
  [/^(\d+) m · 주차$/, (m) => `${m[1]} m · parking`],
  [/^⚠ (.+?)(  ·  −(\d+)점)?$/, (m, t) => `⚠ ${t(m[1])}${m[3] ? `  ·  −${m[3]} pts` : ""}`],
  [/^제한속도 (\d+)km\/h 초과 · 속도를 줄여 주세요\.$/, (m) => `Over the ${m[1]} km/h limit · slow down.`],
  [/^전방 (좌회전|우회전) · ([ZX])로 방향지시등을 켜 주세요\.$/, (m) => `${m[1] === "좌회전" ? "Left" : "Right"} turn ahead · signal with ${m[2]}.`],
  [/^(좌회전|우회전) 30m 전부터 방향지시등을 켜 주세요\.$/, (m) => `Signal at least 30 m before a ${m[1] === "좌회전" ? "left" : "right"} turn.`],
  [/^전방 (\d+)m · 과속 단속카메라$/, (m) => `Speed camera in ${m[1]} m`],
  [/^(\d+)회( · −(\d+)점)?$/, (m) => `${m[1]}×${m[3] ? ` · −${m[3]} pts` : ""}`],
  [/^-(\d+)점$/, (m) => `−${m[1]} pts`],
  [/^(출발지|목적지): (.+)$/, (m) => `${m[1] === "출발지" ? "Departure" : "Destination"}: ${m[2]}`],
  [/^장소 데이터 ([\d,]+)곳( · 기준일 (\S+))?( · © OpenStreetMap)?$/, (m) => `${m[1]} places${m[3] ? ` · data as of ${m[3]}` : ""}${m[4] || ""}`],
  [/^지도에서 고른 위치 \((.+)\)$/, (m) => `Picked on map (${m[1]})`],
  [/^(앞|뒤|위|아래)? ?(\d+) cm$/, (m) => `${{ 앞: "forward ", 뒤: "back ", 위: "up ", 아래: "down " }[m[1]] || ""}${m[2]} cm`],
  [/^(\d+)분$/, (m) => `${m[1]} min`],
  [/^(\d\d:\d\d) 도착$/, (m) => `Arrive ${m[1]}`],
  [/^(\d+)분 (\d+)초$/, (m) => `${m[1]} min ${m[2]} s`],
  [/^(.+) 앞 도로변$/, (m) => `Roadside at ${m[1]}`],
  [/^(.+) 주차장$/, (m) => `${m[1]} car park`],
  [/^데이터를 불러오지 못했습니다 \((\d+)\)$/, (m) => `Could not load data (${m[1]})`],
  [/^지도 서버 응답 (\d+)$/, (m) => `Map server answered ${m[1]}`],
  [/^전장 (\d+) · 전폭 (\d+) mm$/, (m) => `Length ${m[1]} · width ${m[2]} mm`],
  [/^축거 (\d+) mm · 최소 회전 반경 ([\d.]+) m$/, (m) => `Wheelbase ${m[1]} mm · turning radius ${m[2]} m`],
  [/^(.+) \/ (.+)$/, (m, t) => {
    const a = t(m[1]),
      b = t(m[2]);
    return a !== m[1] || b !== m[2] ? `${a} / ${b}` : null;
  }],
  [/^(.+) · (.+)$/, (m, t) => {
    const a = t(m[1]),
      b = t(m[2]);
    return a !== m[1] || b !== m[2] ? `${a} · ${b}` : null;
  }],
];

export function t(text, language=LANG) {
  if (language === "ko" || text == null) return text;
  if(language!=="en") return localize(t(text,"en"));
  const s = String(text);
  const key = s.trim().replace(/\s+/g, " ");
  if (!key || !/[\uac00-\ud7a3]/.test(key)) return s;
  const wrap = (out) => (s.trim() === key ? s.replace(key, out) : s.match(/^\s*/)[0] + out + s.match(/\s*$/)[0]);
  if (EN[key] != null) return wrap(EN[key]);
  for (const [re, fn] of PATTERNS) {
    const m = key.match(re);
    if (m) {
      const out = fn(m, part=>t(part,language));
      if (out != null) return wrap(out);
    }
  }
  return s;
}

// The observer only translates source strings. Translated text, key caps and
// public leaderboard tags must never be interpreted as new dictionary keys.
function translateText(node){
  if(!/[가-힣]/.test(node.nodeValue)||node.parentElement?.closest('kbd,option,[data-copy]'))return;
  const next=t(node.nodeValue);
  if(next!==node.nodeValue)node.nodeValue=next;
}
const ATTRS = ["placeholder", "aria-label", "title", "data-hint", "alt"];
function translateNode(node) {
  if (node.nodeType === 3) {
    translateText(node);
    return;
  }
  if (node.nodeType !== 1 || node.closest?.("[data-lang]:not([data-lang=en])")) return;
  for (const a of ATTRS)
    if (node.hasAttribute?.(a)) {
      const v = node.getAttribute(a),
        next = t(v);
      if (next !== v) node.setAttribute(a, next);
    }
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.nodeType === 3) {
      translateText(n);
    } else
      for (const a of ATTRS)
        if (n.hasAttribute(a)) {
          const v = n.getAttribute(a),
            next = t(v);
          if (next !== v) n.setAttribute(a, next);
        }
  }
}

export function startTranslation() {
  document.documentElement.lang = LANG;
  for(const el of document.querySelectorAll('[data-copy]')) {
    const [ko,en]=el.dataset.copy.split('|');
    el.textContent=tr(ko,en);
  }
  const links=document.querySelector('#help-links');
  if(links){
    links.replaceChildren(...[
      ['guide','플레이 가이드','How to play','Play guide'],
      ['privacy','개인정보 처리방침','Privacy policy','privacyLink'],
      ['terms','이용약관','Terms of use','termsLink'],
      ['contact','문의','Contact','contactLink']
    ].map(([slug,ko,en,key])=>{
      const a=document.createElement('a');
      a.href='./'+LANG+'/'+slug+'/';
      a.textContent=LANG==='ko'?ko:dictionary[key]||en;
      a.target='_blank';
      a.rel='noopener';
      return a;
    }));
  }
  const about=document.querySelector('#game-about');if(about)about.href="./"+LANG+"/";
  if (LANG === "ko") return;
  document.title = t(document.title);
  translateNode(document.body);
  new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === "characterData") translateNode(r.target);
      else if (r.type === "attributes") translateNode(r.target);
      else r.addedNodes.forEach(translateNode);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
