import React, {useEffect, useMemo, useState} from 'react';
import {createClient} from '@supabase/supabase-js';
import PrototypeCommunity from './PrototypeCommunity';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const db = url && key ? createClient(url,key) : null;
const utcDay = (date = new Date()) => date.toISOString().slice(0,10);
const dayBefore = day => utcDay(new Date(new Date(day+'T12:00:00Z').getTime()-86400000));
function streakFor(days) {
  const set = new Set(days);
  let day = utcDay(), count = 0;
  if (!set.has(day)) day = dayBefore(day);
  while (set.has(day)) {count++; day=dayBefore(day);}
  return count;
}
function Calendar({days}) {
  const marked = new Set(days);
  const today = new Date();
  const year=today.getUTCFullYear(), month=today.getUTCMonth();
  const first = new Date(Date.UTC(year,month,1));
  const offset = (first.getUTCDay()+6)%7;
  const length = new Date(Date.UTC(year,month+1,0)).getUTCDate();
  return <div className="calendar">
    <strong>{first.toLocaleString('en',{month:'long',year:'numeric',timeZone:'UTC'})}</strong>
    <div className="calendar-grid">
      {['M','T','W','T','F','S','S'].map((d,i)=><small key={'w'+i}>{d}</small>)}
      {Array.from({length:offset},(_,i)=><span key={'b'+i}/>)}
      {Array.from({length},(_,i)=>{
        const day=utcDay(new Date(Date.UTC(year,month,i+1)));
        return <span key={day} className={marked.has(day)?'marked':''} aria-label={day+(marked.has(day)?' checked in':'')}>{i+1}</span>;
      })}
    </div>
  </div>;
}
function LiveCommunity() {
  const [user,setUser]=useState(null), [ready,setReady]=useState(false);
  const [tab,setTab]=useState('wall'), [profile,setProfile]=useState(null);
  const [wall,setWall]=useState([]), [chat,setChat]=useState([]), [list,setList]=useState([]);
  const [days,setDays]=useState([]), [notice,setNotice]=useState(''), [busy,setBusy]=useState(false);
  const [editing,setEditing]=useState(false), [email,setEmail]=useState('');
  const [name,setName]=useState(''), [goal,setGoal]=useState(''), [opt,setOpt]=useState(false);
  const [post,setPost]=useState(''), [message,setMessage]=useState('');
  const streak=useMemo(()=>streakFor(days),[days]);
  useEffect(()=>{
    if (!db) {setReady(true);return;}
    let active=true;
    db.auth.getSession().then(({data})=>{if(active){setUser(data.session?.user||null);setReady(true);}});
    const {data}=db.auth.onAuthStateChange((_event,session)=>{setUser(session?.user||null);setReady(true);});
    return ()=>{active=false;data.subscription.unsubscribe();};
  },[]);
  async function load() {
    if (!db || !user) return;
    const results=await Promise.all([
      db.from('motion_profiles').select('*').eq('id',user.id).maybeSingle(),
      db.from('motion_wall').select('id,author,body,day,created_at,motion_profiles(name,goal)').order('created_at',{ascending:false}).limit(50),
      db.from('motion_chat').select('id,author,body,created_at,motion_profiles(name)').order('created_at',{ascending:false}).limit(100),
      db.from('motion_wall').select('day').eq('author',user.id).order('day',{ascending:false}).limit(10000),
      db.rpc('motion_list')
    ]);
    const error=results.find(r=>r.error);
    if(error) {setNotice('Community storage is unavailable. Please try again later.');return;}
    const [p,w,c,d,l]=results.map(r=>r.data);
    setProfile(p);setWall(w||[]);setChat((c||[]).reverse());setDays((d||[]).map(x=>x.day));setList(l||[]);
  }
  useEffect(()=>{if(user) load(); else {setProfile(null);setWall([]);setChat([]);setDays([]);}},[user?.id]);
  useEffect(()=>{
    if(!user || tab!=='chat') return;
    const timer=setInterval(()=>load(),15000);
    return ()=>clearInterval(timer);
  },[user?.id,tab]);
  async function run(fn,success) {
    setBusy(true);setNotice('');
    try {const result=await fn(); if(result.error) throw result.error; if(success) await success();}
    catch(e){setNotice(e.message || 'Something went wrong. Please try again.');}
    finally{setBusy(false);}
  }
  function login(e) {
    e.preventDefault();
    run(()=>db.auth.signInWithOtp({email,options:{emailRedirectTo:window.location.origin+'/community'}}),
      ()=>setNotice('Check your email for your secure sign-in link.'));
  }
  function save(e) {
    e.preventDefault();
    run(()=>db.rpc('motion_save_profile',{p_name:name,p_goal:goal,p_opt_in:opt}),async()=>{setEditing(false);await load();setNotice('Profile saved.');});
  }
  function edit() {setName(profile?.name||'');setGoal(profile?.goal||'');setOpt(profile?.list_opt_in||false);setEditing(true);}
  function checkIn(e) {
    e.preventDefault();
    run(()=>db.rpc('motion_check_in',{p_body:post}),async()=>{setPost('');await load();setNotice('Your daily update was shared.');});
  }
  function send(e) {
    e.preventDefault();
    run(()=>db.rpc('motion_send_chat',{p_body:message}),async()=>{setMessage('');await load();});
  }
  return <div className="community-page shell">
    <span className="eyebrow"><span className="dash"/> Motion community</span>
    <h1>Community.</h1>
    {!db ? <p className="notice">Community sign-in is being set up. Please check back soon.</p> :
      !ready ? <p>Loading community…</p> : !user ? <section className="community-card">
        <h2>Sign in to Motion</h2><p>Enter your email to receive a secure sign-in link. Your account is free.</p>
        <form onSubmit={login}><label>Email address<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
        <button className="button" disabled={busy}>Send sign-in link</button></form>
      </section> : <>
      <div className="community-toolbar">
        <div className="community-tabs" aria-label="Community sections">
          {['wall','chat'].map(t=><button key={t} aria-pressed={tab===t} onClick={()=>{setTab(t);setNotice('');}}>{t==='wall'?'Wall':'Chat'}</button>)}
        </div>
        <button className="text-link" onClick={()=>run(()=>db.auth.signOut(),()=>{setNotice('Signed out.');setEditing(false);})}>Sign out</button>
      </div>
      {(!profile || editing) ? <section className="community-card">
        <h2>{profile?'Edit your profile':'Complete your profile'}</h2>
        <form onSubmit={save}>
          <label>Display name<input required maxLength={60} value={name} onChange={e=>setName(e.target.value)}/></label>
          <label>What are you working toward?<textarea required maxLength={240} value={goal} onChange={e=>setGoal(e.target.value)}/></label>
          <label className="consent"><input type="checkbox" checked={opt} onChange={e=>setOpt(e.target.checked)}/><span>Include me in the Motion List when I reach a 3-day streak.</span></label>
          <small>Your name and goal are visible to signed-in members.</small>
          <button className="button" disabled={busy}>Save profile</button>
          {profile && <button type="button" className="text-link" onClick={()=>setEditing(false)}>Cancel</button>}
        </form>
      </section> : tab==='wall' ? <div className="community-layout">
        <div>
          <section className="community-card"><span className="eyebrow">Daily update</span><h2>Share your progress.</h2>
            {days.includes(utcDay()) ? <p>You’ve already checked in today. Come back tomorrow to continue your streak.</p> :
            <form onSubmit={checkIn}><label>What step did you take today?<textarea required maxLength={1000} rows={4} value={post} onChange={e=>setPost(e.target.value)}/></label>
            <button className="button" disabled={busy}>Post to Wall</button></form>}
          </section>
          <section className="wall-feed"><h2>Motion Wall</h2>
            {wall.length===0 && <p>Be the first to share a daily update.</p>}
            {wall.map(p=><article className="community-card" key={p.id}>
              <strong>{p.motion_profiles?.name || 'Member'}</strong><small> · {p.day}</small>
              <p className="goal-line">Goal · {p.motion_profiles?.goal}</p><p className="post-body">{p.body}</p>
            </article>)}
          </section>
        </div>
        <aside>
          <section className="community-card"><span className="eyebrow">Your progress</span>
            <h3>{streak} day{streak===1?'':'s'} streak</h3><Calendar days={days}/>
            <p>{[3,5,7,30].filter(n=>streak>=n).length ? 'Milestones reached · '+[3,5,7,30].filter(n=>streak>=n).join(', ')+' days' : 'Your first milestone is 3 consecutive days.'}</p>
            <button className="text-link" onClick={edit}>Edit profile</button>
          </section>
          <section className="community-card"><span className="eyebrow">Consistency</span><h3>Motion List</h3>
            <p>Members who opt in and have at least a 3-day streak.</p>
            {list.length ? <ul>{list.map(p=><li key={p.id}>{p.name} · {p.streak} days</li>)}</ul> : <small>No members on the list yet.</small>}
          </section>
        </aside>
      </div> : <section className="community-card chat-card">
        <h2>Community Chat</h2><p>Talk with other signed-in Motion members.</p>
        <div className="chat-messages" aria-live="polite">
          {!chat.length && <p>No messages yet. Start the conversation.</p>}
          {chat.map(m=><article key={m.id}><strong>{m.motion_profiles?.name || 'Member'}</strong> <small>{new Date(m.created_at).toLocaleString()}</small><p className="post-body">{m.body}</p></article>)}
        </div>
        <form onSubmit={send}><label>Message<textarea required maxLength={500} value={message} onChange={e=>setMessage(e.target.value)}/></label>
        <button className="button" disabled={busy}>Send message</button></form>
      </section>}
    </>}
    {notice && <p className="notice" role="status">{notice}</p>}
  </div>;
}
export default function Community() {
  return db ? <LiveCommunity/> : <PrototypeCommunity/>;
}
