import { playRound, playMatch } from './sim.mjs';
import { ARENAS } from '../src/rules/arenas.js';
let t0=performance.now();
for (const a of ARENAS){ let t=0,cur=0,falls=0,side=[0,0],par=0,ca=0,sh=0,hi=0; const N=40; for(let i=0;i<N;i++){const r=playRound({arena:a,builds:[[],[]],seed:i+1,swap:i%2>0,levels:[4,4]}); t+=r.t;cur+=r.curtain; if(r.sideWin>=0)side[r.sideWin]++; for(const p of r.st.players){falls+=p.stats.falls;par+=p.stats.parries;ca+=p.stats.caught;sh+=p.stats.shots;hi+=p.stats.hits;}} console.log(a.id.padEnd(14),'t',(t/N).toFixed(1),'curtain',cur,'falls/rd',(falls/N).toFixed(2),'side',side.join('-'),'parry',(par/N).toFixed(1),'caught',(ca/N).toFixed(1),'acc',(hi/sh).toFixed(2)); }
console.log('ms/round',((performance.now()-t0)/40/ARENAS.length).toFixed(1));
for(const [x,y] of [[2,1],[3,2],[4,3],[5,4]]){let w=0;const N=200;for(let i=0;i<N;i++){const r=playRound({arena:ARENAS[i%ARENAS.length],builds:[[],[]],seed:i+1,swap:(i/ARENAS.length|0)%2>0,levels:[x,y]});w+=r.winner===0}console.log(`L${x} beats L${y}`,w/N)}
