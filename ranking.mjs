// Network access is opt-in. Reading the board does not create an account.
const config={
  apiKey:'AIzaSyB56pTJRDuIO2V0EK2jAxFhDCAcfXelzpc',
  authDomain:'drive-e56d9.firebaseapp.com',
  projectId:'drive-e56d9',
  appId:'1:16916476904:web:d0eedf8765ce1a0e3d6a5d',
  databaseURL:'https://drive-e56d9-default-rtdb.asia-southeast1.firebasedatabase.app'
};
async function connect(){
  const [{initializeApp},auth,db]=await Promise.all([
    import('https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js'),
    import('https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js')
  ]);
  const app=initializeApp(config,'keep-left');
  return {auth,db,session:auth.getAuth(app),store:db.getDatabase(app)};
}
let connection;
async function submit(path,tag,score){
  connection??=connect().catch(error=>{connection=null;throw error});
  const {auth,db,session,store}=await connection;
  await session.authStateReady();
  const user=session.currentUser||(await auth.signInAnonymously(session)).user;
  const target=db.ref(store,path+'/'+user.uid);
  const result=await db.runTransaction(target,old=>{
    if(old&&old.score>=score)return;
    return {tag,score,at:db.serverTimestamp()};
  },{applyLocally:false});
  return result.committed;
}
async function top(path){
  const response=await fetch(config.databaseURL+'/'+path+'.json?orderBy=%22score%22&limitToLast=10',
    {cache:'no-store',signal:AbortSignal.timeout(8500)});
  if(!response.ok)throw new Error('Board unavailable');
  return Object.values(await response.json()||{}).filter(row=>row&&/^[A-Z0-9]{3}$/.test(row.tag)&&Number.isInteger(row.score))
    .sort((a,b)=>b.score-a.score||a.at-b.at).slice(0,10);
}
export function openRanking(course,traffic,score,preview=false){
  const path='keepLeftV1/'+course.id+'/'+traffic.id;
  const tr=(ko,en)=>document.documentElement.lang==='en'?en:ko;
  const node=(tag,text,cls)=>{
    const el=document.createElement(tag);
    if(text)el.textContent=text;
    if(cls)el.className=cls;
    return el;
  };
  const dialog=node('dialog');
  dialog.id='ranking';
  dialog.setAttribute('aria-label',tr('코스 랭킹','Course leaderboard'));
  const close=node('button',tr('← 돌아가기','← Back'),'close');
  close.setAttribute('aria-label',tr('닫기','Close'));
  close.onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  dialog.onkeydown=e=>e.stopPropagation();
  const panel=node('section',null,'rank-driver'),board=node('section',null,'rank-board');
  const stage=node('div',null,'rank-grid'),head=node('div',null,'rank-head');
  head.append(node('b','KEEP LEFT'),close);
  panel.append(node('h2',tr('코스 랭킹','Leaderboard')),node('p',course.name+'  /  '+traffic.name,'rank-course'));
  const title=node('h3','TOP 10');
  board.append(title);
  stage.append(panel,board);
  dialog.append(head,stage);
  const status=node('p'),list=node('ol'),message=node('p');
  for(const el of [status,message])el.setAttribute('role','status');
  let request=0;
  async function load(){
    const id=++request;
    status.textContent=tr('순위를 불러오는 중…','Loading scores…');
    try{
      const rows=preview?[{tag:'KLP',score:150},{tag:'ABC',score:120},{tag:'CAR',score:120}]:await top(path);
      if(request!==id)return;
      list.replaceChildren();
      let rank=0;
      rows.forEach(({tag,score},i)=>{
        if(rows[i-1]?.score!==score)rank=i+1;
        const li=node('li');
        li.dataset.rank=rank;
        li.style.animationDelay=i*35+'ms';
        li.append(node('span',String(rank).padStart(2,'0')),node('strong',tag),node('b',String(score)));
        list.append(li);
      });
      status.textContent=rows.length?'':tr('첫 기록에 도전하세요.','Set the first score.');
    }catch{
      if(request===id)status.textContent=tr('순위 서버에 연결할 수 없습니다. 주행은 계속할 수 있어요.','Leaderboard offline. You can still drive.');
    }
  }
  if(Number.isInteger(score)){
    const form=node('form'),tag=node('input'),save=node('button',tr('기록 등록  →','Submit  →'),'primary');
    Object.assign(tag,{required:true,minLength:3,maxLength:3,pattern:'[A-Za-z0-9]{3}',placeholder:'ABC',autocomplete:'off'});
    tag.setAttribute('aria-label',tr('영문 또는 숫자 세 자리','Three letters or digits'));
    tag.oninput=()=>{tag.value=tag.value.toUpperCase()};
    const total=node('div',null,'rank-score');
    total.append(node('span',tr('내 점수','My score')),node('b',String(score)),node('i','PTS'));
    panel.append(total);
    form.append(tag,save);
    panel.append(form,node('small',tr('영문·숫자 3자리와 최고 점수가 공개돼요.','Three letters or digits and your score are public. Best score per browser.')),message);
    form.onsubmit=async e=>{
      e.preventDefault();
      if(save.disabled||preview)return;
      save.disabled=tag.disabled=true;
      message.textContent=tr('등록 중…','Saving…');
      const timer=setTimeout(()=>{message.textContent=tr('서버 응답 대기 중입니다. 창을 닫아도 등록이 진행될 수 있습니다.','Still waiting. The entry may save after closing.')},9000);
      try{
        const saved=await submit(path,tag.value.toUpperCase(),score);
        message.textContent=saved?tr('최고 기록을 등록했습니다!','Personal best saved!'):tr('이전 최고 기록을 유지합니다.','Previous best kept.');
        if(dialog.open)load();
      }catch{
        save.disabled=tag.disabled=false;
        message.textContent=tr('등록하지 못했습니다. 연결과 익명 로그인 설정을 확인해 주세요.','Could not save. Check connection and anonymous sign-in.');
      }finally{clearTimeout(timer)}
    };
  }
  board.append(status,list);
  document.body.append(dialog);
  dialog.showModal();
  load();
}
