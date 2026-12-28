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
write('karing/diversion_rules_custom.json',{rules:profile});
const order=[['reject','block'],['ai','block','udp'],['ai','proxy'],['direct','direct'],['networks','direct'],['proxy','proxy'],['telegram','proxy']];
const rules=({legacy=false,remote=false}={})=>{
const result=order.map(([k,target,network])=>({
  ...(remote&&['reject','proxy','networks'].includes(k)?{rule_set:[k]}:{[field(k)]:groups[k],...extra(k)}),
  ...(network?{network}:{}),
  ...(legacy?{outbound:target==='direct'?'bypass':target}:target==='block'?{action:'reject'}:{action:'route',outbound:target})
}));
result.splice(2,0,{type:'logical',mode:'and',rules:[
  {domain_suffix:ai}, remote?{rule_set:['networks']}:{ip_cidr:networks}
],...(legacy?{outbound:'block'}:{action:'reject'})});
return result;
};
const android=(base='')=>({route:{
  ...(base?{rule_set:['reject','networks','proxy'].map(tag=>({type:'remote',tag,format:'source',url:base+'/sets/'+tag+'.json',update_interval:'1d'}))}:{}),
  rules:[{port:53,action:'hijack-dns'},{protocol:'dns',action:'hijack-dns'},{action:'sniff'},...rules({remote:!!base})],final:'direct'
}});
write('nekobox-android/custom.json',android());
const repo=process.env.GITHUB_REPOSITORY;
if(repo){
  assert(/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo));
  write('nekobox-android/remote.json',android('https://raw.githubusercontent.com/'+repo+'/main/clients'));
}
write('nekoray/custom-routes.json',{rules:rules({legacy:true})});
write('throne/profile.json',{kind:'throne-route-profile',v:1,name:'RU selective',default_outbound:'direct',raw:true,route:{rules:rules(),final:'direct'}});
const xray=order.map(([k,outboundTag,network])=>({
  enabled:true,remarks:'RU '+k+' '+outboundTag,outboundTag,...(network?{network}:{}),
  ...(field(k)==='ip_cidr'?{ip:groups[k]}:{domain:groups[k].map(host=>'domain:'+host)})
}));
if(patterns.length)xray[0].domain.push(...patterns.map(s=>'regexp:'+s));
xray.splice(2,0,{enabled:true,remarks:'AI restricted networks',outboundTag:'block',domain:ai.map(n=>'domain:'+n),ip:networks});
xray.push({enabled:true,remarks:'Default direct',network:'tcp,udp',outboundTag:'direct'});
write('v2rayN/routing.json',xray);
const shadow=['[General]','bypass-system = true','skip-proxy = localhost, 127.0.0.1','[Rule]'];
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
assert.deepEqual(imported.map(r=>r.outbound),['block','block','currentSelected','direct','direct','currentSelected','currentSelected']);
for(const [i,r] of imported.entries()){
  assert(r.switch && r.rule_set.length===1);
  assert.equal(r.rule_set[0],baseURL+'clients/'+karing[i][2]+'.json');
  assert(json(karing[i][2]+'.json').rules.length>0);
}
assert.deepEqual(json('karing/guard.json').rules[0].rules,[{domain_suffix:ai},{type:'logical',mode:'or',rules:[{network:'udp'},{ip_cidr:networks}]}]);
const compact=android('https://example.org/clients');
assert(JSON.stringify(compact).length<5000);
for(const r of compact.route.rule_set)assert(json('sets/'+r.tag+'.json').rules[0][field(r.tag)].length===groups[r.tag].length);
assert(shadow[4].endsWith(",REJECT"));
const checkOnly = new Set(groups.reject);
const gambling = read('reject-gambling.list');
const independent = gambling.find(n=>!n.split('.').some((_,i)=>checkOnly.has(n.split('.').slice(i).join('.'))));
assert(independent && !shadow.includes('DOMAIN-SUFFIX,'+independent+',REJECT'));
assert.equal(shadow.filter(line=>line.endsWith(',REJECT')&&line.startsWith('DOMAIN-SUFFIX,')).length,groups.reject.length);
const sets=[json('nekobox-android/custom.json').route.rules.slice(3),json('nekoray/custom-routes.json').rules,json('throne/profile.json').route.rules,json('v2rayN/routing.json').slice(0,-1)];
for(const list of sets){
  const [guard]=list.splice(2,1);
  assert.equal(guard.outboundTag??guard.outbound??guard.action,guard.action?'reject':'block');
  assert.deepEqual(guard.ip??guard.rules[1].ip_cidr,networks);
  assert.equal(list.length,order.length);
  for(const [index,[key,target,net]] of order.entries()){
    const r=list[index], out=r.outboundTag??r.outbound??(r.action==='reject'?'block':'');
    assert.equal(out==='bypass'?'direct':out,target);
    assert.equal(r.network,net);
    assert.deepEqual(r.domain?.filter(d=>d.startsWith("domain:")).map(d=>d.slice(7))??r.ip??r[field(key)],groups[key]);
  }
}
for(const host of ['claudeusercontent.com','claudemcpcontent.com','anthropic.com','claude.ai']){
  assert(shadow.includes('AND,((DOMAIN-SUFFIX,'+host+'),(PROTOCOL,UDP)),REJECT'));
  assert(ai.includes(host)&&shadow.includes('DOMAIN-SUFFIX,'+host+',PROXY'));
}
assert(shadow.includes('DOMAIN-SUFFIX,ru,DIRECT')&&shadow.at(-1)==='FINAL,DIRECT');
console.log('6 client exports verified; compact Android JSON:',JSON.stringify(compact).length,'chars');
