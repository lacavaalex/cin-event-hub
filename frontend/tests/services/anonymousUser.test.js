import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { ANONYMOUS_ID_KEY, getAnonymousUserId } from '../../src/services/anonymousUser.js';

const originalStorage = globalThis.localStorage;
const EXISTING_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

beforeEach(() => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  };
});

afterEach(() => {
  globalThis.localStorage = originalStorage;
});

test('gera e persiste um UUID anônimo no navegador', () => {
  const id = getAnonymousUserId();
  assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  assert.equal(localStorage.getItem(ANONYMOUS_ID_KEY), id);
});

test('reaproveita o UUID anônimo nas visitas seguintes', () => {
  localStorage.setItem(ANONYMOUS_ID_KEY, EXISTING_ID);
  assert.equal(getAnonymousUserId(), EXISTING_ID);
});

test('substitui um identificador antigo que não é UUID', () => {
  localStorage.setItem(ANONYMOUS_ID_KEY, 'anon-123');
  const id = getAnonymousUserId();
  assert.notEqual(id, 'anon-123');
  assert.match(id, /^[0-9a-f-]{36}$/i);
});
