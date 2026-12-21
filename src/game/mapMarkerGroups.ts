/** Share the pixel buckets between selectable marker layers. Geographic coordinates stay with the entity. */
export function mapMarkerBuckets<T extends { x: number; y: number }>(points: readonly T[], viewport: { w: number; h: number }, size: number) {
  const groups = new Map<string, T[]>();
  for (const point of points) {
    if (point.x < 8 || point.x > viewport.w - 8 || point.y < 8 || point.y > viewport.h - 8) continue;
    const key = Math.floor(point.x / size) + '/' + Math.floor(point.y / size);
    const group = groups.get(key);
    if (group) group.push(point);
    else groups.set(key, [point]);
  }
  return [...groups.values()];
}
