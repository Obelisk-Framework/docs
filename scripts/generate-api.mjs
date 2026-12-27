#!/usr/bin/env node

/**
 * Regenerate the source-backed method tables in reference/api/*.md.
 *
 * Usage:
 *   node scripts/generate-api.mjs
 *   node scripts/generate-api.mjs --check
 *   node scripts/generate-api.mjs --framework /path/to/obelisk-framework
 *
 * The default source root is the sibling `framework/` directory. Only the
 * marked method-table blocks are changed; prose and examples remain owned by
 * the API pages.
 */

import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const docsRoot = resolve(scriptDir, '..');
const apiDir = resolve(docsRoot, 'reference/api');

const services = [
  ['action', [['server', 'core/server/Services/ActionService.lua'], ['client', 'core/client/Services/ActionService.lua']]],
  ['animation', [['client', 'core/client/Services/AnimationService.lua']]],
  ['blip', [['server', 'core/server/Services/BlipService.lua']]],
  ['cron-expression', [['server', 'core/server/Services/CronExpression.lua']]],
  ['death', [['server', 'core/server/Services/DeathService.lua']]],
  ['entity-streamer', [['server', 'core/server/Services/EntityStreamerService.lua'], ['client', 'core/client/Services/EntityStreamerService.lua']]],
  ['hooks', [['server', 'core/server/Services/Hooks.lua']]],
  ['injury', [['server', 'core/server/Services/InjuryService.lua']]],
  ['instance', [['server', 'core/server/Services/InstanceService.lua']]],
  ['interaction', [['server', 'core/server/Services/InteractionService.lua'], ['client', 'core/client/Services/InteractionService.lua']]],
  ['interaction-type', [['server', 'core/server/Services/InteractionTypeService.lua']]],
  ['keybind', [['server', 'core/server/Services/KeybindService.lua'], ['client', 'core/client/Services/KeybindService.lua']]],
  ['marker', [['server', 'core/server/Services/MarkerService.lua']]],
  ['migration', [['server', 'core/server/Services/MigrationService.lua']]],
  ['notification', [['server', 'core/server/Services/NotificationService.lua'], ['client', 'core/client/Services/NotificationService.lua']]],
  ['ped', [['server', 'core/server/Services/PedService.lua']]],
  ['permission', [['server', 'core/server/Services/PermissionService.lua']]],
  ['player', [['server', 'core/server/Services/PlayerService.lua']]],
  ['policy', [['server', 'core/server/Services/PolicyService.lua']]],
  ['progress', [['server', 'core/server/Services/ProgressService.lua'], ['client', 'core/client/Services/ProgressService.lua']]],
  ['scheduler', [['server', 'core/server/Services/SchedulerService.lua']]],
  ['secure-event', [['server', 'core/server/Services/SecureEventService.lua'], ['client', 'core/client/Services/SecureEventService.lua']]],
  ['settings', [['client', 'core/client/Services/SettingsService.lua']]],
  ['spawn-manager', [['server', 'core/server/Services/SpawnManagerService.lua'], ['client', 'core/client/Services/SpawnManagerService.lua']]],
  ['storage', [['server', 'core/server/Services/StorageService.lua']]],
  ['unique-id', [['server', 'core/server/Services/UniqueIdService.lua']]],
  ['weather', [['server', 'core/server/Services/WeatherService.lua']]],
  ['webview', [['server', 'core/server/Services/WebView.lua'], ['client', 'core/client/Services/WebView.lua']]],
  ['obelisk-events', [['shared', 'core/shared/Obelisk.lua']]],
];

function parseArgs(argv) {
  const options = { check: false, framework: resolve(scriptDir, '../../framework') };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--check') {
      options.check = true;
    } else if (arg === '--framework') {
      if (!argv[i + 1]) throw new Error('--framework requires a path');
      options.framework = resolve(process.cwd(), argv[++i]);
    } else if (arg.startsWith('--framework=')) {
      options.framework = resolve(process.cwd(), arg.slice('--framework='.length));
    } else if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return options;
}

