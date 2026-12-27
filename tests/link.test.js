// Linking a project that stays in its own folder.
Date.now=RN;const Z=n=>new Promise(r=>setTimeout(r,n)),w=WS('Desk');await scan(w);
const setBase=v=>{localStorage.orbitAppBasePath=v};setBase('');
const open=()=>{editor();document.querySelector('[data-how="link"]').click()};
const type=v=>{$('linkPath').value=v;$('linkPath').oninput()};
const save=async()=>{$('source').value='Claude';$('labels').value='app';$('form').requestSubmit();await Z(400);return $('modal').open?$('err').textContent:''};
editor();ok('normal project hides the path',$('linkBox').hidden&&!$('linkPath').required);
open();ok('link mode asks for a path',!$('linkBox').hidden&&$('linkPath').required&&$('zone').value==='Projects');
type('"D:\\work\\my-app\\"');ok('name comes from the folder',$('nm').value==='my-app',$('nm').value);
$('nm').value='My App';type('D:\\work\\other');ok('typed name is kept',$('nm').value==='My App');
for(const bad of ['my-app','..\\x','D:','D:\\a|b']){type(bad);ok('refused: '+bad,!!(await save())&&items.length===1)}
type('"D:\\work\\my-app\\"');ok('saved',await save()===''&&items.length===2,$('err')?.textContent);
const x=items.find(v=>v.p.link),d=w.c.get('Projects').c.get('My App');
ok('quotes and last slash removed',x.p.link==='D:\\work\\my-app',x.p.link);
ok('only Orbit records are created',[...d.c.keys()].sort().join()==='.orbit-history.json,PROJECT.md,project.json',[...d.c.keys()].join());
await scan(w);const y=items.find(v=>v.p.link);ok('survives a reload',y?.p.link==='D:\\work\\my-app');
open();type('d:/WORK/my-app/');$('nm').value='Again';ok('same folder twice is refused',!!(await save())&&items.length===2);$('modal').close();
setBase('C:\\Desk');open();type('C:\\Desk\\Projects\\P001');$('nm').value='Inside';ok('folder already in Orbit is refused',!!(await save())&&items.length===2);$('modal').close();
for(const lang of [true,false]){
 en=lang;const L=lang?'en ':'zh ',flat=s=>s.replace(/\s+/g,' ');
 setBase('');let s=await packOf(y,'dev');
 ok(L+'no base: code path given',s.includes('D:\\work\\my-app'));
 ok(L+'no base: AI is told to reply, not to write a file',!s.includes(DROP)&&/one code block|一个代码块/.test(s));
 ok(L+'no base: no unreachable Orbit path',!s.includes('Projects/My App'));
 ok(L+'no base: question asks for a reply',!dropPrompt(y,{id:'r1',q:'Q',context:true,answers:[]}).includes(DROPS));
 ok(L+'no base: usage file is not mentioned',!s.includes('ai-quota'));
 setBase('C:\\Desk');s=await packOf(y,'dev');
 ok(L+'base: usage file has its full path',s.includes('C:\\Desk\\Shared\\ai-quota.json'));
 ok(L+'base: report goes to the Orbit folder',s.includes('C:\\Desk\\Projects\\My App\\'+DROP));
 ok(L+'base: both places named',s.includes('D:\\work\\my-app')&&/Orbit record folder|Orbit 记录文件夹/.test(s));
 for(const k of ['web','review']){const t=await packOf(y,k);ok(L+k+': says files are missing, keeps the path private',!t.includes('D:\\work')&&/another folder|另一个文件夹/.test(t))}
 const n=await packOf(items.find(v=>!v.p.link),'dev');ok(L+'normal project unchanged',!/record folder|记录文件夹/.test(n)&&n.includes(DROP));
}
for(const lang of [true,false]){en=lang;const h=quotaHtml();ok((lang?'en':'zh')+' limits: no waiting for tools the user does not have',!/等待本机|Waiting for/.test(h)&&/Orbit cannot look up|Orbit 自己查不到/.test(h)&&/quotaHow" open/.test(h)&&/Codex.*Claude Code.*Antigravity/.test(h))}
quotaFile={Claude:{at:new Date().toISOString(),via:'tool',windows:[{name:'5h',used:40,resetsAt:new Date(RN()+36e5).toISOString()}]}};ok('limits: how-to folds away once there is a reading',/60%/.test(quotaHtml())&&!/quotaHow" open/.test(quotaHtml()));quotaFile={};
{const h=quotaHtml();ok('limits: says how often the helper runs, no dead link',/--watch/.test(h)&&/--revoke/.test(h)&&(REPO?h.includes('href="'+REPO+'/blob/main/tools/usage.py"'):!/href=/.test(h)))}
for(const l of [true,false]){en=l;const h=quotaHtml();ok((l?'en':'zh')+' limits: download link and the command to type',(!REPO||/href="https:\/\/[\w-]+\.github\.io\/[\w.-]+\/tools\/usage\.py"/.test(h))&&h.includes('python usage.py --lang '+(l?'en':'zh'))&&/cannot run programs|不能替您运行/.test(h))}
{const C=(h,a,b)=>({Codex:{at:new Date(RN()-h*36e5).toISOString(),via:'codex',windows:[{name:'5 hours',used:2,resetsAt:new Date(RN()+a*36e5).toISOString()},{name:'Weekly',used:32,resetsAt:new Date(RN()+b*36e5).toISOString()}]}}),card=()=>quotaHtml().split('<section').find(v=>/data-limit="Codex"/.test(v));
 en=false;quotaFile=C(7,-2,140);ok('limits: old reading shows the last figure',/<strong>上次剩 68%/.test(card())&&/用一次 Codex 后会更新/.test(card())&&!/>未知</.test(card()));ok('limits: old reading still raises no alert',leftOf(quotaOf('Codex'))===null);
 en=true;ok('limits: old reading, English',/<strong>Last 68%/.test(card())&&/next use Codex/.test(card()));
 quotaFile=C(200,-190,-20);ok('limits: unknown once every window has reset',/<strong>Unknown/.test(card()));
 quotaFile=C(1,3,140);ok('limits: fresh reading unchanged',/<strong>68% left/.test(card())&&!/next use Codex/.test(card()));quotaFile={};en=false}
{const H=36e5,now=new Date(2026,11,30,12).getTime(),wk=(used,left)=>({name:'Weekly',used,resetsAt:now+left*H}),five=(used,left)=>({name:'5 小时',used,resetsAt:now+left*H});en=false;
 ok('pace: weekly names the day',paceText(wk(60,96),now,now)==='按平均速度，大约周五会用完，撑不到重置');
 ok('pace: five hours names the time',/今天 13:20 会用完/.test(paceText(five(60,3),now,now)));
 ok('pace: quiet when it lasts',!paceText(wk(40,96),now,now)&&!paceText(five(38,3),now,now)&&!paceText(wk(43.5,96),now,now));
 ok('pace: quiet early in a window',!paceText(wk(30,150),now,now)&&!paceText(five(50,4.5),now,now));
 ok('pace: quiet without enough data',!paceText({name:'Monthly',used:90,resetsAt:now+H},now,now)&&!paceText({name:'Weekly',used:90,resetsAt:0},now,now)&&!paceText(wk(0,96),now,now)&&!paceText(wk(100,96),now,now)&&!paceText(wk(90,200),now,now));
 ok('pace: counts from the reading, not from now',/可能已经用完/.test(paceText(five(80,2),now-H,now)));
 en=true;ok('pace: English',/around Friday, before the reset/.test(paceText(wk(60,96),now,now)));en=false;
 const Q=h=>({Claude:{at:new Date(RN()-h*H).toISOString(),via:'usage',windows:[{name:'每周',used:70,resetsAt:new Date(RN()+96*H).toISOString()}]}});
 quotaFile=Q(0);ok('pace: shown on the card',/class="pace"/.test(quotaHtml()));quotaFile=Q(7);ok('pace: not shown for old readings',!/class="pace"/.test(quotaHtml()));quotaFile={}}
// File written by tools/usage.py.
const at=m=>new Date(RN()-m*6e4).toISOString(),put=(n,v)=>w.c.get('Shared').put(n,typeof v==='string'?v:JSON.stringify(v)),L1=o=>({format:'quota-1',by:'orbit-usage',ai:o}),W=(u,m,via)=>({at:at(m),via,windows:[{name:'Weekly',used:u}]});
if(!w.c.get('Shared'))w.c.set('Shared',new MD('Shared'));
put('ai-quota.json',{format:'quota-1',ai:{codex:W(10,60,'tool'),Claude:W(10,1,'tool')}});put('ai-quota-local.json',L1({Codex:W(55,5,'codex'),Claude:W(90,30,'usage'),Antigravity:W(20,5,'agy'),Bad:{at:'x'}}));await loadQuotaFile();
ok('helper file: newest reading wins',leftOf(quotaOf('Codex'))===45&&leftOf(quotaOf('Claude'))===90&&leftOf(quotaOf('Antigravity'))===80&&!quotaFile.Bad);
en=true;ok('window names follow the language',/Weekly/.test(quotaHtml())&&!/每周/.test(quotaHtml()));en=false;ok('window names follow the language zh',/每周/.test(quotaHtml()));
put('ai-quota-local.json','{broken');await loadQuotaFile();ok('damaged helper file: others still work',leftOf(quotaOf('Claude'))===90&&/额度工具/.test(quotaNote));
w.c.get('Shared').c.delete('ai-quota.json');w.c.get('Shared').c.delete('ai-quota-local.json');await loadQuotaFile();
en=false;draw();ok('card shows the link',$('grid').textContent.includes('🔗 链接'));
await detail(y);ok('details show the path',document.querySelector('.linkRow code')?.textContent==='D:\\work\\my-app');$('modal').close();
await take(y,'Codex','');await scan(w);const z=items.find(v=>v.p.link);ok('baton works and keeps the link',relayOf(z.p).holder==='Codex'&&z.p.link==='D:\\work\\my-app');
editor(z);ok('path can be edited later',!$('linkBox').hidden&&$('linkPath').value==='D:\\work\\my-app');$('linkPath').value='E:\\moved';ok('edit saves',await save()===''&&z.p.link==='E:\\moved',z.p.link);
z.p.link='<img src=x onerror="window.PWN=1">';draw();await detail(z);await Z(200);ok('odd path is shown as text',!window.PWN&&!document.querySelector('.linkRow img'));$('modal').close();
localStorage.removeItem('orbitAppBasePath');say(out.join('\n'));
