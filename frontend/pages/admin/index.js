import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "../../lib/api";

const ADMIN_USERNAME = "admin@aga.local";
const ADMIN_PASSWORD = "Grant@123";
const ADMIN_STORAGE_KEY = "aga_admin_signed_in";

const emptyGrant = {
  grant_id: "",
  grant_name: "",
  organization_type: "",
  eligible_for: "",
  funding_amount_min: "",
  funding_amount_max: "",
  funding_amount_fixed: "",
  currency: "USD",
  category: "",
  subcategory: "",
  keywords_tags: "",
  funding_interests: "",
  description_short: "",
  description_detailed: "",
  eligibility: "",
  location_label: "",
  location_country: "",
  location_state: "",
  location_global: false,
  featured: false,
  is_active: true,
  recommendation_boost: "0",
  application_start_date: "",
  application_deadline: "",
  source_link: "",
};

const inputStyle = {
  width: "100%",
  padding: "12px 14px",
  borderRadius: 12,
  border: "1px solid #d1d5db",
  fontSize: 14,
  boxSizing: "border-box",
};

const textareaStyle = {
  ...inputStyle,
  minHeight: 100,
  resize: "vertical",
};

const buttonStyle = {
  width: "100%",
  padding: "12px 14px",
  border: "none",
  borderRadius: 12,
  background: "#111827",
  color: "#fff",
  fontWeight: 700,
  cursor: "pointer",
};

