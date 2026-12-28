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
import {domainToASCII} from 'node:url';
import {isIP} from 'node:net';
const protectedNames='anthropic.com claude.ai claude.com claude.app claudeusercontent.com claudemcpcontent.com openai.com chatgpt.com oaistatic.com oaiusercontent.com chat.openai.com.cdn.cloudflare.net production-openaicom-storage.azureedge.net'.split(' ');
const direct=new Set(('ru su xn--p1ai xn--p1acf xn--80adxhks xn--80asehdb xn--80aswg xn--c1avg xn--d1acj3b moscow xn--80adxhks yandex.com yandex.net yandex.cloud yastatic.net yandexwebcache.net yandexrdcrt.com yandex-chrome.com ya.cc yandex.by yandex.kz yandex.com.tr yandex-team.com yandexcloud.net yandexcloud.com vk.com vk.me vk.cc vk.net vkuser.net vk-cdn.net userapi.com vkvideo.com vkontakte.com mycdn.me ok.me mail.com.ru imgsmail.ru my.com sberbank.com sber.com tinkoff.com tbank.com ozon.com wildberries.com avito.com dzen.com rutube.com lenta.com kinopoisk.com 2gis.com gosuslugi.com').split(' '));
const shared=new Set(('amazonaws.com cloudfront.net fastly.net fastly.com cloudflare.com cloudflare.net akamai.net akamaiedge.net akamaized.net akamaihd.net azureedge.net azure.com windows.net trafficmanager.net azurewebsites.net azurefd.net googleusercontent.com googleapis.com gstatic.com github.io pages.dev workers.dev vercel.app netlify.app herokuapp.com appspot.com oraclecloud.com digitaloceanspaces.com b-cdn.net bunnycdn.com cachefly.net cdn77.org jsdelivr.net unpkg.com cloudflareinsights.com').split(' '));
const broad=new Set('google.com github.com githubusercontent.com microsoft.com amazon.com apple.com yahoo.com live.com bing.com wordpress.com blogspot.com wixsite.com notion.site'.split(' '));
function matches(set,host){
  const labels=host.split('.');
  return labels.some((_,i)=>set.has(labels.slice(i).join('.')));
}
const pslPath=process.env.PSL_FILE || 'C:/Program Files/Git/usr/share/perl5/vendor_perl/IO/Socket/SSL/PublicSuffix.pm';
const psl=root ? fs.readFileSync(pslPath,'utf8') : await fetch('https://publicsuffix.org/list/public_suffix_list.dat',{signal:AbortSignal.timeout(30000)}).then(r=>{assert(r.ok);return r.text()});
const suffixes=new Set(psl.split('===BEGIN ICANN DOMAINS===')[1].split('===END PRIVATE DOMAINS===')[0].split(/\r?\n/).map(x=>x.trim()).filter(x=>x&&!x.startsWith('//')).map(x=>domainToASCII(x)));
assert(suffixes.has('com.cy')&&suffixes.has('github.io'));
const special=new Set(domains);
const protectedSet=new Set(protectedNames);
const stats={};
function classify(host){
  if(!/^[a-z]{2,63}$|^xn--[a-z0-9-]+$/.test(host.split('.').at(-1))||isIP(host)||host.length>253||!host.includes('.')||!host.split('.').every(x=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(x)))return 'invalid';
  if(matches(direct,host))return 'direct';
  if(matches(protectedSet,host))return 'protected';
  if(broad.has(host)||suffixes.has(host)||suffixes.has('*.'+host.split('.').slice(1).join('.')))return 'public';
  if(!special.has(host)&&matches(shared,host))return 'shared';
  return 'proxy';
}
const inside=await source('itdoginfo/allow-domains','main','Russia/inside-raw.lst');
const blocked=await source('runetfreedom/russia-blocked-geosite','release','ru-blocked.txt');
assert(inside.size>800&&blocked.size>40000&&blocked.size<200000);
domains.clear();
for(const list of [special,inside,blocked]){
  for(const entry of list){
    if(list===blocked)assert(entry.startsWith('domain:'),entry);
    const host=entry.replace(/^domain:/,'');
    const result=classify(host);
    stats[result]=(stats[result]||0)+1;
    if(result==='proxy') domains.add(host);
  }
}
for(const host of [...domains]){
  if(matches(domains,host.split('.').slice(1).join('.')))domains.delete(host);
}
for(const host of ['foo.ru','com.cy','storage.googleapis.com','vk.com','yandex.net','github.io','.ua','1.1.1.1','cloudfront.net'])assert.notEqual(classify(host),'proxy',host);
for(const host of ['assets-proxy.anthropic.com','bridge.claudeusercontent.com','a.claudemcpcontent.com','api.anthropic.com'])assert.equal(classify(host),'protected');
assert(domains.size>20000);
for(const host of [...direct,...shared,...protectedNames])assert(!matches(domains,host),host);
for(const host of domains)assert.equal(classify(host),'proxy',host);
const previous='rules/proxy.list';
if(fs.existsSync(previous)){
  const count=fs.readFileSync(previous,'utf8').trim().split(/\s+/).length;
  if(count>20000)assert(Math.abs(domains.size-count)<count*0.2,'Review volume change above 20%');
}
console.log('ITDog',inside.size,'RunetFreedom',blocked.size,stats);

function proxy(host){
  return [...domains,...protectedNames].some(d=>host===d||host.endsWith('.'+d));
}
for(const host of ['sberbank.ru','gosuslugi.ru','xn--80asehdb.xn--p1ai','yandex.com','vk.com','mail.ru','ya.ru','tbank.ru','google.com','googleapis.com','storage.googleapis.com','cloudflare.com','github.com','notyoutube.com','youtube.com.example.org']) assert(!proxy(host),host);
for(const host of ['www.youtube.com','i.ytimg.com','web.telegram.org','chatgpt.com','cdn.discordapp.com']) assert(proxy(host),host);
const tg=await source('runetfreedom/russia-blocked-geoip','release','text/telegram.txt');
const reviewed=fs.readFileSync('telegram-approved.txt','utf8').trim().split(/\s+/);
assert.deepEqual([...tg].sort(),reviewed.sort(),'Review changes to Telegram networks manually');
const output={
  'private-services.list':protectedNames.sort().map(d=>'+.'+d),
  'direct.list':[...direct].sort().map(d=>'+.'+d),
  'proxy.list':[...domains].sort().map(d=>'+.'+d),
  'telegram-ip.list':reviewed
};
fs.mkdirSync('rules',{recursive:true});
function range(s){
 const [addr,len]=s.split('/'),v6=addr.includes(':'),bits=v6?128:32;
 assert(isIP(addr)&&/^\d+$/.test(len)&&Number(len)>0&&Number(len)<=bits,s);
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
console.log(domains.size,'filtered domains;',tg.size,'Telegram networks; tests OK');
const {buildReject}=await import('./reject.mjs');
await buildReject(root,suffixes);
await import('./clients.mjs');
