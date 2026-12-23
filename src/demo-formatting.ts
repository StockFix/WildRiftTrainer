export type StatDisplay = {
  label: string;
  unit: string;
};

/**
 * Spanish-first presentation metadata for every stat key currently present in
 * the candidate demo dataset. Canonical stat keys remain unchanged in data and
 * calculations; this map only affects visible text.
 */
export const demoStatDisplay: Readonly<Record<string, StatDisplay>> = {
  abilityHaste: { label: 'Aceleración de habilidad', unit: '' },
  abilityPower: { label: 'Poder de habilidad', unit: '' },
  armor: { label: 'Armadura', unit: '' },
  armorPenetrationPercent: { label: 'Penetración de armadura', unit: '%' },
  attackDamage: { label: 'Daño de ataque', unit: '' },
  attackRange: { label: 'Alcance de ataque', unit: ' u' },
  attackSpeed: { label: 'Velocidad de ataque', unit: '' },
  attackSpeedPercent: { label: 'Velocidad de ataque', unit: '%' },
  attackSpeedRatio: { label: 'Relación de velocidad de ataque', unit: '' },
  criticalChancePercent: { label: 'Probabilidad de crítico', unit: '%' },
  healAndShieldStrengthPercent: { label: 'Potencia de curación y escudos', unit: '%' },
  health: { label: 'Vida', unit: '' },
  healthRegen: { label: 'Regeneración de vida', unit: ' / 5 s' },
  healthRegenerationPercent: { label: 'Regeneración de vida', unit: '%' },
  lifestealPercent: { label: 'Robo de vida', unit: '%' },
  magicPenetration: { label: 'Penetración mágica', unit: '' },
  magicPenetrationPercent: { label: 'Penetración mágica', unit: '%' },
  magicVampPercent: { label: 'Vampirismo mágico', unit: '%' },
  magicResist: { label: 'Resistencia mágica', unit: '' },
  mana: { label: 'Maná', unit: '' },
  manaRegen: { label: 'Regeneración de maná', unit: ' / 5 s' },
  manaRegenerationPercent: { label: 'Regeneración de maná', unit: '%' },
  maxHealth: { label: 'Vida máxima', unit: '' },
  maxMana: { label: 'Maná máximo', unit: '' },
  moveSpeed: { label: 'Velocidad de movimiento', unit: ' u' },
  moveSpeedPercent: { label: 'Velocidad de movimiento', unit: '%' },
  omnivampPercent: { label: 'Omnivampirismo', unit: '%' },
  physicalVampPercent: { label: 'Robo de vida físico', unit: '%' },
  tenacityPercent: { label: 'Tenacidad', unit: '%' },
};

export function getStatDisplay(statKey: string): StatDisplay {
  return demoStatDisplay[statKey] ?? {
    label: `Estadística no reconocida (${statKey})`,
    unit: '',
  };
}

export function formatStatEntry(statKey: string, value: number): string {
  const display = getStatDisplay(statKey);
  return `${display.label} +${formatVisibleNumber(value)}${display.unit}`;
}

export function formatVisibleNumber(value: number): string {
  return Math.ceil(value).toLocaleString('es-ES', { maximumFractionDigits: 0 });
}

export function getSaveFeedback(wasStored: boolean): string {
  return wasStored
    ? 'URL preparada y build guardada localmente. Solo se guardan entradas canónicas.'
    : 'URL preparada, pero no se pudo guardar la build localmente. Solo se guardan entradas canónicas.';
}
