import {createHmac} from 'node:crypto';
import {communityPrompt, currentWeek, validate} from '../community.mjs';

export default async function handler(req, res) {
  res.setHeader('Cache-Control','no-store');
  const action = req.query.action;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const configured = Boolean(url && key);
  const send = (status, data) => res.status(status).json(data);
  async function database(path, method = 'GET', data) {
    const response = await fetch(url.replace(/\/$/, '') + '/rest/v1/' + path, {
      method,
      headers: {apikey:key, Authorization:'Bearer ' + key, 'Content-Type':'application/json',
        ...(path.startsWith('rpc/') ? {} : {Prefer:path.startsWith('motion_members') ? 'resolution=ignore-duplicates,return=minimal' : 'return=minimal'})},
      body: data === undefined ? undefined : JSON.stringify(data)
    });
    if (!response.ok) throw new Error('Database request failed');
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  }
  try {
    if (action === 'community' && req.method === 'GET') {
      const posts = configured ? await database('motion_answers?select=id,name,answer&approved=eq.true&week=eq.' + currentWeek() + '&order=id.desc&limit=20') : [];
      return send(200,{prompt:communityPrompt(),posts});
    }
    if (!['join','answers'].includes(action) || req.method !== 'POST') return send(404,{error:'Not found.'});
    if (!configured) return send(503,{error:'Signups are temporarily unavailable. Please try again later.'});
    if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host &&
        req.headers.origin !== process.env.PUBLIC_ORIGIN) return send(403,{error:'Request not allowed.'});
    if (!req.headers['content-type']?.startsWith('application/json')) return send(415,{error:'Please send JSON.'});
    const raw = req.body;
    if (!raw || typeof raw !== 'object' || JSON.stringify(raw).length > 8192) return send(400,{error:'Invalid request.'});
    const ip = String(req.headers['x-vercel-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
    const hash = createHmac('sha256',key).update(ip).digest('hex');
    const allowed = await database('rpc/motion_allow_request','POST',{p_client_hash:hash});
    if (!allowed) return send(429,{error:'Too many attempts. Please try again later.'});
    if (action === 'answers') {
      if (typeof raw.name !== 'string' || !raw.name.trim() || raw.name.trim().length > 60 ||
          typeof raw.answer !== 'string' || !raw.answer.trim() || raw.answer.trim().length > 600 || raw.consent !== true)
        return send(400,{error:'Add your name, answer and permission to share.'});
      await database('motion_answers','POST',{name:raw.name.trim(),answer:raw.answer.trim(),week:currentWeek()});
    } else {
      const input = validate(raw);
      if (!input) return send(400,{error:'Check your details and consent, then try again.'});
      await database('motion_members?on_conflict=email','POST', {
        email:input.email,name:input.name,country:input.country,role:input.role
      });
    }
    return send(200,{ok:true});
  } catch {
    return send(503,{error:'The community service is temporarily unavailable. Please try again later.'});
  }
}
