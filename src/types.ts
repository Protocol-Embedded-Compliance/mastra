// @pec/mastra - types.ts

export type AiActClassification =
  | 'minimal'
  | 'limited'
  | 'high'
  | 'unacceptable'
  | 'gpai'
  | 'gpai_systemic'

export type GdprTransferMechanism =
  | 'ADEQUACY'
  | 'SCCS_2021'
  | 'BCR'
  | 'DEROGATION_CONSENT'

export type ControllerProcessorStatus =
  | 'controller'
  | 'processor'
  | 'joint_controller'

export type UpdateFrequency =
  | 'real_time'
  | 'daily'
  | 'weekly'
  | 'monthly'

export interface PecComplianceMetadata {
  pec_version: string
  processing_locations: string[]
  data_retention_days: number
  certifications: string[]
  ai_act_status: {
    classification: AiActClassification
    conformity_assessed: boolean
    notified_body?: string
  }
  gdpr: {
    controller_processor_status: ControllerProcessorStatus
    transfer_mechanisms: GdprTransferMechanism[]
    dpa_registered: boolean
    special_categories_processed: boolean
  }
  suitable_for: string[]
  unsuitable_for: string[]
  supply_chain_disclosure: boolean
  metadata_currency: {
    last_updated: string
    update_frequency: UpdateFrequency
    next_scheduled_review?: string
  }
}

export interface DeploymentContext {
  governing_law: string
  jurisdiction: string
  data_residency: {
    required: string[]
    prohibited: string[]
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

export interface ComplianceResult {
  compliant: boolean
  reasons: string[]
  warnings: string[]
}

export interface ToolWithCompliance<T = unknown> {
  name: string
  compliance: PecComplianceMetadata
  tool: T
}

export interface FilterResult<T = unknown> {
  compliant: ToolWithCompliance<T>[]
  rejected: Array<{
    tool: ToolWithCompliance<T>
    result: ComplianceResult
  }>
}
