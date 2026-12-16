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
console.log('Realtime Database rules OK');
