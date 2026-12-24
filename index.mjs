#!/usr/bin/env node
/**
 * Intandem Government Contracting Resource Center & Live SLED/Federal Search — Official MCP Server (v1.6.0)
 *
 * Supports:
 * 1. Live redacted Federal (SAM.gov) & State/Local (SLED) opportunity discovery preview (`search_opportunities`) mirroring the getintandem.io homepage search widget with automatic NAICS↔PSC↔NIGP cross-walks, portal links, and free no-card unlock URLs.
 * 2. Instant 0ms local execution of all 6 GovCon statutory reference tools (NAICS, PSC, NIGP, 50-state/city portals, SBA set-asides, FAR playbooks, glossary).
 * 3. Authenticated InTandem Platform Tenant Workspace bridge (9 live tools: matched opportunities, Recompete Radar & award benchmarks, solicitation briefs, pipeline/tasks, Bid Workspaces, SBA teaming partners) when `INTANDEM_API_KEY=itd_pat_...` (or `--api-key`) is configured!
 * 4. Remote Streamable HTTP OAuth 2.1 endpoint at `https://contracts.getintandem.io/mcp` (Google, Microsoft, or Email browser sign-in).
 *
 * Protocol: JSON-RPC 2.0 over newline-delimited stdin/stdout (Model Context Protocol).
 */
import readline from 'node:readline';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const VERSION = '1.6.0';
const REMOTE_MCP_ENDPOINT =
  process.env.INTANDEM_MCP_URL || 'https://www.getintandem.io/api/mcp';
const PLATFORM_MCP_ENDPOINT =
  process.env.INTANDEM_PLATFORM_MCP_URL || 'https://contracts.getintandem.io/mcp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const bundledCoreGzPath = path.resolve(__dirname, './core.gz');
const localCorePath = path.resolve(__dirname, '../src/mcp/govconMcpCore.ts');

const args = process.argv.slice(2);

function readCliFlagValue(flagName) {
  const idx = args.indexOf(flagName);
  if (idx !== -1 && idx + 1 < args.length && !args[idx + 1].startsWith('-')) {
    return args[idx + 1].trim();
  }
  const eq = args.find((a) => a.startsWith(`${flagName}=`));
  if (eq) {
    return eq.slice(flagName.length + 1).trim();
  }
  return '';
}

const configuredAuthToken = (
  readCliFlagValue('--api-key') ||
  process.env.INTANDEM_API_KEY ||
  process.env.INTANDEM_PAT ||
  ''
).trim();

let localCoreExports = null;

async function getLocalCore() {
  if (localCoreExports !== null) return localCoreExports;
  if (existsSync(bundledCoreGzPath)) {
    try {
      const code = gunzipSync(readFileSync(bundledCoreGzPath)).toString('utf8');
      const mod = { exports: {} };
      const req = createRequire(import.meta.url);
      const fn = vm.runInThisContext(
        '(function(exports, require, module) {' + code + '\n})',
        { filename: 'mcp-core.cjs' }
      );
      fn(mod.exports, req, mod);
      if (
        mod.exports &&
        (typeof mod.exports.handleMcpJsonRpcAsync === 'function' ||
          typeof mod.exports.handleMcpJsonRpc === 'function')
      ) {
        localCoreExports = mod.exports;
        return localCoreExports;
      }
    } catch {
      // Fallback below
    }
  }
  if (existsSync(localCorePath)) {
    try {
      const { createJiti } = await import('jiti');
      const jiti = createJiti(path.resolve(__dirname, '..'));
      const coreMod = jiti('./src/mcp/govconMcpCore.ts');
      if (
        coreMod &&
        (typeof coreMod.handleMcpJsonRpcAsync === 'function' ||
          typeof coreMod.handleMcpJsonRpc === 'function')
      ) {
        localCoreExports = coreMod;
        return localCoreExports;
      }
    } catch {
      // Fallback to remote HTTP endpoint if jiti isn't available
    }
  }
  localCoreExports = false;
  return false;
}

async function executeLocalRpc(core, payload, opts) {
  if (typeof core.handleMcpJsonRpcAsync === 'function') {
    return await core.handleMcpJsonRpcAsync(payload, opts);
  }
  return core.handleMcpJsonRpc(payload, opts);
}

