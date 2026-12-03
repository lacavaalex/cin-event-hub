export const ANONYMOUS_ID_KEY = 'anonymous_user_id';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function fallbackUuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

export function getAnonymousUserId() {
  let id = localStorage.getItem(ANONYMOUS_ID_KEY);
  if (!id || !UUID_PATTERN.test(id)) {
    id = globalThis.crypto?.randomUUID?.() ?? fallbackUuid();
    localStorage.setItem(ANONYMOUS_ID_KEY, id);
  }
  return id;
}
