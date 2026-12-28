
// Everything an English user sees or copies must be free of Chinese, and vice versa.
const zh=/[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/;Date.now=RN;root=null;
for(const lang of [true,false]){
 en=lang;sample();draw();const L=lang?'en':'zh',x=items[0],R={id:'r1',q:'Q?',context:true,answers:[{by:'Codex',text:'a',at:new Date().toISOString(),file:'r1-abc.md',sealed:true,label:'A'}]};
 x.md='# DRAM Lab';const report=reportBlock({by:'Codex',done:['a'],verified:['b'],unverified:['c'],pitfalls:['d'],questions:['e'],next:'f',to:'Claude',sig:'s'});
 const texts={dev:await packOf(x,'dev'),review:await packOf(x,'review'),web:await packOf(x,'web'),devCut:await packOf(x,'dev',true),webCut:await packOf(x,'web',true),closeout:closeout(x),question:duelPrompt(x,R),sealed:dropPrompt(x,R),judge:judgePrompt(x,R),report,demo:JSON.stringify([items.map(v=>v.p),tools,items[2].inbox])};
 for(const k in texts){const hit=texts[k].match(/.{0,12}[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef].{0,12}/);if(lang)ok('en '+k,!hit,hit?.[0]);else ok('zh '+k,zh.test(texts[k]))}
 ok(L+' sealed prompt overrides read-only rule',!/Answer only\. Do not change files\.|只回答，不改文件/.test(texts.sealed));
 const m=texts.closeout.match(/```json\n([\s\S]*)\n```/);ok(L+' closing sample is valid JSON',JSON.parse(m[1]).orbit==='handoff-1');
 x.p.guardrails=['G1'];ok(L+' guardrails reach the pack',(await packOf(x,'dev')).includes('**G1**'))
}
// Sweep every view of the demo in English, including placeholders and tooltips.
en=true;sample();const found=new Map(),Z=n=>new Promise(r=>setTimeout(r,n||150));
const sweep=n=>{const add=(s,w)=>{if(/[\u4e00-\u9fff]/.test(s)&&s.trim()!=='简中')found.set(s.trim().slice(0,40),n+' '+w)};const w=document.createTreeWalker(document.body,4);while(w.nextNode()){const p=w.currentNode.parentElement;if(!p.closest('script,style')&&p.getClientRects().length)add(w.currentNode.data,'text')}for(const e of document.querySelectorAll('[placeholder],[title],[aria-label],[alt]'))if(e.getClientRects().length)for(const a of ['placeholder','title','aria-label','alt'])if(e.hasAttribute(a))add(e.getAttribute(a),a)};
for(const [n,f] of [['grid',()=>{stars=feed=deskOn=false}],['activity',()=>{feed=true}],['desk',()=>{feed=false;deskOn=true}],['universe',()=>{deskOn=false;stars=true}],['shelf',()=>{stars=false;area='Shared'}]]){f();draw();await Z();sweep(n)}
await detail(items[0]);ok('Compare is the last tab',[...document.querySelectorAll('#modal [data-tab]')].map(b=>b.dataset.tab).join()==='relay,back,pack,works,files,log,duel');$('modal').close();
area='';draw();for(const x of items.slice(0,3)){await detail(x);const n=document.querySelectorAll('#modal [role=tab]').length;for(let i=0;i<n;i++){document.querySelectorAll('#modal [role=tab]')[i].click();await Z(250);sweep('project tab '+i)}$('modal').close()}
editor();await Z();sweep('new project');$('modal').close();settings();await Z();sweep('settings');$('prefs').close();$('help').click();await Z();sweep('help');$('modal').close();
ok('English demo has no Chinese left',!found.size,[...found].slice(0,12).map(v=>v.join(' @')).join(' | '));
ok('policy blocks connections',/connect-src/.test(document.querySelector('meta[http-equiv]').content));
ok('no vendor-specific script named',!closeout(items[0]).includes('codex-quota'));
say(out.join('\n'));
