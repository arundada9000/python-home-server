export const me = { name: localStorage.getItem('sajilo.name') || '', admin: false, guests: {}, info: null };
export class Trouble extends Error { constructor(message, status) { super(message); this.status = status; } }

export async function call(path, { body, params, signal } = {}) {
  const url = path + (params ? '?' + new URLSearchParams(params) : '');
  const headers = { 'X-Sajilo-Name': encodeURIComponent(me.name) };
  let res;
  try {
    res = await fetch(url, body === undefined ? { headers, signal } : { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    dispatchEvent(new CustomEvent('line', { detail: false }));
    throw new Trouble('The line is down. Check that the server is running and you\'re on the same Wi-Fi.', 0);
  }
  dispatchEvent(new CustomEvent('line', { detail: true }));
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Trouble(data?.error || `The server answered with an error (${res.status}).`, res.status);
  return data;
}
export const get = (p, params, signal) => call(p, { params, signal });
export const post = (p, body = {}) => call(p, { body });
export async function refreshMe() { const i = await get('/api/info'); me.info = i; me.admin = i.admin; me.guests = i.guests; return i; }
export const may = what => me.admin || me.guests[what] === true;
