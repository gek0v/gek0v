import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { writeBadges } from './badge-style.mjs';

const username = 'gek0v';
const assetsDirectory = new URL('../assets/', import.meta.url);
const metadataFilename = /checksum|sha256|sha512|\.sig$|\.asc$|\.sbom\.|\.intoto\./i;

function getPages(path) {
  const json = execFileSync(
    'gh',
    ['api', path, '--paginate', '--slurp'],
    { encoding: 'utf8', maxBuffer: 40 * 1024 * 1024 },
  );
  return JSON.parse(json).flat();
}

const publicRepositories = getPages(`users/${username}/repos?per_page=100&type=owner`)
  .filter((repository) => !repository.private && !repository.fork);

assert(publicRepositories.length > 0, 'GitHub returned no public non-fork repositories');

const stars = publicRepositories.reduce((sum, repository) => sum + repository.stargazers_count, 0);
assert(Number.isSafeInteger(stars) && stars >= 0, 'GitHub returned an invalid star total');

const repositories = [];
let totalReleases = 0;

for (const repository of publicRepositories.filter((repo) => !repo.disabled)) {
  const releases = getPages(`repos/${username}/${repository.name}/releases?per_page=100`)
    .filter((release) => !release.draft);

  totalReleases += releases.length;
  const assets = releases.flatMap((release) => release.assets);

  let downloads = 0;
  let excludedDownloads = 0;

  for (const asset of assets) {
    assert(
      Number.isSafeInteger(asset.download_count) && asset.download_count >= 0,
      `${repository.name}/${asset.name}: invalid download count`,
    );
    if (metadataFilename.test(asset.name)) excludedDownloads += asset.download_count;
    else downloads += asset.download_count;
  }

  if (releases.length > 0 || downloads > 0) {
    repositories.push({
      name: repository.name,
      releases: releases.length,
      downloads,
      excludedDownloads,
    });
  }
}

repositories.sort((left, right) => left.name.localeCompare(right.name, 'en'));

const totalDownloads = repositories.reduce((sum, repository) => sum + repository.downloads, 0);
assert(Number.isSafeInteger(totalDownloads), 'Total downloads exceed safe integer range');
assert(Number.isSafeInteger(totalReleases), 'Total releases exceed safe integer range');

const checkedOn = new Date().toISOString().slice(0, 10);

await mkdir(assetsDirectory, { recursive: true });
await writeFile(
  new URL('github-stats.json', assetsDirectory),
  `${JSON.stringify(
    {
      username,
      checkedOn,
      publicRepos: publicRepositories.length,
      totalReleases,
      totalDownloads,
      stars,
      repositories,
    },
    null,
    2,
  )}\n`,
);

await writeBadges(
  assetsDirectory,
  'github-repos',
  'Public Repos',
  publicRepositories.length,
  `Public non-fork repositories: ${publicRepositories.length}, checked ${checkedOn}`,
);
await writeBadges(
  assetsDirectory,
  'github-releases',
  'Releases',
  totalReleases,
  `Published releases across ${publicRepositories.length} public non-fork repositories, checked ${checkedOn}`,
);
await writeBadges(
  assetsDirectory,
  'github-downloads',
  'Downloads',
  totalDownloads,
  `GitHub release downloads: ${totalDownloads.toLocaleString('en-US')} across ${repositories.length} repositories, checked ${checkedOn}`,
);
await writeBadges(
  assetsDirectory,
  'github-stars',
  'Stars',
  stars,
  `GitHub stars: ${stars.toLocaleString('en-US')} across ${publicRepositories.length} public non-fork repositories, checked ${checkedOn}`,
);

console.log(`Public Repos: ${publicRepositories.length}`);
console.log(`Releases: ${totalReleases}`);
console.log(`Downloads: ${totalDownloads.toLocaleString('en-US')}`);
console.log(`Stars: ${stars}`);
