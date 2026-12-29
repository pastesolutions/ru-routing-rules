import vm from 'node:vm';
import {baseURL} from './profiles.mjs';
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
  for(const name of ['local-test.yaml','clients/mihomo/http.yaml','clients/mihomo/merge.yaml']){
    const yaml=fs.readFileSync(name,'utf8');
    assert.equal(yaml.match(/RULE-SET,reject-/g)?.length,7);
    assert.equal(yaml.match(/proxies: \[REJECT, PASS\]/g)?.length,7);
    run(mihomo,['-t','-d',process.cwd(),'-f',path.resolve(name)]);
    console.log('Mihomo OK',name);
  }
  checkAddons(mihomo);
  {
    const bin='C:/Program Files/v2rayN-windows-64/bin/';
    const sg=process.env.SING_BOX || bin+'sing_box/sing-box.exe';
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
  }
  if(process.platform==='win32'||process.env.XRAY){
    const bin='C:/Program Files/v2rayN-windows-64/bin/';
    const xray=process.env.XRAY || bin+'xray/xray.exe';
    const rules=json('v2rayN/routing.json').map(({remarks,enabled,...r})=>({type:'field',...r}));
    const config={outbounds:['direct','proxy','block'].map(tag=>({protocol:tag==='block'?'blackhole':'freedom',tag})),routing:{rules}};
    execFileSync(xray,['run','-test','-config',temp('xray.json',config)],{
      windowsHide:true,timeout:90000,stdio:'inherit',cwd:dir,
      env:{...process.env,XRAY_LOCATION_ASSET:path.resolve('clients/v2rayN')}
    });
    console.log('Xray Geo OK');
  }
}finally{fs.rmSync(dir,{recursive:true,force:true})}

function checkAddons(mihomo){
  const script=fs.readFileSync('clients/mihomo/script.js','utf8');
  const apply=vm.runInNewContext(script+'\nmain');
  const node={name:'Local example',type:'socks5',server:'127.0.0.1',port:9};
  const source={proxies:[node],dns:{enable:false},tun:{enable:false},rules:['MATCH,REJECT']};
  const cfg=apply(structuredClone(source));
  for(const key of ['proxies','dns','tun'])assert.deepEqual(cfg[key],source[key]);
  assert.equal(cfg['proxy-groups'].length,12);
  assert(!Object.hasOwn(cfg,'mixed-port'));
  assert(!/^mixed-port:/m.test(fs.readFileSync('clients/mihomo/merge.yaml','utf8')));
  const existing={'mixed-port':7890};
  Object.defineProperty(existing,'mixed-port',{writable:false});
  assert.equal(apply(existing)['mixed-port'],7890);
  for(const port of [17892,17893]){
    assert(cfg.listeners.some(l=>l.type==='mixed' && l.listen==='127.0.0.1' && l.port===port && l.udp));
    const g=cfg['proxy-groups'].find(g=>g.name==='MIXED '+port);
    assert.deepEqual([...g.proxies],['PASS','PROXY','DIRECT','REJECT',node.name]);
    const pos=cfg.rules.indexOf(port===17893?'IN-NAME,mixed-second,MIXED 17893':'IN-NAME,mixed-extra,MIXED 17892');
    assert(pos>cfg.rules.indexOf('RULE-SET,sensitive,REJECT') && pos<cfg.rules.indexOf('PROCESS-NAME,qbittorrent.exe,Torrent'));
  }
  assert.throws(()=>apply({'mixed-port':17892}),/already in use/);
  assert.throws(()=>apply({listeners:[{name:'other',port:17892}]}),/already in use/);
  assert.throws(()=>apply({'mixed-port':17893}),/already in use/);
  for(const port of [7890,7897]){
    const main=apply({'mixed-port':port});
    assert(!main.rules.some(r=>r.startsWith('IN-PORT,')));
    assert(!main['proxy-groups'].some(g=>g.name==='MIXED '+port));
  }
  assert.equal(cfg.rules.filter(s=>s.includes('RULE-SET,reject-')).length,7);
  assert.equal(Object.keys(cfg['rule-providers']).length,12);
  assert.equal(cfg.rules.at(-1),'MATCH,DIRECT');
  for(const group of cfg['proxy-groups'].slice(-2))assert.deepEqual([...group.proxies],['REJECT',node.name]);
  assert.equal(JSON.stringify(apply(cfg)),JSON.stringify(cfg));
  const provider=apply({'proxy-providers':{subscription:{}}});
  for(const group of provider['proxy-groups'].slice(-2))assert.deepEqual([...group.use],['subscription']);
  run(mihomo,['-t','-d',process.cwd(),'-f',temp('extended.yaml',cfg)]);
  const throne=json('throne/remote-profile.json');
  assert(!throne.raw && throne.default_outbound==='direct');
  const link=fs.readFileSync('clients/throne/import.txt','utf8').trim();
  assert.equal(Buffer.from(link.split('remoteroute/')[1],'base64').toString(),baseURL+'clients/throne/remote-profile.json');
  const neko=json('nekoray/remote.json').route;
  const android=json('nekobox-android/remote.json').route;
  assert.deepEqual(neko['+rule_set'],android.rule_set);
  assert.equal(neko.final,'bypass');
  assert.equal(android.final,'direct');
  assert.deepEqual([...cfg['proxy-groups'].find(g=>g.name==='Torrent').proxies],['DIRECT','PROXY','REJECT']);
  assert(cfg.rules.indexOf('PROCESS-NAME,qbittorrent.exe,Torrent')>cfg.rules.indexOf('RULE-SET,sensitive,REJECT'));
  for(const [rules,index,target] of [[android.rules,6,'direct'],[neko['+rules'],3,'bypass']]){
    const [bt,apps]=rules.splice(index,2);
    assert.deepEqual(bt.protocol,['bittorrent']);
    assert.equal(bt.outbound,target);
    assert.equal(apps.outbound,target);
    assert((apps.package_name??apps.process_name).includes(target==='direct'?'org.proninyaroslav.libretorrent':'qbittorrent.exe'));
  }
  const [torrent]=throne.rules.splice(3,1);
  assert.equal(torrent.outbound,'direct');
  assert.deepEqual(torrent.rule_set,[baseURL+'clients/throne/rr-torrent.srs']);
  const actions=['block','block','proxy','direct','direct','proxy','proxy'];
  for(const [i,target] of actions.entries()){
    const def=android.rule_set[i], tr=throne.rules[i], a=android.rules[i+3], n=neko['+rules'][i];
    assert.deepEqual(tr.rule_set,[baseURL+'clients/throne/'+def.tag+'.srs']);
    assert.equal(tr.outbound??(tr.action==='reject'?'block':''),target);
    assert.equal(a.outbound??(a.action==='reject'?'block':''),target);
    assert.equal(n.outbound,target==='direct'?'bypass':target);
    assert.deepEqual(n.rule_set,[def.tag]);
    assert.deepEqual(a.rule_set,[def.tag]);
    assert(def.url.startsWith(baseURL)&&fs.existsSync(def.url.slice(baseURL.length)));
    assert(fs.statSync(tr.rule_set[0].slice(baseURL.length)).size>0);
  }
  console.log('Extensions, subscription nodes, remote routes and URLs OK');
}
