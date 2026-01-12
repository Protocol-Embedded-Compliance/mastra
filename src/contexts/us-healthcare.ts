// @pec/mastra - contexts/us-healthcare.ts

import type { DeploymentContext } from '../types'

export const usHealthcareContext: DeploymentContext = {
  governing_law: 'US',
  jurisdiction: 'US-CA',
  data_residency: {
    required: ['US'],
    prohibited: ['CN', 'RU', 'IR', 'KP']
  },
  gdpr_requirements: {
    transfer_mechanisms_required: [],
    special_categories_allowed: true
  },
  risk_classification: {
    maximum_permitted: 'high'
  },
  sectors: {
    prohibited: []
  },
  certifications: {
    required_any: ['HIPAA_COMPLIANT', 'SOC2_TYPE_II', 'HITRUST']
  }
}
