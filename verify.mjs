import {execFileSync,spawnSync} from 'node:child_process';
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
    for(const name of ['karing/guard','sets/ai','sets/direct','sets/networks','sets/proxy','sets/telegram','sets/reject']){
      run(sg,['rule-set','compile','clients/'+name+'.json','-o',path.join(dir,'check.srs')]);
    }
    for(const [name,host] of Object.entries({ai:'bridge.claudeusercontent.com',direct:'gosuslugi.ru',telegram:'149.154.160.1',proxy:'youtube.com',networks:'127.0.0.1'})){
      const message=spawnSync(sg,['rule-set','match','clients/sets/'+name+'.json',host],{encoding:'utf8',windowsHide:true});
      assert.equal(message.status,0);
      assert.match(message.stdout+message.stderr,/^match rules/m);
    }
    console.log('Karing: 7 sing-box rule sets compiled, sample matches OK');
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
