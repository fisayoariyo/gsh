import React from 'react';

// Layered, shaded strands form a figure in mid-stride.
const limbs = [
  {d:'M 264 219 C 231 242 205 275 183 310 S 130 377 101 401', w:32},
  {d:'M 274 220 C 291 257 308 285 335 303 S 385 337 418 348', w:32},
  {d:'M 266 115 C 236 119 218 139 197 160 S 155 183 130 176', w:22},
  {d:'M 279 116 C 304 132 314 157 333 161 S 369 143 388 125', w:22},
  {d:'M 267 100 C 271 108 274 116 276 124', w:20},
  {d:'M 271 119 C 250 140 248 164 259 185 S 272 209 265 229', w:54},
];
function Strand({d,w}) {
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke="#b5a696" strokeWidth={w+2}/>
    <path d={d} stroke="url(#ribbon)" strokeWidth={w}/>
    <path d={d} stroke="url(#shine)" strokeWidth={w*.68}/>
    <path d={d} stroke="#fffaf0" strokeOpacity=".72" strokeWidth={w*.12} transform="translate(-3 -2)"/>
    {[-.29,-.12,.12,.29].map((v,i)=><path key={v} d={d} stroke={i%2?'#fffaf0':'#a9957e'} strokeOpacity=".36" strokeWidth="1" transform={`translate(${v*w*.45} ${v*w*.32})`}/>)}
  </g>;
}
export default function MotionFigure() {
  return <svg className="motion-figure" viewBox="0 0 510 460" role="img" aria-label="Abstract sculptural figure in motion">
    <defs>
      <linearGradient id="ribbon" x1="0" y1="0" x2="1" y2=".8" gradientUnits="objectBoundingBox">
        <stop stopColor="#a89883"/><stop offset=".23" stopColor="#e5d9c7"/><stop offset=".46" stopColor="#fffdf5"/><stop offset=".7" stopColor="#e6d8c4"/><stop offset="1" stopColor="#a89680"/>
      </linearGradient>
      <linearGradient id="shine" x1="0" y1="0" x2=".9" y2="1"><stop stopColor="#f4e9d6"/><stop offset=".46" stopColor="#fffdf7"/><stop offset="1" stopColor="#d4c3ab"/></linearGradient>
      <radialGradient id="head" cx="30%" cy="25%" r="80%"><stop stopColor="#fffdf6"/><stop offset=".55" stopColor="#e5d8c3"/><stop offset="1" stopColor="#a59179"/></radialGradient>
      <radialGradient id="ground"><stop stopColor="#55432c" stopOpacity=".22"/><stop offset="1" stopColor="#55432c" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="254" cy="421" rx="180" ry="19" fill="url(#ground)"/>
    <g className="figure-float">
      <g fill="none" stroke="#ff5a1f" strokeLinecap="round">
        <path d="M42 280 C100 231 162 214 208 209" strokeWidth="2" opacity=".7"/>
        <path d="M303 246 C374 238 428 206 474 165" strokeWidth="2.5"/>
        <path d="M329 259 C385 249 437 223 470 198" strokeWidth="1" opacity=".5"/>
      </g>
      {limbs.map((l,i)=><Strand key={i} {...l}/>)}
      <g transform="rotate(22 264 75)">
        <ellipse cx="264" cy="75" rx="23" ry="29" fill="url(#head)" stroke="#bdad96"/>
        {[-12,-6,0,6,12].map(x=><path key={x} d={`M ${264+x*.55} 48 Q ${250+x} 73 ${264+x*.6} 102`} fill="none" stroke="#b9a88e" strokeOpacity=".5"/>)}
      </g>
      <circle cx="429" cy="194" r="5" fill="#ff5a1f"/>
    </g>
  </svg>;
}
