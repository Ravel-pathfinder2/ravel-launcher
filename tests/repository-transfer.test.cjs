const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { CANONICAL_REPOSITORY, TRANSITION_REPOSITORY, buildRepository } = require('../scripts/repository.cjs');
const read = p => fs.readFileSync(p, 'utf8');

test('only the two fixed build destinations are allowed; forks default to Ravel', () => {
  assert.equal(CANONICAL_REPOSITORY, 'Ravel-pathfinder2/ravel-launcher');
  assert.equal(TRANSITION_REPOSITORY, 'Saurusius/ravel-launcher');
  assert.equal(buildRepository(CANONICAL_REPOSITORY), CANONICAL_REPOSITORY);
  assert.equal(buildRepository(TRANSITION_REPOSITORY.toLowerCase()), TRANSITION_REPOSITORY);
  for (const invalid of ['', 'contributor/ravel-launcher', 'https://evil.example', 'Saurusius/ravel-launcher/other', null]) {
    assert.equal(buildRepository(invalid), CANONICAL_REPOSITORY);
  }
  assert.equal(buildRepository(), buildRepository(process.env.GITHUB_REPOSITORY ?? null));
});

test('native, Vite and signed manifest use the same fixed build destination', () => {
  const build = read('src-tauri/build.rs');
  assert.match(build, /include_str!\("\.\.\/config\/repositories\.txt"\)/);
  assert.match(build, /rerun-if-env-changed=GITHUB_REPOSITORY/);
  assert.match(build, /eq_ignore_ascii_case\(transition\) => transition/);
  assert.match(build, /_ => canonical/);
  assert.match(build, /cargo:rustc-env=RAVEL_REPOSITORY=/);
  for (const name of ['official_theme', 'theme_media', 'maintenance', 'release_check', 'signed_update']) {
    const source = read('src-tauri/src/' + name + '.rs');
    assert.match(source, /env!\("RAVEL_REPOSITORY"\)/);
    assert.doesNotMatch(source, /Saurusius\/ravel-launcher|Ravel-pathfinder2\/ravel-launcher/);
  }
  assert.match(read('vite.tauri.config.ts'), /__RAVEL_REPOSITORY__:JSON.stringify\(buildRepository\(\)\)/);
  assert.match(read('scripts/create-update-manifest.cjs'), /buildRepository\(repository\)/);
  assert.match(read('.github/workflows/windows-portable.yml'), /CANONICAL_REPOSITORY/);
  assert.match(read('.github/workflows/windows-portable.yml'), /Transfer to the canonical Ravel organization before publishing a release/);
});
