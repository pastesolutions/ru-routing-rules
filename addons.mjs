import {torrentRules} from './torrent.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {baseURL} from './profiles.mjs';

const root=baseURL+'clients/';
const names=['reject','guard','ai','direct','networks','proxy','telegram'];
const targets=['block','block','proxy','direct','direct','proxy','proxy'];
const source=n=>(n==='guard'?'karing/':'sets/')+n+'.json';
const definitions=names.map(n=>({
  tag:'rr-'+n,type:'remote',format:'source',url:root+source(n),update_interval:'1d'
}));
function remoteRules(legacy){
  const rules=names.map((n,i)=>{
    const target=targets[i];
    const action=legacy?{outbound:target==='direct'?'bypass':target}
      :target==='block'?{action:'reject'}:{action:'route',outbound:target};
    return {rule_set:['rr-'+n],...action};
  });
  rules.splice(3,0,...torrentRules(legacy?'nekoray':'android'));
  return rules;
}
function extensions(write){
  const yaml=fs.readFileSync('clients/mihomo/http.yaml','utf8').replace(/\r/g,'');
  const body=yaml.slice(yaml.indexOf('profile:\n'));
  const header=yaml.slice(yaml.indexOf('mode: rule'),yaml.indexOf('  - name: private-browser')).replace(/^mixed-port: .*$/m,'').replace('\n\n','\n');
  const merge=header+body.replace(/^  - .*IN-NAME,private-browser.*\n/gm,'')
    .replaceAll('include-all-proxies: true','include-all: true');
  write('mihomo/merge.yaml',merge.trimEnd());
  const providers={};
  for(const entry of merge.split('\nrule-providers:\n')[1].split('\nrules:\n')[0].split(/^  (?=[\w-]+:)/m).filter(Boolean)){
    const [name,...lines]=entry.trimEnd().split('\n');
    const data=Object.fromEntries(lines.map(line=>line.trim().split(/: (.*)/).slice(0,2)));
    data.interval=Number(data.interval);
    assert(data.url.startsWith(baseURL+'rules/')&&data.interval===86400);
    providers[name.slice(0,-1)]=data;
  }
  const groups=[...body.matchAll(/^  - name: "?([^"\n]+)"?$/gm)].map(([,name])=>({
    name,type:'select',proxies:name.startsWith('MIXED ')?['PASS','PROXY','DIRECT','REJECT']:name==='Torrent'?['DIRECT','PROXY','REJECT']:['PROXY','PRIVATE'].includes(name)?['REJECT']:['REJECT','PASS']
  }));
  const rules=body.split('\nrules:\n')[1].trim().split(/\n/).map(x=>x.trim().slice(2));
  assert.equal(Object.keys(providers).length,12);
  assert.equal(groups.length,12);
  assert.equal(rules.at(-1),'MATCH,DIRECT');
  const payload=JSON.stringify({'rule-providers':providers,'proxy-groups':groups,rules},null,2);
  write('mihomo/script.js',`// Clash Verge Rev: apply to one subscription. No network calls.
function main(config) {
  const part = ${payload};
  const providers = Object.keys(config['proxy-providers'] || {});
  const nodes = (config.proxies || []).filter(p =>
    p && p.name && !['direct','reject','pass'].includes(String(p.type).toLowerCase())
  ).map(p => p.name);
  for (const group of part['proxy-groups']) {
    if (group.name.startsWith('MIXED ')) {
      group.proxies = group.proxies.concat(nodes);
      if (providers.length) group.use = providers;
      continue;
    }
    if (group.name !== 'PROXY' && group.name !== 'PRIVATE') continue;
    group.proxies = ['REJECT'].concat(nodes);
    if (providers.length) group.use = providers;
  }
  const mainPort = Number(config['mixed-port'] || 7897);
  const extra = [
    {name:'private-browser',type:'http',listen:'127.0.0.1',port:17891},
    {name:'mixed-extra',type:'mixed',listen:'127.0.0.1',port:17892,udp:true}
  ];
  const listeners = (config.listeners || []).filter(l => !extra.some(e =>
    l.name === e.name && l.type === e.type && Number(l.port) === e.port && l.listen === e.listen));
  for (const e of extra) {
    if (listeners.some(l => l.name === e.name || Number(l.port) === e.port) ||
        ['port','socks-port','redir-port','tproxy-port','mixed-port'].some(k => Number(config[k]) === e.port))
      throw Error('Port or listener already in use: '+e.port);
  }
  config.listeners = listeners.concat(extra);
  if (mainPort !== 7897) {
    part.rules = part.rules.map(r => r.replace('IN-PORT,7897,MIXED 7897','IN-PORT,'+mainPort+',MIXED '+mainPort));
    part['proxy-groups'].find(g => g.name === 'MIXED 7897').name = 'MIXED '+mainPort;
  }
  config.mode = 'rule';
  config.profile = Object.assign({}, config.profile || {}, {'store-selected':true});
  config['proxy-groups'] = part['proxy-groups'];
  config['rule-providers'] = Object.assign({}, config['rule-providers'] || {}, part['rule-providers']);
  config.rules = part.rules;
  return config;
}`);
}
export function generateAddons(write){
  extensions(write);
  const dns=[{port:53,action:'hijack-dns'},{protocol:'dns',action:'hijack-dns'},{action:'sniff'}];
  write('nekobox-android/remote.json',{route:{rules:[...dns,...remoteRules(false)],rule_set:definitions,final:'direct'}});
  write('nekoray/remote.json',{route:{'+rules':remoteRules(true),'+rule_set':definitions,final:'bypass'}});
  const sg=process.env.SING_BOX || (process.platform==='win32'?'C:/Program Files/v2rayN-windows-64/bin/sing_box/sing-box.exe':'sing-box');
  const rules=names.map((n,i)=>{
    const file='throne/rr-'+n+'.srs';
    execFileSync(sg,['rule-set','compile','clients/'+source(n),'-o','clients/'+file],{windowsHide:true});
    const target=targets[i];
    return {type:'custom',name:'RU '+n,rule_set:[root+file],
      ...(target==='block'?{action:'reject'}:{action:'route',outbound:target})};
  });
  execFileSync(sg,['rule-set','compile','clients/sets/torrent.json','-o','clients/throne/rr-torrent.srs'],{windowsHide:true});
  rules.splice(3,0,{type:'custom',name:'Torrent',rule_set:[root+'throne/rr-torrent.srs'],action:'route',outbound:'direct'});
  write('throne/remote-profile.json',{kind:'throne-route-profile',v:1,name:'RU selective',default_outbound:'direct',rules});
  write('throne/import.txt','throne://remoteroute/'+Buffer.from(root+'throne/remote-profile.json').toString('base64'));
}
