// @pec/mastra - contexts/eu-healthcare.ts

import type { DeploymentContext } from '../types'

export const euHealthcareContext: DeploymentContext = {
  governing_law: 'EU',
  jurisdiction: 'DE',
  data_residency: {
    required: ['EU', 'EEA'],
    prohibited: ['US', 'CN', 'RU', 'IN']
  },
  gdpr_requirements: {
    transfer_mechanisms_required: ['ADEQUACY'],
    special_categories_allowed: true
  },
  risk_classification: {
    maximum_permitted: 'high'
  },
  sectors: {
    prohibited: ['military', 'surveillance']
  },
  certifications: {
    required_any: ['ISO_27001', 'ISO_13485']
  }
}
