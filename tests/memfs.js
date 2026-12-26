// In-memory File System Access API, IndexedDB stand-in and a controllable clock.
en=false;try{localStorage.orbitAppLanguage="zh";localStorage.orbitAppTour="1"}catch{}
const err=n=>{throw new DOMException(n,n)};
class MF{constructor(n,t=''){this.kind='file';this.name=n;this.t=t;this.m=Date.now()}async getFile(){return new File([this.t],this.name,{lastModified:this.m})}async createWritable(){let b=this.t,o=this;b='';return{write:async v=>{b+=v},close:async()=>{o.t=b;o.m=Date.now()},abort:async()=>{}}}async isSameEntry(o){return o===this}}
class MD{constructor(n){this.kind='directory';this.name=n;this.c=new Map();this.removed=[];this.perm='granted'}
async getFileHandle(n,o={}){let h=this.c.get(n);if(!h){if(!o.create)err('NotFoundError');h=new MF(n);this.c.set(n,h)}if(h.kind!=='file')err('TypeMismatchError');return h}
async getDirectoryHandle(n,o={}){let h=this.c.get(n);if(!h){if(!o.create)err('NotFoundError');h=new MD(n);this.c.set(n,h)}if(h.kind!=='directory')err('TypeMismatchError');return h}
async*entries(){for(const e of [...this.c])yield e}async*keys(){for(const e of [...this.c.keys()])yield e}async*values(){for(const e of [...this.c.values()])yield e}
async removeEntry(n){if(!this.c.delete(n))err('NotFoundError');this.removed.push(n)}
async resolve(h){if(h===this)return[];for(const[n,c]of this.c){if(c===h)return[n];if(c.kind==='directory'){const r=await c.resolve(h);if(r)return[n,...r]}}return null}
async isSameEntry(o){return o===this}async queryPermission(){return this.perm}async requestPermission(){return this.perm='granted'}
put(p,t){const a=p.split('/'),n=a.pop();let d=this;for(const s of a){if(!d.c.has(s))d.c.set(s,new MD(s));d=d.c.get(s)}d.c.set(n,new MF(n,t));return this}}
const out=[],ok=(n,b,x='')=>out.push((b?'PASS ':'FAIL ')+n+(x!==''?' · '+x:''));
const fails=async(n,f,re)=>{try{await f();ok(n,false,'no error')}catch(e){ok(n,!re||re.test(e.message),e.message.slice(0,70))}};
const db=new Map(),rq=v=>({result:v});
dirStore=async(m,fn)=>fn({get:k=>rq(db.get(k)),put:(v,k)=>rq(db.set(k,v)),add:(v,k)=>rq(db.set(k,v)),delete:k=>rq(db.delete(k)),getAllKeys:()=>rq([...db.keys()])}).result;
const RN=Date.now.bind(Date);let clock=RN();Date.now=()=>clock;const H=36e5,D=24*H;
const WS=(n='AI_Workspace',ids=['001'])=>{const w=new MD(n);ids.forEach(i=>w.put('Projects/P'+i+'/project.json',JSON.stringify({id:i,name:'P'+i,origin:'Claude',tags:['x'],status:'Active',version:'1'})).put('Projects/P'+i+'/PROJECT.md','# P'+i));return w};
const X=async(w,i='001')=>{const d=w.c.get('Projects').c.get('P'+i),raw=d.c.get('project.json').t;return{p:JSON.parse(raw),raw,a:'Projects',dir:'P'+i,d,time:1,log:{events:[],files:{}}}};
const connect=async(w,b,auto=true)=>db.set(globalTTKey,{workspace:w,base:b,auto});
const intact=async(x,d)=>{for(const n of await ttList(d)){const m=await ttManifest(x,d,n);for(const f of m.files)await ttObject(d,f.hash)}return true};
