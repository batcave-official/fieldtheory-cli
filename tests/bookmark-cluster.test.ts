// tests/bookmark-cluster.test.ts
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import type { ClusterResult, ClusterEntry } from '../src/types.js';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildIndex, getBookmarksForClustering } from '../src/bookmarks-db.js';

describe('cluster types', () => {
  test('ClusterEntry has required fields', () => {
    const entry: ClusterEntry = {
      id: 'mcp-servers',
      name: 'MCP servers and tool integrations',
      summary: 'Tools for building MCP servers',
      bookmarkCount: 12,
      bookmarkIds: ['abc', 'def'],
      dateRange: { oldest: '2026-01-15', newest: '2026-04-03' },
    };
    assert.equal(entry.id, 'mcp-servers');
    assert.equal(entry.bookmarkIds.length, 2);
  });

  test('ClusterResult has required fields', () => {
    const result: ClusterResult = {
      filter: { category: 'tool', domain: 'ai' },
      clusteredAt: '2026-04-05T12:00:00Z',
      clusters: [],
    };
    assert.equal(result.filter.category, 'tool');
    assert.ok(Array.isArray(result.clusters));
  });
});

describe('getBookmarksForClustering', () => {
  async function setupFixture(): Promise<string> {
    const cwd = await mkdtemp(path.join(tmpdir(), 'ft-cluster-'));
    const records = [
      {
        id: 'a', tweetId: 'a', url: 'https://x.com/a/status/1',
        text: 'MCP server tutorial', authorHandle: 'alice',
        syncedAt: '2026-04-01T00:00:00Z', postedAt: '2026-04-01T00:00:00Z',
        links: ['https://example.com/mcp'],
      },
      {
        id: 'b', tweetId: 'b', url: 'https://x.com/b/status/2',
        text: 'New AI code editor launched', authorHandle: 'bob',
        syncedAt: '2026-03-15T00:00:00Z', postedAt: '2026-03-15T00:00:00Z',
      },
      {
        id: 'c', tweetId: 'c', url: 'https://x.com/c/status/3',
        text: 'Security scanner tool', authorHandle: 'charlie',
        syncedAt: '2026-03-01T00:00:00Z', postedAt: '2026-03-01T00:00:00Z',
      },
    ];
    const jsonl = records.map((r) => JSON.stringify(r)).join('\n') + '\n';
    await writeFile(path.join(cwd, 'bookmarks.jsonl'), jsonl);
    return cwd;
  }

  test('returns all bookmarks when no filter', async () => {
    const cwd = await setupFixture();
    process.env.FT_DATA_DIR = cwd;
    await buildIndex();
    const rows = await getBookmarksForClustering({});
    assert.equal(rows.length, 3);
    assert.ok(rows[0].id);
    assert.ok(rows[0].text);
    assert.ok(rows[0].authorHandle);
    delete process.env.FT_DATA_DIR;
  });

  test('filters by category', async () => {
    const cwd = await setupFixture();
    process.env.FT_DATA_DIR = cwd;
    await buildIndex();
    const { openDb, saveDb } = await import('../src/db.js');
    const { twitterBookmarksIndexPath } = await import('../src/paths.js');
    const db = await openDb(twitterBookmarksIndexPath());
    db.run(`UPDATE bookmarks SET primary_category = 'tool', categories = 'tool' WHERE id = 'a'`);
    db.run(`UPDATE bookmarks SET primary_category = 'security', categories = 'security' WHERE id = 'c'`);
    saveDb(db, twitterBookmarksIndexPath());
    db.close();

    const rows = await getBookmarksForClustering({ category: 'tool' });
    assert.equal(rows.length, 1);
    assert.equal(rows[0].id, 'a');
    delete process.env.FT_DATA_DIR;
  });

  test('returns rows sorted by postedAt descending', async () => {
    const cwd = await setupFixture();
    process.env.FT_DATA_DIR = cwd;
    await buildIndex();
    const rows = await getBookmarksForClustering({});
    assert.equal(rows[0].id, 'a'); // most recent first
    assert.equal(rows[2].id, 'c'); // oldest last
    delete process.env.FT_DATA_DIR;
  });
});
