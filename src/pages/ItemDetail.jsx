import React, { useState, useEffect, useCallback } from "react";
import { api } from "../api";
import { NetworkState } from "../components/NetworkState";
import { useParams, Link, useNavigate } from "react-router-dom";

export function ItemDetail(props){
  const {id}=useParams();
  return <Detail key={id} id={id} {...props}/>;
}
function Detail({id,currentUser,onChanged}){
  const navigate=useNavigate();
  const [currentNotice,setCurrentNotice]=useState(null);
  const [claimProofText,setClaimProofText]=useState("");
  const [showClaimForm,setShowClaimForm]=useState(false);
  const [isEditing,setIsEditing]=useState(false);
  const [editTitle,setEditTitle]=useState("");
  const [editDesc,setEditDesc]=useState("");
  const [editLocation,setEditLocation]=useState("");
  const [editCategory,setEditCategory]=useState("");
  const [editDate,setEditDate]=useState("");
  const [editKind,setEditKind]=useState("");
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [matches,setMatches]=useState([]);
  const [matchError,setMatchError]=useState("");
  const refresh=useCallback(async()=>{
    setLoading(true);setError("");setMatchError("");
    try{
      const item=await api("/items/"+id,{token:currentUser?localStorage.getItem("mafqoud-token"):null});
      setCurrentNotice(item);setEditTitle(item.title);setEditDesc(item.description);setEditLocation(item.location);setEditCategory(item.category);setEditDate(item.date);setEditKind(item.kind);
      try{setMatches(await api("/items/"+id+"/matches",{token:null}));}catch(e){setMatchError(e.message);}
    }catch(e){setCurrentNotice(null);setError(e.message);}
    finally{setLoading(false);}
  },[id,currentUser]);
  useEffect(()=>{refresh();},[refresh]);
  const mutate=async(path,method,body,success)=>{
    setBusy(true);setMessage("");
    try{
      const updated=await api("/items/"+id+path,{method,body});
      if(method==="DELETE"&&!path){await onChanged();navigate("/mine",{state:{message:"Notice deleted."}});return true;}
      setCurrentNotice(updated);setMessage(success);await onChanged();
      try{setMatches(await api("/items/"+id+"/matches",{token:null}));setMatchError("");}catch(e){setMatchError(e.message);}
      return true;
    }catch(e){setMessage(e.message);return false;}finally{setBusy(false);}
  };
  const handleSaveEdit=async e=>{e.preventDefault();if(await mutate("","PATCH",{title:editTitle,description:editDesc,location:editLocation,category:editCategory,date:editDate,kind:editKind},"Changes saved."))setIsEditing(false);};
  const handleMarkReturned=()=>mutate("","PATCH",{status:"returned"},"Marked returned.");
  const handleSubmitClaim=async e=>{e.preventDefault();if(await mutate("/claims","POST",{proof:claimProofText},"Claim submitted.")){setShowClaimForm(false);setClaimProofText("");}};
  const handleApproveClaim=claimId=>mutate("/claims/"+claimId,"PATCH",{status:"approved"},"Claim approved. Notice matched and competing pending claims rejected.");
  const handleRejectClaim=claimId=>mutate("/claims/"+claimId,"PATCH",{status:"rejected"},"Claim rejected.");
  const isOwner=currentUser&&currentUser.id===currentNotice?.reporterId;
  const existingClaim=currentUser&&currentNotice?.claims?.find(c=>c.claimantId===currentUser.id&&c.status!=="withdrawn");
  const handleWithdrawClaim=()=>mutate("/claims/"+existingClaim.id,"PATCH",{status:"withdrawn"},"Claim withdrawn.");
  if(loading||error||!currentNotice)return <NetworkState loading={loading} error={error||(!currentNotice&&!loading?"Notice not found.":"")} retry={refresh}/>;
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      {/* Breadcrumb */}
      <nav
        className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-muted"
        aria-label="Breadcrumb"
      >
        <Link to="/" className="hover:text-ink">
          Board
        </Link>{" "}
        <span className="text-brand-600">/</span>{" "}
        <span className="uppercase">{currentNotice.category || "Notice"}</span>
      </nav>

      {message&&<p role="status" className="mt-4 border border-line p-3">{message}</p>}
      {busy&&<p role="status" className="mt-3 text-sm">Saving to server…</p>}
      {/* Badges */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-[0.16em] text-white ${
            currentNotice.kind === "lost" ? "bg-brand-600" : "bg-accent-600"
          }`}
        >
          {currentNotice.kind}
        </span>
        <span className="inline-flex items-center border border-ink/20 px-2 py-0.5 font-display text-[11px] font-semibold uppercase tracking-wide text-ink">
          {currentNotice.status}
        </span>
      </div>

      {/* Main Content Layout */}
      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_300px]">
        <div>
          {isEditing ? (
            <form onSubmit={handleSaveEdit} className="space-y-4 border-2 border-ink bg-surface p-6">
              <h2 className="font-display text-lg font-bold uppercase tracking-tight text-ink">
                Edit Notice
              </h2>
              <div>
                <label className="block text-xs font-semibold uppercase text-muted">Title</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded border border-ink/20 bg-surface px-3 py-2 text-sm text-ink"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-muted">Location</label>
                <input
                  type="text"
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  className="w-full rounded border border-ink/20 bg-surface px-3 py-2 text-sm text-ink"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-muted">Description</label>
                <textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  rows="4"
                  className="w-full rounded border border-ink/20 bg-surface px-3 py-2 text-sm text-ink"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-xs uppercase text-muted">Kind<select className="mt-1 w-full border border-line p-2" value={editKind} onChange={e=>setEditKind(e.target.value)}><option value="lost">Lost</option><option value="found">Found</option></select></label>
                <label className="text-xs uppercase text-muted">Category<input required className="mt-1 w-full border border-line p-2" value={editCategory} onChange={e=>setEditCategory(e.target.value)}/></label>
                <label className="text-xs uppercase text-muted">Date<input required type="date" className="mt-1 w-full border border-line p-2" value={editDate} onChange={e=>setEditDate(e.target.value)}/></label>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit" disabled={busy}
                  className="rounded bg-brand-600 px-4 py-2 font-display text-xs font-semibold uppercase text-white"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="rounded border border-ink/25 px-4 py-2 font-display text-xs font-semibold uppercase text-ink"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <h1 className="font-display text-4xl font-bold uppercase tracking-tight text-ink">
                {currentNotice.title}
              </h1>
              <p className="mt-1.5 text-sm text-muted">
                {currentNotice.kind === "found" ? "Found" : "Lost"} {currentNotice.date} &middot; {currentNotice.location}
              </p>
              <div className="mt-6 border border-line bg-surface p-5 text-sm text-ink/90 whitespace-pre-wrap">
                {currentNotice.description}
              </div>
            </>
          )}
        </div>

        {/* Photo Box Placeholder */}
        <div className="flex h-56 items-center justify-center border-2 border-dashed border-ink/20 bg-surface text-xs font-semibold uppercase tracking-wider text-muted">
          {currentNotice.photo?<img className="h-full w-full object-contain" src={currentNotice.photo} alt={currentNotice.title}/>: "No photo provided"}
        </div>
      </div>

      {/* VARIANT 1: Owner Toolbar & Claims List */}
      {isOwner && (
        <>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-2 border-ink bg-surface px-5 py-4">
            <p className="text-sm font-medium text-ink">
              <strong>You posted this.</strong> {currentNotice.claims?.length || 0} people say it is theirs.
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={busy} onClick={() => setIsEditing(!isEditing)}
                className="inline-flex items-center justify-center rounded border border-ink/25 bg-surface px-3 py-1.5 font-display text-xs font-semibold uppercase tracking-wide text-ink transition hover:bg-ink/5"
              >
                {isEditing ? "Close Editor" : "Edit notice"}
              </button>
              <button
                type="button"
                disabled={busy||!["open","matched"].includes(currentNotice.status)} onClick={handleMarkReturned}
                className="inline-flex items-center justify-center rounded bg-brand-600 px-3 py-1.5 font-display text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-brand-700"
              >
                Mark returned
              </button>
              {currentNotice.status==="open"&&<button disabled={busy} type="button" className="rounded border border-line px-3 py-1.5 text-xs uppercase" onClick={()=>mutate("","PATCH",{status:"expired"},"Notice expired.")}>Expire notice</button>}
              <button disabled={busy} type="button" className="rounded border border-brand-600 px-3 py-1.5 text-xs uppercase text-brand-700" onClick={()=>{if(window.confirm("Delete this notice and all its claims?"))mutate("","DELETE",undefined,"Notice deleted.");}}>Delete notice</button>
            </div>
          </div>

          <div className="mt-14">
            <div className="flex items-center justify-between border-b-2 border-ink pb-2">
              <h2 className="font-display text-2xl font-bold uppercase tracking-tight text-ink">
                Claims on this
              </h2>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Only you can see what they wrote
              </span>
            </div>

            <ul className="mt-5 space-y-4">
              {currentNotice.claims?.map((claim) => (
                <li
                  key={claim.id}
                  className={`border bg-surface p-5 transition ${
                    claim.status === "approved"
                      ? "border-2 border-accent-600 bg-accent-50"
                      : claim.status === "rejected"
                      ? "border-line opacity-60"
                      : "border-line"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-ink font-display text-xs font-bold text-paper">
                        {claim.initials}
                      </div>
                      <div>
                        <h3 className="font-display text-base font-bold uppercase tracking-tight text-ink">
                          {claim.name}
                        </h3>
                        <p className="mt-1 text-sm text-ink/80 italic">
                          &ldquo;{claim.proof}&rdquo;
                        </p>
                        <p className="mt-2 text-xs font-medium uppercase tracking-wider text-muted">
                          Claimed {claim.date}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {claim.status === "approved" ? (
                        <span className="inline-flex items-center border border-accent-600 bg-accent-50 px-3 py-1 font-display text-xs font-semibold uppercase tracking-wide text-accent-800">
                          Approved
                        </span>
                      ) : ["rejected","withdrawn"].includes(claim.status) ? (
                        <span className="inline-flex items-center border border-ink/15 px-3 py-1 font-display text-xs font-semibold uppercase tracking-wide text-muted line-through">
                          {claim.status}
                        </span>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={busy||currentNotice.status!=="open"} onClick={() => handleApproveClaim(claim.id)}
                            className="inline-flex items-center justify-center rounded bg-ink px-4 py-1.5 font-display text-xs font-semibold uppercase tracking-wide text-paper transition hover:bg-brand-900"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={busy||currentNotice.status!=="open"} onClick={() => handleRejectClaim(claim.id)}
                            className="inline-flex items-center justify-center rounded border border-ink/25 px-4 py-1.5 font-display text-xs font-semibold uppercase tracking-wide text-muted transition hover:bg-ink/5 hover:text-ink"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <p className="mt-8 text-xs text-muted">
              Approving one claim marks the notice matched and rejects the other automatically. There is no way to approve two.
            </p>
          </div>
        </>
      )}

      {/* VARIANT 2: Signed-In Non-Owner View */}
      {!isOwner && currentUser && (
        <div className="mt-8">
          {existingClaim ? (
            /* Pending Claim View */
            <div className="border-2 border-ink bg-surface p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-bold uppercase tracking-tight text-ink">
                    Your claim: {existingClaim.status}
                  </h3>
                  <p className="mt-1 text-sm text-muted">
                    Posted {existingClaim.date}.
                  </p>
                </div>
                {existingClaim.status==="pending"&&<button
                  disabled={busy} type="button"
                  onClick={handleWithdrawClaim}
                  className="inline-flex items-center justify-center rounded border border-ink/25 bg-surface px-4 py-2 font-display text-xs font-semibold uppercase tracking-wide text-muted transition hover:bg-ink/5 hover:text-ink"
                >
                  Withdraw claim
                </button>}
              </div>

              <div className="mt-6 border-t border-dashed border-line pt-4">
                <p className="font-display text-xs font-semibold uppercase tracking-wider text-muted">
                  Where to collect
                </p>
                <p className="mt-1 text-sm text-muted">
                  {currentNotice.contact? <>{currentNotice.contact.name} · {currentNotice.contact.email} · {currentNotice.contact.phone}</>: "Shown once the reporter approves you"}
                </p>
              </div>
            </div>
          ) : currentNotice.status!=="open" ? (<div className="border border-line p-5">This notice is {currentNotice.status}. No new claims are accepted.</div>) : (
            /* Claim Submission View */
            <div className="border-2 border-ink bg-surface p-6">
              {!showClaimForm ? (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display text-lg font-bold uppercase tracking-tight text-ink">
                      Think this is yours?
                    </h3>
                    <p className="mt-1 text-sm text-muted">
                      {currentNotice.claimsCount} people have claimed this. You cannot see what they said, and they cannot see you.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowClaimForm(true)}
                    className="inline-flex items-center justify-center rounded bg-ink px-4 py-2.5 font-display text-sm font-semibold uppercase tracking-wide text-paper transition hover:bg-brand-900"
                  >
                    Claim this item
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitClaim} className="space-y-4">
                  <h3 className="font-display text-lg font-bold uppercase tracking-tight text-ink">
                    Submit proof of ownership
                  </h3>
                  <p className="text-sm text-muted">
                    Provide details only the owner would know (scratches, stickers, fob details).
                  </p>
                  <textarea
                    rows="3"
                    value={claimProofText}
                    onChange={(e) => setClaimProofText(e.target.value)}
                    placeholder="Describe specific details..."
                    className="w-full rounded border border-ink/20 bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-ink focus:outline-none"
                    required
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit" disabled={busy}
                      className="rounded bg-brand-600 px-4 py-2 font-display text-xs font-semibold uppercase text-white hover:bg-brand-700"
                    >
                      Submit claim
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowClaimForm(false)}
                      className="rounded border border-ink/25 px-4 py-2 font-display text-xs font-semibold uppercase text-ink"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      )}

      <section className="mt-12 border-t-2 border-ink pt-5">
        <h2 className="font-display text-2xl font-bold uppercase">Possible matches</h2>
        {matchError?<p role="alert">{matchError} <button onClick={refresh} className="underline">Retry</button></p>:matches.length?<ul className="mt-4 space-y-3">{matches.map(({item,score})=><li key={item.id} className="border border-line bg-surface p-4"><Link className="font-bold underline" to={"/item/"+item.id}>{item.title}</Link><p className="text-sm text-muted">{item.location} · {item.date} · match {score}/4</p></li>)}</ul>:<p className="mt-3 text-muted">No matching open notices.</p>}
        <Link to={"/matches?item="+id} className="mt-3 inline-block underline">View matches page</Link>
      </section>
      {/* VARIANT 3: Signed-Out View */}
      {!currentUser && (
        <div className="mt-8 border-2 border-ink bg-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-bold uppercase tracking-tight text-ink">
                Sign in to claim something from the board.
              </h3>
              <p className="mt-1 text-sm text-muted">
                Accounts use your university email address.
              </p>
            </div>
            <Link
              to="/auth"
              className="inline-flex items-center justify-center rounded bg-ink px-4 py-2.5 font-display text-sm font-semibold uppercase tracking-wide text-paper transition hover:bg-brand-900"
            >
              Sign in
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}