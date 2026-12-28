import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {exceptPattern} from './profiles.mjs';
const except=new RegExp(exceptPattern('example.org',['api.example.org','cdn.images.example.org','x.example.org']));
for(const host of ['example.org','other.example.org','xapi.example.org','api.other.example.org','images.example.org','xx.example.org'])assert(except.test(host),host);
for(const host of ['api.example.org','sub.api.example.org','x.example.org','cdn.images.example.org','sub.cdn.images.example.org','notexample.org'])assert(!except.test(host),host);
const dir=fs.mkdtempSync(path.resolve('.verify-'));
const json=f=>JSON.parse(fs.readFileSync('clients/'+f,'utf8'));
const temp=(name,value)=>{
  const file=path.join(dir,name);
  fs.writeFileSync(file,typeof value==='string'?value:JSON.stringify(value));
  return file;
};
const run=(bin,args)=>{try{execFileSync(bin,args,{windowsHide:true,timeout:60000})}catch(e){console.error(String(e.stdout).slice(-600),String(e.stderr).slice(-600));throw Error(bin+' failed')}};
try{
  const mihomo=process.env.MIHOMO || 'C:/Program Files/Clash Verge/verge-mihomo.exe';
  for(const name of ['local-test.yaml','clients/mihomo/http.yaml']){
    const yaml=fs.readFileSync(name,'utf8');
    assert.equal(yaml.match(/RULE-SET,reject-/g)?.length,7);
    assert.equal(yaml.match(/proxies: \[REJECT, PASS\]/g)?.length,7);
    run(mihomo,['-t','-d',process.cwd(),'-f',path.resolve(name)]);
    console.log('Mihomo OK',name);
  }
  if(process.platform==='win32'){
    const bin='C:/Program Files/v2rayN-windows-64/bin/';
    const sg=bin+'sing_box/sing-box.exe';
    const routes=[json('nekobox-android/custom.json').route,json('throne/profile.json').route];
    if(fs.existsSync('clients/nekobox-android/remote.json'))routes.push(json('nekobox-android/remote.json').route);
    for(const route of routes){
      run(sg,['check','-c',temp('sing.json',{outbounds:['direct','proxy'].map(tag=>({type:'direct',tag})),route})]);
      console.log('sing-box route OK');
    }
    const rules=json('v2rayN/routing.json').map(({remarks,enabled,...r})=>({type:'field',...r}));
    const config={outbounds:['direct','proxy','block'].map(tag=>({protocol:tag==='block'?'blackhole':'freedom',tag})),routing:{rules}};
    run(bin+'xray/xray.exe',['run','-test','-config',temp('xray.json',config)]);
    console.log('Xray route OK');
  }
}finally{fs.rmSync(dir,{recursive:true,force:true})}