async function processRpcMessage(rawLine) {
  const trimmed = rawLine.trim();
  if (!trimmed) return;

  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    process.stdout.write(
      JSON.stringify({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: `Parse error: ${err.message}` },
      }) + '\n'
    );
    return;
  }

  const core = await getLocalCore();
  if (core) {
    const response = await executeLocalRpc(core, parsed, {
      authToken: configuredAuthToken || undefined,
      platformMcpUrl: PLATFORM_MCP_ENDPOINT,
      clientKey: 'stdio-local',
    });
    if (response !== null && response !== undefined) {
      process.stdout.write(JSON.stringify(response) + '\n');
    }
    return;
  }

  // Remote fallback via https://www.getintandem.io/api/mcp
  try {
    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'User-Agent': `@intandem/govcon-mcp/${VERSION}`,
    };
    if (configuredAuthToken) {
      headers.Authorization = `Bearer ${configuredAuthToken}`;
    }
    const res = await fetch(REMOTE_MCP_ENDPOINT, {
      method: 'POST',
      headers,
      body: JSON.stringify(parsed),
    });

    if (res.status === 202 || res.status === 204) {
      return;
    }

    const text = await res.text();
    if (text && text.trim()) {
      const json = JSON.parse(text);
      process.stdout.write(JSON.stringify(json) + '\n');
    }
  } catch (err) {
    if (parsed && parsed.id !== undefined) {
      process.stdout.write(
        JSON.stringify({
          jsonrpc: '2.0',
          id: parsed.id,
          error: {
            code: -32603,
            message: `Failed to reach Intandem MCP endpoint (${REMOTE_MCP_ENDPOINT}): ${err.message}`,
          },
        }) + '\n'
      );
    }
  }
}

// CLI flag support (--help / --version / --self-test / mcp add)
if (args.includes('--version') || args.includes('-v')) {
  console.log(VERSION);
  process.exit(0);
}

