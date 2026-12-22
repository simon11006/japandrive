import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseLanguage} from '../i18n.mjs';

test('first visit uses local time zone, with locale fallback', () => {
  assert.equal(chooseLanguage(null,null,'Asia/Seoul','en-US'),'ko');
  for(const zone of ['Pacific/Auckland','Australia/Sydney','UTC']){
    assert.equal(chooseLanguage(null,null,zone,'ko-KR'),'en');
  }
  assert.equal(chooseLanguage(null,null,undefined,'ko-KR'),'ko');
  assert.equal(chooseLanguage(null,null,undefined,'fr-FR'),'fr');
});
test('explicit links override saved choice and saved choice overrides zone', () => {
  assert.equal(chooseLanguage('en','ko','Asia/Seoul'),'en');
  assert.equal(chooseLanguage('ko','en','Asia/Tokyo'),'ko');
  assert.equal(chooseLanguage('xx','ko','Asia/Tokyo'),'ko');
  assert.equal(chooseLanguage(null,'en','Asia/Seoul'),'en');
});

test('regional hints, multilingual regions and manual overrides',()=>{
  for(const [zone,browser,country,expected] of [
    ['Asia/Tokyo','en-US','','ja'],['Asia/Seoul','ja-JP','BR','pt'],
    ['Asia/Kolkata','hi-IN','','hi'],['Asia/Kolkata','ta-IN','','en'],
    ['Europe/Paris','en-GB','','fr'],['Asia/Singapore','de-DE','','en'],
    ['UTC','fr-CA','CA','fr'],['UTC','en-US','KR','ko']
  ])assert.equal(chooseLanguage(null,null,zone,browser,country),expected)
  assert.equal(chooseLanguage(null,'ar','Asia/Seoul','en-US','JP'),'ar');
})

test('regional dictionaries cover the main controls',async()=>{
  const {languages}=await import('../languages.mjs');
  const {readFile}=await import('node:fs/promises');
  for(const code of Object.keys(languages)){
    if(code==='ko'||code==='en')continue;
    const pack=JSON.parse(await readFile(new URL('../languages/'+code+'.json',import.meta.url)));
    for(const key of ['Driving practice','Racing game','Drive','Course','Car','Start race','Difficulty','Controls'])assert.ok(pack[key]);
    for(const v of Object.values(pack))assert.doesNotMatch(v,/[<>&"]/);
  }
});
