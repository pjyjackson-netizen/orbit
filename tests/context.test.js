/* RelayPack: code context compression, skeleton extraction, secret filtering & pack integration */
const W=()=>new Promise(r=>setTimeout(r,300));
const mkProj=async(id='901')=>{
 const w=WS('CtxWS'+Math.random(),[id]),f=w.c.get('Projects').c.get('P'+id);
 const blob='A'.repeat(1200);
 f.put('scripts/sim.py','import numpy as np\nfrom pathlib import Path\n\nclass T:\n    act = 11.0\n    rd = 38.0\n\nTIMELINE = [\n    ("init", 0.0),\n    ("burst", 12.5),\n]\n\ndef run_wave(vdd=1.05):\n    # body line\n    x = vdd * 2\n    return x\n');
 f.put('config/params.json',JSON.stringify({mode:'LPDDR6',channels:[{id:0,rate:12800},{id:1,rate:12800}],longNote:'x'.repeat(80),nested:{a:{b:{c:1,d:2}}}},null,2));
 f.put('ui/app.html','<!doctype html><html><head><title>Wave Demo</title><style>:root{--accent:#4f8cff;--bg:#0a0f1c}</style></head><body><div id="stage"></div><canvas id="scope"></canvas><img src="data:image/png;base64,'+blob+'"><script>function renderWave(t){return t*2}\nconst calcJitter = (a,b) => a-b;\n</script></body></html>');
 f.put('rtl/ddr_ctrl.sv','module ddr_ctrl #(\n  parameter WIDTH = 16\n)(\n  input logic clk,\n  output logic valid\n);\n  always_ff @(posedge clk) valid <= 1;\nendmodule\n');
 f.put('docs/spec.md','# Timing Spec\nIntro text.\n## Window Rules\nDetails here.\n### Edge Cases\nMore details.\n');
 f.put('public/licenses/LXGW-OFL.txt','SIL OPEN FONT LICENSE\n');
 f.put('public/NOTICE.md','Third-party notice\n');
 f.put('package-lock.json','{"lockfileVersion":3}');
 f.put('secrets/my_password.txt','not-even-read');
 f.put('scripts/leak.py','API_KEY = "sk-'+'a'.repeat(32)+'"\ndef foo(): pass\n');
 const x=await X(w,id);root=w;items=[x];tools=[];
 x.log={events:[{at:clock,kind:'scan',lines:['~ scripts/sim.py','+ rtl/ddr_ctrl.sv']}],files:{}};
 return {w,x,f}
};

/* 1. Blob stripping & token estimation */
{
 const raw='prefix data:image/png;base64,'+'B'.repeat(500)+' mid '+'C'.repeat(800)+' tail';
 const st=ctxStripBlobs(raw);
 ok('ctx: strips data-uri and long base64 blobs',st.strippedBytes>1200&&!st.text.includes('BBBBBB')&&!st.text.includes('CCCCCC')&&st.text.includes('data-uri stripped')&&st.text.includes('blob stripped'));
 ok('ctx: estimates tokens for CJK and ASCII',estTokens('hello world')>0&&estTokens('八国争霸时序校准')>estTokens('hello')&&fmtTok(1500)==='1.5k'&&fmtTok(420)==='420');
}

