/**
 * FHIR R4 Organization Resource Builder
 * Conforms to: https://nrces.in/ndhm/fhir/r4/StructureDefinition/Organization
 */
const { v4: uuidv4 } = require('uuid');

function buildOrganization(data) {
    const id = data.id || uuidv4();

    return {
        resourceType: 'Organization',
        id: id,
        meta: {
            profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/Organization']
        },
        identifier: [{
            system: data.type === 'ins' ? 'http://irdai.gov.in/insurers' : 'https://facility.ndhm.gov.in',
            value: data.identifier || data.hcxCode || id
        }],
        active: true,
        type: [{
            coding: [{
                system: 'http://terminology.hl7.org/CodeSystem/organization-type',
                code: data.type === 'ins' ? 'ins' : 'prov',
                display: data.type === 'ins' ? 'Insurance Company' : 'Healthcare Provider'
            }]
        }],
        name: data.name || 'Unknown Organization'
    };
}

function buildProviderOrganization(config) {
    return buildOrganization({
        id: 'provider-org',
        name: config?.provider?.name || 'Sample Hospital',
        identifier: config?.provider?.identifier || 'facilityX@hcx',
        type: 'prov'
    });
}

function buildInsurerOrganization(data) {
    return buildOrganization({
        id: data.id || 'insurer-org',
        name: data.name || data.insuranceCompany || 'Insurance Company',
        identifier: data.identifier || data.payerId || 'PYR58@hcx',
        type: 'ins'
    });
}

module.exports = { buildOrganization, buildProviderOrganization, buildInsurerOrganization };
