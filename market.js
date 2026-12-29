function tidy(text        )         {
  return (text || '').split('-').map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
}
function normalize(data, english, traders) {
  const categories = data.handbookCategories;
  const catalog = [];
  for (const item of Object.values(data.items)         ) {
    const paths = (item.handbookCategories || []).map(id => categories[id]).filter(Boolean);
    const slugs = paths.map(c => c.normalizedName);
    const props = item.properties || {};
    const ammo = (slugs.includes('rounds') || slugs.includes('grenade-rounds')) && props.propertiesType === 'ItemPropertiesAmmo';
    const stack = ammo ? Math.max(1, item.stackMaxSize || props.stackMaxSize || 1) : 1;
    const trader = (item.sellToTrader || []).reduce((best, offer) => offer.priceRUB > (best?.priceRUB || 0) ? offer : best, null);
    const vendor = (trader?.priceRUB || 0) * stack;
    const allowed = !item.types?.includes('noFlea') && data.fleaMarket?.enabled !== false;
    const flea = allowed ? (item.lastLowPrice || 0) * stack : 0;
    const useFlea = flea > 0 && (!vendor || flea >= vendor + 20000);
    const value = useFlea ? flea : vendor;
    const dim = [item.width || 1, item.height || 1];
    const groups = paths.filter(c => c.normalizedName && c.normalizedName !== 'rounds')
      .map(c => english[c.name] || tidy(c.normalizedName));
    if (ammo) groups.unshift('Ammunition');
    if (slugs.includes('weapon-parts-mods')) groups.unshift('Weapon Parts');
    if (slugs.some(c => ['medkits','injury-treatment','pills','injectors','medical-supplies'].includes(c))) groups.unshift('Medical');
    const name = english[item.name] || tidy(item.normalizedName);
    catalog.push({id:item.id, name, short:english[item.shortName] || name, slug:item.normalizedName,
      groups:[...new Set(groups)], value, unit:value/(dim[0]*dim[1]), dim, stack, flea, vendor, allowed, lastOfferCount:item.lastOfferCount || 0,
      buyer:useFlea ? 'Flea' : trader ? tidy(traders[trader.trader]?.normalizedName || 'Trader') : 'No offer',
      caliber:ammo ? (english[paths[0]?.name] || props.caliber?.replace(/^Caliber/, '') || 'Other') : '',
      damage:props.damage || 0, pen:props.penetrationPower || 0, scan:item.lastScan || '', projectiles:props.projectileCount || 1});
  }
  return catalog.sort((a,b) => b.unit-a.unit || b.value-a.value || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}
function changes(before, after, names, limit=10) {
  if (!before) return [];
  const notes=[];
  after.forEach((id, index) => {
    const old=before.indexOf(id), name=names.get(id)?.short || 'Item';
    if(old<0) notes.push(name+' entered at #'+(index+1));
    else if(old!==index) notes.push(name+(old>index?' up ':' down ')+Math.abs(old-index)+' from #'+(old+1));
  });
  for(const id of before) if(!after.includes(id)) notes.push((names.get(id)?.short || 'Item')+' dropped out of the top '+limit);
  return notes;
}
