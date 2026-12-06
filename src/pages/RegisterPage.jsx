import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Flame, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../api/client';

const INITIAL_FORM = {
  name: '',
  email: '',
  contactNumber: '',
  sector: '',
  departmentName: '',
  institutionName: '',
  password: '',
  confirmPassword: '',
};

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim() || !form.email.trim() || !form.password) {
      setError('Full name, email address, and password are required.');
      return;
    }

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        contactNumber: form.contactNumber.trim() || undefined,
        sector: form.sector || undefined,
        departmentName: form.departmentName.trim() || undefined,
        institutionName: form.institutionName.trim() || undefined,
      };
      const result = await register(payload);
      if (result?.token) {
        navigate('/', { replace: true });
      } else {
        navigate('/login', { replace: true });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card auth-card-wide">
        <div className="auth-header">
          <div className="auth-logo">
            <Flame size={22} />
          </div>
          <h1>Create an Account</h1>
          <p>Register for access to India wildfire coordinate & area risk predictions.</p>
        </div>

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="reg-name">Full Name *</label>
              <input
                id="reg-name"
                type="text"
                placeholder="Dr. Aarav Sharma"
                value={form.name}
                onChange={handleChange('name')}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-email">Email Address *</label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                placeholder="aarav@institute.gov.in"
                value={form.email}
                onChange={handleChange('email')}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-contact">Contact Number</label>
              <input
                id="reg-contact"
                type="tel"
                placeholder="+91 98765 43210"
                value={form.contactNumber}
                onChange={handleChange('contactNumber')}
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-sector">Sector</label>
              <select id="reg-sector" value={form.sector} onChange={handleChange('sector')}>
                <option value="">Select sector (optional)</option>
                <option value="Govt">Govt</option>
                <option value="Private">Private</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="reg-department">Department Name</label>
              <input
                id="reg-department"
                type="text"
                placeholder="Forestry & Remote Sensing"
                value={form.departmentName}
                onChange={handleChange('departmentName')}
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-institution">Institution / Organization</label>
              <input
                id="reg-institution"
                type="text"
                placeholder="Forest Survey of India"
                value={form.institutionName}
                onChange={handleChange('institutionName')}
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-password">Password * (min 6 chars)</label>
              <input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                placeholder="Minimum 6 characters"
                value={form.password}
                onChange={handleChange('password')}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="reg-confirm-password">Confirm Password *</label>
              <input
                id="reg-confirm-password"
                type="password"
                autoComplete="new-password"
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={handleChange('confirmPassword')}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="auth-footer">
          <span>Already have an account?</span>{' '}
          <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
}
