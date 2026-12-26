let t0=clock;
{// long simulated history
 const w=WS(),b=new MD('LocalBackup'),x=await X(w);await connect(w,b);const dir=(await globalTT(x)).dir;
 clock=t0-150*D;let k=0,man=[];const step=async(r='scan')=>{x.d.put('PROJECT.md','# v'+(k++));return ttSave(x,dir,r)};
 man.push(await step('manual'));const first=await step();ok('first',!!first);
 while(clock<t0-100*D){clock+=3*D;await step()}
 while(clock<t0-31*D){clock+=1*D;await step()}
 while(clock<t0-8*D){clock+=6*H;await step()}
 while(clock<t0-1.1*D){clock+=.5*H;await step()}
 while(clock<t0-H){clock+=H;await step()}
 const all=await ttList(dir),star=all[70];await ttMark(dir,star,'收藏');
 const legacyBody=JSON.stringify({format:'orbit-tt1',project:ttId(x),at:t0-90*D-5,reason:'scan',version:'1',files:[],skipped:0});
 const legacy=(t0-90*D-5)+'-'+await ttHash(legacyBody)+'.json';dir.put(legacy,legacyBody);
 clock=t0;const p=await ttPlan(x,dir,true),drop=new Set(p.drop),list=p.list;
 ok('has candidates',p.drop.length>50,p.drop.length+'/'+list.length);
 ok('24h untouched',!p.drop.some(n=>t0-+n.slice(0,13)<D));ok('latest kept',!drop.has(list[0].n));
 ok('star kept',!drop.has(star));ok('legacy kept',!drop.has(legacy));ok('manual kept',!man.some(n=>drop.has(n)));
 // independent oracle: every dropped one has a newer kept snapshot in same bucket
 const key=t=>{const a=t0-t,d=new Date(t);return a<7*D?'h'+d.toISOString().slice(0,13):a<30*D?'d'+d.toISOString().slice(0,10):a<90*D?'w'+Math.floor((t/D+3)/7):'m'+d.toISOString().slice(0,7)};
 ok('each drop has newer keeper',p.drop.every(n=>list.some(v=>!drop.has(v.n)&&+v.n.slice(0,13)>+n.slice(0,13)&&key(v.m.at)===key(+n.slice(0,13)))));
 const autoK=list.filter(v=>!drop.has(v.n)&&!ttPermanent(v.m)&&!p.marks[v.n]&&t0-v.m.at>=D).map(v=>key(v.m.at));ok('one keeper per bucket',new Set(autoK).size===autoK.length);
 const before=p.bytes;
 // stale preview
 clock+=1;await step();await fails('stale preview refused',()=>ttSweep(p),/预览|Preview/);ok('nothing removed on stale',dir.removed.length===0);
 // corrupt
 const p2=await ttPlan(x,dir,true),h=p2.unused[0],good=dir.c.get(h+'.txt').t;dir.c.get(h+'.txt').t='broken';
 await fails('corrupt object stops',()=>ttSweep(p2));ok('nothing removed on corrupt',dir.removed.length===0);dir.c.get(h+'.txt').t=good;
 dir.put('project (1).json','{}');await fails('sync copy stops',()=>ttPlan(x,dir));dir.c.delete('project (1).json');
 const p3=await ttPlan(x,dir,true),want=p3.free,b0=p3.bytes;await ttSweep(p3);const p4=await ttPlan(x,dir,true);
 ok('sweep freed as previewed',b0-p4.bytes===want,want+' bytes');ok('kept snapshots intact',await intact(x,dir));ok('second preview empty',p4.drop.length===0);
 ok('no orphan objects',(()=>{const r=new Set(p4.list.flatMap(v=>v.m.files.map(f=>f.hash)));return [...dir.c.keys()].filter(n=>n.endsWith('.txt')).every(n=>r.has(n.slice(0,-4)))})());
 ok('workspace never deleted from',w.removed.length===0&&x.d.removed.length===0);
}
{// interrupted sweep leaves objects?
 const w=WS(),b=new MD('L'),x=await X(w);await connect(w,b);const dir=(await globalTT(x)).dir;clock=t0-20*D;
 for(let i=0;i<30;i++){x.d.put('PROJECT.md','# z'+i);await ttSave(x,dir,'scan');clock+=H}clock=t0;
 const p=await ttPlan(x,dir,true),real=dir.removeEntry.bind(dir);let c=0;dir.removeEntry=async n=>{if(++c>p.drop.length+3)throw Error('IO');return real(n)};
 await fails('interrupted sweep reports',()=>ttSweep(p),/IO/);dir.removeEntry=real;ok('interrupted: kept intact',await intact(x,dir));
 const q=await ttPlan(x,dir,true),ref=new Set(q.list.flatMap(v=>v.m.files.map(f=>f.hash))),orph=[...dir.c.keys()].filter(n=>n.endsWith('.txt')&&!ref.has(n.slice(0,-4))).length;
 ok('interrupted: leftovers are harmless',q.drop.length===0);
}
{// two workspaces, same names, same backup root
 const b=new MD('LocalBackup'),w1=WS('AI_Workspace'),w2=WS('AI_Workspace'),x1=await X(w1),x2=await X(w2);
 await connect(w1,b);const d1=(await globalTT(x1)).dir;clock=t0-10*D;x1.d.put('PROJECT.md','from A');await ttSave(x1,d1,'scan');
 await connect(w2,b);const d2=(await globalTT(x2)).dir;clock=t0-10*D+60000;x2.d.put('PROJECT.md','from B');await ttSave(x2,d2,'scan');
 clock=t0;x2.d.put('PROJECT.md','from B2');await ttSave(x2,d2,'scan');
 ok('same-name workspaces are separate',d1!==d2);
}
{// single project end-to-end via ui
 const w=WS('W',['001','002']),b=new MD('LocalBackup');root=w;items=[await X(w,'001'),await X(w,'002')];
 const el=document.createElement('div');document.body.append(el);
 await fails('backup inside workspace refused',()=>connectTravel(w,w.c.get('Projects'),items));
 const r=await connectTravel(w,b,items);ok('connect covers all',r.done===2&&!r.failed.length);
 const x=items[0],dir=(await globalTT(x)).dir;clock=t0-3*D;for(let i=0;i<4;i++){x.d.put('PROJECT.md','# u'+i);await ttSave(x,dir,'scan');clock+=60000}clock=t0+5;x.d.put('PROJECT.md','# now');await ttSave(x,dir,'scan');
 await ttStorage(el,w,items);const st=()=>el.querySelector('[data-stat]').textContent;ok('stat shown',/3 GB/.test(st()),st());
 const real=[...dir.c.values()].reduce((a,f)=>a+new Blob([f.t]).size,0)+[...(await globalTT(items[1])).dir.c.values()].reduce((a,f)=>a+new Blob([f.t]).size,0);ok('size matches files',el.querySelector('progress').value===real,real);
 const clean=el.querySelector('[data-clean]');ok('clean disabled before preview',clean.disabled);
 await el.querySelector('[data-preview]').onclick();ok('clean enabled after preview',!clean.disabled,st());
 const n0=dir.c.size;confirm=()=>false;await clean.onclick();ok('cancel keeps all',dir.c.size===n0);
 confirm=()=>true;await clean.onclick();ok('confirm cleans',dir.c.size<n0,n0+'→'+dir.c.size);ok('ui clean intact',await intact(x,dir));
 // restore
 const l=await ttList(dir),m=await ttManifest(x,dir,l.at(-1));const cur=x.d.c.get('PROJECT.md').t;clock+=5;await ttRestore(x,dir,l.at(-1),'PROJECT.md',cur);
 ok('restore writes chosen',x.d.c.get('PROJECT.md').t===await ttObject(dir,m.files.find(f=>f.path==='PROJECT.md').hash));
 const br=await ttManifest(x,dir,(await ttList(dir))[0]);ok('safety copy made and protected',br.reason==='before-restore'&&ttPermanent(br)&&await ttObject(dir,br.files.find(f=>f.path==='PROJECT.md').hash)===cur);
 await fails('restore refuses concurrent change',()=>ttRestore(x,dir,l.at(-1),'PROJECT.md','something else'));
 // auto off
 db.set(globalTTKey,{...db.get(globalTTKey),auto:false});clock=t0+10*D;const c=dir.c.size;await ttMaintenance(x,dir);ok('auto off: no sweep',dir.c.size===c);
 b.perm='prompt';await fails('lost permission reported',()=>globalTT(x));b.perm='granted';
}
{for(const n of ['.env','api_key.txt','secrets/a.md','credentials.json','a.vcd','b.wlf'])ok('skip name '+n,!ttPath(n));
for(const n of ['notes.md','deck.sp','a.sv','rtl/top.v','x.svh','run.do','b.cir'])ok('save name '+n,ttPath(n));
const bad={quoted:'password = "hunter22"',unquoted:'x=1\r\npassword=hunter2222\r\ny',yaml:'api_key: abcdef123456',env:'export OPENAI_API_KEY=abc12345xyz',bearer:'Authorization: Bearer abcdefghijklmnop123456',sk:'k '+'sk-'+'ant-api03-'+'x'.repeat(40),ghp:'ghp_'+'a'.repeat(36),aws:'AKIA'+'ABCDEFGHIJKLMNOP',google:'AIza'+'b'.repeat(35),pem:'-----BEGIN RSA PRIVATE KEY-----'};
for(const k in bad)ok('blocks '+k,!ttSafe(bad[k]));
const good=['password: 请自行输入','the api_key = getKey()','const token = 5;','task-list-item-number-2026-abcdef','password = os.environ["PW1"]','module top(input clk);\nreg [7:0] secret_cnt;\nendmodule','Bearer token'];good.forEach((g,i)=>ok('allows '+i,ttSafe(g)));
const w=WS(),x=await X(w);x.d.put('rtl/top.sv','module t; endmodule').put('env.txt','password=hunter2222');const c=await ttCurrent(x);ok('sv captured',c.files.some(f=>f.path==='rtl/top.sv'));ok('secret file listed',c.skipped===0&&c.sensitive[0]==='env.txt');}
say(out.join('\n'));
