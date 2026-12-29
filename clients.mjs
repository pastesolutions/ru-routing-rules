import {discordApps,discordDomains,discordRules,discordSet} from './discord.mjs';
import {generateGeo} from './geo.mjs';
import {processes,torrentRules,shadowAgents} from './torrent.mjs';
import {baseURL,exceptPattern} from './profiles.mjs';
import {manual} from './reject.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const read = file => fs.readFileSync('rules/'+file,'utf8').trim().split(/\s+/).map(x=>x.replace(/^\+\./,''));
const ai=read('private-services.list'), direct=read('direct.list'), proxy=read('proxy.list');
const ru=read('ru-local.txt'), telegram=read('telegram-ip.list');
const lan=['10.0.0.0/8','127.0.0.0/8','172.16.0.0/12','192.168.0.0/16','169.254.0.0/16','::1/128','fc00::/7','fe80::/10'];
const networks=[...lan,...ru];
const groups={reject:read("reject.list"),ai,direct,proxy,networks,telegram};
const white=manual('whitelist.txt');
const exceptions=new Map();
for(const name of white){
  const parts=name.split('.');
  for(let i=1;i<parts.length-1;i++){
    const parent=parts.slice(i).join('.');
    if(!exceptions.has(parent))exceptions.set(parent,[]);
    exceptions.get(parent).push(name);
  }
}
const conditional=groups.reject.filter(n=>exceptions.has(n));
groups.reject=groups.reject.filter(n=>!exceptions.has(n));
const patterns=conditional.map(n=>exceptPattern(n,exceptions.get(n)));
const extra=k=>k==='reject'&&patterns.length?{domain_regex:patterns}:{};
const field=k=>['networks','telegram'].includes(k)?'ip_cidr':'domain_suffix';
const write=(file,data)=>{
  const dest='clients/'+file;
  fs.mkdirSync(dest.slice(0,dest.lastIndexOf('/')),{recursive:true});
  fs.writeFileSync(dest,(typeof data==='string'?data:JSON.stringify(data))+'\n');
};
for(const [key,values] of Object.entries(groups)){
  write('sets/'+key+'.json',{version:1,rules:[{[field(key)]:values,...extra(key)}]});
}
// Karing loads headless rules through remote Rule Set URLs.
write('karing/guard.json',{version:1,rules:[
  {type:'logical',mode:'and',rules:[
    {domain_suffix:ai},
    {type:'logical',mode:'or',rules:[{network:'udp'},{ip_cidr:networks}]}
  ]}
]});
// Karing custom diversion import, based on assets/datas/preset/ru.json.
const karing=[
  ['Блокировки','block','sets/reject'],
  ['Claude и OpenAI — UDP и российские сети','block','karing/guard'],
  ['Claude и OpenAI','currentSelected','sets/ai'],
  ['Российские домены','direct','sets/direct'],
  ['Российские и локальные сети','direct','sets/networks'],
  ['Выборочный прокси','currentSelected','sets/proxy'],
  ['Telegram IP','currentSelected','sets/telegram']
];
const profile=karing.map(([name,outbound,file])=>({
  name,outbound,switch:true,rule_set:[baseURL+'clients/'+file+'.json']
}));
write('sets/torrent.json',{version:1,rules:[{process_name:processes}]});
profile.splice(3,0,{name:'Torrent',outbound:'direct',switch:true,protocol:['bittorrent']});
write('sets/discord.json',{version:1,rules:discordSet});
profile.splice(3,0,{name:'Discord',outbound:'currentSelected',switch:true,rule_set:[baseURL+'clients/sets/discord.json']});
write('karing/diversion_rules_custom.json',{rules:profile});
const order=[['reject','block'],['ai','block','udp'],['ai','proxy'],['direct','direct'],['networks','direct'],['proxy','proxy'],['telegram','proxy']];
const rules=(platform='android')=>{
const legacy=platform==='nekoray';
const result=order.map(([k,target,network])=>({
  [field(k)]:groups[k],...extra(k),
  ...(network?{network}:{}),
  ...(legacy?{outbound:target==='direct'?'bypass':target}:target==='block'?{action:'reject'}:{action:'route',outbound:target})
}));
result.splice(2,0,{type:'logical',mode:'and',rules:[
  {domain_suffix:ai}, {ip_cidr:networks}
],...(legacy?{outbound:'block'}:{action:'reject'})});
result.splice(4,0,...discordRules(platform),...torrentRules(platform));
return result;
};
write('nekobox-android/custom.json',{route:{
  rules:[{port:53,action:'hijack-dns'},{protocol:'dns',action:'hijack-dns'},{action:'sniff'},...rules()],final:'direct'
}});
write('nekoray/custom-routes.json',{rules:rules('nekoray')});
write('throne/profile.json',{kind:'throne-route-profile',v:1,name:'RU selective',default_outbound:'direct',raw:true,route:{rules:[{action:'sniff'},...rules('throne')],final:'direct'}});
const xray=order.map(([k,outboundTag,network])=>({
  enabled:true,remarks:'RU '+k+' '+outboundTag,outboundTag,...(network?{network}:{}),
  ...(field(k)==='ip_cidr'?{ip:['geoip:rr-'+k]}:{domain:['geosite:rr-'+k]})
}));
xray.splice(2,0,{enabled:true,remarks:'AI restricted networks',outboundTag:'block',domain:['geosite:rr-ai'],ip:['geoip:rr-networks']});
xray.splice(4,0,{enabled:true,remarks:'Torrent',protocol:['bittorrent'],outboundTag:'direct'});
xray.splice(4,0,
  {enabled:true,remarks:'Discord domains',domain:['geosite:rr-discord'],outboundTag:'proxy'},
  {enabled:true,remarks:'Discord apps',process:discordApps,outboundTag:'proxy'});
