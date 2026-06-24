import { requestLocalJson } from '../../shared/api/localApiClient';

export async function fetchProgressRecord() {
  return requestLocalJson('/api/progress');
}

export async function persistProgressRecord(progress) {
  return requestLocalJson('/api/progress', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ progress }),
  });
}
