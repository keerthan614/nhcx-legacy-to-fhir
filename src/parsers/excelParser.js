/**
 * Excel/CSV Parser
 * Parses .xlsx and .csv files into normalized intermediate records
 * Handles all sample formats (Sample 1, 2, 3)
 */
const XLSX = require('xlsx');
const path = require('path');

/**
 * Parse an Excel or CSV file and return normalized records
 * @param {string} filePath - Path to the file
 * @returns {{ sheets: Object[], format: string, records: Object[] }}
 */
function parseExcel(filePath) {
    const workbook = XLSX.readFile(filePath);
    const result = { sheets: {}, format: 'unknown', allRecords: [] };

    for (const sheetName of workbook.SheetNames) {
        const sheet = workbook.Sheets[sheetName];
        const records = XLSX.utils.sheet_to_json(sheet, { defval: null });
        result.sheets[sheetName] = records;
    }

    // Auto-detect format based on sheet names and headers
    result.format = detectFormat(result.sheets);
    result.allRecords = normalizeRecords(result.sheets, result.format);

    return result;
}

/**
 * Parse CSV content from a buffer
 */
function parseCSV(buffer) {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const records = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: null });
    return {
        sheets: { [sheetName]: records },
        format: 'csv',
        allRecords: records
    };
}

/**
 * Detect the format/type of data based on headers
 */
function detectFormat(sheets) {
    const sheetNames = Object.keys(sheets);

    // Sample 1: Single sheet with Claims_Data
    if (sheetNames.includes('Claims_Data')) return 'sample1_claims';

    // Sample 3: Multiple operational sheets
    if (sheetNames.includes('OP Registration') || sheetNames.includes('Investigation OP'))
        return 'sample3_hmis';

    // Sample 2: Check for individual clinical files
    const firstSheet = sheets[sheetNames[0]] || [];
    if (firstSheet.length > 0) {
        const headers = Object.keys(firstSheet[0]);
        if (headers.includes('UHID') && headers.includes('Policy No')) return 'sample2_insurance';
        if (headers.includes('UHID') && headers.includes('Firstname')) return 'sample2_demographics';
        if (headers.includes('UHID') && headers.includes('EpisodeType')) return 'sample2_episodes';
        if (headers.includes('UHID') && headers.includes('BillGroupName')) return 'sample2_services';
        if (headers.includes('UHID') && headers.includes('PrimaryDiagnosis')) return 'sample2_discharge';
        if (headers.includes('Claim no') || headers.includes('Claim No')) return 'sample1_claims';
    }

    return 'generic';
}

/**
 * Normalize records from different formats into a common intermediate schema
 */
