/**
 * Claim Bundle Generator
 * Creates NHCX-aligned bundles of type "collection"
 * Conforms to: https://nrces.in/ndhm/fhir/r4/StructureDefinition/ClaimBundle
 * Supports use: "claim" and use: "preauthorization"
 */
const { v4: uuidv4 } = require('uuid');
const { buildPatient } = require('../fhir/patient');
const { buildCoverage } = require('../fhir/coverage');
const { buildProviderOrganization, buildInsurerOrganization } = require('../fhir/organization');
const { buildClaim } = require('../fhir/claim');
const { buildCondition } = require('../fhir/condition');
const { buildProcedure } = require('../fhir/procedure');
const { buildEncounter } = require('../fhir/encounter');
const { buildPractitioner } = require('../fhir/practitioner');

function generateClaimBundle(record, use = 'claim') {
    const bundleId = uuidv4();
    const patientId = `patient-${record.patientId || record.uhid || uuidv4()}`;
    const coverageId = `coverage-${record.policyNo || record.insuranceId || uuidv4()}`;
    const encounterId = `encounter-${record.encounterId || record.episodeNo || uuidv4()}`;
    const providerOrgId = 'provider-org';
    const insurerOrgId = `insurer-${(record.insuranceCompany || record.payerId || 'default').replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}`;
    const conditionId = `condition-${uuidv4()}`;
    const procedureId = `procedure-${uuidv4()}`;
    const practitionerId = `practitioner-${uuidv4()}`;

    // Build resources
    const patient = buildPatient({ ...record, id: patientId });

    const coverage = buildCoverage({
        id: coverageId,
        policyNo: record.policyNo || record.productId,
        insuranceId: record.insuranceId,
        memberId: record.memberId,
        patientRef: `Patient/${patientId}`,
        insurerRef: `Organization/${insurerOrgId}`
    });

    const providerOrg = buildProviderOrganization();
    providerOrg.id = providerOrgId;

    const insurerOrg = buildInsurerOrganization({
        id: insurerOrgId,
        name: record.insuranceCompany || record.productName || 'Insurance Company',
        identifier: record.payerId || 'PYR58@hcx'
    });

    const encounter = buildEncounter({
        id: encounterId,
        encounterId: record.encounterId || record.episodeNo,
        encounterType: record.encounterType || 'IPD',
        patientRef: `Patient/${patientId}`,
        admissionDate: record.admissionDate || record.admitDate,
        dischargeDate: record.dischargeDate,
        chiefComplaint: record.chiefComplaint,
        diagnosis: record.diagnosis || record.primaryCondition
    });

    const diagnosisText = record.diagnosis || record.primaryCondition || record.preOpDiagnosis || record.provisionalDiagnosis;
    const condition = buildCondition({
        id: conditionId,
        diagnosisText: diagnosisText,
        patientRef: `Patient/${patientId}`,
        onsetDate: record.admissionDate || record.admitDate
    });

    const entries = [
        { fullUrl: `Patient/${patientId}`, resource: patient },
        { fullUrl: `Coverage/${coverageId}`, resource: coverage },
        { fullUrl: `Organization/${providerOrgId}`, resource: providerOrg },
        { fullUrl: `Organization/${insurerOrgId}`, resource: insurerOrg },
        { fullUrl: `Encounter/${encounterId}`, resource: encounter },
        { fullUrl: `Condition/${conditionId}`, resource: condition }
    ];

    // Add procedure if available
    if (record.surgeryProcedure || record.procedureText || record.procedureName) {
        const procedure = buildProcedure({
            id: procedureId,
            procedureText: record.surgeryProcedure || record.procedureText || record.procedureName,
            patientRef: `Patient/${patientId}`,
            performedDate: record.performedDate || record.dischargeDate
        });
        entries.push({ fullUrl: `Procedure/${procedureId}`, resource: procedure });
    }

    // Add practitioner if available
    if (record.doctorName) {
        const practitioner = buildPractitioner({
            id: practitionerId,
            name: record.doctorName,
            specialization: record.specialization || record.department
        });
        entries.push({ fullUrl: `Practitioner/${practitionerId}`, resource: practitioner });
    }

    // Build the claim
    const claim = buildClaim({
        id: `claim-${record.claimId || record.claimNo || uuidv4()}`,
        claimId: record.claimId || record.claimNo,
        use: use,
        patientRef: `Patient/${patientId}`,
        providerRef: `Organization/${providerOrgId}`,
        insurerRef: `Organization/${insurerOrgId}`,
        coverageRef: `Coverage/${coverageId}`,
        coverageId: coverageId,
        diagnosis: diagnosisText,
        preOpDiagnosis: record.preOpDiagnosis,
        postOpDiagnosis: record.postOpDiagnosis,
        primaryCondition: record.primaryCondition,
        surgeryProcedure: record.surgeryProcedure || record.procedureText,
        surgeryType: record.surgeryType,
        otMaterials: record.otMaterials,
        billAmount: record.billAmount || record.totalAmount || record.claimAmount,
        totalAmount: record.totalAmount,
        serviceItems: record.serviceItems
    });

    // Claim entry must be first per NHCX convention
    entries.unshift({ fullUrl: `Claim/${claim.id}`, resource: claim });

    return {
        resourceType: 'Bundle',
        id: bundleId,
        meta: {
            lastUpdated: new Date().toISOString(),
            profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/ClaimBundle']
        },
        identifier: {
            system: 'https://hospital.example.org/bundles',
            value: bundleId
        },
        type: 'collection',
        timestamp: new Date().toISOString(),
        entry: entries
    };
}

module.exports = { generateClaimBundle };
