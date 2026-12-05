import React, { useState, useEffect, useCallback } from "react";
import { BrowserRouter as Router, Routes, Route, Link, NavLink } from "react-router-dom";
import { api } from "./api";
import { NetworkState, SignInRequired } from "./components/NetworkState";

import { Board } from "./pages/Board";
import { Browse } from "./pages/Browse";
import { ItemDetail } from "./pages/ItemDetail";
import { Matches } from "./pages/Matches";
import { ReportNotice } from "./pages/ReportNotice";
import { MyNotices } from "./pages/MyNotices";
import { MyClaims } from "./pages/MyClaims";
import { Auth } from "./pages/Auth";

export default function App() {
  const [notices,setNotices]=useState([]);
  const [currentUser,setCurrentUser]=useState(null);
  const [checking,setChecking]=useState(true);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const refresh=useCallback(async()=>{
    setLoading(true);setError("");
    try{setNotices(await api("/items",{token:null}));}
    catch(e){setError(e.message);}
    finally{setLoading(false);}
  },[]);
  useEffect(()=>{refresh();},[refresh]);
  useEffect(()=>{
    const expired=()=>{setCurrentUser(null);setMessage("Your session expired. Sign in again.");};
    window.addEventListener("mafqoud-session-expired",expired);
    if(localStorage.getItem("mafqoud-token")) api("/auth/me").then(setCurrentUser).catch(e=>setMessage(e.message)).finally(()=>setChecking(false));
    else setChecking(false);
    return ()=>window.removeEventListener("mafqoud-session-expired",expired);
  },[]);
  const handleLogin=(session)=>{
    if(session){localStorage.setItem("mafqoud-token",session.token);setCurrentUser(session.user);setMessage("Signed in successfully.");}
    else{localStorage.removeItem("mafqoud-token");setCurrentUser(null);setMessage("Signed out.");}
  };
  const handleAddNotice=async(newNotice)=>{
    await api("/items",{method:"POST",body:newNotice});
    setMessage("Notice posted successfully.");await refresh();
  };
  const protect=element=>checking?<NetworkState loading/>:currentUser?element:<SignInRequired/>;
  const list=element=>loading||error?<NetworkState loading={loading} error={error} retry={refresh}/>:element;
  return (
    <Router>
      <div className="bg-paper font-body text-ink min-h-screen flex flex-col antialiased">
        <header className="border-b-2 border-ink bg-paper">
          <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-4">
            <Link to="/" className="flex items-baseline gap-2.5">
              <span className="font-display text-2xl font-bold uppercase tracking-[-0.02em] text-ink">
                Mafqoud
              </span>
              <span className="hidden font-display text-[11px] uppercase tracking-[0.2em] text-brand-600 sm:inline">
                Somebody has it
              </span>
            </Link>

            <nav className="ml-2 hidden gap-6 md:flex">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `font-display text-sm font-semibold uppercase tracking-wide ${
                    isActive
                      ? "text-ink underline decoration-brand-600 decoration-2 underline-offset-[6px]"
                      : "text-muted hover:text-ink"
                  }`
                }
              >
                The board
              </NavLink>
              <NavLink
                to="/browse"
                className={({ isActive }) =>
                  `font-display text-sm font-semibold uppercase tracking-wide ${
                    isActive
                      ? "text-ink underline decoration-brand-600 decoration-2 underline-offset-[6px]"
                      : "text-muted hover:text-ink"
                  }`
                }
              >
                Browse
              </NavLink>
              <NavLink
                to="/matches"
                className={({ isActive }) =>
                  `font-display text-sm font-semibold uppercase tracking-wide ${
                    isActive
                      ? "text-ink underline decoration-brand-600 decoration-2 underline-offset-[6px]"
                      : "text-muted hover:text-ink"
                  }`
                }
              >
                Matches
              </NavLink>
              <NavLink
                to="/report"
                className={({ isActive }) =>
                  `font-display text-sm font-semibold uppercase tracking-wide ${
                    isActive
                      ? "text-ink underline decoration-brand-600 decoration-2 underline-offset-[6px]"
                      : "text-muted hover:text-ink"
                  }`
                }
              >
                Report
              </NavLink>
              <NavLink
                to="/mine"
                className={({ isActive }) =>
                  `font-display text-sm font-semibold uppercase tracking-wide ${
                    isActive
                      ? "text-ink underline decoration-brand-600 decoration-2 underline-offset-[6px]"
                      : "text-muted hover:text-ink"
                  }`
                }
              >
                Mine
              </NavLink>
            </nav>

            <span className="flex-1"></span>

            <Link
              to="/report"
              className="inline-flex items-center justify-center gap-2 rounded bg-brand-600 px-3 py-1.5 font-display text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-brand-700 hidden sm:inline-flex"
            >
              Report
            </Link>

            {/* Dynamic User Avatar */}
            <Link
              to="/auth"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-ink font-display text-xs font-bold text-paper"
              title={currentUser ? `Signed in as ${currentUser.name}` : "Sign In"}
            >
              {currentUser ? currentUser.initials : "IN"}
            </Link>
          </div>
        </header>

        <div className="flex-1">
          {message&&<div className="mx-auto mt-4 max-w-6xl border border-line bg-surface p-3 text-sm" role="status">{message} <button onClick={()=>setMessage("")} className="ml-2 underline">Dismiss</button></div>}
          <nav className="mx-auto flex max-w-6xl flex-wrap gap-4 px-4 py-3 text-xs font-semibold uppercase md:hidden"><Link to="/">Board</Link><Link to="/browse">Browse</Link><Link to="/matches">Matches</Link><Link to="/report">Report</Link><Link to="/mine">Mine</Link></nav>
          <Routes>
            <Route path="/" element={list(<Board notices={notices} />)} />
            <Route path="/browse" element={<Browse notices={notices} loading={loading} error={error} retry={refresh} />} />
            <Route
              path="/item/:id"
              element={
                <ItemDetail currentUser={currentUser} onChanged={refresh} />
              }
            />
            <Route path="/matches" element={list(<Matches notices={notices} />)} />
            <Route
              path="/report"
              element={protect(<ReportNotice onAddNotice={handleAddNotice} />)}
            />
            <Route path="/mine" element={protect(list(<MyNotices notices={notices} currentUser={currentUser} />))} />
            <Route path="/my-claims" element={protect(<MyClaims notices={notices} currentUser={currentUser} />)} />
            <Route path="/auth" element={checking?<NetworkState loading/>:<Auth onLogin={handleLogin} currentUser={currentUser} />} />
            <Route path="*" element={<main className="p-8">Page not found. <Link to="/">Back to board</Link></main>} />
          </Routes>
        </div>

        <footer className="mx-auto mt-20 max-w-6xl w-full border-t border-line px-4 py-8 text-xs text-muted">
          <span className="font-display font-bold tracking-wide">MAFQOUD</span>
          
        </footer>
      </div>
    </Router>
  );
}