// Finding a visitor's country (country.js). Plain unit tests: no emulators needed.

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { visitorIp, countryOfIp, countryPath, countryName } = require('../country');
const { FIRST_CHAT, SECOND_CHAT } = require('../chats');

test("the visitor's address is the first forwarded one", () => {
  const req = (forwarded, ip) => ({ headers: { 'x-forwarded-for': forwarded }, ip });
  assert.equal(visitorIp(req('8.8.8.8, 10.0.0.1', '10.0.0.2')), '8.8.8.8');
  assert.equal(visitorIp(req(undefined, '8.8.4.4')), '8.8.4.4');
  assert.equal(visitorIp(undefined), null);
});

test('public addresses give a country, others nothing', () => {
  assert.equal(countryOfIp('8.8.8.8'), 'US');
  assert.equal(countryOfIp('49.36.0.1'), 'IN');
  assert.equal(countryOfIp('2405:200::1'), 'IN');
  for (const ip of ['127.0.0.1', '10.0.0.1', '::1', 'nonsense', '', null, undefined, {}]) {
    assert.equal(countryOfIp(ip), null, String(ip));
  }
});

test('only the two people of the two chats have a place', () => {
  assert.equal(countryPath(FIRST_CHAT.id, 'p1'), `chats/${FIRST_CHAT.id}/countries/p1`);
  assert.equal(countryPath(SECOND_CHAT.id, 'p2'), `chats/${SECOND_CHAT.id}/countries/p2`);
  assert.equal(countryPath('unknown', 'p1'), null);
  assert.equal(countryPath(FIRST_CHAT.id, 'p3'), null);
  assert.equal(countryPath(FIRST_CHAT.id, 'p1/x'), null);
  assert.equal(countryPath(undefined, undefined), null);
});

test('codes are shown as names', () => {
  assert.equal(countryName('IN'), 'India');
  assert.equal(countryName('india'), null);
  assert.equal(countryName(undefined), null);
});
