// Clash Verge Rev: apply to one subscription. No network calls.
function main(config) {
  const part = {
  "rule-providers": {
    "reject-manual": {
      "type": "http",
      "behavior": "domain",
      "format": "text",
      "path": "./rules/reject-manual.list",
      "interval": 86400,
      "url": "https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/rules/reject-manual.list"
    },
    "reject-threats": {
      "type": "http",
      "behavior": "domain",
      "format": "text",
      "path": "./rules/reject-threats.list",
      "interval": 86400,
      "url": "https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/rules/reject-threats.list"
    },
    "reject-windows": {
      "type": "http",
      "behavior": "domain",
      "format": "text",
      "path": "./rules/reject-windows.list",
      "interval": 86400,
      "url": "https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/rules/reject-windows.list"
    },
    "reject-android": {
      "type": "http",
      "behavior": "domain",
      "format": "text",
      "path": "./rules/reject-android.list",
      "interval": 86400,
      "url": "https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/rules/reject-android.list"
    },
    "reject-apple": {
      "type": "http",
      "behavior": "domain",
      "format": "text",
      "path": "./rules/reject-apple.list",
      "interval": 86400,
      "url": "https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/rules/reject-apple.list"
    },
    "reject-ads": {
      "type": "http",
      "behavior": "domain",
      "format": "text",
      "path": "./rules/reject-ads.list",
      "interval": 86400,
      "url": "https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/rules/reject-ads.list"
    },
    "reject-gambling": {
      "type": "http",
      "behavior": "domain",
      "format": "text",
      "path": "./rules/reject-gambling.list",
      "interval": 86400,
      "url": "https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/rules/reject-gambling.list"
    },
    "local-direct": {
      "type": "http",
      "behavior": "domain",
      "format": "text",
      "path": "./rules/direct.list",
      "interval": 86400,
      "url": "https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/rules/direct.list"
    },
    "sensitive": {
      "type": "http",
      "behavior": "domain",
      "format": "text",
      "path": "./rules/private-services.list",
      "interval": 86400,
      "url": "https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/rules/private-services.list"
    },
    "selected": {
      "type": "http",
      "behavior": "domain",
      "format": "text",
      "path": "./rules/proxy.list",
      "interval": 86400,
      "url": "https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/rules/proxy.list"
    },
    "ru-networks": {
      "type": "http",
      "behavior": "ipcidr",
      "format": "text",
      "path": "./rules/ru-local.txt",
      "interval": 86400,
      "url": "https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/rules/ru-local.txt"
    },
    "telegram-ip": {
      "type": "http",
      "behavior": "ipcidr",
      "format": "text",
      "path": "./rules/telegram-ip.list",
      "interval": 86400,
      "url": "https://raw.githubusercontent.com/pastesolutions/ru-routing-rules/main/rules/telegram-ip.list"
    }
  },
  "proxy-groups": [
    {
      "name": "Свои блокировки",
      "type": "select",
      "proxies": [
        "REJECT",
        "PASS"
      ]
    },
    {
      "name": "Угрозы и фишинг",
      "type": "select",
      "proxies": [
        "REJECT",
        "PASS"
      ]
    },
    {
      "name": "Телеметрия Windows",
      "type": "select",
      "proxies": [
        "REJECT",
        "PASS"
      ]
    },
    {
      "name": "Телеметрия Android",
      "type": "select",
      "proxies": [
        "REJECT",
        "PASS"
      ]
    },
    {
      "name": "Телеметрия Apple",
      "type": "select",
      "proxies": [
        "REJECT",
        "PASS"
      ]
    },
    {
      "name": "Реклама и трекеры",
      "type": "select",
      "proxies": [
        "REJECT",
        "PASS"
      ]
    },
    {
      "name": "Азартные игры",
      "type": "select",
      "proxies": [
        "REJECT",
        "PASS"
      ]
    },
    {
      "name": "PROXY",
      "type": "select",
      "proxies": [
        "REJECT"
      ]
    },
    {
      "name": "PRIVATE",
      "type": "select",
      "proxies": [
        "REJECT"
      ]
    }
  ],
  "rules": [
    "RULE-SET,reject-manual,Свои блокировки",
    "RULE-SET,reject-threats,Угрозы и фишинг",
    "RULE-SET,reject-windows,Телеметрия Windows",
    "RULE-SET,reject-android,Телеметрия Android",
    "RULE-SET,reject-apple,Телеметрия Apple",
    "RULE-SET,reject-ads,Реклама и трекеры",
    "RULE-SET,reject-gambling,Азартные игры",
    "AND,((IN-NAME,private-browser),(RULE-SET,local-direct)),REJECT",
    "AND,((IN-NAME,private-browser),(RULE-SET,ru-networks)),REJECT",
    "IN-NAME,private-browser,PRIVATE",
    "IN-NAME,private-browser,REJECT",
    "AND,((RULE-SET,sensitive),(NETWORK,UDP)),REJECT",
    "AND,((RULE-SET,sensitive),(RULE-SET,ru-networks)),REJECT",
    "RULE-SET,sensitive,PRIVATE",
    "RULE-SET,sensitive,REJECT",
    "RULE-SET,local-direct,DIRECT",
    "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,172.16.0.0/12,DIRECT,no-resolve",
    "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve",
    "IP-CIDR,127.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR6,fc00::/7,DIRECT,no-resolve",
    "IP-CIDR6,::1/128,DIRECT,no-resolve",
    "RULE-SET,ru-networks,DIRECT,no-resolve",
    "AND,((RULE-SET,selected),(RULE-SET,ru-networks)),DIRECT",
    "RULE-SET,selected,PROXY",
    "RULE-SET,selected,REJECT",
    "RULE-SET,telegram-ip,PROXY,no-resolve",
    "RULE-SET,telegram-ip,REJECT,no-resolve",
    "MATCH,DIRECT"
  ]
};
  const providers = Object.keys(config['proxy-providers'] || {});
  const nodes = (config.proxies || []).filter(p =>
    p && p.name && !['direct','reject','pass'].includes(String(p.type).toLowerCase())
  ).map(p => p.name);
  for (const group of part['proxy-groups']) {
    if (group.name !== 'PROXY' && group.name !== 'PRIVATE') continue;
    group.proxies = ['REJECT'].concat(nodes);
    if (providers.length) group.use = providers;
  }
  const listeners = (config.listeners || []).filter(l => l.name !== 'private-browser');
  if (listeners.some(l => Number(l.port) === 17891)) throw Error('Port 17891 is already in use');
  config.listeners = listeners.concat([{name:'private-browser',type:'http',listen:'127.0.0.1',port:17891}]);
  config.mode = 'rule';
  config.profile = Object.assign({}, config.profile || {}, {'store-selected':true});
  config['proxy-groups'] = part['proxy-groups'];
  config['rule-providers'] = Object.assign({}, config['rule-providers'] || {}, part['rule-providers']);
  config.rules = part.rules;
  return config;
}
