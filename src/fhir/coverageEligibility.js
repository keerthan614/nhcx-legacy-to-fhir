/**
 * FHIR R4 CoverageEligibilityRequest Resource Builder
 * Conforms to: https://nrces.in/ndhm/fhir/r4/StructureDefinition/CoverageEligibilityRequest
 */
const { v4: uuidv4 } = require('uuid');

function buildCoverageEligibilityRequest(data) {
    const id = data.id || uuidv4();

    return {
        resourceType: 'CoverageEligibilityRequest',
        id: id,
        meta: {
            profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/CoverageEligibilityRequest']
        },
        identifier: [{
            system: 'https://hospital.example.org/eligibility-requests',
            value: data.requestId || id
        }],
        status: 'active',
        purpose: data.purpose || ['validation'],
        patient: {
            reference: data.patientRef || `Patient/${data.patientId}`
        },
        created: data.created || new Date().toISOString().split('T')[0],
        insurer: {
            reference: data.insurerRef || 'Organization/insurer-org'
        },
        provider: {
            reference: data.providerRef || 'Organization/provider-org'
        },
        insurance: [{
            coverage: {
                reference: data.coverageRef || `Coverage/${data.coverageId || 'coverage-1'}`
            }
        }]
    };
}

module.exports = { buildCoverageEligibilityRequest };
