export const processes = [
  'qbittorrent','qbittorrent-nox','qBittorrent','uTorrent','BitTorrent',
  'BitComet','BitComet_x64','Transmission','transmission-qt',
  'transmission-gtk','transmission-daemon','deluge','deluged',
  'deluge-gtk','WebTorrent','rtorrent','ktorrent','Tixati','tixati',
  'BiglyBT','FrostWire','PicoTorrent','Tribler'
].flatMap(n=>[n,n+'.exe']);
export const packages = ['org.proninyaroslav.libretorrent','com.delphicoder.flud',
  'com.delphicoder.flud.paid','com.utorrent.client','com.utorrent.client.pro',
  'com.bittorrent.client','com.bittorrent.client.pro'];
export function torrentRules(platform) {
  const legacy=platform==='nekoray';
  const route=legacy?{outbound:'bypass'}:{action:'route',outbound:'direct'};
  const apps=platform==='android'?{package_name:packages}:{process_name:processes};
  return [{protocol:['bittorrent'],...route},{...apps,...route}];
}
export const shadowAgents=['iTorrent','qBittorrent','Transmission','uTorrent','BitTorrent','libtorrent','Deluge','BitComet'];
