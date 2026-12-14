'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CuboidLogo } from '@cuboid/design-system';
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  ArrowRight,
  Loader2,
  Phone,
  ShieldCheck,
  KeyRound,
} from 'lucide-react';
import { useAuth, useAuthStore } from '@/features/auth';
import { DemoAccessCards } from '@/components/auth/DemoAccessCards';
import { NIGERIAN_STATES, normalizeNigerianPhone } from '@/lib/nigerian-fx';

export default function SignInPage() {
  const router = useRouter();
  const { signIn, error } = useAuth();
  const loginStore = useAuthStore((s) => s.login);

  const [authMode, setAuthMode] = useState<'phone' | 'email'>('phone');

  // Phone OTP state
  const [phone, setPhone] = useState('');
  const [otpRole, setOtpRole] = useState<'BROKER' | 'BDC_OPERATOR' | 'USER'>('BROKER');
  const [otpState, setOtpState] = useState<string>('Lagos');
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpSubmitting, setOtpSubmitting] = useState(false);

  // Email password state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError(null);
    setOtpSubmitting(true);
    try {
      const normalized = normalizeNigerianPhone(phone);
      const res = await fetch('/api/auth/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send', phone: normalized }),
      });
      const json = await res.json();
      if (!json.success) {
        setOtpError(json.error?.message || 'Unable to send OTP');
        return;
      }
      setChallengeToken(json.data.challengeToken);
      setDevOtpHint(json.data.devOtpPreview || null);
      if (json.data.devOtpPreview) setOtpCode(json.data.devOtpPreview);
    } catch {
      setOtpError('Network error sending OTP');
    } finally {
      setOtpSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challengeToken) return;
    setOtpError(null);
    setOtpSubmitting(true);
    try {
      const normalized = normalizeNigerianPhone(phone);
      const res = await fetch('/api/auth/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify',
          phone: normalized,
          otp: otpCode,
          challengeToken,
          role: otpRole,
          state: otpState,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setOtpError(json.error?.message || 'Invalid OTP');
        return;
      }
      loginStore(json.data.user, json.data.tokens);
      router.push(otpRole === 'BDC_OPERATOR' ? '/bdc' : otpRole === 'USER' ? '/app' : '/trade');
    } catch {
      setOtpError('Failed to verify OTP');
    } finally {
      setOtpSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const result = await signIn(email, password);
      if (result.success) {
        router.push('/trade');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center bg-[#05070D] px-4 pt-10 md:pt-16 pb-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <Link href="/" className="inline-flex items-center gap-3 mb-4">
            <CuboidLogo variant="mark" mode="light" width={40} height={40} />
            <span className="text-xl font-semibold text-[#F5F8FF]">CUBOID</span>
          </Link>
          <h1 className="text-2xl font-display font-medium text-[#F5F8FF] mb-1">
            Nigerian FX Desk Access
          </h1>
          <p className="text-sm text-[#AAB7D1]">
            Fast +234 OTP login for field brokers & CBN-licensed BDCs.
          </p>
        </div>

        {/* Auth Method Toggle */}
        <div className="grid grid-cols-2 gap-1.5 p-1 mb-5 rounded-2xl bg-[#0B1020] border border-white/[0.08]">
          <button
            type="button"
            onClick={() => setAuthMode('phone')}
            className={`min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              authMode === 'phone'
                ? 'bg-[#5E8DFF]/20 text-[#5E8DFF] border border-[#5E8DFF]/30'
                : 'text-[#AAB7D1] hover:text-white'
            }`}
          >
            <Phone className="w-3.5 h-3.5" />
            Phone OTP (+234)
          </button>
          <button
            type="button"
            onClick={() => setAuthMode('email')}
            className={`min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              authMode === 'email'
                ? 'bg-[#5E8DFF]/20 text-[#5E8DFF] border border-[#5E8DFF]/30'
                : 'text-[#AAB7D1] hover:text-white'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            Email & Password
          </button>
        </div>

        {authMode === 'phone' ? (
          <div className="p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.08] space-y-4">
            {otpError && (
              <div className="p-3 rounded-xl bg-[#F31260]/10 border border-[#F31260]/30 text-[#F31260] text-xs">
                {otpError}
              </div>
            )}

            {!challengeToken ? (
              <form onSubmit={handleSendOtp} className="space-y-3.5">
                <div>
                  <label htmlFor="ng-phone" className="block text-xs text-[#AAB7D1] mb-1.5">
                    Nigerian Mobile / WhatsApp Number
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#AAB7D1]" />
                    <input
                      id="ng-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0803 555 0101 or +234..."
                      required
                      className="w-full min-h-[48px] pl-10 pr-4 py-3 bg-white/[0.06] border border-white/[0.12] rounded-[14px] text-sm text-[#F5F8FF] placeholder-[#7183A6] focus:outline-none focus:border-[#5E8DFF]/60"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="otp-role" className="block text-xs text-[#AAB7D1] mb-1.5">
                      Desk Role
                    </label>
                    <select
                      id="otp-role"
                      value={otpRole}
                      onChange={(e) => setOtpRole(e.target.value as any)}
                      className="w-full min-h-[44px] px-3 bg-white/[0.06] border border-white/[0.12] rounded-[14px] text-xs text-[#F5F8FF] focus:outline-none focus:border-[#5E8DFF]/60"
                    >
                      <option value="BROKER" className="bg-[#0B1020]">Broker / Agent</option>
                      <option value="BDC_OPERATOR" className="bg-[#0B1020]">Licensed BDC</option>
                      <option value="USER" className="bg-[#0B1020]">End Buyer</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="otp-state" className="block text-xs text-[#AAB7D1] mb-1.5">
                      State
                    </label>
                    <select
                      id="otp-state"
                      value={otpState}
                      onChange={(e) => setOtpState(e.target.value)}
                      className="w-full min-h-[44px] px-3 bg-white/[0.06] border border-white/[0.12] rounded-[14px] text-xs text-[#F5F8FF] focus:outline-none focus:border-[#5E8DFF]/60"
                    >
                      {NIGERIAN_STATES.map((st) => (
                        <option key={st} value={st} className="bg-[#0B1020]">
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={otpSubmitting}
                  className="w-full min-h-[48px] py-3 bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/30 text-white text-sm font-medium rounded-[16px] hover:border-[#5E8DFF]/60 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {otpSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending OTP...
                    </>
                  ) : (
                    <>
                      Send WhatsApp / SMS OTP
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-3.5">
                <div className="p-3 rounded-xl bg-[#5E8DFF]/10 border border-[#5E8DFF]/25 text-xs text-[#AAB7D1]">
                  OTP sent to <span className="text-[#F5F8FF] font-mono">{normalizeNigerianPhone(phone)}</span>
                  {devOtpHint && (
                    <span className="block mt-1 text-[#17C964] font-mono">
                      Sandbox Code: {devOtpHint}
                    </span>
                  )}
                </div>

                <div>
                  <label htmlFor="otp-code" className="block text-xs text-[#AAB7D1] mb-1.5">
                    6-Digit OTP Code
                  </label>
                  <div className="relative">
                    <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#AAB7D1]" />
                    <input
                      id="otp-code"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="202604"
                      required
                      className="w-full min-h-[48px] pl-10 pr-4 py-3 bg-white/[0.06] border border-white/[0.12] rounded-[14px] text-sm font-mono tracking-widest text-[#F5F8FF] focus:outline-none focus:border-[#5E8DFF]/60"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setChallengeToken(null);
                      setOtpCode('');
                    }}
                    className="min-h-[48px] px-4 rounded-[16px] bg-white/[0.06] border border-white/[0.12] text-xs text-[#AAB7D1] hover:text-white"
                  >
                    Change Number
                  </button>
                  <button
                    type="submit"
                    disabled={otpSubmitting}
                    className="flex-1 min-h-[48px] py-3 bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/30 text-white text-sm font-medium rounded-[16px] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {otpSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                    Verify & Enter Desk
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <form onSubmit={handleEmailSubmit} className="space-y-4 p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.08]">
            {error && (
              <div className="p-3 rounded-xl bg-[#F31260]/10 border border-[#F31260]/30 text-[#F31260] text-xs">
                {error}
              </div>
            )}

            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#AAB7D1]" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                required
                disabled={submitting}
                className="w-full min-h-[48px] pl-11 pr-4 py-3 bg-white/[0.06] border border-white/[0.12] rounded-[14px] text-sm text-white placeholder-[#7183A6] focus:outline-none focus:border-[#5E8DFF]/50"
              />
            </div>

            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#AAB7D1]" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                required
                disabled={submitting}
                className="w-full min-h-[48px] pl-11 pr-12 py-3 bg-white/[0.06] border border-white/[0.12] rounded-[14px] text-sm text-white placeholder-[#7183A6] focus:outline-none focus:border-[#5E8DFF]/50"
              />
              <button
                type="button"
                aria-label="Toggle password visibility"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#AAB7D1] hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] py-3 bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/30 text-white text-sm font-medium rounded-[16px] flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Sign in <ArrowRight className="w-4 h-4" /></>}
            </button>
          </form>
        )}

        <p className="text-center text-[#AAB7D1] text-xs mt-5">
          New to Cuboid?{' '}
          <Link href="/signup" className="text-[#5E8DFF] hover:text-white">
            Create BDC / Agent account
          </Link>
        </p>
      </div>

      <div className="w-full max-w-5xl mt-8">
        <DemoAccessCards />
      </div>
    </div>
  );
}