export default function Admin() {
  const [mounted, setMounted] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [login, setLogin] = useState({ username: "", password: "" });
  const [loginError, setLoginError] = useState("");
  const [form, setForm] = useState(emptyGrant);
  const [section, setSection] = useState("grants");
  const [editingId, setEditingId] = useState("");
  const [grants, setGrants] = useState([]);
  const [meta, setMeta] = useState({ categories: [], tags: [] });
  const [adminUsers, setAdminUsers] = useState([]);
  const [userStats, setUserStats] = useState({
    total_users: 0,
    paid_users: 0,
    new_last_30_days: 0,
  });
  const [plans, setPlans] = useState([]);
  const [bulkRows, setBulkRows] = useState([]);
  const [bulkFileName, setBulkFileName] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    setMounted(true);
    if (window.localStorage.getItem(ADMIN_STORAGE_KEY) === "true") {
      setSignedIn(true);
    }
  }, []);

  useEffect(() => {
    if (!signedIn) return;
    loadDashboard();
  }, [signedIn]);

  const sortedGrants = useMemo(() => {
    return [...grants].sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (a.is_active !== b.is_active) return a.is_active ? -1 : 1;
      return (b.id || 0) - (a.id || 0);
    });
  }, [grants]);

  async function loadDashboard() {
    setLoading(true);
    const [grantsRes, metaRes, usersRes, plansRes] = await Promise.all([
      apiFetch("/grants?limit=300"),
      apiFetch("/grants/meta"),
      apiFetch("/admin/users?limit=200"),
      apiFetch("/features/plans"),
    ]);
    if (grantsRes.ok) setGrants(grantsRes.data || []);
    if (metaRes.ok) setMeta(metaRes.data || { categories: [], tags: [] });
    if (usersRes.ok) {
      setAdminUsers(usersRes.data?.users || []);
      setUserStats(
        usersRes.data?.stats || {
          total_users: 0,
          paid_users: 0,
          new_last_30_days: 0,
        },
      );
    }
    if (plansRes.ok) {
      setPlans(plansRes.data?.plans || []);
    }
    setLoading(false);
  }

  function handleLogin(e) {
    e.preventDefault();
    const enteredUsername = String(login.username || "")
      .trim()
      .toLowerCase();
    const enteredPassword = String(login.password || "").trim();
    if (
      enteredUsername === ADMIN_USERNAME.toLowerCase() &&
      enteredPassword === ADMIN_PASSWORD
    ) {
      window.localStorage.setItem(ADMIN_STORAGE_KEY, "true");
      setSignedIn(true);
      setLoginError("");
      return;
    }

    setLoginError("Invalid admin credentials");
  }

  function handleLogout() {
    window.localStorage.removeItem(ADMIN_STORAGE_KEY);
    setSignedIn(false);
    setLogin({ username: "", password: "" });
    setMsg("");
    setBulkRows([]);
    setEditingId("");
  }

  function toPayload(value) {
    return {
      ...value,
      funding_amount_min:
        value.funding_amount_min === "" ? "" : Number(value.funding_amount_min),
      funding_amount_max:
        value.funding_amount_max === "" ? "" : Number(value.funding_amount_max),
      funding_amount_fixed:
        value.funding_amount_fixed === ""
          ? ""
          : Number(value.funding_amount_fixed),
      recommendation_boost:
        value.recommendation_boost === ""
          ? "0"
          : Number(value.recommendation_boost),
      location_global: Boolean(value.location_global),
      featured: Boolean(value.featured),
      is_active: Boolean(value.is_active),
      eligibility: value.eligibility
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean),
      keywords_tags: value.keywords_tags
        .split(/\r?\n|,|\||;/)
        .map((item) => item.trim())
        .filter(Boolean),
      funding_interests: value.funding_interests
        .split(/\r?\n|,|\||;/)
        .map((item) => item.trim())
        .filter(Boolean),
    };
  }

  async function submit(e) {
    e.preventDefault();
    const payload = toPayload(form);
    const endpoint = editingId ? `/grants/${editingId}` : "/grants";
    const method = editingId ? "PUT" : "POST";
    const res = await apiFetch(endpoint, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      setMsg(
        editingId ? "Grant updated successfully" : "Grant created successfully",
      );
      setForm(emptyGrant);
      setEditingId("");
      await loadDashboard();
    } else {
      setMsg(`Error saving grant: ${res.error}`);
    }
  }

  function editGrant(grant) {
    setEditingId(grant.grant_id || String(grant.id));
    setForm({
      grant_id: grant.grant_id || "",
      grant_name: grant.grant_name || "",
      organization_type: grant.organization_type || "",
      eligible_for: grant.eligible_for || "",
      funding_amount_min:
        grant.funding_amount_min === null
          ? ""
          : String(grant.funding_amount_min),
      funding_amount_max:
        grant.funding_amount_max === null
          ? ""
          : String(grant.funding_amount_max),
      funding_amount_fixed:
        grant.funding_amount_fixed === null
          ? ""
          : String(grant.funding_amount_fixed),
      currency: grant.currency || "USD",
      category: grant.category || "",
      subcategory: grant.subcategory || "",
      keywords_tags: (grant.keywords_tags || []).join(", "),
      funding_interests: (grant.funding_interests || []).join(", "),
      description_short: grant.description_short || "",
      description_detailed: grant.description_detailed || "",
      eligibility: (grant.eligibility_criteria || []).join("\n"),
      location_label: grant.location_label || "",
      location_country: grant.location_country || "",
      location_state: grant.location_state || "",
      location_global: Boolean(grant.location_global),
      featured: Boolean(grant.featured),
      is_active: Boolean(grant.is_active),
      recommendation_boost:
        grant.recommendation_boost === null ||
        grant.recommendation_boost === undefined
          ? "0"
          : String(grant.recommendation_boost),
      application_start_date: grant.application_start_date
        ? String(grant.application_start_date).slice(0, 10)
        : "",
      application_deadline: grant.application_deadline
        ? String(grant.application_deadline).slice(0, 10)
        : "",
      source_link: grant.source_link || "",
    });
    setMsg(`Editing ${grant.grant_name}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggleStatus(grant) {
    const nextActive = !grant.is_active;
    const res = await apiFetch(`/grants/${grant.grant_id || grant.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: nextActive }),
    });
    if (res.ok) {
      setMsg(
        `${grant.grant_name} marked ${nextActive ? "active" : "inactive"}`,
      );
      await loadDashboard();
    } else {
      setMsg(`Failed to update status: ${res.error}`);
    }
  }

  async function saveFeatured(grant) {
    const payload = {
      ...grant,
      featured: !grant.featured,
      eligibility: grant.eligibility_criteria || [],
    };
    const res = await apiFetch(`/grants/${grant.grant_id || grant.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setMsg(
        `${grant.grant_name} ${!grant.featured ? "featured" : "unfeatured"}`,
      );
      await loadDashboard();
    } else {
      setMsg(`Failed to update featured: ${res.error}`);
    }
  }

  function parseCsvLine(line) {
    const out = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      const nxt = line[i + 1];
      if (ch === '"') {
        if (inQuotes && nxt === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        out.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  }

  function parseCsv(text) {
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (lines.length < 2) return [];
    const headers = parseCsvLine(lines[0]);
    return lines.slice(1).map((line) => {
      const cols = parseCsvLine(line);
      const row = {};
      headers.forEach((header, idx) => {
        row[header] = cols[idx] ?? "";
      });
      return row;
    });
  }

  async function handleCsvFile(file) {
    if (!file) return;
    const text = await file.text();
    const rows = parseCsv(text);
    setBulkRows(rows);
    setBulkFileName(file.name);
    setMsg(`Loaded ${rows.length} rows from ${file.name}`);
  }

  async function uploadBulk() {
    if (!bulkRows.length) {
      setMsg("Please choose a CSV file first");
      return;
    }
    const res = await apiFetch("/grants/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows: bulkRows }),
    });
    if (res.ok) {
      const { created = 0, updated = 0, failed = 0 } = res.data || {};
      setMsg(
        `Bulk upload complete: ${created} created, ${updated} updated, ${failed} failed`,
      );
      setBulkRows([]);
      setBulkFileName("");
      await loadDashboard();
    } else {
      setMsg(`Bulk upload failed: ${res.error}`);
    }
  }

  if (!mounted) {
    return <div style={{ padding: 20 }}>Loading admin panel...</div>;
  }

  if (!signedIn) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: 24,
          background:
            "linear-gradient(135deg, #f7f4ff 0%, #eef7ff 45%, #ffffff 100%)",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: 420,
            background: "#fff",
            border: "1px solid #e5e7eb",
            borderRadius: 20,
            padding: 28,
            boxShadow: "0 24px 60px rgba(15, 23, 42, 0.12)",
          }}
        >
          <p style={{ margin: 0, color: "#6b7280", fontSize: 14 }}>
            Admin access required
          </p>
          <h1 style={{ marginTop: 8, marginBottom: 8 }}>Grant Upload Admin</h1>
          <p style={{ marginTop: 0, color: "#4b5563" }}>
            Sign in with the hardcoded admin account to upload grants.
          </p>
          <form onSubmit={handleLogin}>
            <div style={{ marginBottom: 12 }}>
              <input
                style={inputStyle}
                placeholder="Username"
                value={login.username}
                onChange={(e) =>
                  setLogin({ ...login, username: e.target.value })
                }
              />
            </div>
            <div style={{ marginBottom: 12 }}>
              <input
                style={inputStyle}
                type="password"
                placeholder="Password"
                value={login.password}
                onChange={(e) =>
                  setLogin({ ...login, password: e.target.value })
                }
              />
            </div>
            {loginError ? (
              <p style={{ color: "#b91c1c", marginTop: 0 }}>{loginError}</p>
            ) : null}
            <button style={buttonStyle} type="submit">
              Sign In
            </button>
          </form>
          <p style={{ marginTop: 16, fontSize: 13, color: "#6b7280" }}>
            Demo credentials: <strong>admin@aga.local</strong> /{" "}
            <strong>Grant@123</strong>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        background: "#f8fafc",
      }}
    >
      {/* Sidebar */}
      <div
        style={{
          width: 250,
          background: "#ffffff",
          borderRight: "1px solid #e2e8f0",
          padding: "32px 20px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div style={{ marginBottom: 32, paddingLeft: 10 }}>
          <h2 style={{ margin: "0 0 4px" }}>Admin Portal</h2>
          <p style={{ margin: 0, fontSize: 13, color: "#6b7280" }}>
            Signed in as admin
          </p>
        </div>

        <div
          style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}
        >
          <button
            type="button"
            style={section === "users" ? activeSidebarButton : sidebarButton}
            onClick={() => setSection("users")}
          >
            Admin Users
          </button>
          <button
            type="button"
            style={section === "grants" ? activeSidebarButton : sidebarButton}
            onClick={() => setSection("grants")}
          >
            Grants
          </button>
          <button
            type="button"
            style={section === "features" ? activeSidebarButton : sidebarButton}
            onClick={() => setSection("features")}
          >
            Features
          </button>
        </div>

        <div style={{ marginTop: "auto" }}>
          <button
            type="button"
            onClick={handleLogout}
            style={logoutButtonStyle}
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div
        style={{
          flex: 1,
          padding: 40,
          overflowY: "auto",
          height: "100vh",
          boxSizing: "border-box",
        }}
      >
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <div style={{ marginBottom: 24 }}>
            <h1 style={{ margin: 0 }}>
              {section === "users" && "Admin Users"}
              {section === "grants" && "Grants Management"}
              {section === "features" && "Feature Configuration"}
            </h1>
            <p style={{ margin: "6px 0 20px", color: "#6b7280" }}>
              {section === "users" &&
                "Manage registered users and view statistics."}
              {section === "grants" &&
                "Create, edit, and upload grants to the database."}
              {section === "features" &&
                "View product feature definitions across plans."}
            </p>
          </div>

          {section === "users" ? (
            <div style={{ ...panelStyle, marginTop: 0 }}>
              <h2 style={{ marginTop: 0 }}>Admin Users</h2>
              <div style={statsGridStyle}>
                <div style={statCardStyle}>
                  <div style={statLabelStyle}>Total Users</div>
                  <div style={statValueStyle}>{userStats.total_users || 0}</div>
                </div>
                <div style={statCardStyle}>
                  <div style={statLabelStyle}>Paid Users</div>
                  <div style={statValueStyle}>{userStats.paid_users || 0}</div>
                </div>
                <div style={statCardStyle}>
                  <div style={statLabelStyle}>New (30 Days)</div>
                  <div style={statValueStyle}>
                    {userStats.new_last_30_days || 0}
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 18 }}>
                {loading ? <p>Loading users...</p> : null}
                {!loading && !adminUsers.length ? <p>No users found.</p> : null}
                <div style={{ display: "grid", gap: 10 }}>
                  {adminUsers.map((user) => (
                    <div key={user.id} style={grantCard}>
                      <div>
                        <strong>{user.name || "Unnamed User"}</strong>
                        <div
                          style={{
                            color: "#475569",
                            fontSize: 13,
                            marginTop: 4,
                          }}
                        >
                          {user.email} | Plan:{" "}
                          {user.subscription_status || "free"}
                        </div>
                      </div>
                      <span style={pillStyle}>#{user.id}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {section === "grants" ? (
            <>
              <div style={{ ...panelStyle, marginTop: 0 }}>
                <div
                  style={{
                    marginBottom: 22,
                    padding: 14,
                    background: "#f8fafc",
                    borderRadius: 12,
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <h3 style={{ marginTop: 0, marginBottom: 10 }}>
                    Bulk CSV Upload
                  </h3>
                  <p style={{ marginTop: 0, color: "#475569", fontSize: 14 }}>
                    CSV headers supported: Grant Title, Category, Eligible For,
                    Location, Funding Amount, Deadline, Keywords/Tags,
                    Organization Type, Short Description, Source Link
                    (optional).
                  </p>
                  <div
                    style={{
                      display: "flex",
                      gap: 10,
                      alignItems: "center",
                      flexWrap: "wrap",
                    }}
                  >
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      onChange={(e) => handleCsvFile(e.target.files?.[0])}
                    />
                    <button
                      type="button"
                      style={{
                        ...buttonStyle,
                        width: "auto",
                        padding: "10px 14px",
                      }}
                      onClick={uploadBulk}
                    >
                      Upload CSV Rows
                    </button>
                  </div>
                  {bulkFileName ? (
                    <p
                      style={{
                        marginBottom: 0,
                        color: "#334155",
                        fontSize: 13,
                      }}
                    >
                      Loaded: {bulkFileName} ({bulkRows.length} rows)
                    </p>
                  ) : null}
                </div>

                <form onSubmit={submit}>
                  <div style={gridStyle}>
                    <div>
                      <label style={labelStyle}>Grant Name</label>
                      <input
                        style={inputStyle}
                        placeholder="Grant Name"
                        value={form.grant_name}
                        onChange={(e) =>
                          setForm({ ...form, grant_name: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>
                        Grant ID (optional for update/upsert)
                      </label>
                      <input
                        style={inputStyle}
                        placeholder="GNT-..."
                        value={form.grant_id}
                        onChange={(e) =>
                          setForm({ ...form, grant_id: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Organization Type</label>
                      <input
                        style={inputStyle}
                        placeholder="Nonprofit / Startup / Small Business"
                        value={form.organization_type}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            organization_type: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Eligible For</label>
                      <input
                        style={inputStyle}
                        placeholder="Nonprofits / Women-Owned Businesses"
                        value={form.eligible_for}
                        onChange={(e) =>
                          setForm({ ...form, eligible_for: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Funding Amount Min</label>
                      <input
                        style={inputStyle}
                        type="number"
                        placeholder="Min amount"
                        value={form.funding_amount_min}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            funding_amount_min: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Funding Amount Max</label>
                      <input
                        style={inputStyle}
                        type="number"
                        placeholder="Max amount"
                        value={form.funding_amount_max}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            funding_amount_max: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Fixed Funding</label>
                      <input
                        style={inputStyle}
                        type="number"
                        placeholder="Fixed amount"
                        value={form.funding_amount_fixed}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            funding_amount_fixed: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Currency</label>
                      <input
                        style={inputStyle}
                        placeholder="USD"
                        value={form.currency}
                        onChange={(e) =>
                          setForm({ ...form, currency: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>
                        Recommendation Boost (0-20)
                      </label>
                      <input
                        style={inputStyle}
                        type="number"
                        min="0"
                        max="20"
                        step="1"
                        value={form.recommendation_boost}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            recommendation_boost: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Category</label>
                      <input
                        style={inputStyle}
                        placeholder="Startup / NGO / Education"
                        value={form.category}
                        onChange={(e) =>
                          setForm({ ...form, category: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Sub-category</label>
                      <input
                        style={inputStyle}
                        placeholder="AI / Sustainability"
                        value={form.subcategory}
                        onChange={(e) =>
                          setForm({ ...form, subcategory: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>
                        Keywords/Tags (comma-separated)
                      </label>
                      <input
                        style={inputStyle}
                        placeholder="technology, innovation, nonprofit"
                        value={form.keywords_tags}
                        onChange={(e) =>
                          setForm({ ...form, keywords_tags: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>
                        Funding Interests (comma-separated)
                      </label>
                      <input
                        style={inputStyle}
                        placeholder="research, climate, startup"
                        value={form.funding_interests}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            funding_interests: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div style={{ gridColumn: "1 / -1" }}>
                      <label style={labelStyle}>Short Description</label>
                      <textarea
                        style={textareaStyle}
                        placeholder="One-line summary"
                        value={form.description_short}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            description_short: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div style={{ gridColumn: "1 / -1" }}>
                      <label style={labelStyle}>Detailed Description</label>
                      <textarea
                        style={textareaStyle}
                        placeholder="Full description"
                        value={form.description_detailed}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            description_detailed: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div style={{ gridColumn: "1 / -1" }}>
                      <label style={labelStyle}>
                        Eligibility Criteria (one bullet per line)
                      </label>
                      <textarea
                        style={textareaStyle}
                        placeholder="- Applicant must..."
                        value={form.eligibility}
                        onChange={(e) =>
                          setForm({ ...form, eligibility: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Location Label</label>
                      <input
                        style={inputStyle}
                        placeholder="USA Rural Areas / International"
                        value={form.location_label}
                        onChange={(e) =>
                          setForm({ ...form, location_label: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Country</label>
                      <input
                        style={inputStyle}
                        placeholder="India"
                        value={form.location_country}
                        onChange={(e) =>
                          setForm({ ...form, location_country: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>State</label>
                      <input
                        style={inputStyle}
                        placeholder="Karnataka"
                        value={form.location_state}
                        onChange={(e) =>
                          setForm({ ...form, location_state: e.target.value })
                        }
                      />
                    </div>
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 10 }}
                    >
                      <input
                        type="checkbox"
                        checked={form.location_global}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            location_global: e.target.checked,
                          })
                        }
                      />
                      <label style={labelStyle}>Global</label>
                    </div>
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 10 }}
                    >
                      <input
                        type="checkbox"
                        checked={form.featured}
                        onChange={(e) =>
                          setForm({ ...form, featured: e.target.checked })
                        }
                      />
                      <label style={labelStyle}>Featured Grant</label>
                    </div>
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 10 }}
                    >
                      <input
                        type="checkbox"
                        checked={form.is_active}
                        onChange={(e) =>
                          setForm({ ...form, is_active: e.target.checked })
                        }
                      />
                      <label style={labelStyle}>Active Status</label>
                    </div>
                    <div>
                      <label style={labelStyle}>Application Start Date</label>
                      <input
                        style={inputStyle}
                        type="date"
                        value={form.application_start_date}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            application_start_date: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>Application Deadline</label>
                      <input
                        style={inputStyle}
                        type="date"
                        value={form.application_deadline}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            application_deadline: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div style={{ gridColumn: "1 / -1" }}>
                      <label style={labelStyle}>Source Link</label>
                      <input
                        style={inputStyle}
                        placeholder="Official source URL"
                        value={form.source_link}
                        onChange={(e) =>
                          setForm({ ...form, source_link: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  <div style={{ marginTop: 18 }}>
                    <button style={buttonStyle} type="submit">
                      {editingId ? "Update Grant" : "Upload Grant"}
                    </button>
                    {editingId ? (
                      <button
                        type="button"
                        style={{
                          ...buttonStyle,
                          marginTop: 10,
                          background: "#64748b",
                        }}
                        onClick={() => {
                          setEditingId("");
                          setForm(emptyGrant);
                        }}
                      >
                        Cancel Edit
                      </button>
                    ) : null}
                  </div>
                </form>

                {msg ? <p style={{ marginTop: 14 }}>{msg}</p> : null}
              </div>

              <div style={panelStyle}>
                <h2 style={{ marginTop: 0 }}>Category / Tag Management</h2>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 16,
                  }}
                >
                  <div>
                    <h4>Top Categories</h4>
                    <div style={pillWrap}>
                      {(meta.categories || []).slice(0, 16).map((c) => (
                        <span key={c.category} style={pillStyle}>
                          {c.category} ({c.count})
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4>Top Tags</h4>
                    <div style={pillWrap}>
                      {(meta.tags || []).slice(0, 24).map((t) => (
                        <span key={t.tag} style={pillStyle}>
                          {t.tag} ({t.count})
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div style={panelStyle}>
                <h2 style={{ marginTop: 0 }}>
                  Existing Grants ({grants.length})
                </h2>
                {loading ? <p>Loading grants...</p> : null}
                {!loading && !sortedGrants.length ? (
                  <p>No grants yet.</p>
                ) : null}
                <div style={{ display: "grid", gap: 10 }}>
                  {sortedGrants.map((grant) => (
                    <div key={grant.grant_id || grant.id} style={grantCard}>
                      <div>
                        <div
                          style={{
                            display: "flex",
                            gap: 8,
                            alignItems: "center",
                            flexWrap: "wrap",
                          }}
                        >
                          <strong>{grant.grant_name}</strong>
                          {grant.featured ? (
                            <span style={featureBadge}>Featured</span>
                          ) : null}
                          <span
                            style={
                              grant.is_active ? activeBadge : inactiveBadge
                            }
                          >
                            {grant.is_active ? "Active" : "Inactive"}
                          </span>
                        </div>
                        <div
                          style={{
                            color: "#475569",
                            fontSize: 13,
                            marginTop: 6,
                          }}
                        >
                          {grant.category}{" "}
                          {grant.subcategory ? `| ${grant.subcategory}` : ""}{" "}
                          {grant.application_deadline
                            ? `| Deadline: ${String(grant.application_deadline).slice(0, 10)}`
                            : "| Deadline: Rolling/Not set"}
                        </div>
                      </div>
                      <div
                        style={{ display: "flex", gap: 8, flexWrap: "wrap" }}
                      >
                        <button
                          type="button"
                          style={smallButton}
                          onClick={() => editGrant(grant)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          style={smallButton}
                          onClick={() => saveFeatured(grant)}
                        >
                          {grant.featured ? "Unfeature" : "Feature"}
                        </button>
                        <button
                          type="button"
                          style={smallButton}
                          onClick={() => toggleStatus(grant)}
                        >
                          {grant.is_active ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : null}

          {section === "features" ? (
            <div style={{ ...panelStyle, marginTop: 0 }}>
              <h2 style={{ marginTop: 0 }}>Feature Section</h2>
              <p style={{ color: "#64748b" }}>
                Feature sets by plan from backend configuration.
              </p>
              {loading ? <p>Loading feature plans...</p> : null}
              {!loading && !plans.length ? (
                <p>No feature plans available.</p>
              ) : null}
              <div style={{ display: "grid", gap: 12 }}>
                {plans.map((plan) => {
                  const enabled = Object.entries(plan.features || {}).filter(
                    ([, value]) => value,
                  );
                  return (
                    <div key={plan.slug} style={featurePlanCard}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: 10,
                        }}
                      >
                        <div>
                          <h3 style={{ margin: 0 }}>{plan.name}</h3>
                          <p style={{ margin: "4px 0", color: "#64748b" }}>
                            {plan.slug} | ${plan.price}/mo
                          </p>
                        </div>
                        <span style={pillStyle}>{enabled.length} enabled</span>
                      </div>
                      <div style={pillWrap}>
                        {enabled.slice(0, 20).map(([name]) => (
                          <span key={name} style={pillStyle}>
                            {name.replace(/_/g, " ")}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

const panelStyle = {
  marginTop: 24,
  background: "#fff",
  border: "1px solid #e5e7eb",
  borderRadius: 20,
  padding: 24,
  boxShadow: "0 20px 50px rgba(15, 23, 42, 0.08)",
};

const tabBarStyle = {
  display: "flex",
  gap: 10,
  flexWrap: "wrap",
};

const tabButton = {
  padding: "10px 14px",
  borderRadius: 10,
  border: "1px solid #cbd5e1",
  background: "#ffffff",
  color: "#334155",
  fontWeight: 700,
  cursor: "pointer",
};

const activeTabButton = {
  ...tabButton,
  background: "#0f172a",
  borderColor: "#0f172a",
  color: "#ffffff",
};

const statsGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  gap: 12,
};

const statCardStyle = {
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  padding: 12,
  background: "#f8fafc",
};

const statLabelStyle = {
  fontSize: 12,
  color: "#64748b",
};

const statValueStyle = {
  fontSize: 24,
  fontWeight: 800,
  color: "#0f172a",
  marginTop: 4,
};

const gridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: 16,
};

const labelStyle = {
  display: "block",
  marginBottom: 8,
  fontSize: 13,
  fontWeight: 600,
  color: "#374151",
};

const pillWrap = {
  display: "flex",
  flexWrap: "wrap",
  gap: 8,
};

const pillStyle = {
  fontSize: 12,
  padding: "6px 10px",
  borderRadius: 999,
  border: "1px solid #cbd5e1",
  background: "#f8fafc",
};

const grantCard = {
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  padding: 12,
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 10,
};

const smallButton = {
  padding: "8px 10px",
  borderRadius: 8,
  border: "1px solid #cbd5e1",
  background: "#f8fafc",
  cursor: "pointer",
};

const featureBadge = {
  fontSize: 11,
  background: "#fde68a",
  color: "#92400e",
  borderRadius: 999,
  padding: "4px 8px",
};

const activeBadge = {
  fontSize: 11,
  background: "#dcfce7",
  color: "#166534",
  borderRadius: 999,
  padding: "4px 8px",
};

const inactiveBadge = {
  fontSize: 11,
  background: "#fee2e2",
  color: "#991b1b",
  borderRadius: 999,
  padding: "4px 8px",
};

const featurePlanCard = {
  border: "1px solid #e2e8f0",
  borderRadius: 14,
  padding: 14,
  background: "#ffffff",
};

const sidebarButton = {
  width: "100%",
  padding: "12px 16px",
  textAlign: "left",
  background: "transparent",
  border: "none",
  borderRadius: 8,
  fontSize: 15,
  fontWeight: 600,
  color: "#475569",
  cursor: "pointer",
  transition: "all 0.2s",
};

const activeSidebarButton = {
  ...sidebarButton,
  background: "#e2e8f0",
  color: "#0f172a",
};

const logoutButtonStyle = {
  ...sidebarButton,
  color: "#ef4444",
  fontWeight: 700,
};
