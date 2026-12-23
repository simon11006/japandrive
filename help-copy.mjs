// Static help and policy copy. Each section has a title and heading/body pairs.
export const helpCopy = {
  ko: {
    guide: {title: "플레이 가이드", rows: [
      ["첫 주행","모토부 코스에서 교통량을 ‘한산’으로 설정해 보세요. ↓를 누른 채 V로 주차 브레이크를 해제하세요. ↑로 가속하고 ↓로 제동합니다. ←와 →로 핸들을 돌리고 Z와 X로 각각 왼쪽과 오른쪽 방향지시등을 켜세요. 터치 화면에서는 양쪽 아래 버튼을 사용하세요."],
      ["주차와 점수","차로를 안전하게 유지하면 점수를 얻고, 충돌하거나 신호를 위반하면 점수를 잃습니다. 완전히 멈춘 뒤 브레이크를 밟은 채 C를 누르면 전진과 후진이 바뀝니다. 초록색 P 칸 안에 차를 완전히 넣고 1초간 정지하세요."],
      ["APEX SPRINT","AI 차량 19대와 경주합니다. 부스트가 100% 차면 스페이스바를 누르거나 부스트 버튼을 터치하세요. 결승선을 통과하면 주차 없이 레이스가 끝납니다. 같은 코스와 난이도에서 완주 기록을 비교해 보세요."],
      ["언어 변경","오른쪽 위에서 선택한 언어는 이 브라우저에 저장됩니다. 자동 선택으로 돌아가려면 ‘자동’을 고르세요. 도로 표지판은 코스가 있는 지역의 언어로 표시됩니다."]
    ]},
    privacy: {title: "개인정보 처리방침", rows: [
      ["브라우저에 저장되는 정보","언어, 시야 설정, 난이도, 게임 진행 상황과 개인 최고 기록을 브라우저에 저장합니다. 자동 언어 선택에는 기기 시간대와 브라우저 언어, 제공되는 경우 접속 국가 코드를 사용합니다. 정확한 위치 권한은 요청하지 않습니다. 사이트 데이터를 지우면 설정과 익명 계정에 대한 접근 권한을 잃을 수 있습니다. 공개 기록은 별도로 삭제를 요청해야 합니다."],
      ["세계 랭킹","랭킹 등록은 선택 사항입니다. 기록을 제출할 때 Google Firebase 익명 인증을 사용합니다. 태그, 코스, 교통량 또는 난이도, 점수 또는 완주 시간, 익명 ID와 등록 시각이 공개될 수 있습니다. 실명이나 연락처는 넣지 마세요. 기록은 갱신되거나 운영자가 삭제할 때까지 보관합니다. 삭제는 문의 페이지에서 요청하세요."],
      ["외부 서비스와 광고","GitHub Pages와 랭킹 서비스인 Google Firebase는 서비스 제공과 보안을 위해 IP 주소와 요청 정보를 처리할 수 있습니다. 현재 광고를 게재하지 않습니다. 광고를 도입하기 전에 쿠키와 동의 절차를 안내하겠습니다."]
    ]},
    terms: {title: "이용약관", rows: [
      ["게임 이용 범위","KEEP LEFT는 무료 브라우저 게임입니다. 도로와 교통 규칙은 게임에 맞게 단순화했습니다. 실제 길 안내나 운전면허 교육에 사용하지 마세요."],
      ["공정한 경쟁","기록 조작, 타인 사칭, 모욕적인 태그 사용을 금지합니다. 부정 기록은 삭제될 수 있으며 코스 변경 시 랭킹이 초기화될 수 있습니다."]
    ]},
    contact: {title: "문의 및 기록 삭제", rows: [
      ["오류 제보","아래 링크에서 코스, 기기, 브라우저와 오류가 발생한 과정을 알려주세요. GitHub 이슈는 누구나 볼 수 있습니다. 연락처나 개인정보를 적지 마세요."],
      ["랭킹 기록 삭제 요청","삭제할 기록의 공개 태그, 코스, 난이도 또는 교통량, 점수 또는 완주 시간을 적어 주세요. 비밀번호나 인증 정보는 공유하지 마세요."]
    ]},
    actions: ["모토부에서 연습하기","레이스 시작하기","GitHub에서 문의하기"]
  },
  en: {
    guide: {title: "How to play", rows: [
      ["Your first drive","Start in Motobu with light traffic. Hold ↓ and press V to release the parking brake. Use ↑ to accelerate, ↓ to brake and ← or → to steer. Signal left with Z and right with X. On a touchscreen, use the controls in the bottom corners."],
      ["Parking and scoring","Stay in your lane to earn points. Collisions and running red lights cost points. Come to a complete stop, hold the brake and press C to switch between drive and reverse. Stop for one second with the entire vehicle inside the green bay marked P."],
      ["APEX SPRINT","Race 19 AI drivers. At 100% charge, press Space or tap the boost button. Crossing the finish line ends the race without parking. Compare your time with others on the same track and difficulty."],
      ["Language settings","Choose a language at the top right to save it in this browser. Select Auto to resume automatic selection. Road signs stay in the local language of each course."]
    ]},
    privacy: {title: "Privacy policy", rows: [
      ["Data stored in your browser","We store your language, camera settings, difficulty, progress and personal bests in your browser. Automatic language selection uses your time zone, browser language and, where available, the country code supplied by the host. We do not request precise location. Clearing site data may remove settings and access to your anonymous account. Public records require a separate removal request."],
      ["World rankings","Submitting a score is optional. We use Google Firebase anonymous authentication when you submit. Your tag, course, traffic level or difficulty, score or time, anonymous ID and submission time may be publicly accessible. Avoid real names and contact details. Records remain until replaced or removed by the operator. Use the contact page to request removal."],
      ["Service providers and ads","GitHub Pages and our leaderboard provider, Google Firebase, may process IP addresses and request data to deliver and secure their services. We currently show no ads. We will explain cookie use and consent options before introducing ads."]
    ]},
    terms: {title: "Terms of use", rows: [
      ["Playing the game","KEEP LEFT is a free browser game. Roads and traffic rules are simplified for play. Do not rely on the game for real-world navigation or driving licence training."],
      ["Fair play","Do not manipulate records, impersonate others or use abusive tags. We may remove invalid entries and reset rankings when courses change."]
    ]},
    contact: {title: "Contact and record removal", rows: [
      ["Report a problem","Use the link below to tell us which course, device and browser you used and how to reproduce the problem. GitHub issues are public. Leave out personal details and contact information."],
      ["Remove a leaderboard entry","Include the public tag, course, difficulty or traffic level, and score or finish time for the record you want removed. Never share passwords or authentication details."]
    ]},
    actions: ["Practise in Motobu","Start a race","Open a GitHub issue"]
  },
  ja: {
    guide: {title: "遊び方", rows: [
      ["初めての運転","まずは本部で交通量を少なめに設定。↓を押しながらVでパーキングブレーキを解除します。↑で加速、↓でブレーキ、←と→でハンドルを操作します。左ウインカーはZ、右はXです。タッチ操作では画面下の左右のボタンを使います。"],
      ["駐車とスコア","車線を守って安全に走ると加点され、衝突や信号無視で減点されます。停車してブレーキを踏んだままCを押すと前進と後退が切り替わります。緑のP枠に車全体を収めて1秒間停止しましょう。"],
      ["APEX SPRINT","19台のAI車両とレース。ゲージが100%になったらスペースキーかブーストボタンで加速します。ゴールラインを通過すれば終了。駐車は不要です。同じコースと難易度でタイムを競いましょう。"],
      ["言語の変更","画面右上で選んだ言語はブラウザに保存されます。自動選択に戻すこともできます。道路標識は各コースの現地語で表示されます。"]
    ]},
    privacy: {title: "プライバシーポリシー", rows: [
      ["ブラウザに保存する情報","言語、視点、難易度、進行状況、自己ベストをブラウザに保存します。言語の自動選択には端末のタイムゾーン、ブラウザの言語、取得可能な場合は配信元の提供する国コードを使用します。正確な位置情報の取得許可は求めません。サイトデータを消去すると、設定や匿名アカウントへのアクセスを失うことがあります。公開記録の削除には別途ご依頼が必要です。"],
      ["世界ランキング","登録は任意です。記録の送信時にGoogle Firebaseの匿名認証を利用します。タグ、コース、交通量または難易度、得点またはタイム、匿名ID、登録日時が公開される場合があります。本名や連絡先は入力しないでください。記録は更新または運営者による削除まで保存されます。削除はお問い合わせページからご依頼ください。"],
      ["外部サービスと広告","配信元のGitHub Pagesとランキングに使用するGoogle Firebaseは、サービスの提供と安全確保のためIPアドレスやリクエスト情報を処理する場合があります。現在、広告は表示していません。広告導入前にCookieの利用と同意の手続きについてお知らせします。"]
    ]},
    terms: {title: "利用規約", rows: [
      ["ゲームの利用","KEEP LEFTは無料のブラウザゲームです。道路や交通ルールはゲーム用に簡略化しています。実際の道案内や運転免許取得のための教習には使用しないでください。"],
      ["フェアプレー","記録の改ざん、なりすまし、不快なタグの使用を禁止します。不正な記録は削除される場合があります。コース変更時にランキングをリセットすることがあります。"]
    ]},
    contact: {title: "お問い合わせ・記録の削除", rows: [
      ["不具合の報告","下のリンクから、コース、端末、ブラウザ、不具合が起きた手順をお知らせください。GitHubの投稿は公開されます。個人情報や連絡先は記載しないでください。"],
      ["ランキング記録の削除","削除したい記録の公開タグ、コース、難易度または交通量、得点またはタイムをお知らせください。パスワードや認証情報は送らないでください。"]
    ]},
    actions: ["本部で練習する","レースを始める","GitHubで問い合わせる"]
  },
  zh: {
    guide: {title: "游戏指南", rows: [
      ["第一次驾驶","建议从本部路线开始，选择较小的车流量。按住 ↓ 再按 V 解除驻车制动。用 ↑ 加速、↓ 刹车、← 和 → 控制方向。按 Z 打左转向灯，按 X 打右转向灯。触屏设备请使用屏幕下方两侧的按钮。"],
      ["停车与计分","安全保持车道可以得分，碰撞或闯红灯会扣分。完全停稳后踩住刹车，按 C 切换前进挡和倒挡。将整辆车停入标有 P 的绿色车位，保持静止一秒。"],
      ["APEX SPRINT","与 19 名 AI 车手同场竞速。能量达到 100% 后，按空格键或点加速按钮。冲过终点线即完赛，无需停车。你可以在相同赛道和难度下比较完赛时间。"],
      ["切换语言","在右上角选择的语言会保存在当前浏览器中。选择自动模式可恢复自动选择。道路标志始终使用路线所在地的语言。"]
    ]},
    privacy: {title: "隐私政策", rows: [
      ["浏览器存储的信息","我们在浏览器中保存语言、视角、难度、游戏进度和个人最佳成绩。自动选择语言时会使用设备时区、浏览器语言及托管服务商提供的国家或地区代码（如有）。游戏不会请求精确定位权限。清除网站数据可能会移除设置，并导致你无法再访问匿名账号。公开记录需另行申请删除。"],
      ["全球排行","提交成绩完全自愿。提交时使用 Google Firebase 匿名身份验证。玩家标签、路线、车流量或难度、分数或完赛时间、匿名 ID 和提交时间可能公开可查。请勿使用真实姓名或联系方式。记录会保留至更新或由运营方删除。如需删除，请通过联系页面提出申请。"],
      ["第三方服务与广告","GitHub Pages 和提供排行榜服务的 Google Firebase 可能会处理 IP 地址和请求信息，以提供服务并保障安全。当前不展示广告。投放广告前，我们会说明 Cookie 的使用方式和同意选项。"]
    ]},
    terms: {title: "使用条款", rows: [
      ["游戏用途","KEEP LEFT 是免费网页游戏。道路和交通规则已为游戏体验做了简化。请勿将本游戏用于实际导航或驾照培训。"],
      ["公平竞赛","禁止篡改成绩、冒充他人或使用侮辱性标签。违规记录可能被删除，路线调整时排行榜可能重置。"]
    ]},
    contact: {title: "联系我们与删除记录", rows: [
      ["报告问题","请通过下方链接说明路线、设备、浏览器及重现问题的步骤。GitHub 上的反馈是公开的，请勿填写个人信息或联系方式。"],
      ["申请删除排行榜记录","请提供相关记录的公开标签、路线、难度或车流量，以及分数或完赛时间。请勿分享密码或身份验证信息。"]
    ]},
    actions: ["在本部练习","开始比赛","在 GitHub 上反馈"]
  },
  es: {
    guide: {title: "Cómo jugar", rows: [
      ["Tu primer trayecto","Empieza en Motobu con poco tráfico. Mantén pulsada ↓ y pulsa V para soltar el freno de estacionamiento. Acelera con ↑, frena con ↓ y gira con ← y →. Usa Z para el intermitente izquierdo y X para el derecho. En pantallas táctiles, usa los controles de las esquinas inferiores."],
      ["Aparcamiento y puntuación","Suma puntos manteniendo el carril. Los choques y saltarse semáforos en rojo restan puntos. Detén el coche por completo, mantén el freno pisado y pulsa C para alternar entre marcha adelante y marcha atrás. Deja todo el coche dentro de la plaza verde marcada con una P durante un segundo sin moverte."],
      ["APEX SPRINT","Compite con 19 pilotos de IA. Al llegar al 100 %, pulsa la barra espaciadora o toca el botón del turbo. La carrera termina al cruzar la meta, sin necesidad de aparcar. Compara tiempos en el mismo circuito y nivel de dificultad."],
      ["Idioma","El idioma que elijas arriba a la derecha se guarda en este navegador. Puedes volver a la selección automática. Las señales de tráfico conservan el idioma de cada lugar."]
    ]},
    privacy: {title: "Política de privacidad", rows: [
      ["Datos del navegador","Guardamos en tu navegador el idioma, la cámara, la dificultad, el progreso y tus mejores marcas. La selección automática usa la zona horaria, el idioma del navegador y, si está disponible, el código de país del proveedor de alojamiento. No pedimos acceso a tu ubicación precisa. Si borras los datos del sitio, puedes perder los ajustes y el acceso a tu cuenta anónima. Para borrar marcas públicas debes solicitarlo por separado."],
      ["Clasificación mundial","Enviar una marca es opcional. Al hacerlo, usamos la autenticación anónima de Google Firebase. Tu alias, ruta, tráfico o dificultad, puntuación o tiempo, ID anónimo y fecha y hora de envío pueden ser públicos. Evita nombres reales y datos de contacto. Conservamos cada marca hasta que se sustituya o la elimine el administrador. Solicita su eliminación en la página de contacto."],
      ["Proveedores y publicidad","GitHub Pages y Google Firebase, que gestiona las clasificaciones, pueden tratar direcciones IP y datos de solicitudes para prestar y proteger sus servicios. Actualmente no mostramos anuncios. Antes de añadirlos, explicaremos el uso de cookies y las opciones de consentimiento."]
    ]},
    terms: {title: "Condiciones de uso", rows: [
      ["Uso del juego","KEEP LEFT es un juego de navegador gratuito. Las vías y las normas de circulación se han simplificado. No lo utilices para orientarte en la carretera ni como formación para obtener el permiso de conducir."],
      ["Juego limpio","No manipules los resultados, suplantes a otras personas ni uses alias ofensivos. Podemos retirar marcas fraudulentas y reiniciar las clasificaciones si cambian las rutas."]
    ]},
    contact: {title: "Contacto y eliminación de marcas", rows: [
      ["Informar de un problema","Indica la ruta, el dispositivo, el navegador y los pasos para reproducir el error en el enlace de abajo. Las incidencias de GitHub son públicas. No incluyas datos personales ni de contacto."],
      ["Eliminar una marca","Indica el alias público, la ruta, la dificultad o el tráfico y la puntuación o el tiempo de la marca. Nunca compartas contraseñas ni datos de autenticación."]
    ]},
    actions: ["Practicar en Motobu","Empezar una carrera","Abrir una incidencia en GitHub"]
  },
  fr: {
    guide: {title: "Comment jouer", rows: [
      ["Votre premier trajet","Commencez à Motobu avec une circulation fluide. Maintenez ↓ et appuyez sur V pour desserrer le frein de stationnement. Accélérez avec ↑, freinez avec ↓ et tournez avec ← et →. Activez le clignotant gauche avec Z et le droit avec X. Sur écran tactile, les commandes se trouvent dans les coins inférieurs."],
      ["Stationnement et points","Gardez votre voie pour gagner des points. Les collisions et les feux rouges grillés vous en font perdre. À l’arrêt complet, gardez le frein enfoncé et appuyez sur C pour passer de la marche avant à la marche arrière ou inversement. Immobilisez le véhicule une seconde, entièrement dans la place verte marquée P."],
      ["APEX SPRINT","Affrontez 19 pilotes contrôlés par l’ordinateur. À 100 %, appuyez sur Espace ou touchez le bouton du turbo. La course se termine sur la ligne d’arrivée, sans stationnement. Comparez vos chronos à circuit et niveau de difficulté identiques."],
      ["Langue","La langue choisie en haut à droite est enregistrée dans ce navigateur. Vous pouvez rétablir la sélection automatique. Les panneaux restent dans la langue locale du parcours."]
    ]},
    privacy: {title: "Politique de confidentialité", rows: [
      ["Données du navigateur","Votre langue, vos réglages de caméra, la difficulté, votre progression et vos records sont enregistrés dans ce navigateur. Le choix automatique utilise le fuseau horaire, la langue du navigateur et, si disponible, le code pays fourni par l’hébergeur. Nous ne demandons pas votre position précise. Effacer les données du site peut supprimer vos réglages et l’accès au compte anonyme. Les records publics font l’objet d’une demande de suppression distincte."],
      ["Classement mondial","La publication des résultats est facultative et utilise l’authentification anonyme de Google Firebase. Votre pseudo, le parcours, la circulation ou la difficulté, le score ou le chrono, l’identifiant anonyme et l’horodatage peuvent être publics. Évitez les noms réels et les coordonnées. Les résultats restent enregistrés jusqu’à leur remplacement ou leur suppression par l’administrateur. Utilisez la page de contact pour en demander la suppression."],
      ["Prestataires et publicité","GitHub Pages et Google Firebase, utilisé pour les classements, peuvent traiter les adresses IP et les données des requêtes pour fournir et sécuriser leurs services. Aucune publicité n’est affichée actuellement. Nous expliquerons l’usage des cookies et les choix de consentement avant toute diffusion."]
    ]},
    terms: {title: "Conditions d’utilisation", rows: [
      ["Utilisation du jeu","KEEP LEFT est un jeu gratuit sur navigateur. Les routes et les règles de circulation sont simplifiées. Ne l’utilisez pas pour vous guider sur la route ni pour vous former au permis de conduire."],
      ["Esprit sportif","Il est interdit de falsifier les résultats, d’usurper une identité ou d’utiliser un pseudo insultant. Les résultats frauduleux peuvent être supprimés et les classements réinitialisés si les parcours changent."]
    ]},
    contact: {title: "Contact et suppression de résultats", rows: [
      ["Signaler un problème","Utilisez le lien ci-dessous pour indiquer le parcours, l’appareil, le navigateur et les étapes permettant de reproduire le problème. Les signalements sur GitHub sont publics. Ne publiez ni données personnelles ni coordonnées."],
      ["Supprimer un résultat","Indiquez le pseudo public, le parcours, la difficulté ou la circulation ainsi que le score ou le chrono concerné. Ne communiquez jamais vos mots de passe ni vos données d’authentification."]
    ]},
    actions: ["S’entraîner à Motobu","Lancer une course","Ouvrir un ticket sur GitHub"]
  },
  pt: {
    guide: {title: "Como jogar", rows: [
      ["Seu primeiro trajeto","Comece em Motobu com pouco trânsito. Segure ↓ e pressione V para soltar o freio de estacionamento. Use ↑ para acelerar, ↓ para frear e ← e → para virar. Dê seta para a esquerda com Z e para a direita com X. Em telas sensíveis ao toque, use os botões nos cantos inferiores."],
      ["Estacionamento e pontuação","Mantenha o carro na faixa para ganhar pontos. Batidas e avanços de sinal vermelho tiram pontos. Pare completamente, mantenha o freio pressionado e aperte C para alternar entre marcha à frente e ré. Fique parado por um segundo com o carro inteiro dentro da vaga verde marcada com P."],
      ["APEX SPRINT","Enfrente 19 pilotos controlados pelo jogo. Com 100% de carga, pressione Espaço ou toque no botão do turbo. A corrida termina na linha de chegada, sem precisar estacionar. Compare seus tempos na mesma pista e dificuldade."],
      ["Idioma","O idioma escolhido no canto superior direito fica salvo neste navegador. Você pode voltar à seleção automática. As placas continuam no idioma local de cada trajeto."]
    ]},
    privacy: {title: "Política de privacidade", rows: [
      ["Dados no navegador","Salvamos neste navegador o idioma, os ajustes de câmera, a dificuldade, o progresso e seus recordes. A seleção automática usa o fuso horário, o idioma do navegador e, quando disponível, o código do país informado pela hospedagem. Não solicitamos acesso à localização precisa. Limpar os dados do site pode apagar suas preferências e o acesso à conta anônima. A remoção de registros públicos deve ser solicitada separadamente."],
      ["Ranking mundial","O envio de resultados é opcional e usa a autenticação anônima do Google Firebase. Apelido, trajeto, trânsito ou dificuldade, pontuação ou tempo, ID anônimo e data e hora do envio podem ficar públicos. Evite nomes reais e dados de contato. Os registros ficam salvos até serem substituídos ou removidos pela administração. Peça a remoção pela página de contato."],
      ["Serviços externos e anúncios","O GitHub Pages e o Google Firebase, usado no ranking, podem processar endereços IP e dados das solicitações para fornecer e proteger os serviços. Atualmente não exibimos anúncios. Antes de incluí-los, explicaremos o uso de cookies e as opções de consentimento."]
    ]},
    terms: {title: "Termos de uso", rows: [
      ["Uso do jogo","KEEP LEFT é um jogo gratuito de navegador. As vias e as regras de trânsito foram simplificadas. Não use o jogo para se orientar no trânsito real nem como treinamento para tirar a habilitação."],
      ["Jogo limpo","É proibido manipular resultados, se passar por outra pessoa ou usar apelidos ofensivos. Registros fraudulentos podem ser removidos e o ranking pode ser reiniciado quando os trajetos mudarem."]
    ]},
    contact: {title: "Contato e remoção de registros", rows: [
      ["Relatar um problema","Use o link abaixo para informar o trajeto, o dispositivo, o navegador e os passos para reproduzir o problema. As publicações no GitHub são abertas ao público. Não informe dados pessoais nem de contato."],
      ["Remover um resultado","Informe o apelido público, o trajeto, a dificuldade ou o trânsito e a pontuação ou o tempo do registro. Nunca compartilhe senhas nem dados de autenticação."]
    ]},
    actions: ["Treinar em Motobu","Iniciar corrida","Abrir solicitação no GitHub"]
  },
  ru: {
    guide: {title: "Как играть", rows: [
      ["Первая поездка","Начните в Мотобу при слабом движении. Удерживайте ↓ и нажмите V, чтобы снять машину со стояночного тормоза. Клавиша ↑ отвечает за газ, ↓ за тормоз, ← и → за руль. Левый поворотник включается клавишей Z, правый — X. На сенсорном экране кнопки находятся в нижних углах."],
      ["Парковка и очки","За движение в своей полосе начисляются очки. Столкновения и проезд на красный приносят штрафы. Полностью остановитесь, удерживайте тормоз и нажмите C, чтобы переключиться между передним и задним ходом. Остановитесь на секунду так, чтобы вся машина оказалась внутри зелёной разметки с буквой P."],
      ["APEX SPRINT","Соревнуйтесь с 19 компьютерными соперниками. Когда заряд достигнет 100 %, нажмите пробел или кнопку ускорения. Гонка заканчивается на финишной черте, парковаться не нужно. Сравнивайте время на одной трассе при одинаковой сложности."],
      ["Язык","Выбор языка в правом верхнем углу сохраняется в браузере. Можно вернуться к автоматическому выбору. Надписи на дорожных знаках остаются на местном языке."]
    ]},
    privacy: {title: "Политика конфиденциальности", rows: [
      ["Данные в браузере","В браузере хранятся язык, настройки камеры, сложность, прогресс и личные рекорды. При автоматическом выборе языка учитываются часовой пояс, язык браузера и код страны, если его передаёт хостинг. Мы не запрашиваем точную геопозицию. При очистке данных сайта можно потерять настройки и доступ к анонимной учётной записи. Для удаления публичных результатов нужен отдельный запрос."],
      ["Мировой рейтинг","Публикация результата добровольна. При отправке используется анонимная аутентификация Google Firebase. Псевдоним, маршрут, плотность движения или сложность, очки или время, анонимный идентификатор и время отправки могут быть общедоступны. Не указывайте настоящее имя и контакты. Записи хранятся до замены или удаления администратором. Запрос на удаление можно отправить через страницу связи."],
      ["Внешние сервисы и реклама","GitHub Pages и сервис рейтинга Google Firebase могут обрабатывать IP-адреса и сведения о запросах для работы и защиты сервисов. Сейчас рекламы нет. Перед её запуском мы расскажем об использовании файлов cookie и вариантах согласия."]
    ]},
    terms: {title: "Условия использования", rows: [
      ["Назначение игры","KEEP LEFT — бесплатная браузерная игра. Дороги и правила движения упрощены. Не используйте игру для реальной навигации или обучения вождению для получения прав."],
      ["Честная игра","Запрещено подделывать результаты, выдавать себя за других и использовать оскорбительные псевдонимы. Недостоверные записи могут быть удалены, а при изменении маршрута рейтинг может быть сброшен."]
    ]},
    contact: {title: "Связь и удаление результатов", rows: [
      ["Сообщить об ошибке","По ссылке ниже укажите маршрут, устройство, браузер и действия, которые привели к ошибке. Обращения на GitHub видны всем. Не публикуйте личные и контактные данные."],
      ["Удалить результат","Укажите публичный псевдоним, маршрут, сложность или плотность движения и количество очков или время заезда. Никому не передавайте пароли и данные для входа."]
    ]},
    actions: ["Тренировка в Мотобу","Начать гонку","Создать обращение на GitHub"]
  },
  hi: {
    guide: {title: "कैसे खेलें", rows: [
      ["पहली ड्राइव","मोतोबु में कम ट्रैफ़िक से शुरुआत करें। ↓ दबाए रखकर V दबाएँ और पार्किंग ब्रेक हटाएँ। ↑ से रफ़्तार बढ़ाएँ, ↓ से ब्रेक लगाएँ और ← या → से गाड़ी मोड़ें। बाएँ इंडिकेटर के लिए Z और दाएँ के लिए X दबाएँ। टचस्क्रीन पर नीचे दोनों कोनों में बटन हैं।"],
      ["पार्किंग और स्कोर","अपनी लेन में सुरक्षित चलने पर अंक मिलते हैं। टक्कर होने या लाल बत्ती पार करने पर अंक कटते हैं। पूरी तरह रुककर ब्रेक दबाए रखें और आगे या पीछे का गियर चुनने के लिए C दबाएँ। पूरी गाड़ी हरे P वाले खाने के अंदर खड़ी करके एक सेकंड तक रुके रहें।"],
      ["APEX SPRINT","कंप्यूटर से चलने वाली 19 गाड़ियों से रेस लगाएँ। चार्ज 100% होने पर स्पेस दबाएँ या बूस्ट बटन पर टैप करें। फ़िनिश लाइन पार करते ही रेस खत्म होती है। पार्किंग की ज़रूरत नहीं है। उसी ट्रैक और कठिनाई स्तर पर अपना समय दूसरों से मिलाएँ।"],
      ["भाषा बदलना","ऊपर दाईं ओर चुनी गई भाषा इस ब्राउज़र में सेव होती है। आप फिर से अपने आप भाषा चुनने का विकल्प चुन सकते हैं। सड़क के संकेत उसी जगह की भाषा में रहते हैं जहाँ का रूट है।"]
    ]},
    privacy: {title: "निजता नीति", rows: [
      ["ब्राउज़र में सेव जानकारी","हम भाषा, कैमरा सेटिंग, कठिनाई स्तर, खेल की प्रगति और आपके सर्वश्रेष्ठ रिकॉर्ड ब्राउज़र में सेव करते हैं। अपने आप भाषा चुनने के लिए डिवाइस का समय क्षेत्र, ब्राउज़र की भाषा और उपलब्ध होने पर होस्टिंग सेवा का देश कोड इस्तेमाल होता है। हम आपकी सटीक लोकेशन की अनुमति नहीं माँगते। साइट डेटा मिटाने से सेटिंग और गुमनाम खाते का ऐक्सेस खो सकता है। सार्वजनिक रिकॉर्ड हटाने के लिए अलग अनुरोध भेजें।"],
      ["विश्व रैंकिंग","रिकॉर्ड भेजना आपकी मर्ज़ी है। भेजते समय हम Google Firebase की गुमनाम प्रमाणीकरण सेवा इस्तेमाल करते हैं। आपका टैग, रूट, ट्रैफ़िक या कठिनाई स्तर, स्कोर या रेस का समय, गुमनाम आईडी और भेजने का समय सार्वजनिक हो सकता है। असली नाम या संपर्क जानकारी न दें। रिकॉर्ड तब तक रहता है जब तक उसकी जगह नया रिकॉर्ड न आए या संचालक उसे हटा न दे। हटाने के लिए संपर्क पेज पर अनुरोध करें।"],
      ["बाहरी सेवाएँ और विज्ञापन","GitHub Pages और रैंकिंग सेवा Google Firebase सेवाएँ देने और उन्हें सुरक्षित रखने के लिए आईपी पते और अनुरोध की जानकारी प्रोसेस कर सकते हैं। फ़िलहाल कोई विज्ञापन नहीं दिखता। विज्ञापन शुरू होने से पहले हम कुकी के इस्तेमाल और सहमति के विकल्पों की जानकारी देंगे।"]
    ]},
    terms: {title: "इस्तेमाल की शर्तें", rows: [
      ["खेल का इस्तेमाल","KEEP LEFT ब्राउज़र में खेला जाने वाला मुफ़्त गेम है। इसमें सड़कें और ट्रैफ़िक नियम सरल बनाए गए हैं। असली रास्ता ढूँढने या ड्राइविंग लाइसेंस की ट्रेनिंग के लिए इसका इस्तेमाल न करें।"],
      ["निष्पक्ष खेल","रिकॉर्ड में हेरफेर करना, किसी और की पहचान इस्तेमाल करना या अपमानजनक टैग रखना मना है। गलत रिकॉर्ड हटाए जा सकते हैं और रूट बदलने पर रैंकिंग रीसेट हो सकती है।"]
    ]},
    contact: {title: "संपर्क और रिकॉर्ड हटाना", rows: [
      ["समस्या की रिपोर्ट","नीचे दिए गए लिंक पर रूट, डिवाइस, ब्राउज़र और समस्या आने से पहले आपने क्या किया, इसकी जानकारी दें। GitHub पर रिपोर्ट सभी देख सकते हैं। निजी जानकारी या संपर्क विवरण न लिखें।"],
      ["रिकॉर्ड हटाने का अनुरोध","सार्वजनिक टैग, रूट, कठिनाई या ट्रैफ़िक स्तर और संबंधित स्कोर या रेस का समय बताएँ। पासवर्ड या प्रमाणीकरण की जानकारी कभी साझा न करें।"]
    ]},
    actions: ["मोतोबु में अभ्यास करें","रेस शुरू करें","GitHub पर अनुरोध भेजें"]
  },
  bn: {
    guide: {title: "খেলার নিয়ম", rows: [
      ["প্রথমবার গাড়ি চালানো","মোতোবুতে কম ভিড় দিয়ে শুরু করুন। ↓ চেপে রেখে V চাপলে পার্কিং ব্রেক ছাড়বে। ↑ দিয়ে গতি বাড়ান, ↓ দিয়ে ব্রেক করুন আর ← ও → দিয়ে গাড়ি ঘোরান। বাঁ দিকের ইন্ডিকেটরের জন্য Z আর ডান দিকের জন্য X চাপুন। টাচস্ক্রিনে নিচের দুই কোণের বোতাম ব্যবহার করুন।"],
      ["পার্কিং ও স্কোর","নিজের লেনে নিরাপদে চললে পয়েন্ট পাবেন। ধাক্কা লাগলে বা লাল বাতি অমান্য করলে পয়েন্ট কাটবে। পুরোপুরি থেমে ব্রেক চেপে রেখে C চাপলে সামনের ও পেছনের গিয়ার বদলাবে। সবুজ P চিহ্নিত জায়গার ভেতর পুরো গাড়ি রেখে এক সেকেন্ড স্থির থাকুন।"],
      ["APEX SPRINT","কম্পিউটার চালিত ১৯ জন প্রতিপক্ষের সঙ্গে রেস করুন। চার্জ ১০০% হলে স্পেস চাপুন বা বুস্ট বোতামে ট্যাপ করুন। ফিনিশ লাইন পার হলেই রেস শেষ, পার্ক করতে হবে না। একই ট্র্যাক ও কঠিনতার স্তরে অন্যদের সঙ্গে সময় মিলিয়ে দেখুন।"],
      ["ভাষা বদল","ওপরে ডান দিকে বেছে নেওয়া ভাষা এই ব্রাউজারে সেভ হয়। চাইলে আবার স্বয়ংক্রিয়ভাবে ভাষা বাছার ব্যবস্থা চালু করতে পারেন। রাস্তার চিহ্ন স্থানীয় ভাষাতেই থাকে।"]
    ]},
    privacy: {title: "গোপনীয়তা নীতি", rows: [
      ["ব্রাউজারে রাখা তথ্য","ভাষা, ক্যামেরার সেটিংস, কঠিনতার স্তর, খেলার অগ্রগতি ও সেরা ফলাফল এই ব্রাউজারে রাখা হয়। স্বয়ংক্রিয়ভাবে ভাষা বাছতে ডিভাইসের সময় অঞ্চল, ব্রাউজারের ভাষা এবং পাওয়া গেলে হোস্টিং সেবার দেওয়া দেশের কোড ব্যবহার করা হয়। আমরা সুনির্দিষ্ট অবস্থান জানার অনুমতি চাই না। সাইটের তথ্য মুছলে সেটিংস ও বেনামি অ্যাকাউন্টে প্রবেশের সুযোগ হারাতে পারেন। প্রকাশিত রেকর্ড মুছতে আলাদা অনুরোধ করতে হবে।"],
      ["বিশ্ব র‍্যাঙ্কিং","রেকর্ড জমা দেওয়া ঐচ্ছিক। জমা দেওয়ার সময় Google Firebase-এর বেনামি পরিচয় যাচাই পরিষেবা ব্যবহার করা হয়। ট্যাগ, রুট, যানবাহনের চাপ বা কঠিনতার স্তর, স্কোর বা রেসের সময়, বেনামি আইডি ও জমা দেওয়ার সময় সবার কাছে দৃশ্যমান হতে পারে। আসল নাম বা যোগাযোগের তথ্য দেবেন না। নতুন রেকর্ড দিয়ে প্রতিস্থাপন বা কর্তৃপক্ষ মুছে না দেওয়া পর্যন্ত রেকর্ড থাকে। মুছতে যোগাযোগের পাতায় অনুরোধ করুন।"],
      ["বাইরের পরিষেবা ও বিজ্ঞাপন","পরিষেবা দেওয়া এবং নিরাপত্তার জন্য GitHub Pages ও র‍্যাঙ্কিং পরিষেবা Google Firebase আইপি ঠিকানা ও অনুরোধের তথ্য প্রক্রিয়া করতে পারে। এখন কোনো বিজ্ঞাপন দেখানো হয় না। বিজ্ঞাপন চালুর আগে কুকির ব্যবহার ও সম্মতির বিকল্প জানানো হবে।"]
    ]},
    terms: {title: "ব্যবহারের শর্তাবলি", rows: [
      ["গেমের ব্যবহার","KEEP LEFT ব্রাউজারে বিনা মূল্যে খেলা যায়। খেলার জন্য রাস্তা ও ট্রাফিক নিয়ম সহজ করা হয়েছে। বাস্তবে পথ খুঁজতে বা ড্রাইভিং লাইসেন্সের প্রশিক্ষণ নিতে এটি ব্যবহার করবেন না।"],
      ["সুষ্ঠু প্রতিযোগিতা","রেকর্ডে কারচুপি, অন্যের পরিচয় ব্যবহার বা আপত্তিকর ট্যাগ দেওয়া নিষিদ্ধ। ভুয়া রেকর্ড মুছে দেওয়া হতে পারে। রুট বদলালে র‍্যাঙ্কিং নতুন করে শুরু হতে পারে।"]
    ]},
    contact: {title: "যোগাযোগ ও রেকর্ড মুছে ফেলা", rows: [
      ["সমস্যা জানান","নিচের লিংকে রুট, ডিভাইস, ব্রাউজার এবং কী করলে সমস্যাটি দেখা দেয় তা জানান। GitHub-এর প্রতিবেদন সবাই দেখতে পারেন। ব্যক্তিগত বা যোগাযোগের তথ্য লিখবেন না।"],
      ["রেকর্ড মুছতে অনুরোধ","প্রকাশিত ট্যাগ, রুট, কঠিনতার স্তর বা যানবাহনের চাপ এবং সংশ্লিষ্ট স্কোর বা রেসের সময় জানান। পাসওয়ার্ড বা পরিচয় যাচাইয়ের তথ্য কাউকে দেবেন না।"]
    ]},
    actions: ["মোতোবুতে অনুশীলন করুন","রেস শুরু করুন","GitHub-এ অনুরোধ পাঠান"]
  },
  id: {
    guide: {title: "Cara bermain", rows: [
      ["Perjalanan pertama","Mulai di Motobu saat lalu lintas sepi. Tahan ↓ lalu tekan V untuk melepas rem parkir. Gunakan ↑ untuk gas, ↓ untuk rem, serta ← dan → untuk berbelok. Tekan Z untuk sein kiri dan X untuk sein kanan. Di layar sentuh, gunakan tombol di kedua sudut bawah."],
      ["Parkir dan poin","Jaga posisi di lajur untuk mendapatkan poin. Tabrakan dan menerobos lampu merah mengurangi poin. Setelah berhenti total, tahan rem lalu tekan C untuk berpindah antara gigi maju dan mundur. Pastikan seluruh mobil berada di petak hijau bertanda P dan berhenti selama satu detik."],
      ["APEX SPRINT","Hadapi 19 pembalap AI. Saat daya mencapai 100%, tekan Spasi atau ketuk tombol turbo. Balapan selesai saat Anda melewati garis finis tanpa perlu parkir. Bandingkan waktu di lintasan dan tingkat kesulitan yang sama."],
      ["Bahasa","Pilihan bahasa di kanan atas disimpan di peramban ini. Pilih mode otomatis untuk kembali ke deteksi bahasa. Rambu tetap menggunakan bahasa setempat."]
    ]},
    privacy: {title: "Kebijakan privasi", rows: [
      ["Data di peramban","Kami menyimpan bahasa, pengaturan kamera, tingkat kesulitan, kemajuan dan rekor pribadi di peramban. Pemilihan bahasa otomatis menggunakan zona waktu, bahasa peramban dan kode negara dari penyedia hosting jika tersedia. Kami tidak meminta akses ke lokasi presisi. Menghapus data situs dapat menghilangkan pengaturan dan akses ke akun anonim. Penghapusan catatan publik perlu diminta secara terpisah."],
      ["Peringkat dunia","Mengirim hasil bersifat opsional. Saat Anda mengirimnya, kami menggunakan autentikasi anonim Google Firebase. Nama pemain, rute, kepadatan lalu lintas atau tingkat kesulitan, skor atau waktu finis, ID anonim dan waktu pengiriman dapat dilihat publik. Hindari nama asli atau informasi kontak. Catatan disimpan sampai diganti atau dihapus oleh pengelola. Ajukan penghapusan melalui halaman kontak."],
      ["Layanan pihak ketiga dan iklan","GitHub Pages dan penyedia layanan peringkat Google Firebase dapat memproses alamat IP dan data permintaan untuk menyediakan dan mengamankan layanan. Saat ini kami tidak menampilkan iklan. Sebelum menayangkan iklan, kami akan menjelaskan penggunaan cookie dan pilihan persetujuan."]
    ]},
    terms: {title: "Ketentuan penggunaan", rows: [
      ["Penggunaan permainan","KEEP LEFT adalah permainan gratis di peramban. Jalan dan peraturan lalu lintas disederhanakan. Jangan gunakan permainan ini sebagai panduan navigasi di jalan atau pelatihan untuk mendapatkan SIM."],
      ["Bermain adil","Dilarang memanipulasi hasil, menyamar sebagai orang lain atau memakai nama yang menghina. Catatan palsu dapat dihapus dan peringkat dapat diatur ulang saat rute berubah."]
    ]},
    contact: {title: "Kontak dan penghapusan catatan", rows: [
      ["Laporkan masalah","Gunakan tautan di bawah untuk menjelaskan rute, perangkat, peramban dan langkah untuk memunculkan masalah. Laporan GitHub dapat dilihat siapa saja. Jangan sertakan data pribadi atau informasi kontak."],
      ["Ajukan penghapusan catatan","Cantumkan nama pemain yang tampil di peringkat, rute, tingkat kesulitan atau kepadatan lalu lintas, serta skor atau waktu finis. Jangan bagikan kata sandi atau data autentikasi."]
    ]},
    actions: ["Latihan di Motobu","Mulai balapan","Buat laporan di GitHub"]
  },
  ar: {
    guide: {title: "طريقة اللعب", rows: [
      ["رحلتك الأولى","ابدأ في موتوبو واختر حركة مرور خفيفة. اضغط باستمرار على ↓ ثم اضغط على V لتحرير فرامل الانتظار. استخدم ↑ للتسارع و↓ للفرملة و← و→ للتوجيه. اضغط على Z للإشارة يسارًا وX للإشارة يمينًا. على شاشات اللمس استخدم الأزرار في الزاويتين السفليتين."],
      ["الركن والنقاط","تكسب نقاطًا عند الالتزام بمسارك وتخسرها عند الاصطدام أو تجاوز الإشارة الحمراء. بعد التوقف التام، استمر في الضغط على الفرامل واضغط على C للتبديل بين السير للأمام والرجوع للخلف. أوقف السيارة بكاملها داخل الموقف الأخضر المميز بحرف P لمدة ثانية واحدة."],
      ["APEX SPRINT","نافس 19 سائقًا يتحكم فيهم الذكاء الاصطناعي. عند اكتمال الشحن بنسبة 100%، اضغط على مفتاح المسافة أو زر التعزيز. ينتهي السباق بعبور خط النهاية دون الحاجة إلى الركن. قارن زمنك بأزمنة الآخرين على الحلبة نفسها وفي مستوى الصعوبة نفسه."],
      ["اللغة","يحفظ المتصفح اللغة التي تختارها أعلى اليمين. يمكنك العودة إلى الاختيار التلقائي. تظل لافتات الطريق بلغة المنطقة التي يقع فيها المسار."]
    ]},
    privacy: {title: "سياسة الخصوصية", rows: [
      ["البيانات المحفوظة في المتصفح","نحفظ اللغة وإعدادات الكاميرا ومستوى الصعوبة والتقدم وأفضل النتائج في متصفحك. يعتمد اختيار اللغة تلقائيًا على المنطقة الزمنية ولغة المتصفح ورمز البلد الذي توفره خدمة الاستضافة إن توفر. لا نطلب الإذن بتحديد موقعك الدقيق. قد يؤدي مسح بيانات الموقع إلى فقدان الإعدادات والوصول إلى الحساب المجهول. يتطلب حذف النتائج العامة طلبًا منفصلًا."],
      ["الترتيب العالمي","نشر النتيجة اختياري. نستخدم المصادقة المجهولة عبر Google Firebase عند إرسالها. قد يظهر للعامة اسم اللاعب المستعار والمسار وكثافة المرور أو مستوى الصعوبة والنقاط أو الزمن والمعرّف المجهول ووقت الإرسال. تجنب الأسماء الحقيقية وبيانات الاتصال. تُحفظ النتائج حتى تُستبدل أو يحذفها المشغّل. يمكنك طلب الحذف من صفحة التواصل."],
      ["الخدمات الخارجية والإعلانات","قد تعالج خدمة الاستضافة GitHub Pages وخدمة الترتيب Google Firebase عناوين IP وبيانات الطلبات لتقديم الخدمات وحمايتها. لا نعرض إعلانات حاليًا. سنوضح استخدام ملفات تعريف الارتباط وخيارات الموافقة قبل عرض الإعلانات."]
    ]},
    terms: {title: "شروط الاستخدام", rows: [
      ["استخدام اللعبة","KEEP LEFT لعبة مجانية تعمل في المتصفح. بُسّطت الطرق وقواعد المرور لأغراض اللعب. لا تعتمد عليها للملاحة الفعلية أو للتدريب على الحصول على رخصة قيادة."],
      ["اللعب النزيه","يُحظر التلاعب بالنتائج أو انتحال شخصية الآخرين أو استخدام أسماء مسيئة. قد تُحذف النتائج المخالفة وقد يُعاد ضبط الترتيب عند تغيير المسارات."]
    ]},
    contact: {title: "التواصل وحذف النتائج", rows: [
      ["الإبلاغ عن مشكلة","استخدم الرابط أدناه لتحديد المسار والجهاز والمتصفح وخطوات تكرار المشكلة. بلاغات GitHub متاحة للجميع. لا تنشر بيانات شخصية أو معلومات اتصال."],
      ["طلب حذف نتيجة","اذكر الاسم المستعار الظاهر للعامة والمسار ومستوى الصعوبة أو كثافة المرور والنقاط أو زمن السباق. لا تشارك كلمات المرور أو بيانات المصادقة."]
    ]},
    actions: ["تدرّب في موتوبو","ابدأ السباق","أرسل طلبًا عبر GitHub"]
  }
};
