// Run only against the local Realtime Database emulator.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const rules=JSON.parse(await readFile(new URL('../database.rules.json',import.meta.url)));
const board='keepLeftV1/motobu-first/easy';
const entry={tag:'ABC',score:100,at:{'.sv':'timestamp'}};
async function check(status,path,user,body,query=''){
  const headers={'Content-Type':'application/json'};
  if(user==='owner')headers.Authorization='Bearer owner';
  else if(user){
    const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
    query+='&auth='+encode({alg:'none',typ:'JWT'})+'.'+encode({sub:user,user_id:user,firebase:{sign_in_provider:'anonymous'},iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+3600,aud:'demo-keepleft'})+'.';
  }
  const res=await fetch('http://127.0.0.1:9123/'+path+'.json?ns=demo-keepleft'+query,
    {headers,method:body===undefined?'GET':'PUT',body:JSON.stringify(body)});
  assert.equal(res.status,status,path+' '+await res.text());
}
await check(200,'.settings/rules','owner',rules);
const uid='test'+Date.now(),path=board+'/'+uid;
await check(401,path,null,entry);
await check(200,path,uid,entry);
await check(200,path,uid);
await check(401,path,'other',{...entry,score:110});
await check(401,path,uid,null);
for(const invalid of [{score:95},{score:100},{score:3050},{score:102},{tag:'<X>'},{admin:true},{at:1}])
  await check(401,path,uid,{...entry,score:110,...invalid});
await check(200,path,uid,{...entry,score:110});
await check(401,board);
await check(401,board,null,undefined,'&orderBy=%22score%22&limitToLast=11');
await check(200,board,null,undefined,'&orderBy=%22score%22&limitToLast=10');
const raceQuery='&orderBy=%22cs%22&limitToFirst=10';
for(const collection of ['sprintV1','sprintFinishV2'])for(const track of ['neon','blue','pine']){
 const race=collection+'/'+track,own=race+'/'+uid,run={tag:'R12',cs:15550,at:{'.sv':'timestamp'}};
 await check(401,own,null,run);
 await check(200,own,uid,run);
 await check(200,own,uid);
 await check(401,own,'other',{...run,cs:13000});
 await check(401,own,uid,null);
 for(const invalid of [{cs:16500},{cs:15550},{cs:100},{cs:12345.6},{tag:'@!?'},{extra:1},{at:10}])
   await check(401,own,uid,{...run,cs:14000,...invalid});
 await check(200,own,uid,{...run,cs:14000});
 await check(401,race);
 await check(401,race,null,undefined,raceQuery+'&startAt=10000');
 await check(401,race,null,undefined,raceQuery.replace('=10','=11'));
 await check(200,race,null,undefined,raceQuery);
}
await check(401,'sprintV1/unknown/'+uid,uid,{tag:'ABC',cs:12000,at:{'.sv':'timestamp'}});
await check(200,path,uid,{...entry,score:115,tag:'RACER6'});
await check(401,path,uid,{...entry,score:120,tag:'RACER77'});
const finish={tag:'RACER6',cs:18000,at:{'.sv':'timestamp'}};
for(const track of ['neon','blue','pine','sky'])for(let stars=1;stars<=5;stars++){
 const board='sprintFinishV3/'+track+'/'+stars,own=board+'/'+uid;
 await check(401,own,null,finish);
 await check(401,own,uid,{...finish,cs:9800});
 await check(200,own,uid,finish);
 await check(401,own,uid,finish);
 await check(401,own,'other',{...finish,cs:16000});
 for(const tag of ['','AB!','ABC1234','abc'])await check(401,own,uid,{...finish,cs:16500,tag});
 await check(200,own,uid,{...finish,cs:16000,tag:'K'});
 await check(401,board);
 await check(200,board,null,undefined,raceQuery);
 await check(401,board,null,undefined,raceQuery.replace('=10','=11'));
}
for(const key of ['pine/0','pine/6','pine/01','bad/2']){
 await check(401,'sprintFinishV3/'+key+'/'+uid,uid,finish);
 await check(401,'sprintFinishV3/'+key,null,undefined,raceQuery);
}
console.log('Realtime Database rules OK');
