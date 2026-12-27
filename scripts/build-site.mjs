import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir, readdir, cp, rm } from "node:fs/promises";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  renderLanding, renderSection, renderInternational, variants,
  renderRobots,
  renderSitemap,
  normalizeSiteUrl,
  seoHead,
} from "../site-pages.mjs";
import {sections} from "../guide-pages.mjs";
import {renderHome} from "../home.mjs";
const root = fileURLToPath(new URL("../", import.meta.url));
const config = JSON.parse(
  await readFile(join(root, "site.config.json"), "utf8"),
);
// Until the owner chooses a domain, use the real Pages URL only on Pages.
const pagesBase=process.env.GITHUB_REPOSITORY==="simon11006/japandrive"
  ? "https://simon11006.github.io/japandrive/" : "";
const siteUrl = normalizeSiteUrl(process.env.SITE_URL || config.siteUrl || pagesBase);
const verification =
  process.env.GOOGLE_SITE_VERIFICATION ||
  config.searchConsoleVerification ||
  "";
const preview = Boolean((process.env.CONTEXT && process.env.CONTEXT !== "production") ||
  (process.env.CF_PAGES && process.env.CF_PAGES_BRANCH !== "main"));
const atRoot=siteUrl && new URL(siteUrl).pathname==='/';
const publisher=process.env.ADSENSE_CLIENT||'';
if(publisher&&!/^ca-pub-[0-9]{16}$/.test(publisher)) throw Error('Invalid AdSense client');
const tags=[['naver-site-verification',process.env.NAVER_SITE_VERIFICATION],
  ['msvalidate.01',process.env.BING_SITE_VERIFICATION],['google-adsense-account',atRoot&&publisher]]
  .filter(([,token])=>token && !preview).map(([name,token])=>{
    if(!/^[A-Za-z0-9_.=-]+$/.test(token))throw Error('Invalid '+name);
    return '<meta name="'+name+'" content="'+token+'">';
  }).join('\n');
