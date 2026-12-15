'use strict';

/**
 * Assessment fields a customer answers in an application. All values are stored as numbers so
 * that scoring rules (bands) can compare them. Labels are what customers and reviewers see.
 */
const FIELDS = {
  education_level: {
    label: 'Highest education',
    type: 'select',
    options: [
      [0, 'Below Matric'], [1, 'Matric / O-Level'], [2, 'Intermediate / A-Level'],
      [3, "Bachelor's degree"], [4, "Master's degree"], [5, 'PhD / Doctorate'],
    ],
  },
  experience_years: { label: 'Relevant work experience (years)', type: 'number', min: 0, max: 50, step: 1 },
  language_score: { label: 'English test overall band (IELTS or equivalent, 0 if none)', type: 'number', min: 0, max: 9, step: 0.5 },
  age: { label: 'Age (years)', type: 'number', min: 16, max: 80, step: 1 },
  funds_pkr_lakh: { label: 'Available funds (PKR, in lakh)', type: 'number', min: 0, max: 100000, step: 1 },
  job_offer: { label: 'Job offer from an employer in the destination', type: 'select', options: [[0, 'No'], [1, 'Yes']] },
  admission_letter: { label: 'Admission/offer letter from a recognised institution', type: 'select', options: [[0, 'No'], [1, 'Yes']] },
  family_sponsor: {
    label: 'Closest family member who is a citizen/resident of the destination',
    type: 'select',
    options: [[0, 'None'], [1, 'Sibling or other relative'], [2, 'Parent'], [3, 'Spouse / partner']],
  },
  investment_pkr_lakh: { label: 'Amount available to invest in a business (PKR, in lakh)', type: 'number', min: 0, max: 1000000, step: 1 },
};

/** Which fields each migration category asks for. */
const CATEGORY_FIELDS = {
  skilled: ['education_level', 'experience_years', 'language_score', 'age', 'job_offer', 'funds_pkr_lakh'],
  study: ['education_level', 'language_score', 'admission_letter', 'funds_pkr_lakh', 'age'],
  family: ['family_sponsor', 'language_score', 'funds_pkr_lakh', 'age'],
  business: ['investment_pkr_lakh', 'experience_years', 'funds_pkr_lakh', 'education_level', 'language_score'],
};

/**
 * Validate and normalise submitted answers for a category.
 * Returns { values, errors } where values holds numbers and errors maps field -> message.
 * Blank answers are allowed while drafting; `requireAll` enforces completeness before payment.
 */
function validateAnswers(categoryCode, input, { requireAll = false } = {}) {
  const fieldNames = CATEGORY_FIELDS[categoryCode];
  if (!fieldNames) return { values: {}, errors: { _category: 'Unknown category' } };
  const values = {};
  const errors = {};
  for (const name of fieldNames) {
    const def = FIELDS[name];
    const raw = input?.[name];
    if (raw === undefined || raw === null || String(raw).trim() === '') {
      if (requireAll) errors[name] = `${def.label} is required`;
      continue;
    }
    const num = Number(raw);
    if (!Number.isFinite(num)) { errors[name] = `${def.label} must be a number`; continue; }
    if (def.type === 'select') {
      if (!def.options.some(([v]) => v === num)) { errors[name] = `${def.label} has an invalid choice`; continue; }
    } else {
      if (num < def.min || num > def.max) { errors[name] = `${def.label} must be between ${def.min} and ${def.max}`; continue; }
      if (def.step && Math.abs(Math.round(num / def.step) * def.step - num) > 1e-9) {
        errors[name] = `${def.label} must be in steps of ${def.step}`; continue;
      }
    }
    values[name] = num;
  }
  return { values, errors };
}

function displayValue(field, value) {
  const def = FIELDS[field];
  if (value === undefined || value === null) return 'Not provided';
  if (def?.type === 'select') {
    const opt = def.options.find(([v]) => v === Number(value));
    return opt ? opt[1] : String(value);
  }
  return String(value);
}

module.exports = { FIELDS, CATEGORY_FIELDS, validateAnswers, displayValue };
