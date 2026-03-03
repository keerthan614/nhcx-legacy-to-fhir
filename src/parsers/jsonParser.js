/**
 * JSON/Medical Device Data Parser
 * Parses FHIR-like JSON bundles from medical devices
 */

function parseJSON(content) {
    let data;
    if (typeof content === 'string') {
        data = JSON.parse(content);
    } else {
        data = content;
    }

    const records = [];

    // Handle FHIR Bundles
    if (data.resourceType === 'Bundle' && data.entry) {
        const patient = data.entry.find(e => e.resource?.resourceType === 'Patient');
        const encounter = data.entry.find(e => e.resource?.resourceType === 'Encounter');
        const observations = data.entry.filter(e => e.resource?.resourceType === 'Observation');

        for (const obs of observations) {
            records.push({
                type: 'observation',
                patientId: patient?.resource?.id || 'unknown',
                fullName: patient?.resource?.name?.[0] ?
                    `${(patient.resource.name[0].given || []).join(' ')} ${patient.resource.name[0].family || ''}`.trim() : 'Unknown',
                gender: patient?.resource?.gender,
                encounterId: encounter?.resource?.id,
                observationType: obs.resource?.code?.text || obs.resource?.code?.coding?.[0]?.display || 'Observation',
                observationValue: obs.resource?.valueQuantity?.value,
                observationUnit: obs.resource?.valueQuantity?.unit,
                observationDate: obs.resource?.effectiveDateTime,
                device: data.entry.find(e => e.resource?.resourceType === 'Device')?.resource?.type?.text || 'Device'
            });
        }
    }

    // Handle flat JSON objects or arrays
    if (Array.isArray(data)) {
        for (const item of data) {
            records.push({ type: 'generic', ...item });
        }
    }

    return records;
}

module.exports = { parseJSON };
