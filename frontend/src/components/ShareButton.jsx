import { useState } from 'react';
import { Share2, Check } from 'lucide-react';

export function ShareButton({ label = 'Share', className = '' }) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (_err) {
      // Clipboard API fallback not needed if unavailable
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E0D8] bg-white text-xs sm:text-sm font-medium text-[#0F1E36] hover:bg-[#F2EFE9] transition-colors cursor-pointer ${className}`}
    >
      {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
      <span>{copied ? 'Link Copied' : label}</span>
    </button>
  );
}