function finalize(html,path){
  // Static Pages cannot issue HTTP redirects during a domain migration.
  if(!preview && !pagesOnly && pagesBase && siteUrl && !process.env.CF_PAGES && pagesBase!==siteUrl && !siteUrl.startsWith(pagesBase)){
    const dest=new URL(path,siteUrl).href;
    const redirect='<script>if(location.hostname==="simon11006.github.io" && location.pathname.startsWith("/japandrive/"))location.replace('+JSON.stringify(dest)+'+location.search+location.hash)</script><noscript><meta http-equiv="refresh" content="0;url='+dest+'"></noscript>';
    html=html.replace('<head>','<head>'+redirect);
  } else if(!pagesOnly&&!preview)html=html.replace('</head>','<script>if(location.pathname.endsWith("/index.html"))location.replace(location.origin+location.pathname.slice(0,-10)+location.search+location.hash)</script></head>');
  return html.replace('</head>',tags+'</head>');
}
const courses = JSON.parse(
  await readFile(join(root, "data/driving-courses.json"), "utf8"),
).courses;
const pagesOnly = process.argv.includes("--pages-only");
const out = pagesOnly ? root : join(root, "_site");
if (!pagesOnly) {
  // Only the fixed build directory can be removed. Never accept a user path.
  if (resolve(out) !== resolve(root, "_site")) throw Error("Unsafe build path");
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const name = entry.name;
    const assetDir = ["languages","data", "vendor", "references", "screenshots"].includes(
      name,
    );
    const runtime =
      !entry.isDirectory() &&
      (/\.(?:html|css|js|mjs|svg)$/.test(name) || name === "manifest.json") &&
      !["server.mjs", "site-pages.mjs","guide-pages.mjs"].includes(name);
    if (!assetDir && !runtime) continue;
    await cp(join(root, name), join(out, name), {
      recursive: true,
      filter: (path) =>
        !/[\\/]data[\\/](?:course-sources|service-cache)(?:[\\/]|$)/.test(path),
    });
  }
  let game = await readFile(join(out, "index.html"), "utf8");
  game = game.replace('</head>','<meta name="static-game" content="true"></head>');
  game = game.replace('<!-- home-content -->',()=>renderHome('ko',ko=>ko));
  // A cached parent module otherwise keeps requesting stale dependencies.
  // Resolve all local modules to the same build, including on Pages subpaths.
  const modules = (await readdir(out)).filter(name => /\.m?js$/.test(name)).sort();
  const hash = createHash("sha256");
  const contents = await Promise.all(modules.map(name => readFile(join(out,name))));
  modules.forEach((name,i) => hash.update(name).update(contents[i]));
  for(const name of (await readdir(join(out,"languages"))).sort()) hash.update(await readFile(join(out,"languages",name)));
  const revision = hash.digest("hex").slice(0,12);
  const imports = Object.fromEntries(modules.map(name => ["./"+name, "./"+name+"?v="+revision]));
  const entry = '<script type="module" src="game.js"></script>';
  if (!game.includes(entry)) throw Error("Missing game entry point");
  game = game.replace(entry,
    '<script type="importmap">'+JSON.stringify({imports})+'</script>\n'+
    '<script type="module" src="game.js?v='+revision+'"></script>');
  if (siteUrl) {
    const meta = seoHead({
      lang: "ko",
      title: "KEEP LEFT · 운전 연습과 레이싱 게임",
      description: "일본·호주·뉴질랜드에서 좌측통행과 주차를 연습하고, 에이펙스 스프린트에서 레이싱을 즐기세요.",
      siteUrl,
      verification,
      preview,
      path: "",
    })
      .replace(/<link rel="alternate"[^>]*>/g, "")
      .replace(/<meta name="description"[^>]*>/, "");
    game = game.replace("</head>", meta + "\n</head>");
  } else if (preview)
    game = game.replace(
      "</head>",
      '<meta name="robots" content="noindex,follow">\n</head>',
    );
  if(process.env.CF_PAGES) game=game.replace('</head>','<meta name="region-endpoint" content="region"></head>');
  await writeFile(join(out, "index.html"), finalize(game,''));
  await writeFile(join(out,'404.html'),'<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>404 | KEEP LEFT</title><h1>404</h1><a href="'+(siteUrl||'/')+'">KEEP LEFT →</a>');
  if(atRoot&&!preview){
    await writeFile(join(out,'_redirects'),'/japandrive / 301\n/japandrive/ / 301\n/japandrive/* /:splat 301\n');
    if(publisher)await writeFile(join(out,'ads.txt'),'google.com, '+publisher.slice(3)+', DIRECT, f08c47fec0942fa0\n');
  }
  await writeFile(join(out, ".nojekyll"), "");
}
for (const lang of variants("")) {
  const options={lang,courses,siteUrl,verification,preview,contactEmail:config.contactEmail};
  const pack=["ko","en"].includes(lang)?null:JSON.parse(await readFile(join(root,"languages",lang+".json"),"utf8"));
  for(const section of sections){
    if(!variants(section).includes(lang))continue;
    const path=lang+'/'+section;
    await mkdir(join(out,path),{recursive:true});
    const html=section?renderSection({...options,pack},section):pack?renderInternational(options,pack):renderLanding(options);
    await writeFile(join(out,path,'index.html'),finalize(html,path));
  }
}
const daum=process.env.DAUM_VERIFICATION||'';
if(daum&&!/^#DaumWebMasterTool:[^\r\n]+$/.test(daum))throw Error('Only the public Daum verification line is accepted');
await writeFile(join(out, "robots.txt"), renderRobots(siteUrl, preview)+(atRoot&&!preview&&daum?daum+'\n':''));
const sitemap = renderSitemap(siteUrl);
if (sitemap && !preview) await writeFile(join(out, "sitemap.xml"), sitemap);
else await rm(join(out, "sitemap.xml"), { force: true });
console.log(
  `Built ${courses.length} courses + 12 language introductions. ${siteUrl ? "Canonical host: " + siteUrl : "Official URL unset: canonical/hreflang/sitemap activation deferred."}`,
);
