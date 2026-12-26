// First-run tour: offered once, never in the way, changes nothing.
Date.now=RN;const Z=n=>new Promise(r=>setTimeout(r,n)),errs=[];addEventListener('error',e=>errs.push(e.message));addEventListener('unhandledrejection',e=>errs.push(String(e.reason)));
const click=async id=>{$(id).click();await Z(250)},reset=()=>{$('tourAsk')?.remove();delete localStorage.orbitAppTour;root=null;savedDir=null;lastFolder=''};
reset();sample();draw();const before=JSON.stringify(items.map(x=>x.p));
offerTour();ok('offered on first visit, page stays usable',!!$('tourAsk')&&!$('modal').open&&!document.querySelector('dialog[open]'));
offerTour();ok('offered only once at a time',document.querySelectorAll('#tourAsk').length===1);
$('lang').click();await Z(50);ok('follows a language switch',en&&/New to Orbit/.test($('tourAsk')?.textContent));$('lang').click();await Z(50);
await click('tourNo');offerTour();ok('skip is remembered',!$('tourAsk')&&!!localStorage.orbitAppTour);
reset();lastFolder='Desk';offerTour();ok('returning users are not asked',!$('tourAsk'));
reset();root=WS('Desk');offerTour();ok('connected users are not asked',!$('tourAsk'));
for(const lang of [false,true]){
 const L=lang?'en ':'zh ';reset();en=lang;sample();draw();offerTour();await click('tourYes');const n=+$('tour').querySelector('small').textContent.split('/')[1];ok(L+'seven steps',n===7);
 for(let i=1;i<=n;i++){
  const ring=$('tour').querySelector('.tourRing').getBoundingClientRect(),c=$('tour').querySelector('.tourCard').getBoundingClientRect();
  ok(L+'step '+i+' points at something',ring.width>20&&ring.height>10,Math.round(ring.width)+'x'+Math.round(ring.height));
  ok(L+'step '+i+' card is on screen',c.left>=0&&c.top>=0&&c.right<=innerWidth&&c.bottom<=innerHeight);
  if(lang)ok('en step '+i+' has no Chinese',!/[\u4e00-\u9fff]/.test($('tour').textContent));
  if(i<n)await click('tourNext')
 }
 await click('tourBack');ok(L+'back works',$('tour').querySelector('small').textContent.startsWith('6'));
 await click('tourSkip');ok(L+'skip restores the page',!$('tour')&&!$('modal').open&&!deskOn&&!$('grid').hidden)
}
en=false;sample();draw();ok('demo data unchanged',JSON.stringify(items.map(x=>x.p.name+x.p.status+(x.p.relay?.holder||'')))===JSON.stringify(JSON.parse(before).map(p=>p.name+p.status+(p.relay?.holder||''))));
await tour();await Z(200);$('tour').dispatchEvent(new Event('cancel',{cancelable:true}));await Z(100);ok('Esc leaves',!$('tour')&&!$('modal').open);
tour();tour();await Z(500);ok('starting twice shows one tour',document.querySelectorAll('#tour').length===1);$('tourSkip')?.click();await Z(100);
let asked=0;window.showDirectoryPicker=async()=>{asked++;throw new DOMException('x','AbortError')};await tour();for(let i=0;i<6;i++)await click('tourNext');await click('tourNext');ok('last button opens the folder picker',asked===1&&!$('tour'));
$('help').click();await Z(50);[...document.querySelectorAll('#modal button')].find(b=>b.textContent==='新手引导').click();await Z(300);ok('can be replayed from help',!!$('tour'));$('tourSkip').click();await Z(100);
// With a real workspace: read only.
const w=WS('Desk');await scan(w);const raw=()=>w.c.get('Projects').c.get('P001').c.get('project.json').t+w.c.get('Projects').c.get('P001').c.get('PROJECT.md').t,r0=raw();await tour();for(let i=0;i<6;i++)await click('tourNext');ok('real workspace: ends on New project',$('tourNext').textContent==='完成');await click('tourNext');ok('real workspace: project files unchanged',raw()===r0&&root===w);
const empty=new MD('E');await scan(empty);await tour();ok('empty workspace: project steps left out',$('tour').querySelector('small').textContent.endsWith('/ 3'));$('tourSkip').click();
ok('no errors',!errs.length,errs[0]||'');reset();say(out.join('\n'));
