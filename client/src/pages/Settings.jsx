import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../utils/format";
import { toast } from "react-toastify";

const THRESHOLDS = [
  { value: 1, label: "After 1 failed check (fastest)" },
  { value: 2, label: "After 2 failed checks (recommended)" },
  { value: 3, label: "After 3 failed checks (fewest false alarms)" },
];

function Settings() {
  const { user, updateUser } = useAuth();

  const [form, setForm] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState({
    type: "",
    text: "",
  });

  useEffect(() => {
    let cancelled = false;

    api
      .get("/auth/me")
      .then(({ data }) => {
        if (cancelled) return;

        const u = data.user;

        setForm({
          name: u.name || "",
          organization: u.organization || "",
          alertEmail: u.alertEmail || u.email,
          alertThreshold: u.alertThreshold ?? 2,
          emailEnabled: u.emailEnabled !== false,
        });

        updateUser(u);
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(getErrorMessage(err, "Unable to load your settings."));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [updateUser]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));

    setMessage({ type: "", text: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSaving(true);
    setMessage({ type: "", text: "" });

    try {
      const { data } = await api.patch("/auth/me", {
        name: form.name.trim(),
        organization: form.organization.trim(),
        alertEmail: form.alertEmail.trim(),
        alertThreshold: Number(form.alertThreshold),
        emailEnabled: form.emailEnabled,
      });

      updateUser(data.user);

      toast.success("Settings saved successfully.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to save settings."));
    } finally {
      setSaving(false);
    }
  };

  if (loadError) {
    return <div className="banner error">{loadError}</div>;
  }

  if (!form) {
    return (
      <div className="page-loading">
        <Loader2 size={28} className="spin" />
        Loading settings…
      </div>
    );
  }

  return (
    <form className="settings-card" onSubmit={handleSubmit}>
      {/* ACCOUNT INFORMATION */}

      <div className="settings-section">
        <h3>Account Information</h3>

        <div className="form-group">
          <label htmlFor="organization">Name / Company / Organization</label>

          <input
            id="organization"
            type="text"
            name="organization"
            placeholder="Enter Name or company or organization name"
            value={form.organization}
            onChange={handleChange}
            maxLength={100}
          />
        </div>

        <div className="form-group">
          <label htmlFor="login-email">Login Email</label>

          <input
            id="login-email"
            type="email"
            value={user?.email || ""}
            disabled
          />

          <small>Your registered email address cannot be changed here.</small>
        </div>
      </div>

      {/* EMAIL ALERT SETTINGS */}

      <div className="settings-section">
        <h3>Email Alerts</h3>

        <label className="switch-row">
          <div>
            <strong>Send me email alerts</strong>

            <small>
              Get an email when a site goes down and when it recovers.
            </small>
          </div>

          <input
            type="checkbox"
            name="emailEnabled"
            checked={form.emailEnabled}
            onChange={handleChange}
          />
        </label>

        <div className="form-group">
          <label htmlFor="alert-email">Send alerts to</label>

          <input
            id="alert-email"
            type="email"
            name="alertEmail"
            value={form.alertEmail}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="alert-threshold">Mark a site as down</label>

          <select
            id="alert-threshold"
            name="alertThreshold"
            value={form.alertThreshold}
            onChange={handleChange}
          >
            {THRESHOLDS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>

          <small>
            Higher values avoid alerts caused by a single network blip.
          </small>
        </div>
      </div>

      {/* STATUS MESSAGE */}

      {message.text && (
        <div
          className={message.type === "success" ? "form-success" : "form-error"}
        >
          {message.text}
        </div>
      )}

      {/* SAVE BUTTON */}

      <div className="settings-actions">
        <button type="submit" className="primary-button" disabled={saving}>
          {saving ? <Loader2 size={16} className="spin" /> : <Save size={16} />}

          {saving ? "Saving..." : "Save changes"}
        </button>
      </div>
    </form>
  );
}

export default Settings;
