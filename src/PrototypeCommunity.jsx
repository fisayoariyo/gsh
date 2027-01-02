import React, {useState} from 'react';

const topics = ['Work & craft', 'Health & wellbeing', 'Life & relationships'];
const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = n => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
const samplePosts = [
  {id:1, name:'Amara', goal:'Build a small design studio', body:'Sent my first proposal today. It took longer than I expected, but I sent it.', day:daysAgo(0), reactions:{}},
  {id:2, name:'Tobi', goal:'Show up more for my children', body:'Put my phone away for dinner and listened to their stories.', day:daysAgo(0), reactions:{}},
  {id:3, name:'Lena', goal:'Run my first 10K', body:'A short run before work. I almost skipped it, and I am glad I went.', day:daysAgo(1), reactions:{}},
];
const sampleChat = [
  {id:1, name:'Amara', topic:'Work & craft', body:'How do you decide when a project is ready to share?'},
  {id:2, name:'Tobi', topic:'Life & relationships', body:'A small win today: I made time for the school pickup.'},
  {id:3, name:'Lena', topic:'Health & wellbeing', body:'Anyone else beginning a running routine this month?'},
];
const starters = [
  {name:'Amara', active:24, streak:8},
  {name:'Lena', active:24, streak:6},
  {name:'Tobi', active:19, streak:5},
];
const reactions = ['Keep going', 'Celebrate', 'Inspired'];
function Calendar({posted, grace}) {
  const now = new Date();
  const first = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const count = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth()+1, 0)).getUTCDate();
  const offset = (first.getUTCDay()+6)%7;
  return <div className="calendar"><strong>{first.toLocaleString('en',{month:'long',year:'numeric',timeZone:'UTC'})}</strong>
    <div className="calendar-grid">
      {['M','T','W','T','F','S','S'].map((d,i)=><small key={i}>{d}</small>)}
      {Array.from({length:offset},(_,i)=><span key={'blank'+i}/>)}
      {Array.from({length:count},(_,i)=>{
        const day = new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),i+1)).toISOString().slice(0,10);
        return <span key={day} className={posted.includes(day)?'marked':grace===day?'grace':''} title={posted.includes(day)?'Posted':grace===day?'Grace day':'No update'}>{i+1}</span>;
      })}
    </div>
    <small>Orange = update · Outline = grace day</small>
  </div>;
}
export default function PrototypeCommunity() {
  const [tab,setTab]=useState('Wall');
  const [signedIn,setSignedIn]=useState(false);
  const [loginOpen,setLoginOpen]=useState(false);
  const [email,setEmail]=useState('');
  const [name,setName]=useState('You');
  const [goal,setGoal]=useState('Build something meaningful');
  const [posts,setPosts]=useState(samplePosts);
  const [chat,setChat]=useState(sampleChat);
  const [posted,setPosted]=useState([daysAgo(2),daysAgo(1)]);
  const [grace,setGrace]=useState('');
  const [optIn,setOptIn]=useState(true);
  const [wallText,setWallText]=useState('');
  const [chatText,setChatText]=useState('');
  const [chatTopic,setChatTopic]=useState(topics[0]);
  const [filter,setFilter]=useState('All conversations');
  const [suggestion,setSuggestion]=useState('');
  const [suggestions,setSuggestions]=useState([]);
  const [notice,setNotice]=useState('');
  const active=posted.length;
  const streak=posted.includes(today()) ? 3 : grace===daysAgo(1) ? 2 : 2;
  const list=[...starters,...(optIn && active>=3?[{name,active,streak}]:[])].sort((a,b)=>b.active-a.active||b.streak-a.streak||a.name.localeCompare(b.name));
  let previous;
  const ranked=list.map((item,i)=>{const rank=previous && previous.active===item.active && previous.streak===item.streak?previous.rank:i+1; previous={...item,rank};return {...item,rank};});
  const myRank=ranked.find(item=>item.name===name)?.rank;
  function openLogin() {
    setLoginOpen(true);
    requestAnimationFrame(()=>document.getElementById('preview-login')?.scrollIntoView({behavior:'smooth',block:'center'}));
  }
  function addPost(event) {
    event.preventDefault();
    if(posted.includes(today())) {setNotice('You have already shared a daily update today.');return;}
    setPosts([{id:Date.now(),name,goal,body:wallText.trim(),day:today(),reactions:{}},...posts]);
    setPosted([today(),...posted]);setWallText('');
    setNotice(optIn?'You reached a 3-day streak and entered the Motion List. An entry email is part of the planned live version.':'Your daily update is on the Wall.');
  }
  function react(id,label) {
    if(!signedIn) {openLogin();return;}
    setPosts(posts.map(p=>p.id===id?{...p,reactions:{...p.reactions,[label]:!p.reactions[label]}}:p));
  }
  function sendChat(event) {
    event.preventDefault();
    setChat([...chat,{id:Date.now(),name,topic:chatTopic,body:chatText.trim()}]);setChatText('');
    setFilter('All conversations');
  }
  function sendSuggestion(event) {
    event.preventDefault();setSuggestions([...suggestions,suggestion.trim()]);setSuggestion('');setNotice('Suggestion added to this preview.');
  }
  return <div className="community-page shell prototype">
    <div className="prototype-heading"><div><span className="eyebrow"><span className="dash"/> Motion community</span><h1>Keep moving, together.</h1></div><div className="prototype-account"><span className="prototype-label">Interactive preview · sample activity</span>{signedIn?<button className="subtle-button" type="button" onClick={()=>{setSignedIn(false);setTab('Wall');setNotice('You left preview member mode.');}}>Log out</button>:<button className="button" type="button" onClick={openLogin}>Log in to preview</button>}</div></div>
    <p className="prototype-intro">Share a step toward your goal, encourage someone else and find a conversation that fits.</p>
    {loginOpen && !signedIn && <section className="community-card preview-login" id="preview-login"><span className="eyebrow">Preview member access</span><h2>Join the conversation.</h2><p>Enter a name and email to explore the member journey. This preview does not verify your email or save an account.</p>
      <form onSubmit={e=>{e.preventDefault();setSignedIn(true);setLoginOpen(false);setTab('Profile');setNotice('Preview member mode is on. Add your goal to your profile.');}}>
        <label>Display name<input required maxLength={60} value={name==='You'?'':name} onChange={e=>setName(e.target.value)}/></label>
        <label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
        <div className="login-actions"><button className="button">Continue to profile</button><button className="subtle-button" type="button" onClick={()=>setLoginOpen(false)}>Cancel</button></div>
      </form>
    </section>}
    <div className="community-tabs prototype-tabs" role="tablist" aria-label="Community">
      {['Wall','Chat',...(signedIn?['Profile']:[])].map(item=><button type="button" role="tab" aria-selected={tab===item} aria-pressed={tab===item} key={item} onClick={()=>{setTab(item);setNotice('');}}>{item}</button>)}
    </div>
    {notice && <p className="notice" role="status">{notice}</p>}
    {tab==='Wall' && <div className="community-layout">
      <div>
        {signedIn?<section className="community-card"><span className="eyebrow">Your daily step</span><h2>What did you do today?</h2><p>Small steps count.</p>
          {posted.includes(today())?<p>You shared an update today. Come back tomorrow to keep your streak going.</p>:
          <form onSubmit={addPost}><label>Daily update<textarea required maxLength={1000} rows={3} value={wallText} onChange={e=>setWallText(e.target.value)} placeholder="I took one step toward my goal…"/></label><button className="button">Share on the Wall</button></form>}
        </section>:<section className="community-card guest-invite"><h2>Your next step starts here.</h2><p>Read the Wall, then log in to share your progress and encourage members.</p><button type="button" className="button" onClick={openLogin}>Log in to participate</button></section>}
        <section className="wall-feed"><h2>Motion Wall</h2>{posts.map(p=><article className="community-card" key={p.id}>
          <strong>{p.name}</strong><small> · {p.day}</small><p className="goal-line">Working toward · {p.goal}</p><p className="post-body">{p.body}</p>
          <div className="reaction-row" aria-label={'React to '+p.name+' update'}>{reactions.map(label=><button type="button" key={label} aria-pressed={!!p.reactions[label]} onClick={()=>react(p.id,label)}>{label}</button>)}</div>
        </article>)}</section>
      </div>
      {signedIn && <aside>
        <section className="community-card"><span className="eyebrow">Your progress</span><h3>{streak} day streak</h3><p>{active} active days in this preview</p><Calendar posted={posted} grace={grace}/>
          <button className="subtle-button" type="button" disabled={!!grace||posted.includes(today())} onClick={()=>{setGrace(daysAgo(0));setNotice('Grace day used in this preview. It protects your streak, but does not count for Motion List ranking.');}}>Use a grace day</button>
          <small>One free grace day every 28 days. It protects your streak and does not count as an active day.</small>
        </section>
        <section className="community-card"><span className="eyebrow">Global consistency</span><h3>Motion List</h3><p>Ranked by active days in the last 28 days, then current streak. Members tied on both share a rank.</p>
          <ol className="motion-list">{ranked.map(item=><li key={item.name}><b>#{item.rank}</b><span>{item.name}</span><small>{item.active} days · {item.streak} streak</small></li>)}</ol>
          <p>{myRank?'Your position is #'+myRank+'.':'Post on three days to enter the list if you opt in.'}</p>
        </section>
      </aside>}
    </div>}
    {tab==='Chat' && <section className="community-card prototype-chat"><span className="eyebrow">Community Chat</span><h2>Every conversation has a place.</h2>
      <div className="topic-filters" aria-label="Filter conversations">{['All conversations',...topics].map(item=><button type="button" key={item} aria-pressed={filter===item} onClick={()=>setFilter(item)}>{item}</button>)}</div>
      <div className="chat-messages">{chat.filter(m=>filter==='All conversations'||m.topic===filter).map(m=><article key={m.id}><div><strong>{m.name}</strong><small className="topic-tag">{m.topic}</small></div><p className="post-body">{m.body}</p></article>)}</div>
      {signedIn?<form onSubmit={sendChat}><label>Conversation topic<select value={chatTopic} onChange={e=>setChatTopic(e.target.value)}>{topics.map(item=><option key={item}>{item}</option>)}</select></label>
        <label>Your message<textarea required maxLength={500} rows={3} value={chatText} onChange={e=>setChatText(e.target.value)} placeholder="Ask a question or share a thought…"/></label><button className="button">Send to Chat</button></form>
      :<div className="guest-invite"><p>Log in to join a conversation.</p><button type="button" className="button" onClick={openLogin}>Log in to chat</button></div>}
    </section>}
    {tab==='Profile' && <div className="profile-grid"><section className="community-card"><span className="eyebrow">Your profile</span><h2>What are you working toward?</h2>
      <form onSubmit={e=>{e.preventDefault();setNotice('Profile updated in this preview.');}}><label>Display name<input required maxLength={60} value={name} onChange={e=>setName(e.target.value)}/></label>
        <label>Your goal<textarea required maxLength={240} rows={3} value={goal} onChange={e=>setGoal(e.target.value)}/></label>
        <label className="consent"><input type="checkbox" checked={optIn} onChange={e=>setOptIn(e.target.checked)}/><span>Include me in the Motion List when I qualify.</span></label><button className="button">Save profile</button></form>
      </section><section className="community-card"><span className="eyebrow">Help shape Motion</span><h2>Suggestion box</h2><p>Suggest a new Chat topic or tell us what would make Motion better.</p>
        <form onSubmit={sendSuggestion}><label>Your suggestion<textarea required maxLength={500} rows={4} value={suggestion} onChange={e=>setSuggestion(e.target.value)}/></label><button className="button">Add suggestion</button></form>
        {suggestions.length>0 && <p>{suggestions.length} suggestion{suggestions.length===1?'':'s'} added in this preview.</p>}
      </section></div>}
    <p className="prototype-footnote">Preview access does not verify identity or create an account. Your changes are not saved when you leave this page. Secure sign-in, live member data and emails will be connected in the backend phase.</p>
  </div>;
}
