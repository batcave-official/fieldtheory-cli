// tests/bookmark-cluster.test.ts
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import type { ClusterResult, ClusterEntry } from '../src/types.js';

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