function parseMethodComments(lines) {
  const params = new Map();
  const returns = [];
  const generics = [];
  const prose = [];
  let annotationsStarted = false;

  for (const rawLine of lines) {
    const commentText = rawLine.replace(/^\s*--+\s?/, '');
    const line = commentText.trim();
    const paramMatch = line.match(/^@param\s+(\S+)\s+((?:function|fun)\([^)]*\)(?:\s*:\s*[^\s]+)?|\S+)(?:\s+(.*))?$/);
    if (paramMatch) {
      params.set(paramMatch[1], paramMatch[2]);
      annotationsStarted = true;
      continue;
    }
    const returnMatch = line.match(/^@return\s+(.+)$/);
    if (returnMatch) {
      returns.push(...parseReturnTypes(returnMatch[1]));
      annotationsStarted = true;
      continue;
    }
    const genericMatch = line.match(/^@generic\s+(.+)$/);
    if (genericMatch) {
      generics.push(...genericMatch[1].split(',').map((name) => name.trim()).filter(Boolean));
      annotationsStarted = true;
      continue;
    }
    if (line.startsWith('@')) {
      annotationsStarted = true;
      continue;
    }
    if (annotationsStarted) continue;
    if (line) prose.push(line);
  }

  const description = prose.join(' ').replace(/\s+/g, ' ').trim();
  let shortDescription = description;
  if (description.length > 240) {
    const sentenceEnd = description.slice(0, 240).search(/[.!?](?:\s|$)/);
    shortDescription = sentenceEnd >= 0 ? description.slice(0, sentenceEnd + 1) : '';
  }
  return { params, returns, generics, description: shortDescription };
}

