const assert=require('node:assert/strict');
const {plants,simulate}=require('./model.js');
const base={p:4,i:3,d:.6,r:1,T:10,plant:0};
const run=options=>simulate({...base,...options});
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+' vs '+y);

// Pure P with the motor gives a second-order underdamped step.
const motor=run({plant:1,p:1,i:0,d:0});
const w=Math.sqrt(12-2.5**2);
for(const {t,y} of motor.samples) {
  close(y,.5*(1-Math.exp(-2.5*t)*(Math.cos(w*t)+2.5/w*Math.sin(w*t))));
}
assert.deepEqual(motor.metrics,[null,0,null,50]);
assert.equal(run({p:0,i:0,d:0}).metrics[3],100);
assert.equal(run({p:0,d:0,i:.8}).status,'Marginal');
assert.equal(run({p:0,d:0,i:1}).status,'Unstable');
assert.equal(run({p:0,d:0,i:1}).metrics[2],null);
const a=run({}), b=run({r:2});
assert.equal(a.samples.length,2001);
close(a.samples[0].u,4);
a.samples.forEach(({y},j)=>close(2*y,b.samples[j].y));
assert.deepEqual(a.metrics,b.metrics);
for(let plant=0;plant<plants.length;plant++) {
  close(run({plant,T:40}).samples.at(-1).y,1);
  for(const p of [0,20])for(const i of [0,15])for(const d of [0,5]) {
    const data=run({plant,p,i,d,T:40,r:3});
    assert.ok(data.samples.every(s=>Number.isFinite(s.y)&&Number.isFinite(s.u)));
  }
}
console.log('All model tests passed.');
