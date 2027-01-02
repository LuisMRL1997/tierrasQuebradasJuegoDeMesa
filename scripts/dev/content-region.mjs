const has = (table, key) => Object.hasOwn(table, key);

export function validateRegion(data) {
  const { region, quests, maps, encounters, profiles, foes, foeSkills, lootTables, containers,
    items, relics, books, weapons, isGearKey } = data;
  const errors = [];
  function require(condition, label, key) {
    if (!condition) errors.push(label + ': referencia inválida «' + key + '».');
  }
  function inMap(map, collection, id) {
    return maps.get(map)?.[collection]?.some(entry => entry.id === id);
  }
  for (const [slot, map] of Object.entries(region.subzones)) require(maps.has(map), 'subzones.' + slot, map);
  require(maps.has(region.start), 'region.start', region.start);
  require(inMap(region.exit.map, 'transitions', region.exit.transition), 'region.exit', region.exit.transition);
  for (const key of region.quests) require(has(quests, key), 'region.quests', key);
  for (const merchant of region.merchants) {
    require(inMap(region.subzones.city, 'interactions', merchant.npc), 'merchant', merchant.npc);
    const catalogue = merchant.sells === 'relics' ? relics : items;
    for (const key of merchant.stock) require(has(catalogue, key), 'merchant.' + merchant.npc + '.stock', key);
  }
  for (const [key, section] of [['trash', region.trash], ['containers', region.containers]]) {
    for (const id of section.interactions) require(inMap(section.map, 'interactions', id), 'region.' + key, id);
  }
  require(has(containers, region.containers.type), 'region.containers.type', region.containers.type);
  require(has(quests, region.trash.quest), 'region.trash.quest', region.trash.quest);
  for (const { map, interaction, type } of region.stashes ?? []) {
    require(inMap(map, 'interactions', interaction), 'region.stash.interaction', interaction);
    require(has(containers, type), 'region.stash.type', type);
  }
  for (const [id, quest] of Object.entries(quests)) {
    require(inMap(quest.giver.map, 'npcs', quest.giver.npc), 'quest.' + id + '.giver', quest.giver.npc);
    for (const target of quest.objective?.encounters ?? []) {
      require(region.encounters.some(zone => zone.interaction === target), 'quest.' + id + '.objective', target);
    }
    for (const target of quest.objective?.ids ?? []) {
      const exists = quest.objective.kind === 'encounters'
        ? region.encounters.some(zone => zone.interaction === target)
        : [...maps.values()].some(map => map.interactions?.some(entry => {
          if (quest.objective.kind !== 'flags') return entry.id === target;
          const effect = 'set:' + target;
          return entry.effects?.includes(effect)
            || entry.nodes?.some(node => node.options?.some(option => option.effects?.includes(effect)));
        }));
      require(exists, 'quest.' + id + '.objective', target);
    }
    const reward = quest.reward;
    if (reward?.kind === 'gear') require(weapons.some(weapon => weapon[0] === reward.weapon), 'quest.' + id + '.reward', reward.weapon);
    if (reward?.kind === 'book') require(has(books, reward.book), 'quest.' + id + '.reward', reward.book);
    if (reward?.kind === 'relic') require(has(relics, reward.relic), 'quest.' + id + '.reward', reward.relic);
    if (reward?.kind === 'coins') require(Number.isSafeInteger(reward.coins) && reward.coins > 0, 'quest.' + id + '.reward', reward.coins);
  }
  for (const zone of region.encounters) {
    require(inMap(zone.map, 'interactions', zone.interaction), 'encounter.interaction', zone.interaction);
    require(inMap(zone.map, 'combatRegions', zone.region), 'encounter.region', zone.region);
    require(has(encounters, zone.encounter), 'encounter.definition', zone.encounter);
  }
  for (const [key, foe] of Object.entries(foes)) {
    for (const skill of foe.skills ?? []) require(has(foeSkills, skill), 'foe.' + key + '.skills', skill);
  }
  for (const [key, entry] of Object.entries(encounters)) {
    require(has(profiles, entry.profile), 'encounter.' + key + '.profile', entry.profile);
    if (entry.loot) require(has(lootTables, entry.loot), 'encounter.' + key + '.loot', entry.loot);
    const counts = [...Object.entries(entry.perHero ?? {}), ...Object.entries(entry.perExtraHero ?? {})];
    for (const foe of [...(entry.base ?? []), ...(entry.reinforcements ?? []), ...counts.map(([foe]) => foe)]) {
      require(has(foes, foe), 'encounter.' + key + '.foe', foe);
    }
    for (const [foe, count] of counts) {
      require(Number.isInteger(count) && count > 0, 'encounter.' + key + '.count', foe);
    }
    require(Boolean(entry.perHero || entry.base?.length), 'encounter.' + key + '.composition', key);
  }
  for (const [key, container] of Object.entries(containers)) require(has(lootTables, container.table), 'container.' + key, container.table);
  for (const [key, table] of Object.entries(lootTables)) {
    require(Array.isArray(table.entries) && table.entries.length > 0, 'loot.entries', key);
    for (const item of table.entries ?? []) {
      require(Number.isFinite(item.weight) && item.weight > 0, 'loot.' + key + '.weight', item.key ?? item.category);
      const valid = {
        item: () => has(items, item.key), relic: () => has(relics, item.key),
        book: () => has(books, item.key), gear: () => isGearKey(item.key),
        coins: () => Number.isInteger(item.min) && Number.isInteger(item.max) && item.min >= 0 && item.min <= item.max
      };
      require(has(valid, item.category) && valid[item.category](), 'loot.' + key + '.entry', item.key ?? item.category);
    }
  }
  return errors;
}