if (
  (args[0] === 'mcp' && args[1] === 'add') ||
  args[0] === 'add' ||
  args[0] === 'install' ||
  args[0] === 'setup'
) {
  const home = os.homedir();
  const isWin = process.platform === 'win32';
  const isMac = process.platform === 'darwin';
  const useRemoteOAuth = args.includes('--remote') || args.includes('--oauth');

  const claudeDesktopPath = isWin
    ? path.join(
        process.env.APPDATA || path.join(home, 'AppData', 'Roaming'),
        'Claude',
        'claude_desktop_config.json'
      )
    : isMac
      ? path.join(home, 'Library', 'Application Support', 'Claude', 'claude_desktop_config.json')
      : path.join(home, '.config', 'Claude', 'claude_desktop_config.json');

  const targets = [
    { name: 'Cursor', file: path.join(home, '.cursor', 'mcp.json'), createIfParentExists: true },
    { name: 'Claude Desktop', file: claudeDesktopPath, createIfParentExists: true },
    { name: 'Claude Code', file: path.join(home, '.claude.json'), createIfParentExists: false },
    {
      name: 'Windsurf',
      file: path.join(home, '.codeium', 'windsurf', 'mcp_config.json'),
      createIfParentExists: true,
    },
    {
      name: 'Antigravity',
      file: path.join(home, '.gemini', 'antigravity', 'mcp_config.json'),
      createIfParentExists: true,
    },
  ];

  const serverEntry = {
    command: 'npx',
    args: ['-y', '@intandem/govcon-mcp'],
    ...(configuredAuthToken
      ? {
          env: {
            INTANDEM_API_KEY: configuredAuthToken,
          },
        }
      : {}),
  };

  const configured = [];

  for (const t of targets) {
    const dir = path.dirname(t.file);
    if (!existsSync(t.file) && !(t.createIfParentExists && existsSync(dir))) {
      continue;
    }
    try {
      mkdirSync(dir, { recursive: true });
      const current = existsSync(t.file) ? JSON.parse(readFileSync(t.file, 'utf8') || '{}') : {};
      current.mcpServers = current.mcpServers || {};
      current.mcpServers['intandem-govcon'] = serverEntry;
      if (useRemoteOAuth) {
        current.mcpServers['intandem-workspace'] = {
          url: PLATFORM_MCP_ENDPOINT,
        };
      }
      writeFileSync(t.file, JSON.stringify(current, null, 2) + '\n', 'utf8');
      configured.push(`${t.name} (${t.file})`);
    } catch {
      // Ignore permission or malformed JSON errors on individual clients
    }
  }

  // Always ensure Cursor ~/.cursor/mcp.json is created if no existing client config was found
  if (configured.length === 0) {
    const fallbackCursor = path.join(home, '.cursor', 'mcp.json');
    mkdirSync(path.dirname(fallbackCursor), { recursive: true });
    const current = existsSync(fallbackCursor)
      ? JSON.parse(readFileSync(fallbackCursor, 'utf8') || '{}')
      : {};
    current.mcpServers = current.mcpServers || {};
    current.mcpServers['intandem-govcon'] = serverEntry;
    if (useRemoteOAuth) {
      current.mcpServers['intandem-workspace'] = {
        url: PLATFORM_MCP_ENDPOINT,
      };
    }
    writeFileSync(fallbackCursor, JSON.stringify(current, null, 2) + '\n', 'utf8');
    configured.push(`Cursor (${fallbackCursor})`);
  }

  console.log('\n✓ Intandem GovCon MCP Server added to:');
  for (const item of configured) {
    console.log(`  • ${item}`);
  }
  if (configuredAuthToken) {
    console.log('\n✓ Authenticated Workspace Mode enabled (16 tools: 7 live SLED search & FAR/SBA reference tools + 9 authenticated workspace tools).');
  } else if (useRemoteOAuth) {
    console.log(`\n✓ Added Remote OAuth 2.1 Workspace Server (${PLATFORM_MCP_ENDPOINT}) for browser Google/Microsoft/Email sign-in.`);
  } else {
    console.log('\n✓ Free SLED & Federal Opportunity Preview (`search_opportunities`) + 6 FAR/SBA reference tools enabled.');
    console.log('Tip: For unredacted agency details, RFP attachments, Recompete Radar & Bid Workspaces:');
    console.log(`  • Remote OAuth 2.1 (Google/Microsoft/Email): add ${PLATFORM_MCP_ENDPOINT}`);
    console.log('  • Or pass --api-key itd_pat_... (from https://contracts.getintandem.io/settings)');
  }
  console.log('\nRestart your AI agent / IDE to load the updated MCP tools.');
  console.log('Documentation: https://www.getintandem.io/government-contracting-resources\n');
  process.exit(0);
}

if (args.includes('--help') || args.includes('-h')) {
  console.error(`
Intandem Government Contracting Resource Center & Live SLED Search — MCP Server (v${VERSION})
https://www.getintandem.io/government-contracting-resources

Usage:
  npx @intandem/govcon-mcp mcp add                     Auto-configure Claude, Cursor, Windsurf & Antigravity
  npx @intandem/govcon-mcp mcp add --remote            Also register Remote OAuth 2.1 Workspace MCP
  npx @intandem/govcon-mcp mcp add --api-key <pat>     Configure with Personal Access Token (all 16 tools)
  npx -y @intandem/govcon-mcp                          Start MCP server over stdio
  node mcp-server/index.mjs --self-test                Run automated JSON-RPC self-test

Environment Variables:
  INTANDEM_API_KEY=itd_pat_...                         Unlocks 9 authenticated tenant workspace tools over stdio

Remote Streamable HTTP Endpoints:
  Public Reference + Live SLED Preview (No Auth):      https://www.getintandem.io/api/mcp
  Live Company Workspace (OAuth 2.1):                  https://contracts.getintandem.io/mcp
`);
  process.exit(0);
}

