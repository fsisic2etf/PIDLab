'use strict';
// Normalized second-order plants. Input u, measured output y.
const plants = [
  {name:'Mass–spring–damper',a:0.8,b:2,g:2},
  {name:'DC motor speed',a:5,b:6,g:6},
  {name:'Thermal process',a:1.5,b:0.5,g:0.5}
];

function simulate({p,i,d,plant,r,T}) {
  const {a,b,g}=plants[plant];
  const dt=0.005, samples=[];
  // State = output, velocity, accumulated error. Derivative on measurement.
  function slope([y,v,z]) {
    const u=p*(r-y)+i*z-d*v;
    return [v,g*u-a*v-b*y,r-y];
  }
  let x=[0,0,0];
  for(let n=0;n<=Math.round(T/dt);n++) {
    const [y,v,z]=x;
    samples.push({t:n*dt,y,u:p*(r-y)+i*z-d*v,e:r-y});
    const stage=(k,h)=>x.map((s,j)=>s+h*k[j]);
    const k1=slope(x), k2=slope(stage(k1,dt/2));
    const k3=slope(stage(k2,dt/2)), k4=slope(stage(k3,dt));
    x=x.map((s,j)=>s+dt*(k1[j]+2*k2[j]+2*k3[j]+k4[j])/6);
  }
  // Routh criterion for s³ + (a+gd)s² + (b+gp)s + gi.
  // For zero integral gain the integrator is absent from the output dynamics.
  const margin=(a+g*d)*(b+g*p)-g*i;
  const status=Math.abs(margin)<1e-9?'Marginal':margin>0?'Stable':'Unstable';
  const peak=samples.reduce((m,s)=>Math.max(m,s.y),0);
  const crossing=f=>samples.find(s=>s.y>=r*f)?.t;
  const lo=crossing(.1),hi=crossing(.9);
  let lastOutside=samples.length-1;
  while(lastOutside>=0 && Math.abs(samples[lastOutside].e)<=.02*r) lastOutside--;
  const ts=samples[lastOutside+1]?.t;
  const metrics=[hi==null?null:hi-lo,100*Math.max(0,peak/r-1),
    status==='Stable' && ts!=null && T-ts>=.5?ts:null,
    status==='Stable'?(i>0?0:100*b/(b+g*p)):null];
  return {samples,metrics,status};
}
if(typeof module!=='undefined') module.exports={simulate,plants};
