import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { GraduationCap, Lock, Mail, AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { getRoleHome } from '../../components/ProtectedRoute.jsx';
import { BackButton } from '../../components/BackButton.jsx';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      const from = location.state?.from?.pathname;
      navigate(from || getRoleHome(user.role), { replace: true });
    } catch (err) {
      if (!err.response) {
        setError('Cannot reach the API server. If the server is waking up, please wait 30 seconds and try again.');
      } else {
        setError(err.response?.data?.message || 'Unable to sign in. Please check your credentials.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] flex flex-col justify-center py-12 px-4 sm:px-6 relative">
      <div className="absolute top-6 left-6">
        <BackButton fallback="/" label="Back" />
      </div>
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center mb-8">
        <Link to="/" className="inline-flex items-center gap-2.5 mb-6">
          <div className="w-10 h-10 rounded-lg bg-[#0F1E36] text-[#FAF8F4] flex items-center justify-center">
            <GraduationCap className="w-6 h-6" />
          </div>
          <span className="font-editorial text-3xl text-[#0F1E36]">Athenaeum</span>
        </Link>
        <h1 className="text-3xl font-editorial text-[#0F1E36]">Welcome back</h1>
        <p className="mt-2 text-sm text-[#5B6472]">Sign in to access your courses and academic dashboard</p>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="card-luxury p-8">
          {error && (
            <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#5B6472] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#5B6472] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@university.edu"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E5E0D8] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5B6472]">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs font-medium text-[#1D4ED8] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#5B6472] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E5E0D8] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-[#0F1E36] hover:bg-[#1E3356] disabled:opacity-60 text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#5B6472]">
            New to Athenaeum?{' '}
            <Link to="/register" className="font-medium text-[#1D4ED8] hover:underline">
              Create a student account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
