function normalizeString(value) {
  if (value === undefined || value === null) return "";
  return String(value).trim();
}

function normalizeStringArray(value) {
  if (Array.isArray(value)) {
    return value.map((item) => normalizeString(item)).filter(Boolean);
  }
  if (typeof value === "string" && value.trim()) {
    return value
      .split(/\r?\n|,|\||;/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeEligibilityCriteria(value) {
  return normalizeStringArray(value);
}

function nullableNumber(value) {
  if (value === undefined || value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function booleanValue(value) {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return value.toLowerCase() === "true";
  return Boolean(value);
}

function parseFundingAmount(value) {
  if (value === undefined || value === null || value === "") {
    return { min: null, max: null, fixed: null };
  }

  if (typeof value === "number") {
    return { min: null, max: null, fixed: value };
  }

  const text = String(value).trim();
  const nums = text
    .replace(/,/g, "")
    .match(/\d+(?:\.\d+)?/g)
    ?.map((n) => Number(n))
    .filter((n) => Number.isFinite(n));

  if (!nums || !nums.length) {
    return { min: null, max: null, fixed: null };
  }

  if (nums.length >= 2) {
    const ordered = nums.slice(0, 2).sort((a, b) => a - b);
    return { min: ordered[0], max: ordered[1], fixed: null };
  }

  if (/up\s*to/i.test(text) || /max/i.test(text)) {
    return { min: null, max: nums[0], fixed: null };
  }
  if (/from|starting\s*at|minimum|min/i.test(text)) {
    return { min: nums[0], max: null, fixed: null };
  }

  return { min: null, max: null, fixed: nums[0] };
}

function parseDeadlineToDate(value) {
  const text = normalizeString(value);
  if (!text) return null;
  if (/rolling|monthly|annual|multiple cycles|cycle|ongoing/i.test(text)) {
    return null;
  }

  const direct = new Date(text);
  if (!Number.isNaN(direct.getTime())) {
    return direct.toISOString().slice(0, 10);
  }

  const monthYear = text.match(
    /^(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+(\d{4})$/i,
  );
  if (monthYear) {
    const d = new Date(`${monthYear[1]} 01 ${monthYear[2]}`);
    if (!Number.isNaN(d.getTime())) {
      return d.toISOString().slice(0, 10);
    }
  }

  return null;
}

function normalizedGrantInput(body = {}) {
  const amount = parseFundingAmount(
    body.funding_amount ??
      body.fundingAmount ??
      body.funding_amount_fixed ??
      body["Funding Amount"],
  );

  const fundingMin =
    nullableNumber(body.funding_amount_min ?? body.fundingAmountMin) ??
    amount.min;
  const fundingMax =
    nullableNumber(body.funding_amount_max ?? body.fundingAmountMax) ??
    amount.max;
  const fundingFixed =
    nullableNumber(body.funding_amount_fixed ?? body.fundingAmountFixed) ??
    amount.fixed;

  return {
    grant_id: normalizeString(body.grant_id || body.grantId) || null,
    grant_name: normalizeString(
      body.grant_name || body.grantName || body["Grant Title"],
    ),
    organization_type: normalizeString(
      body.organization_type ||
        body.organizationType ||
        body["Organization Type"],
    ),
    eligible_for: normalizeString(
      body.eligible_for || body.eligibleFor || body["Eligible For"],
    ),
    category: normalizeString(body.category || body["Category"]),
    subcategory: normalizeString(body.subcategory || body.subCategory),
    description_short: normalizeString(
      body.description_short ||
        body.short_description ||
        body.shortDescription ||
        body["Short Description"],
    ),
    description_detailed: normalizeString(
      body.description_detailed ||
        body.detailed_description ||
        body.description ||
        body.descriptionDetailed,
    ),
    eligibility_criteria: normalizeEligibilityCriteria(
      body.eligibility || body.eligibility_criteria || body.eligibilityCriteria,
    ),
    keywords_tags: normalizeStringArray(
      body.keywords_tags || body.keywords || body.tags || body["Keywords/Tags"],
    ),
    funding_interests: normalizeStringArray(
      body.funding_interests || body.fundingInterests,
    ),
    location_label: normalizeString(
      body.location_label || body.location || body["Location"],
    ),
    location_country: normalizeString(
      body.location_country || body.locationCountry,
    ),
    location_state: normalizeString(body.location_state || body.locationState),
    location_global: booleanValue(body.location_global),
    funding_amount_min: fundingMin,
    funding_amount_max: fundingMax,
    funding_amount_fixed: fundingFixed,
    currency: normalizeString(body.currency || "USD") || "USD",
    application_start_date:
      normalizeString(
        body.application_start_date || body.applicationStartDate,
      ) || null,
    application_deadline:
      normalizeString(body.application_deadline || body.applicationDeadline) ||
      parseDeadlineToDate(body.deadline || body["Deadline"]),
    source_link:
      normalizeString(
        body.source_link || body.sourceLink || body["Source Link"],
      ) || "https://example.com/grant-source",
    featured: booleanValue(body.featured),
    is_active:
      body.is_active === undefined ? true : booleanValue(body.is_active),
    recommendation_boost:
      nullableNumber(body.recommendation_boost || body.recommendationBoost) ||
      0,
  };
}

async function insertGrant(client, grant) {
  const result = await client.query(
    `INSERT INTO grants (
      grant_id,
      grant_name,
      organization_type,
      eligible_for,
      funding_amount_min,
      funding_amount_max,
      funding_amount_fixed,
      currency,
      category,
      subcategory,
      keywords_tags,
      funding_interests,
      description_short,
      description_detailed,
      eligibility_criteria,
      location_label,
      location_country,
      location_state,
      location_global,
      featured,
      is_active,
      recommendation_boost,
      application_start_date,
      application_deadline,
      source_link
    )
    VALUES (
      COALESCE($1, ('GNT-' || replace(gen_random_uuid()::text, '-', ''))),
      $2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12::jsonb,$13,$14,$15::jsonb,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25
    )
    RETURNING *`,
    [
      grant.grant_id,
      grant.grant_name,
      grant.organization_type || null,
      grant.eligible_for || null,
      grant.funding_amount_min,
      grant.funding_amount_max,
      grant.funding_amount_fixed,
      grant.currency || "USD",
      grant.category,
      grant.subcategory || null,
      JSON.stringify(grant.keywords_tags || []),
      JSON.stringify(grant.funding_interests || []),
      grant.description_short || null,
      grant.description_detailed || null,
      JSON.stringify(grant.eligibility_criteria || []),
      grant.location_label || null,
      grant.location_country || null,
      grant.location_state || null,
      booleanValue(grant.location_global),
      booleanValue(grant.featured),
      booleanValue(grant.is_active),
      grant.recommendation_boost || 0,
      grant.application_start_date || null,
      grant.application_deadline || null,
      grant.source_link,
    ],
  );
  return result.rows[0];
}

function tokenize(value) {
  return normalizeString(value)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

function includesLoose(text, target) {
  const t = normalizeString(text).toLowerCase();
  const s = normalizeString(target).toLowerCase();
  if (!t || !s) return false;
  return t.includes(s) || s.includes(t);
}

function overlapCount(leftArr, rightArr) {
  const left = new Set(
    (leftArr || []).map((v) => normalizeString(v).toLowerCase()),
  );
  const right = new Set(
    (rightArr || []).map((v) => normalizeString(v).toLowerCase()),
  );
  let count = 0;
  left.forEach((item) => {
    if (!item) return;
    if (right.has(item)) count += 1;
  });
  return count;
}

function scoreGrant(grant, profile) {
  let score = 0;
  const reasons = [];

  const orgWeight = 15;
  const categoryWeight = 15;
  const locationWeight = 15;
  const eligibilityWeight = 15;
  const interestsWeight = 10;
  const keywordsWeight = 10;
  const amountWeight = 10;
  const deadlineWeight = 10;

  if (
    profile.organization_type &&
    (includesLoose(grant.organization_type, profile.organization_type) ||
      includesLoose(grant.eligible_for, profile.organization_type))
  ) {
    score += orgWeight;
    reasons.push("organization type");
  }

  if (
    profile.category &&
    (includesLoose(grant.category, profile.category) ||
      includesLoose(grant.subcategory, profile.category))
  ) {
    score += categoryWeight;
    reasons.push("category/industry");
  }

  if (profile.location) {
    const locationHit =
      booleanValue(grant.location_global) ||
      includesLoose(grant.location_label, profile.location) ||
      includesLoose(grant.location_country, profile.location) ||
      includesLoose(grant.location_state, profile.location);
    if (locationHit) {
      score += locationWeight;
      reasons.push("location");
    }
  }

  const profileEligibilityTokens = tokenize(profile.eligibility || "");
  const grantEligibilityTokens = tokenize(
    (grant.eligibility_criteria || []).join(" "),
  );
  if (profileEligibilityTokens.length && grantEligibilityTokens.length) {
    const shared = profileEligibilityTokens.filter((t) =>
      grantEligibilityTokens.includes(t),
    ).length;
    if (shared > 0) {
      score += Math.round(eligibilityWeight * Math.min(shared / 4, 1));
      reasons.push("eligibility");
    }
  }

  const interestsOverlap = overlapCount(
    normalizeStringArray(profile.funding_interests),
    grant.funding_interests || [],
  );
  if (interestsOverlap > 0) {
    score += Math.min(interestsWeight, interestsOverlap * 5);
    reasons.push("funding interests");
  }

  const keywordsOverlap = overlapCount(
    normalizeStringArray(profile.keywords_tags || profile.keywords),
    grant.keywords_tags || [],
  );
  if (keywordsOverlap > 0) {
    score += Math.min(keywordsWeight, keywordsOverlap * 3);
    reasons.push("keywords/tags");
  }

  const askAmount = nullableNumber(profile.funding_amount);
  if (askAmount !== null) {
    const min = nullableNumber(grant.funding_amount_min);
    const max = nullableNumber(grant.funding_amount_max);
    const fixed = nullableNumber(grant.funding_amount_fixed);

    let amountHit = false;
    if (fixed !== null) amountHit = askAmount <= fixed * 1.1;
    else if (min !== null && max !== null)
      amountHit = askAmount >= min && askAmount <= max;
    else if (min !== null) amountHit = askAmount >= min;
    else if (max !== null) amountHit = askAmount <= max;
    if (amountHit) {
      score += amountWeight;
      reasons.push("funding amount");
    }
  }

  if (grant.application_deadline) {
    const now = new Date();
    const deadline = new Date(grant.application_deadline);
    if (!Number.isNaN(deadline.getTime())) {
      const daysLeft = Math.ceil((deadline - now) / 86400000);
      if (daysLeft >= 0 && daysLeft <= 90) {
        const pts = Math.max(
          1,
          Math.round(deadlineWeight * ((90 - daysLeft) / 90)),
        );
        score += pts;
        reasons.push("deadline relevance");
      }
    }
  }

  score += nullableNumber(grant.recommendation_boost) || 0;
  score = Math.max(0, Math.min(100, Math.round(score)));
  return { score, reasons };
}

module.exports = {
  normalizeString,
  normalizeStringArray,
  normalizeEligibilityCriteria,
  nullableNumber,
  booleanValue,
  parseFundingAmount,
  parseDeadlineToDate,
  normalizedGrantInput,
  insertGrant,
  tokenize,
  includesLoose,
  overlapCount,
  scoreGrant,
};
