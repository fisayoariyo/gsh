import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import Community from './Community';
import './style.css';

const initialPrompt = 'What are you working towards this month?';

function Logo() {
  return <a className="logo" href="/" aria-label="Motion home"><img src="/motion-logo-transparent.png" alt="Motion · Keep moving"/></a>;
}

function Icon({name}) {
  return <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {name === 'meet' ? <><circle cx="17" cy="15" r="6"/><circle cx="33" cy="20" r="5"/><path d="M5 36c0-8 5-12 12-12s12 4 12 12M28 29c7-3 15 1 15 8"/></> :
    <><path d="M8 9h32v23H23l-9 7v-7H8z"/><path d="M19 17c0-5 12-5 12 1 0 4-7 4-7 9"/><path d="M24 29h.1"/></>}
  </svg>;
}

function StepIcon({name}) {
  const paths = {
    meet: <><circle cx="13" cy="13" r="3"/><circle cx="23" cy="13" r="3"/><path d="M6 26c0-4 3-7 7-7s7 3 7 7M18 20c4-2 9 1 9 6"/></>,
    ask: <><path d="M7 7h22v18H17l-6 4v-4H7z"/><path d="M14 14c0-4 8-4 8 0 0 3-4 3-4 6M18 23h.01"/></>,
    track: <><circle cx="18" cy="18" r="11"/><path d="m12 18 4 4 8-9"/></>,
    pass: <><path d="M7 24h10c5 0 8-3 8-8V9"/><path d="m19 15 6-6 6 6"/></>,
  };
  return <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function Signup({dialog, setDialog, intent, prompt}) {
  const ref = useRef(null);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [role, setRole] = useState('member');
  useEffect(() => {
    if (dialog && !ref.current.open) ref.current.showModal();
    if (!dialog && ref.current.open) ref.current.close();
  }, [dialog]);
  async function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setStatus('loading'); setError('');
    try {
      const response = await fetch(intent === 'answer' ? '/api/answers' : '/api/join', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({
        name: form.get('name'), email: form.get('email'), country: form.get('country'),
        role, answer: form.get('answer') || '', consent: form.get('consent') === 'on'
      })});
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save your signup.');
      setStatus('success');
    } catch (err) {setError(err.message); setStatus('idle');}
  }
  function close() {setDialog(false); setStatus('idle'); setError(''); setRole('member');}
  return <dialog ref={ref} onCancel={close} onClick={e => {if(e.target === ref.current) close();}}>
    <div className="dialog-inner">
      <button className="close" type="button" onClick={close} aria-label="Close signup">×</button>
      {status === 'success' ? <div className="success">
        <span className="eyebrow">Founding community</span>
        <h2>{intent === 'answer' ? 'Answer received.' : 'You’re on the list.'}</h2>
        <p>{intent === 'answer' ? 'Your answer is waiting for review before it appears on the community page.' : 'Your signup has been saved. We’ll use your email to share Motion launch updates.'}</p>
        <button className="button" onClick={close}>Done</button>
      </div> : <>
        <span className="eyebrow">Free forever</span>
        <h2>{intent === 'answer' ? 'Share your answer.' : 'Join Motion.'}</h2>
        <p>{intent === 'answer' ? 'Add your voice to this week’s community question.' : 'Join the founding list and hear when the community opens.'}</p>
        <form onSubmit={submit}>
          <label>First name<input name="name" autoComplete="given-name" required maxLength="60"/></label>
          {intent !== 'answer' && <>
          <label>Email address<input name="email" type="email" autoComplete="email" required maxLength="254"/></label>
          <label>Country<input name="country" autoComplete="country-name" required maxLength="80"/></label>
          <label>I’m here to<select value={role} onChange={e => setRole(e.target.value)}>
            <option value="member">Pursue my goals</option><option value="mentor">Share my experience as a mentor</option><option value="both">Do both</option>
          </select></label></>}
          {intent === 'answer' && <label>{prompt}<textarea name="answer" maxLength="600" required rows="3"/>
            <small>Your answer will be reviewed before it is shared publicly with your first name.</small></label>}
          <label className="consent"><input type="checkbox" name="consent" required/> <span>{intent === 'answer' ? 'I agree to share my first name and answer publicly after review.' : 'I agree to receive Motion launch updates by email.'}</span></label>
          {error && <p role="alert" className="error">{error}</p>}
          <button className="button" disabled={status === 'loading'}>{status === 'loading' ? 'Saving…' : intent === 'answer' ? 'Send answer for review' : 'Join the free community'}</button>
        </form>
      </>}
    </div>
  </dialog>;
}

