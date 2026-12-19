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
