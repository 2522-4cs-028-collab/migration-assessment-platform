'use strict';
/**
 * Reference catalogue: countries, categories, and ILLUSTRATIVE sample scoring rules (decision D-015).
 * These rules are NOT official immigration criteria. Every pathway is stored as "unverified" and
 * links to the country's official immigration portal so a Business Owner can verify and edit it.
 */

const CATEGORIES = [
  ['skilled', 'Skilled work'],
  ['study', 'Study'],
  ['family', 'Family / Spouse'],
  ['business', 'Business / Investment'],
];

const COUNTRIES = [
  ['CA', 'Canada', 'https://www.canada.ca/en/immigration-refugees-citizenship.html'],
  ['AU', 'Australia', 'https://immi.homeaffairs.gov.au/'],
  ['GB', 'United Kingdom', 'https://www.gov.uk/browse/visas-immigration'],
  ['DE', 'Germany', 'https://www.make-it-in-germany.com/en/'],
  ['NZ', 'New Zealand', 'https://www.immigration.govt.nz/'],
  ['US', 'United States', 'https://travel.state.gov/content/travel/en/us-visas.html'],
  ['IT', 'Italy', 'https://vistoperitalia.esteri.it/'],
];

/** Base criteria per category: [field, label, bands]. */
const TEMPLATES = {
  skilled: [
    ['education_level', 'Education level', [{ min: 5, points: 25 }, { min: 4, points: 22 }, { min: 3, points: 18 }, { min: 2, points: 8 }]],
    ['experience_years', 'Work experience', [{ min: 8, points: 20 }, { min: 5, points: 15 }, { min: 3, points: 10 }, { min: 1, points: 5 }]],
    ['language_score', 'English proficiency', [{ min: 8, points: 25 }, { min: 7, points: 20 }, { min: 6, points: 12 }, { min: 5, points: 5 }]],
    ['age', 'Age', [{ min: 18, max: 29, points: 20 }, { min: 30, max: 34, points: 15 }, { min: 35, max: 39, points: 10 }, { min: 40, max: 44, points: 5 }]],
    ['job_offer', 'Job offer', [{ min: 1, points: 15 }]],
    ['funds_pkr_lakh', 'Settlement funds', [{ min: 30, points: 10 }, { min: 15, points: 6 }, { min: 5, points: 3 }]],
  ],
  study: [
    ['education_level', 'Prior education', [{ min: 4, points: 20 }, { min: 3, points: 18 }, { min: 2, points: 15 }, { min: 1, points: 5 }]],
    ['language_score', 'English proficiency', [{ min: 7, points: 25 }, { min: 6.5, points: 20 }, { min: 6, points: 15 }, { min: 5.5, points: 8 }]],
    ['admission_letter', 'Admission letter', [{ min: 1, points: 30 }]],
    ['funds_pkr_lakh', 'Proof of funds', [{ min: 60, points: 25 }, { min: 40, points: 18 }, { min: 25, points: 10 }, { min: 10, points: 4 }]],
    ['age', 'Age', [{ min: 16, max: 30, points: 10 }, { min: 31, max: 40, points: 5 }]],
  ],
  family: [
    ['family_sponsor', 'Family sponsor', [{ min: 3, points: 50 }, { min: 2, points: 30 }, { min: 1, points: 10 }]],
    ['language_score', 'English proficiency', [{ min: 6, points: 15 }, { min: 4, points: 10 }]],
    ['funds_pkr_lakh', 'Financial support', [{ min: 20, points: 20 }, { min: 10, points: 12 }, { min: 3, points: 5 }]],
    ['age', 'Age', [{ min: 18, max: 60, points: 15 }, { min: 61, points: 8 }]],
  ],
  business: [
    ['investment_pkr_lakh', 'Investment amount', [{ min: 5000, points: 40 }, { min: 2000, points: 30 }, { min: 1000, points: 20 }, { min: 300, points: 10 }]],
    ['experience_years', 'Business/management experience', [{ min: 10, points: 20 }, { min: 5, points: 14 }, { min: 2, points: 7 }]],
    ['funds_pkr_lakh', 'Personal funds', [{ min: 100, points: 15 }, { min: 50, points: 10 }, { min: 20, points: 5 }]],
    ['education_level', 'Education level', [{ min: 3, points: 10 }, { min: 2, points: 5 }]],
    ['language_score', 'English proficiency', [{ min: 6, points: 15 }, { min: 5, points: 8 }]],
  ],
};

