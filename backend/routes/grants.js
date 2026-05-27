const express = require("express");
const db = require("../db");
const grantHelpers = require("./grants/helpers");
const router = express.Router();

// List grants with optional filtering
router.get("/", async (req, res) => {
  const {
    q,
    category,
    subcategory,
    country,
    global,
    limit,
    closingSoon,
    active,
    featured,
    organizationType,
  } = req.query;
  try {
    let base = "SELECT * FROM grants";
    const conditions = [];
    const params = [];
    if (q) {
      params.push(`%${q}%`);
      conditions.push(
        `(
          grant_name ILIKE $${params.length}
          OR category ILIKE $${params.length}
          OR subcategory ILIKE $${params.length}
          OR description_short ILIKE $${params.length}
          OR description_detailed ILIKE $${params.length}
          OR organization_type ILIKE $${params.length}
          OR eligible_for ILIKE $${params.length}
          OR location_label ILIKE $${params.length}
        )`,
      );
    }
    if (category) {
      params.push(category);
      conditions.push(`category = $${params.length}`);
    }
    if (subcategory) {
      params.push(subcategory);
      conditions.push(`subcategory = $${params.length}`);
    }
    if (country) {
      params.push(country);
      conditions.push(`location_country = $${params.length}`);
    }
    if (organizationType) {
      params.push(organizationType);
      conditions.push(`organization_type = $${params.length}`);
    }
    if (global === "true") {
      conditions.push("location_global = TRUE");
    }
    if (active === "true") {
      conditions.push("is_active = TRUE");
    } else if (active === "false") {
      conditions.push("is_active = FALSE");
    }
    if (featured === "true") {
      conditions.push("featured = TRUE");
    }
    if (closingSoon === "true") {
      conditions.push(
        "application_deadline IS NOT NULL AND application_deadline >= NOW()::date",
      );
    }
    if (conditions.length) base += " WHERE " + conditions.join(" AND ");

    // Get total count for pagination
    const countQuery = `SELECT COUNT(*) FROM grants ${conditions.length ? "WHERE " + conditions.join(" AND ") : ""}`;
    const countResult = await db.query(countQuery, params);
    const totalCount = parseInt(countResult.rows[0].count, 10);

    if (closingSoon === "true") base += " ORDER BY application_deadline ASC";
    else base += " ORDER BY featured DESC, is_active DESC, id DESC";

    const lim = Math.min(Number(limit) || 12, 500); // 12 per page is ideal for grids
    const p = Math.max(Number(req.query.page) || 1, 1);
    const offset = (p - 1) * lim;

    base += ` LIMIT ${lim} OFFSET ${offset}`;

    const result = await db.query(base, params);
    res.json({ grants: result.rows, total: totalCount, page: p, limit: lim });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "server_error" });
  }
});

// Aggregate stats for the Find page uses the cache table for blazing speed
router.get("/stats", async (_req, res) => {
  try {
    const cacheRes = await db.query(
      "SELECT * FROM grant_stats_cache WHERE id = 1",
    );
    // If the cache somehow doesn't exist yet, we fall back or initialize here
    if (cacheRes.rows.length === 0) {
      return res.json({
        total_grants: 0,
        median_award: 0,
        updated_today: 0,
        categories: [],
        closing_soon: [],
      });
    }

    const {
      total_grants,
      median_award,
      updated_today,
      categories,
      closing_soon,
    } = cacheRes.rows[0];
    res.json({
      total_grants,
      median_award,
      updated_today,
      categories,
      closing_soon,
    });
  } catch (err) {
    console.error("Cache Read Error:", err);
    res.status(500).json({ error: "server_error" });
  }
});

