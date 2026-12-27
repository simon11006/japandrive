import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  renderLanding,
  renderSitemap,
  renderRobots,
  normalizeSiteUrl,
} from "../site-pages.mjs";
import { createRequestHandler } from "../server.mjs";
import { EventEmitter } from "node:events";
const courses = JSON.parse(
  await readFile(
    new URL("../data/driving-courses.json", import.meta.url),
    "utf8",
  ),
).courses;
test("both introductions contain crawlable real course copy and language-specific play links", () => {
  for (const lang of ["ko", "en"]) {
    const html = renderLanding({ lang, courses });
    assert.ok(html.startsWith(`<!doctype html><html lang="${lang}"`));
    assert.equal(
      (html.match(/class="road-card"/g) || []).length,
      courses.length,
    );
    assert.ok(html.includes(`../?lang=${lang}`));
    assert.ok(html.includes('href="../ko/"'));
    assert.ok(html.includes('href="../en/"'));
    assert.ok(!html.includes('rel="canonical"'));
    assert.ok(!html.includes("hreflang="));
    assert.ok(!html.includes("example.com"));
    const schema = JSON.parse(html.match(/application\/ld\+json">([^<]+)</)[1]);
    assert.equal(schema["@type"], "VideoGame");
    assert.equal(schema.isAccessibleForFree, true);
    assert.ok(!schema.aggregateRating);
    if (lang === "en")
      assert.ok(
        !/[가-힣]/.test(html.replaceAll("한국어", "")),
        html.match(/[가-힣][^<]*/g)?.join("\n"),
      );
  }
});
test("one official base activates reciprocal hreflang, canonical and absolute sitemap on either hosting layout", () => {
  for (const siteUrl of [
    "https://drive.example/",
    "https://owner.github.io/drive/",
  ]) {
    const html = renderLanding({
      lang: "ko",
      courses,
      siteUrl,
      verification: "test-token",
    });
    assert.ok(html.includes(`rel="canonical" href="${siteUrl}ko/"`));
    assert.ok(html.includes(`hreflang="en" href="${siteUrl}en/"`));
    assert.ok(html.includes("google-site-verification"));
    const sitemap = renderSitemap(siteUrl);
    assert.ok(sitemap.includes(`<loc>${siteUrl}ko/</loc>`));
    assert.ok(sitemap.includes(`<loc>${siteUrl}en/</loc>`));
    assert.ok(renderRobots(siteUrl).includes(`Sitemap: ${siteUrl}sitemap.xml`));
  }
  assert.equal(renderSitemap(""), null);
  assert.ok(!renderRobots("").includes("Sitemap:"));
  assert.throws(() => normalizeSiteUrl("javascript:alert(1)"));
  assert.throws(() => normalizeSiteUrl("https://user:pass@host/"));
});
test("preview pages cannot be indexed and metadata escapes quotes", () => {
  const html = renderLanding({
    courses,
    preview: true,
    verification: '"><script>bad</script>',
  });
  assert.ok(html.includes("noindex,follow"));
  assert.ok(!html.includes("<script>bad</script>"));
  assert.ok(renderRobots("", true).includes("Disallow: /"));
});
test("local preview serves both introduction directories as HTML", async () => {
  for (const url of ["/ko/", "/en/"]) {
    const result = Object.assign(new EventEmitter(), {
      headersSent: false,
      writeHead(status, headers) {
        this.status = status;
        this.headers = headers;
        this.headersSent = true;
      },
      end(body) {
        this.body = String(body);
      },
    });
    await createRequestHandler()({ method: "GET", url, headers: {} }, result);
    assert.equal(result.status, 200);
    assert.ok(result.headers["Content-Type"].startsWith("text/html"));
    assert.ok(result.body.includes("KEEP LEFT"));
  }
});

test('search pages expose both game modes and the sitemap includes the game',()=>{
  const siteUrl='https://owner.github.io/game/';
  for(const lang of ['ko','en']){
    const html=renderLanding({lang,courses,siteUrl});
    assert.ok(html.includes('href="../?lang='+lang+'&amp;mode=race"'));
    assert.ok(html.includes('APEX SPRINT'));
    assert.ok(html.includes('Driving simulation'));
    assert.ok(html.includes('Racing'));
  }
  assert.ok(renderSitemap(siteUrl).includes('<loc>'+siteUrl+'</loc>'));
});

test('all guides have reciprocal localized links, canonical URLs and playable courses',async()=>{
  const {sections}=await import('../guide-pages.mjs');
  const {renderSection}=await import('../site-pages.mjs');
  const siteUrl='https://owner.github.io/game/';
  const sitemap=renderSitemap(siteUrl);
  assert.equal(new Set(sections).size,18);
  assert.equal(sitemap.match(/<loc>/g).length,217);
  for(const lang of ['ko','en']){
    const ids=[];
    for(const section of sections.slice(1)){
      const html=renderSection({courses,lang,siteUrl},section);
      assert.ok(html.includes('rel="canonical" href="'+siteUrl+lang+'/'+section+'"'));
      for(const l of ['en','ko'])assert.ok(html.includes('hreflang="'+l+'" href="'+siteUrl+l+'/'+section+'"'));
      assert.ok(!html.includes('undefined'));
      ids.push(...Array.from(html.matchAll(/&amp;course=([a-z0-9-]+)/g),m=>m[1]));
    }
    assert.deepEqual(ids.sort(),[...courses.map(c=>c.id),'motobu-first'].sort());
  }
});

test('all twelve introductions link only to published translations and playable routes',async()=>{
  const {variants,renderInternational}=await import('../site-pages.mjs');
  const siteUrl='https://example.org/game/';
  const codes=variants('');
  assert.equal(codes.length,12);
  for(const lang of codes){
    const opts={lang,siteUrl,courses};
    const pack=['ko','en'].includes(lang)?null:JSON.parse(await readFile(new URL('../languages/'+lang+'.json',import.meta.url)));
    const html=pack?renderInternational(opts,pack):renderLanding(opts);
    assert.ok(html.includes('rel="canonical" href="'+siteUrl+lang+'/"'));
    assert.equal(html.match(/<link rel="alternate" hreflang=/g).length,13);
    for(const code of codes)assert.ok(html.includes('hreflang="'+code+'" href="'+siteUrl+code+'/"'));
    assert.ok(html.includes('hreflang="x-default" href="'+siteUrl+'en/"'));
    for(const c of courses)assert.ok(html.includes('?lang='+lang+'&amp;course='+c.id+'"'),lang+' '+c.id);
    assert.doesNotMatch(html,/undefined|world\. kgm|语Name/);
    if(pack){
      for(const [name,fields] of Object.entries({inDistance:['m','turn'],overLimit:['n'],etaTime:['time'],raceStats:['p','b','d']})){
        for(const field of fields)assert.ok(pack[name].includes('{'+field+'}'),lang+' '+name);
      }
    }
  }
});

test('country and city pages keep language, course IDs and language switches in sync', async()=>{
  const {sections}=await import('../guide-pages.mjs');
  const {renderSection,variants}=await import('../site-pages.mjs');
  const siteUrl='https://owner.github.io/game/';
  for(const lang of variants('')){
    const pack=['ko','en'].includes(lang)?null:JSON.parse(await readFile(new URL('../languages/'+lang+'.json',import.meta.url)));
    const seen=[];
    for(const section of sections.filter(s=>/^(japan|australia|new-zealand)\//.test(s))){
      const html=renderSection({lang,courses,pack,siteUrl},section);
      assert.ok(html.includes('<aside hidden data-ad-slot="region-after-courses"></aside>'));
      assert.ok(html.includes('lang="'+lang+'" dir="'+(lang==='ar'?'rtl':'ltr')+'"'));
      assert.ok(html.includes('rel="canonical" href="'+siteUrl+lang+'/'+section+'"'));
      assert.equal(html.match(/rel="alternate" hreflang=/g).length,13);
      for(const other of variants('')){
        assert.ok(html.includes('hreflang="'+other+'" href="'+siteUrl+other+'/'+section+'"'));
        assert.ok(html.includes('/'+other+'/'+section+'" lang="'+other+'"'));
      }
      assert.doesNotMatch(html,/undefined|world\. kgm|语Name|\[object Object\]/);
      if(lang!=='ko')assert.doesNotMatch(html.replaceAll('한국어',''),/[가-힣]/);
      if(section.split('/').length===3){
        assert.ok(html.includes('?lang='+lang+'&amp;course='));
        for(const [,code,id] of html.matchAll(/\?lang=(\w+)&amp;course=([\w-]+)/g)){
          assert.equal(code,lang);
          seen.push(id);
        }
      }
    }
    assert.deepEqual(seen.sort(),courses.map(c=>c.id).sort());
  }
  for(const section of ['privacy/','guide/','terms/','contact/'])assert.deepEqual(variants(section),variants(''));
});

test('all 48 help and policy pages stay in the selected language and offer working actions',async()=>{
  const {variants,renderSection,renderInternational}=await import('../site-pages.mjs');
  const siteUrl='https://owner.github.io/game/';
  const pages=['guide','terms','privacy','contact'];
  for(const lang of variants('')){
    const pack=['ko','en'].includes(lang)?null:JSON.parse(await readFile(new URL('../languages/'+lang+'.json',import.meta.url)));
    const options={courses,lang,siteUrl,pack};
    const intro=pack?renderInternational(options,pack):renderLanding(options);
    assert.doesNotMatch(intro,/\(EN\)<\/a>/);
    for(const slug of pages){
      const html=renderSection(options,slug+'/');
      assert.equal(html.includes('data-ad-slot='),slug==='guide');
      assert.ok(intro.includes('href="'+slug+'/"'));
      assert.ok(html.includes('lang="'+lang+'" dir="'+(lang==='ar'?'rtl':'ltr')+'"'));
      assert.ok(html.includes('rel="canonical" href="'+siteUrl+lang+'/'+slug+'/"'));
      assert.equal(html.match(/rel="alternate" hreflang=/g).length,13);
      for(const code of variants(''))assert.ok(html.includes('hreflang="'+code+'" href="'+siteUrl+code+'/'+slug+'/"'));
      for(const name of pages)assert.ok(html.includes('href="../../'+lang+'/'+name+'/"'));
      assert.doesNotMatch(html,/undefined|mailto:|\[object Object\]/);
      if(lang!=='ko')assert.doesNotMatch(html.replaceAll('한국어',''),/[가-힣]/);
      if(slug==='guide'){
        assert.ok(html.includes('?lang='+lang+'&amp;course=motobu-first'));
        assert.ok(html.includes('?lang='+lang+'&amp;mode=race'));
      }
      if(slug==='privacy')assert.ok(html.includes('Google Firebase')&&html.includes('href="../contact/"'));
      if(slug==='contact')assert.ok(html.includes('https://github.com/simon11006/japandrive/issues/new'));
    }
    const withEmail=renderSection({...options,contactEmail:'help@example.org'},'contact/');
    assert.ok(withEmail.includes('mailto:help@example.org'));
    assert.throws(()=>renderSection({...options,contactEmail:'x"><script>'},'privacy/'));
  }
});

test('game home links every region and race in all locales and keeps advertising dormant',async()=>{
  const {renderHome}=await import('../home.mjs');
  const {variants}=await import('../site-pages.mjs');
  const {sections}=await import('../guide-pages.mjs');
  for (const lang of variants('')) {
    const pack=['ko','en'].includes(lang)?null:JSON.parse(await readFile(new URL('../languages/'+lang+'.json',import.meta.url)));
    const html=renderHome(lang,(ko,en)=>lang==='ko'?ko:!pack?en:en==='3–4 min'?'3–4 '+pack.min:pack[en]);
    assert.ok(!pack||pack['Explore courses']);
    assert.doesNotMatch(html,/undefined|<script|adsbygoogle|doubleclick/);
    if(lang!=='ko')assert.doesNotMatch(html,/[가-힣]/);
    assert.equal(html.match(/<aside hidden data-ad-slot="[\w-]+"><\/aside>/g).length,2);
    for (const region of sections.filter(s=>/^(japan|australia|new-zealand)\//.test(s)))
      assert.ok(html.includes('href="./'+lang+'/'+region+'"'),lang+' '+region);
    for (const id of ['neon','blue','pine','sky'])
      assert.ok(html.includes('href="?lang='+lang+'&amp;mode=race&amp;track='+id+'"'));
    assert.equal(html.match(/class="home-track"/g).length,4);
    assert.equal(html.match(/screenshots\/garage-/g).length,4);
  }
});
