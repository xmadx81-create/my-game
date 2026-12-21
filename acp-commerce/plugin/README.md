# Tidy Data Desk

Free, local data-quality checks for Claude: receipt and invoice QA, JSON repair, deliverable verification, table cleaning and PII masking.
Runs on your machine with Node.js 20+. No account, no API key, no network calls, no LLM, no payments.

## Install (Claude Code)

```
/plugin marketplace add xmadx81-create/tidy-data-desk
/plugin install tidy-data-desk@tidy-data-desk
```

Tools, free limits and examples: [tidy-data-desk/README.md](tidy-data-desk/README.md).
Landing page: https://xmadx81-create.github.io/tidy-data-desk/

## Repository layout

| Path | Contents |
|---|---|
| `.claude-plugin/marketplace.json` | Plugin marketplace entry |
| `tidy-data-desk/` | The plugin: MCP server (zero dependencies), skill, command |
| `docs/` | Landing page, `catalog.json` and `llms.txt` for agents |

Data-quality checks only; not accounting, tax, legal or investment advice.

## License

MIT, see [LICENSE](LICENSE).
