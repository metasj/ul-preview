// Shared helpers for the Universal Library drafts. Plain script, no dependencies.
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toLocaleString('en');
const PAGE=document.documentElement.dataset.page||'draft';
// This browser only.
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(`ul.${PAGE}.${k}`))??d}catch{return d}};
const keep=(k,v)=>{try{localStorage.setItem(`ul.${PAGE}.${k}`,JSON.stringify(v));return true}catch{return false}};
const use=n=>{try{return Promise.resolve(window.claude?.use?.(n)??null).catch(()=>null)}catch{return Promise.resolve(null)}};
let toastTimer;function say(t){let e=$('.toast');if(!e){e=document.createElement('div');e.className='toast';e.setAttribute('role','status');document.body.append(e)}e.textContent=t;clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.textContent='',4200)}
async function copy(t){try{await navigator.clipboard.writeText(t);say('Copied.')}catch{say('Copying is blocked here. Select the text instead.')}}
// Save a file: through Claude when the page runs there, as an ordinary download elsewhere.
let files=null;use('downloads').then(x=>files=x);
async function save(filename,data){
  if(files){try{await files.save({filename,data});say('Saved '+filename)}catch(e){say(e?.code==='declined'?'Not saved.':'Could not save here. Try Copy.')}return}
  if(window.claude){copy(data);return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/plain;charset=utf-8'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);say('Saved '+filename)}
const csv=rows=>rows.map(r=>r.map(c=>{c=String(c??'');return '"'+(/^[=+@-]/.test(c)?"'":'')+c.replaceAll('"','""')+'"'}).join(',')).join('\r\n');
// A set of records. Shared by everyone who can open the page when a database is there; kept in this browser when it is not.
function records(name,onchange){
  const R={rows:load(name,{}),shared:false,ready:false,ref:null,
    async put(id,v){const old=R.rows[id];R.rows={...R.rows,[id]:v};onchange(R);if(R.ref){try{await R.ref.doc(id).set(v);return true}catch{if(old)R.rows[id]=old;else delete R.rows[id];onchange(R);say('You can read this page but not add to it. Ask its owner for Contributor access.');return false}}keep(name,R.rows);return true},
    async drop(id){const old=R.rows[id];const r={...R.rows};delete r[id];R.rows=r;onchange(R);if(R.ref){try{await R.ref.doc(id).delete()}catch{R.rows[id]=old;onchange(R);say('Could not remove that.')}}else keep(name,R.rows)}};
  use('db').then(db=>{if(!db)return;R.ref=db.collection(name);R.ref.onSnapshot(s=>{R.rows=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));R.shared=true;R.ready=true;onchange(R)},()=>{R.ref=null;R.shared=false;R.rows=load(name,{});onchange(R)})});
  return R}
const where=R=>R.shared?'Shared with everyone who can open this page.':'Kept in this browser only.';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
