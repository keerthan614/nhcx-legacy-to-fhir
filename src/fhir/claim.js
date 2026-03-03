/**
 * FHIR R4 Claim Resource Builder
 * Conforms to: https://nrces.in/ndhm/fhir/r4/StructureDefinition/Claim
 */
const { v4: uuidv4 } = require('uuid');
const snomedMapper = require('../mappings/snomedMapper');

function buildClaim(data) {
    const id = data.id || uuidv4();

    const claim = {
        resourceType: 'Claim',
        id: id,
        meta: {
            profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/Claim']
        },
        identifier: [{
            system: 'https://hospital.example.org/claims',
            value: data.claimId || data.claimNo || id
        }],
        status: 'active',
        type: {
            coding: [{
                system: 'http://terminology.hl7.org/CodeSystem/claim-type',
                code: 'institutional',
                display: 'Institutional'
            }]
        },
        use: data.use || 'claim',
        patient: {
            reference: data.patientRef || `Patient/${data.patientId}`
        },
        created: data.created || new Date().toISOString(),
        insurer: {
            reference: data.insurerRef || 'Organization/insurer-org'
        },
        provider: {
            reference: data.providerRef || 'Organization/provider-org'
        },
        priority: {
            coding: [{
                system: 'http://terminology.hl7.org/CodeSystem/processpriority',
                code: 'normal'
            }]
        },
        insurance: [{
            sequence: 1,
            focal: true,
            coverage: {
                reference: data.coverageRef || `Coverage/${data.coverageId || 'coverage-1'}`
            }
        }]
    };

    // Diagnosis
    if (data.diagnosis || data.diagnosisText) {
        const diagTexts = [
            data.diagnosis, data.preOpDiagnosis, data.postOpDiagnosis, data.primaryCondition
        ].filter(Boolean);

        claim.diagnosis = diagTexts.map((diag, idx) => {
            const snomed = snomedMapper.mapDiagnosis(diag);
            return {
                sequence: idx + 1,
                diagnosisCodeableConcept: {
                    coding: [{
                        system: snomed.system,
                        code: snomed.code,
                        display: snomed.display
                    }],
                    text: diag
                },
                type: [{
                    coding: [{
                        system: 'http://terminology.hl7.org/CodeSystem/ex-diagnosistype',
                        code: idx === 0 ? 'admitting' : 'clinical'
                    }]
                }]
            };
        });
    }

    // Procedure
    if (data.procedureText || data.surgeryProcedure) {
        const procText = data.surgeryProcedure || data.procedureText;
        const snomed = snomedMapper.mapProcedure(procText);
        claim.procedure = [{
            sequence: 1,
            procedureCodeableConcept: {
                coding: [{
                    system: snomed.system,
                    code: snomed.code,
                    display: snomed.display
                }],
                text: procText
            }
        }];
    }

    // Items (billing line items)
    claim.item = [];

    if (data.billAmount || data.totalAmount) {
        claim.item.push({
            sequence: 1,
            productOrService: {
                coding: [{
                    system: 'https://irdai.gov.in/package-code',
                    code: data.surgeryType || 'MEDICAL',
                    display: data.surgeryProcedure || data.procedureText || 'Medical Service'
                }],
                text: data.surgeryProcedure || data.procedureText || 'Medical Service'
            },
            unitPrice: {
                value: parseFloat(data.billAmount || data.totalAmount || 0),
                currency: 'INR'
            },
            net: {
                value: parseFloat(data.billAmount || data.totalAmount || 0),
                currency: 'INR'
            }
        });
    }

    // Add individual service items if available
    if (data.serviceItems && Array.isArray(data.serviceItems)) {
        data.serviceItems.forEach((item, idx) => {
            claim.item.push({
                sequence: claim.item.length + 1,
                productOrService: {
                    text: item.name || item.itemName || 'Service'
                },
                quantity: {
                    value: item.quantity || 1
                },
                unitPrice: {
                    value: parseFloat(item.price || item.amount || 0),
                    currency: 'INR'
                },
                net: {
                    value: parseFloat(item.total || item.amount || item.price || 0),
                    currency: 'INR'
                }
            });
        });
    }

    // Total
    if (data.billAmount || data.totalAmount) {
        claim.total = {
            value: parseFloat(data.billAmount || data.totalAmount || 0),
            currency: 'INR'
        };
    }

    // Supporting info (materials, implants)
    if (data.otMaterials && data.otMaterials !== 'Not Specified') {
        claim.supportingInfo = [{
            sequence: 1,
            category: {
                coding: [{
                    system: 'http://terminology.hl7.org/CodeSystem/claiminformationcategory',
                    code: 'prosthesis',
                    display: 'Prosthesis'
                }]
            },
            valueString: data.otMaterials
        }];
    }

    return claim;
}

module.exports = { buildClaim };
