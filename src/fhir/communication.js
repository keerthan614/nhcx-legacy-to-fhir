/**
 * FHIR R4 CommunicationRequest Resource Builder
 */
const { v4: uuidv4 } = require('uuid');

function buildCommunicationRequest(data) {
    const id = data.id || uuidv4();

    return {
        resourceType: 'CommunicationRequest',
        id: id,
        meta: {
            profile: ['https://nrces.in/ndhm/fhir/r4/StructureDefinition/CommunicationRequest']
        },
        identifier: [{
            system: 'https://hospital.example.org/communications',
            value: data.communicationId || id
        }],
        status: data.status || 'active',
        category: [{
            coding: [{
                system: 'http://terminology.hl7.org/CodeSystem/communication-category',
                code: 'notification',
                display: 'Notification'
            }]
        }],
        subject: {
            reference: data.patientRef || `Patient/${data.patientId}`
        },
        payload: data.payload ? [{
            contentString: data.payload
        }] : [{
            contentString: data.message || 'Claim related communication'
        }],
        requester: {
            reference: data.requesterRef || 'Organization/provider-org'
        },
        recipient: [{
            reference: data.recipientRef || 'Organization/insurer-org'
        }]
    };
}

module.exports = { buildCommunicationRequest };
