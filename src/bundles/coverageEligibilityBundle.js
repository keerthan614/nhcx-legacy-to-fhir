/**
 * CoverageEligibilityRequest Bundle Generator
 * Creates NHCX-aligned bundles of type "collection"
 * Conforms to: https://nrces.in/ndhm/fhir/r4/StructureDefinition/CoverageEligibilityRequestBundle
 */
const { v4: uuidv4 } = require('uuid');
const { buildPatient } = require('../fhir/patient');
const { buildCoverage } = require('../fhir/coverage');
const { buildOrganization, buildProviderOrganization, buildInsurerOrganization } = require('../fhir/organization');
const { buildCoverageEligibilityRequest } = require('../fhir/coverageEligibility');

function generateCoverageEligibilityBundle(record) {
    const bundleId = uuidv4();
    const patientId = `patient-${record.patientId || record.uhid || uuidv4()}`;
    const coverageId = `coverage-${record.policyNo || record.insuranceId || uuidv4()}`;
    const providerOrgId = 'provider-org';
    const insurerOrgId = `insurer-${(record.insuranceCompany || record.payerId || 'default').replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}`;

    // Build resources
    const patient = buildPatient({
        ...record,
        id: patientId
    });

    const coverage = buildCoverage({
        id: coverageId,
        policyNo: record.policyNo || record.productId,
        insuranceId: record.insuranceId || record.memberId,
        memberId: record.memberId || record.subscriberId,
        patientRef: `Patient/${patientId}`,
        patientId: patientId,
        insurerRef: `Organization/${insurerOrgId}`,
        status: record.coverageStatus || 'active'
    });

    const providerOrg = buildProviderOrganization();
    providerOrg.id = providerOrgId;

    const insurerOrg = buildInsurerOrganization({
        id: insurerOrgId,
        name: record.insuranceCompany || record.productName || 'Insurance Company',
        identifier: record.payerId || 'PYR58@hcx'
    });

    const eligibilityRequest = buildCoverageEligibilityRequest({
        id: `eligibility-req-${uuidv4()}`,
        patientRef: `Patient/${patientId}`,
        insurerRef: `Organization/${insurerOrgId}`,
        providerRef: `Organization/${providerOrgId}`,
        coverageRef: `Coverage/${coverageId}`,
        purpose: ['validation', 'benefits']
    });

    // Assemble bundle
    return {
        resourceType: 'Bundle',
        id: bundleId,
        meta: {
            lastUpdated: new Date().toISOString(),
            profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/CoverageEligibilityRequestBundle']
        },
        identifier: {
            system: 'https://hospital.example.org/bundles',
            value: bundleId
        },
        type: 'collection',
        timestamp: new Date().toISOString(),
        entry: [
            { fullUrl: `CoverageEligibilityRequest/${eligibilityRequest.id}`, resource: eligibilityRequest },
            { fullUrl: `Patient/${patientId}`, resource: patient },
            { fullUrl: `Coverage/${coverageId}`, resource: coverage },
            { fullUrl: `Organization/${providerOrgId}`, resource: providerOrg },
            { fullUrl: `Organization/${insurerOrgId}`, resource: insurerOrg }
        ]
    };
}

module.exports = { generateCoverageEligibilityBundle };
