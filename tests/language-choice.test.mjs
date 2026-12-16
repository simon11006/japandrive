import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseLanguage} from '../i18n.mjs';

test('first visit uses local time zone, with locale fallback', () => {
  assert.equal(chooseLanguage(null,null,'Asia/Seoul','en-US'),'ko');
  for(const zone of ['Asia/Tokyo','Pacific/Auckland','Australia/Sydney','UTC']){
    assert.equal(chooseLanguage(null,null,zone,'ko-KR'),'en');
  }
  assert.equal(chooseLanguage(null,null,undefined,'ko-KR'),'ko');
  assert.equal(chooseLanguage(null,null,undefined,'fr-FR'),'en');
});
test('explicit links override saved choice and saved choice overrides zone', () => {
  assert.equal(chooseLanguage('en','ko','Asia/Seoul'),'en');
  assert.equal(chooseLanguage('ko','en','Asia/Tokyo'),'ko');
  assert.equal(chooseLanguage('xx','ko','Asia/Tokyo'),'ko');
  assert.equal(chooseLanguage(null,'en','Asia/Seoul'),'en');
});
