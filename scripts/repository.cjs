// The first entry is canonical; the second is only for builds before the transfer.
// Never generate official-service URLs for forks or arbitrary environment values.
const fs = require('node:fs');
const path = require('node:path');
const [CANONICAL_REPOSITORY, TRANSITION_REPOSITORY] = fs.readFileSync(
  path.join(__dirname, '../config/repositories.txt'), 'utf8'
).trim().split(/\r?\n/);
function buildRepository(repository = process.env.GITHUB_REPOSITORY) {
  return typeof repository === 'string' &&
    repository.toLowerCase() === TRANSITION_REPOSITORY.toLowerCase()
    ? TRANSITION_REPOSITORY : CANONICAL_REPOSITORY;
}
module.exports = { CANONICAL_REPOSITORY, TRANSITION_REPOSITORY, buildRepository };
