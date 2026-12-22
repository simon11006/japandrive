// Run after a production build, or pass a deployed base URL as the first argument.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {languages} from '../languages.mjs';

const live=process.argv[2];
async function read(path){
  if(!live)return readFile(new URL('../_site/'+path,import.meta.url),'utf8');
  const res=await fetch(new URL(path,live),{redirect:'manual',signal:AbortSignal.timeout(20000)});
  assert.equal(res.status,200,res.url);
  return res.text();
}
const sitemap=await read('sitemap.xml');
const urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
const base=live||urls[0];
const unique=new Set(urls);
assert.equal(unique.size,urls.length);
assert.equal(unique.size,177);
const titles=new Set(),descriptions=new Set(),queue=[...urls],linked=new Set();
async function audit(){
  while(queue.length){
    const url=queue.shift();
    assert.ok(url.startsWith(base)&&url.endsWith('/')&&!/[?#]/.test(url),url);
    const path=url.slice(base.length);
    const html=await read(path+(live?'':'index.html'));
    assert.doesNotMatch(html,/noindex|>undefined<|href="undefined/i,url);
    assert.deepEqual([...html.matchAll(/rel="canonical" href="([^"]+)"/g)].map(m=>m[1]),[url]);
    const title=html.match(/<title>([^<]+)<\/title>/)?.[1];
    const desc=html.match(/<meta name="description" content="([^"]+)"/)?.[1];
    assert.ok(title&&!titles.has(title),url+' duplicate or missing title '+title);
    assert.ok(desc&&!descriptions.has(desc),url+' duplicate or missing description '+desc);
    titles.add(title);descriptions.add(desc);
    const section=path.slice(3);
    const expected=path?[...(/^(guide|privacy|terms|contact)\/$/.test(section)?['ko','en']:Object.keys(languages)),'x-default']:[];
    const alternates=[...html.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)];
    assert.deepEqual(alternates.map(m=>m[1]).sort(),expected.sort(),url);
    for(const [,code,to] of alternates){
      assert.equal(to,base+(code==='x-default'?'en':code)+'/'+section);
      assert.ok(unique.has(to),to);
    }
    if(path&&!section){
      assert.equal(new Set([...html.matchAll(/&amp;course=([\w-]+)/g)].map(m=>m[1])).size,19,url);
      assert.equal(JSON.parse(html.match(/application\/ld\+json">([^<]+)</)[1])['@type'],'VideoGame');
    }
    for(const [,href] of html.matchAll(/<a\b[^>]* href="([^"]+)"/g)){
      const target=new URL(href,url);
      if(!target.href.startsWith(base)||!target.pathname.endsWith('/'))continue;
      const clean=target.origin+target.pathname;
      assert.ok(unique.has(clean),url+' → '+clean);
      linked.add(clean);
    }
  }
}
await Promise.all(Array.from({length:4},audit));
for(const url of urls)assert.ok(linked.has(url),'Missing incoming link '+url);
console.log('Verified',urls.length,'pages, unique titles and descriptions, canonical URLs, alternate languages and internal links at',base);
