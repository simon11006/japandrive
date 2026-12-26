import {tr} from './i18n.mjs';
import {formatTime} from './race.mjs';
// Network access is opt-in. Reading the board does not create an account.
const config={
  apiKey:'AIzaSyB56pTJRDuIO2V0EK2jAxFhDCAcfXelzpc',
  authDomain:'drive-e56d9.firebaseapp.com',
  projectId:'drive-e56d9',
  appId:'1:16916476904:web:d0eedf8765ce1a0e3d6a5d',
  databaseURL:'https://drive-e56d9-default-rtdb.asia-southeast1.firebasedatabase.app'
};
// The pre-extension sprints shared the practice identity. Keep that session
// intact. A new, persistent race season lets the same browser post a longer
// time without overwriting its old short-course personal best.
const longCourseStart=Date.parse('2026-12-26T06:36:00Z');
async function connect(name){
  const [{initializeApp},auth,db]=await Promise.all([
    import('https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js'),
    import('https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js')
  ]);
  const app=initializeApp(config,name);
  return {auth,db,session:auth.getAuth(app),store:db.getDatabase(app)};
}
const connections=new Map();
export function bestEntry(old,tag,value,at,timed){
  const field=timed?'cs':'score';
  if(old&&(timed?old.cs<=value:old.score>=value))return;
  return {tag,[field]:value,at};
}
async function submit(path,tag,score,timed){
  const name=timed?'keep-left-10km':'keep-left';
  if(!connections.has(name))connections.set(name,connect(name).catch(error=>{connections.delete(name);throw error}));
  const {auth,db,session,store}=await connections.get(name);
  await session.authStateReady();
  const user=session.currentUser||(await auth.signInAnonymously(session)).user;
  const target=db.ref(store,path+'/'+user.uid);
  const result=await db.runTransaction(target,old=>bestEntry(old,tag,score,db.serverTimestamp(),timed),{applyLocally:false});
  return {committed:result.committed,uid:user.uid};
}
export function sortedEntries(data,timed){
  const field=timed?'cs':'score';
  return Object.entries(data||{}).filter(([,row])=>row&&typeof row.tag==='string'&&/^[A-Z0-9]{1,6}$/.test(row.tag)&&Number.isInteger(row[field]))
    .map(([uid,row])=>({uid,tag:row.tag,score:row[field],at:row.at}))
    .sort((a,b)=>(timed?a.score-b.score:b.score-a.score)||a.at-b.at).slice(0,10);
}
export function currentEntries(data,timed){
  if(!timed)return sortedEntries(data,false);
  const season=Object.entries(data||{}).filter(([,row])=>row?.at>=longCourseStart);
  return sortedEntries(Object.fromEntries(season),true);
}
async function top(path,timed){
  const query=timed?'orderBy=%22cs%22&limitToFirst=10':'orderBy=%22score%22&limitToLast=10';
  const response=await fetch(config.databaseURL+'/'+path+'.json?'+query,
    {cache:'no-store',signal:AbortSignal.timeout(8500)});
  if(!response.ok)throw Object.assign(new Error('Board unavailable'),{status:response.status});
  return currentEntries(await response.json(),timed);
}
export function raceBoardPath(track,stars){
  if(!Number.isInteger(stars)||stars<1||stars>5)throw new RangeError('Invalid difficulty');
  return 'sprintFinishV3/'+track+'/'+stars;
}
export function openRaceRanking(def,level,seconds,preview=false){

  return openRanking({id:def.id,name:tr(...def.name),level},null,
    Number.isFinite(seconds)?Math.round(seconds*100):undefined,preview);
}
export function openRanking(course,traffic,score,preview=false){
  const timed=traffic===null;
  const path=timed?raceBoardPath(course.id,course.level.stars):'keepLeftV1/'+course.id+'/'+traffic.id;
  const display=value=>timed?formatTime(value):String(value);
  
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
  panel.append(node('h2',timed?tr('세계 기록','World times'):tr('코스 랭킹','Leaderboard')),node('p',course.name+'  /  '+(timed?'★'.repeat(course.level.stars)+'☆'.repeat(5-course.level.stars)+' '+course.level.name:traffic.name),'rank-course'));
  const title=node('h3',tr('상위 10명','TOP 10'));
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
      const rows=preview?[{tag:'KLP',score:timed?28353:150},{tag:'ABC',score:timed?29881:120},{tag:'CAR',score:timed?29881:120}]:await top(path,timed);
      if(request!==id)return;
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
      status.textContent=rows.length?'':tr('첫 기록에 도전하세요.','Set the first score.');
    }catch{
      if(request===id)status.textContent=tr('순위 서버에 연결할 수 없습니다. 주행은 계속할 수 있어요.','Leaderboard offline. You can still drive.');
    }
  }
  if(Number.isInteger(score)){
    const form=node('form'),tag=node('input'),save=node('button',tr('기록 등록  →','Submit  →'),'primary');
    Object.assign(tag,{required:true,minLength:1,maxLength:6,pattern:'[A-Za-z0-9]{1,6}',placeholder:'ABC123',autocomplete:'off'});
    tag.setAttribute('aria-label',tr('영문 또는 숫자 1~6자','1–6 letters or digits'));
    tag.oninput=()=>{tag.value=tag.value.replace(/[a-z]/g,c=>c.toUpperCase())};
    const total=node('div',null,'rank-score');
    total.append(node('span',timed?tr('완주 기록','Finish time'):tr('내 점수','My score')),node('b',display(score)));
    if(!timed)total.append(node('i',tr('점','pts')));
    panel.append(total);
    form.append(tag,save);
    panel.append(form,node('small',timed?tr('영문·숫자 1~6자와 완주 기록이 공개됩니다. 더 빠른 기록만 저장합니다.','1–6 letters or digits and your course best are public. Only faster times are saved.'):tr('영문·숫자 1~6자와 최고 점수가 공개돼요.','1–6 letters or digits and your score are public. Best score per browser.')),message);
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
