import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck, Mail, Lock, Loader2 } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../utils/format";
import { toast } from "react-toastify";

function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    organization: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (form.password.length > 72) {
      setError("Password must be 72 characters or fewer.");
      return;
    }

    if (form.password !== form.confirm) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      await register({
        organization: form.organization.trim(),
        email: form.email.trim(),
        password: form.password,
      });

      toast.success(
        "Registration successful! Please check your Gmail and click the verification link before logging in.",
        { autoClose: 8000 },
      );

      navigate("/login", { replace: true });
    } catch (err) {
      toast.error(
        getErrorMessage(
          err,
          "Unable to create your account. Please try again.",
        ),
      );

      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="logo-icon">
            <ShieldCheck size={25} />
          </div>
          <h1>PingGuard</h1>
        </div>

        <h2>Create your account</h2>
        <p className="auth-subtitle">
          Get alerted the moment a website goes down.
        </p>

        <form onSubmit={handleSubmit}>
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
            <label htmlFor="email">Email</label>

            <div className="input-wrapper">
              <Mail size={18} />
              <input
                id="email"
                type="email"
                name="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                autoComplete="email"
                required
                autoFocus
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>

            <div className="input-wrapper">
              <Lock size={18} />
              <input
                id="password"
                type="password"
                name="password"
                placeholder="At least 8 characters"
                value={form.password}
                onChange={handleChange}
                autoComplete="new-password"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="confirm">Confirm password</label>

            <div className="input-wrapper">
              <Lock size={18} />
              <input
                id="confirm"
                type="password"
                name="confirm"
                placeholder="Repeat your password"
                value={form.confirm}
                onChange={handleChange}
                autoComplete="new-password"
                required
              />
            </div>
          </div>

          {error && <div className="form-error">{error}</div>}

          <button
            type="submit"
            className="primary-button auth-submit"
            disabled={submitting}
          >
            {submitting && <Loader2 size={17} className="spin" />}
            {submitting ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
