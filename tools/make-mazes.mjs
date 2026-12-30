// Sketches marble mazes: node tools/make-mazes.mjs <level index>. Writes lv<index>.json to the current folder; copy the map into marble-levels.js.
// Mazes with one right way. s, e: start and goal room as [column, row]. Rooms are 2x2 tiles with 1-tile walls.
import fs from 'node:fs';
const all=[
 {c:10,r:5,s:[0,0],e:[9,4],way:.38,flags:2,holes:6,springs:4},
 {c:11,r:6,s:[0,0],e:[0,5],way:.42,flags:2,tnt:1,holes:9,springs:4,H:1},
 {c:13,r:6,s:[0,0],e:[6,3],way:.42,flags:3,tnt:1,star:1,holes:12,springs:5,D:2,L:1},
 {c:14,r:7,s:[0,3],e:[0,4],way:.45,flags:4,tnt:1,star:1,holes:15,springs:6,D:1,H:1,L:1,tw:2},
 {c:16,r:8,s:[0,0],e:[8,4],way:.45,flags:5,tnt:2,star:1,holes:20,springs:9,D:2,H:2,L:2,tw:3,crazy:1},
 {c:10,r:5,s:[0,2],e:[9,0],way:.38,flags:2,holes:6,springs:1,belts:6},
 {c:11,r:6,s:[0,0],e:[5,3],way:.42,flags:2,holes:9,springs:2,gates:6,L:1},
 {c:13,r:6,s:[0,5],e:[0,0],way:.42,flags:3,tnt:1,star:1,holes:12,springs:3,belts:7,gates:4,D:1},
 {c:14,r:7,s:[7,3],e:[13,6],way:.45,flags:4,tnt:1,star:1,holes:15,springs:4,belts:8,gates:6,H:1,L:1,tw:1},
 {c:16,r:8,s:[0,0],e:[0,1],way:.45,flags:5,tnt:2,star:1,holes:20,springs:6,belts:12,gates:9,D:1,H:1,L:2,tw:2,crazy:1},
 {c:10,r:5,s:[9,4],e:[0,0],way:.38,flags:2,holes:5,springs:2,ice:3},
 {c:11,r:6,s:[0,5],e:[5,2],way:.42,flags:2,holes:7,springs:2,ice:2,thin:6,L:1},
 {c:13,r:6,s:[12,0],e:[12,5],way:.42,flags:3,tnt:1,star:1,holes:11,springs:4,ice:4,thin:5,H:1},
 {c:14,r:7,s:[0,0],e:[7,3],way:.45,flags:4,tnt:1,star:1,holes:14,springs:4,ice:5,thin:7,gates:4,D:1,L:1,tw:1},
 {c:16,r:8,s:[8,4],e:[9,4],way:.45,flags:5,tnt:2,star:1,holes:18,springs:6,ice:7,thin:10,gates:5,D:1,H:1,L:2,tw:2,crazy:1},
 {c:10,r:5,s:[0,2],e:[9,2],way:.34,flags:2,holes:6,springs:2,portals:1},
 {c:11,r:6,s:[10,0],e:[4,3],way:.38,flags:3,holes:8,springs:2,gates:2,ghosts:2,L:1},
 {c:13,r:6,s:[0,0],e:[0,5],way:.36,flags:3,tnt:1,star:1,holes:11,springs:4,portals:1,ghosts:2,belts:3,D:1},
 {c:14,r:7,s:[13,3],e:[6,3],way:.38,flags:4,tnt:1,star:1,holes:14,springs:4,portals:2,ghosts:3,belts:4,gates:4,H:1,L:1},
 {c:16,r:8,s:[7,3],e:[7,4],way:.4,flags:5,tnt:1,star:2,holes:18,springs:6,portals:3,ghosts:4,belts:5,gates:5,D:1,H:1,L:2,tw:1,crazy:1},
 {c:10,r:5,s:[9,2],e:[0,4],way:.38,flags:2,holes:4,springs:2,lava:5},
 {c:11,r:6,s:[0,0],e:[5,3],way:.42,flags:3,holes:5,springs:2,lava:4,jets:5,D:1},
 {c:13,r:6,s:[12,5],e:[12,0],way:.4,flags:3,tnt:1,star:1,holes:7,springs:3,lava:5,jets:3,thin:3,C:2,L:1},
 {c:14,r:7,s:[0,6],e:[7,3],way:.4,flags:5,tnt:1,star:1,holes:9,springs:3,lava:5,jets:4,thin:3,ice:3,gates:3,ghosts:2,portals:1,C:1,H:1,tw:1},
 {c:18,r:9,s:[8,4],e:[9,4],way:.38,flags:7,tnt:1,star:2,holes:16,springs:6,lava:8,jets:6,thin:5,ice:4,belts:4,gates:5,ghosts:4,portals:2,C:2,D:1,H:1,L:2,tw:2,crazy:1}];
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function make(p,seed){
 const R=rng(seed),{c,r}=p,N=c*r,open=new Set(),key=(a,b)=>a<b?a+'-'+b:b+'-'+a,S=p.s[1]*c+p.s[0],E=p.e[1]*c+p.e[0];
 const nb=i=>{const x=i%c,y=i/c|0,o=[];x&&o.push(i-1);x<c-1&&o.push(i+1);y&&o.push(i-c);y<r-1&&o.push(i+c);return o};
 const pick=a=>a[R()*a.length|0],shuffle=a=>{for(let i=a.length;i>1;){const j=R()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
 // mostly long lanes, now and then a new branch from an older room
 const seen=new Set([S]),st=[S];while(st.length){const n0=R()<.82?st.length-1:R()*st.length|0,i=st[n0],n=i===E?[]:nb(i).filter(j=>!seen.has(j));if(!n.length){st.splice(n0,1);continue}const j=pick(n);seen.add(j);open.add(key(i,j));st.push(j)}
 if(seen.size<N)return null;
 // portals: cut the right way and join the two parts again from one dead end to another
 const jump={},pairs=[];
 const any0=[...Array(N).keys()];
 const con=i=>[...nb(i).filter(j=>open.has(key(i,j))),...(jump[i]===undefined?[]:[jump[i]])],dist=a=>{const d=Array(N).fill(1e9),pr=[],q=[a];d[a]=0;for(const i of q)for(const j of con(i))if(d[j]>1e8){d[j]=d[i]+1;pr[j]=i;q.push(j)}return{d,pr}};
 for(let k=0;k<(p.portals||0);k++){const{d,pr}=dist(S),way=[E];while(way[0]!==S)way.unshift(pr[way[0]]);
  const n=Math.floor(way.length*(.3+R()*.4)),a=way[n],b=way[n+1];if(b===undefined||jump[a]===b||n<2)return null;open.delete(key(a,b));
  const one=dist(S).d,two=dist(E).d,leaf=(m,far)=>shuffle(any0.filter(i=>m[i]<1e8&&m[i]>=far&&i!==S&&i!==E&&jump[i]===undefined&&con(i).length===1))[0],A=leaf(one,5),B=leaf(two,5);if(A===undefined||B===undefined)return null;jump[A]=B;jump[B]=A;pairs.push([A,B])}
 const{d,pr}=dist(S),L=d[E];if(L<p.way*N||L>N*.6)return null;
 const path=[E];while(path[0]!==S)path.unshift(pr[path[0]]);
 const cols=path.map(i=>i%c),rows=path.map(i=>i/c|0);if(Math.max(...cols)<c-1||Math.min(...cols)>1||Math.max(...rows)<r-1||Math.min(...rows)>0)return null; // the way crosses the whole map
 const on=new Map(path.map((v,i)=>[v,i])),off=Array(N).fill(0),root=[];{const q=[...path],s=new Set(q);for(const i of q)for(const j of con(i))if(!s.has(j)){s.add(j);off[j]=off[i]+1;root[j]=off[i]?root[i]:j;q.push(j)}}
 const depth={};off.forEach((v,i)=>{if(v)depth[root[i]]=Math.max(depth[root[i]]||0,v)});
 const eu=(a,b)=>Math.hypot(a%c-b%c,(a/c|0)-(b/c|0));let lure=0,early=0;
 path.forEach((i,n)=>{for(const j of con(i))if(off[j]===1&&depth[j]>=5){if(n<L&&eu(j,E)<eu(path[n+1],E))lure+=Math.min(depth[j],14)/10;if(n<L*.35)early+=Math.min(depth[j],14)/10}});
 const deepest=Math.max(0,...Object.values(depth));if(p.crazy&&deepest<11)return null;
 const later=[],cell0=i=>[(i%c)*3+1,(i/c|0)*3+1],dist0=i=>{const q=[S],s=new Set(q);for(const v of q)for(const j of nb(v))if(open.has(key(v,j))&&!s.has(j)){s.add(j);q.push(j)}return s.has(i)?0:1e9};
 const toEnd=dist(E).d,busy=new Set([S,E,...pairs.flat()]),first=Math.min(L,...pairs.flat().map(i=>on.get(i)??L)),any=[...Array(N).keys()];
 const cuts=[];for(let k=0;k<(p.tnt||0);k++){let best=null;for(let a=0;a<N;a++)for(const b of nb(a)){if(open.has(key(a,b))||busy.has(a)||busy.has(b))continue;const i=on.get(a);if(i===undefined||i<3||i>first-2||con(b).length<2&&!off[b])continue;if(cuts.some(q=>Math.abs(on.get(q.x)-i)<9))continue;if(pairs.length&&dist0(b)>1e8)continue;const g=toEnd[a]-toEnd[b],want=L*(p.tnt>1?.22:.33);if(g>=6&&g<=L*(p.tnt>1?.35:.45)&&(!best||Math.abs(g-want)<Math.abs(best.g-want)))best={x:a,y:b,g}}if(!best)return null;cuts.push(best);busy.add(best.x);busy.add(best.y)}
 pairs.forEach(([a,b],k)=>{for(const i of[a,b]){const[x,y]=cell0(i),o=nb(i).find(j=>open.has(key(i,j)))-i;later.push([x+(o===1?0:o===-1?1:R()<.5?0:1),y+(o===c?0:o===-c?1:R()<.5?0:1),String(k+1)])}});
 const near=cuts.map(q=>dist(q.x).d);const W=3*c+1,H=3*r+1,g=Array.from({length:H},()=>Array(W).fill('#')),cell=i=>[(i%c)*3+1,(i/c|0)*3+1];
 for(let i=0;i<N;i++){const[x,y]=cell(i);for(const[a,b]of[[0,0],[1,0],[0,1],[1,1]])g[y+b][x+a]='.';if(i%c<c-1&&open.has(key(i,i+1)))g[y][x+2]=g[y+1][x+2]='.';if(open.has(key(i,i+c)))g[y+2][x]=g[y+2][x+1]='.'}
 const put=(i,ch)=>{const[x,y]=cell(i);busy.add(i);g[y+(R()<.5?0:1)][x+(R()<.5?0:1)]=ch};put(S,'S');for(const[x,y,ch]of later)g[y][x]=ch;

 {const[x,y]=cell(E),o=nb(E).find(j=>open.has(key(E,j)))-E;g[y+(o===c?0:o===-c?1:R()<.5?0:1)][x+(o===1?0:o===-1?1:R()<.5?0:1)]='G'} // in a corner away from the entrance
 const wall=(i,j,ch)=>{const[x,y]=cell(Math.min(i,j));if(Math.abs(i-j)===1)g[y][x+2]=g[y+1][x+2]=ch;else g[y+2][x]=g[y+2][x+1]=ch};
 cuts.forEach(({x,y},n)=>{wall(x,y,'X');const[a,b]=cell(x),o=y-x,k=R()<.5?0:1;if(Math.abs(o)===1)g[b+k][o>0?a+1:a]='T';else g[o>0?b+1:b][a+k]='T';if(p.star&&!n)put(y,'*')});
 for(let k=1;k<=p.flags;k++){let i=Math.round(L*k/(p.flags+1));while(busy.has(path[i]))i++;if(i>=L-1)return null;put(path[i],'F')}
 const straight=i=>{const o=nb(i).filter(j=>open.has(key(i,j)));return o.length===2&&o[0]-i===i-o[1]?(Math.abs(o[0]-i)===1?'h':'v'):0},free=f=>shuffle(any.filter(i=>!busy.has(i)&&f(i))),onway=i=>on.has(i)&&on.get(i)>2&&on.get(i)<L-1,clear=n=>i=>near.every(d=>d[i]>=n);
 const tntAt=Math.max(0,...cuts.map(q=>on.get(q.x)));
 for(let k=0;k<(p.tw||0);k++){const i=free(i=>straight(i)&&(k?off[i]>1:onway(i)&&on.get(i)>tntAt))[0];if(i===undefined)return null;busy.add(i);const[x,y]=cell(i);if(straight(i)==='h')g[y][x+(R()<.5?0:1)]='@';else g[y+(R()<.5?0:1)][x]='%'}
 if(p.star>1){const i=free(i=>off[i]>2&&con(i).length===1)[0];if(i===undefined)return null;put(i,'*')}
 const homes=[];for(let k=0;k<(p.ghosts||0);k++){const i=free(i=>eu(i,S)>4&&eu(i,E)>1.5&&homes.every(h=>eu(h,i)>4)&&off[i]>0&&off[i]<4&&path.every(j=>eu(i,j)>=1))[0];if(i===undefined)return null;homes.push(i);put(i,'Z')}
 for(const ch of 'DHC')for(let k=0;k<(p[ch]||0);k++){const i=free(i=>k%2?off[i]===1:onway(i)&&straight(i))[0];if(i===undefined)return null;put(i,ch)}
 for(let k=0;k<(p.L||0);k++){const i=free(i=>off[i]>1&&con(i).length===1)[0];if(i===undefined)return null;put(i,'L')}
 for(let k=0;k<(p.belts||0);k++){const i=free(i=>straight(i)&&clear(3)(i)&&(k%2?off[i]>0:onway(i)))[0];if(i===undefined)return null;busy.add(i);const[x,y]=cell(i),ch=straight(i)==='h'?pick(['<','>']):pick(['^','v']);for(const[a,b]of[[0,0],[1,0],[0,1],[1,1]])g[y+b][x+a]=ch}
 const frail=new Set();for(let k=0;k<(p.thin||0);k++){const i=free(i=>straight(i)&&clear(3)(i)&&(k%2?off[i]>0:onway(i)))[0];if(i===undefined)return null;busy.add(i);const[x,y]=cell(i);for(const[a,b]of[[0,0],[1,0],[0,1],[1,1]])g[y+b][x+a]='t';frail.add(i)}
 // lava along one side of a lane, through two rooms where the lane is long enough
 for(let k=0;k<(p.lava||0);k++){const calm=i=>con(i).every(j=>!frail.has(j)),i=free(i=>straight(i)&&clear(3)(i)&&calm(i)&&(k%3===2?off[i]>0:onway(i)))[0];if(i===undefined)return null;const h=straight(i)==='h',side=R()<.5?0:1,j=i+(h?1:c),two=open.has(key(i,j))&&!busy.has(j)&&straight(j)===straight(i)&&clear(3)(j)&&calm(j),[x,y]=cell(i);for(let n=0;n<(two?5:2);n++)g[y+(h?side:n)][x+(h?n:side)]='~';for(const q of two?[i,j]:[i]){busy.add(q);frail.add(q)}}
 for(let k=0;k<(p.jets||0);k++){const i=free(i=>straight(i)&&clear(3)(i)&&(k%3===2?off[i]>0:onway(i)))[0];if(i===undefined)return null;busy.add(i);frail.add(i);const[x,y]=cell(i),h=straight(i)==='h',a=R()<.5?0:1;for(const b of[0,1])g[y+(h?b:a)][x+(h?a:b)]='V'}
 const gated=new Set();for(let k=0;k<(p.gates||0);k++){let ok=0;for(const i of shuffle([...any])){if(k%3===2?!off[i]:!onway(i))continue;const j=off[i]?con(i).find(j=>off[j]===off[i]-1):path[on.get(i)+1];if((Math.abs(i-j)!==1&&Math.abs(i-j)!==c)||!open.has(key(i,j))||gated.has(i)||gated.has(j)||frail.has(i)||frail.has(j)||!clear(3)(i)||!clear(3)(j))continue;wall(i,j,'M');gated.add(i).add(j);ok=1;break}if(!ok)return null}
 let sp=p.springs;for(const i of shuffle([...any])){if(!sp)break;if(i===S||i===E||!clear(5)(i))continue;const j=nb(i).find(j=>!open.has(key(i,j))&&j!==S&&j!==E&&clear(1)(j)&&con(i).includes(2*i-j)&&Math.abs((2*i-j)%c-i%c)<2);if(j===undefined)continue;const[x,y]=cell(Math.min(i,j));if(g[y][x+2]==='B'&&Math.abs(i-j)===1)continue;wall(i,j,'B');sp--}if(sp)return null;
 const reach=()=>{const[sx,sy]=cell(S),s=new Set([sx+','+sy]),q=[[sx,sy]];for(const[x,y]of q)for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const k=(x+a)+','+(y+b);if(!s.has(k)&&!'#XToB~'.includes(g[y+b][x+a])){s.add(k);q.push([x+a,y+b])}}return s.size};
 const bz=new Set();for(const i of busy){const[x,y]=cell(i);for(let b=-1;b<3;b++)for(let a=-1;a<3;a++)bz.add((x+a)+','+(y+b))}
 let hl=p.holes,total=reach();const spots=[];for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++)if(g[y][x]==='.'&&!bz.has(x+','+y))spots.push([x,y]);
 for(const[x,y]of shuffle(spots)){if(!hl)break;let ok=true;for(let b=-3;b<4;b++)for(let a=-3;a<4;a++)if(Math.abs(a)+Math.abs(b)<5&&g[y+b]?.[x+a]==='o')ok=false;if(!ok)continue;g[y][x]='o';if(reach()!==total-1){g[y][x]='.';continue}total--;hl--}if(hl)return null;
 // sheets of ice: three rooms in a row and the openings between them, holes included
 const safe=i=>clear(2)(i)&&!(p.lava&&(frail.has(i)||con(i).some(j=>frail.has(j)))); // glass never leads straight onto lava, fire or crust
 for(let k=0;k<(p.ice||0);k++){let i=shuffle(any.filter(i=>(k%2?off[i]>0:onway(i))&&safe(i)))[0],prev=-1;for(let n=0;n<3&&i!==undefined;n++){const[x,y]=cell(i);for(let b=0;b<3;b++)for(let a=0;a<3;a++)if(g[y+b][x+a]==='.'&&(a<2||b<2))g[y+b][x+a]='i';const q=con(i).filter(j=>j!==prev&&j!==E&&j!==S&&safe(j));prev=i;i=pick(q)}}
 return{cuts:cuts.map(q=>q.g),score:lure*1.2+early+deepest/N*(p.crazy?8:4),L,N,lure,deepest,g:g.map(r=>r.join(''))}}
const n=+process.argv[2],p=all[n];let best=null,ok=0;const t=Date.now();for(let s=1;Date.now()-t<(p.crazy?24000:11000);s++){const m=make(p,s*7919+n);if(m){ok++;if(!best||m.score>best.score)best=m}}
if(!best){console.log('none',n+1)}else{fs.writeFileSync(`lv${n}.json`,JSON.stringify(best.g));console.log(`#${n+1} way ${best.L} of ${best.N} rooms, lures ${best.lure.toFixed(1)}, deepest dead end ${best.deepest}, TNT saves ${best.cuts}, tried ${ok}`+([4,9,14,19,24].includes(n)?'\n'+best.g.join('\n'):''))}
