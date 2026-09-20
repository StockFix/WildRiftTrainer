const round = (value, digits = 2) => Number(value.toFixed(digits));

export function calculateItemEfficiency(item, valueTable) {
  if (!item || item.cost <= 0) {
    return { status: 'unavailable', value: null, breakdown: [], warnings: ['Item cost must be greater than zero.'] };
  }

  const breakdown = Object.entries(item.stats).map(([stat, quantity]) => ({
    stat,
    quantity,
    goldPerPoint: valueTable[stat] ?? null,
    value: valueTable[stat] == null ? null : round(quantity * valueTable[stat]),
  }));
  const missing = breakdown.filter((entry) => entry.value == null);
  const statValue = breakdown.reduce((sum, entry) => sum + (entry.value ?? 0), 0);

  return {
    status: missing.length ? 'partial' : 'complete',
    value: missing.length ? null : round((statValue / item.cost) * 100),
    statValue: round(statValue),
    breakdown,
    warnings: missing.length ? [`Missing base value for: ${missing.map((entry) => entry.stat).join(', ')}`] : [],
  };
}

export function calculateBuild(items, valueTable) {
  if (!items.length) {
    return { status: 'unavailable', cost: 0, stats: {}, efficiency: null, warnings: ['Add at least one item.'] };
  }
  const duplicateIds = items.filter((item, index) => items.findIndex((candidate) => candidate.id === item.id) !== index);
  const warnings = duplicateIds.length ? ['Duplicate items are not allowed in this fixture.'] : [];
  const cost = items.reduce((sum, item) => sum + item.cost, 0);
  const stats = items.reduce((result, item) => {
    for (const [stat, quantity] of Object.entries(item.stats)) result[stat] = (result[stat] ?? 0) + quantity;
    return result;
  }, {});
  const itemResults = items.map((item) => calculateItemEfficiency(item, valueTable));
  const complete = itemResults.every((result) => result.status === 'complete');
  const statValue = itemResults.reduce((sum, result) => sum + result.statValue, 0);
  return {
    status: warnings.length ? 'warning' : complete ? 'complete' : 'partial',
    cost,
    stats,
    efficiency: complete ? round((statValue / cost) * 100) : null,
    statValue: round(statValue),
    warnings,
  };
}

export function rankBuilds(builds, { minimumGames = 0, sort = 'winRate' } = {}) {
  return builds
    .map((build) => ({ ...build, eligible: build.games >= minimumGames }))
    .sort((a, b) => {
      const left = sort === 'games' ? a.games : a.winRate;
      const right = sort === 'games' ? b.games : b.winRate;
      return right - left || b.games - a.games;
    });
}
