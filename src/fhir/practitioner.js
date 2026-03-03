/**
 * FHIR R4 Practitioner Resource Builder
 */
const { v4: uuidv4 } = require('uuid');

function buildPractitioner(data) {
    const id = data.id || uuidv4();

    return {
        resourceType: 'Practitioner',
        id: id,
        meta: {
            profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/Practitioner']
        },
        identifier: [{
            system: 'https://doctor.ndhm.gov.in',
            value: data.identifier || id
        }],
        name: [{
            text: data.name || 'Dr. Unknown'
        }],
        qualification: data.specialization ? [{
            code: {
                text: data.specialization
            }
        }] : undefined
    };
}

module.exports = { buildPractitioner };