/* 2. Language-aware skeleton extraction */
{
 const py=ctxSkeleton('sim.py','import os\n\nclass T:\n    act = 11.0\n\ndef compute(a):\n    y = a + 1\n    return y\n');
 ok('ctx: Python skeleton keeps imports, class T and def, skips body',py.text.includes('imports: os')&&py.text.includes('class T:')&&py.text.includes('act = 11.0')&&py.text.includes('def compute(a):')&&!py.text.includes('y = a + 1'));

 const js=ctxSkeleton('params.json',JSON.stringify({a:1,items:[{x:10,y:'hello'},{x:20,y:'world'}],note:'z'.repeat(60)}));
 ok('ctx: JSON schema summarizes arrays and long strings',js.text.includes('Array(2)')&&js.text.includes('string(60)')&&js.text.includes('x: 10'));

 const h=ctxSkeleton('app.html','<title>Demo</title><style>:root{--v:#fff}</style><div id="main"></div><img src="data:image/png;base64,'+'Z'.repeat(400)+'"><script>function draw(){}\n</script>');
 ok('ctx: HTML skeleton extracts title, IDs, CSS vars, functions and strips base64',h.strippedBytes>300&&h.text.includes('<title>: Demo')&&h.text.includes('main')&&h.text.includes('--v')&&h.text.includes('function draw()')&&!h.text.includes('ZZZZZZ'));

 const sv=ctxSkeleton('ddr.sv','module ddr_ctrl;\n  parameter W = 8;\n  input logic clk;\n  wire tmp;\n  always_ff @(posedge clk) tmp <= 1;\nendmodule\n');
 ok('ctx: SystemVerilog skeleton keeps module, parameter, ports and always',sv.text.includes('module ddr_ctrl')&&sv.text.includes('parameter W = 8')&&sv.text.includes('input logic clk')&&sv.text.includes('always_ff'));

 const md=ctxSkeleton('spec.md','# Title\nbody\n## Section A\nmore body\n### Sub\n');
 ok('ctx: Markdown skeleton keeps headings',md.text.includes('# Title')&&md.text.includes('## Section A')&&md.text.includes('### Sub'));
}

/* 3. Scanning, recent-change tagging, secret blocking & presets */
{
 en=false;
 const {x}=await mkProj('901');
 const list=await ctxScanFiles(x);
 const byPath=p=>list.find(v=>v.path===p);
 ok('ctx: scans project text/code files and skips meta files',list.length===10&&!byPath('project.json')&&!byPath('PROJECT.md'));
 ok('ctx: flags recent changes from history',byPath('scripts/sim.py')?.recent===true&&byPath('rtl/ddr_ctrl.sv')?.recent===true&&byPath('docs/spec.md')?.recent===false);
 ok('ctx: marks private filename and secret content as secret',byPath('secrets/my_password.txt')?.secret===true&&byPath('scripts/leak.py')?.secret===true&&byPath('scripts/sim.py')?.secret===false);
 ok('ctx: detects stripped blobs in HTML',byPath('ui/app.html')?.strippedBytes>1000);

 ctxPreset(list,'smart');
 ok('ctx: smart preset selects recent small files as full and others as skel, never secrets or boilerplate',byPath('scripts/sim.py').mode==='full'&&byPath('rtl/ddr_ctrl.sv').mode==='full'&&byPath('config/params.json').mode==='skel'&&byPath('public/licenses/LXGW-OFL.txt').mode==='skip'&&byPath('public/NOTICE.md').mode==='skip'&&byPath('package-lock.json').mode==='skip'&&byPath('secrets/my_password.txt').mode==='skip'&&byPath('scripts/leak.py').mode==='skip');
 const blk=ctxBuildBlock(list);
 ok('ctx: built block contains compressed context and never leaks secrets or base64',blk.includes('## 附带代码上下文（深度压缩）')&&blk.includes('scripts/sim.py')&&!blk.includes('my_password')&&!blk.includes('leak.py')&&!blk.includes('sk-aaaa')&&!blk.includes('AAAAAA'));

 ctxPreset(list,'skel');
 ok('ctx: skel preset sets all non-secrets to skel',list.filter(f=>!f.secret).every(f=>f.mode==='skel')&&list.filter(f=>f.secret).every(f=>f.mode==='skip'));
 ctxPreset(list,'recent');
 ok('ctx: recent preset picks only recent non-secret files',list.filter(f=>f.mode!=='skip').map(f=>f.path).sort().join()=== 'rtl/ddr_ctrl.sv,scripts/sim.py');
 ctxPreset(list,'clear');
 ok('ctx: clear preset empties block',ctxBuildBlock(list)==='');
}

