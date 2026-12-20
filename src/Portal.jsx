import React from 'react';
import { ArrowLeft, ArrowUpRight, CheckCircle2, Clock3, FileCheck2, LogOut, RefreshCw, ShieldCheck } from 'lucide-react';
import { supabase } from './supabaseClient.js';
import './PortalUploads.css';

const serviceNames = [
  'Ration Card – New / Changes',
  'Voter ID – New / Correction',
  'Udyam / MSME Registration',
  'Shop Act / Gumasta Assistance',
  'FSSAI Food Licence Assistance',
  'PF / EPFO Processing Assistance'
];
const statusOptions = ['New','Assigned','Documents Required','Processing','Quality Check','Ready for Delivery','Rejected','Delivered'];
const statusLabel = {
  New:'New Request', Assigned:'Assigned', 'Documents Required':'Pending Documents',
  Processing:'Processing', 'Quality Check':'Quality Check',
  'Ready for Delivery':'Ready for Delivery', Rejected:'On Hold / Rejected', Delivered:'Delivered'
};
const niceDate = value => value ? new Date(value).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}) : '—';
const safeFilePart = value => String(value||'document').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,48);

export default function Portal(){
  const [session,setSession]=React.useState(null);
  const [profile,setProfile]=React.useState(null);
  const [loading,setLoading]=React.useState(true);
  const [busy,setBusy]=React.useState(false);
  const [mode,setMode]=React.useState('login');
  const [email,setEmail]=React.useState('');
  const [password,setPassword]=React.useState('');
  const [fullName,setFullName]=React.useState('');
  const [services,setServices]=React.useState([]);
  const [applications,setApplications]=React.useState([]);
  const [form,setForm]=React.useState({service_id:'',customer_name:'',customer_mobile:'',notes:''});
  const [message,setMessage]=React.useState('');
  const [error,setError]=React.useState('');
  const [filter,setFilter]=React.useState('All');
  const [uploading,setUploading]=React.useState('');
  const [selectedFiles,setSelectedFiles]=React.useState({});
  const [b2bLeads,setB2bLeads]=React.useState([]);
  const [leadFilter,setLeadFilter]=React.useState('All');
  const isStaff=['admin','super_admin','staff','backend_operator'].includes(profile?.role);

  const loadPortal=React.useCallback(async user=>{
    if(!supabase||!user)return;
    setLoading(true);setError('');
    const [pr,sv,ar]=await Promise.all([
      supabase.from('profiles').select('id,full_name,role').eq('id',user.id).single(),
      supabase.from('services').select('id,name').eq('active',true).in('name',serviceNames).order('name'),
      supabase.from('applications').select('id,work_id,service_id,created_by,customer_name,customer_mobile,status,notes,created_at,updated_at').order('created_at',{ascending:false})
    ]);
    if(pr.error){setError('Profile load झाले नाही. पुन्हा login करून पाहा. '+pr.error.message);setLoading(false);return;}
    if(sv.error){setError('Services load झाले नाहीत. '+sv.error.message);setLoading(false);return;}
    if(ar.error){setError('Requests load झाले नाहीत. '+ar.error.message);setLoading(false);return;}
    const ids=(ar.data||[]).map(a=>a.id);
    let checklist=[];
    if(ids.length){
      const cr=await supabase.from('application_document_checklist')
        .select('id,application_id,document_name,requirement_type,status,note,updated_at')
        .in('application_id',ids).order('document_name');
      if(cr.error){setError('Document checklist load झाले नाही. '+cr.error.message);setLoading(false);return;}
      checklist=cr.data||[];
    }
    const grouped=await Promise.all((ar.data||[]).map(async a=>{
      const folder=a.created_by+'/'+a.id;
      const listing=await supabase.storage.from('customer-documents').list(folder,{limit:100,sortBy:{column:'created_at',order:'desc'}});
      const files=listing.error?[]:await Promise.all((listing.data||[]).filter(f=>f.name).map(async f=>{
        const path=folder+'/'+f.name;
        const signed=await supabase.storage.from('customer-documents').createSignedUrl(path,300);
        return {name:f.name,path,url:signed.data?.signedUrl||''};
      }));
      return {...a,checklist:checklist.filter(d=>d.application_id===a.id),files};
    }));
    if(['admin','super_admin','staff','backend_operator'].includes(pr.data?.role)){
      const lr=await supabase.from('b2b_leads').select('id,company_name,contact_person,phone,email,city,business_type,required_services,monthly_workload,message,status,follow_up_at,source_detail,utm_source,utm_medium,utm_campaign,landing_page,created_at').order('created_at',{ascending:false});
      if(lr.error){setError('B2B leads load झाले नाहीत. '+lr.error.message);setLoading(false);return;}
      setB2bLeads(lr.data||[]);
    } else setB2bLeads([]);
    setProfile(pr.data);setServices(sv.data||[]);
    setApplications(grouped);
    const requestedService=new URLSearchParams(window.location.search).get('service');
    const requestedServiceId=(sv.data||[]).find(item=>item.name===requestedService)?.id;
    setForm(f=>({...f,service_id:requestedServiceId||f.service_id||(sv.data?.[0]?.id||''),customer_name:f.customer_name||pr.data.full_name||''}));
    setLoading(false);
  },[]);

  React.useEffect(()=>{
    if(!supabase){setError('Supabase configuration missing.');setLoading(false);return;}
    supabase.auth.getSession().then(({data})=>{
      setSession(data.session);
      if(data.session)loadPortal(data.session.user);else setLoading(false);
    });
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>{
      setSession(next);
      if(next)loadPortal(next.user);else{setProfile(null);setApplications([]);setLoading(false);}
    });
    return ()=>subscription.unsubscribe();
  },[loadPortal]);

  const refresh=()=>session&&loadPortal(session.user);
  async function authenticate(e){
    e.preventDefault();setBusy(true);setError('');setMessage('');
    try{
      if(mode==='signup'){
        const {data,error}=await supabase.auth.signUp({email:email.trim(),password,options:{data:{full_name:fullName.trim()}}});
        if(error)throw error;
        if(!data.session)setMessage('Account तयार करण्यासाठी email verification link तपासा. Verification नंतर login करा.');
        else setMessage('Account तयार झाला.');
      }else{
        const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});
        if(error)throw error;
      }
    }catch(err){setError(err.message||'Login करता आला नाही.');}
    finally{setBusy(false);}
  }
  async function signOut(){await supabase.auth.signOut();setProfile(null);setApplications([]);}
  async function createRequest(e){
    e.preventDefault();if(!session)return;
    setBusy(true);setError('');setMessage('');
    const workId='PV-'+Date.now().toString().slice(-8)+'-'+Math.floor(10+Math.random()*90);
    const {data,error}=await supabase.from('applications').insert({
      work_id:workId,service_id:form.service_id,created_by:session.user.id,
      customer_name:form.customer_name.trim(),customer_mobile:form.customer_mobile.trim(),
      status:'New',notes:form.notes.trim()||null
    }).select('id,work_id').single();
    if(error){setError(error.message);setBusy(false);return;}
    setMessage('Request तयार झाली. Token: '+data.work_id);
    setForm(f=>({...f,customer_mobile:'',notes:''}));
    await loadPortal(session.user);setBusy(false);
  }
  async function updateApplication(id,status){
    setBusy(true);setError('');
    const {error}=await supabase.from('applications').update({status,updated_at:new Date().toISOString()}).eq('id',id);
    if(error)setError(error.message);else await loadPortal(session.user);
    setBusy(false);
  }
  async function uploadRequestFile(application, category, file, checklistId=null){
    if(!file)return;
    if(!['application/pdf','image/jpeg','image/png'].includes(file.type)){setError('फक्त PDF, JPG किंवा PNG फाइल अपलोड करा.');return;}
    if(file.size>10*1024*1024){setError('फाइल 10 MB पेक्षा लहान असावी.');return;}
    setUploading(application.id+':'+category);setError('');setMessage('');
    const filename=checklistId?'doc-'+checklistId+'-'+Date.now()+'-'+safeFilePart(file.name):'candidate-photo-'+Date.now()+'-'+safeFilePart(file.name);
    const path=session.user.id+'/'+application.id+'/'+filename;
    const result=await supabase.storage.from('customer-documents').upload(path,file,{contentType:file.type,upsert:false});
    if(result.error)setError('Upload अयशस्वी: '+result.error.message);
    else {setMessage(category+' सुरक्षितपणे अपलोड झाले.');setSelectedFiles(current=>{const next={...current};delete next[application.id+':'+category];return next;});await loadPortal(session.user);}
    setUploading('');
  }
  async function submitSelectedDocuments(application){
    const pending=[];
    const photoKey=application.id+':candidate-photo';
    if(selectedFiles[photoKey])pending.push({category:'candidate-photo',file:selectedFiles[photoKey],key:photoKey});
    (application.checklist||[]).forEach(item=>{
      const key=application.id+':'+item.id;
      if(selectedFiles[key])pending.push({category:item.document_name,file:selectedFiles[key],key,checklistId:item.id});
    });
    if(!pending.length){setError('आधी कागदपत्रे निवडा.');return;}
    setUploading(application.id+':all');setError('');setMessage('');
    for(const entry of pending){
      const file=entry.file;
      if(!['application/pdf','image/jpeg','image/png'].includes(file.type)){
        setError(file.name+' : फक्त PDF, JPG किंवा PNG फाइल अपलोड करा.');setUploading('');return;
      }
      if(file.size>10*1024*1024){
        setError(file.name+' : फाइल 10 MB पेक्षा लहान असावी.');setUploading('');return;
      }
      const filename=entry.checklistId?'doc-'+entry.checklistId+'-'+Date.now()+'-'+safeFilePart(file.name):'candidate-photo-'+Date.now()+'-'+safeFilePart(file.name);
      const path=session.user.id+'/'+application.id+'/'+filename;
      const result=await supabase.storage.from('customer-documents').upload(path,file,{contentType:file.type,upsert:false});
      if(result.error){setError('Upload अयशस्वी: '+result.error.message);setUploading('');return;}
    }
    setSelectedFiles(current=>{
      const next={...current};
      pending.forEach(entry=>delete next[entry.key]);
      return next;
    });
    setMessage('निवडलेली सर्व कागदपत्रे अपलोड झाली.');
    setUploading('');
    await loadPortal(session.user);
  }
  async function updateB2BLead(id,status){
    setBusy(true);setError('');
    const {error}=await supabase.from('b2b_leads').update({status,updated_at:new Date().toISOString()}).eq('id',id);
    if(error)setError('Lead status update झाला नाही: '+error.message);else await loadPortal(session.user);
    setBusy(false);
  }
  async function updateDocument(item,status){
    setBusy(true);setError('');
    const {error}=await supabase.from('application_document_checklist').update({
      status,updated_by:session.user.id,updated_at:new Date().toISOString()
    }).eq('id',item.id);
    if(error)setError(error.message);else await loadPortal(session.user);
    setBusy(false);
  }

  const visible=applications.filter(a=>filter==='All'||a.status===filter);
  const serviceFor=id=>services.find(s=>s.id===id)?.name||'Service';
  const pendingCount=a=>(a.checklist||[]).filter(d=>d.status==='Pending'&&d.requirement_type==='mandatory').length;

  return <div className="portal-shell">
    <header className="portal-header"><a className="portal-brand" href="/"><img src="/pv-logo.svg" alt="Pratishtha Ventures"/><span>PRATISHTHA <b>VENTURES</b><small>REQUEST TRACKING PORTAL</small></span></a><a className="portal-back" href="/"><ArrowLeft size={15}/> Website</a></header>
    {!session?<main className="auth-wrap"><div className="auth-copy"><label>DOCUMENT WORK, MADE CLEAR</label><h1>Track every request with <em>confidence.</em></h1><p>Login to raise a service request, check pending documents and follow its progress.</p><div className="auth-points"><span><ShieldCheck/> Secure sign-in</span><span><FileCheck2/> Document checklist</span><span><Clock3/> Status updates</span></div></div><form className="auth-card" onSubmit={authenticate}><label>{mode==='login'?'CUSTOMER & ADMIN LOGIN':'CUSTOMER REGISTRATION'}</label><h2>{mode==='login'?'Welcome back':'Create your account'}</h2><p>Use your registered email address.</p>{mode==='signup'&&<input required placeholder="Full name" value={fullName} onChange={e=>setFullName(e.target.value)}/>}<input required type="email" placeholder="Email address" value={email} onChange={e=>setEmail(e.target.value)}/><input required minLength={8} type="password" placeholder="Password (min. 8 characters)" value={password} onChange={e=>setPassword(e.target.value)}/><button className="portal-btn" disabled={busy}>{busy?'Please wait…':mode==='login'?'Login to portal':'Create customer account'} <ArrowUpRight size={16}/></button>{error&&<p className="portal-error">{error}</p>}{message&&<p className="portal-success">{message}</p>}<button type="button" className="text-switch" onClick={()=>{setMode(mode==='login'?'signup':'login');setError('');setMessage('');}}>{mode==='login'?'New customer? Create an account':'Already registered? Login'}</button><small>Admin access is assigned by the website administrator. Customer registration never creates an admin account.</small></form></main>:loading?<div className="portal-loading">Loading your requests…</div>:<main className="portal-main"><section className="portal-welcome"><div><label>{isStaff?'ADMIN WORKSPACE':'CUSTOMER WORKSPACE'}</label><h1>Hello, {profile?.full_name||session.user.email?.split('@')[0]}.</h1><p>{isStaff?'Manage customer requests, document collection and delivery status.':'Raise a new request and check the latest document / processing status.'}</p></div><div className="portal-actions"><button className="refresh-btn" onClick={refresh}><RefreshCw size={15}/> Refresh</button><button className="logout-btn" onClick={signOut}><LogOut size={15}/> Logout</button></div></section>
    {error&&<p className="portal-error portal-alert">{error}</p>}{message&&<p className="portal-success portal-alert">{message}</p>}
    
    {isStaff&&<section className="requests-section b2b-leads-section"><div className="requests-heading"><div><label>WEBSITE ENQUIRIES</label><h2>B2B Lead Management <small>({b2bLeads.length})</small></h2></div><select value={leadFilter} onChange={e=>setLeadFilter(e.target.value)}><option>All</option>{['New Lead','Contacted','Interested','Meeting Scheduled','Quotation Sent','Converted','Not Interested'].map(s=><option key={s}>{s}</option>)}</select></div>
    {b2bLeads.filter(l=>leadFilter==='All'||l.status===leadFilter).length===0?<div className="empty-requests">No website enquiries found.</div>:<div className="request-list">{b2bLeads.filter(l=>leadFilter==='All'||l.status===leadFilter).map(lead=><article className="request-card b2b-lead-card" key={lead.id}><div className="request-top"><div><small>NEW BUSINESS ENQUIRY · {niceDate(lead.created_at)}</small><b>{lead.company_name}</b></div><span className="status-pill">{lead.status}</span></div><div className="request-meta"><span>{lead.contact_person}</span><a href={'tel:+91'+lead.phone}>{lead.phone}</a>{lead.email&&<a href={'mailto:'+lead.email}>{lead.email}</a>}<span>{lead.city}</span></div><p><b>Business:</b> {lead.business_type} · <b>Workload:</b> {lead.monthly_workload||'Not specified'}</p><p><b>Lead Source:</b> {lead.source_detail||'Website'}{lead.utm_campaign?' · Campaign: '+lead.utm_campaign:''} · <b>Follow-up:</b> {lead.follow_up_at||'Not scheduled'}</p><p><b>Services:</b> {(lead.required_services||[]).join(', ')||'Not specified'}</p>{lead.message&&<p className="request-note">{lead.message}</p>}<div className="admin-status"><label>UPDATE LEAD STATUS</label><select disabled={busy} value={lead.status} onChange={e=>updateB2BLead(lead.id,e.target.value)}>{['New Lead','Contacted','Interested','Meeting Scheduled','Quotation Sent','Converted','Not Interested'].map(s=><option key={s}>{s}</option>)}</select></div></article>)}</div>}</section>}
    <section className="requests-section"><div className="requests-heading"><div><label>{isStaff?'ALL CUSTOMER REQUESTS':'YOUR REQUESTS'}</label><h2>{isStaff?'Request management':'Request history'}</h2></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="All">All statuses</option>{statusOptions.map(s=><option key={s} value={s}>{statusLabel[s]}</option>)}</select></div>
    {visible.length===0?<div className="empty-requests">No requests found for this status.</div>:<div className="request-list">{visible.map(a=><article className="request-card" key={a.id}><div className="request-top"><div><small>REQUEST TOKEN</small><b>{a.work_id}</b></div><span className={'status-pill status-'+a.status.toLowerCase().replaceAll(' ','-')}>{statusLabel[a.status]||a.status}</span></div><h3>{serviceFor(a.service_id)}</h3><div className="request-meta"><span>{a.customer_name}</span><span>{a.customer_mobile}</span><span>Created {niceDate(a.created_at)}</span></div>{a.notes&&<p className="request-note">{a.notes}</p>}
<div className="request-upload-panel">
  <div className="request-upload-heading"><b>Submit documents</b><small>कागदपत्र निवडा आणि Upload Document दाबा · PDF / JPG / PNG · Max 10 MB</small></div>
  {!isStaff&&<div className="candidate-photo-upload"><span><b>Applicant / Candidate Photo</b><small>फोटो आवश्यक असल्यास निवडा.</small></span><input id={'candidate-photo-'+a.id} className="native-file-input" type="file" accept="image/jpeg,image/png" disabled={!!uploading} onChange={e=>setSelectedFiles(v=>({...v,[a.id+':candidate-photo']:e.target.files?.[0]||null}))}/><button type="button" className="file-picker-btn" disabled={!!uploading} onClick={()=>document.getElementById('candidate-photo-'+a.id)?.click()}>Choose Photo</button><small className="chosen-file-name">{selectedFiles[a.id+':candidate-photo']?.name||'No photo selected'}</small><button type="button" className="upload-one-btn" disabled={!selectedFiles[a.id+':candidate-photo']||!!uploading} onClick={()=>uploadRequestFile(a,'candidate-photo',selectedFiles[a.id+':candidate-photo'])}>{uploading===a.id+':candidate-photo'?'Uploading…':'Upload Photo'}</button></div>}
  {(a.checklist||[]).map(item=>{const key=a.id+':'+item.id;return <div className="request-upload-row" key={'upload-'+item.id}><span><b>{item.document_name}</b><small>{item.requirement_type==='mandatory'?'Required':item.requirement_type==='conditional'?'If applicable':'Optional'}</small></span>{!isStaff?<><input id={'document-file-'+item.id} className="native-file-input" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" disabled={!!uploading} onChange={e=>setSelectedFiles(v=>({...v,[key]:e.target.files?.[0]||null}))}/><button type="button" className="file-picker-btn" disabled={!!uploading} onClick={()=>document.getElementById('document-file-'+item.id)?.click()}>Choose File</button><small className="chosen-file-name">{selectedFiles[key]?.name||'No file selected'}</small><button type="button" className="upload-one-btn" disabled={!selectedFiles[key]||!!uploading} onClick={()=>uploadRequestFile(a,item.document_name,selectedFiles[key],item.id)}>{uploading===a.id+':'+item.document_name?'Uploading…':'Upload Document'}</button></>:<em>Customer upload</em>}</div>})}
  {a.files?.length>0&&<div className="uploaded-files"><b>Uploaded files</b>{a.files.map(file=><a key={file.path} href={file.url||'#'} target="_blank" rel="noreferrer">{file.name} <ArrowUpRight size={13}/></a>)}</div>}
  {!isStaff&&(a.checklist||[]).length>0&&<button type="button" className="upload-one-btn submit-all-docs-btn" disabled={!!uploading||!Object.keys(selectedFiles).some(key=>key.startsWith(a.id+':'))} onClick={()=>submitSelectedDocuments(a)}>{uploading===a.id+':all'?'Submitting…':'Submit All Documents'}</button>}
  {uploading.startsWith(a.id+':')&&<small className="upload-progress">Uploading…</small>}
</div>
    {isStaff&&<div className="admin-status"><label>UPDATE REQUEST STATUS</label><select disabled={busy} value={a.status} onChange={e=>updateApplication(a.id,e.target.value)}>{statusOptions.map(s=><option key={s} value={s}>{statusLabel[s]}</option>)}</select></div>}
    <div className="checklist-head"><b>Document checklist</b><span>{(a.checklist||[]).filter(d=>d.status==='Received').length} / {(a.checklist||[]).length} received</span></div>
    {(a.checklist||[]).length===0?<p className="no-checklist">Checklist will appear after the service requirements are loaded.</p>:<div className="request-docs">{a.checklist.map(item=><div className="request-doc" key={item.id}><div><span className={item.status==='Received'?'doc-state done':'doc-state'}>{item.status==='Received'?<CheckCircle2 size={14}/>:<Clock3 size={14}/>}</span><span><b>{item.document_name}</b><small>{item.requirement_type==='mandatory'?'Required':item.requirement_type==='conditional'?'If applicable':item.requirement_type}</small></span></div>{isStaff?<select disabled={busy} value={item.status} onChange={e=>updateDocument(item,e.target.value)}><option>Pending</option><option>Received</option><option>Not Required</option></select>:<em>{item.status}</em>}</div>)}</div>}
    <div className="request-foot"><span>Last updated: {niceDate(a.updated_at)}</span>{pendingCount(a)>0&&<b>{pendingCount(a)} required document(s) pending</b>}</div>
    </article>)}</div>}</section>
    <p className="portal-privacy">Privacy reminder: Do not share OTPs, passwords or full identity numbers in the notes field. This portal stores uploads in a private bucket with account-based access. Upload only documents required for your selected service; never upload OTPs, passwords or unrelated personal files. Government applications are not submitted automatically.</p>
    </main>}
    <footer className="portal-footer">© {new Date().getFullYear()} Pratishtha Ventures · Nashik <a href="https://wa.me/919156464793" target="_blank" rel="noreferrer">Need help? WhatsApp <ArrowUpRight size={13}/></a></footer>
  </div>;
}
