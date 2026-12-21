import { useState } from "react";
import { X, Globe, Clock, Plus, Save, Loader2 } from "lucide-react";

import { getErrorMessage } from "../utils/format";

// Must match the intervals the API accepts.
const INTERVALS = [1, 5, 10];

function AddMonitorModal({ monitor = null, onClose, onSubmit }) {
  const isEdit = Boolean(monitor);

  const [formData, setFormData] = useState({
    name: monitor?.name ?? "",
    url: monitor?.url ?? "",
    intervalMinutes: monitor?.intervalMinutes ?? 5,
    expectedText: monitor?.expectedText ?? "",
  });

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const payload = {
      name: formData.name.trim(),
      url: formData.url.trim(),
      intervalMinutes: Number(formData.intervalMinutes),
      expectedText: formData.expectedText.trim(),
    };

    if (payload.name.length < 2) {
      setError("Please enter a monitor name (at least 2 characters).");
      return;
    }

    try {
      const parsedUrl = new URL(payload.url);

      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        setError("Only HTTP and HTTPS URLs are supported.");
        return;
      }
    } catch {
      setError("Please enter a valid URL, including https://");
      return;
    }

    let body = payload;

    if (isEdit) {
      body = Object.fromEntries(
        Object.entries(payload).filter(
          ([key, value]) => value !== monitor[key],
        ),
      );

      if (Object.keys(body).length === 0) {
        onClose();
        return;
      }
    }

    setSubmitting(true);

    try {
      await onSubmit(body);
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to save the monitor. Please try again."),
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={submitting ? undefined : onClose}>
      <div
        className="add-monitor-modal"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2>{isEdit ? "Edit Monitor" : "Add New Monitor"}</h2>
            <p>
              {isEdit
                ? "Update the settings for this monitor."
                : "Start monitoring your website or API."}
            </p>
          </div>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label htmlFor="monitor-name">Monitor Name</label>

              <div className="input-wrapper">
                <Globe size={18} />

                <input
                  id="monitor-name"
                  type="text"
                  name="name"
                  placeholder="e.g. Portfolio Website"
                  value={formData.name}
                  onChange={handleChange}
                  maxLength={60}
                  required
                  autoFocus
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="monitor-url">Website / API URL</label>

              <input
                id="monitor-url"
                type="url"
                name="url"
                placeholder="https://example.com"
                value={formData.url}
                onChange={handleChange}
                required
              />

              <small>Enter the complete URL including https://</small>
            </div>

            <div className="form-group">
              <label htmlFor="monitor-interval">Check Interval</label>

              <div className="input-wrapper">
                <Clock size={18} />

                <select
                  id="monitor-interval"
                  name="intervalMinutes"
                  value={formData.intervalMinutes}
                  onChange={handleChange}
                >
                  {INTERVALS.map((minutes) => (
                    <option key={minutes} value={minutes}>
                      Every {minutes} {minutes === 1 ? "minute" : "minutes"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="monitor-text">
                Expected Text <span>(Optional)</span>
              </label>

              <input
                id="monitor-text"
                type="text"
                name="expectedText"
                placeholder="e.g. status: ok"
                value={formData.expectedText}
                onChange={handleChange}
                maxLength={500}
              />

              <small>
                Mark the site as down if the response doesn't contain this text.
              </small>
            </div>

            {error && <div className="form-error">{error}</div>}
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="cancel-btn"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>

            <button type="submit" className="submit-btn" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={17} className="spin" />
                  {isEdit ? "Saving..." : "Adding..."}
                </>
              ) : isEdit ? (
                <>
                  <Save size={17} />
                  Save Changes
                </>
              ) : (
                <>
                  <Plus size={18} />
                  Add Monitor
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddMonitorModal;