function normalizeRecords(sheets, format) {
    const records = [];

    switch (format) {
        case 'sample1_claims': {
            const data = sheets['Claims_Data'] || sheets[Object.keys(sheets)[0]] || [];
            for (const row of data) {
                records.push({
                    type: 'claim',
                    claimId: row['Claim no'] || row['Claim No'],
                    procedureDesc: row['Procedure desc'],
                    surgeryType: row['Surgery type'],
                    surgeryProcedure: row['Surgery Procedure'],
                    eyeOperated: row['Eye operated'],
                    otMaterials: row['OT Materials Used'],
                    diagnosis: row['Diagnosis'],
                    preOpDiagnosis: row['Pre-op diagnosis'],
                    postOpDiagnosis: row['Post-op diagnosis'],
                    primaryCondition: row['Primary condition'],
                    billAmount: row['Bill Amount'],
                    claimApprovedAmount: row['Claim Approved amount'],
                    settledAmount: row['Settled amount'],
                    insuranceId: row['insurance_id'],
                    patientId: row['patient_id']
                });
            }
            break;
        }

        case 'sample2_insurance': {
            const data = sheets[Object.keys(sheets)[0]] || [];
            for (const row of data) {
                records.push({
                    type: 'coverage_eligibility',
                    uhid: row['UHID'],
                    episodeNo: row['Episode No'],
                    policyHolder: row['Policy Holder Name'],
                    fullName: row['Policy Holder Name'],
                    policyNo: row['Policy No'],
                    policyType: row['Policy Type'],
                    insuranceCompany: row['Insurance company'],
                    tpaName: row['TPA Name'],
                    claimNo: row['Claim No'],
                    provisionalDiagnosis: row['Provisional Diagnosis'],
                    finalDiagnosis: row['Final Diagnosis'],
                    insuranceAmount: row['Insurance amount'],
                    claimAmount: row['Claim amount']
                });
            }
            break;
        }

        case 'sample2_demographics': {
            const data = sheets[Object.keys(sheets)[0]] || [];
            for (const row of data) {
                records.push({
                    type: 'patient',
                    uhid: row['UHID'],
                    firstName: row['Firstname'],
                    middleName: row['MiddleName'],
                    lastName: row['LastName'],
                    gender: row['Gender'],
                    dob: row['DateOfBirth'],
                    mobile: row['MobileNo'],
                    email: row['EMail'],
                    address: row['LAddress_Line1'],
                    area: row['LArea'],
                    state: row['LState'],
                    maritalStatus: row['MaritalStatus']
                });
            }
            break;
        }

        case 'sample2_episodes': {
            const data = sheets[Object.keys(sheets)[0]] || [];
            for (const row of data) {
                records.push({
                    type: 'encounter',
                    uhid: row['UHID'],
                    episodeNo: row['EpisodeNo'],
                    encounterType: row['EpisodeType'],
                    fullName: row['Patient Name'],
                    doctorName: row['DoctorName'],
                    specialization: row['Specialisation'],
                    admitDate: row['AdmitDate'],
                    dischargeDate: row['DischargeDate']
                });
            }
            break;
        }

        case 'sample2_services': {
            const data = sheets[Object.keys(sheets)[0]] || [];
            for (const row of data) {
                records.push({
                    type: 'service_item',
                    uhid: row['UHID'],
                    episodeNo: row['EpisodeNo'],
                    fullName: row['Patient Name'],
                    doctorName: row['DoctorName'],
                    billNo: row['BillNo'],
                    serviceHead: row['ServiceHeadName'],
                    serviceName: row['ServiceItemName'],
                    quantity: row['Quantity'],
                    price: row['ServiceItemPrice'],
                    taxAmount: row['TaxAmount']
                });
            }
            break;
        }

        case 'sample2_discharge': {
            const data = sheets[Object.keys(sheets)[0]] || [];
            for (const row of data) {
                records.push({
                    type: 'claim',
                    uhid: row['UHID'],
                    episodeNo: row['EpisodeNo'],
                    fullName: row['PatientName'],
                    encounterType: row['EpisodeType'],
                    admitDate: row['AdmitDate'],
                    dischargeDate: row['DischargeDate'],
                    diagnosis: row['PrimaryDiagnosis'],
                    diagnosis2: row['SecondaryDiagnosis'],
                    procedureText: row['KeyInvestigations_Procedures'],
                    doctorName: row['DischargeDoctor']
                });
            }
            break;
        }

        case 'sample3_hmis': {
            // OP Registration sheet
            if (sheets['OP Registration']) {
                for (const row of sheets['OP Registration']) {
                    records.push({
                        type: 'encounter',
                        uhid: row['Newregno'],
                        encounterType: 'OPD',
                        chiefComplaint: row['Presenting Complaints'],
                        diagnosis: row['Comorbidities'] || row['Presenting Complaints']
                    });
                }
            }
            // Admission Details
            if (sheets['Admission Details']) {
                for (const row of sheets['Admission Details']) {
                    records.push({
                        type: 'encounter',
                        uhid: row['newregno'],
                        encounterType: 'IPD',
                        admitDate: row['AdmitDateTime'],
                        dischargeDate: row['DischargeDateTime'],
                        ipid: row['ipid']
                    });
                }
            }
            break;
        }

        default: {
            // Generic: treat first sheet rows as records
            const data = sheets[Object.keys(sheets)[0]] || [];
            for (const row of data) {
                records.push({ type: 'generic', ...row });
            }
        }
    }

    return records;
}

module.exports = { parseExcel, parseCSV, detectFormat };
