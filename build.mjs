import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
const approved=JSON.parse(fs.readFileSync('approved.json'));
const root=process.argv[2];
async function source(repo,branch,file) {
  let data;
  if(root) data=fs.readFileSync(path.join(root,repo.split('/')[1],file),'utf8');
  else {
    const res=await fetch('https://raw.githubusercontent.com/'+repo+'/'+branch+'/'+file,{signal:AbortSignal.timeout(30000)});
    assert(res.ok,file+' HTTP '+res.status);
    data=await res.text();
  }
  return new Set(data.trim().toLowerCase().split(/\s+/));
}
const domains=new Set();
for(const [service,items] of Object.entries(approved)){
  const file=service==='inside'?'Russia/inside-raw.lst':'Services/'+service+'.lst';
  const upstream=await source('itdoginfo/allow-domains','main',file);
  for(const name of items.split(' ')){
    assert(/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(name),name);
    assert(upstream.has(name),'Review missing domain: '+name);
    domains.add(name);
  }
}
function proxy(host){
  return [...domains].some(d=>host===d||host.endsWith('.'+d));
}
for(const host of ['sberbank.ru','gosuslugi.ru','xn--80asehdb.xn--p1ai','yandex.com','vk.com','mail.ru','ya.ru','tbank.ru','google.com','googleapis.com','storage.googleapis.com','cloudflare.com','github.com','notyoutube.com','youtube.com.example.org']) assert(!proxy(host),host);
for(const host of ['www.youtube.com','i.ytimg.com','web.telegram.org','chatgpt.com','cdn.discordapp.com']) assert(proxy(host),host);
const tg=await source('runetfreedom/russia-blocked-geoip','release','text/telegram.txt');
const reviewed=fs.readFileSync('telegram-approved.txt','utf8').trim().split(/\s+/);
assert.deepEqual([...tg].sort(),reviewed.sort(),'Review changes to Telegram networks manually');
const output={
  'proxy.list':[...domains].sort().map(d=>'+.'+d),
  'telegram-ip.list':reviewed
};
fs.mkdirSync('rules',{recursive:true});
function range(s){
 const [addr,len]=s.split('/'),v6=addr.includes(':'),bits=v6?128:32;
 let parts=addr.split(v6?':':'.');
 if(v6&&addr.includes('::')){
 const [l,r]=addr.split('::').map(x=>x?x.split(':'):[]);
 parts=[...l,...Array(8-l.length-r.length).fill('0'),...r];
 }
 assert.equal(parts.length,v6?8:4);
 const start=parts.reduce((n,x)=>n*BigInt(v6?65536:256)+BigInt(parseInt(x,v6?16:10)),0n);
 return {bits,start,end:start+(1n<<BigInt(bits-Number(len)))};
}
const ru=await source('runetfreedom/russia-blocked-geoip','release','text/ru.txt');
assert(ru.size>1000);
const networks=[...ru].map(range);
const hits=reviewed.filter(s=>{
 const t=range(s);
 return networks.some(r=>r.bits===t.bits&&r.start<t.end&&t.start<r.end);
});
console.log('RU ranges:',ru.size,'Telegram overlaps:',hits);
assert.equal(hits.length,0);
fs.writeFileSync('rules/ru-local.txt',[...ru].join('\n')+'\n');
for(const [name,lines] of Object.entries(output))fs.writeFileSync('rules/'+name,lines.join('\n')+'\n');
console.log(domains.size,'approved domains;',tg.size,'Telegram networks; tests OK');
