/**
 * FHIR R4 Procedure Resource Builder
 */
const { v4: uuidv4 } = require('uuid');
const snomedMapper = require('../mappings/snomedMapper');

function buildProcedure(data) {
    const id = data.id || uuidv4();
    const snomedCode = data.snomedCode || snomedMapper.mapProcedure(data.procedureText || data.procedureName || '');

    return {
        resourceType: 'Procedure',
        id: id,
        meta: {
            profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/Procedure']
        },
        status: data.status || 'completed',
        code: {
            coding: [{
                system: snomedCode.system,
                code: snomedCode.code,
                display: snomedCode.display
            }],
            text: data.procedureText || data.procedureName || snomedCode.display
        },
        subject: {
            reference: data.patientRef || `Patient/${data.patientId}`
        },
        performedDateTime: data.performedDate || undefined
    };
}

module.exports = { buildProcedure };
