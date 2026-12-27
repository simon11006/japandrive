// Localize the title independently of the 3D engine. The browser evaluates
// this module once even when both the page and game.js import it.
import {installLanguagePicker} from './languages.mjs';
import {LANG, setLanguage, startTranslation, tr} from './i18n.mjs';

const title = document.querySelector('#splash');
const menu = document.querySelector('#title-menu');
let pending;

function remember(event) {
  const choice = event.target.closest('.menu-item,.title-garage button');
  if (!choice) return;
  pending?.removeAttribute('aria-busy');
  pending = choice;
  choice.setAttribute('aria-busy', 'true');
  menu.dataset.pending = choice.id;
  event.stopPropagation();
}

export function activateTitle() {
  title.removeEventListener('click', remember, true);
  delete menu.dataset.pending;
  pending?.removeAttribute('aria-busy');
  if (!title.hidden) pending?.click();
  pending = null;
}

startTranslation();
installLanguagePicker(LANG, setLanguage, tr('자동','Auto'), tr('언어','Language'));
title.addEventListener('click', remember, true);
delete title.dataset.localizing;

const info = document.querySelector('#home-info');
title.addEventListener('scroll', () => {
  document.body.classList.toggle('browsing-info', !title.hidden && title.scrollTop > 48);
}, {passive:true});
// The game and its controls can start before the below-the-fold guide loads.
import('./home.mjs').then(({renderHome})=>{
  info.dir = LANG==='ar'?'rtl':'ltr';
  if (LANG!=='ko'||!info.firstElementChild) info.innerHTML=renderHome(LANG,tr);
  if (location.hash==='#home-info' && !title.hidden) info.scrollIntoView();
});
