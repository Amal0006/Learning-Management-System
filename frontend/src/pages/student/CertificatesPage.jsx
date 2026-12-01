import { useEffect, useState } from 'react';
import { Award, Download, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';

export default function CertificatesPage() {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/certificates/my')
      .then((res) => setCertificates(res.data?.data?.certificates || []))
      .finally(() => setLoading(false));
  }, []);

  const handleDownloadPdf = async (certificateId) => {
    const response = await api.get(`/certificates/${certificateId}/pdf`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Certificate-${certificateId}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout title="Earned Certificates">
      {loading ? (
        <div className="p-12 text-center text-sm text-[#5B6472]">Loading certificates...</div>
      ) : certificates.length === 0 ? (
        <div className="card-luxury p-12 text-center space-y-2">
          <Award className="w-10 h-10 text-[#5B6472] mx-auto" />
          <h3 className="font-semibold text-lg">No certificates earned yet</h3>
          <p className="text-sm text-[#5B6472]">Complete 100% of a course’s lessons and pass its quizzes to earn a certificate.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {certificates.map((cert) => (
            <div key={cert._id} className="card-luxury p-6 border-t-4 border-t-[#1D4ED8] space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-mono text-[#5B6472]">{cert.certificateId}</span>
                  <h3 className="text-2xl font-editorial mt-1">{cert.courseName}</h3>
                  <p className="text-sm text-[#5B6472]">Instructor: {cert.instructorName}</p>
                </div>
                <Award className="w-8 h-8 text-[#1D4ED8] shrink-0" />
              </div>
              <p className="text-xs text-[#5B6472]">
                Completed on {new Date(cert.completionDate).toLocaleDateString()}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  onClick={() => handleDownloadPdf(cert.certificateId)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F1E36] text-white text-xs font-medium cursor-pointer"
                >
                  <Download className="w-4 h-4" /> Download PDF
                </button>
                <Link
                  to="/verify-certificate"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E5E0D8] text-xs font-medium"
                >
                  <ExternalLink className="w-4 h-4" /> Verify
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
