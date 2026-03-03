/**
 * HL7 v2.x Message Parser
 * Parses HL7 v2.x messages (ADT, ORM, etc.) into intermediate records
 */

function parseHL7(content) {
    const messages = content.split(/\nMSH\|/).filter(Boolean);
    const records = [];

    for (let msg of messages) {
        if (!msg.startsWith('MSH|')) msg = 'MSH|' + msg;
        const segments = msg.split('\n').filter(s => s.trim().length > 0);
        const parsed = {};

        for (const segment of segments) {
            const fields = segment.split('|');
            const segmentType = fields[0];

            switch (segmentType) {
                case 'MSH':
                    parsed.messageType = fields[8] || '';
                    parsed.sendingFacility = fields[3] || '';
                    parsed.timestamp = fields[6] || '';
                    break;

                case 'PID':
                    parsed.patientId = fields[3] || '';
                    parsed.fullName = (fields[5] || '').replace('^', ' ');
                    parsed.dob = formatHL7Date(fields[7]);
                    parsed.gender = fields[8] === 'M' ? 'M' : fields[8] === 'F' ? 'F' : 'O';
                    parsed.address = fields[11] || '';
                    parsed.phone = fields[13] || '';
                    break;

                case 'PV1':
                    parsed.encounterType = fields[2] === 'I' ? 'IPD' : 'OPD';
                    parsed.doctorName = (fields[7] || '').replace('^', ' ');
                    parsed.admissionDate = formatHL7Date(fields[44]);
                    parsed.department = fields[3] || '';
                    break;

                case 'DG1':
                    parsed.diagnosis = fields[3] || '';
                    parsed.diagnosisText = fields[4] || '';
                    break;

                case 'IN1':
                    parsed.insuranceId = fields[2] || '';
                    parsed.insuranceCompany = fields[4] || '';
                    parsed.policyNo = fields[36] || fields[2] || '';
                    parsed.memberId = fields[3] || '';
                    break;

                case 'PR1':
                    parsed.procedureCode = fields[3] || '';
                    parsed.procedureText = fields[4] || '';
                    break;

                case 'FT1':
                    parsed.billAmount = fields[11] || '';
                    break;

                case 'OBR':
                    parsed.orderCode = fields[4] || '';
                    parsed.orderName = (fields[4] || '').split('^')[1] || fields[4] || '';
                    break;

                case 'OBX':
                    parsed.observationValue = fields[5] || '';
                    parsed.observationUnit = fields[6] || '';
                    break;
            }
        }

        // Determine record type
        if (parsed.insuranceId || parsed.policyNo) {
            records.push({ type: 'coverage_eligibility', ...parsed });
        }
        if (parsed.billAmount || parsed.procedureCode) {
            records.push({ type: 'claim', ...parsed });
        }
        if (!parsed.insuranceId && !parsed.billAmount) {
            records.push({ type: 'encounter', ...parsed });
        }
    }

    return records;
}

function formatHL7Date(dateStr) {
    if (!dateStr || dateStr.length < 8) return undefined;
    return `${dateStr.substr(0, 4)}-${dateStr.substr(4, 2)}-${dateStr.substr(6, 2)}`;
}

/**
 * Generate sample HL7 v2.x message for testing/demo
 */
function generateSampleHL7() {
    return `MSH|^~\\&|HMIS|SampleHospital|NHCX|NHA|20250310120000||ADT^A01|MSG001|P|2.5
PID|1||P001||Sharma^Rahul||19900512|M|||123 Main St Delhi||9876543210
PV1|1|I|Cardiology|||||||||||||||E001|||||||||||||||||||||20250310
DG1|1||I25.1^Ischemic Heart Disease^ICD10|||A
IN1|1|INS-2023-006917|9522776933|National Insurance Co|||||||||||||||||||||||||||106004502410000437
PR1|1||415070008^Coronary Angiography^SCT|Coronary Angiography|20250311
FT1|1|||20250310|20250310|25000|||||25000

MSH|^~\\&|HMIS|SampleHospital|NHCX|NHA|20250315120000||ADT^A01|MSG002|P|2.5
PID|1||P002||Patel^Priya||19851103|F|||456 Elm St Mumbai||9123456789
PV1|1|I|Gynecology|||||||||||||||E002|||||||||||||||||||||20250312
DG1|1||O80^Normal Delivery^ICD10|||A
IN1|1|INS-2023-440936|45324622|HDFC ERGO|||||||||||||||||||||||||||121200/34/25/04/00000001
PR1|1||48782003^Normal Vaginal Delivery^SCT|Normal Delivery|20250313
FT1|1|||20250312|20250315|28500|||||28500`;
}

module.exports = { parseHL7, generateSampleHL7 };
