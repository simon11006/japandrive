// Country > city/region > actual selectable courses. Each route has its own drill.
export const countries={
 JP:['japan','일본','Japan','첫 코스는 모토부에서 시작해 차폭에 익숙해진 뒤 도쿄나 오사카의 연속 교차로에 도전하세요. 오키나와에서는 같은 차량으로 해안과 구릉, 고속도로 합류를 비교할 수 있습니다.','Start in Motobu to get a feel for the width of your car. Move on to successive junctions in Tokyo or Osaka, then compare coastal bends, hills and motorway merging in Okinawa with the same vehicle.'],
 AU:['australia','호주','Australia','맨리 해변의 교차로부터 시작해 뉴타운의 상점가와 시드니 도심의 일방통행 구간으로 이동해 보세요. 신호보다 굽은 길에서의 속도 조절이 어렵다면 카툼바를 추천합니다.','Try the junctions near Manly Beach before taking on the shopfronts of Newtown and one-way blocks of central Sydney. Choose Katoomba to practise speed control through bends with fewer signals.'],
 NZ:['new-zealand','뉴질랜드','New Zealand','데번포트에서 왼쪽 차로로 돌아오는 동작을 익히고 오클랜드 도심에서 신호와 차로 선택을 함께 연습하세요. 교차로가 드문 호숫가 주행은 퀸스타운에서 즐길 수 있습니다.','Practise returning to the left lane in Devonport, then combine signals and lane selection in central Auckland. For a lakeside drive with fewer turns, try Queenstown.']
};
export const cities=[
 ['tokyo','도쿄','Tokyo',['tokyo-shinjuku']],
 ['osaka','오사카','Osaka',['osaka-midosuji']],
 ['fukuoka','후쿠오카','Fukuoka',['fukuoka-hakata']],
 ['kyoto','교토','Kyoto',['kyoto-higashiyama']],
 ['sapporo','삿포로','Sapporo',['sapporo-odori']],
 ['okinawa','오키나와','Okinawa',['motobu-first','onna-coast','motobu-hills','chatan-town','naha-city','e58-express']],
 ['sydney','시드니','Sydney',['au-manly','au-newtown','au-sydney']],
 ['katoomba','카툼바','Katoomba',['au-katoomba']],
 ['auckland','오클랜드','Auckland',['nz-devonport','nz-mission-bay','nz-auckland']],
 ['queenstown','퀸스타운','Queenstown',['nz-queenstown']]
];
export const drills={
 'tokyo-shinjuku':['신주쿠의 빌딩 사이에서는 다음 회전이 가까워도 지금 통과하는 교차로의 출구부터 찾으세요. 여덟 번의 우회전 후 왼쪽 차로에 들어갔는지 결과 화면의 역주행 기록으로 확인해 보세요.','Between the towers of Shinjuku, identify the exit of the current junction before looking ahead to the next turn. After eight right turns, check the results for any wrong-way entries.'],
 'osaka-midosuji':['신사이바시는 좌회전과 우회전이 여섯 번씩 나옵니다. 첫 주행은 방향지시등에 집중하고, 두 번째는 회전 직후 핸들을 푸는 시점과 횡단보도를 살펴보세요.','Shinsaibashi has six left and six right turns. Use the first lap to practise the indicators. On the second run, check the crossing at each exit and notice when you unwind the steering.'],
 'fukuoka-hakata':['하카타역 주변 골목에서 큰길로 빠져나올 때는 내비의 화살표와 실제 진입할 차로를 번갈아 보세요. 왼쪽으로 여덟 번 꺾는 동안 뒷바퀴가 안쪽으로 얼마나 들어오는지 미러로 확인하세요.','The Hakata Station loop alternates small streets and larger roads. Match the navigation arrow to the lane you intend to enter. Watch the inside rear wheel in the mirror on the eight left turns.'],
 'kyoto-higashiyama':['히가시야마의 짧은 구간에 우회전이 열 번 있습니다. 작은 승용차로 먼저 달린 뒤 승합차로 바꿔 같은 모퉁이에서 차량 앞부분이 얼마나 더 크게 도는지 비교해 보세요.','Ten right turns fit into this short Higashiyama course. Start in a compact car, then try a van and compare how far the nose swings out at the same corners.'],
 'sapporo-odori':['오도리 코스는 교차로 간격이 짧아 앞차가 출발할 때 다음 신호를 놓치기 쉽습니다. 같은 구간을 한산과 혼잡으로 달리고 정지선 앞에서 멈춘 횟수를 비교해 보세요.','On the Odori loop, it is easy to miss the next light when the car ahead moves off. Compare light and heavy traffic and count how often you stop before the line.'],
 'motobu-first':['모토부의 첫 드라이브에서는 한산한 교통량을 선택해 보세요. 오른쪽 운전석에서 왼쪽 미러로 길 가장자리와의 여유를 확인하는 것이 첫 목표입니다.','Choose light traffic for the Motobu introduction. From the right-hand seat, use the left mirror to judge the space between the car and the road edge.'],
 'onna-coast':['온나 해안의 완만한 곡선 뒤에는 갈림길이 나옵니다. 내비를 확대해 분기 방향을 확인한 뒤 시선을 다시 멀리 두고 곡선을 따라가 보세요.','On the Onna coast, look out for a fork after a sweeping bend. Zoom in on the dashboard map to identify your branch, then look down the road as you follow the curve.'],
 'motobu-hills':['모토부 언덕길에서는 내리막이 시작될 때 가속 키를 놓아 보세요. 좁은 길에서 마주 오는 차와 스칠 때 양쪽 미러로 간격을 확인하세요.','Release the accelerator as you crest the Motobu hills. On narrow sections, check the clearance on both sides as you pass an approaching vehicle.'],
 'chatan-town':['차탄에서는 작은 길과 큰길을 오가며 좌회전이 반복됩니다. 한 번에 크게 꺾을 때와 짧게 나눠 조작할 때의 차이를 비교해 보세요.','Chatan alternates side streets and wider roads. Compare a sustained steering input with several short taps on the repeated left turns.'],
 'naha-city':['나하에서는 좌우 회전이 여덟 번씩 이어집니다. 초반은 신호와 보행자에 집중하고 마지막에는 후방 카메라로 주차선을 맞춰 보세요.','Naha combines eight turns in each direction. Focus on signals and pedestrians at first, then use the reversing camera to line up with the parking bay.'],
 'e58-express':['시내에서 출발해 요금소를 통과하고 가속 차로에서 본선 차량과 간격을 맞춰 보세요. 일반 요금소를 선택했다면 멈춘 상태에서 Enter로 처리합니다.','Leave town, pass the toll plaza and use the acceleration lane to find a gap. In the manual toll lane, stop and press Enter to complete the in-game transaction.'],
 'au-sydney':['시드니 도심은 세로형 신호와 일방통행 구간이 이어집니다. 직전 교차로를 벗어날 때 다음 회전 방향을 보고 차로를 미리 골라 보세요.','Vertical signals and one-way blocks follow each other in central Sydney. As you exit one junction, check the direction of the next turn to plan your lane.'],
 'au-manly':['맨리의 낮은 상점가를 통과할 때는 해변 쪽 풍경과 교차로를 구분하는 연습을 해보세요. 다섯 번의 좌회전과 다섯 번의 우회전에서 횡단보도를 확인하세요.','The low shopfronts around Manly frame the approach to each junction. Pick out the pedestrian crossing against the beach scenery on five left and five right turns.'],
 'au-newtown':['뉴타운 상점가에서는 대향차가 지나갈 자리를 남기면서 왼쪽 도로 끝에 바짝 붙지 않는 것이 목표입니다. 두 번째 주행에서 차폭이 큰 차를 골라 보세요.','In Newtown, try leaving space for approaching traffic without hugging the left kerb on the shopping streets. Repeat the route in a wider vehicle.'],
 'au-katoomba':['블루마운틴의 카툼바 코스는 신호가 두 개뿐입니다. 가로수 뒤로 이어지는 커브와 아홉 번의 우회전에서 속도를 줄이는 시점을 연습하세요.','Katoomba in the Blue Mountains has only two signals in this course. Practise choosing when to slow down for the tree-lined curves and nine right turns.'],
 'nz-auckland':['오클랜드 시내에서는 일방통행 구간에서 다음 신호까지 갈 차로를 고릅니다. 데번포트와 같은 차량으로 주행하면 신호 밀도의 차이를 느낄 수 있습니다.','Plan your lane through the one-way sections of central Auckland. Use the same car as in Devonport to feel the difference in signal density.'],
 'nz-devonport':['데번포트 주택가에서는 핸들을 조금씩 풀면서 좌우 회전 후 차로 중앙을 찾아보세요. 교통량을 높이기 전 같은 코스를 두 번 달려봅니다.','In residential Devonport, unwind the steering gradually to find the middle of your lane after each turn. Try two runs before increasing traffic.'],
 'nz-mission-bay':['미션베이의 해안 생활도로에서 주택가로 들어갈 때는 속도 변화를 살펴보세요. 주차장에 진입하기 전에 미리 주차면의 방향을 확인해 보세요.','Watch your speed as you turn from the Mission Bay waterfront towards residential streets. Identify the angle of the target bay before entering the car park.'],
 'nz-queenstown':['퀸스타운에서는 호숫가의 굽은 길을 따라가며 왼쪽 차로를 유지합니다. 회전이 네 번씩인 이 코스에서는 급제동을 줄이는 것을 목표로 삼아 보세요.','Follow the lakeside bends through Queenstown while staying in the left lane. With four turns in each direction, this is a good run for practising gradual braking.']
};
