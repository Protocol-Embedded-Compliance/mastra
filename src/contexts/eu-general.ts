// @pec/mastra - contexts/eu-general.ts

import type { DeploymentContext } from '../types'

export const euGeneralContext: DeploymentContext = {
  governing_law: 'EU',
  jurisdiction: 'DE',
  data_residency: {
    required: ['EU', 'EEA', 'ADEQUACY'],
    prohibited: ['US', 'CN', 'RU']
  },
  gdpr_requirements: {
    transfer_mechanisms_required: ['ADEQUACY', 'SCCS_2021', 'BCR'],
    special_categories_allowed: false
  },
  risk_classification: {
    maximum_permitted: 'limited'
  },
  sectors: {
    prohibited: ['military', 'surveillance']
  },
  certifications: {
    required_any: []
  }
}
