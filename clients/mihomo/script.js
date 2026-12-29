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
      "name": "MIXED 7897",
      "type": "select",
      "proxies": [
        "PASS",
        "PROXY",
        "DIRECT",
        "REJECT"
      ]
    },
    {
      "name": "MIXED 17892",
      "type": "select",
      "proxies": [
        "PASS",
        "PROXY",
        "DIRECT",
        "REJECT"
      ]
    },
    {
      "name": "Torrent",
      "type": "select",
      "proxies": [
        "DIRECT",
        "PROXY",
        "REJECT"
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
    "IN-PORT,7897,MIXED 7897",
    "IN-NAME,mixed-extra,MIXED 17892",
    "PROCESS-NAME,qbittorrent,Torrent",
    "PROCESS-NAME,qbittorrent.exe,Torrent",
    "PROCESS-NAME,qbittorrent-nox,Torrent",
    "PROCESS-NAME,qbittorrent-nox.exe,Torrent",
    "PROCESS-NAME,qBittorrent,Torrent",
    "PROCESS-NAME,qBittorrent.exe,Torrent",
    "PROCESS-NAME,uTorrent,Torrent",
    "PROCESS-NAME,uTorrent.exe,Torrent",
    "PROCESS-NAME,BitTorrent,Torrent",
    "PROCESS-NAME,BitTorrent.exe,Torrent",
    "PROCESS-NAME,BitComet,Torrent",
    "PROCESS-NAME,BitComet.exe,Torrent",
    "PROCESS-NAME,BitComet_x64,Torrent",
    "PROCESS-NAME,BitComet_x64.exe,Torrent",
    "PROCESS-NAME,Transmission,Torrent",
    "PROCESS-NAME,Transmission.exe,Torrent",
    "PROCESS-NAME,transmission-qt,Torrent",
    "PROCESS-NAME,transmission-qt.exe,Torrent",
    "PROCESS-NAME,transmission-gtk,Torrent",
    "PROCESS-NAME,transmission-gtk.exe,Torrent",
    "PROCESS-NAME,transmission-daemon,Torrent",
    "PROCESS-NAME,transmission-daemon.exe,Torrent",
    "PROCESS-NAME,deluge,Torrent",
    "PROCESS-NAME,deluge.exe,Torrent",
    "PROCESS-NAME,deluged,Torrent",
    "PROCESS-NAME,deluged.exe,Torrent",
    "PROCESS-NAME,deluge-gtk,Torrent",
    "PROCESS-NAME,deluge-gtk.exe,Torrent",
    "PROCESS-NAME,WebTorrent,Torrent",
    "PROCESS-NAME,WebTorrent.exe,Torrent",
    "PROCESS-NAME,rtorrent,Torrent",
    "PROCESS-NAME,rtorrent.exe,Torrent",
    "PROCESS-NAME,ktorrent,Torrent",
    "PROCESS-NAME,ktorrent.exe,Torrent",
    "PROCESS-NAME,Tixati,Torrent",
    "PROCESS-NAME,Tixati.exe,Torrent",
    "PROCESS-NAME,tixati,Torrent",
    "PROCESS-NAME,tixati.exe,Torrent",
    "PROCESS-NAME,BiglyBT,Torrent",
    "PROCESS-NAME,BiglyBT.exe,Torrent",
    "PROCESS-NAME,FrostWire,Torrent",
    "PROCESS-NAME,FrostWire.exe,Torrent",
    "PROCESS-NAME,PicoTorrent,Torrent",
    "PROCESS-NAME,PicoTorrent.exe,Torrent",
    "PROCESS-NAME,Tribler,Torrent",
    "PROCESS-NAME,Tribler.exe,Torrent",
    "PROCESS-NAME,org.proninyaroslav.libretorrent,Torrent",
    "PROCESS-NAME,com.delphicoder.flud,Torrent",
    "PROCESS-NAME,com.delphicoder.flud.paid,Torrent",
    "PROCESS-NAME,com.utorrent.client,Torrent",
    "PROCESS-NAME,com.utorrent.client.pro,Torrent",
    "PROCESS-NAME,com.bittorrent.client,Torrent",
    "PROCESS-NAME,com.bittorrent.client.pro,Torrent",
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
  config['mixed-port'] = mainPort;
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
}
