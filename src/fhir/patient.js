/**
 * FHIR R4 Patient Resource Builder
 * Conforms to: https://nrces.in/ndhm/fhir/r4/StructureDefinition/Patient
 */
const { v4: uuidv4 } = require('uuid');

function buildPatient(data) {
    const id = data.id || uuidv4();

    const patient = {
        resourceType: 'Patient',
        id: id,
        meta: {
            profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/Patient']
        },
        identifier: []
    };

    // ABHA Number identifier
    if (data.abhaNumber) {
        patient.identifier.push({
            type: {
                coding: [{
                    system: 'http://terminology.hl7.org/CodeSystem/v2-0203',
                    code: 'SN',
                    display: 'Subscriber Number'
                }]
            },
            system: 'https://healthid.ndhm.gov.in',
            value: data.abhaNumber
        });
    }

    // Medical Record Number
    if (data.uhid || data.patientId) {
        patient.identifier.push({
            type: {
                coding: [{
                    system: 'http://terminology.hl7.org/CodeSystem/v2-0203',
                    code: 'MR',
                    display: 'Medical Record Number'
                }]
            },
            system: 'https://hospital.example.org/patients',
            value: data.uhid || data.patientId
        });
    }

    // Name
    const nameParts = {};
    if (data.fullName) {
        const parts = data.fullName.split(' ');
        nameParts.given = parts.slice(0, -1);
        nameParts.family = parts[parts.length - 1];
    } else {
        nameParts.given = [data.firstName || 'Unknown'];
        if (data.middleName) nameParts.given.push(data.middleName);
        nameParts.family = data.lastName || 'Unknown';
    }
    patient.name = [{ use: 'official', ...nameParts }];

    // Gender
    const genderMap = { 'M': 'male', 'F': 'female', 'Male': 'male', 'Female': 'female', 'O': 'other' };
    patient.gender = genderMap[data.gender] || 'unknown';

    // Date of Birth
    if (data.dob) {
        patient.birthDate = formatDate(data.dob);
    }

    // Telecom
    patient.telecom = [];
    if (data.phone || data.mobile) {
        patient.telecom.push({
            system: 'phone',
            value: String(data.phone || data.mobile),
            use: 'mobile'
        });
    }
    if (data.email) {
        patient.telecom.push({
            system: 'email',
            value: data.email
        });
    }

    // Address
    if (data.address || data.area || data.state) {
        patient.address = [{
            use: 'home',
            type: 'both',
            line: [data.address].filter(Boolean),
            city: data.area || data.city || '',
            state: data.state || '',
            country: 'IN'
        }];
    }

    return patient;
}

function formatDate(d) {
    if (!d) return undefined;
    if (d instanceof Date) {
        return d.toISOString().split('T')[0];
    }
    if (typeof d === 'string') {
        // Handle dd-mm-yyyy format
        const match = d.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
        if (match) {
            return `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`;
        }
        // Handle yyyy-mm-dd
        if (/^\d{4}-\d{2}-\d{2}/.test(d)) return d.substring(0, 10);
        // Try parsing
        const parsed = new Date(d);
        if (!isNaN(parsed)) return parsed.toISOString().split('T')[0];
    }
    return undefined;
}

module.exports = { buildPatient, formatDate };