/** Illustrative per-country variation: threshold % and weight overrides per category. */
const VARIATIONS = {
  CA: { skilled: [55, { language_score: 1.5 }], study: [55, {}], family: [50, {}], business: [60, { investment_pkr_lakh: 1.2 }] },
  AU: { skilled: [60, { age: 1.5 }], study: [55, { language_score: 1.2 }], family: [50, {}], business: [65, { investment_pkr_lakh: 1.5 }] },
  GB: { skilled: [60, { job_offer: 2 }], study: [55, { language_score: 1.5 }], family: [55, { language_score: 1.5 }], business: [65, {}] },
  DE: { skilled: [50, { language_score: 0.5, education_level: 1.5 }], study: [50, { funds_pkr_lakh: 1.5, language_score: 0.7 }], family: [50, {}], business: [60, {}] },
  NZ: { skilled: [55, { experience_years: 1.5 }], study: [55, {}], family: [50, {}], business: [60, { experience_years: 1.3 }] },
  US: { skilled: [65, { job_offer: 3, education_level: 1.5 }], study: [60, { funds_pkr_lakh: 1.5 }], family: [55, { family_sponsor: 1.5 }], business: [70, { investment_pkr_lakh: 2 }] },
  IT: { skilled: [55, { job_offer: 3, funds_pkr_lakh: 1.5 }], study: [50, { funds_pkr_lakh: 1.2, language_score: 0.7 }], family: [50, {}], business: [60, {}] },
};

const DEFAULT_FEE_PKR = 15000;

function seedCatalog(db) {
  const has = db.prepare('SELECT COUNT(*) AS n FROM countries').get().n;
  if (has > 0) return false;
  const insCat = db.prepare('INSERT INTO categories (code, name) VALUES (?, ?)');
  const insCountry = db.prepare('INSERT INTO countries (code, name) VALUES (?, ?)');
  const insPath = db.prepare(`INSERT INTO pathways (country_id, category_id, name, threshold_pct, source_url, source_note, verification_status)
                              VALUES (?, ?, ?, ?, ?, ?, 'unverified')`);
  const insCrit = db.prepare('INSERT INTO criteria (pathway_id, field, label, bands, weight, sort_order) VALUES (?,?,?,?,?,?)');
  db.exec('BEGIN');
  try {
    const catIds = {};
    for (const [code, name] of CATEGORIES) catIds[code] = Number(insCat.run(code, name).lastInsertRowid);
    for (const [ccode, cname, url] of COUNTRIES) {
      const countryId = Number(insCountry.run(ccode, cname).lastInsertRowid);
      for (const [catCode, catName] of CATEGORIES) {
        const [threshold, weights] = VARIATIONS[ccode][catCode];
        const pathwayId = Number(insPath.run(
          countryId, catIds[catCode], `${cname} – ${catName} (sample rules)`, threshold, url,
          'Illustrative sample criteria for demonstration. Not official immigration criteria; verify against the official source before use.',
        ).lastInsertRowid);
        TEMPLATES[catCode].forEach(([field, label, bands], i) => {
          insCrit.run(pathwayId, field, label, JSON.stringify(bands), weights[field] ?? 1, i);
        });
      }
    }
    db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').run('fee_pkr', String(DEFAULT_FEE_PKR));
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  return true;
}

module.exports = { seedCatalog, CATEGORIES, COUNTRIES, DEFAULT_FEE_PKR };
