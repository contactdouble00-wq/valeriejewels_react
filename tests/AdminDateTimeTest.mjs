import assert from 'node:assert/strict';
import { parseAdminTimestamp, formatAdminDateTime, formatEmailDateTime } from '../frontend/src/admin/adminDateTime.js';

assert.equal(parseAdminTimestamp('2026-12-28 03:05:00')?.toISOString(), '2026-12-28T03:05:00.000Z');
assert.equal(parseAdminTimestamp('2026-12-28 08:38:00', '+05:30')?.toISOString(), '2026-12-28T03:08:00.000Z');
assert.equal(parseAdminTimestamp('2026-12-28T03:08:00Z')?.toISOString(), '2026-12-28T03:08:00.000Z');
assert.match(formatAdminDateTime('2026-12-28 03:05:00').toLowerCase(), /8:35\s*am/);
assert.match(formatEmailDateTime('2026-12-28 08:38:00').toLowerCase(), /8:38\s*am/);
assert.equal(parseAdminTimestamp('invalid'), null);
console.log('Admin timestamp checks passed');
