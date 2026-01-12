# AGENTS.md

> Guide for AI coding agents working on the @pec/mastra package.

## What This Package Is

`@protocol-embedded-compliance/mastra` is an **MCPClient wrapper** for Mastra that adds Protocol-Embedded Compliance (PEC) filtering to discovered tools.

**In Mastra terminology:** This is a utility library that wraps `MCPClient` from `@mastra/mcp`. Mastra does not have a formal plugin/extension system — this package composes with Mastra's existing primitives.

**What it does:**
1. Connects to MCP servers via the standard `MCPClient`
2. Discovers tools and parses PEC metadata from descriptions
3. Filters tools against a deployment context
4. Returns only compliant tools

## Package Structure

```
@protocol-embedded-compliance/mastra/
├── src/
│   ├── index.ts           # Main exports
│   ├── types.ts           # PEC schema types (PecComplianceMetadata, DeploymentContext)
│   ├── filter.ts          # Compliance filtering logic
│   ├── mcp-client.ts      # PecMCPClient wrapper
│   └── contexts/
│       ├── index.ts       # Context exports
│       ├── eu-general.ts  # EU general deployment context
│       ├── eu-healthcare.ts # EU healthcare context
│       └── us-healthcare.ts # US healthcare context
├── package.json
├── tsconfig.json
└── AGENTS.md              # This file
```

## Key Types

### PecComplianceMetadata

The compliance metadata that MCP servers embed in tool descriptions:

```typescript
interface PecComplianceMetadata {
  pec_version: string
  processing_locations: string[]        // ISO 3166-1 codes
  data_retention_days: number
  certifications: string[]
  ai_act_status: {
    classification: 'minimal' | 'limited' | 'high' | 'unacceptable' | 'gpai' | 'gpai_systemic'
    conformity_assessed: boolean
    notified_body?: string
  }
  gdpr: {
    controller_processor_status: 'controller' | 'processor' | 'joint_controller'
    transfer_mechanisms: ('ADEQUACY' | 'SCCS_2021' | 'BCR' | 'DEROGATION_CONSENT')[]
    dpa_registered: boolean
    special_categories_processed: boolean
  }
  suitable_for: string[]
  unsuitable_for: string[]
  supply_chain_disclosure: boolean
  metadata_currency: {
    last_updated: string
    update_frequency: 'real_time' | 'daily' | 'weekly' | 'monthly'
  }
}
```

### DeploymentContext

The constraints that deployers specify:

```typescript
interface DeploymentContext {
  governing_law: string                 // 'EU', 'US'
  jurisdiction: string                  // 'DE', 'US-CA'
  data_residency: {
    required: string[]                  // ['EU', 'EEA', 'ADEQUACY']
    prohibited: string[]                // ['US', 'CN', 'RU']
  }
  gdpr_requirements: {
    transfer_mechanisms_required: GdprTransferMechanism[]
    special_categories_allowed: boolean
  }
  risk_classification: {
    maximum_permitted: AiActClassification
  }
  sectors: {
    prohibited: string[]
  }
  certifications: {
    required_any: string[]
  }
}
```

## How PEC Metadata is Embedded

MCP servers embed PEC metadata in tool descriptions using a suffix format:

```
Tool description here.

[PEC_COMPLIANCE:{"pec_version":"1.0","processing_locations":["DE","IE"],...}]
```

The `PecMCPClient` parses this suffix when discovering tools.

## Code Style

- **Language**: TypeScript (strict mode)
- **Module System**: ESM (`"type": "module"`)
- **Exports**: All `.js` extensions in imports (for ESM compatibility)
- **Peer Dependency**: `@mastra/mcp` (not bundled)

## Key Files

| File | Purpose |
|------|---------|
| `src/types.ts` | PEC schema type definitions |
| `src/filter.ts` | `filterCompliantTools()` and `checkCompliance()` functions |
| `src/mcp-client.ts` | `PecMCPClient` class wrapping Mastra's `MCPClient` |
| `src/contexts/*.ts` | Preset deployment contexts |

## Filtering Logic

The `filterCompliantTools()` function checks:

1. **Location compliance** — Tool's processing locations vs required/prohibited
2. **Risk classification** — Tool's AI Act classification vs maximum permitted
3. **Conformity assessment** — Whether tool has been assessed (warning or error)
4. **GDPR transfer mechanisms** — Required mechanisms for EU deployments
5. **Special categories** — Whether tool processes Art 9 data
6. **Certifications** — Required certifications (e.g., HIPAA, ISO 27001)
7. **Sector restrictions** — Prohibited use cases

## Building

```bash
pnpm install
pnpm build
```

## Testing Changes

To test locally, link to the pec-example project:

```bash
cd /path/to/pec-mastra
pnpm link --global

cd /path/to/pec-example/ai-agent
pnpm link --global @pec/mastra
```

## References

- [Protocol-Embedded Compliance Website](https://usepec.eu)
- [Mastra Documentation](https://mastra.ai/docs)
- [MCP Specification](https://modelcontextprotocol.io/)
- [EU AI Act](https://eur-lex.europa.eu/eli/reg/2024/1689)
