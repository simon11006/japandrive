import {formatTime} from './race.mjs';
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
export function bestEntry(old,tag,value,at,timed){
  const field=timed?'cs':'score';
  if(old&&(timed?old.cs<=value:old.score>=value))return;
  return {tag,[field]:value,at};
}
async function submit(path,tag,score,timed){
  connection??=connect().catch(error=>{connection=null;throw error});
  const {auth,db,session,store}=await connection;
  await session.authStateReady();
  const user=session.currentUser||(await auth.signInAnonymously(session)).user;
  const target=db.ref(store,path+'/'+user.uid);
  const result=await db.runTransaction(target,old=>bestEntry(old,tag,score,db.serverTimestamp(),timed),{applyLocally:false});
  return {committed:result.committed,uid:user.uid};
}
export function sortedEntries(data,timed){
  const field=timed?'cs':'score';
  return Object.entries(data||{}).filter(([,row])=>row&&typeof row.tag==='string'&&/^[A-Z0-9]{3}$/.test(row.tag)&&Number.isInteger(row[field]))
    .map(([uid,row])=>({uid,tag:row.tag,score:row[field],at:row.at}))
    .sort((a,b)=>(timed?a.score-b.score:b.score-a.score)||a.at-b.at).slice(0,10);
}
async function top(path,timed){
  const query=timed?'orderBy=%22cs%22&limitToFirst=10':'orderBy=%22score%22&limitToLast=10';
  const response=await fetch(config.databaseURL+'/'+path+'.json?'+query,
    {cache:'no-store',signal:AbortSignal.timeout(8500)});
  if(!response.ok)throw Object.assign(new Error('Board unavailable'),{status:response.status});
  return sortedEntries(await response.json(),timed);
}
export function openRaceRanking(def,seconds,preview=false){
  const en=document.documentElement.lang==='en';
  return openRanking({id:def.id,name:def.name[en?1:0]},null,
    Number.isFinite(seconds)?Math.round(seconds*100):undefined,preview);
}
export function openRanking(course,traffic,score,preview=false){
  const timed=traffic===null;
  const path=timed?'sprintFinishV2/'+course.id:'keepLeftV1/'+course.id+'/'+traffic.id;
  const display=value=>timed?formatTime(value):String(value);
  const tr=(ko,en)=>document.documentElement.lang==='en'?en:ko;
  const node=(tag,text,cls)=>{
    const el=document.createElement(tag);
    if(text)el.textContent=text;
    if(cls)el.className=cls;
    return el;
  };
  const dialog=node('dialog');
  dialog.id='ranking';
  if(timed)dialog.classList.add('timed');
  dialog.setAttribute('aria-label',tr('코스 랭킹','Course leaderboard'));
  const close=node('button',tr('← 돌아가기','← Back'),'close');
  close.setAttribute('aria-label',tr('닫기','Close'));
  close.onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  dialog.onkeydown=e=>e.stopPropagation();
  const panel=node('section',null,'rank-driver'),board=node('section',null,'rank-board');
  const stage=node('div',null,'rank-grid'),head=node('div',null,'rank-head');
  head.append(node('b','KEEP LEFT'),close);
  panel.append(node('h2',timed?tr('세계 기록','World times'):tr('코스 랭킹','Leaderboard')),node('p',course.name+'  /  '+(timed?tr('전체 완주','Full race'):traffic.name),'rank-course'));
  const title=node('h3','TOP 10');
  board.append(title);
  stage.append(panel,board);
  dialog.append(head,stage);
  const status=node('p'),list=node('ol'),message=node('p');
  for(const el of [status,message])el.setAttribute('role','status');
  let request=0,submittedUid;
  async function load(){
    const id=++request;
    status.textContent=tr('순위를 불러오는 중…','Loading scores…');
    try{
      let legacy=false;
      const rows=preview?[{tag:'KLP',score:timed?12853:150},{tag:'ABC',score:timed?13881:120},{tag:'CAR',score:timed?13881:120}]:await top(path,timed).catch(error=>{
        if(!timed||![401,403].includes(error.status))throw error;
        // Never combine short splits and full race times.
        legacy=true;
        return top('sprintV1/'+course.id,true);
      });
      if(request!==id)return;
      title.textContent=legacy?tr('1구간 TOP 10','Stage 1 TOP 10'):'TOP 10';
      const form=panel.querySelector('form');
      if(form)form.style.display=legacy?'none':'';
      list.replaceChildren();
      let rank=0;
      rows.forEach(({tag,score,uid},i)=>{
        if(rows[i-1]?.score!==score)rank=i+1;
        const li=node('li');
        li.dataset.rank=rank;
        if(uid&&uid===submittedUid)li.classList.add('mine');
        li.style.animationDelay=i*35+'ms';
        li.append(node('span',String(rank).padStart(2,'0')),node('strong',tag),node('b',display(score)));
        list.append(li);
      });
      status.textContent=legacy?tr('완주 랭킹 준비 중 · 기존 1구간 기록만 표시합니다.','Full races pending · Showing previous stage 1 times only.'):
        rows.length?'':tr('첫 기록에 도전하세요.','Set the first score.');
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
    total.append(node('span',timed?tr('완주 기록','Finish time'):tr('내 점수','My score')),node('b',display(score)));
    if(!timed)total.append(node('i','PTS'));
    panel.append(total);
    form.append(tag,save);
    panel.append(form,node('small',timed?tr('영문·숫자 3자리와 완주 기록이 공개됩니다. 더 빠른 기록만 저장합니다.','Three letters or digits and your course best are public. Only faster times are saved.'):tr('영문·숫자 3자리와 최고 점수가 공개돼요.','Three letters or digits and your score are public. Best score per browser.')),message);
    form.onsubmit=async e=>{
      e.preventDefault();
      if(save.disabled||preview)return;
      save.disabled=tag.disabled=true;
      message.textContent=tr('등록 중…','Saving…');
      const timer=setTimeout(()=>{message.textContent=tr('서버 응답 대기 중입니다. 창을 닫아도 등록이 진행될 수 있습니다.','Still waiting. The entry may save after closing.')},9000);
      try{
        const result=await submit(path,tag.value.toUpperCase(),score,timed);
        submittedUid=result.uid;
        const saved=result.committed;
        message.textContent=saved?tr('최고 기록을 등록했습니다!','Personal best saved!'):tr('이전 최고 기록을 유지합니다.','Previous best kept.');
        if(dialog.open)load();
      }catch{
        save.disabled=tag.disabled=false;
        message.textContent=tr('등록하지 못했습니다. 연결과 익명 로그인 설정을 확인해 주세요.','Could not save. Check connection and anonymous sign-in.');
      }finally{clearTimeout(timer)}
    };
  }
  const refresh=node('button',tr('새로고침','Refresh'),'refresh');
  refresh.onclick=load;
  board.prepend(refresh);
  board.append(status,list);
  document.body.append(dialog);
  dialog.showModal();
  load();
}
