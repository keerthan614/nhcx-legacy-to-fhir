/**
 * FHIR R4 Encounter Resource Builder
 */
const { v4: uuidv4 } = require('uuid');

function buildEncounter(data) {
    const id = data.id || uuidv4();
    const classCode = data.encounterType === 'IPD' ? 'IMP' : 'AMB';
    const classDisplay = data.encounterType === 'IPD' ? 'inpatient encounter' : 'ambulatory';

    return {
        resourceType: 'Encounter',
        id: id,
        meta: {
            profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/Encounter']
        },
        identifier: [{
            system: 'https://hospital.example.org/encounters',
            value: data.encounterId || data.episodeNo || id
        }],
        status: data.status === 'Discharged' ? 'finished' :
            data.status === 'Admitted' ? 'in-progress' :
                data.status === 'Completed' ? 'finished' : 'finished',
        class: {
            system: 'http://terminology.hl7.org/CodeSystem/v3-ActCode',
            code: classCode,
            display: classDisplay
        },
        subject: {
            reference: data.patientRef || `Patient/${data.patientId}`
        },
        period: {
            start: formatDateTime(data.admissionDate || data.admitDate),
            end: formatDateTime(data.dischargeDate) || undefined
        },
        reasonCode: data.chiefComplaint ? [{
            text: data.chiefComplaint
        }] : undefined,
        diagnosis: data.diagnosis ? [{
            condition: {
                display: data.diagnosis
            }
        }] : undefined
    };
}

function formatDateTime(d) {
    if (!d) return undefined;
    if (d instanceof Date) return d.toISOString();
    if (typeof d === 'string') {
        const parsed = new Date(d);
        if (!isNaN(parsed)) return parsed.toISOString();
    }
    return undefined;
}

module.exports = { buildEncounter };
