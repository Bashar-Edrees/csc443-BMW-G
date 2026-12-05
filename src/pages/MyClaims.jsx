import React,{useState,useEffect,useCallback} from 'react';
import {Link} from 'react-router-dom';
import {api} from '../api';
import {NetworkState} from '../components/NetworkState';
export function MyClaims({notices=[],currentUser}){
  const [claims,setClaims]=useState([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const refresh=useCallback(async()=>{
    setLoading(true);setError('');
    try{setClaims(await api('/claims/mine'));}catch(e){setError(e.message);}finally{setLoading(false);}
  },[]);
  useEffect(()=>{refresh();},[refresh]);
  async function withdraw(c){
    setBusy(true);setError('');setMessage('');
    try{await api('/items/'+c.item.id+'/claims/'+c.id,{method:'PATCH',body:{status:'withdrawn'}});setMessage('Claim withdrawn.');await refresh();}
    catch(e){setMessage(e.message);}finally{setBusy(false);}
  }
  return <main className="mx-auto max-w-6xl px-4 py-10">
    <h1 className="font-display text-4xl font-bold uppercase tracking-tight">Mine</h1>
    <nav className="mt-6 flex gap-8 border-b-2 border-ink" aria-label="Mine">
      <Link className="pb-3 font-display text-sm font-semibold uppercase text-muted" to="/mine">My notices ({notices.filter(n=>n.reporterId===currentUser.id).length})</Link>
      <Link className="border-b-[3px] border-brand-600 pb-3 font-display text-sm font-bold uppercase" to="/my-claims">My claims ({claims.length})</Link>
    </nav>
    {message&&<p role="status" className="mt-4 border border-line p-3">{message}</p>}
    {loading||error?<NetworkState loading={loading} error={error} retry={refresh}/>:claims.length?<ul className="mt-5 space-y-3">{claims.map(c=><li key={c.id} className="border border-line bg-surface p-5">
      <div className="flex flex-wrap items-center gap-4"><span className="bg-accent-600 px-2 py-1 text-xs font-bold uppercase text-white">{c.item.kind}</span><Link className="flex-1 font-display font-bold uppercase hover:underline" to={'/item/'+c.item.id}>{c.item.title}</Link><span className="border border-line px-2 py-1 text-xs uppercase">{c.status}</span>{c.status==='pending'&&<button disabled={busy} onClick={()=>withdraw(c)} className="rounded border border-line px-3 py-2 text-xs font-semibold uppercase">{busy?'Working…':'Withdraw'}</button>}</div>
      <p className="mt-2 text-xs text-muted">Claimed {c.date} · posted by {c.item.authorName}</p>
      {c.contact&&<div className="mt-4 border-2 border-accent-500 bg-accent-50 p-4"><strong>Approved — contact the reporter</strong><p>{c.contact.name} · {c.contact.email} · {c.contact.phone}</p></div>}
    </li>)}</ul>:<div className="mt-8 border border-dashed border-line p-8 text-center">You have no claims yet. <Link className="underline" to="/browse">Browse notices</Link>.</div>}
  </main>;
}
