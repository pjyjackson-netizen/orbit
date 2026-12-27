const t0=clock,cp=(s,n=s.name)=>{const d=new MD(n);for(const[k,h]of s.c)d.c.set(k,h.kind==='file'?new MF(k,h.t):cp(h));return d};
const dump=d=>{const o=[];const w=(h,p)=>{for(const[k,c]of h.c)c.kind==='file'?o.push(p+k+'='+c.t):w(c,p+k+'/')};w(d,'');return o.sort().join('\n')};
const at=(d,...p)=>p.reduce((h,n)=>h?.c.get(n),d);
// writes an old-format snapshot into the old folder
const oldSnap=async(b,x,time,text,extra={})=>{const L='Orbit/TimeTravel/Projects/'+x.dir+'/',h=await ttHash(text);b.put(L+h+'.txt',text);const files=[{path:'PROJECT.md',hash:h},...(extra.files||[])];const {files:_,...rest}=extra,s=JSON.stringify({format:'orbit-tt1',project:ttId(x),at:time,reason:'scan',version:'1',retention:'tier-072',skipped:0,excluded:0,...rest,files});const n=time+'-'+await ttHash(s)+'.json';b.put(L+n,s);return n};
{// same-name isolation
 db.clear();const b=new MD('LocalBackup'),w1=WS('AI_Workspace'),w2=WS('AI_Workspace'),x1=await X(w1),x2=await X(w2);
 await connectTravel(w1,b,[x1]);const d1=(await globalTT(x1)).dir,s1=dump(d1);await connectTravel(w2,b,[x2]);const d2=(await globalTT(x2)).dir;
 ok('isolation: separate folders',d1!==d2&&x1.wsid!==x2.wsid);clock+=1000;x2.d.put('PROJECT.md','B');await ttAuto(x2);ok('isolation: A untouched by B',dump(d1)===s1&&(await ttList(d1)).length===1&&(await ttList(d2)).length===2);
 const n=(await ttList(d1))[0];d2.put(n,d1.c.get(n).t);await fails('foreign manifest rejected',()=>ttManifest(x2,d2,n),/不属于/);d2.c.delete(n);
 await connectTravel(w1,b,[x1]);ok('reconnect finds own snapshots',(await globalTT(x1)).dir===d1);ok('id file holds only id',/^\{"format":"orbit-ws-1","id":"[0-9a-f-]{36}"\}\n$/.test(w1.c.get('.orbit-workspace.json').t));
}
{// cloned folder, moved folder, tampered / broken id
 db.clear();const b=new MD('L'),w=WS('A'),x=await X(w);await connectTravel(w,b,[x]);const id=x.wsid,before=dump(b);
 const c=cp(w,'A copy'),xc=await X(c);await fails('copied workspace refused',()=>connectTravel(c,b,[xc]),/复制/);ok('refusal wrote nothing',dump(b)===before&&db.get(globalTTKey).workspace===w);
 c.c.delete('.orbit-workspace.json');await connectTravel(c,b,[xc]);ok('copy gets own id after removing file',xc.wsid&&xc.wsid!==id);
 const m=cp(w,'A');const xm=await X(m);w.perm='prompt';let asked=0;confirm=()=>{asked++;return false};await fails('moved: cancel refuses',()=>connectTravel(m,b,[xm]));confirm=()=>{asked++;return true};await connectTravel(m,b,[xm]);ok('moved: confirm keeps id',xm.wsid===id&&asked===2);
 m.put('.orbit-workspace.json','{"format":"orbit-ws-1","id":"11111111-2222-3333-4444-555555555555"}');await ttAuto(xm);ok('changed id pauses backup',/标识已变化/.test(xm.travelError||''));
 m.put('.orbit-workspace.json','garbage');await ttAuto(xm);ok('broken id pauses, file kept',/无法识别/.test(xm.travelError||'')&&m.c.get('.orbit-workspace.json').t==='garbage');
 m.c.delete('.orbit-workspace.json');await ttAuto(xm);ok('deleted id restored to same',!xm.travelError&&JSON.parse(m.c.get('.orbit-workspace.json').t).id===id);
}
{// upgrade from 0.7.2.1 with old snapshots
 db.clear();const b=new MD('LocalBackup'),w=WS('W',['001','002']),x=await X(w);root=w;items=[x,await X(w,'002')];
 const names=[];for(let i=0;i<12;i++)names.push(await oldSnap(b,x,t0-40*D+i*6e4,'old '+i,i===3?{files:[{path:'settings.md',hash:await ttHash('old 3')},{path:'密码.md',hash:await ttHash('old 3')}]}:{}));
 const L=at(b,'Orbit','TimeTravel','Projects','P001'),L0=dump(L);db.set(globalTTKey,{workspace:w,base:b,auto:true});clock=t0;
 await Promise.all(items.map(ttAuto));ok('upgrade: automatic, no reconnect',items.every(v=>!v.travelError&&v.wsid===items[0].wsid)&&db.get(globalTTKey).id===x.wsid&&db.get(globalTTKey).auto===true);
 const o=await ttBinding(x);ok('upgrade: new folder used, old found',o.dir!==L&&o.legacy===L&&(await ttList(o.dir)).length===1);
 ok('old manifest with now-excluded names still opens',(await ttManifest(x,L,names[3])).files.length===3);
 const p=await ttPlan(x,L,true);ok('old snapshots never eligible',p.drop.length===0&&p.list.length===12);await fails('forced sweep of old refused',()=>ttSweep({...p,drop:[names[0]]}));
 const el=document.createElement('div');document.body.append(el);await ttStorage(el,w,items);ok('storage counts old as read-only',el.textContent.includes('旧版只读 12 份'));
 const sum=h=>[...h.c.values()].reduce((a,f)=>a+(f.kind==='file'?new Blob([f.t]).size:sum(f)),0);ok('total = every byte on disk',el.querySelector('progress').value===sum(b));await el.querySelector('[data-preview]').onclick();ok('verified, clean disabled',el.textContent.includes('校验通过')&&el.querySelector('[data-clean]').disabled);
 // panel
 const pe=document.createElement('div');document.body.append(pe);await ttPanel(x,pe);ok('panel groups old',pe.querySelector('#ttA optgroup').children.length===12&&pe.querySelector('#ttState').textContent.includes('只读'));
 const A=pe.querySelector('#ttA');A.value='L'+names[5];await A.onchange();ok('old: no star button',!/收藏/.test(pe.querySelector('#ttRows').textContent)&&pe.querySelector('#ttRows').textContent.includes('只读'));
 const det=[...pe.querySelectorAll('#ttRows details')].find(v=>v.textContent.includes('PROJECT.md'));det.open=true;det.ontoggle();await new Promise(r=>setTimeout(r,500));confirm=()=>true;const btn=det.querySelector('button');ok('old: restore offered',!!btn);await btn.onclick();
 ok('old: restore works',x.d.c.get('PROJECT.md').t==='old 5');const top=await ttManifest(x,o.dir,(await ttList(o.dir)).find(n=>1)),all=await Promise.all((await ttList(o.dir)).map(n=>ttManifest(x,o.dir,n)));ok('safety copy in new folder',all.some(m=>m.reason==='before-restore'));
 clock+=1000;x.d.put('PROJECT.md','newest');ok('file compare reaches old',(await fileComparison(x,{path:'PROJECT.md',name:'PROJECT.md'})).includes('newest'));
 // changed-file list opens a comparison from before the batch began
 {const W=()=>new Promise(r=>setTimeout(r,250)),E=(at,...lines)=>({at,kind:'scan',lines});clock+=1000;x.d.put('PROJECT.md','base');await ttSave(x,o.dir,'scan');clock+=1000;const t1=clock;x.d.put('PROJECT.md','step one');clock+=1000;await ttSave(x,o.dir,'scan');clock+=1000;const t2=clock;x.d.put('PROJECT.md','step two');x.d.put('fresh.md','hello');clock+=1000;await ttSave(x,o.dir,'scan');
 const log0=x.log,st=x.p.status;x.p.status='Active';x.log={events:[E(t2,'~ PROJECT.md','+ fresh.md','~ releases/a.html','− gone.md'),E(t1,'~ PROJECT.md')],files:{'PROJECT.md':'1-1','fresh.md':'1-1','releases/a.html':'1-1'}};
 const d=driftOf(x),box=document.createElement('div');document.body.append(box);box.innerHTML=changeList(d,x);bindCompare(box,x);const row=p=>box.querySelector('[data-cmp="'+p+'"]'),open=async p=>{const r=row(p);r.open=false;await W();r.open=true;await W();return r.textContent};
 ok('change list: Diff offered while Active',d.first.get('PROJECT.md')===t1&&!!row('PROJECT.md')&&!row('releases/a.html')&&!row('gone.md'));
 const s=await open('PROJECT.md');ok('change list: compares with the state before the batch',/base/.test(s)&&/step two/.test(s)&&!/step one/.test(s),s);
 const n=await open('fresh.md');ok('change list: new file explained',/新文件|New file/.test(n),n);
 const g=await dirStore('readonly',v=>v.get(globalTTKey)),q=g.base.queryPermission,rq=g.base.requestPermission;let yes=false;g.base.queryPermission=async()=>yes?'granted':'prompt';g.base.requestPermission=async()=>{yes=true;return 'granted'};
 box.innerHTML=changeList(d,x);bindCompare(box,x);await open('PROJECT.md');const k=row('PROJECT.md').querySelector('button');ok('change list: lapsed permission offers reconnect',!!k);if(k){k.click();await W();ok('change list: reconnect shows the comparison',/step two/.test(row('PROJECT.md').textContent),row('PROJECT.md').textContent)}
 g.base.queryPermission=q;g.base.requestPermission=rq;
 const r0=root,i0=items,p0=window.showDirectoryPicker;root=w;items=[x];await dirStore('readwrite',v=>v.delete(globalTTKey));window.showDirectoryPicker=async()=>g.base;box.innerHTML=changeList(d,x);bindCompare(box,x);const u=await open('PROJECT.md'),c=row('PROJECT.md').querySelector('button');ok('change list: says snapshots are not connected',/没有连接快照|No snapshot folder/.test(u)&&!!c,u);
 if(c){c.click();await W();await W();ok('change list: connecting picks up old snapshots',/base/.test(row('PROJECT.md').textContent)&&/step two/.test(row('PROJECT.md').textContent),row('PROJECT.md').textContent)}root=r0;items=i0;window.showDirectoryPicker=p0;x.log=log0;x.p.status=st;box.remove()}
 ok('OLD FOLDER BYTE-IDENTICAL',dump(L)===L0&&L.removed.length===0);
 await fails('save into old refused without id',()=>ttSave({...x,wsid:undefined},L,'scan'),/只读/);
}
{// project-level only binding
 db.clear();const b=new MD('L'),w=WS('W'),x=await X(w);const n=await oldSnap(b,x,t0-D,'p');const L=at(b,'Orbit','TimeTravel','Projects','P001'),L0=dump(L);db.set(ttKey(x),{project:x.d,dir:L,label:'L'});await ttAuto(x);ok('project-level: read-only with notice',/只读/.test(x.travelError)&&dump(L)===L0);
 const pe=document.createElement('div');document.body.append(pe);await ttPanel(x,pe);ok('project-level: still viewable, no save',pe.querySelectorAll('#ttA option').length===1&&pe.querySelector('#ttSave').hidden);
}
{// sensitive content does not freeze cleanup; core file does; scope preview read only
 db.clear();const b=new MD('L'),w=WS('W'),x=await X(w);x.d.put('env.txt','password=hunter2222').put('我的密码.md','x').put('密码学笔记.md','ok').put('id_rsa.txt','k').put('a.mp4','v').put('top.sv','module');root=w;items=[x];
 const w0=dump(w),el=document.createElement('div');document.body.append(el);await ttScope(el,[x]);const s=el.textContent;ok('scope: lists each group',s.includes('疑似密钥 1')&&s.includes('env.txt')&&s.includes('a.mp4')&&s.includes('我的密码.md')&&s.includes('密码学笔记.md'));ok('scope: writes nothing',dump(w)===w0&&dump(b)==='');
 await connectTravel(w,b,[x]);const d=(await globalTT(x)).dir,m=await ttManifest(x,d,(await ttList(d))[0]);ok('secret recorded, still complete',m.skipped===0&&m.sensitive[0]==='env.txt'&&!dump(b).includes('hunter2222')&&!m.files.some(f=>/id_rsa|我的密码/.test(f.path)));
 x.d.put('PROJECT.md','api_key=abc12345xyz');clock+=1000;await ttSave(x,d,'scan');ok('secret in core file = incomplete',(await ttManifest(x,d,(await ttList(d))[0])).skipped===1);
}
{// full settings UI
 db.clear();const b=new MD('LocalBackup'),w=WS('W');root=w;items=[await X(w)];const el=document.createElement('div');document.body.append(el);await travelSettings(el);window.showDirectoryPicker=async()=>b;await el.querySelector('[data-pick]').onclick();ok('ui: connect works',el.querySelector('.ttStatus').textContent.includes('已核对 1'),el.querySelector('.ttStatus').textContent);await el.querySelector('[data-scope]').onclick();ok('ui: scope button',el.querySelector('.ttScope').textContent.includes('合计收录 2'));await el.querySelector('[data-stop]').onclick();const id=items[0].wsid;await el.querySelector('[data-pick]').onclick();ok('ui: stop + reconnect same id',items[0].wsid===id)}
say(out.join('\n'));
