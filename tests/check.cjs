'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const html = fs.readFileSync('index.html','utf8');
assert(html.trim(), 'index.html must not be empty');
const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length,2,'Expected the maths and app scripts');
new vm.Script(scripts.map(m=>m[1]).join('\n'),{filename:'inline.js'});
new vm.Script(fs.readFileSync('sw.js','utf8'),{filename:'sw.js'});
console.log('PASS: index.html exists and all scripts parse');
const {contrast,verdict,ratioText,ranked} = vm.runInNewContext(scripts[0][1]+'\n({contrast,verdict,ratioText,ranked})');
for (const [a,b,ratio,grade] of [
  ['#000000','#FFFFFF',21,'Excellent'],
  ['#FFFF00','#FFFFFF',1.073839,'Bad'],
  ['#777777','#FFFFFF',4.478089,'Bad'],
  ['#767676','#FFFFFF',4.542225,'Good'],
  ['#FFFFFF','#FFFFFF',1,'Bad']
]) {
  const result=contrast(a,b);
  assert(Math.abs(result-ratio)<.00001, 'Wrong ratio for '+a+' on '+b);
  assert.equal(verdict(result),grade);
  assert.equal(contrast(b,a),result);
  console.log('PASS',a,b,ratioText(result),grade);
}
for (const [value,grade] of [[4.49999,'Bad'],[4.5,'Good'],[6.99999,'Good'],[7,'Excellent']]){
  assert.equal(verdict(value),grade);
  assert.equal(verdict(parseFloat(ratioText(value))),grade);
}
for(const set of [['#FFFFFF'],['#111111','#222222','#FF0000','#000000','#00DD00','#EAEAEA']]){
  const list=ranked(set);
  assert.equal(list.length,12);
  assert.equal(new Set(list.map(x=>x.fg+x.bg)).size,12);
  list.forEach((p,i)=>{
    assert.equal(p.r,contrast(p.fg,p.bg));
    if(i)assert(list[i-1].r>=p.r);
  });
}
const themes=html.match(/:root(?:\.light)?\{[^}]+\}/g);
assert.equal(themes.length,2);
for(const theme of themes){
  const t=Object.fromEntries([...theme.matchAll(/--(\w+):(#[\da-f]{6})/gi)].map(m=>[m[1],m[2]]));
  for(const fg of ['ink','muted','mint','bad','good'])for(const bg of ['page','surface','raised','tint']){
    assert(contrast(t[fg],t[bg])>=4.5, fg+' fails on '+bg);
  }
  assert(contrast('#09271e',t.primary)>=4.5);
}
console.log('PASS: thresholds, 12 ranked pairs and both UI colour themes');
const {hexOf,toHSV,fromHSV,worst,samplesFor,finishes,rating,safeAccent}=vm.runInNewContext(scripts[0][1]+'\n({hexOf,toHSV,fromHSV,worst,samplesFor,finishes,rating,safeAccent})');
assert.equal(hexOf(Uint8ClampedArray.from([12,171,239])),'#0CABEF');
assert.equal(hexOf(Uint8ClampedArray.from([0,0,0])),'#000000');
for(const hex of ['#FFFFFF','#000000','#FF0000','#00FF00','#0000FF','#123456','#223333','#588AB4']){
  assert.equal(fromHSV(...toHSV(hex)),hex);
}
assert.equal(finishes.length,11);
const signatures=new Set();
for(let i=0;i<finishes.length;i++){
  signatures.add(Buffer.from(samplesFor(i).values).toString('base64'));
  assert.equal(worst('#000000','#FFFFFF',i,0),21);
  if(i>0)assert(worst('#FFFFFF','#000000',i,60)<21);
  const a=safeAccent('#777777','#101820',i,7);
  assert(worst(a,'#101820',i,7)>=7);
}
assert.equal(signatures.size,11);
assert.equal(worst('#FFFFFF','#000000',0,50),21);
assert(worst('#FFFFFF','#000000',2,65)<4.5);
assert(rating(1,5)<=5);
assert.equal(rating(21,4),10);
console.log('PASS: HSV wheel, 10 distinct textures, worst contrast and visibility scale');
