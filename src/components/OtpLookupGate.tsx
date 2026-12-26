import { useEffect, useState } from 'react';
import { Lock, MessageCircle, ShieldCheck } from 'lucide-react';
import { buildBranchWhatsAppUrl, SALON_BRANCHES } from '../data/salonBranches';

interface OtpStatus {
  emailOtpAvailable: boolean;
  smsOtpAvailable: boolean;
  codeLength: number;
  expiresInMinutes: number;
}

interface OtpLookupGateProps {
  purpose: 'rewards' | 'booking';
  heading: string;
  description: string;
  whatsappContext: string;
}

export function OtpLookupGate({
  purpose,
  heading,
  description,
  whatsappContext,
}: OtpLookupGateProps) {
  const [status, setStatus] = useState<OtpStatus | null>(null);
  const [destination, setDestination] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'request' | 'verify' | 'verified'>('request');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/otp/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((json: OtpStatus | null) => {
        if (active) setStatus(json);
      })
      .catch(() => {
        if (active) {
          setStatus({
            emailOtpAvailable: false,
            smsOtpAvailable: false,
            codeLength: 6,
            expiresInMinutes: 5,
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const isEmailDestination = destination.includes('@');
  const otpAvailable = Boolean(status?.emailOtpAvailable);

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!destination.trim()) {
      setError('Please enter your email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/otp/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destination: destination.trim(),
          purpose,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
        code?: string;
      };
      if (!res.ok) {
        setError(
          json.message ||
            json.error ||
            'Online verification codes are not available right now. Please message our team on WhatsApp.',
        );
        return;
      }
      setNotice(
        json.message ||
          `A verification code has been sent to ${destination.trim()}.`,
      );
      setStep('verify');
    } catch {
      setError(
        'Could not send a verification code right now. Please message us on WhatsApp.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const res = await fetch('/api/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destination: destination.trim(),
          code: code.trim(),
          purpose,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        setError(json.message || json.error || 'That code is not valid.');
        return;
      }
      setStep('verified');
      setNotice(
        purpose === 'rewards'
          ? 'Your email is verified. For your privacy, stamp card balances are shared directly by our branch team on WhatsApp or at reception.'
          : 'Your email is verified. For your privacy, booking changes are confirmed directly by our branch team on WhatsApp or by phone.',
      );
    } catch {
      setError('Could not verify that code right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-3xl bg-white border border-[#171513]/12 p-6 sm:p-8 space-y-5 shadow-[0_18px_40px_-24px_rgba(13,12,11,0.14)]">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#F6E2E1] text-[#9B322C] flex items-center justify-center shrink-0">
          {step === 'verified' ? (
            <ShieldCheck className="w-5 h-5" />
          ) : (
            <Lock className="w-5 h-5" />
          )}
        </div>
        <div className="space-y-1">
          <h3 className="font-serif-editorial text-2xl sm:text-3xl text-[#171513]">
            {heading}
          </h3>
          <p className="text-sm text-[#171513]/75 leading-relaxed">
            {description}
          </p>
        </div>
      </div>

      {otpAvailable && step === 'request' && (
        <form onSubmit={handleRequestCode} className="space-y-3">
          <label className="block space-y-1.5 text-xs">
            <span className="uppercase tracking-[0.14em] text-[#171513]/70 font-medium">
              Email Address Used With the Salon
            </span>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                required
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="you@example.com"
                className="flex-1 h-12 px-4 rounded-xl border border-[#171513]/20 bg-[#F5EFE8]/40 text-sm focus:outline-none focus:border-[#9B322C]"
              />
              <button
                type="submit"
                disabled={loading || (destination.length > 0 && !isEmailDestination)}
                className="btn-luxury min-h-[48px] px-6 rounded-xl bg-[#171513] text-[#F5EFE8] text-xs tracking-[0.14em] uppercase font-medium hover:bg-[#9B322C] transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                {loading ? 'Sending...' : 'Send Verification Code'}
              </button>
            </div>
          </label>
        </form>
      )}

      {otpAvailable && step === 'verify' && (
        <form onSubmit={handleVerifyCode} className="space-y-3">
          <label className="block space-y-1.5 text-xs">
            <span className="uppercase tracking-[0.14em] text-[#171513]/70 font-medium">
              Enter 6-Digit Code Sent to {destination}
            </span>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className="flex-1 h-12 px-4 rounded-xl border border-[#171513]/20 bg-[#F5EFE8]/40 text-base tracking-[0.3em] font-mono focus:outline-none focus:border-[#9B322C]"
              />
              <button
                type="submit"
                disabled={loading || code.length < 6}
                className="btn-luxury min-h-[48px] px-6 rounded-xl bg-[#9B322C] text-[#F5EFE8] text-xs tracking-[0.14em] uppercase font-medium hover:bg-[#822823] transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                {loading ? 'Checking...' : 'Verify Code'}
              </button>
            </div>
          </label>
          <button
            type="button"
            onClick={() => {
              setStep('request');
              setCode('');
              setError(null);
            }}
            className="text-xs underline text-[#171513]/70 hover:text-[#9B322C]"
          >
            Use a different email address
          </button>
        </form>
      )}

      {!otpAvailable && status !== null && (
        <div className="p-4 rounded-2xl bg-[#F5EFE8] border border-[#171513]/10 text-sm text-[#171513]/80 leading-relaxed">
          To keep your personal details private, we do not show client records from just a phone number or booking reference. Online verification codes are not turned on yet, so please message your branch on WhatsApp and our team will help you directly.
        </div>
      )}

      {notice && (
        <div className="p-3.5 rounded-xl bg-[#E8D5C4]/50 border border-[#B99A78]/40 text-xs sm:text-sm text-[#171513]">
          {notice}
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-[#F6E2E1] border border-[#9B322C]/25 text-xs sm:text-sm text-[#9B322C]">
          {error}
        </div>
      )}

      <div className="pt-2 border-t border-[#171513]/10 space-y-3">
        <p className="text-xs uppercase tracking-[0.14em] text-[#A99586]">
          Message Your Branch on WhatsApp
        </p>
        <div className="flex flex-wrap gap-3">
          {SALON_BRANCHES.map((branch) => (
            <a
              key={branch.id}
              href={buildBranchWhatsAppUrl(
                branch.id,
                `Hi, I would like help with ${whatsappContext} at ${branch.shortName}.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-luxury min-h-[44px] px-5 py-2.5 rounded-xl bg-[#171513] text-[#F5EFE8] text-xs tracking-[0.14em] uppercase font-medium hover:bg-[#9B322C] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              <span>
                {branch.shortName} · {branch.whatsappDisplay}
              </span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
