import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginUser, registerUser, setAuthSession } from '../api';
import CarRoadAnimation from '../components/CarRoadAnimation';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ID_REGEX = /^[A-Za-z0-9-]{3,30}$/;

export default function AuthPage({ mode = 'login', onAuthSuccess }) {
  const isRegister = mode === 'register';
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    universityEmail: '',
    studentOrStaffId: '',
    contact: '',
    role: 'passenger',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!EMAIL_REGEX.test(form.universityEmail.trim())) {
      setError('Please enter a valid university email address.');
      return;
    }

    if (isRegister && !ID_REGEX.test(form.studentOrStaffId.trim())) {
      setError('Student/Staff ID must be 3-30 characters (letters, numbers, or hyphens).');
      return;
    }

    setLoading(true);
    try {
      const data = isRegister
        ? await registerUser(form)
        : await loginUser({
            universityEmail: form.universityEmail,
            password: form.password,
          });

      setAuthSession(data.token, data.user);
      if (onAuthSuccess) onAuthSuccess(data.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fillSampleLogin = (email) => {
    setForm((prev) => ({
      ...prev,
      universityEmail: email,
      password: 'SamplePass123',
    }));
    setError('');
  };

  return (
    <div className="auth-fullscreen-wrapper">
      {/* Full-screen moving car scenic background */}
      <CarRoadAnimation fullscreen />


            {/* Frosted-Glass Login / Signup Card */}
            <div className="card-ocean auth-glass-card">
              <div className="card-body p-4 p-xl-5">
                <div className="mb-3">
                  <span className="badge rounded-pill badge-ocean mb-2">
                    CUI Sahiwal Rideshare
                  </span>
                  <h2 className="fw-bold mb-1">
                    {isRegister ? 'Create Your Account' : 'Welcome Back'}
                  </h2>
                  <p className="text-muted small mb-0">
                    {isRegister
                      ? 'Join as a campus driver, passenger, or both.'
                      : 'Sign in to search rides or manage seat requests.'}
                  </p>
                </div>

              <div className="btn-group w-100 mb-4 p-1 bg-light rounded-3 border" role="group">
                <Link
                  to="/login"
                  className={`btn btn-sm rounded-2 fw-semibold ${
                    !isRegister ? 'btn-ocean' : 'btn-light text-secondary border-0'
                  }`}
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className={`btn btn-sm rounded-2 fw-semibold ${
                    isRegister ? 'btn-ocean' : 'btn-light text-secondary border-0'
                  }`}
                >
                  Register
                </Link>
              </div>

              {error && <div className="alert alert-danger py-2 small">{error}</div>}

              <form onSubmit={handleSubmit}>
                {isRegister && (
                  <>
                    <div className="mb-3">
                      <label className="form-label small fw-semibold">Full Name</label>
                      <input
                        type="text"
                        className="form-control"
                        name="name"
                        placeholder="e.g. Ali Raza"
                        value={form.name}
                        onChange={handleChange}
                        required
                      />
                    </div>

                    <div className="row g-2 mb-3">
                      <div className="col-6">
                        <label className="form-label small fw-semibold">Student / Staff ID</label>
                        <input
                          type="text"
                          className="form-control"
                          name="studentOrStaffId"
                          placeholder="e.g. FA22-BCS-045"
                          value={form.studentOrStaffId}
                          onChange={handleChange}
                          required
                        />
                      </div>
                      <div className="col-6">
                        <label className="form-label small fw-semibold">Contact Number</label>
                        <input
                          type="text"
                          className="form-control"
                          name="contact"
                          placeholder="0300-1234567"
                          value={form.contact}
                          onChange={handleChange}
                          required
                        />
                      </div>
                    </div>

                    <div className="mb-3">
                      <label className="form-label small fw-semibold">Role</label>
                      <select
                        className="form-select"
                        name="role"
                        value={form.role}
                        onChange={handleChange}
                      >
                        <option value="passenger">Passenger (Find &amp; book seats)</option>
                        <option value="driver">Driver (Offer rides &amp; approve seats)</option>
                        <option value="both">Both (Offer rides &amp; book seats)</option>
                      </select>
                    </div>
                  </>
                )}

                <div className="mb-3">
                  <label className="form-label small fw-semibold">University Email</label>
                  <input
                    type="email"
                    className="form-control"
                    name="universityEmail"
                    placeholder="name@students.cuisahiwal.edu.pk"
                    value={form.universityEmail}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label small fw-semibold">Password</label>
                  <input
                    type="password"
                    className="form-control"
                    name="password"
                    placeholder="Minimum 6 characters"
                    minLength={6}
                    value={form.password}
                    onChange={handleChange}
                    required
                  />
                </div>

                {isRegister && (
                  <p className="text-muted small mb-3">
                    Note: Basic email and ID format validation is applied for this MVP without official COMSATS institutional verification.
                  </p>
                )}

                <div className="d-grid">
                  <button type="submit" className="btn btn-ocean py-2" disabled={loading}>
                    {loading
                      ? 'Please wait...'
                      : isRegister
                      ? 'Create Account'
                      : 'Sign In to Dashboard'}
                  </button>
                </div>
              </form>

              {!isRegister && (
                <div className="mt-4 pt-3 border-top">
                  <div className="small text-muted fw-semibold mb-2">
                    Quick-fill Sample Accounts (if seeded):
                  </div>
                  <div className="d-flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="quick-chip"
                      onClick={() => fillSampleLogin('ayesha.sample@students.cuisahiwal.edu.pk')}
                    >
                      Driver
                    </button>
                    <button
                      type="button"
                      className="quick-chip"
                      onClick={() => fillSampleLogin('sana.sample@students.cuisahiwal.edu.pk')}
                    >
                      Passenger
                    </button>
                    <button
                      type="button"
                      className="quick-chip"
                      onClick={() => fillSampleLogin('bilal.sample@students.cuisahiwal.edu.pk')}
                    >
                      Both
                    </button>
                  </div>
                </div>
              )}
              </div>
            </div>
          </div>
  );
}
