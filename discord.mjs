export const discordApps=['Discord','DiscordPTB','DiscordCanary','DiscordDevelopment','Vesktop'];
export const discordProcesses=[...new Set(discordApps.flatMap(n=>[n,n+'.exe',n.toLowerCase(),n.toLowerCase()+'.exe']))];
export const discordPackages=['com.discord'];
export const discordDomains=[
  'discord.com','discord.gg','discord.media','discordapp.com','discordapp.net',
  'discordapp.io','discordapp.org','discordcdn.com','discord.co','discord.gift',
  'discord.gifts','discord.new','discordstatus.com','discord-activities.com',
  'discordactivities.com','discordpartygames.com','discord-attachments-uploads-prd.storage.googleapis.com'
];
// Separate matches: a voice connection to a bare IP has no domain.
export const discordSet=[
  {domain_suffix:discordDomains},{process_name:discordProcesses},{package_name:discordPackages}
];
export function discordRules(platform){
  const route=platform==='nekoray'?{outbound:'proxy'}:{action:'route',outbound:'proxy'};
  return [discordSet[0],discordSet[platform==='android'?2:1]].map(match=>({...match,...route}));
}
export const clashDiscord=[
  ...discordDomains.map(d=>'DOMAIN-SUFFIX,'+d),
  ...[...discordProcesses,...discordPackages].map(p=>'PROCESS-NAME,'+p)
].map(match=>'  - '+match+',Discord');
