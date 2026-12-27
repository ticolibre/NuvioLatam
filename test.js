#!/usr/bin/env node
/**
 * Nuvio Latam+ — provider smoke test (runs on your PC, NOT inside Nuvio)
 *
 * Loads every enabled provider from manifest.json and calls its exported
 * getStreams(tmdbId, mediaType, season, episode), the same way Nuvio does.
 *
 * Fixtures (edit the TMDB ids below if you meant different titles):
 *   - Obsession        (movie, TMDB 1339713)
 *   - Black Clover S2    (tv,    TMDB 73223, S02E01)
 *   - Aftersun         (movie, TMDB 965150)
 *   - Jujutsu Kaisen   (tv,    TMDB 95479, S01E01)
 *   - Hope             (movie, TMDB 1058424 — Korean film "호프", 2026)
 *   - Squid Game       (tv,    TMDB 93405, S01E01)
 *   - Parasite         (movie, TMDB 496243)
 *
 * Default mode:
 *   1. Score every provider quickly against its suite.
 *   2. Retest only providers that scored 0 streams, with concurrency 1.
 *
 * Usage:
 *   node test.js                                  # quick score, then retest 0-stream providers
 *   node test.js --only=areshd,embed69
 *   node test.js --timeout=45000 --concurrency=4
 *   node test.js --json
 *
 * Requires Node 18+ (uses the built-in fetch) and `npm install` for crypto-js.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const MANIFEST_PATH = path.join(ROOT, 'manifest.json');

// ---------------------------------------------------------------------------
// Fixtures — grouped by suite.
//
//   general -> movie/series sources (5 titles)
//   anime   -> anime sources (5 series)
//   cartoon -> cartoon sources (5 series)
//   doramas -> dorama sources (5 series)
//   extra   -> still available with --fixtures=..., not part of the score
//
// The score for a provider is OK / applicable titles within its suite.
// ---------------------------------------------------------------------------
const FIXTURES = [
  // --- general suite -------------------------------------------------------
  {
    key: 'obsession',
    suite: 'general',
    label: 'Obsession',
    tmdbId: '1339713',
    type: 'movie',
    season: null,
    episode: null,
  },
  {
    key: 'backrooms',
    suite: 'general',
    label: 'Backrooms',
    tmdbId: '1083381',
    type: 'movie',
    season: null,
    episode: null,
  },
  {
    key: 'parasite',
    suite: 'general',
    label: 'Parasite',
    tmdbId: '496243',
    type: 'movie',
    season: null,
    episode: null,
  },
  {
    key: 'squidgame',
    suite: 'general',
    label: 'Squid Game',
    tmdbId: '93405',
    type: 'tv',
    season: 1,
    episode: 1,
  },
  {
    key: 'toystory',
    suite: 'general',
    label: 'Toy Story 5',
    tmdbId: '1084244',
    type: 'movie',
    season: null,
    episode: null,
  },

  // --- anime suite ---------------------------------------------------------
  {
    key: 'blackclover',
    suite: 'anime',
    label: 'Black Clover 2nd Season',
    tmdbId: '73223',
    type: 'tv',
    season: 2,
    episode: 1,
  },
  {
    key: 'jujutsu',
    suite: 'anime',
    label: 'Jujutsu Kaisen',
    tmdbId: '95479',
    type: 'tv',
    season: 1,
    episode: 1,
  },
  {
    key: 'onepiece',
    suite: 'anime',
    label: 'One Piece',
    tmdbId: '37854',
    type: 'tv',
    season: 1,
    episode: 1,
  },
  {
    key: 'demonslayer',
    suite: 'anime',
    label: 'Demon Slayer',
    tmdbId: '85937',
    type: 'tv',
    season: 1,
    episode: 1,
  },
  {
    key: 'sololeveling',
    suite: 'anime',
    label: 'Solo Leveling',
    tmdbId: '151807',
    type: 'tv',
    season: 1,
    episode: 1,
  },

  // --- cartoon suite -------------------------------------------------------
  {
    key: 'bobesponja',
    suite: 'cartoon',
    label: 'Bob Esponja',
    tmdbId: '387',
    type: 'tv',
    season: 1,
    episode: 1,
  },
  {
    key: 'dragonballz',
    suite: 'cartoon',
    label: 'Dragon Ball Z',
    tmdbId: '12971',
    type: 'tv',
    season: 1,
    episode: 1,
  },
  {
    key: 'simpsons',
    suite: 'cartoon',
    label: 'Los Simpson',
    tmdbId: '456',
    type: 'tv',
    season: 2,
    episode: 3,
  },
  {
    key: 'scooby',
    suite: 'cartoon',
    label: 'Scooby-Doo',
    tmdbId: '926',
    type: 'tv',
    season: 1,
    episode: 2,
  },
  {
    key: 'perrostontos',
    suite: 'cartoon',
    label: '2 Perros Tontos',
    tmdbId: '1916',
    type: 'tv',
    season: 1,
    episode: 1,
  },

  // --- doramas suite -------------------------------------------------------
  {
    key: 'onyourground',
    suite: 'doramas',
    label: 'On Your Ground',
    tmdbId: '302986',
    type: 'tv',
    season: 1,
    episode: 1,
  },
  {
    key: 'purpledahlia',
    suite: 'doramas',
    label: 'Purple Dahlia',
    tmdbId: '297430',
    type: 'tv',
    season: 1,
    episode: 1,
  },
  {
    key: 'gravityofher',
    suite: 'doramas',
    label: 'Gravity of Her',
    tmdbId: '329492',
    type: 'tv',
    season: 1,
    episode: 1,
  },
  {
    key: 'usinwonderland',
    suite: 'doramas',
    label: 'Us in Wonderland',
    tmdbId: '294484',
    type: 'tv',
    season: 1,
    episode: 1,
  },

  // --- extra fixtures (manual only) ---------------------------------------
  {
    key: 'aftersun',
    suite: 'extra',
    label: 'Aftersun',
    tmdbId: '965150',
    type: 'movie',
    season: null,
    episode: null,
  },
  {
    key: 'hope',
    suite: 'extra',
    label: 'Hope',
    tmdbId: '1058424',
    type: 'movie', // Korean film "호프" (2026), not a series
    season: null,
    episode: null,
  },
];

const SUITE_KEYS = {
  general: ['obsession', 'backrooms', 'parasite', 'squidgame', 'toystory'],
  anime: ['blackclover', 'jujutsu', 'onepiece', 'demonslayer', 'sololeveling'],
  cartoon: ['bobesponja', 'dragonballz', 'simpsons', 'scooby', 'perrostontos'],
  doramas: ['squidgame', 'onyourground', 'purpledahlia', 'gravityofher', 'usinwonderland'],
};

// Anime-only sources. Everything else defaults to the general suite.
const ANIME_PROVIDERS = new Set([
  'animed23',
  'animeav1',
  'animejl',
  'jkanime',
  'henaojara',
  'latanime',
  'monoschinos',
  'tioanime',
]);

// Fuentes solo de dibujos animados.
const CARTOON_PROVIDERS = new Set(['lacartoons']);

// Fuentes solo de doramas.
const DORAMAS_PROVIDERS = new Set(['doramasflix']);

function fixturesForSuite(suite) {
  const keys = SUITE_KEYS[suite];
  if (!keys) return [];
  const byKey = new Map(FIXTURES.map((f) => [f.key, f]));
  return keys.map((key) => byKey.get(key)).filter(Boolean);
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------
function parseArgs(argv) {
  const opts = {
    timeout: 30000,
    concurrency: 6,
    only: null,
    skip: null,
    fixtures: null,
    json: false,
    verbose: false,
    strict: false,
    matrix: false,
    cascade: false,
    score: false,
    suite: 'auto',
    list: false,
    help: false,
  };

  for (const arg of argv) {
    if (arg === '--json') opts.json = true;
    else if (arg === '--matrix') opts.matrix = true;
    else if (arg === '--cascade') opts.cascade = true;
    else if (arg === '--score') opts.score = true;
    else if (arg === '--verbose' || arg === '-v') opts.verbose = true;
    else if (arg === '--strict') opts.strict = true;
    else if (arg === '--list') opts.list = true;
    else if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg.startsWith('--timeout=')) opts.timeout = Math.max(1000, Number(arg.split('=')[1]) || opts.timeout);
    else if (arg.startsWith('--concurrency=')) opts.concurrency = Math.max(1, Number(arg.split('=')[1]) || opts.concurrency);
    else if (arg.startsWith('--only=')) opts.only = arg.split('=')[1].split(',').map((s) => s.trim()).filter(Boolean);
    else if (arg.startsWith('--skip=')) opts.skip = arg.split('=')[1].split(',').map((s) => s.trim()).filter(Boolean);
    else if (arg.startsWith('--fixtures=')) opts.fixtures = arg.split('=')[1].split(',').map((s) => s.trim()).filter(Boolean);
    else if (arg.startsWith('--suite=')) opts.suite = arg.split('=')[1].trim().toLowerCase();
    else {
      process.stderr.write(`Unknown argument: ${arg}\n`);
      opts.help = true;
    }
  }

  if (opts.suite !== 'auto' && opts.suite !== 'all' && !SUITE_KEYS[opts.suite]) {
    process.stderr.write(`Unknown suite: ${opts.suite}. Valid suites: auto, general, anime, cartoon, doramas, all\n`);
    opts.help = true;
  }

  return opts;
}

function printHelp() {
  process.stdout.write(`
Nuvio Latam+ provider smoke test

  node test.js [options]

Modes:
  (default)           Score: every provider is tested against its own suite
                      (anime providers -> 5 anime, the rest -> 5 movies/series),
                      then providers with 0 streams are retested with concurrency 1.
  --score             Same as default, explicit.
  --cascade           All providers on fixture 1, only failures go to fixture 2…
  --matrix            Every provider × every selected fixture.

Options:
  --suite=auto        auto (default): anime providers use the anime suite,
                      cartoon providers use the cartoon suite,
                      doramas providers use the doramas suite, the rest general.
  --suite=general     Force the 5 general titles.
  --suite=anime       Force the 5 anime titles.
  --suite=cartoon     Force the 5 cartoon titles.
  --suite=doramas     Force the 5 doramas titles.
  --suite=all         Force every fixture (general + anime + cartoon + doramas + extras).
  --only=a,b          Only run these providers (id or name, case-insensitive)
  --skip=a,b          Skip these providers
  --fixtures=obsession,backrooms,parasite,squidgame,toystory,blackclover,jujutsu,onepiece,demonslayer,sololeveling,bobesponja,dragonballz,simpsons,scooby,perrostontos,onyourground,purpledahlia,gravityofher,usinwonderland
                      Override the suite with an explicit fixture list
  --timeout=30000     Per-provider timeout in ms (default 30000)
  --concurrency=6     Providers running at once (default 6)
  --json              Machine-readable output
  --verbose, -v       Show provider console output and per-title score detail
  --strict            Exit 1 if any provider is not perfect
  --list              List providers, suites and fixtures, run nothing
  --help, -h          This help

Suites:
  general (5)  Obsession, Backrooms, Parasite, Squid Game, Toy Story 5
  anime   (5)  Black Clover 2nd Season, Jujutsu Kaisen, One Piece, Demon Slayer, Solo Leveling
  cartoon (5)  Bob Esponja, Dragon Ball Z, Los Simpson, Scooby-Doo, 2 Perros Tontos
  doramas (5)  Squid Game, On Your Ground, Purple Dahlia, Gravity of Her, Us in Wonderland
  extra   (2)  Aftersun, Hope — manual only, never part of the score

Statuses:
  OK n        provider returned n streams
  EMPTY       provider answered but returned 0 streams (counts as failed)
  TIMEOUT     no answer within --timeout (counts as failed)
  ERROR       provider threw (load error, network error, parser crash)
  --          skipped (fixture type not in the provider's supportedTypes)

Score:
  x/y ⭐       y applicable titles, x returned at least one stream.
              A perfect score means the provider got all of them.
`);
}

const opts = parseArgs(process.argv.slice(2));
if (opts.help) {
  printHelp();
  process.exit(0);
}

// ---------------------------------------------------------------------------
// Output helpers (we silence provider console.* so their logs don't flood us)
// ---------------------------------------------------------------------------
const out = (line = '') => process.stdout.write(line + '\n');

// Don't crash when output is piped into `head`/`less`.
for (const stream of [process.stdout, process.stderr]) {
  stream.on('error', (error) => {
    if (error && error.code === 'EPIPE') process.exit(0);
  });
}

const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const color = (code) => (s) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : s);
const green = color('32');
const yellow = color('33');
const red = color('31');
const dim = color('2');
const bold = color('1');

function silenceConsole() {
  const noop = () => {};
  console.log = noop;
  console.info = noop;
  console.debug = noop;
  console.warn = noop;
  console.error = noop;
}

// ---------------------------------------------------------------------------
// Fetch shim: give providers a browser-ish default UA, like a real device
// ---------------------------------------------------------------------------
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

function installFetchShim() {
  const nativeFetch = globalThis.fetch;
  if (typeof nativeFetch !== 'function') {
    throw new Error('Node 18+ is required (global fetch not found)');
  }
  globalThis.fetch = function fetchWithDefaults(input, init) {
    const options = Object.assign({}, init);
    const headers = new Headers((init && init.headers) || undefined);
    if (!headers.has('user-agent')) headers.set('user-agent', BROWSER_UA);
    if (!headers.has('accept-language')) headers.set('accept-language', 'es-MX,es;q=0.9,en;q=0.8');
    options.headers = headers;
    return nativeFetch(input, options);
  };
}

// ---------------------------------------------------------------------------
// Manifest / providers
// ---------------------------------------------------------------------------
function loadProviders() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const scrapers = Array.isArray(manifest.scrapers) ? manifest.scrapers : [];
  return scrapers
    .filter((s) => s && s.enabled !== false && s.filename)
    .map((s) => {
      const id = s.id || path.basename(s.filename, '.js');
      return {
        id,
        name: s.name || id,
        filename: s.filename,
        supportedTypes: Array.isArray(s.supportedTypes) ? s.supportedTypes : ['movie', 'tv'],
        suite: ANIME_PROVIDERS.has(id) ? 'anime' : CARTOON_PROVIDERS.has(id) ? 'cartoon' : DORAMAS_PROVIDERS.has(id) ? 'doramas' : 'general',
      };
    });
}

function matches(list, provider) {
  if (!list) return false;
  const haystack = `${provider.id} ${provider.name}`.toLowerCase();
  return list.some((needle) => haystack.includes(needle.toLowerCase()));
}

// ---------------------------------------------------------------------------
// Checks
// ---------------------------------------------------------------------------
const TIMEOUT = Symbol('timeout');

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(TIMEOUT), ms);
  });
  return Promise.race([
    promise.then(
      (value) => ({ kind: 'value', value }),
      (error) => ({ kind: 'error', error }),
    ),
    timeout.then(() => ({ kind: 'timeout' })),
  ]).finally(() => clearTimeout(timer));
}

function seconds(ms) {
  return `${(ms / 1000).toFixed(1)}s`;
}

function clip(text, max = 140) {
  const s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

const moduleCache = new Map();

function resolveProviderPath(filename) {
  if (/^https?:\/\//i.test(filename)) {
    const pathname = decodeURIComponent(new URL(filename).pathname);
    const marker = '/providers/';
    const at = pathname.lastIndexOf(marker);
    const rel = at >= 0 ? pathname.slice(at + 1) : path.basename(pathname);
    return path.resolve(ROOT, rel);
  }
  return path.resolve(ROOT, filename);
}

function loadModule(provider) {
  if (moduleCache.has(provider.filename)) return moduleCache.get(provider.filename);
  const fullPath = resolveProviderPath(provider.filename);
  let mod;
  try {
    mod = require(fullPath);
  } catch (error) {
    mod = { __loadError: error };
  }
  moduleCache.set(provider.filename, mod);
  return mod;
}

async function checkOne(provider, fixture) {
  const started = Date.now();

  if (!provider.supportedTypes.includes(fixture.type)) {
    return { provider, fixture, status: 'SKIP', count: 0, ms: 0 };
  }

  const mod = loadModule(provider);
  if (!mod || typeof mod.getStreams !== 'function') {
    const reason = mod && mod.__loadError ? mod.__loadError.message : 'no getStreams export';
    return { provider, fixture, status: 'ERROR', count: 0, ms: Date.now() - started, error: `load: ${clip(reason)}` };
  }

  let call;
  try {
    call = Promise.resolve(
      mod.getStreams(fixture.tmdbId, fixture.type, fixture.season, fixture.episode),
    );
  } catch (error) {
    return { provider, fixture, status: 'ERROR', count: 0, ms: Date.now() - started, error: clip(error && error.message) };
  }

  const raced = await withTimeout(call, opts.timeout);
  const elapsed = Date.now() - started;

  if (raced.kind === 'timeout') {
    return { provider, fixture, status: 'TIMEOUT', count: 0, ms: elapsed, error: `no answer in ${seconds(opts.timeout)}` };
  }
  if (raced.kind === 'error') {
    const err = raced.error;
    const name = err && err.name && err.name !== 'Error' ? `${err.name}: ` : '';
    return { provider, fixture, status: 'ERROR', count: 0, ms: elapsed, error: clip(name + (err && err.message ? err.message : String(err))) };
  }

  const streams = raced.value;
  if (!Array.isArray(streams)) {
    return { provider, fixture, status: 'ERROR', count: 0, ms: elapsed, error: `returned ${typeof streams}, expected an array` };
  }

  const valid = streams.filter((s) => s && (s.url || s.infoHash));
  return {
    provider,
    fixture,
    status: valid.length > 0 ? 'OK' : 'EMPTY',
    count: valid.length,
    ms: elapsed,
    streams: valid.slice(0, 5).map((s) => ({
      name: s.name || null,
      title: s.title || null,
      quality: s.quality || null,
    })),
    rawCount: streams.length,
  };
}

async function runPool(tasks, limit, worker) {
  let next = 0;
  const runners = Array.from({ length: Math.min(limit, tasks.length) }, async () => {
    while (true) {
      const index = next++;
      if (index >= tasks.length) return;
      await worker(tasks[index], index);
    }
  });
  await Promise.all(runners);
}

// ---------------------------------------------------------------------------
// Batch runner
// ---------------------------------------------------------------------------
async function runBatch(pairs, phaseLabel, maxConcurrency) {
  const results = new Array(pairs.length);
  const progress = { OK: 0, EMPTY: 0, TIMEOUT: 0, ERROR: 0, SKIP: 0 };
  const showProgress = !opts.json && !opts.verbose && process.stderr.isTTY;
  const limit = Math.max(1, maxConcurrency || opts.concurrency);
  let done = 0;

  await runPool(pairs, limit, async ({ provider, fixture }, index) => {
    let result;
    try {
      result = await checkOne(provider, fixture);
    } catch (error) {
      result = {
        provider,
        fixture,
        status: 'ERROR',
        count: 0,
        ms: 0,
        error: clip(error && error.message ? error.message : String(error)),
      };
    }
    results[index] = result;
    done++;
    progress[result.status]++;
    if (!opts.json && opts.verbose) {
      out(`[${phaseLabel} ${done}/${pairs.length}] ${provider.name} · ${fixture.label} → ${result.status} ${result.count || ''}`);
    } else if (showProgress) {
      const line =
        `  checking… ${done}/${pairs.length} ` +
        `(OK ${progress.OK}, EMPTY ${progress.EMPTY}, TIMEOUT ${progress.TIMEOUT}, ERROR ${progress.ERROR})`;
      process.stderr.write('\r' + line + '\x1b[K');
    }
  });
  if (showProgress) process.stderr.write('\r\x1b[K');

  return results;
}

function fixtureMeta(fixture) {
  return {
    key: fixture.key,
    label: fixture.label,
    tmdbId: fixture.tmdbId,
    type: fixture.type,
    season: fixture.season,
    episode: fixture.episode,
  };
}

function resultMeta(result) {
  return {
    provider: result.provider.id,
    providerName: result.provider.name,
    fixture: result.fixture.key,
    status: result.status,
    count: result.count,
    ms: result.ms,
    error: result.error || null,
    streams: result.streams || null,
  };
}

function tally(results) {
  const counts = { OK: 0, EMPTY: 0, TIMEOUT: 0, ERROR: 0, SKIP: 0 };
  for (const r of results) counts[r.status]++;
  return counts;
}

function countsLine(counts) {
  return (
    `${green(`OK ${counts.OK}`)} · ${yellow(`EMPTY ${counts.EMPTY}`)} · ` +
    `${red(`TIMEOUT ${counts.TIMEOUT}`)} · ${red(`ERROR ${counts.ERROR}`)} · ${dim(`SKIP ${counts.SKIP}`)}`
  );
}

// ---------------------------------------------------------------------------
// Cascade: fixture 1 for everyone, then only the failures move on
// ---------------------------------------------------------------------------
async function runCascade(providers, fixtures) {
  const attempts = [];
  const outcomes = new Map();
  const phases = [];
  let pending = providers.slice();
  let phaseNumber = 0;

  for (const fixture of fixtures) {
    if (pending.length === 0) break;

    const testable = pending.filter((p) => p.supportedTypes.includes(fixture.type));
    const unsupported = pending.filter((p) => !p.supportedTypes.includes(fixture.type));
    if (testable.length === 0) {
      pending = unsupported;
      continue;
    }

    phaseNumber++;
    const pairs = testable.map((provider) => ({ provider, fixture }));
    if (!opts.json) {
      const ep = fixture.type === 'tv' ? ` S${fixture.season}E${fixture.episode}` : '';
      out(
        bold(`Phase ${phaseNumber} — ${fixture.label} (${fixture.type} ${fixture.tmdbId}${ep})`) +
          dim(`  ${pairs.length} provider${pairs.length === 1 ? '' : 's'}`),
      );
    }

    const results = await runBatch(pairs, `P${phaseNumber}`);
    attempts.push(...results);
    const counts = tally(results);
    phases.push({ fixture: fixture.key, providers: pairs.length, counts });
    if (!opts.json) out(`  ${countsLine(counts)}`);

    const failed = [];
    for (const result of results) {
      if (result.status === 'OK') {
        outcomes.set(result.provider.id, { status: 'PASS', fixture, result });
      } else {
        failed.push(result.provider);
      }
    }
    // Providers that don't support this type stay in the pool for later phases.
    pending = failed.concat(unsupported);
  }

  for (const provider of pending) {
    const last = [...attempts].reverse().find((a) => a.provider.id === provider.id);
    outcomes.set(
      provider.id,
      last ? { status: 'FAIL', fixture: last.fixture, result: last } : { status: 'SKIP', fixture: null, result: null },
    );
  }

  return { attempts, outcomes, phases };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  const providers = loadProviders().filter((p) => {
    if (opts.only && !matches(opts.only, p)) return false;
    if (opts.skip && matches(opts.skip, p)) return false;
    return true;
  });

  const fixtureOverride = opts.fixtures
    ? opts.fixtures.map((key) => FIXTURES.find((f) => f.key === key.toLowerCase())).filter(Boolean)
    : null;

  const selectedFixtures =
    opts.suite === 'auto' || opts.suite === 'all' ? FIXTURES : fixturesForSuite(opts.suite);

  if (opts.list) {
    out(bold('Providers:'));
    for (const p of providers) {
      out(`  ${pad(p.name, 22)} ${dim(`(${p.id})`)}  ${p.suite}`);
    }
    for (const suite of ['general', 'anime', 'cartoon', 'doramas', 'extra']) {
      const list = suite === 'extra' ? FIXTURES.filter((f) => f.suite === 'extra') : fixturesForSuite(suite);
      out(bold(`Fixtures — ${suite} (${list.length}):`));
      for (const f of list) {
        const ep = f.type === 'tv' ? ` S${f.season}E${f.episode}` : '';
        out(`  ${f.key}  ${f.label} — ${f.type} ${f.tmdbId}${ep}${suite === 'extra' ? dim('  [manual]') : ''}`);
      }
    }
    return 0;
  }

  if (providers.length === 0) {
    process.stderr.write('No providers matched.\n');
    return 1;
  }
  if (fixtureOverride && fixtureOverride.length === 0) {
    process.stderr.write('No fixtures matched. Valid keys: ' + FIXTURES.map((f) => f.key).join(', ') + '\n');
    return 1;
  }

  installFetchShim();
  if (!opts.verbose || opts.json) silenceConsole();

  const mode = opts.matrix ? 'matrix' : opts.cascade ? 'cascade' : 'score';

  if (!opts.json) {
    out(bold(`Nuvio Latam+ provider test — ${mode}`));
    if (mode === 'score') {
      out(
        `Suites: general ${fixturesForSuite('general').length} titles · anime ${fixturesForSuite('anime').length} titles · cartoon ${fixturesForSuite('cartoon').length} titles · doramas ${fixturesForSuite('doramas').length} titles` +
          (opts.suite !== 'auto' ? ` · override: ${opts.suite}` : ''),
      );
      if (fixtureOverride) out(`Fixtures: ${fixtureOverride.map((f) => f.label).join(' · ')}`);
    } else {
      out(
        `Fixtures: ${(fixtureOverride || selectedFixtures)
          .map((f) => `${f.label} (${f.type} ${f.tmdbId}${f.type === 'tv' ? ` S${f.season}E${f.episode}` : ''})`)
          .join(' · ')}`,
      );
    }
    out(
      `${providers.length} providers · timeout ${opts.timeout / 1000}s · concurrency ${opts.concurrency}`,
    );
    try {
      require.resolve('crypto-js');
    } catch {
      out(yellow('Warning: crypto-js is not installed; AresHD and MonosChinos will fail to load.'));
      out(yellow('         Run: npm install crypto-js'));
    }
    out('');
  }

  if (mode === 'score') {
    return runScore(providers, fixtureOverride);
  }
  if (mode === 'matrix') {
    return runMatrix(providers, fixtureOverride || selectedFixtures);
  }
  return runCascadeMode(providers, fixtureOverride || selectedFixtures);
}

async function runMatrix(providers, fixtures) {
  const pairs = [];
  for (const provider of providers) {
    for (const fixture of fixtures) pairs.push({ provider, fixture });
  }

  const results = await runBatch(pairs, 'M');
  const counts = tally(results);

  if (opts.json) {
    process.stdout.write(
      JSON.stringify(
        {
          mode: 'matrix',
          fixtures: fixtures.map(fixtureMeta),
          timeoutMs: opts.timeout,
          concurrency: opts.concurrency,
          results: results.map(resultMeta),
        },
        null,
        2,
      ) + '\n',
    );
  } else {
    printMatrixTable(results, providers, fixtures);
    out('');
    out(countsLine(counts));
  }

  if (opts.strict) return counts.ERROR + counts.TIMEOUT > 0 ? 1 : 0;
  return counts.OK + counts.EMPTY > 0 ? 0 : 1;
}

async function runScore(providers, fixtureOverride) {
  const plan = [];
  const pairs = [];

  for (const provider of providers) {
    const suite = fixtureOverride ? 'custom' : opts.suite === 'auto' ? provider.suite : opts.suite;
    const fixtures =
      fixtureOverride || (suite === 'all' ? FIXTURES : fixturesForSuite(suite));
    plan.push({ provider, suite, fixtures });
    for (const fixture of fixtures) pairs.push({ provider, fixture });
  }

  function computeScores(results) {
    const rowsByProvider = new Map();
    for (const result of results) {
      if (!rowsByProvider.has(result.provider.id)) rowsByProvider.set(result.provider.id, []);
      rowsByProvider.get(result.provider.id).push(result);
    }

    return plan.map(({ provider, suite, fixtures }) => {
      const rows = rowsByProvider.get(provider.id) || [];
      const applicable = rows.filter((r) => r.status !== 'SKIP');
      const ok = applicable.filter((r) => r.status === 'OK').length;
      const total = applicable.length;
      return {
        provider,
        suite,
        ok,
        total,
        perfect: total > 0 && ok === total,
        statuses: fixtures.map((fixture) => {
          const row = rows.find((r) => r.fixture.key === fixture.key);
          return {
            fixture: fixture.key,
            label: fixture.label,
            status: row ? row.status : 'SKIP',
            count: row ? row.count : 0,
            error: row ? row.error || null : null,
          };
        }),
      };
    });
  }

  let results = await runBatch(pairs, 'S');
  const initialScores = computeScores(results);
  const zeroTargets = initialScores.filter((s) => s.total > 0 && s.ok === 0);
  let retest = null;

  if (zeroTargets.length > 0) {
    const zeroIds = new Set(zeroTargets.map((s) => s.provider.id));
    const retestPairs = [];
    for (const item of plan) {
      if (!zeroIds.has(item.provider.id)) continue;
      for (const fixture of item.fixtures) retestPairs.push({ provider: item.provider, fixture });
    }

    if (!opts.json) {
      out(
        bold(`Retest — providers with 0 streams (${zeroTargets.length})`) +
          dim(' · concurrency 1'),
      );
      out(dim(`  ${zeroTargets.map((s) => `${s.provider.name} 0/${s.total}`).join(' · ')}`));
      out('');
    }

    const retestResults = await runBatch(retestPairs, 'R', 1);
    const resultByKey = new Map(results.map((r) => [`${r.provider.id}::${r.fixture.key}`, r]));
    for (const result of retestResults) {
      resultByKey.set(`${result.provider.id}::${result.fixture.key}`, result);
    }
    results = results.map((r) => resultByKey.get(`${r.provider.id}::${r.fixture.key}`) || r);
    retest = {
      providers: zeroTargets.map((s) => s.provider.id),
      concurrency: 1,
      results: retestResults,
    };
  }

  const scores = computeScores(results);

  if (opts.json) {
    process.stdout.write(
      JSON.stringify(
        {
          mode: 'score',
          generatedAt: new Date().toISOString(),
          timeoutMs: opts.timeout,
          concurrency: opts.concurrency,
          suites: {
            general: fixturesForSuite('general').map(fixtureMeta),
            anime: fixturesForSuite('anime').map(fixtureMeta),
            doramas: fixturesForSuite('doramas').map(fixtureMeta),
          },
          effective: plan.map((p) => ({
            provider: p.provider.id,
            suite: p.suite,
            fixtures: p.fixtures.map((f) => f.key),
          })),
          results: results.map(resultMeta),
          scores: scores.map((s) => ({
            provider: s.provider.id,
            providerName: s.provider.name,
            suite: s.suite,
            ok: s.ok,
            total: s.total,
            perfect: s.perfect,
            statuses: s.statuses,
          })),
          retest: retest
            ? {
                providers: retest.providers,
                concurrency: retest.concurrency,
                results: retest.results.map(resultMeta),
              }
            : null,
        },
        null,
        2,
      ) + '\n',
    );
  } else {
    printScoreTable(scores);
  }

  if (opts.strict) return scores.some((s) => !s.perfect) ? 1 : 0;
  return scores.some((s) => s.ok > 0) ? 0 : 1;
}

function printScoreTable(scores) {
  const nameWidth = Math.min(24, Math.max(10, ...scores.map((s) => s.provider.name.length))) + 2;
  const suiteWidth = 10;
  const scoreWidth = 10;

  out(bold(pad('Provider', nameWidth) + pad('Suite', suiteWidth) + pad('Score', scoreWidth)));
  for (const s of scores) {
    const label = `${s.ok}/${s.total}${s.perfect ? ' ⭐' : ''}`;
    const cell = pad(label, scoreWidth);
    const painted = s.perfect ? green(cell) : s.ok === 0 ? red(cell) : yellow(cell);
    out(pad(s.provider.name, nameWidth) + dim(pad(s.suite, suiteWidth)) + painted);
  }

  const perfect = scores.filter((s) => s.perfect).length;
  out('');
  out(`${green(`Perfect ${perfect}`)} / ${scores.length} providers`);

  if (opts.verbose) {
    out('');
    out(bold('Detail'));
    for (const s of scores) {
      out(`${s.provider.name} ${dim(`(${s.suite})`)}`);
      for (const st of s.statuses) {
        const tail =
          st.status === 'OK'
            ? ` OK ${st.count}`
            : st.status === 'SKIP'
              ? ' —'
              : ` ${st.status}${st.error ? ` · ${st.error}` : ''}`;
        out(`  ${st.label}:${tail}`);
      }
    }
  }
}

async function runCascadeMode(providers, fixtures) {
  const { attempts, outcomes, phases } = await runCascade(providers, fixtures);

  if (opts.json) {
    process.stdout.write(
      JSON.stringify(
        {
          mode: 'cascade',
          fixtures: fixtures.map(fixtureMeta),
          timeoutMs: opts.timeout,
          concurrency: opts.concurrency,
          phases,
          results: attempts.map(resultMeta),
          outcomes: providers.map((p) => {
            const outcome = outcomes.get(p.id);
            return {
              provider: p.id,
              providerName: p.name,
              result: outcome ? outcome.status : 'SKIP',
              passedWith: outcome && outcome.fixture ? outcome.fixture.key : null,
              lastStatus: outcome && outcome.result ? outcome.result.status : null,
            };
          }),
        },
        null,
        2,
      ) + '\n',
    );
  } else {
    const counts = { PASS: 0, FAIL: 0, SKIP: 0 };
    for (const provider of providers) counts[outcomes.get(provider.id).status]++;

    printCascadeTable(attempts, outcomes, providers, fixtures);

    out('');
    out(`${green(`PASS ${counts.PASS}`)} · ${red(`FAIL ${counts.FAIL}`)} · ${dim(`SKIP ${counts.SKIP}`)}`);

    const failed = providers.filter((p) => outcomes.get(p.id).status === 'FAIL');
    if (failed.length > 0) {
      out('');
      out(bold('Never passed:'));
      for (const provider of failed) {
        const tries = attempts.filter((a) => a.provider.id === provider.id).length;
        out(`  ${provider.name}: 0 streams in ${tries} title${tries === 1 ? '' : 's'}`);
      }
    }
  }

  if (opts.strict) return providers.some((p) => outcomes.get(p.id).status === 'FAIL') ? 1 : 0;
  return providers.some((p) => outcomes.get(p.id).status === 'PASS') ? 0 : 1;
}

function statusCell(result) {
  if (!result) return '…';
  const time = result.status === 'SKIP' ? '' : ` · ${seconds(result.ms)}`;
  switch (result.status) {
    case 'OK':
      return `OK ${result.count}${time}`;
    case 'EMPTY':
      return `EMPTY${time}`;
    case 'TIMEOUT':
      return `TIMEOUT${time}`;
    case 'ERROR':
      return `ERROR${time}`;
    default:
      return '—';
  }
}

function pad(text, width) {
  const s = String(text);
  return s.length >= width ? s : s + ' '.repeat(width - s.length);
}

function printMatrixTable(results, providers, fixtures) {
  const byKey = new Map();
  for (const r of results) byKey.set(`${r.provider.id}::${r.fixture.key}`, r);

  const nameWidth = Math.min(24, Math.max(10, ...providers.map((p) => p.name.length))) + 2;
  const colWidth = 18;

  out(bold(pad('Provider', nameWidth) + fixtures.map((f) => pad(f.label, colWidth)).join('')));
  out(dim(pad('', nameWidth) + fixtures.map((f) => pad(f.type, colWidth)).join('')));

  for (const provider of providers) {
    let line = pad(provider.name, nameWidth);
    for (const fixture of fixtures) {
      const result = byKey.get(`${provider.id}::${fixture.key}`);
      const cell = pad(statusCell(result), colWidth);
      if (!result) line += cell;
      else if (result.status === 'OK') line += green(cell);
      else if (result.status === 'EMPTY') line += yellow(cell);
      else if (result.status === 'SKIP') line += dim(cell);
      else line += red(cell);
    }
    out(line);
  }

  const notes = results.filter((r) => r.status === 'ERROR' || r.status === 'TIMEOUT');
  if (notes.length > 0) {
    out('');
    out(bold('Details'));
    for (const r of notes) {
      out(`  ${r.provider.name} · ${r.fixture.label}: ${dim(r.error || r.status)}`);
    }
  }
}

function printCascadeTable(attempts, outcomes, providers, fixtures) {
  const byKey = new Map();
  for (const r of attempts) byKey.set(`${r.provider.id}::${r.fixture.key}`, r);

  const nameWidth = Math.min(24, Math.max(10, ...providers.map((p) => p.name.length))) + 2;
  const colWidth = 18;
  const resultWidth = 24;

  out(
    bold(
      pad('Provider', nameWidth) +
        fixtures.map((f) => pad(f.label, colWidth)).join('') +
        pad('Result', resultWidth),
    ),
  );
  out(
    dim(
      pad('', nameWidth) +
        fixtures.map((f) => pad(f.type, colWidth)).join('') +
        pad('', resultWidth),
    ),
  );

  for (const provider of providers) {
    let line = pad(provider.name, nameWidth);
    for (const fixture of fixtures) {
      const result = byKey.get(`${provider.id}::${fixture.key}`);
      if (!result) {
        line += dim(pad('·', colWidth));
      } else {
        const cell = pad(statusCell(result), colWidth);
        if (result.status === 'OK') line += green(cell);
        else if (result.status === 'EMPTY') line += yellow(cell);
        else line += red(cell);
      }
    }

    const outcome = outcomes.get(provider.id);
    const tries = attempts.filter((a) => a.provider.id === provider.id).length;
    const label =
      outcome.status === 'PASS'
        ? `PASS · ${outcome.fixture.label}`
        : outcome.status === 'FAIL'
          ? `FAIL · ${tries} tried`
          : 'SKIP';
    const cell = pad(label, resultWidth);
    line += outcome.status === 'PASS' ? green(cell) : outcome.status === 'FAIL' ? red(cell) : dim(cell);
    out(line);
  }

  const notes = attempts.filter((r) => r.status === 'ERROR' || r.status === 'TIMEOUT');
  if (notes.length > 0) {
    out('');
    out(bold('Details'));
    for (const r of notes) {
      out(`  ${r.provider.name} · ${r.fixture.label}: ${dim(r.error || r.status)}`);
    }
  }
}

main()
  .then((code) => process.exit(code))
  .catch((error) => {
    process.stderr.write(`Fatal: ${error && error.stack ? error.stack : error}\n`);
    process.exit(1);
  });
