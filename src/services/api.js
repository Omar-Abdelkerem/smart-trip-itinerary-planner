export async function syncMutation(payload) {
  // If the browser is offline, signal offline so the mutation is queued
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ok: false, offline: true, status: 0, data: null };
  }

  try {
    const response = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => ({}));

    return {
      ok: response.ok,
      offline: false,
      status: response.status,
      data,
    };
  } catch {
    return {
      ok: false,
      offline: true,
      status: 0,
      data: { message: 'Network unavailable. Saved offline.' },
    };
  }
}