xray.push({enabled:true,remarks:'Default direct',network:'tcp,udp',outboundTag:'direct'});
write('v2rayN/routing.json',xray);
generateGeo({...groups,discord:discordDomains},patterns);
const shadow=['[General]','bypass-system = true','skip-proxy = localhost, 127.0.0.1','[Proxy Group]','Discord = select,PROXY,DIRECT,REJECT','Torrent = select,DIRECT,PROXY,REJECT','[Rule]'];
for(const parent of conditional){
  const not=exceptions.get(parent).map(n=>'(NOT,((DOMAIN-SUFFIX,'+n+')))').join(',');
  shadow.push('AND,((DOMAIN-SUFFIX,'+parent+'),'+not+'),REJECT');
}
const small=[...shadow];
for(const [k,target,network] of order){
  if(network){
    for(const host of groups[k]){const row='AND,((DOMAIN-SUFFIX,'+host+'),(PROTOCOL,UDP)),REJECT';shadow.push(row);small.push(row)}
    continue;
  }
  if(k==='ai')for(const host of ai){
    const row='AND,((DOMAIN-SUFFIX,'+host+'),(GEOIP,RU)),REJECT';
    shadow.push(row);
    small.push(row);
  }
  if(k==='direct')for(const host of discordDomains){
    const row='DOMAIN-SUFFIX,'+host+',Discord';
    small.push(row);
    shadow.push(row);
  }
  if(k==='direct')for(const agent of shadowAgents){
    const row='USER-AGENT,'+agent+'*,Torrent';
    shadow.push(row);
    small.push(row);
  }
  const entries=[];
  for(const item of groups[k]){
    const type=field(k)==='domain_suffix'?'DOMAIN-SUFFIX':item.includes(':')?'IP-CIDR6':'IP-CIDR';
    entries.push([type,item].join(','));
    shadow.push([type,item,target==='block'?'REJECT':target.toUpperCase()].join(','));
  }
  write('shadowrocket/'+k+'.list',entries.join('\n'));
  small.push('RULE-SET,'+baseURL+'clients/shadowrocket/'+k+'.list,'+(target==='block'?'REJECT':target.toUpperCase()));
}
small.push('FINAL,DIRECT');
write('shadowrocket/remote.conf',small.join('\n'));
shadow.push('FINAL,DIRECT');
write('shadowrocket/selective.conf',shadow.join('\n'));
const json=f=>JSON.parse(fs.readFileSync('clients/'+f,'utf8'));
const imported=json('karing/diversion_rules_custom.json').rules;
assert.deepEqual(imported.splice(3,1)[0],{name:'Discord',outbound:'currentSelected',switch:true,rule_set:[baseURL+'clients/sets/discord.json']});
assert.deepEqual(imported.splice(3,1)[0],{name:'Torrent',outbound:'direct',switch:true,protocol:['bittorrent']});
assert.deepEqual(imported.map(r=>r.outbound),['block','block','currentSelected','direct','direct','currentSelected','currentSelected']);
for(const [i,r] of imported.entries()){
  assert(r.switch && r.rule_set.length===1);
  assert.equal(r.rule_set[0],baseURL+'clients/'+karing[i][2]+'.json');
  assert(json(karing[i][2]+'.json').rules.length>0);
}
assert.deepEqual(json('karing/guard.json').rules[0].rules,[{domain_suffix:ai},{type:'logical',mode:'or',rules:[{network:'udp'},{ip_cidr:networks}]}]);
const {generateAddons}=await import('./addons.mjs');
generateAddons(write);
const compact=json('nekobox-android/remote.json');
assert(JSON.stringify(compact).length<5000);
assert.equal(compact.route.rule_set.length,7);
assert(shadow[7].endsWith(",REJECT"));
const checkOnly = new Set(groups.reject);
const gambling = read('reject-gambling.list');
const independent = gambling.find(n=>!n.split('.').some((_,i)=>checkOnly.has(n.split('.').slice(i).join('.'))));
assert(independent && !shadow.includes('DOMAIN-SUFFIX,'+independent+',REJECT'));
assert.equal(shadow.filter(line=>line.endsWith(',REJECT')&&line.startsWith('DOMAIN-SUFFIX,')).length,groups.reject.length);
const sets=[json('nekobox-android/custom.json').route.rules.slice(3),json('nekoray/custom-routes.json').rules,json('throne/profile.json').route.rules.slice(1),json('v2rayN/routing.json').slice(0,-1)];
for(const [i,list] of sets.entries()){
  const [dc,client]=list.splice(4,2);
  assert.deepEqual(dc.domain??dc.domain_suffix,i===3?['geosite:rr-discord']:discordDomains);
  assert((client.process??client.process_name??client.package_name).includes(i===0?'com.discord':'Discord'));
  for(const rule of [dc,client])assert.equal(rule.outboundTag??rule.outbound,'proxy');
  const [bt,app]=list.splice(4,i===3?1:2);
  assert.deepEqual(bt.protocol,['bittorrent']);
  assert.equal(bt.outboundTag??bt.outbound,i===1?'bypass':'direct');
  if(i!==3)assert.deepEqual(app,torrentRules(['android','nekoray','throne'][i])[1]);

  const [guard]=list.splice(2,1);
  assert.equal(guard.outboundTag??guard.outbound??guard.action,guard.action?'reject':'block');
  if(i===3){
    assert.deepEqual(guard.domain,['geosite:rr-ai']);
    assert.deepEqual(guard.ip,['geoip:rr-networks']);
  }else assert.deepEqual(guard.rules[1].ip_cidr,networks);
  assert.equal(list.length,order.length);
  for(const [index,[key,target,net]] of order.entries()){
    const r=list[index], out=r.outboundTag??r.outbound??(r.action==='reject'?'block':'');
    assert.equal(out==='bypass'?'direct':out,target);
    assert.equal(r.network,net);
    if(i===3){
      const ip=field(key)==='ip_cidr';
      assert.deepEqual(ip?r.ip:r.domain,[(ip?'geoip:':'geosite:')+'rr-'+key]);
    }else assert.deepEqual(r[field(key)],groups[key]);
  }
}
for(const host of ['claudeusercontent.com','claudemcpcontent.com','anthropic.com','claude.ai']){
  assert(shadow.includes('AND,((DOMAIN-SUFFIX,'+host+'),(PROTOCOL,UDP)),REJECT'));
  assert(ai.includes(host)&&shadow.includes('DOMAIN-SUFFIX,'+host+',PROXY'));
}
assert(shadow.includes('DOMAIN-SUFFIX,ru,DIRECT')&&shadow.at(-1)==='FINAL,DIRECT');
console.log('Client exports verified; compact Android JSON:',JSON.stringify(compact).length,'chars');