function App() {
  const isCommunity = window.location.pathname.replace(/\/$/, '') === '/community';
  const isFounding = window.location.pathname.replace(/\/$/, '') === '/founding';
  useEffect(() => {
    document.title = isCommunity ? 'Community | Motion' : isFounding ? 'Founding community | Motion' : 'Motion — A free community for your journey';
  }, [isFounding]);
  const [dialog, setDialog] = useState(false);
  const [intent, setIntent] = useState('join');
  const [posts, setPosts] = useState([]);
  const [prompt, setPrompt] = useState(initialPrompt);
  const [boardError, setBoardError] = useState(false);
  useEffect(() => {
    fetch('/api/community').then(r => {if (!r.ok) throw new Error(); return r.json();})
      .then(data => {setPosts(data.posts); setPrompt(data.prompt);}).catch(() => setBoardError(true));
  }, []);
  function open(kind = 'join') {setIntent(kind); setDialog(true);}
  return <>
    <header id="top">
      <div className="nav shell"><Logo/>
        <nav aria-label="Main navigation"><a href="/#how">How it works</a><a href="/community" aria-current={isCommunity ? 'page' : undefined}>Community</a><a href="/founding">Founding community</a></nav>
        <button className="button nav-button" onClick={() => open()}>Join Motion <span aria-hidden="true">↗</span></button>
      </div>
    </header>
    <main>
      {!isFounding && !isCommunity && <>
      <section className="hero shell">
        <div className="hero-copy">
          <div className="eyebrow"><span className="dash"/> A free global community</div>
          <h1>Someone has been where you’re going.</h1>
          <p>Motion is where the ones on the way meet the ones ahead. You don’t need to have it all figured out. You just need to keep moving.</p>
          <div className="hero-actions"><button className="button" onClick={() => open()}>Join the free community <span aria-hidden="true">↗</span></button>
          </div>
          <div className="free-note"><span className="dot"/> Free to join. Free forever.</div>
        </div>
        <div className="hero-art">
          <div className="hero-preview" aria-label="Illustrative preview of Motion Wall and Chat">
            <div className="preview-card preview-back"><small>MOTION WALL · TODAY</small><strong>Day 14 of reading.</strong><span>One chapter at a time.</span></div>
            <div className="preview-card preview-mid"><small>MOTION WALL · TODAY</small><strong>45 minutes on the road.</strong><span>Showing up counts.</span></div>
            <div className="preview-card preview-front"><small>MOTION WALL · DAILY UPDATE</small><strong>Shipped the next version.</strong><span>A small step toward launch.</span><b>● 3 day streak</b></div>
            <div className="preview-chat"><small>CHAT</small><span>That is progress. Keep going ↗</span></div>
          </div>
          <span className="art-caption">Illustrative member activity</span>
        </div>
      </section>
      <section className="how" id="how">
        <div className="shell how-inner">
          <div className="section-intro"><span className="eyebrow">What we’re building</span><h2>Move forward together.</h2><p>Everyone is working toward something: a business, a skill, a better life. Motion is a place to learn from people who have been where you’re going, share your progress and help the next person along.</p></div>
          <div className="features">
            <article><span className="step-number"><StepIcon name="meet"/></span><div><h3>Meet</h3><p>Find people a few steps ahead of you, by goal, field and city.</p></div></article>
            <article><span className="step-number"><StepIcon name="ask"/></span><div><h3>Ask</h3><p>Share the challenge you’re stuck on and hear from people who have faced it.</p></div></article>
            <article><span className="step-number"><StepIcon name="track"/></span><div><h3>Track</h3><p>Write down your goal, daily steps and setbacks on the Motion Wall. See how far you’ve come.</p></div></article>
            <article><span className="step-number"><StepIcon name="pass"/></span><div><h3>Pass it on</h3><p>When you’ve learned something, help the next person with their question.</p></div></article>
          </div>
        </div>
      </section>
      </>}
      {isCommunity && <Community/>}
      {isFounding && <>
      <section className="founding-intro shell">
        <span className="eyebrow"><span className="dash"/> Free forever</span>
        <h1>Founding community.</h1>
        <p>Help shape Motion while we build the app. Join the founding list or share what you’re working on.</p>
        <button className="button" onClick={() => open()}>Join the free community <span aria-hidden="true">↗</span></button>
      </section>
      <section className="founding shell">
        <div><span className="eyebrow">Founding community</span><h2>Start the conversation.</h2>
          <p>While we build the app, join the founding list and share your answer to our community question.</p>
          <button className="button outline" onClick={() => open('answer')}>Answer the question <span aria-hidden="true">↗</span></button>
        </div>
        <div className="prompt-card">
          <span className="eyebrow">Community question</span><h3>{prompt}</h3>
          <p>Share your experience in your own words. Answers are reviewed before publication.</p>
          {posts.length > 0 && <ul className="answers">{posts.map(p => <li key={p.id}><strong>{p.name}</strong><p>{p.answer}</p></li>)}</ul>}
          {boardError && <small>Community answers are temporarily unavailable.</small>}
        </div>
      </section>
      </>}
    </main>
    <footer><div className="shell footer-inner">
      <div className="footer-brand"><Logo/><span>A <em>moving</em> man will surely meet his <em>luck</em>.</span></div>
      <div className="footer-links">
        <div className="footer-contact"><a href="/community">Community</a><a href="/founding">Founding community</a><a href="mailto:motiongsh@gmail.com">Email us</a></div>
        <div className="social-links" aria-label="Motion social media">
          <a href="https://www.instagram.com/gshmotion/" target="_blank" rel="noopener noreferrer">Instagram</a>
          <a href="https://x.com/gshmotion" target="_blank" rel="noopener noreferrer">X</a>
        </div>
      </div>
      <small className="footer-copy">© {new Date().getFullYear()} Motion</small>
    </div></footer>
    <Signup dialog={dialog} setDialog={setDialog} intent={intent} prompt={prompt}/>
  </>;
}
createRoot(document.getElementById('root')).render(<App/>);

