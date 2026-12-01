import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function WakeupBanner() {
  const { serverWaking } = useAuth();
  if (!serverWaking) return null;

  return (
    <div className="bg-[#0F1E36] text-[#FAF8F4] px-4 py-2.5 text-xs sm:text-sm flex items-center justify-center gap-2">
      <Loader2 className="w-4 h-4 animate-spin text-[#60A5FA]" />
      <span>Waking up the server (free-tier cold start). This may take up to 30–50 seconds...</span>
    </div>
  );
}