// Admin ONLY Endpoint: Recalculates stats. Call this when a new grant is added!
router.post("/refresh-stats", async (req, res) => {
  try {
    const client = await db.pool.connect();
    try {
      const [
        { rows: totalRows },
        { rows: medianRows },
        { rows: updatedRows },
        { rows: categoryRows },
        { rows: closingRows },
      ] = await Promise.all([
        client.query("SELECT COUNT(*)::int AS total FROM grants"),
        client.query(
          `SELECT COALESCE(percentile_cont(0.5) WITHIN GROUP (ORDER BY val), 0)::numeric(14,2) AS median
           FROM (
             SELECT COALESCE(funding_amount_fixed, funding_amount_max) AS val FROM grants
           ) t WHERE val IS NOT NULL`,
        ),
        client.query(
          "SELECT COUNT(*)::int AS updated_today FROM grants WHERE updated_at >= NOW() - INTERVAL '1 day' OR created_at >= NOW() - INTERVAL '1 day'",
        ),
        client.query(
          "SELECT category, COUNT(*)::int AS count FROM grants GROUP BY category ORDER BY count DESC",
        ),
        client.query(
          `SELECT id, grant_id, grant_name, application_deadline, source_link, category, currency, 
                   COALESCE(funding_amount_fixed, funding_amount_max) AS amount FROM grants
            WHERE application_deadline >= NOW()::date ORDER BY application_deadline ASC LIMIT 3`,
        ),
      ]);

      const categoriesJSON = JSON.stringify(categoryRows);
      const closingJSON = JSON.stringify(closingRows);

      await client.query(
        `
        INSERT INTO grant_stats_cache (id, total_grants, median_award, updated_today, categories, closing_soon, last_refreshed)
        VALUES (1, $1, $2, $3, $4, $5, NOW())
        ON CONFLICT (id) DO UPDATE SET 
          total_grants = EXCLUDED.total_grants,
          median_award = EXCLUDED.median_award,
          updated_today = EXCLUDED.updated_today,
          categories = EXCLUDED.categories,
          closing_soon = EXCLUDED.closing_soon,
          last_refreshed = EXCLUDED.last_refreshed
      `,
        [
          totalRows[0]?.total || 0,
          medianRows[0]?.median || 0,
          updatedRows[0]?.updated_today || 0,
          categoriesJSON,
          closingJSON,
        ],
      );

      res.json({ success: true, message: "Stats properly refreshed!" });
    } finally {
      client.release();
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "server_error" });
  }
});

// Categories and tags for admin management
router.get("/meta", async (_req, res) => {
  try {
    const [categoriesResult, tagsResult] = await Promise.all([
      db.query(
        `SELECT category, COUNT(*)::int AS count
         FROM grants
         GROUP BY category
         ORDER BY count DESC, category ASC`,
      ),
      db.query(
        `SELECT value AS tag, COUNT(*)::int AS count
         FROM grants, LATERAL jsonb_array_elements_text(COALESCE(keywords_tags, '[]'::jsonb)) AS value
         GROUP BY value
         ORDER BY count DESC, value ASC`,
      ),
    ]);

    res.json({ categories: categoriesResult.rows, tags: tagsResult.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "server_error" });
  }
});

// Match endpoint using weighted criteria scoring
router.post("/match", async (req, res) => {
  try {
    const profile = req.body || {};
    const lim = Math.min(Number(profile.limit) || 20, 100);
    const grantsResult = await db.query(
      "SELECT * FROM grants WHERE is_active = TRUE ORDER BY featured DESC, id DESC LIMIT 1000",
    );

    const ranked = grantsResult.rows
      .map((grant) => {
        const { score, reasons } = grantHelpers.scoreGrant(grant, profile);
        return {
          ...grant,
          match_score: score,
          match_reasons: reasons,
        };
      })
      .filter((grant) => grant.match_score > 0)
      .sort((a, b) => b.match_score - a.match_score)
      .slice(0, lim);

    res.json({
      count: ranked.length,
      criteria: [
        "organization type",
        "category/industry",
        "location",
        "eligibility",
        "funding interests",
        "keywords/tags",
        "funding amount",
        "deadline relevance",
      ],
      results: ranked,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "server_error" });
  }
});

// Get single grant
router.get("/:id", async (req, res) => {
  try {
    const result = await db.query(
      "SELECT * FROM grants WHERE grant_id=$1 OR id::text=$1",
      [req.params.id],
    );
    if (!result.rows.length)
      return res.status(404).json({ error: "not_found" });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "server_error" });
  }
});

// Create grant (admin)
router.post("/", async (req, res) => {
  try {
    const grant = grantHelpers.normalizedGrantInput(req.body);
    if (!grant.grant_name || !grant.category) {
      return res
        .status(400)
        .json({ error: "grant_name_and_category_required" });
    }

    const client = await db.pool.connect();
    try {
      await client.query("BEGIN");
      const row = await grantHelpers.insertGrant(client, grant);
      await client.query("COMMIT");
      res.status(201).json(row);
    } catch (inner) {
      await client.query("ROLLBACK");
      throw inner;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "server_error" });
  }
});

