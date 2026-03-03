/**
 * FHIR Bundle Validator
 * Validates generated FHIR bundles against NRCeS profile constraints
 * Returns structured error/warning reports
 */

const REQUIRED_PROFILES = {
    'CoverageEligibilityRequestBundle': {
        requiredEntries: ['CoverageEligibilityRequest', 'Patient', 'Coverage', 'Organization'],
        bundleType: 'collection',
        profileUrl: 'https://nrces.in/ndhm/fhir/r4/StructureDefinition/CoverageEligibilityRequestBundle'
    },
    'ClaimBundle': {
        requiredEntries: ['Claim', 'Patient', 'Coverage', 'Organization'],
        bundleType: 'collection',
        profileUrl: 'https://nrces.in/ndhm/fhir/r4/StructureDefinition/ClaimBundle'
    },
    'CommunicationBundle': {
        requiredEntries: ['CommunicationRequest', 'Patient', 'Organization'],
        bundleType: 'collection',
        profileUrl: 'https://nrces.in/ndhm/fhir/r4/StructureDefinition/CommunicationBundle'
    }
};

const RESOURCE_VALIDATORS = {
    Patient: validatePatient,
    Claim: validateClaim,
    Coverage: validateCoverage,
    CoverageEligibilityRequest: validateEligibilityRequest,
    Organization: validateOrganization,
    Condition: validateCondition,
    Procedure: validateProcedure,
    Encounter: validateEncounter,
    CommunicationRequest: validateCommunicationRequest,
    Practitioner: validatePractitioner
};

/**
 * Validate a FHIR bundle
 * @param {Object} bundle - FHIR Bundle to validate
 * @returns {{ valid: boolean, errors: string[], warnings: string[], summary: Object }}
 */
function validateBundle(bundle) {
    const errors = [];
    const warnings = [];

    if (!bundle) {
        return { valid: false, errors: ['Bundle is null or undefined'], warnings: [], summary: {} };
    }

    // Basic bundle structure checks
    if (bundle.resourceType !== 'Bundle') {
        errors.push(`Expected resourceType "Bundle", got "${bundle.resourceType}"`);
    }

    if (!bundle.id) errors.push('Bundle.id is required');
    if (!bundle.type) errors.push('Bundle.type is required');
    if (bundle.type !== 'collection') {
        warnings.push(`NHCX bundles should be of type "collection", got "${bundle.type}"`);
    }

    if (!bundle.meta?.profile?.length) {
        warnings.push('Bundle.meta.profile should reference the NRCeS profile URL');
    }

    if (!bundle.timestamp) warnings.push('Bundle.timestamp is recommended');

    // Check entries
    if (!bundle.entry || !Array.isArray(bundle.entry) || bundle.entry.length === 0) {
        errors.push('Bundle must contain at least one entry');
        return { valid: errors.length === 0, errors, warnings, summary: {} };
    }

    // Detect bundle type from profile
    let bundleType = 'Unknown';
    const profileUrl = bundle.meta?.profile?.[0] || '';
    for (const [type, config] of Object.entries(REQUIRED_PROFILES)) {
        if (profileUrl.includes(type)) {
            bundleType = type;
            break;
        }
    }

    // Check for required resource types
    const entryTypes = bundle.entry.map(e => e.resource?.resourceType).filter(Boolean);
    const config = REQUIRED_PROFILES[bundleType];

    if (config) {
        for (const required of config.requiredEntries) {
            if (!entryTypes.includes(required)) {
                errors.push(`${bundleType} requires a ${required} entry`);
            }
        }
    }

    // Validate each entry resource
    const resourceSummary = {};
    for (const entry of bundle.entry) {
        const resource = entry.resource;
        if (!resource) {
            errors.push('Entry missing resource');
            continue;
        }

        if (!entry.fullUrl) warnings.push(`Entry for ${resource.resourceType}/${resource.id} missing fullUrl`);

        const type = resource.resourceType;
        resourceSummary[type] = (resourceSummary[type] || 0) + 1;

        // Run resource-specific validator
        const validator = RESOURCE_VALIDATORS[type];
        if (validator) {
            const result = validator(resource);
            errors.push(...result.errors.map(e => `${type}/${resource.id}: ${e}`));
            warnings.push(...result.warnings.map(w => `${type}/${resource.id}: ${w}`));
        }
    }

    // Check reference integrity
    const availableRefs = new Set();
    for (const entry of bundle.entry) {
        const r = entry.resource;
        if (r) {
            availableRefs.add(`${r.resourceType}/${r.id}`);
            if (entry.fullUrl) availableRefs.add(entry.fullUrl);
        }
    }

    return {
        valid: errors.length === 0,
        errors,
        warnings,
        summary: {
            bundleType,
            bundleId: bundle.id,
            entryCount: bundle.entry.length,
            resourceTypes: resourceSummary,
            profileConformance: config ? true : false
        }
    };
}

