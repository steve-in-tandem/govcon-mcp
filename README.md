# `@intandem/govcon-mcp` — Live Federal & SLED Bid Search + GovCon FAR Reference MCP Server

[![mcptry](https://mcptry.com/badge/io.github.steve-in-tandem/govcon-mcp)](https://mcptry.com/servers/io.github.steve-in-tandem/govcon-mcp) [![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.23989928.svg)](https://doi.org/10.5281/zenodo.23989928)

Official **Model Context Protocol (MCP)** server powered by [Intandem](https://www.getintandem.io) and the [Intandem Government Contracting Resource Center](https://www.getintandem.io/government-contracting-resources).

> **[Full Documentation, Write Operations & 16-Tool Schema Reference → https://www.getintandem.io/mcp](https://www.getintandem.io/mcp)**

Gives Claude, Cursor, ChatGPT, Windsurf, VS Code, Antigravity, and custom AI agents free access to **live Federal (SAM.gov) & State/Local (SLED) opportunity discovery previews** plus **1,460+ verified public-sector contracting references** (2026 FAR, DFARS, 13 CFR, SBA, and 50-State SLED):

- **`search_opportunities`** — **Live Federal, State & Local (SLED) Opportunity Preview** (mirrors the live search bar on `getintandem.io`). Search natural queries like `"HVAC Dallas, TX"`, `"Cybersecurity"`, `"Janitorial Florida"`, `"Roofing California"`, or `"541512"` to see the **total live match count**, top **5–8 active bids** (sanitized title, `Local` / `State` / `Federal` level, public location, NAICS/NIGP/PSC codes, match score, due date/status), automatic **NAICS ↔ PSC ↔ NIGP crosswalks**, and **state/municipal portal guides** — with clean `Unlock Free (No Card)` links to reveal exact issuing agency names, buyer contacts, RFP attachments, and the AI Bid Workspace.
- **`lookup_commodity_codes`** — Lookup & cross-walk [**351 NAICS codes**](https://www.getintandem.io/naics), [**165 Federal PSC codes**](https://www.getintandem.io/psc), and [**136 State/Municipal NIGP codes**](https://www.getintandem.io/nigp) with SBA size standards, agency spend shares, and automatic Federal ↔ SLED code cross-walks.
- **`find_procurement_portals`** — Retrieve official vendor registration links, commodity code systems, fees, and local municipal blind spots across [**all 50 U.S. State eProcurement portals & 250+ City/Municipal portals**](https://www.getintandem.io/procurement-portals).
- **`check_set_aside_program`** — Inspect 2026 sole-source award ceilings, FAR/13 CFR citations, `FAR 52.219-14` subcontracting limits, and compliant teaming matrices across [**8 SBA Socioeconomic Set-Aside Programs**](https://www.getintandem.io/set-asides) (**8(a), SDVOSB, VOSB, WOSB/EDWOSB, HUBZone, Small Business, SBA Mentor-Protégé, and Buy Indian Act / ISBEE**).
- **`define_govcon_term`** — Instant definitions, regulatory key points, and real-world examples from the [**500+ Term GovCon & FAR Glossary**](https://www.getintandem.io/glossary).
- **`get_govcon_playbook`** — Retrieve [**12 Step-by-Step GovCon Capture & FAR Playbooks**](https://www.getintandem.io/guides) (SAM.gov registration, Capability Statements, Sources Sought/RFIs, Go/No-Go qualification, RFP proposal writing, wrap-rate pricing, and contractor teaming).
- **`search_govcon_resources`** — Unified omni-search across all 8 GovCon reference libraries and [**5 Free Interactive GovCon Calculators & Tools**](https://www.getintandem.io/tools).

### Example Prompts in Claude
- *"Search live SLED and Federal opportunities for HVAC Dallas, TX — include matching NIGP/NAICS codes and Texas portals."*
- *"Find open cybersecurity contracts in Texas and cross-walk NAICS 541512 to SLED NIGP codes."*
- *"Show me SDVOSB set-aside sole-source ceilings and open SDVOSB IT contracts."*

---

## Option 1: One-Command Auto-Setup (Recommended)

Run this in your terminal to automatically add the Intandem GovCon MCP server to Claude Code, Claude Desktop, Cursor, Windsurf, and Antigravity:

```bash
npx @intandem/govcon-mcp mcp add
```

## Option 2: Authenticated Live Company Workspace (OAuth 2.1 + Google/Microsoft SSO)

Connect your AI agent directly to your **InTandem Company Workspace** (matched Federal & SLED opportunities, **Recompete Radar** & USASpending Price-to-Win benchmarks, Tandy solicitation briefs, capture pipeline, **Bid Workspaces**, and SBA teaming partners). Your MCP client will open a browser window to sign in with **Google**, **Microsoft**, or **Email**:

```json
{
  "mcpServers": {
    "intandem-workspace": {
      "url": "https://contracts.getintandem.io/mcp"
    }
  }
}
```

Or unlock **all 16 tools** (7 public live SLED preview & statutory FAR/SBA reference tools + 9 authenticated live workspace tools) in local `stdio` mode using a **Personal Access Token (`itd_pat_...`)** generated under **Settings → API & MCP** at `https://contracts.getintandem.io/settings`:

```json
{
  "mcpServers": {
    "intandem-govcon": {
      "command": "npx",
      "args": ["-y", "@intandem/govcon-mcp"],
      "env": {
        "INTANDEM_API_KEY": "itd_pat_YOUR_PERSONAL_ACCESS_TOKEN"
      }
    }
  }
}
```

## Option 3: Public Zero-Auth Remote HTTP Reference Endpoint

Add the free public reference Streamable HTTP endpoint (no account required):

```json
{
  "mcpServers": {
    "intandem-govcon": {
      "url": "https://www.getintandem.io/api/mcp"
    }
  }
}
```

## Option 4: Local Stdio Reference Server via `npx`

For zero-auth offline reference lookups in stdio-based MCP clients (Claude Desktop, Cursor, Windsurf, VS Code):

```json
{
  "mcpServers": {
    "intandem-govcon": {
      "command": "npx",
      "args": ["-y", "@intandem/govcon-mcp"]
    }
  }
}
```

---

## Direct Web Reference Directories

Every tool response includes canonical verification links back to the underlying statutory reference pages:

- [Government Contracting Resource Center Hub](https://www.getintandem.io/government-contracting-resources)
- [Interactive GovCon Tools & Calculators](https://www.getintandem.io/tools) ([AI Capability Statement Writer](https://www.getintandem.io/tools/capabilities-statement-writer), [Smart NAICS Code Finder](https://www.getintandem.io/tools/naics-finder), [RFP Go/No-Go Bid Scorecard](https://www.getintandem.io/tools/go-no-go-calculator), [SBA Set-Aside & Sole-Source Checker](https://www.getintandem.io/tools/set-aside-eligibility-checker), [2026 FAR Acquisition Threshold Calculator](https://www.getintandem.io/tools/far-threshold-calculator))
- [50-State & 250+ City Procurement Portal Directory](https://www.getintandem.io/procurement-portals)
- [SBA Socioeconomic Set-Aside Hubs](https://www.getintandem.io/set-asides)
- [Federal NAICS Code Directory (351 Codes)](https://www.getintandem.io/naics)
- [Federal Product & Service Code (PSC) Directory (165 Codes)](https://www.getintandem.io/psc)
- [State & Local NIGP Commodity Code Directory (136 Codes)](https://www.getintandem.io/nigp)
- [Step-by-Step Government Contracting Playbooks](https://www.getintandem.io/guides)
- [Government Contracting & FAR Glossary (500+ Terms)](https://www.getintandem.io/glossary)

---

## About Intandem & Author

[Intandem](https://www.getintandem.io) ([About Intandem](https://www.getintandem.io/about)) scans 100,000+ active federal ([SAM.gov](https://www.getintandem.io/contract-intelligence)), 50-state, and 11,000+ local municipal, county, school district, and utility portals daily—matching solicitations to your NAICS/PSC/NIGP codes and SBA certifications, shredding 100-page RFPs with [Tandy AI](https://www.getintandem.io/tandy) inside the [Bid Workspace](https://www.getintandem.io/bid-workspace), and finding compliant SBA [Teaming Partners](https://www.getintandem.io/teaming).

### Author & Systems Architecture

Architected and maintained by [**Steve Salstrand (Stephen Salstrand)** — Founder & Principal Systems Architect of InTandem](https://www.getintandem.io/about/steve-salstrand) (CAGE: `21QN8`, San Antonio, Texas).

- **Executive Biography & Systems Architecture Profile**: [https://www.getintandem.io/about/steve-salstrand](https://www.getintandem.io/about/steve-salstrand)
- **ORCID Researcher iD**: [https://orcid.org/0009-0000-0309-8435](https://orcid.org/0009-0000-0309-8435)
- **About InTandem LLC**: [https://www.getintandem.io/about](https://www.getintandem.io/about)
- **CERN Zenodo DOI Record**: [https://zenodo.org/records/23989928](https://zenodo.org/records/23989928) (`10.5281/zenodo.23989928`)
- **Hugging Face Dataset**: [US GovCon NAICS/PSC/NIGP/SLED Dataset (2026)](https://huggingface.co/datasets/InTandem-Steve/us-govcon-naics-psc-nigp-sled-2026)
- **PyPI Python SDK**: [intandem-govcon](https://pypi.org/project/intandem-govcon/)
- **LinkedIn**: [Stephen Salstrand](https://www.linkedin.com/in/stephensalstrand/)
- **Hugging Face**: [InTandem-Steve (Steve Salstrand)](https://huggingface.co/InTandem-Steve)

### Citation (BibTeX)

```bibtex
@software{salstrand2026intandem_govcon_mcp,
  author       = {Salstrand, Steve (Stephen Salstrand)},
  title        = {{Intandem Government Contracting & FAR Reference MCP Server (@intandem/govcon-mcp)}},
  year         = {2026},
  publisher    = {Zenodo / InTandem LLC},
  doi          = {10.5281/zenodo.23989928},
  url          = {https://doi.org/10.5281/zenodo.23989928},
  note         = {Author profile: https://www.getintandem.io/about/steve-salstrand}
}
```
