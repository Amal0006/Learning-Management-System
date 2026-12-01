import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Search, CheckCircle2, AlertCircle, GraduationCap } from 'lucide-react';
import api from '../services/api.js';

export default function VerifyCertificatePage() {
  const [certId, setCertId] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!certId.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const { data } = await api.get(`/certificates/verify/${certId.trim()}`);
      setResult(data.data.certificate);
    } catch (err) {
      setError(err.response?.data?.message || 'Certificate not found');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] px-6 py-12">
      <div className="max-w-xl mx-auto">
        <Link to="/" className="inline-flex items-center gap-2 mb-8">
          <div className="w-8 h-8 rounded-lg bg-[#0F1E36] text-white flex items-center justify-center">
            <GraduationCap className="w-5 h-5" />
          </div>
          <span className="font-editorial text-2xl">Athenaeum</span>
        </Link>

        <div className="card-luxury p-8">
          <div className="flex items-center gap-2.5 mb-2">
            <Award className="w-6 h-6 text-[#1D4ED8]" />
            <h1 className="text-3xl font-editorial">Verify Certificate</h1>
          </div>
          <p className="text-sm text-[#5B6472] mb-6">
            Enter a unique Athenaeum Certificate ID to confirm its authenticity.
          </p>

          <form onSubmit={handleVerify} className="flex gap-2 mb-6">
            <input
              type="text"
              required
              value={certId}
              onChange={(e) => setCertId(e.target.value)}
              placeholder="e.g. ATH-A1B2C3D4-1234"
              className="flex-1 px-4 py-2.5 rounded-lg border border-[#E5E0D8] text-sm font-mono"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-lg bg-[#0F1E36] text-white text-sm font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Search className="w-4 h-4" /> Verify
            </button>
          </form>

          {error && (
            <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div className="p-5 rounded-lg bg-emerald-50 border border-emerald-200 space-y-2">
              <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                <span>Valid Certificate</span>
              </div>
              <p className="text-sm"><strong>Recipient:</strong> {result.studentName}</p>
              <p className="text-sm"><strong>Course:</strong> {result.courseName}</p>
              <p className="text-sm"><strong>Instructor:</strong> {result.instructorName}</p>
              <p className="text-sm">
                <strong>Issued:</strong> {new Date(result.completionDate).toLocaleDateString()}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
