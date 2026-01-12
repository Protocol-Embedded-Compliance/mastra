// @pec/mastra - filter.ts

import type {
  PecComplianceMetadata,
  DeploymentContext,
  ComplianceResult,
  ToolWithCompliance,
  FilterResult,
  AiActClassification
} from './types'

const AI_ACT_RISK_LEVELS: Record<AiActClassification, number> = {
  'minimal': 1,
  'limited': 2,
  'high': 3,
  'gpai': 4,
  'gpai_systemic': 5,
  'unacceptable': 6
}

const LOCATION_GROUPS: Record<string, string[]> = {
  'EU': [
    'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR',
    'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL',
    'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE'
  ],
  'EEA': [
    'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR',
    'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL',
    'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
    'IS', 'LI', 'NO'
  ],
  'ADEQUACY': [
    'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR',
    'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL',
    'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
    'IS', 'LI', 'NO',
    'AD', 'AR', 'CA', 'FO', 'GG', 'IL', 'IM', 'JP', 'JE', 'NZ',
    'KR', 'CH', 'GB', 'UY'
  ]
}

function expandLocationGroup(location: string): string[] {
  return LOCATION_GROUPS[location] || [location]
}

function isLocationAllowed(
  toolLocations: string[],
  required: string[],
  prohibited: string[]
): { allowed: boolean; violations: string[] } {
  const violations: string[] = []

  const expandedProhibited = prohibited.flatMap(expandLocationGroup)
  for (const loc of toolLocations) {
    if (expandedProhibited.includes(loc)) {
      violations.push(`Processing location '${loc}' is not allowed under deployment context`)
    }
  }

  if (violations.length > 0) {
    return { allowed: false, violations }
  }

  const expandedRequired = required.flatMap(expandLocationGroup)
  const hasRequiredLocation = toolLocations.some(loc => expandedRequired.includes(loc))

  if (!hasRequiredLocation && required.length > 0) {
    violations.push(
      `Tool processes data in [${toolLocations.join(', ')}] but deployment requires one of: ${required.join(', ')}`
    )
  }

  return { allowed: violations.length === 0, violations }
}

function isRiskAcceptable(
  toolClassification: AiActClassification,
  maxPermitted: AiActClassification
): { acceptable: boolean; reason?: string } {
  const toolLevel = AI_ACT_RISK_LEVELS[toolClassification]
  const maxLevel = AI_ACT_RISK_LEVELS[maxPermitted]

  if (toolLevel > maxLevel) {
    return {
      acceptable: false,
      reason: `Tool risk classification '${toolClassification}' exceeds maximum permitted '${maxPermitted}'`
    }
  }

  return { acceptable: true }
}

export function checkCompliance(
  compliance: PecComplianceMetadata,
  context: DeploymentContext
): ComplianceResult {
  const reasons: string[] = []
  const warnings: string[] = []

  const locationCheck = isLocationAllowed(
    compliance.processing_locations,
    context.data_residency.required,
    context.data_residency.prohibited
  )
  if (!locationCheck.allowed) {
    reasons.push(...locationCheck.violations)
  }

  const riskCheck = isRiskAcceptable(
    compliance.ai_act_status.classification,
    context.risk_classification.maximum_permitted
  )
  if (!riskCheck.acceptable && riskCheck.reason) {
    reasons.push(riskCheck.reason)
  }

  if (!compliance.ai_act_status.conformity_assessed) {
    if (context.governing_law === 'EU') {
      if (['high', 'gpai', 'gpai_systemic'].includes(compliance.ai_act_status.classification)) {
        reasons.push('Tool has not undergone conformity assessment')
      } else {
        warnings.push('Tool has not undergone conformity assessment')
      }
    } else {
      warnings.push('Tool has not undergone conformity assessment')
    }
  }

  if (context.governing_law === 'EU' && context.gdpr_requirements.transfer_mechanisms_required.length > 0) {
    const hasValidMechanism = compliance.gdpr.transfer_mechanisms.some(
      m => context.gdpr_requirements.transfer_mechanisms_required.includes(m)
    )
    if (!hasValidMechanism && compliance.gdpr.transfer_mechanisms.length === 0) {
      reasons.push(
        `Tool declares no GDPR transfer mechanisms but context requires one of: ${context.gdpr_requirements.transfer_mechanisms_required.join(', ')}`
      )
    }
  }

  if (compliance.gdpr.special_categories_processed && !context.gdpr_requirements.special_categories_allowed) {
    reasons.push('Tool processes GDPR special categories (Art 9) but deployment context prohibits this')
  }

  if (context.certifications.required_any.length > 0) {
    const hasRequiredCert = compliance.certifications.some(
      c => context.certifications.required_any.includes(c)
    )
    if (!hasRequiredCert) {
      reasons.push(
        `Tool lacks required certifications. Required one of: ${context.certifications.required_any.join(', ')}`
      )
    }
  }

  for (const sector of context.sectors.prohibited) {
    if (compliance.suitable_for.includes(sector)) {
      reasons.push(`Tool is suitable for prohibited sector: ${sector}`)
    }
  }

  return {
    compliant: reasons.length === 0,
    reasons,
    warnings
  }
}

export function filterCompliantTools<T>(
  tools: ToolWithCompliance<T>[],
  context: DeploymentContext
): FilterResult<T> {
  const compliant: ToolWithCompliance<T>[] = []
  const rejected: FilterResult<T>['rejected'] = []

  for (const tool of tools) {
    const result = checkCompliance(tool.compliance, context)

    if (result.compliant) {
      if (result.warnings.length > 0) {
        console.log(`[PEC] Tool '${tool.name}' approved with warnings:`, result.warnings)
      }
      compliant.push(tool)
    } else {
      console.log(`[PEC] Tool '${tool.name}' REJECTED:`, result.reasons)
      rejected.push({ tool, result })
    }
  }

  return { compliant, rejected }
}