/* 4. Pack UI integration, live updates, .orbit-pack.md & untouched default */
{
 en=false;
 const {x,f}=await mkProj('902');
 try{localStorage.orbitAppBasePath='C:\\WS'}catch{}
 const plain=await packOf(x,'dev');
 ok('ctx: default packOf unchanged when no context attached',!plain.includes('附带代码上下文'));

 await detail(x,'pack',{way:'new'});await W();
 ok('ctx: pack tab starts with ctxBox collapsed and no code attached',!$('ctxBox').open&&!$('packText').textContent.includes('附带代码上下文'));

 $('ctxBox').open=true;$('ctxBox').dispatchEvent(new Event('toggle'));await W();await W();
 ok('ctx: expanding ctxBox scans and renders controls',!!$('ctxBody').querySelector('[data-pre=smart]')&&$('ctxBody').textContent.includes('疑似密钥'));

 $('ctxBody').querySelector('[data-pre=smart]').click();await W();
 ok('ctx: clicking smart preset injects compressed context into packText',$('packText').textContent.includes('## 附带代码上下文（深度压缩）')&&$('packText').textContent.includes('scripts/sim.py')&&!$('packText').textContent.includes('sk-aaaa')&&$('packInfo').textContent.includes('tokens'));

 const opened=[],real=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){/^(codex|claude-cli):/.test(this.href)?opened.push(this.href):real.call(this)};
 document.querySelector('[data-ai=claude]')?.click();
 document.querySelector('[data-open=claude]')?.click();await W();
 ok('ctx: openIn writes compressed context into .orbit-pack.md',f.c.get(PACK)?.t.includes('## 附带代码上下文（深度压缩）')&&!f.c.get(PACK)?.t.includes('my_password'));
 HTMLAnchorElement.prototype.click=real;

 document.querySelector('[data-kind=web]').click();await W();
 ok('ctx: switching pack kind preserves attached code context',$('ctxBox').open&&$('packText').textContent.includes('## 附带代码上下文（深度压缩）'));

 $('ctxBody').querySelector('[data-pre=clear]').click();await W();
 ok('ctx: clearing removes code context from packText',!$('packText').textContent.includes('## 附带代码上下文（深度压缩）'));
 $('modal').close();
 try{localStorage.orbitAppBasePath=''}catch{}
}

/* 5. English mode, XSS safety & Demo mode */
{
 const {x,f}=await mkProj('903');
 window.CTX_PWN=0;
 f.put('<img src=x onerror=window.CTX_PWN++>.py','def ok(): return 1\n');
 en=true;
 await detail(x,'pack',{way:'new'});await W();
 $('ctxBox').open=true;$('ctxBox').dispatchEvent(new Event('toggle'));await W();await W();
 $('ctxBody').querySelector('[data-pre=smart]').click();await W();
 ok('ctx: hostile filename escaped without XSS',window.CTX_PWN===0&&$('ctxBody').textContent.includes('<img src=x onerror=window.CTX_PWN++>.py'));
 ok('ctx: English mode UI and context block have zero Chinese',!/[\u4e00-\u9fff]/.test($('ctxBox').textContent)&&!/[\u4e00-\u9fff]/.test($('packText').textContent)&&$('packText').textContent.includes('## Attached code context (compressed)'));
 $('modal').close();

 /* Demo mode */
 en=false;root=null;sample();
 await detail(items[0],'pack',{way:'new'});await W();
 $('ctxBox').open=true;$('ctxBox').dispatchEvent(new Event('toggle'));await W();await W();
 $('ctxBody').querySelector('[data-pre=smart]').click();await W();
 ok('ctx: demo mode scans sample files cleanly',$('packText').textContent.includes('scripts/sim_core.py')&&$('packText').textContent.includes('data/config.json'));
 $('modal').close();
}

say(out.join('\n'));
