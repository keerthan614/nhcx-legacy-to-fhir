/**
 * FHIR R4 Condition Resource Builder
 * Conforms to: https://nrces.in/ndhm/fhir/r4/StructureDefinition/Condition
 */
const { v4: uuidv4 } = require('uuid');
const snomedMapper = require('../mappings/snomedMapper');

function buildCondition(data) {
    const id = data.id || uuidv4();
    const snomedCode = data.snomedCode || snomedMapper.mapDiagnosis(data.diagnosisText || data.diagnosis || '');

    return {
        resourceType: 'Condition',
        id: id,
        meta: {
            profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/Condition']
        },
        clinicalStatus: {
            coding: [{
                system: 'http://terminology.hl7.org/CodeSystem/condition-clinical',
                code: 'active',
                display: 'Active'
            }]
        },
        verificationStatus: {
            coding: [{
                system: 'http://terminology.hl7.org/CodeSystem/condition-ver-status',
                code: 'confirmed',
                display: 'Confirmed'
            }]
        },
        category: [{
            coding: [{
                system: 'http://terminology.hl7.org/CodeSystem/condition-category',
                code: 'encounter-diagnosis',
                display: 'Encounter Diagnosis'
            }]
        }],
        code: {
            coding: [{
                system: snomedCode.system,
                code: snomedCode.code,
                display: snomedCode.display
            }],
            text: data.diagnosisText || data.diagnosis || snomedCode.display
        },
        subject: {
            reference: data.patientRef || `Patient/${data.patientId}`
        },
        onsetDateTime: data.onsetDate || undefined
    };
}

module.exports = { buildCondition };
