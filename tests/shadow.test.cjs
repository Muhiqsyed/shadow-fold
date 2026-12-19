const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8');
const core = html.match(/<script id="shadow-core">([\s\S]*?)<\/script>/)[1];
const ui = html.match(/<script id="shadow-ui">([\s\S]*?)<\/script>/)[1];
const context = vm.createContext({});
const {project, shaded, evaluate, summarize, csv, validate, sample}=vm.runInContext(core + ';({project, shaded, evaluate, summarize, csv, validate, sample})', context);
const screen = {x1:5,y1:1,x2:5,y2:5,h:2};
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,actual+' != '+expected);

test('two metre screen at 45 degrees casts a two metre shadow',()=>{
  const polygon=project(screen,{elevation:45,azimuth:90});
  close(polygon[2][0],3);close(polygon[2][1],5);
  assert.equal(shaded(polygon,{x:4,y:3}),true);
  assert.equal(shaded(polygon,{x:2,y:3}),false);
  assert.equal(shaded(polygon,{x:4,y:5.25}),false);
});

test('reversing east-west light reverses covered points',()=>{
  const polygon=project(screen,{elevation:45,azimuth:270});
  close(polygon[2][0],7);close(polygon[2][1],5);
  assert.equal(shaded(polygon,{x:6,y:3}),true);
  assert.equal(shaded(polygon,{x:4,y:3}),false);
});

test('overhead and parallel light have no area',()=>{
  for(const light of [{elevation:90,azimuth:93},{elevation:45,azimuth:0}]){
    const polygon=project(screen,light);
    assert.equal(shaded(polygon,{x:5,y:3}),false);
    assert.equal(shaded(polygon,{x:4,y:3}),false);
  }
});

test('boundary included and changing screen-end order preserves coverage',()=>{
  const light={elevation:45,azimuth:90};
  const normal=project(screen,light);
  const reversed=project({...screen,y1:5,y2:1},light);
  for(const point of [{x:3,y:1},{x:3,y:5},{x:5,y:1},{x:4,y:3}]){
    assert.equal(shaded(normal,point),true);
    assert.equal(shaded(reversed,point),true);
  }
  assert.equal(shaded(normal,{x:2.999,y:1}),false);
});

test('reject invalid endpoint, small screen, blank field and bad light',()=>{
  assert.throws(()=>validate({...screen,x1:-1}),/Start X/);
  assert.throws(()=>validate({...screen,y2:1.2}),/apart/);
  assert.throws(()=>validate({...screen,h:'  '}),/Height/);
  assert.throws(()=>project(screen,{elevation:0,azimuth:90}),/elevation/);
});

test('oblique shadow matches independent ray-intersection oracle',()=>{
  function sign(p){return Math.sign(p);}
  function cross(ax,ay,bx,by){return ax*by-ay*bx;}
  // Intersect each ray towards light with screen plane projected on the ground.
  // At light elevation e an intersection t metres away is blocked if t*tan(e) <= height.
  for(const angle of [17,46,123,170,213,298,332]){
    const s={x1:2,y1:1,x2:7,y2:6,h:2.8};
    const l={elevation:36,azimuth:angle};
    const poly=project(s,l);
    const theta=angle*Math.PI/180, vx=Math.sin(theta),vy=Math.cos(theta);
    for(let yi=0;yi<14;yi++)for(let xi=0;xi<20;xi++){
      const x=(xi+.43)/2, y=(yi+.27)/2;
      const dx=s.x2-s.x1,dy=s.y2-s.y1;
      const denom=cross(vx,vy,dx,dy);
      const t=cross(s.x1-x,s.y1-y,dx,dy)/denom;
      const rx=x+t*vx,ry=y+t*vy;
      const intersects=t>=0&&t*Math.tan(36*Math.PI/180)<=s.h&&sign(rx-s.x1)>=0&&sign(rx-s.x2)<=0&&sign(ry-s.y1)>=0&&sign(ry-s.y2)<=0;
      assert.equal(shaded(poly,{x,y}),intersects,JSON.stringify({angle,x,y}));
    }
  }
});

test('sample compares all three presets and 18 CSV rows match coverage',()=>{
  const rows=evaluate(sample);
  assert.equal(rows.length,3);assert.equal(rows[0].points.length,3);
  assert.deepEqual({...summarize(rows)},{a:2,b:6,minA:0,minB:2,paired:9});
  const lines=csv(sample,rows).trim().split('\r\n');
  assert.equal(lines.length,19);assert.equal(lines.filter(l=>l.includes('"Shade"')).length,8);
  assert.match(lines[1],/"East light","90","45","A","Bench","5.5","2.2","Shade"/);
  assert.match(lines[7],/"South light","180","60","A","Bench","5.5","2.2","Open"/);
});

test('offline HTML includes the executable browser entry, controls and export',()=>{
  assert.doesNotThrow(()=>new vm.Script(ui));
  for(const id of ['layout','reset','error','export','plot','decision','report'])assert.ok(html.includes('id="'+id+'"'));
  assert.ok(!html.includes('<script src='));
  assert.ok(!html.includes('<link '));
});