function splitTopLevelCommas(value) {
  const parts = [];
  let start = 0;
  let depth = 0;
  for (let i = 0; i < value.length; i += 1) {
    const char = value[i];
    if (char === '{' || char === '(' || char === '[') depth += 1;
    else if (char === '}' || char === ')' || char === ']') depth = Math.max(0, depth - 1);
    else if (char === ',' && depth === 0) {
      parts.push(value.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(value.slice(start).trim());
  return parts.filter(Boolean);
}

function parseLeadingType(value) {
  const text = value.trim();
  if (text.startsWith('{')) {
    let depth = 0;
    let end = -1;
    for (let i = 0; i < text.length; i += 1) {
      if (text[i] === '{') depth += 1;
      else if (text[i] === '}') {
        depth -= 1;
        if (depth === 0) {
          end = i + 1;
          break;
        }
      }
    }
    if (end < 0) return null;
    const union = text.slice(end).match(/^\|[A-Za-z_]\w*(?:\[\])?/);
    return `${text.slice(0, end)}${union?.[0] ?? ''}`;
  }
  return text.match(/^[A-Za-z_]\w*(?:\[\])?(?:\|[A-Za-z_]\w*(?:\[\])?)*/)?.[0] ?? null;
}

function parseReturnTypes(annotation) {
  const parts = splitTopLevelCommas(annotation);
  const types = [];
  for (const part of parts) {
    const type = parseLeadingType(part);
    if (!type) continue;
    if (types.length === 0 || /^[A-Z]/.test(type) || /^(number|string|boolean|table|function|any|nil|thread|userdata|integer)/.test(type)) {
      types.push(type);
    }
  }
  return types;
}

function splitArguments(raw) {
  return raw.trim() ? raw.split(',').map((arg) => arg.trim()).filter(Boolean) : [];
}

function parseMethods(source, defaultSide) {
  const methods = [];
  const lines = source.replaceAll('\r\n', '\n').split('\n');
  let comments = [];
  let conditionalSide = null;
  let conditionalIndent = null;

  for (const line of lines) {
    const trimmed = line.trim();
    const indent = line.length - line.trimStart().length;
    if (defaultSide === 'shared') {
      if (trimmed === 'if isServer then' && conditionalSide === null) {
        conditionalSide = 'server';
        conditionalIndent = indent;
      } else if (conditionalSide === 'server' && trimmed === 'else' && indent === conditionalIndent) {
        conditionalSide = 'client';
      } else if (conditionalSide && trimmed === 'end' && indent === conditionalIndent) {
        conditionalSide = null;
        conditionalIndent = null;
      }
    }

    if (/^\s*--/.test(line)) {
      comments.push(line);
      continue;
    }
    if (!trimmed && comments.length) continue;

    const match = line.match(/^\s*function\s+([A-Za-z_]\w*[.:][A-Za-z_]\w*)\s*\(([^)]*)\)/);
    if (match && !match[1].startsWith('table.') && match[1] !== 'Player.new') {
      const annotation = parseMethodComments(comments);
      methods.push({
        name: match[1],
        args: splitArguments(match[2]),
        side: conditionalSide ?? defaultSide,
        ...annotation,
      });
    }
    comments = [];
  }

  return methods;
}

function markdownCell(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('|', '\\|')
    .replace(/\s+/g, ' ')
    .trim();
}

function signature(method) {
  const args = method.args.map((arg) => {
    const type = method.params.get(arg);
    return type ? `${arg}: ${type}` : arg;
  });
  const genericPrefix = method.generics.length ? `<${method.generics.join(', ')}>` : '';
  const result = method.returns.length ? ` → ${method.returns.join(', ')}` : '';
  return `${method.name}${genericPrefix}(${args.join(', ')})${result}`;
}

function signatureCell(value) {
  const escaped = String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('|', '&#124;');
  return `<code>${escaped}</code>`;
}

function renderBlock(methods) {
  const groups = [
    ['server', 'Server'],
    ['client', 'Client'],
    ['shared', 'Shared'],
  ];
  const chunks = ['<!-- api-methods:start -->'];

  for (const [side, title] of groups) {
    const rows = methods.filter((method) => method.side === side)
      .sort((a, b) => a.name.localeCompare(b.name));
    if (!rows.length) continue;
    chunks.push('', `#### ${title}`, '', '| Method | Signature | Source note |', '| --- | --- | --- |');
    for (const method of rows) {
      chunks.push(`| \`${markdownCell(method.name)}\` | ${signatureCell(signature(method))} | ${markdownCell(method.description || '—')} |`);
    }
  }

  if (methods.length === 0) {
    chunks.push('', 'No public methods are declared in the mapped source file.');
  }
  chunks.push('', '<!-- api-methods:end -->');
  return chunks.join('\n');
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write('Usage: node scripts/generate-api.mjs [--check] [--framework PATH]\n');
    return;
  }

  const stale = [];
  for (const [slug, files] of services) {
    const methods = [];
    for (const [side, relativePath] of files) {
      const sourcePath = resolve(options.framework, relativePath);
      let source;
      try {
        source = await readFile(sourcePath, 'utf8');
      } catch (error) {
        throw new Error(`Cannot read ${relativePath} under ${options.framework}: ${error.message}`);
      }
      methods.push(...parseMethods(source, side));
    }

    if (slug === 'webview') {
      const relayPath = resolve(options.framework, 'core/shared/WebViewRelay.lua');
      const relaySource = await readFile(relayPath, 'utf8');
      const relayMethods = [...relaySource.matchAll(/^\s*(\w+)\s*=\s*'(\w+)'\s*,?\s*$/gm)];
      for (const [, serverMethod, clientMethod] of relayMethods) {
        methods.push({
          name: `WebView.${serverMethod}`,
          args: ['player', '...'],
          side: 'server',
          params: new Map(),
          returns: [],
          generics: [],
          description: `Server proxy relays to the client WebView.${clientMethod} method.`,
        });
      }
    }

    const pagePath = resolve(apiDir, `${slug}.md`);
    let page;
    try {
      page = await readFile(pagePath, 'utf8');
    } catch (error) {
      throw new Error(`Missing API page ${pagePath}: ${error.message}`);
    }
    const generated = renderBlock(methods);
    const marker = /<!-- api-methods:start -->[\s\S]*?<!-- api-methods:end -->/g;
    const matches = [...page.matchAll(marker)];
    if (matches.length !== 1) {
      throw new Error(`${pagePath} must contain exactly one api-methods marker pair`);
    }
    const actual = matches[0][0];
    const updated = page.replace(marker, generated);
    if (updated !== page) {
      if (options.check) stale.push(`${pagePath} is out of date`);
      else await writeFile(pagePath, updated);
    }
  }

  if (stale.length) {
    process.stderr.write(`${stale.join('\n')}\n`);
    process.exitCode = 1;
  } else if (options.check) {
    process.stdout.write(`API method tables match ${options.framework}\n`);
  } else {
    process.stdout.write(`Updated ${services.length} API method tables from ${options.framework}\n`);
  }
}

main().catch((error) => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
