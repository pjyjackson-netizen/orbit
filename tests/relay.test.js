const go=async(st='Review',id='001')=>{const w=WS('W'+Math.random(),[id]),f=w.c.get('Projects').c.get('P'+id);const j=JSON.parse(f.c.get('project.json').t);j.status=st;j.keep={z:1};j.relay={holder:'Claude',to:'',since:'',note:'旧',trail:[],questions:[],unverified:['手机布局']};f.put('project.json',JSON.stringify(j));const x=await X(w,id);root=w;items=[x];tools=[];x.baseMD=f.c.get('PROJECT.md').t;return{w,x,f}};
const J1=f=>JSON.parse(f.c.get('project.json').t),MDt=f=>f.c.get('PROJECT.md').t;
{const{x,f}=await go();await record(x);clock+=1000;f.put('PROJECT.md','# changed');f.put('orbit-handoff.json',JSON.stringify({by:'Codex'}));await record(x);ok('history: change logged with report author',x.log.events.length===2&&x.log.events[0].lines.some(l=>l.includes('PROJECT.md'))&&x.log.events[0].who?.by==='Codex');
 const n=x.log.events.length;await record(x);ok('history: no change, no event',x.log.events.length===n);f.c.get('.orbit-history.json').t='{"format":"other"}';await fails('history: unknown format kept',()=>record(x));ok('history file untouched',f.c.get('.orbit-history.json').t==='{"format":"other"}')}
{const{x,f}=await go();await verdict(x,true,'好');ok('stage accept = Active',J1(f).status==='Active'&&MDt(f).includes('阶段通过')&&J1(f).keep.z===1)}
{const{x,f}=await go();await verdict(x,true,'',true);ok('accept and finish = Completed',J1(f).status==='Completed')}
{const{x,f}=await go();await verdict(x,false,'按钮重叠');ok('send back = Active + note',J1(f).status==='Active'&&J1(f).relay.note.includes('按钮重叠')&&MDt(f).includes('退回继续'));await fails('second verdict refused',()=>verdict(x,true),/待验收/)}
{const{x,f}=await go();const o=J1(f);o.status='Paused';f.put('project.json',JSON.stringify(o));await fails('outside status change blocks verdict',()=>verdict(x,true));ok('outside edit kept',J1(f).status==='Paused')}
{const{x,f}=await go('Active');await take(x,'Codex','接着做');let r=J1(f).relay;ok('take: holder changed on disk',r.holder==='Codex'&&r.note==='接着做'&&r.trail.at(-1).kind==='take'&&J1(f).contributors.includes('Codex')&&J1(f).keep.z===1);
 await pass(x,'');r=J1(f).relay;ok('clear: nobody holds',r.holder===''&&r.to==='');await pass(x,'Gemini');ok('pass: waiting for Gemini',J1(f).relay.to==='Gemini');
 deskOn=true;draw();const lane=n=>[...document.querySelectorAll('#desk [data-lane]')].find(l=>l.dataset.lane===n);const card=[...document.querySelectorAll('#desk [draggable=true]')][0];ok('desk: draggable card, lanes incl. nobody',!!card&&!!lane('Claude')&&!!lane(''));
 const dt=new DataTransfer();card.dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:dt}));lane('Claude').dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:dt}));await new Promise(r=>setTimeout(r,800));ok('desk: drag changes holder on disk',J1(f).relay.holder==='Claude');}
{const{x,f}=await go('Active'),before=f.c.get('project.json').t,W=()=>new Promise(r=>setTimeout(r,300)),pk=()=>$('packText').textContent,H='上一位中途断了';en=false;
 const a=await packOf(x,'dev'),b=await packOf(x,'dev',true),c=await packOf(x,'web',true);
 ok('cut off: off by default, only adds a section',!a.includes(H)&&b.includes('## '+H)&&b.length>a.length&&b.indexOf(H)<b.indexOf('当前状态')&&b.indexOf(H)>b.indexOf('红线'));
 ok('cut off: web pack asks for files',c.includes('先向用户要最近变动的文件')&&!b.includes('先向用户要'));
 ok('cut off: never in a blind review',await packOf(x,'review')===await packOf(x,'review',true));
 await detail(x,'pack');ok('cut off: box starts empty',!$('broke').checked&&!pk().includes(H));
 $('broke').click();await W();ok('cut off: ticking updates the pack',pk().includes(H)&&!$('copyPack').disabled);
 document.querySelector('[data-kind=web]').click();await W();ok('cut off: kept when switching kind',$('broke').checked&&pk().includes(H));
 document.querySelector('[data-kind=review]').click();await W();ok('cut off: no box in blind review',!$('broke')&&!pk().includes(H));
 document.querySelector('[data-kind=dev]').click();await W();$('broke').click();$('broke').click();$('broke').click();await W();ok('cut off: quick clicks end in the right state',!$('broke').checked&&!pk().includes(H));
 ok('cut off: nothing written to the project',f.c.get('project.json').t===before);$('modal').close()}
say(out.join('\n'));
