import {clashDiscord} from './discord.mjs';
import {processes,packages} from './torrent.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
export const repository=process.env.GITHUB_REPOSITORY || 'pastesolutions/ru-routing-rules';
assert(/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repository));
export const baseURL='https://raw.githubusercontent.com/'+repository+'/main/';

// Match a blocked suffix except selected subtrees. RE2 has no lookahead.
// Compare suffixes one character at a time from the right, stopping at
// the first mismatch. A matching label boundary exempts the entire subtree.
export function exceptPattern(parent,exceptions){
  const literal=s=>s.replaceAll('.','[.]');
  function branch(paths){
    if(paths.includes(''))return '(?:.*[^.])';
    const tails=[...new Set(paths.map(s=>s.at(-1)))];
    const parts=['','.*[^'+tails.join('').replaceAll('-','')+(tails.includes('-')?'-':'')+']'];
    for(const c of tails){
      parts.push(branch(paths.filter(s=>s.endsWith(c)).map(s=>s.slice(0,-1)))+literal(c));
    }
    return '(?:'+parts.join('|')+')';
  }
  const rel=exceptions.map(x=>x.slice(0,-parent.length-1));
  return '^(?:'+branch(rel)+'[.])?'+literal(parent)+'$';
}

export function render(base,labels,groups,providers,whitelist){
  const keys=Object.keys(labels);
  const exclusions=whitelist.map(n=>'(NOT,((DOMAIN-SUFFIX,'+n+')))').join(',');
  const lines=keys.map(k=>{
    const rule='RULE-SET,reject-'+k;
    return '  - '+(exclusions?'AND,(('+rule+'),'+exclusions+')':rule)+','+labels[k];
  });
  const result=base.replace(/\r\n?/g,'\n')
    .replace('proxy-groups:','profile:\n  store-selected: true\nproxy-groups:\n'+groups)
    .replace('  - name: PROXY','  - name: Discord\n    type: select\n    proxies: [PROXY, DIRECT, REJECT]\n  - name: Torrent\n    type: select\n    proxies: [DIRECT, PROXY, REJECT]\n  - name: PROXY')
    .replace('  - RULE-SET,local-direct,DIRECT',
      clashDiscord.join('\n')+'\n'+[...processes,...packages].map(p=>'  - PROCESS-NAME,'+p+',Torrent').join('\n')+'\n  - RULE-SET,local-direct,DIRECT')
    .replace('rule-providers:','rule-providers:\n'+providers)
    .replace('\nrules:\n','\nrules:\n'+lines.join('\n')+'\n');
  assert.equal((result.match(/RULE-SET,reject-/g)||[]).length,7);
  assert.equal((result.match(/proxies: \[REJECT, PASS\]/g)||[]).length,7);
  for(const line of lines)assert(result.includes(line));
  return result;
}

export function httpProfile(local){
  const remote=local.replace(/^#.*\n/,'# Merge with local proxies before use.\n')
    .replace('    proxies: [DIRECT]','    include-all-proxies: true\n    proxies: [REJECT]')
    .replace('    proxies: [REJECT]\n\nrule-providers:', '    include-all-proxies: true\n    proxies: [REJECT]\n\nrule-providers:')
    .replace(/    type: file\n((?:    [^\n]+\n)*?)    path: [.][/](rules[/][^\n]+)/g,
      (_,fields,file)=>'    type: http\n'+fields+'    path: ./'+file+'\n    interval: 86400\n    url: '+baseURL+file);
  assert.equal(remote.match(/type: http\n    behavior/g)?.length,12);
  assert.equal(remote.match(/include-all-proxies: true/g)?.length,2);
  assert(!remote.includes('proxies: [DIRECT]'));
  return remote;
}
