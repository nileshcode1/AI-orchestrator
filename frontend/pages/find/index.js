import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import {
  FiSearch,
  FiMenu,
  FiChevronDown,
  FiChevronRight,
  FiClock,
  FiBookmark,
} from "react-icons/fi";
import { apiFetch } from "../../lib/api";
import SiteShell from "../../components/SiteShell";
import FindGrantsSkeleton from "../../components/FindGrantsSkeleton";
import styles from "./styles.module.css";

export default function FindPage() {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState("");
  const [q, setQ] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [grants, setGrants] = useState([]);
  const [page, setPage] = useState(1);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [stats, setStats] = useState({
    total_grants: 0,
    median_award: 0,
    updated_today: 0,
    categories: [],
    closing_soon: [],
  });
  const [loading, setLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setHasAccess(!!window.localStorage.getItem("aga_token"));
    }
  }, []);

  // Fetch stats once on mount
  useEffect(() => {
    async function loadStats() {
      const statsRes = await apiFetch("/grants/stats");
      if (statsRes.ok) {
        setStats(statsRes.data);
      }
    }
    loadStats();
  }, []);

  // Fetch grants when filters change
  useEffect(() => {
    async function loadGrants() {
      setLoading(true);
      const params = new URLSearchParams();
      if (q) params.append("q", q);
      if (selectedCategory && selectedCategory !== "All") {
        params.append("category", selectedCategory);
      }
      params.append("page", page);

      const grantsRes = await apiFetch(`/grants?${params.toString()}`);
      if (grantsRes.ok) {
        if (Array.isArray(grantsRes.data)) {
          setGrants(grantsRes.data);
          setTotalFiltered(grantsRes.data.length);
        } else {
          setGrants(grantsRes.data.grants);
          setTotalFiltered(grantsRes.data.total);
        }
      }
      setLoading(false);
    }
    loadGrants();
  }, [q, selectedCategory, page]);

  // Reset page to 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [q, selectedCategory]);

  const handleSearch = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setQ(searchInput);
  };

  return (
    <SiteShell>
      <div className={styles.page}>
        <section className={styles.heroSection}>
          <div className={styles.heroDeco}></div>
          <div className={styles.heroGrid}>
            <div className={styles.heroLeft}>
              <div className={styles.eyebrow}>
                <span className={styles.eyebrowDot}></span>
                SEARCH GRANTS
              </div>
              <h1 className={styles.h1}>
                Find grants that fit your <br />
                <em>mission and funding goals.</em>
              </h1>
              <p className={styles.lede}>
                Search {stats.total_grants.toLocaleString()} active grants.
                Filter by stage, region, and focus area — move from discovery to
                a submitted application without leaving the page.
              </p>
              <div className={styles.statsStrip}>
                <div className={styles.statItem}>
                  <div className={styles.statNum}>
                    {stats.total_grants.toLocaleString()}
                  </div>
                  <div className={styles.statLabel}>ACTIVE GRANTS</div>
                </div>
                <div className={styles.statItem}>
                  <div className={styles.statNum}>
                    {stats.categories?.length || 0}
                  </div>
                  <div className={styles.statLabel}>CATEGORIES</div>
                </div>
                <div className={styles.statItem}>
                  <div className={styles.statNum}>
                    ${Number(stats.median_award || 0).toLocaleString()}
                  </div>
                  <div className={styles.statLabel}>MEDIAN AWARD</div>
                </div>
                <div className={styles.statItem}>
                  <div className={styles.statNum}>
                    {stats.updated_today || 0}
                  </div>
                  <div className={styles.statLabel}>UPDATED RECENETLY</div>
                </div>
              </div>
            </div>

            <div className={styles.heroRight}>
              <div className={styles.closingCard}>
                <div className={styles.closingTitle}>
                  <span className={styles.closingDot}></span>
                  Closing this week
                </div>
                <div className={styles.closingList}>
                  {stats.closing_soon?.map((x, i) => {
                    const daysLeft = Math.ceil(
                      (new Date(x.application_deadline) - new Date()) /
                        (1000 * 60 * 60 * 24),
                    );
                    return (
                      <div key={x.id || i} className={styles.closingItem}>
                        <div
                          className={styles.closingIcon}
                          style={{
                            background:
                              "linear-gradient(135deg, #BFEBD3, #E8F7EF)",
                            color: "#057243",
                          }}
                        >
                          {x.category
                            ? x.category.substring(0, 2).toUpperCase()
                            : "GR"}
                        </div>
                        <div className={styles.closingInfo}>
                          <div className={styles.closingName}>
                            {x.grant_name}
                          </div>
                          <div className={styles.closingOrg}>
                            Closes in {daysLeft} days
                          </div>
                        </div>
                        <div className={styles.closingAmt}>
                          {x.amount
                            ? `$${Number(x.amount).toLocaleString()}`
                            : "N/A"}
                        </div>
                      </div>
                    );
                  })}
                  {(!stats.closing_soon || stats.closing_soon.length === 0) && (
                    <div style={{ padding: 12, fontSize: 13, color: "#666" }}>
                      No grants closing in the next 14 days.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.contentWrap}>
          <div className={styles.searchContainer}>
            <form className={styles.searchBar} onSubmit={handleSearch}>
              <button type="button" className={styles.searchDropdown}>
                <FiMenu size={18} color="#6B7280" />
                All categories
                <FiChevronDown size={18} color="#9AA0AC" />
              </button>
              <input
                className={styles.searchInput}
                placeholder="Search by grant name, focus area, or funder..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              <button type="submit" className={styles.searchBtn}>
                <FiSearch size={16} /> Search grants
              </button>
            </form>
          </div>

          <div className={styles.sectionBlock}>
            <div className={styles.sectionHead}>
              <div>
                <h2 className={styles.sectionTitle}>Browse by category</h2>
                <p className={styles.sectionSub}>
                  Start with a focus area — refine from there.
                </p>
              </div>
              <Link href="#" className={styles.sectionLink}>
                All categories <FiChevronRight size={14} />
              </Link>
            </div>

            <div className={styles.categoryGrid}>
              {stats.categories?.map((c, idx) => (
                <button
                  key={c.category}
                  className={styles.categoryCard}
                  onClick={() => setSelectedCategory(c.category)}
                  style={{
                    backgroundColor:
                      selectedCategory === c.category ? "#eaf4ff" : undefined,
                    borderColor:
                      selectedCategory === c.category ? "#1a7ae0" : undefined,
                  }}
                >
                  <div className={styles.catTitle}>{c.category}</div>
                  <div className={styles.catCount}>{c.count} grants</div>
                </button>
              ))}
              {(!stats.categories || stats.categories.length === 0) && (
                <div style={{ color: "#666" }}>No categories found.</div>
              )}
            </div>
          </div>

          <div className={styles.sectionBlock}>
            <div className={styles.sectionHead}>
              <div>
                <h2 className={styles.sectionTitle}>Recommended for you</h2>
                <p className={styles.sectionSub}>
                  Based on your last search and saved profile.
                </p>
              </div>
              <Link href="#" className={styles.sectionLink}>
                See all {stats.total_grants} matches{" "}
                <FiChevronRight size={14} />
              </Link>
            </div>

            <div className={styles.filterShelf}>
              <button
                className={styles.filterPill}
                data-active={selectedCategory === "All"}
                onClick={() => setSelectedCategory("All")}
              >
                All{" "}
                <span className={styles.filterBadge}>{stats.total_grants}</span>
              </button>
              {stats.categories?.slice(0, 3).map((c) => (
                <button
                  key={c.category}
                  className={styles.filterPill}
                  data-active={selectedCategory === c.category}
                  onClick={() => setSelectedCategory(c.category)}
                >
                  {c.category}{" "}
                  <span className={styles.filterBadge}>{c.count}</span>
                </button>
              ))}
              <button className={styles.filterAction}>
                <FiMenu /> Funding range
              </button>
              <button className={styles.filterAction}>
                <FiClock /> Deadline
              </button>
              <button className={styles.filterAction}>Sort: Featured</button>
            </div>

            <div className={styles.grantGrid} aria-busy={loading}>
              {loading ? (
                <FindGrantsSkeleton />
              ) : (
                grants.map((g, i) => {
                  const award = g.funding_amount_fixed
                    ? `$${Number(g.funding_amount_fixed).toLocaleString()}`
                    : g.funding_amount_min || g.funding_amount_max
                      ? `$${Number(g.funding_amount_min || 0).toLocaleString()} - $${Number(g.funding_amount_max || 0).toLocaleString()}`
                      : "Variable";
                  return (
                    <div key={g.id || i} className={styles.grantCard}>
                      <div className={styles.grantTopRow}>
                        <div
                          className={styles.grantOrgLogo}
                          data-color={
                            ["blue", "green", "violet", "amber"][i % 4]
                          }
                        >
                          {(g.category || "GR").substring(0, 2).toUpperCase()}
                        </div>
                        <div className={styles.grantTopInfo}>
                          <div className={styles.grantCatLabel}>
                            {g.category || "Uncategorized"}
                          </div>
                          <div className={styles.grantOrgName}>
                            {g.organization_type || "Various"}
                          </div>
                        </div>
                        <button className={styles.bookmarkBtn}>
                          <FiBookmark size={16} />
                        </button>
                      </div>
                      <h3 className={styles.grantTitle}>{g.grant_name}</h3>
                      <div className={styles.grantMetaRow}>
                        <span className={styles.metaItem} data-val={award}>
                          Award
                        </span>
                        <span
                          className={styles.metaItem}
                          data-val={g.location_country || "Global"}
                        >
                          Region
                        </span>
                        <span
                          className={styles.metaItem}
                          data-val={g.subcategory || "Any"}
                        >
                          Subcategory
                        </span>
                      </div>
                      <div className={styles.grantFooter}>
                        <div
                          className={styles.deadlinePill}
                          data-urgency={
                            g.application_deadline ? "fresh" : "none"
                          }
                        >
                          <FiClock size={11} />{" "}
                          {g.application_deadline
                            ? new Date(
                                g.application_deadline,
                              ).toLocaleDateString()
                            : "Rolling"}
                        </div>
                        {hasAccess ? (
                          <Link
                            href={`/grant/${g.grant_id || g.id}`}
                            className={styles.viewDetailsLink}
                          >
                            View details <FiChevronRight size={14} />
                          </Link>
                        ) : (
                          <button
                            onClick={() =>
                              router.push("/login-signup?mode=login")
                            }
                            className={styles.viewDetailsLink}
                            style={{
                              background: "none",
                              border: "none",
                              cursor: "pointer",
                            }}
                          >
                            View details <FiChevronRight size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              {!loading && grants.length === 0 && <p>No grants found.</p>}
            </div>

            {totalFiltered > 12 && (
              <div className={styles.pagination}>
                {page > 1 && (
                  <button
                    onClick={() => setPage((p) => p - 1)}
                    className={styles.pageBtn}
                  >
                    Prev
                  </button>
                )}

                {[...Array(Math.ceil(totalFiltered / 12))].map((_, i) => {
                  const pageNum = i + 1;
                  const totalPgs = Math.ceil(totalFiltered / 12);

                  if (
                    pageNum === 1 ||
                    pageNum === totalPgs ||
                    Math.abs(page - pageNum) <= 1
                  ) {
                    return (
                      <button
                        key={pageNum}
                        className={`${styles.pageBtn} ${page === pageNum ? styles.pageActive : ""}`}
                        onClick={() => setPage(pageNum)}
                      >
                        {pageNum}
                      </button>
                    );
                  }
                  if (Math.abs(page - pageNum) === 2) {
                    return (
                      <span key={pageNum} className={styles.pageEllipsis}>
                        ...
                      </span>
                    );
                  }
                  return null;
                })}

                {page < Math.ceil(totalFiltered / 12) && (
                  <button
                    onClick={() => setPage((p) => p + 1)}
                    className={styles.pageBtn}
                  >
                    Next <FiChevronRight size={14} />
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </SiteShell>
  );
}
