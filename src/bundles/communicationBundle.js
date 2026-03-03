/**
 * Communication Bundle Generator
 * Creates NHCX-aligned Communication bundles for claim-related messaging
 */
const { v4: uuidv4 } = require('uuid');
const { buildPatient } = require('../fhir/patient');
const { buildProviderOrganization, buildInsurerOrganization } = require('../fhir/organization');
const { buildCommunicationRequest } = require('../fhir/communication');

function generateCommunicationBundle(record) {
    const bundleId = uuidv4();
    const patientId = `patient-${record.patientId || record.uhid || uuidv4()}`;
    const providerOrgId = 'provider-org';
    const insurerOrgId = 'insurer-org';

    const patient = buildPatient({ ...record, id: patientId });
    const providerOrg = buildProviderOrganization();
    providerOrg.id = providerOrgId;
    const insurerOrg = buildInsurerOrganization({
        id: insurerOrgId,
        name: record.insuranceCompany || 'Insurance Company',
        identifier: record.payerId || 'PYR58@hcx'
    });

    const commRequest = buildCommunicationRequest({
        id: `comm-${uuidv4()}`,
        patientRef: `Patient/${patientId}`,
        requesterRef: `Organization/${providerOrgId}`,
        recipientRef: `Organization/${insurerOrgId}`,
        payload: record.communicationMessage || record.message ||
            `Claim communication for patient ${record.fullName || record.patientId}. ` +
            `Diagnosis: ${record.diagnosis || 'N/A'}. ` +
            `Claim ID: ${record.claimId || record.claimNo || 'N/A'}`
    });

    return {
        resourceType: 'Bundle',
        id: bundleId,
        meta: {
            lastUpdated: new Date().toISOString(),
            profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/CommunicationBundle']
        },
        identifier: {
            system: 'https://hospital.example.org/bundles',
            value: bundleId
        },
        type: 'collection',
        timestamp: new Date().toISOString(),
        entry: [
            { fullUrl: `CommunicationRequest/${commRequest.id}`, resource: commRequest },
            { fullUrl: `Patient/${patientId}`, resource: patient },
            { fullUrl: `Organization/${providerOrgId}`, resource: providerOrg },
            { fullUrl: `Organization/${insurerOrgId}`, resource: insurerOrg }
        ]
    };
}

module.exports = { generateCommunicationBundle };
