const DEFAULT_API_BASE = 'http://127.0.0.1:4174';

function getApiBase() {
  return import.meta.env.VITE_RELUM_LOCAL_API_URL || DEFAULT_API_BASE;
}

export async function fetchProgressRecord() {
  const response = await fetch(`${getApiBase()}/api/progress`);

  if (!response.ok) {
    throw new Error(`Local API returned ${response.status}`);
  }

  return response.json();
}

export async function persistProgressRecord(progress) {
  const response = await fetch(`${getApiBase()}/api/progress`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ progress }),
  });

  if (!response.ok) {
    throw new Error(`Local API returned ${response.status}`);
  }

  return response.json();
}
