import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {languages} from '../languages.mjs';

// Each language boots the game translator once, as it would on a fresh visit.
test('all practice route labels and navigation destinations resolve in every locale',async ctx=>{
  const {courses}=JSON.parse(await readFile(new URL('../data/driving-courses.json',import.meta.url)));
  const previous=['window','location','fetch'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]);
  ctx.after(()=>{
    for(const [key,desc] of previous){
      if(desc)Object.defineProperty(globalThis,key,desc);
      else delete globalThis[key];
    }
  });
  globalThis.window={};
  globalThis.fetch=async url=>({json:async()=>JSON.parse(await readFile(url))});
  for(const lang of Object.keys(languages)){
    globalThis.location={search:'?lang='+lang};
    const {t,LANG}=await import('../i18n.mjs?locale='+lang);
    assert.equal(LANG,lang);
    for(const c of courses){
      for(const key of ['name','subtitle','region','category','startLabel','finishLabel','features']){
        for(const value of [c[key]].flat()){
          const output=t(value);
          assert.ok(output?.trim());
          if(lang!=='ko')assert.doesNotMatch(output,/[가-힣]|undefined|Name$/,lang+' '+c.id+' '+key+' '+output);
          if(lang!=='en')assert.doesNotMatch(output,/starting point|car park| target$/i);
        }
      }
    }
  }
});
