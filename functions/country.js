// Which country a visitor of the website is in, worked out from the IP
// address of their request. The lookup uses a list inside the geoip-country
// package, so the address is never sent to another service, and only the
// two-letter country code is kept (index.js, recordCountry).
//
// This file has no Firebase calls, so it can be unit tested without emulators.

const geoip = require('geoip-country');
const { FIRST_CHAT, SECOND_CHAT } = require('./chats');

const CHAT_IDS = [FIRST_CHAT.id, SECOND_CHAT.id];
const PEOPLE = ['p1', 'p2'];

// The visitor's address: the first entry of X-Forwarded-For, which Google's
// servers fill in, else the connection's own address.
function visitorIp(req) {
  const forwarded = req?.headers?.['x-forwarded-for'];
  const first = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : '';
  return first || req?.ip || null;
}

// A two-letter code such as "IN", or null when it isn't known (a private
// address, or one that isn't in the list).
function countryOfIp(ip) {
  if (typeof ip !== 'string' || !ip) return null;
  try {
    const code = geoip.lookup(ip)?.country;
    return /^[A-Z]{2}$/.test(code ?? '') ? code : null;
  } catch {
    return null;
  }
}

// Where one person's country is kept. The security rules don't mention this
// collection, so the apps and websites can't read or change it.
function countryPath(chatId, personId) {
  if (!CHAT_IDS.includes(chatId) || !PEOPLE.includes(personId)) return null;
  return `chats/${chatId}/countries/${personId}`;
}

const names = new Intl.DisplayNames(['en'], { type: 'region' });

// "India" for "IN"; the code itself if it has no name, null if it isn't one.
function countryName(code) {
  if (typeof code !== 'string' || !/^[A-Z]{2}$/.test(code)) return null;
  return names.of(code) ?? code;
}

module.exports = { visitorIp, countryOfIp, countryPath, countryName };
