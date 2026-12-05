import React from 'react';
import {Link} from 'react-router-dom';
export function NetworkState({loading,error,retry}){
  return <div className="mx-auto mt-8 max-w-6xl border-2 border-line bg-surface p-6" role={error?'alert':'status'}>
    {loading?'Loading from the server…':error}
    {error&&retry&&<button onClick={retry} className="ml-4 rounded bg-ink px-3 py-2 text-paper">Try again</button>}
  </div>;
}
export function SignInRequired(){return <main className="mx-auto max-w-5xl p-8"><h1 className="font-display text-3xl font-bold uppercase">Sign in required</h1><p className="my-4">Sign in to manage notices and claims.</p><Link className="rounded bg-ink px-4 py-2 text-paper" to="/auth">Sign in</Link></main>;}
