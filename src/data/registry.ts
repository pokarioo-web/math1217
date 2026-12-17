// 단원 데이터 불러오기 (10.9: 단원별로 나눠 필요할 때 불러온다)

import type { Unit } from '../types/curriculum';

const loaders: Record<string, () => Promise<{ default: Unit }>> = {
  '6-1-1': () => import('./units/u6-1-1'),
};

export function hasUnitData(unitId: string): boolean {
  return unitId in loaders;
}

const cache = new Map<string, Unit>();

export async function loadUnit(unitId: string): Promise<Unit> {
  const cached = cache.get(unitId);
  if (cached) return cached;
  const loader = loaders[unitId];
  if (!loader) throw new Error(`단원 데이터가 아직 없습니다: ${unitId}`);
  const unit = (await loader()).default;
  cache.set(unitId, unit);
  return unit;
}

export async function loadAllUnits(): Promise<Unit[]> {
  return Promise.all(Object.keys(loaders).map(loadUnit));
}
