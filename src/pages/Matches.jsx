import React,{useState,useEffect} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {api} from '../api';
import {NoticeCard} from '../components/NoticeCard';
import {NetworkState} from '../components/NetworkState';
export function Matches({notices=[]}){
  const [params,setParams]=useSearchParams();
  const id=params.get('item')||notices.find(n=>n.status==='open')?.id||'';
  const [matches,setMatches]=useState([]);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    let active=true;setMatches([]);setError('');
    if(!id){setLoading(false);return;}
    setLoading(true);
    api('/items/'+id+'/matches').then(data=>{if(active)setMatches(data);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[id,retry]);
  return <main className="mx-auto max-w-6xl px-4 py-10">
    <h1 className="font-display text-4xl font-bold uppercase tracking-tight">Possible matches</h1>
    <p className="mt-2 text-sm text-muted">Opposite open notice type, same category, nearby location and within seven days. A suggestion is not proof of ownership.</p>
    <label className="mt-6 block text-xs font-bold uppercase" htmlFor="match-item">Notice to match</label>
    <select id="match-item" className="mt-2 w-full max-w-xl border border-line bg-surface p-3" value={id} onChange={e=>setParams({item:e.target.value})}>
      {!id&&<option value="">No open notices</option>}
      {notices.map(n=><option key={n.id} value={n.id}>{n.title} — {n.kind} ({n.status})</option>)}
    </select>
    {id&&<Link className="ml-3 underline" to={'/item/'+id}>View notice</Link>}
    {loading||error?<NetworkState loading={loading} error={error} retry={()=>setRetry(x=>x+1)}/>:matches.length?<ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{matches.map(({item,score})=><li key={item.id} className="border border-line bg-surface p-1"><p className="p-3 text-xs font-bold uppercase text-accent-800">Match score {score}/4 · same category and area</p><ul><NoticeCard notice={item}/></ul></li>)}</ul>:<div className="mt-10 border-2 border-dashed border-ink/25 bg-surface p-12 text-center"><h2 className="font-display text-2xl font-bold uppercase">Nothing on the board looks like this</h2><p className="mt-3 text-sm text-muted">No matching open notice yet. Check again when somebody posts.</p></div>}
  </main>;
}
