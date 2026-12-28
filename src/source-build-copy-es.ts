export function unavailable(value?: string | null): string {
  return value ? `No disponible (${value})` : 'No disponible';
}

export function displayStatLabel(key: string): string {
  const labels: Record<string, string> = {
    health: 'Salud máxima', mana: 'Maná máximo', armor: 'Armadura', magicResist: 'Resistencia mágica',
    healthRegen: 'Regeneración de salud', manaRegen: 'Regeneración de maná', attackDamage: 'Daño de ataque',
    attackSpeed: 'Velocidad de ataque', attackSpeedRatio: 'Índice de velocidad de ataque', attackRange: 'Alcance de ataque',
    moveSpeed: 'Velocidad de movimiento', abilityPower: 'Poder de habilidad', abilityHaste: 'Aceleración de habilidad',
    attackSpeedPercent: 'Velocidad de ataque', criticalChancePercent: 'Probabilidad de crítico', moveSpeedPercent: 'Velocidad de movimiento',
    armorPenetration: 'Penetración de armadura', armorPenetrationPercent: 'Penetración de armadura', magicPenetration: 'Penetración mágica',
    magicPenetrationPercent: 'Penetración mágica', lifestealPercent: 'Robo de vida', omnivampPercent: 'Omnivampirismo',
    magicVampPercent: 'Robo de magia', manaRegenerationPercent: 'Regeneración de maná', healthRegenerationPercent: 'Regeneración de salud',
    healAndShieldStrengthPercent: 'Potencia de curación y escudos', tenacityPercent: 'Tenacidad',
  };
  return labels[key] ?? unavailable();
}

export function displayRole(value: string): string {
  const roles: Record<string, string> = { baron: 'Barón', jungle: 'Jungla', mid: 'Central', support: 'Apoyo', dragon: 'Dragón' };
  return roles[value] ?? unavailable();
}

export function displayResource(value?: string | null): string {
  const resources: Record<string, string> = { Mana: 'Maná', Energy: 'Energía', Fury: 'Furia', None: 'Sin recurso', 'Blood Well': 'Pozo de sangre', Health: 'Salud', Shield: 'Escudo', Rage: 'Ira', Ferocity: 'Ferocidad', Heat: 'Calor', Grit: 'Temple', 'Crimson Rush': 'Impulso carmesí', Flow: 'Flujo', 'Soul Unbound': 'Alma liberada' };
  return value ? resources[value] ?? unavailable() : unavailable();
}

export function displayCategory(value?: string | null): string {
  const categories: Record<string, string> = {
    'BOOTS': 'Botas', 'PHYSICAL DAMAGE ITEMS': 'Daño físico', 'MAGIC DAMAGE ITEMS': 'Daño mágico',
    'DEFENSE ITEMS': 'Defensa', 'SUPPORT ITEMS': 'Apoyo', 'JUNGLE ITEMS': 'Jungla', 'ACTIVE ITEMS': 'Activos',
    'ALL ITEMS': 'Todas las categorías', 'All categories': 'Todas las categorías',
    'HEALING AND SHIELDING ITEMS': 'Curación y escudos',
  };
  if (!value) return unavailable();
  const parts = value.split(',').map((part) => part.trim());
  if (parts.length > 1) return parts.map((part) => categories[part] ?? unavailable()).join(' · ');
  return categories[value] ?? unavailable();
}

export function displayReason(reason?: string): string {
  if (!reason) return 'El dato de origen no está disponible.';
  const normalized = reason.toLowerCase();
  if (normalized.includes('passive') || normalized.includes('conditional')) return 'Efecto pasivo o condicional excluido; no se calcula como estadística directa.';
  if (normalized.includes('formula') || normalized.includes('reference')) return 'El origen aporta una fórmula o referencia que no se ejecuta.';
  if (normalized.includes('unstable')) return 'Valor inestable excluido del cálculo.';
  if (normalized.includes('unmapped') || normalized.includes('unsupported')) return 'Tipo de estadística sin correspondencia; se conserva como evidencia, no como total.';
  return 'Fila excluida del cálculo; el valor de origen se conserva como evidencia.';
}

export function displayStatState(value?: number | null): string {
  return value === null || value === undefined ? 'No disponible' : String(value);
}

export function displayResultCount(matches: number, shown: number): string {
  return `${matches} ${matches === 1 ? 'resultado' : 'resultados'} · se muestran ${shown} (límite de 40)`;
}

export function displayItemAdded(name: string, position: number): string {
  return `${name} añadido a la posición ${position}.`;
}

export function displayItemRemoved(name: string): string {
  return `${name} eliminado.`;
}
