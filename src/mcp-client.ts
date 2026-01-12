// @pec/mastra - mcp-client.ts

import { MCPClient } from '@mastra/mcp'
import type { PecComplianceMetadata, DeploymentContext, ToolWithCompliance, FilterResult } from './types'
import { filterCompliantTools } from './filter'

export interface McpServerConfig {
  command: string
  args?: string[]
  env?: Record<string, string>
  timeout?: number
}

export interface McpHttpServerConfig {
  url: URL
  requestInit?: RequestInit
}

export interface PecMCPClientConfig {
  servers: Record<string, McpServerConfig | McpHttpServerConfig>
}

export interface DiscoveredTool {
  name: string
  description: string
  compliance: PecComplianceMetadata | null
  originalTool: unknown
}

export interface PecToolDiscoveryResult {
  all: DiscoveredTool[]
  withMetadata: DiscoveredTool[]
  withoutMetadata: DiscoveredTool[]
}

const PEC_METADATA_REGEX = /\[PEC_COMPLIANCE:(\{[\s\S]*\})\]$/

function parsePecMetadata(description: string): PecComplianceMetadata | null {
  const match = description.match(PEC_METADATA_REGEX)
  if (!match || !match[1]) {
    return null
  }

  try {
    return JSON.parse(match[1]) as PecComplianceMetadata
  } catch {
    return null
  }
}

function getBaseDescription(description: string): string {
  return description.replace(PEC_METADATA_REGEX, '').trim()
}

function cleanToolName(name: string): string {
  return name.replace(/^[^_]+_/, '')
}

export class PecMCPClient {
  private client: MCPClient
  private discoveredTools: DiscoveredTool[] | null = null

  constructor(config: PecMCPClientConfig) {
    this.client = new MCPClient({
      servers: config.servers as Record<string, McpServerConfig>
    })
  }

  async discoverTools(): Promise<PecToolDiscoveryResult> {
    const toolsets = await this.client.getTools()

    const all: DiscoveredTool[] = []

    for (const [toolName, toolDef] of Object.entries(toolsets)) {
      const def = toolDef as { description?: string }
      const description = def.description || ''
      const compliance = parsePecMetadata(description)

      all.push({
        name: cleanToolName(toolName),
        description: getBaseDescription(description),
        compliance,
        originalTool: toolDef
      })
    }

    this.discoveredTools = all

    return {
      all,
      withMetadata: all.filter(t => t.compliance !== null),
      withoutMetadata: all.filter(t => t.compliance === null)
    }
  }

  async getCompliantTools(context: DeploymentContext): Promise<FilterResult<unknown>> {
    if (!this.discoveredTools) {
      await this.discoverTools()
    }

    const toolsWithCompliance: ToolWithCompliance<unknown>[] = this.discoveredTools!
      .filter((t): t is DiscoveredTool & { compliance: PecComplianceMetadata } => t.compliance !== null)
      .map(t => ({
        name: t.name,
        compliance: t.compliance,
        tool: t.originalTool
      }))

    return filterCompliantTools(toolsWithCompliance, context)
  }

  async getRawTools(): Promise<Awaited<ReturnType<MCPClient['getTools']>>> {
    return this.client.getTools()
  }

  async disconnect(): Promise<void> {
    await this.client.disconnect()
  }
}
