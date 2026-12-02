// The seven homes, from the DA unit schedule (design report p12, DA12, issue 12 Nov 2026).
// Every value here comes from the DA. Do not add prices, statuses or finishes.
const h = (id, name, level, type, aspect, beds, baths, cars, internal, outdoor, outdoorLabel, note = '') =>
  ({ id, name, level, type, aspect, beds, baths, cars, internal, outdoor, outdoorLabel,
     total: internal + outdoor, plan: `assets/plan-${id}.webp`, note });

export const HOMES = [
  h('G01', 'Garden home', 'Ground', 'C1', 'N/W', 3, 2, 2, 139, 92, 'Garden + patio',
    'The only ground-level home, with its own garden and patio.'),
  h('101', 'The Queenslander home', 'Level 1', 'House', 'E/N/W', 4, 2, 3, 231, 30, 'Verandah / balcony',
    'Includes the relocated Queenslander, identified as potentially pre-1911, set on the brick base.'),
  h('102', 'Home 102', 'Level 1', 'C2', 'W/N', 3, 2, 2, 158, 20, 'Balcony'),
  h('103', 'Home 103', 'Level 1', 'C3', 'W/S', 3, 2, 2, 152, 18, 'Balcony'),
  h('201', 'Home 201', 'Level 2', 'C4', 'E/S', 3, 2, 2, 155, 17, 'Balcony'),
  h('202', 'Home 202', 'Level 2', 'C5', 'W/N', 3, 2, 2, 158, 20, 'Balcony'),
  h('203', 'Home 203', 'Level 2', 'C6', 'W/S', 3, 2, 2, 152, 18, 'Balcony'),
];

export const LEVELS = ['Level 2', 'Level 1', 'Ground'];

/** Filter homes; a null/undefined/'' criterion means "any". */
export function filterHomes(homes, { beds = null, level = null } = {}) {
  return homes.filter(x =>
    (beds == null || beds === '' || x.beds === Number(beds)) &&
    (level == null || level === '' || x.level === level));
}