if (args.includes('--self-test')) {
  (async () => {
    const core = await getLocalCore();
    if (!core) {
      console.error('Local handler not found for self-test.');
      process.exit(1);
    }
    const initRes = await executeLocalRpc(core, {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2025-06-18', clientInfo: { name: 'self-test', version: '1.0' } },
    });
    const toolsPublic = await executeLocalRpc(core, { jsonrpc: '2.0', id: 2, method: 'tools/list' });
    const toolsAuth = await executeLocalRpc(
      core,
      { jsonrpc: '2.0', id: 3, method: 'tools/list' },
      { authToken: 'itd_pat_selftest_preview' }
    );
    const unauthTenantCall = await executeLocalRpc(core, {
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: { name: 'get_company_profile', arguments: {} },
    });
    const callNaics = await executeLocalRpc(core, {
      jsonrpc: '2.0',
      id: 5,
      method: 'tools/call',
      params: { name: 'lookup_commodity_codes', arguments: { code: '541512' } },
    });
    const callPortal = await executeLocalRpc(core, {
      jsonrpc: '2.0',
      id: 6,
      method: 'tools/call',
      params: { name: 'find_procurement_portals', arguments: { state: 'Texas' } },
    });
    const callSetAside = await executeLocalRpc(core, {
      jsonrpc: '2.0',
      id: 7,
      method: 'tools/call',
      params: { name: 'check_set_aside_program', arguments: { program: 'sdvosb' } },
    });
    const callSearchOpps = await executeLocalRpc(core, {
      jsonrpc: '2.0',
      id: 8,
      method: 'tools/call',
      params: { name: 'search_opportunities', arguments: { query: 'HVAC Dallas, TX', limit: 6 } },
    });

    const publicCount = toolsPublic.result.tools.length;
    const authCount = toolsAuth.result.tools.length;
    const unauthTenantJson = JSON.parse(unauthTenantCall.result.content[0].text);
    const searchOppsJson = JSON.parse(callSearchOpps.result.content[0].text);

    const hasRedactedAgencies =
      Array.isArray(searchOppsJson.opportunities) &&
      searchOppsJson.opportunities.every(
        (opp) =>
          opp.agency_redacted === true &&
          typeof opp.issuing_agency === 'string' &&
          opp.issuing_agency.includes('Agency Redacted') &&
          !('agency' in opp) &&
          !('source_url' in opp) &&
          !('notice_id' in opp) &&
          typeof opp.unlock_url === 'string' &&
          opp.unlock_url.startsWith('https://contracts.getintandem.io/onboarding') &&
          opp.unlock_url.includes('utm_source=mcp') &&
          opp.unlock_url.includes('utm_medium=claude_sled_search')
      );

    if (
      publicCount !== 7 ||
      authCount !== 16 ||
      unauthTenantJson.error !== 'authentication_required' ||
      (!searchOppsJson.upstream_unavailable &&
        (!hasRedactedAgencies || typeof searchOppsJson.total_live_matches !== 'number'))
    ) {
      console.error('Self-test assertion failed:', {
        publicCount,
        authCount,
        unauthTenantJson,
        searchOppsPreviewCount: searchOppsJson.preview_count,
        totalLiveMatches: searchOppsJson.total_live_matches,
        hasRedactedAgencies,
      });
      process.exit(1);
    }

    console.log(
      JSON.stringify(
        {
          selfTest: 'PASSED',
          serverName: initRes.result.serverInfo.name,
          serverVersion: initRes.result.serverInfo.version,
          publicToolsCount: publicCount,
          authenticatedToolsCount: authCount,
          unauthTenantGuard: unauthTenantJson.error,
          liveSearchTotalMatches: searchOppsJson.total_live_matches ?? null,
          liveSearchPreviewCount: searchOppsJson.preview_count ?? 0,
          liveSearchTopTitle: searchOppsJson.opportunities?.[0]?.title ?? null,
          liveSearchTopAgency: searchOppsJson.opportunities?.[0]?.issuing_agency ?? null,
          liveSearchUnlockUrl: searchOppsJson.free_account_unlock?.unlock_url ?? searchOppsJson.unlock_url ?? null,
          sampleNaicsCitation: JSON.parse(callNaics.result.content[0].text).naics_detail
            .citation_markdown,
          samplePortalCitation: JSON.parse(callPortal.result.content[0].text).state_portal
            .citation_markdown,
          sampleSetAsideCitation: JSON.parse(callSetAside.result.content[0].text).citation_markdown,
        },
        null,
        2
      )
    );
    process.exit(0);
  })();
} else {
  const rl = readline.createInterface({
    input: process.stdin,
    terminal: false,
  });

  rl.on('line', (line) => {
    void processRpcMessage(line);
  });
}
