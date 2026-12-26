// Connecting a folder through the real button, and a clear message where browsers do not allow it.
Date.now=RN;const Z=n=>new Promise(r=>setTimeout(r,n)),alerts=[];alert=m=>alerts.push(m);let agree=true;confirm=()=>agree;
ok('this browser has a folder picker',typeof window.showDirectoryPicker==='function');
const go=async w=>{root=null;savedDir=null;lastFolder='';alerts.length=0;window.showDirectoryPicker=async()=>w;$('connect').click();for(let i=0;i<30&&$('connect').disabled;i++)await Z(100);return root};
agree=false;const no=new MD('No');ok('cancel changes nothing',await go(no)===null&&no.c.size===0);agree=true;
const e=new MD('Empty');ok('empty folder connects',await go(e)===e&&[...e.c.keys()].join()==='General,Projects,Shared,Archive'&&!alerts.length);
const w=WS('Mine');ok('existing workspace connects',await go(w)===w&&items.length===1);
// A folder that already has files: the user chooses, existing files stay as they are.
const via=async(w,choice)=>{root=null;savedDir=null;lastFolder='';alerts.length=0;window.showDirectoryPicker=async()=>w;$('connect').click();for(let i=0;i<30&&!document.querySelector('.placeIn');i++)await Z(50);const b=document.querySelector('.placeIn button[value="'+choice+'"]');if(!b)return 'no dialog';if(b.disabled){document.querySelector('.placeIn button[value=""]').click();for(let i=0;i<30&&$('connect').disabled;i++)await Z(100);return 'disabled'}b.click();for(let i=0;i<30&&$('connect').disabled;i++)await Z(100);return root};
const full=()=>new MD('Docs').put('a.txt','x').put('old/b.md','y'),same=d=>d.c.get('a.txt').t==='x'&&d.c.get('old').c.get('b.md').t==='y'&&!d.removed.length;
let d=full();ok('used folder: cancel changes nothing',await via(d,'')===null&&d.c.size===2&&same(d));
d=full();let got=await via(d,'sub');ok('used folder: subfolder becomes the workspace',got===d.c.get('Orbit')&&[...got.c.keys()].join()==='General,Projects,Shared,Archive'&&d.c.size===3&&same(d)&&!alerts.length);
got.put('Projects/P/project.json',JSON.stringify({name:'P',origin:'Claude',tags:[],status:'Active'}));ok('used folder: picked again, finds the same workspace',await via(d,'sub')===got&&items.length===1);
d=full();ok('used folder: side by side',await via(d,'here')===d&&d.c.size===6&&same(d));
d=full().put('Orbit/other.txt','z');ok('unrelated Orbit folder is not taken over',await via(d,'sub')==='disabled'&&d.c.get('Orbit').c.size===1);
d=full().put('Orbit','a file');ok('a file named Orbit is not taken over',await via(d,'sub')==='disabled'&&d.c.get('Orbit').t==='a file');
const pr=new MD('Projects').put('x.txt','x');await go(pr);ok('picking the inner Projects folder is caught',root===null&&alerts.length===1&&pr.c.size===1);
savedDir=null;alerts.length=0;window.showDirectoryPicker=undefined;$('connect').click();await Z(300);ok('unsupported browser: explained',$('modal').open&&$('modal').textContent.includes('Edge')&&!alerts.length);$('modal').close();
// Same page inside a sandboxed frame, like a file preview.
const page=await new Promise(done=>{const f=document.createElement('iframe');f.setAttribute('sandbox','allow-scripts');addEventListener('message',m=>done(m.data));const s=String(pickDir)+'const T=(a,b)=>a,closeBtn=()=>"",popup=h=>parent.postMessage(h,"*");pickDir().catch(e=>parent.postMessage("threw "+e.message,"*"))';f.srcdoc='<script>'+s+'<\/script>';document.body.append(f);setTimeout(()=>done('timeout'),4000)});
ok('preview frame: explained, no silent failure',/预览/.test(page)&&/index\.html/.test(page),page.slice(0,40));
say(out.join('\n'));