// Bulk CSV upload payload (rows[])
router.post("/bulk", async (req, res) => {
  const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
  if (!rows.length) {
    return res.status(400).json({ error: "rows_required" });
  }

  const client = await db.pool.connect();
  try {
    await client.query("BEGIN");
    let created = 0;
    let updated = 0;
    const errors = [];

    for (let i = 0; i < rows.length; i += 1) {
      try {
        await client.query(`SAVEPOINT row_${i}`);
        const grant = grantHelpers.normalizedGrantInput(rows[i]);
        if (!grant.grant_name || !grant.category) {
          throw new Error("grant_name_and_category_required");
        }

        if (grant.grant_id) {
          const upsert = await client.query(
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
              $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12::jsonb,$13,$14,$15::jsonb,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25
            )
            ON CONFLICT (grant_id)
            DO UPDATE SET
              grant_name = EXCLUDED.grant_name,
              organization_type = EXCLUDED.organization_type,
              eligible_for = EXCLUDED.eligible_for,
              funding_amount_min = EXCLUDED.funding_amount_min,
              funding_amount_max = EXCLUDED.funding_amount_max,
              funding_amount_fixed = EXCLUDED.funding_amount_fixed,
              currency = EXCLUDED.currency,
              category = EXCLUDED.category,
              subcategory = EXCLUDED.subcategory,
              keywords_tags = EXCLUDED.keywords_tags,
              funding_interests = EXCLUDED.funding_interests,
              description_short = EXCLUDED.description_short,
              description_detailed = EXCLUDED.description_detailed,
              eligibility_criteria = EXCLUDED.eligibility_criteria,
              location_label = EXCLUDED.location_label,
              location_country = EXCLUDED.location_country,
              location_state = EXCLUDED.location_state,
              location_global = EXCLUDED.location_global,
              featured = EXCLUDED.featured,
              is_active = EXCLUDED.is_active,
              recommendation_boost = EXCLUDED.recommendation_boost,
              application_start_date = EXCLUDED.application_start_date,
              application_deadline = EXCLUDED.application_deadline,
              source_link = EXCLUDED.source_link,
              updated_at = NOW()
            RETURNING (xmax = 0) AS inserted`,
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
              grantHelpers.booleanValue(grant.location_global),
              grantHelpers.booleanValue(grant.featured),
              grantHelpers.booleanValue(grant.is_active),
              grant.recommendation_boost || 0,
              grant.application_start_date || null,
              grant.application_deadline || null,
              grant.source_link,
            ],
          );
          if (upsert.rows[0]?.inserted) created += 1;
          else updated += 1;
        } else {
          await grantHelpers.insertGrant(client, grant);
          created += 1;
        }
        await client.query(`RELEASE SAVEPOINT row_${i}`);
      } catch (rowErr) {
        await client.query(`ROLLBACK TO SAVEPOINT row_${i}`);
        errors.push({ row: i + 1, error: rowErr.message || "row_failed" });
      }
    }

    await client.query("COMMIT");
    return res
      .status(201)
      .json({ created, updated, failed: errors.length, errors });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    return res.status(500).json({ error: "server_error" });
  } finally {
    client.release();
  }
});

// Update grant
router.put("/:id", async (req, res) => {
  try {
    const grant = grantHelpers.normalizedGrantInput(req.body);
    if (!grant.grant_name || !grant.category) {
      return res
        .status(400)
        .json({ error: "grant_name_and_category_required" });
    }

    const result = await db.query(
      `UPDATE grants
       SET grant_name = $1,
           organization_type = $2,
           eligible_for = $3,
           funding_amount_min = $4,
           funding_amount_max = $5,
           funding_amount_fixed = $6,
           currency = $7,
           category = $8,
           subcategory = $9,
           keywords_tags = $10::jsonb,
           funding_interests = $11::jsonb,
           description_short = $12,
           description_detailed = $13,
           eligibility_criteria = $14::jsonb,
           location_label = $15,
           location_country = $16,
           location_state = $17,
           location_global = $18,
           featured = $19,
           is_active = $20,
           recommendation_boost = $21,
           application_start_date = $22,
           application_deadline = $23,
           source_link = $24,
           updated_at = NOW()
       WHERE grant_id = $25 OR id::text = $25
       RETURNING *`,
      [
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
        grantHelpers.booleanValue(grant.location_global),
        grantHelpers.booleanValue(grant.featured),
        grantHelpers.booleanValue(grant.is_active),
        grant.recommendation_boost || 0,
        grant.application_start_date || null,
        grant.application_deadline || null,
        grant.source_link,
        req.params.id,
      ],
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: "not_found" });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "server_error" });
  }
});

// Soft-delete / status toggle
router.patch("/:id/status", async (req, res) => {
  try {
    const isActive = grantHelpers.booleanValue(req.body?.is_active);
    const result = await db.query(
      `UPDATE grants
       SET is_active = $1, updated_at = NOW()
       WHERE grant_id = $2 OR id::text = $2
       RETURNING *`,
      [isActive, req.params.id],
    );
    if (!result.rows.length)
      return res.status(404).json({ error: "not_found" });
    return res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "server_error" });
  }
});

module.exports = router;
