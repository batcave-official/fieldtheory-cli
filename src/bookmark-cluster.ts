import { createHash } from 'node:crypto';
import path from 'node:path';
import { clusterCacheDir } from './paths.js';
import { ensureDir, pathExists, readJson, writeJson } from './fs.js';
import type { ClusterFilter, ClusterResult } from './types.js';

export function computeCacheKey(filter: ClusterFilter, bookmarkIds: string[]): string {
  const payload = JSON.stringify({ filter, ids: [...bookmarkIds].sort() });
  return createHash('sha256').update(payload).digest('hex').slice(0, 16);
}

export async function writeClusterCache(cacheKey: string, result: ClusterResult): Promise<void> {
  const dir = clusterCacheDir();
  await ensureDir(dir);
  await writeJson(path.join(dir, `${cacheKey}.json`), result);
}

export async function readClusterCache(cacheKey: string): Promise<ClusterResult | null> {
  const filePath = path.join(clusterCacheDir(), `${cacheKey}.json`);
  if (!(await pathExists(filePath))) return null;
  return readJson<ClusterResult>(filePath);
}
