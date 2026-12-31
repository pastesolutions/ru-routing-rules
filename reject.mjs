import {render,httpProfile} from './profiles.mjs';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {isIP} from 'node:net';
import {domainToASCII} from 'node:url';

const labels={
  manual:'Свои блокировки', threats:'Угрозы и фишинг',
  windows:'Телеметрия Windows', android:'Телеметрия Android',
  apple:'Телеметрия Apple', ads:'Реклама и трекеры', gambling:'Азартные игры'
};
const rows=text=>text.toLowerCase().split(/\r?\n/).map(x=>x.split('#')[0].trim()).filter(Boolean);
export const manual=file=>rows(fs.readFileSync(file,'utf8')).map(name=>{
  const ascii=domainToASCII(name);
  assert(!/[\s\/:?#@%]/.test(name)&&ascii.includes('.')&&!isIP(ascii),name);
  return ascii;
});
function suffix(set,name){
  for(;;){
    if(set.has(name))return true;
    const i=name.indexOf('.');
    if(i<0)return false;
    name=name.slice(i+1);
  }
}
function parents(names){
  const out=new Set();
  for(let n of names)while(n.includes('.')){n=n.slice(n.indexOf('.')+1);out.add(n)}
  return out;
}
function validateFeed(text,key,feed){
  const entries=rows(text);
  assert(entries.length>(['ads','threats','gambling'].includes(key)?50000:10),feed);
  const expected=text.match(/# Number of entries: (\d+)/i);
  if(expected)assert.equal(entries.length,Number(expected[1]),feed);
  return entries;
}

async function downloadFeed(file,win,key,feed){
  const sources=win?['https://raw.githubusercontent.com/runetfreedom/russia-blocked-geosite/release/']:[
    'https://hagezi-mirror.dnsbunker.org/',
    'https://gitlab.com/hagezi/mirror/-/raw/main/dns-blocklists/',
    'https://codeberg.org/hagezi/mirror2/raw/branch/main/dns-blocklists/'
  ];
  for(const base of sources){
    const url=base+file;
    try{
      const res=await fetch(url,{signal:AbortSignal.timeout(45000)});
      if(!res.ok)throw Error('HTTP '+res.status);
      const text=await res.text();
      if(!win && !/^# Number of entries: [0-9]+\s*$/im.test(text))throw Error('Unexpected HaGeZi response');
      return validateFeed(text,key,feed);
    }catch(error){
      console.warn(feed,url,error.message);
    }
  }
  throw Error('All sources failed for '+feed);
}

export async function buildReject(root,psl){
  const white=new Set(manual('whitelist.txt'));
  for(const n of white)assert(/^[a-z0-9_-]+(?:[.][a-z0-9_-]+)+$/.test(n)&&!psl.has(n),n);
  const defs={
    manual:[],threats:['tif.mini'],windows:['native.winoffice','win-spy'],
    android:['native.huawei','native.samsung','native.xiaomi','native.oppo-realme','native.vivo'],
    apple:['native.apple'],ads:['multi'],gambling:['gambling.mini']
  };
  const sets={},common=new Set();
  for(const [key,feeds] of Object.entries(defs)){
    const set=sets[key]=new Set();
    function add(name){
      if(!/^[a-z0-9_-]+(?:\.[a-z0-9_-]+)+$/.test(name)||isIP(name)||psl.has(name)||psl.has('*.'+name.slice(name.indexOf('.')+1))){
        if(key==='manual')throw Error('Invalid manual domain: '+name);
        return;
      }
      if(suffix(white,name))return;
      if(key==='ads'&&['android','apple','windows'].some(k=>suffix(sets[k],name)))return;
      set.add(name);
    }
    if(key==='manual')manual('block.txt').forEach(add);
    for(const feed of feeds){
      const win=feed==='win-spy';
      const repo=win?'runetfreedom/russia-blocked-geosite':'hagezi/dns-blocklists';
      const file=win?'win-spy.txt':'wildcard/'+feed+'-onlydomains.txt';
      const entries=root
        ? validateFeed(fs.readFileSync(path.join(root,repo.split('/')[1],file),'utf8'),key,feed)
        : await downloadFeed(file,win,key,feed);
      entries.forEach(add);
    }
    if(key==='ads'){
      const ancestors=parents([...sets.windows,...sets.android,...sets.apple]);
      for(const name of ancestors)set.delete(name);
    }
    for(const name of set)if(suffix(set,name.slice(name.indexOf('.')+1)))set.delete(name);
    if(key!=='manual')assert(set.size>0,key);
    if(key!=='gambling')for(const name of set)common.add(name);
    console.log(key,set.size);
  }
  for(const name of common)if(suffix(common,name.slice(name.indexOf('.')+1)))common.delete(name);
  const exclusive=[...sets.gambling].find(x=>!suffix(common,x));
  assert(exclusive);
  console.log('Other clients:',common.size,'gambling-only example excluded:',exclusive);
  const save=(file,set)=>fs.writeFileSync('rules/'+file+'.list',[...set].sort().map(x=>'+.'+x).join('\n')+'\n');
  for(const [key,set] of Object.entries(sets))save('reject-'+key,set.size?set:new Set(['manual-empty.invalid']));
  save('reject',common);
  const keys=Object.keys(labels);
  const groups=keys.map(k=>'  - name: "'+labels[k]+'"\n    type: select\n    proxies: [REJECT, PASS]').join('\n');
  const providers=keys.map(k=>'  reject-'+k+':\n    type: file\n    behavior: domain\n    format: text\n    path: ./rules/reject-'+k+'.list').join('\n');
  const base=fs.readFileSync('mihomo.template.yaml','utf8');
  const local=render(base,labels,groups,providers,[...white]);
  assert.equal(local,render(base.replace(/\r?\n/g,'\r\n'),labels,groups,providers,[...white]));
  fs.mkdirSync('clients/mihomo',{recursive:true});
  fs.writeFileSync('clients/mihomo/http.yaml',httpProfile(local));
  fs.writeFileSync('local-test.yaml',local);
}
