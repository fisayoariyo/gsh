import React from 'react';
import land from './land.json';

const rad = Math.PI / 180;
const points = land.flatMap(([lat, ...longitudes]) => longitudes.map(lon => [
  Math.cos(lat * rad) * Math.sin(lon * rad),
  Math.sin(lat * rad),
  Math.cos(lat * rad) * Math.cos(lon * rad),
]));

export default function Globe() {
  const lon = 4 * rad;
  const tilt = 13 * rad;
  const dots = points.map(([x, y, z]) => {
    const a = x * Math.cos(lon) - z * Math.sin(lon);
    const b = x * Math.sin(lon) + z * Math.cos(lon);
    const v = -y * Math.cos(tilt) + b * Math.sin(tilt);
    const depth = b * Math.cos(tilt) + y * Math.sin(tilt);
    if (depth <= 0) return null;
    return <ellipse key={x + ',' + y + ',' + z} cx={250 + a * 167} cy={239 + v * 167}
      rx={2.2} ry={Math.max(.45, 2.2 * depth)} />;
  });
  return <svg className="globe" viewBox="0 0 500 475" role="img" aria-label="An illustrated globe connecting people across the world">
    <defs>
      <radialGradient id="sphere" cx="30%" cy="23%" r="82%">
        <stop offset="0" stopColor="#fffefa"/><stop offset=".6" stopColor="#fdfaf3"/>
        <stop offset="1" stopColor="#d5cbbd"/>
      </radialGradient>
      <radialGradient id="shadow"><stop stopColor="#55452f" stopOpacity=".19"/><stop offset="1" stopColor="#55452f" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="254" cy="422" rx="180" ry="23" fill="url(#shadow)"/>
    <ellipse cx="250" cy="239" rx="222" ry="47" transform="rotate(-22 250 239)" fill="none" stroke="#ff5a1f" strokeWidth="2"/>
    <circle cx="250" cy="239" r="167" fill="url(#sphere)"/>
    <g fill="#ed5018" opacity=".92">{dots}</g>
    <g fill="none" stroke="#29241e" strokeWidth="1.3" opacity=".7">
      <path d="M151 174 Q230 66 310 216"/><path d="M205 257 Q246 171 310 216"/>
      <path d="M205 257 Q247 308 310 216"/>
    </g>
    {[[151,174],[205,257],[310,216]].map(([x,y]) => <g key={x}>
      <circle cx={x} cy={y} r="9" fill="#fffaf0" stroke="#30291f" strokeWidth="1"/>
      <circle cx={x} cy={y} r="4.5" fill="#111"/>
    </g>)}
    <path d="M42 322 C120 360 380 258 456 159" fill="none" stroke="#ff5a1f" strokeWidth="2.5"/>
    <circle cx="394" cy="223" r="7" fill="#ff5a1f" stroke="#fff4e4" strokeWidth="2"/>
  </svg>;
}
