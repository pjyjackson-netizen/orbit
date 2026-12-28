// Results: images, videos and pages from the project folder
const W=(n=350)=>new Promise(r=>setTimeout(r,n)),J=f=>JSON.parse(f.c.get('project.json').t),big='x'.repeat(20000);
const png=await new Promise(r=>{const c=document.createElement('canvas');c.width=c.height=40;c.getContext('2d').fillRect(0,0,20,20);c.toBlob(r)});
const make=async()=>{const w=WS('R'+Math.random()),f=w.c.get('Projects').c.get('P001');f.put('assets/map.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><rect width="9" height="9"/></svg>'+' '.repeat(12000)).put('assets/icon.svg','<svg/>').put('output/demo.html',big).put('output/clip.mp4',big).put('releases/old.html',big).put('notes.md','n').put('data.csv','1,2');await scan(w);return{w,f,x:items[0]}};
en=false;try{localStorage.orbitAppBasePath='C:\\Desk'}catch{}
{const{w,f,x}=await make();const l=listWorks(x);ok('list: images, video and page, no icons, releases or notes',l.map(v=>v.path).sort().join()==='assets/map.svg,output/clip.mp4,output/demo.html',l.map(v=>v.path).join());
 await detail(x);await W();ok('relay tab shows them',document.querySelectorAll('#topWorks .work').length===3&&!!document.querySelector('#topWorks img')&&!!document.querySelector('[data-tab=works]'));
 ok('image really loads',await (async()=>{for(let i=0;i<10;i++){const m=document.querySelector('#topWorks img');if(m?.naturalWidth)return true;await W(100)}return false})());
 ok('page link points into the project',/file:\/\/\/C:\/.*Projects\/P001\/output\/demo\.html/.test(document.querySelector('[data-work="output/demo.html"] .pageGo')?.outerHTML||''));
 ok('broken video says so',/打不开/.test(document.querySelector('[data-work="output/clip.mp4"]').textContent)||!!document.querySelector('[data-work="output/clip.mp4"] video'));
 const im=document.querySelector('#topWorks img');im.click();ok('image enlarges',im.closest('.work').classList.contains('big'));im.click();ok('and back',!im.closest('.work').classList.contains('big'));
 const n=workUrls.length;$('modal').close();await W(50);ok('closing releases the files',n>0&&workUrls.length===0);
 await detail(x,'works');await W();[...document.querySelectorAll('.work')].find(e=>e.dataset.work==='output/demo.html').querySelector('.workPin').click();await W();await W();
 ok('pin is saved, first in the list',J(f).works?.[0].path==='output/demo.html'&&J(f).works[0].pin===true&&listWorks(items[0])[0].path==='output/demo.html'&&J(f).name==='P001');
 document.querySelector('.workPin').click();await W();await W();ok('unpin leaves nothing behind',!('works' in J(f)));$('modal').close()}
{const{f,x}=await make(),rep=o=>JSON.stringify({orbit:'handoff-1',project:'P001',by:'Gemini',done:['图'],verified:[],unverified:[],pitfalls:[],questions:[],next:'',status:'',to:'',...o});
 const a=parseReport(rep({})),b=parseReport(rep({outputs:[]})),bare={...a};delete bare.sig;ok('old reports keep their signature',a.sig===b.sig&&a.sig===sigOf(JSON.stringify(bare))&&!('outputs' in a));
 const bad=['../../x.png','/etc/a.png','C:\\Other\\a.png','.env','a/.git/b.png','https://e.com/a.png'];ok('paths outside the project are dropped',bad.every(p=>workPath(x,p)===''));
 ok('full and Windows paths are understood',workPath(x,'C:\\Desk\\Projects\\P001\\assets\\map.svg')==='assets/map.svg'&&workPath(x,'./data.csv')==='data.csv',workPath(x,'C:\\Desk\\Projects\\P001\\assets\\map.svg'));
 await detail(x,'back');$('paste').value=rep({outputs:['assets/map.svg','output/none.png','data.csv','../secret.png']});$('paste').oninput();await W();
 const t=[...document.querySelectorAll('#backWorks .work')];ok('results shown before applying, missing one flagged',t.length===3&&!!t[0].querySelector('img')&&/没找到/.test(t[1].textContent)&&!/没找到/.test(t[2].textContent)&&!J(f).works);
 $('apply').click();await W();await W();const j=J(f);ok('applied: saved with the author, noted in PROJECT.md',j.works.length===3&&j.works.every(w=>w.by==='Gemini')&&/成果/.test(f.c.get('PROJECT.md').t)&&f.c.get('PROJECT.md').t.includes('assets/map.svg'));
 const l=listWorks(items[0]);ok('handed in ones come first, missing ones are not listed',l.slice(0,2).every(w=>w.by==='Gemini')&&!l.some(w=>w.path==='output/none.png')&&l.some(w=>w.path==='data.csv'));$('modal').close();
 ok('closing prompt asks for results',/outputs/.test(closeout(x))&&/"outputs": \[\]/.test(closeout(x)))}
{const w=WS('Hostile'),f=w.c.get('Projects').c.get('P001');f.put('a/<img src=x onerror=window.hit=1>.html',big);await scan(w);await detail(items[0]);await W();ok('names are escaped',!window.hit&&!document.querySelector('#topWorks img')&&/onerror/.test($('topWorks').textContent));$('modal').close()}
{const w=WS('Many'),f=w.c.get('Projects').c.get('P001');for(let i=0;i<30;i++)f.put('v/'+i+'.html',big);await scan(w);await detail(items[0],'works');ok('twelve at a time',document.querySelectorAll('.work').length===12);$('worksMore').click();await W();ok('twelve more',document.querySelectorAll('.work').length===24);$('modal').close()}
{const w=WS('None');await scan(w);await detail(items[0]);ok('nothing to show, no tab',!document.querySelector('[data-tab=works]')&&!$('topWorks'));$('modal').close()}
{root=null;en=true;sample();draw();await detail(items[0],'works');await W();ok('demo shows a picture, in English',!!document.querySelector('.work img')&&!/[\u4e00-\u9fff]/.test($('pane').textContent));$('modal').close();en=false}
say(out.join('\n'));