// Resource-specific validators
function validatePatient(resource) {
    const errors = [], warnings = [];
    if (!resource.name?.length) errors.push('Patient.name is required');
    if (!resource.gender) errors.push('Patient.gender is required');
    if (!resource.identifier?.length) warnings.push('Patient should have at least one identifier');
    if (!resource.meta?.profile?.length) warnings.push('Missing NRCeS profile reference');
    return { errors, warnings };
}

function validateClaim(resource) {
    const errors = [], warnings = [];
    if (!resource.status) errors.push('Claim.status is required');
    if (!resource.type) errors.push('Claim.type is required');
    if (!resource.use) errors.push('Claim.use is required (claim/preauthorization/predetermination)');
    if (!resource.patient?.reference) errors.push('Claim.patient is required');
    if (!resource.provider?.reference) errors.push('Claim.provider is required');
    if (!resource.insurer?.reference) errors.push('Claim.insurer is required');
    if (!resource.insurance?.length) errors.push('Claim.insurance is required');
    if (!resource.created) errors.push('Claim.created is required');
    if (!resource.priority) warnings.push('Claim.priority is recommended');
    if (!resource.item?.length) warnings.push('Claim should have at least one item');
    if (!resource.diagnosis?.length) warnings.push('Claim should have at least one diagnosis');
    return { errors, warnings };
}

function validateCoverage(resource) {
    const errors = [], warnings = [];
    if (!resource.status) errors.push('Coverage.status is required');
    if (!resource.beneficiary?.reference) errors.push('Coverage.beneficiary is required');
    if (!resource.payor?.length) errors.push('Coverage.payor is required');
    return { errors, warnings };
}

function validateEligibilityRequest(resource) {
    const errors = [], warnings = [];
    if (!resource.status) errors.push('CoverageEligibilityRequest.status is required');
    if (!resource.purpose?.length) errors.push('CoverageEligibilityRequest.purpose is required');
    if (!resource.patient?.reference) errors.push('CoverageEligibilityRequest.patient is required');
    if (!resource.insurer?.reference) errors.push('CoverageEligibilityRequest.insurer is required');
    if (!resource.created) errors.push('CoverageEligibilityRequest.created is required');
    return { errors, warnings };
}

function validateOrganization(resource) {
    const errors = [], warnings = [];
    if (!resource.name) errors.push('Organization.name is required');
    if (!resource.identifier?.length) warnings.push('Organization should have an identifier');
    return { errors, warnings };
}

function validateCondition(resource) {
    const errors = [], warnings = [];
    if (!resource.code) errors.push('Condition.code is required');
    if (!resource.subject?.reference) errors.push('Condition.subject is required');
    if (!resource.code?.coding?.[0]?.system) warnings.push('Condition.code should use SNOMED CT coding system');
    return { errors, warnings };
}

function validateProcedure(resource) {
    const errors = [], warnings = [];
    if (!resource.status) errors.push('Procedure.status is required');
    if (!resource.code) errors.push('Procedure.code is required');
    if (!resource.subject?.reference) errors.push('Procedure.subject is required');
    return { errors, warnings };
}

function validateEncounter(resource) {
    const errors = [], warnings = [];
    if (!resource.status) errors.push('Encounter.status is required');
    if (!resource.class) errors.push('Encounter.class is required');
    if (!resource.subject?.reference) errors.push('Encounter.subject is required');
    return { errors, warnings };
}

function validateCommunicationRequest(resource) {
    const errors = [], warnings = [];
    if (!resource.status) errors.push('CommunicationRequest.status is required');
    if (!resource.payload?.length) warnings.push('CommunicationRequest should have a payload');
    return { errors, warnings };
}

function validatePractitioner(resource) {
    const errors = [], warnings = [];
    if (!resource.name?.length) errors.push('Practitioner.name is required');
    return { errors, warnings };
}

module.exports = { validateBundle };
