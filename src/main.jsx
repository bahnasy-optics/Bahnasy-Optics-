import React,{useEffect,useMemo,useState} from 'react';
import{createRoot}from'react-dom/client';
import{createClient}from'@supabase/supabase-js';
import{Search,Plus,Package,MapPin,Lock,LogOut,RefreshCw,Trash2,Edit3,Glasses,CheckCircle2,AlertCircle,X}from'lucide-react';
import'./style.css';

const url=import.meta.env.VITE_SUPABASE_URL;
const anon=import.meta.env.VITE_SUPABASE_ANON_KEY;
const db=url&&anon?createClient(url,anon):null;
const categories=['رجالي','حريمي','أطفال','شبابي','هاف مون'];
const frameTypes=['Rimless Nail','Rimless Clips','Full Frame','Drilling','Full Frame Drilling','Rimless Nail Drilling','Rimless Clips Full Frame','Clip-on','Drilling Clip-on','Rimless Nail Clip-on','Rimless Clips Clip-on','Clip-on Sun','Full Frame Sun','Rimless Nail Sun','Rimless Clips Sun','Sun Drilling'];
const materials=['Bagh','Metal','Triyvaks','Transitions','TR','Titanium','Stainless Steel','Silicone','Rubber','Poly Carbonate','Polorized','Plastic-1.61','Plastic','Optil','Metal*Bagh','Glass','Carbon fibers','Acetate'];
const racks=[
 ...Array.from({length:13},(_,i)=>({rack:i+1,label:`ريون ${i+1}`,kind:'drawers',drawers:i<10?['A','B','C']:['A','B','C','D','E','F'],boxesPerDrawer:4})),
 {rack:14,label:'ريون المدخل',kind:'open',drawers:[],boxesPerDrawer:null},
 {rack:15,label:'ريون الڤاترينة الدوارة',kind:'shelves',drawers:['رف ١','رف ٢','رف ٣'],boxesPerDrawer:12}
];
const locations=racks.flatMap(r=>r.drawers.flatMap(d=>Array.from({length:r.boxesPerDrawer||0},(_,i)=>({rack:r.rack,drawer:d,box:String(i+1)}))));
const fixedBoxCount=racks.reduce((total,r)=>total+(r.boxesPerDrawer||0)*r.drawers.length,0);
const norm=s=>(s||'').toLocaleLowerCase('ar').normalize('NFD').replace(/[\u064B-\u065F\u0670]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const ACCOUNTS={bahnasy:{email:'bahnasy@bahnasy-optics.app',suffix:''},guest:{email:'guest@bahnasy-optics.app',suffix:'-bahnasy'}};
function mapLogin(user,pass){const a=ACCOUNTS[(user||'').trim().toLowerCase()];if(!a)return null;return{email:a.email,password:a.suffix?pass+a.suffix:pass}}
function App(){
 const[items,setItems]=useState([]),[brandQuery,setBrandQuery]=useState(''),[modelQuery,setModelQuery]=useState(''),[category,setCategory]=useState(''),[material,setMaterial]=useState(''),[frameTypeFilter,setFrameTypeFilter]=useState(''),[searchRevision,setSearchRevision]=useState(0);
 const[form,setForm]=useState({brand:'',model:'',frame_type:'',category:'رجالي',material:'باغة',rack:'1',drawer:'A',box:'1'});
 const[username,setUsername]=useState(''),[password,setPassword]=useState(''),[session,setSession]=useState(null);
 const[editing,setEditing]=useState(null),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const configured=!!db;
 async function load(){if(!db)return;setBusy(true);const{data,error}=await db.from('inventory').select('*').order('brand').order('model');if(error)setNotice(error.message);else setItems(data||[]);setBusy(false)}
 useEffect(()=>{if(!db)return;db.auth.getSession().then(({data})=>setSession(data.session));const{data:{subscription}}=db.auth.onAuthStateChange((_e,s)=>setSession(s));return()=>subscription.unsubscribe()},[]);
 useEffect(()=>{if(session)load()},[session]);
 const hit=(v,q)=>v.includes(q)||v.replace(/ /g,'').includes(q.replace(/ /g,''));
 const results=useMemo(()=>{const b=norm(brandQuery),m=norm(modelQuery);return items.filter(x=>(!b||hit(norm(x.brand),b))&&(!m||hit(norm(x.model),m))&&(!category||x.category===category)&&(!material||x.material===material)&&(!frameTypeFilter||x.frame_type===frameTypeFilter))},[items,brandQuery,modelQuery,category,material,frameTypeFilter,searchRevision]);
 const brandOptions=useMemo(()=>{const b=norm(brandQuery);const all=[...new Set(items.map(x=>x.brand).filter(Boolean))];return(b?all.filter(x=>hit(norm(x),b)):all).slice(0,12)},[items,brandQuery]);
 const suggestions=useMemo(()=>{const q=norm(form.brand);return q?[...new Set(items.map(x=>x.brand).filter(b=>norm(b).includes(q)))].slice(0,5):[]},[items,form.brand]);
 const selectedRack=racks.find(r=>r.rack===Number(form.rack))||racks[0];
 const drawers=selectedRack.drawers;
 function update(k,v){setForm(p=>({...p,[k]:v}))}
 function reset(){setForm({brand:'',model:'',frame_type:'',category:'رجالي',material:'باغة',rack:'1',drawer:'A',box:'1'});setEditing(null)}
 async function save(e){e.preventDefault();if(!db){setNotice('اربط قاعدة البيانات أولًا من ملف .env');return}if(!form.brand.trim()||!form.model.trim())return setNotice('اسم الماركة والموديل مطلوبان');if(!form.frame_type)return setNotice('الصنف مطلوب');
 const rackConfig=racks.find(r=>r.rack===Number(form.rack));const boxText=String(form.box??'').trim();
 if(!/^[1-9]\d*$/.test(boxText))return setNotice('رقم العلبة يجب أن يكون عددًا صحيحًا أكبر من صفر');
 if(rackConfig?.boxesPerDrawer&&Number(boxText)>rackConfig.boxesPerDrawer)return setNotice(`رقم العلبة في هذا المكان لا يزيد عن ${rackConfig.boxesPerDrawer}`);
 if(rackConfig?.kind==='open'&&form.drawer!=='')return setNotice('ريون المدخل لا يحتوي على أدراج');
 if(rackConfig&&rackConfig.kind!=='open'&&!rackConfig.drawers.includes(form.drawer))return setNotice('اختر الدرج أو الرف المناسب');setBusy(true);
 const payload={brand:form.brand.trim(),model:form.model.trim(),frame_type:form.frame_type,category:form.category,material:form.material,rack:Number(form.rack),drawer:form.drawer,box:boxText};
 const req=editing?db.from('inventory').update(payload).eq('id',editing):db.from('inventory').insert(payload);
 const{error}=await req;if(error)setNotice(error.message);else{setNotice(editing?'تم تحديث الصنف':'تمت إضافة الصنف');reset();await load()}setBusy(false)}
 async function remove(id){if(!confirm('تأكيد حذف هذا الموديل؟'))return;const{error}=await db.from('inventory').delete().eq('id',id);setNotice(error?error.message:'تم الحذف');if(!error)load()}
 function startEdit(x){setEditing(x.id);setForm({brand:x.brand,model:x.model,frame_type:x.frame_type,category:x.category,material:x.material,rack:String(x.rack),drawer:x.drawer,box:String(x.box)});window.scrollTo({top:0,behavior:'smooth'})}
 async function login(e){e.preventDefault();if(!db){setNotice('قاعدة البيانات غير مربوطة');return}
 const m=mapLogin(username,password);
 if(!m){setNotice('اسم المستخدم غير معروف');return}
 setBusy(true);
 const{data,error}=await db.auth.signInWithPassword(m);
 setBusy(false);
 if(error)setNotice('تعذر تسجيل الدخول: '+error.message);else{setSession(data.session);setPassword('');setNotice('')}}
 async function logout(){await db.auth.signOut();setSession(null)}
 const isAdmin=!!session&&(session.user?.app_metadata?.role==='admin');
 const canEdit=isAdmin;
 if(!session) return <div className="app login-page">
  <div className="login-card">
   <div className="brandmark"><Glasses size={27}/></div>
   <h1>Bahnasy Optics</h1>
   <p>نظام إدارة مخزون النظارات</p>
   {notice&&<div className="notice warn"><AlertCircle size={18}/>{notice}</div>}
   <form onSubmit={login}>
    <label>اسم المستخدم<input value={username} onChange={e=>setUsername(e.target.value)} autoComplete="username" required/></label>
    <label>كلمة المرور<input type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" required/></label>
    <button className="primary full" disabled={busy}>{busy?'جارٍ الدخول':'دخول'}</button>
   </form>
  </div>
 </div>;
 return <div className="app">
  <header><div className="brandmark"><Glasses size={27}/></div><div><h1>Bahnasy Optics</h1><p>نظام إدارة مخزون النظارات</p></div><button className="admin-btn" onClick={logout}><LogOut size={16}/> خروج</button></header>
  <main>
   <section className="hero"><div><span className="eyebrow">INVENTORY MANAGEMENT</span><h2>كل قطعة في مكانها.</h2><p>خانة للماركة وخانة للموديل، لمعرفة مكان القطعة فورًا.</p></div><div className="hero-icon"><Package size={54}/></div></section>
   {!configured&&<div className="notice warn"><AlertCircle size={18}/> الموقع جاهز كواجهة، لكنه يحتاج ربط Supabase لتفعيل الحفظ المشترك بين الأجهزة. التفاصيل في ملف README.</div>}
   {notice&&<div className="notice"><CheckCircle2 size={18}/>{notice}<button onClick={()=>setNotice('')}><X size={16}/></button></div>}
   <section className="stats"><div><b>{racks.length}</b><span>ريون</span></div><div><b>{fixedBoxCount}</b><span>علبة ثابتة</span></div><div><b>{items.length}</b><span>موديل مسجل</span></div></section>
   {isAdmin&&<section className="panel"><div className="section-title"><div><span className="eyebrow">ADD TO INVENTORY</span><h3>{editing?'تعديل بيانات موديل':'إضافة موديل جديد'}</h3></div><span className="pill">الإضافة والتعديل والحذف لحساب الإدارة</span></div>
    {isAdmin&&<form onSubmit={save} className="entry-grid">
     <label>اسم الماركة<input value={form.brand} onChange={e=>update('brand',e.target.value)} placeholder="مثال: Ray-Ban" required list="brand-suggestions"/><datalist id="brand-suggestions">{suggestions.map(s=><option key={s} value={s}/>)}</datalist></label>
     <label>الموديل<input value={form.model} onChange={e=>update('model',e.target.value)} placeholder="اسم أو رقم الموديل" required/></label>
     <label>الصنف<select value={form.frame_type} onChange={e=>update('frame_type',e.target.value)} required><option value="" disabled hidden>اختر الصنف</option>{frameTypes.map(x=><option key={x}>{x}</option>)}</select></label>
     <label>الفئة<select value={form.category} onChange={e=>update('category',e.target.value)}>{categories.map(x=><option key={x}>{x}</option>)}</select></label>
     <label>الخامة<select value={form.material} onChange={e=>update('material',e.target.value)}>{materials.map(x=><option key={x}>{x}</option>)}</select></label>
     <label>الريون<select value={form.rack} onChange={e=>{const next=racks.find(x=>x.rack===Number(e.target.value));setForm(p=>({...p,rack:e.target.value,drawer:next?.drawers[0]||'',box:'1'}))}}>{racks.map(r=><option value={r.rack} key={r.rack}>{r.label}</option>)}</select></label>
     {drawers.length>0&&<label>{selectedRack.kind==='shelves'?'الرف':'الدرج'}<select value={form.drawer} onChange={e=>update('drawer',e.target.value)}>{drawers.map(x=><option key={x} value={x}>{x}</option>)}</select></label>}
     <label>العلبة{selectedRack.boxesPerDrawer? <select value={form.box} onChange={e=>update('box',e.target.value)}>{Array.from({length:selectedRack.boxesPerDrawer},(_,i)=>i+1).map(x=><option key={x} value={x}>علبة {x}</option>)}</select> : <input type="number" min="1" step="1" required value={form.box} onChange={e=>update('box',e.target.value)} placeholder="رقم العلبة"/>}</label>
     <div className="form-actions"><button className="primary" disabled={busy}><Plus size={17}/>{busy?'جارٍ الحفظ':editing?'حفظ التعديلات':'إضافة للمخزون'}</button>{editing&&<button type="button" className="secondary" onClick={reset}>إلغاء</button>}</div>
    </form>}
   </section>}
   <section className="panel"><div className="section-title"><div><span className="eyebrow">SMART SEARCH</span><h3>البحث في المخزون</h3></div><button className="icon-btn" onClick={load} title="تحديث"><RefreshCw size={17}/></button></div>
    <form className="search-form" onSubmit={e=>{e.preventDefault();setSearchRevision(n=>n+1)}}><div className="search-grid"><label className="search-field"><span>الماركة</span><div className="searchbox"><Search size={18}/><input value={brandQuery} onChange={e=>setBrandQuery(e.target.value)} placeholder="مثال: Ray-Ban" list="search-brand-list"/></div><datalist id="search-brand-list">{brandOptions.map(b=><option key={b} value={b}/>)}</datalist></label><label className="search-field"><span>الموديل</span><div className="searchbox"><Search size={18}/><input value={modelQuery} onChange={e=>setModelQuery(e.target.value)} placeholder="اسم أو رقم الموديل"/></div></label></div><div className="search-actions"><button type="submit" className="primary search-submit">بحث</button></div></form>
    <div className="filters"><select value={category} onChange={e=>setCategory(e.target.value)}><option value="">كل الفئات</option>{categories.map(x=><option key={x}>{x}</option>)}</select><select value={material} onChange={e=>setMaterial(e.target.value)}><option value="">كل الخامات</option>{materials.map(x=><option key={x}>{x}</option>)}</select><select value={frameTypeFilter} onChange={e=>setFrameTypeFilter(e.target.value)}><option value="">كل الأصناف</option>{frameTypes.map(x=><option key={x}>{x}</option>)}</select><span>{results.length} نتيجة</span></div>
    <div className="results">{results.map(x=><article className="result" key={x.id}><div className="result-main"><div className="result-brand">{x.brand}</div><b>{x.model}</b><div className="tags"><span>{x.frame_type}</span><span>{x.category}</span><span>{x.material}</span></div></div><div className="location"><MapPin size={17}/><strong>{racks.find(r=>r.rack===x.rack)?.label||`ريون ${x.rack}`}</strong>{racks.find(r=>r.rack===x.rack)?.kind==='open'?<span>بدون أدراج</span>:<span>{racks.find(r=>r.rack===x.rack)?.kind==='shelves'?x.drawer:`درج ${x.drawer}`}</span>}<span>علبة {x.box}</span></div>{canEdit&&<div className="row-actions"><button onClick={()=>startEdit(x)} title="تعديل"><Edit3 size={16}/></button>{isAdmin&&<button onClick={()=>remove(x.id)} title="حذف"><Trash2 size={16}/></button>}</div>}</article>)}{!results.length&&<div className="empty"><Package size={32}/><b>{items.length?'لا توجد نتائج مطابقة':'المخزون فارغ حتى الآن'}</b><span>{items.length?'غيّر الماركة أو الموديل أو الفلاتر.':'ابدأ بإضافة أول ماركة وموديل من النموذج أعلاه.'}</span></div>}</div>
   </section>
   <section className="panel map-panel"><div className="section-title"><div><span className="eyebrow">STORAGE MAP</span><h3>خريطة أماكن التخزين</h3></div><span className="pill">{fixedBoxCount} علبة ثابتة</span></div><div className="rack-grid">{racks.map(r=><div className="rack" key={r.rack}><b>{r.label}</b>{r.kind==='open'?<p className="rack-note">بدون أدراج، والعلب مفتوحة العدد</p>:<div>{r.drawers.map(d=><span key={d}>{d}<small>{r.boxesPerDrawer} علبة</small></span>)}</div>}</div>)}</div><p className="map-note">ريون 1–10: 3 أدراج × 4 علب، وريونات 11–13: 6 أدراج × 4 علب. ريون المدخل مفتوح العدد بلا أدراج، وريون الڤاترينة الدوارة: 3 أرفف × 12 علبة.</p></section>
   <footer>Bahnasy Optics <span>•</span> إدارة مخزون النظارات<small className="made-by">Made by Amira</small></footer>
  </main>
 </div>
}
createRoot(document.getElementById('root')).render(<App/>);
