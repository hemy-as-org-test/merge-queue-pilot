import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const limit = 10;
const files = readdirSync('allocations').filter(name => name.endsWith('.json'));
for (const required of ['team-a.json', 'team-b.json']) {
  if (!files.includes(required)) throw new Error(`Missing allocation: ${required}`);
}

let total = 0;
for (const file of files) {
  const units = JSON.parse(readFileSync(join('allocations', file), 'utf8'));
  if (!Number.isSafeInteger(units) || units < 0) {
    throw new Error(`${file} must contain a non-negative integer`);
  }
  console.log(`${file}: ${units}`);
  total += units;
}
console.log(`Combined allocation: ${total}/${limit}`);
if (total > limit) throw new Error(`Capacity exceeded by ${total - limit}`);
