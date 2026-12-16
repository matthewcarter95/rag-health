/**
 * fetch wrapper for the CloudFront -> Lambda Function URL (OAC) API.
 *
 * CloudFront Origin Access Control signs requests to the Lambda URL with SigV4.
 * For POST/PUT/PATCH the signature needs the payload hash, which CloudFront does
 * not compute, so the client must send it as `x-amz-content-sha256`.
 */
async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function apiFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const method = (init.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return fetch(url, init);
  }
  const body = typeof init.body === 'string' ? init.body : init.body == null ? '' : null;
  if (body === null) {
    throw new Error('apiFetch only supports string or empty request bodies');
  }
  const headers = new Headers(init.headers);
  headers.set('x-amz-content-sha256', await sha256Hex(body));
  return fetch(url, { ...init, headers });
}
