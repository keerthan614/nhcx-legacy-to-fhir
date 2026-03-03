/**
 * FHIR R4 Coverage Resource Builder
 * Conforms to: https://nrces.in/ndhm/fhir/r4/StructureDefinition/Coverage
 */
const { v4: uuidv4 } = require('uuid');

function buildCoverage(data) {
    const id = data.id || uuidv4();

    return {
        resourceType: 'Coverage',
        id: id,
        meta: {
            profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/Coverage']
        },
        identifier: [{
            system: 'https://hospital.example.org/coverage',
            value: data.policyNo || data.insuranceId || data.memberId || id
        }],
        status: data.status || 'active',
        type: {
            coding: [{
                system: 'http://terminology.hl7.org/CodeSystem/v3-ActCode',
                code: 'HIP',
                display: 'health insurance plan policy'
            }]
        },
        subscriber: data.subscriberRef ? { reference: data.subscriberRef } : undefined,
        subscriberId: data.memberId || data.subscriberId || undefined,
        beneficiary: {
            reference: data.patientRef || `Patient/${data.patientId}`
        },
        relationship: {
            coding: [{
                system: 'http://terminology.hl7.org/CodeSystem/subscriber-relationship',
                code: 'self',
                display: 'Self'
            }]
        },
        payor: [{
            reference: data.insurerRef || 'Organization/insurer-org'
        }]
    };
}

module.exports = { buildCoverage };
