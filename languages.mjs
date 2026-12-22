export const languages = {
  en:'🇬🇧 English', ko:'🇰🇷 한국어', ja:'🇯🇵 日本語', zh:'🇨🇳 简体中文',
  es:'🇪🇸 Español', fr:'🇫🇷 Français', pt:'🇧🇷 Português', ru:'🇷🇺 Русский',
  hi:'🇮🇳 हिन्दी', bn:'🇧🇩 বাংলা', id:'🇮🇩 Bahasa Indonesia', ar:'🇸🇦 العربية'
};
const regions = {
  ko:'KR', ja:'JP', zh:'CN', id:'ID', bn:'BD', pt:'BR PT AO MZ CV',
  es:'ES MX AR CL CO PE CU EC UY PY DO CR GT HN NI SV VE PA BO PR',
  fr:'FR MC GP MQ GF RE', ru:'RU',
  ar:'SA EG JO SY IQ KW QA BH OM YE LY PS SD',
  'en fr':'CA CM', 'fr ar':'MA DZ TN LB', 'en ar':'AE', 'en zh':'SG HK',
  'hi bn en':'IN'
};
const zones={
  KR:'Asia/Seoul ROK',JP:'Asia/Tokyo Japan', CN:'Asia/Shanghai Asia/Chongqing PRC',
  IN:'Asia/Calcutta Asia/Kolkata',BD:'Asia/Dhaka Asia/Dacca',ID:'Asia/Jakarta Asia/Pontianak Asia/Jayapura Asia/Makassar',
  ES:'Europe/Madrid Atlantic/Canary Africa/Ceuta',PT:'Europe/Lisbon Atlantic/Madeira Atlantic/Azores',
  BR:'America/Sao_Paulo America/Manaus America/Bahia America/Recife America/Belem America/Fortaleza America/Cuiaba America/Campo_Grande America/Maceio America/Araguaina America/Porto_Velho America/Rio_Branco America/Boa_Vista America/Santarem',
  MX:'America/Mexico_City America/Monterrey America/Tijuana America/Cancun America/Mazatlan America/Hermosillo',
  AR:'America/Buenos_Aires America/Cordoba America/Mendoza America/Jujuy America/Catamarca',
  CO:'America/Bogota',CL:'America/Santiago',PE:'America/Lima',VE:'America/Caracas',EC:'America/Guayaquil',
  UY:'America/Montevideo',BO:'America/La_Paz',CU:'America/Havana',DO:'America/Santo_Domingo',
  FR:'Europe/Paris',RU:'Europe/Moscow Europe/Kaliningrad Europe/Samara Asia/Novosibirsk Asia/Yekaterinburg Asia/Vladivostok Asia/Irkutsk Asia/Omsk Asia/Krasnoyarsk Asia/Yakutsk Asia/Kamchatka',
  EG:'Africa/Cairo',SA:'Asia/Riyadh',QA:'Asia/Qatar',IQ:'Asia/Baghdad',AE:'Asia/Dubai',MA:'Africa/Casablanca',
  CA:'America/Toronto America/Montreal America/Vancouver America/Edmonton America/Winnipeg',SG:'Asia/Singapore'
};
const byZone = new Map(Object.entries(zones).flatMap(([country,list])=>list.split(' ').map(z=>[z,country])));
export function chooseLanguage(requested, preference, zone, locale='', country='') {
  for(const key of [requested,preference]) if(Object.hasOwn(languages,key)) return key;
  const browser=locale.split('-')[0].toLowerCase();
  const region=country || byZone.get(zone) || (zone?.startsWith('America/Argentina/')?'AR':'');
  if(!region && !zone) return Object.hasOwn(languages,browser)?browser:'en';
  const candidates=Object.entries(regions).find(([,list])=>list.split(' ').includes(region))?.[0].split(' ');
  if(candidates?.length===1) return candidates[0];
  return candidates?.includes(browser)?browser:'en';
}

export async function detectCountry(){
  if(!globalThis.document?.querySelector('meta[name="region-endpoint"]')) return '';
  try {
    const response=await fetch('./region',{signal:AbortSignal.timeout(1200),cache:'no-store'});
    return (await response.json()).country;
  } catch {return '';}
}

export function installLanguagePicker(current,selectLanguage,auto,label){
  for(const host of document.querySelectorAll('.lang-switch')){
    const picker=document.createElement('select');
    picker.setAttribute('aria-label',label);
    for(const [code,label] of Object.entries(languages)){
      const option=new Option(label,code,false,current===code);
      option.lang=code;
      picker.add(option);
    }
    picker.add(new Option('◎ '+auto,'auto'));
    for(const event of ['keydown','keyup','click','pointerdown']) picker.addEventListener(event,e=>e.stopPropagation());
    picker.onchange=()=>selectLanguage(picker.value);
    host.replaceChildren(picker);
  }
}
