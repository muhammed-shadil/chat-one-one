// End-to-end tests for recordCountry, run against the local emulators with
// `npm test` (never the real project).

const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');

if (!process.env.FIRESTORE_EMULATOR_HOST) {
  throw new Error('Run these tests with `npm test`, which starts the emulators.');
}

const admin = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { initializeApp, deleteApp } = require('firebase/app');
const client = require('firebase/firestore');
const { SECOND_CHAT } = require('../chats');
const { readLocalSecrets } = require('./local-secret');

const PROJECT = 'chat-one-one-66cbf';
const FUNCTIONS = `http://127.0.0.1:5001/${PROJECT}/asia-south1`;
const chatId = SECOND_CHAT.id;
let adminDb, app, db;

before(async () => {
  admin.initializeApp({ projectId: PROJECT }, 'country-test');
  adminDb = getFirestore(admin.getApp('country-test'));
  app = initializeApp({ projectId: PROJECT, apiKey: 'test' }, 'country-test');
  db = client.getFirestore(app);
  const [host, port] = process.env.FIRESTORE_EMULATOR_HOST.split(':');
  client.connectFirestoreEmulator(db, host, Number(port));
});

after(async () => {
  await client.terminate(db);
  await deleteApp(app);
});

async function call(fn, data, ip) {
  const res = await fetch(`${FUNCTIONS}/${fn}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(ip && { 'X-Forwarded-For': ip }) },
    body: JSON.stringify({ data }),
  });
  return { status: res.status, body: await res.json() };
}

const saved = (personId) => adminDb.doc(`chats/${chatId}/countries/${personId}`).get();

test('the first known country is kept, without the address, and shown to the admin', async () => {
  // A local address has no country, so nothing is saved yet.
  assert.equal((await call('recordCountry', { chatId, personId: 'p1' }, '127.0.0.1')).status, 200);
  assert.equal((await saved('p1')).exists, false);

  const { status, body } = await call('recordCountry', { chatId, personId: 'p1' }, '49.36.0.1');
  assert.equal(status, 200);
  assert.equal(body.result, null, 'the visitor is told nothing');
  // Later visits from elsewhere change nothing: this isn't a travel log.
  assert.equal((await call('recordCountry', { chatId, personId: 'p1' }, '8.8.8.8')).status, 200);
  assert.deepEqual((await saved('p1')).data(), { country: 'IN' });

  const list = await call('adminPhotos2', { password: readLocalSecrets().ADMIN_PASSWORD_2 });
  assert.deepEqual(list.body.result.chats.find((c) => c.id === chatId).countries, { p1: 'India' });
});

test('unknown chats and people are refused', async () => {
  for (const data of [{ chatId: 'nope', personId: 'p1' }, { chatId, personId: 'p3' }, null]) {
    assert.equal((await call('recordCountry', data, '8.8.8.8')).status, 400);
  }
});

test('the app itself cannot read or change countries', async () => {
  const ref = client.doc(db, 'chats', chatId, 'countries', 'p1');
  await assert.rejects(client.getDoc(ref), { code: 'permission-denied' });
  await assert.rejects(client.setDoc(ref, { country: 'US' }), { code: 'permission-denied' });
});
