import { http, HttpResponse, delay } from 'msw';

// In-memory simulation settings controlled from the app toolbar
const mockSettings = {
  mode: 'normal', // 'normal' | 'error500' | 'conflict409'
  latencyMs: 250,
};

// Simple in-memory server store for Last-Write-Wins tracking
const serverRecords = new Map();

export function setMockMode(mode) {
  mockSettings.mode = mode;
}

export function getMockMode() {
  return mockSettings.mode;
}

export const handlers = [
  http.post('/api/sync', async ({ request }) => {
    await delay(mockSettings.latencyMs);

    const body = await request.json();
    const { entityType, item, force } = body || {};

    // 1. Simulate HTTP 500 server failure
    if (mockSettings.mode === 'error500') {
      return HttpResponse.json(
        { message: 'Server error (500): Failed to save changes.' },
        { status: 500 }
      );
    }

    // 2. Simulate HTTP 409 version conflict (unless user forced "Keep My Version")
    if (mockSettings.mode === 'conflict409' && !force && item) {
      const serverVersion =
        entityType === 'activity'
          ? {
              ...item,
              title: `${item.title} (Teammate Edit)`,
              cost: (Number(item.cost) || 0) + 150,
              duration: (Number(item.duration) || 0) + 30,
              version: (item.version || 1) + 1,
              lastModifiedAt: new Date().toISOString(),
            }
          : {
              ...item,
              title: `${item.title} (Server Version)`,
              version: (item.version || 1) + 1,
              lastModifiedAt: new Date().toISOString(),
            };

      return HttpResponse.json(
        {
          message: 'Version conflict detected (409).',
          serverVersion,
        },
        { status: 409 }
      );
    }

    // 3. Default Last-Write-Wins update
    if (item && item.id) {
      const existing = serverRecords.get(item.id);
      if (
        !existing ||
        force ||
        new Date(item.lastModifiedAt).getTime() >= new Date(existing.lastModifiedAt).getTime()
      ) {
        serverRecords.set(item.id, item);
      }
    }

    return HttpResponse.json(
      {
        ok: true,
        syncedAt: new Date().toISOString(),
        item,
      },
      { status: 200 }
    );
  }),
];
