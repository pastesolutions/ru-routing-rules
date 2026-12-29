import fs from 'node:fs';
import assert from 'node:assert/strict';
import {isIP} from 'node:net';

// Xray common/geodata/geodat.proto. All used message fields are length-delimited.
function uint(n){
  assert(Number.isSafeInteger(n)&&n>=0);
  const bytes=[];
  while(n>=128){bytes.push(128|(n&127));n=Math.floor(n/128)}
  return Buffer.from([...bytes,n]);
}
function field(id,data){
  const payload=Buffer.from(data);
  return Buffer.concat([uint(id*8+2),uint(payload.length),payload]);
}
function domain(name,kind=2){
  // RootDomain = 2, Regex = 1
  return field(2,Buffer.concat([Buffer.from([8,kind]),field(2,name)]));
}
function cidr(value){
  const [addr,len]=value.split('/');
  const family=isIP(addr);
  assert(family && /^\d+$/.test(len) && +len<=(family===4?32:128),value);
  let ip;
  if(family===4)ip=Buffer.from(addr.split('.').map(Number));
  else {
    const [left,right]=addr.split('::').map(x=>x?x.split(':'):[]);
    const parts=right?[...left,...Array(8-left.length-right.length).fill('0'),...right]:left;
    assert(parts.length===8 && parts.every(p=>/^[a-f0-9]{1,4}$/i.test(p)));
    ip=Buffer.from(parts.map(p=>p.padStart(4,'0')).join(''),'hex');
  }
  return field(2,Buffer.concat([field(1,ip),Buffer.from([16]),uint(+len)]));
}
function entry(name,records){
  assert(records.length);
  return field(1,Buffer.concat([field(1,'RR-'+name.toUpperCase()),...records]));
}
export function generateGeo(groups,patterns){
  const sites=['discord','reject','ai','direct','proxy'],ips=['networks','telegram'];
  const records=sites.map(k=>entry(k,[
    ...groups[k].map(host=>domain(host)),
    ...(k==='reject'?patterns.map(p=>domain(p,1)):[])
  ]));
  fs.writeFileSync('clients/v2rayN/geosite.dat',Buffer.concat(records));
  fs.writeFileSync('clients/v2rayN/geoip.dat',Buffer.concat(ips.map(k=>entry(k,groups[k].map(cidr)))));
}
