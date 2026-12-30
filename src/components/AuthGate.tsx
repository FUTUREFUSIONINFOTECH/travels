import React, {useState} from 'react';
import {Lock, Phone, User, ShieldCheck, Car, ArrowRight} from 'lucide-react';
import type {Role, Driver, CustomerUser} from '../types';

interface AuthGateProps {
  role: Role;
  drivers: Driver[];
  customers: CustomerUser[];
  onAuthenticated: (role: Role, user: any) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  role,
  drivers,
  customers,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [dUsername, setDUsername] = useState('');
  const [dLicense, setDLicense] = useState('');
  const [dAadhaar, setDAadhaar] = useState('');
  const [dBankAcc, setDBankAcc] = useState('');
  const [identifier, setIdentifier] = useState(
    role === 'Admin' ? 'admin' : role === 'Driver' ? 'ramesh' : 'arun@travelsgo.demo',
  );
  const [password, setPassword] = useState(
    role === 'Admin' ? 'admin123' : role === 'Driver' ? '1234' : 'demo123',
  );
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Sync defaults when role switches
  React.useEffect(() => {
    setError('');
    setMode('signin');
    if (role === 'Admin') {
      setIdentifier('admin');
      setPassword('admin123');
    } else if (role === 'Driver') {
      setIdentifier(drivers[0]?.username || 'ramesh');
      setPassword('1234');
    } else {
      setIdentifier(customers[0]?.email || 'arun@travelsgo.demo');
      setPassword('demo123');
    }
  }, [role, drivers, customers]);

  const tryOfflineLogin = (
    targetRole: Role,
    idVal: string,
    pwVal: string,
  ): boolean => {
    const cleanId = idVal.trim().toLowerCase();
    if (targetRole === 'Admin') {
      if (cleanId === 'admin' && pwVal.trim().length > 0) {
        onAuthenticated('Admin', {id: 'ADMIN-1', name: 'Super Admin'});
        return true;
      }
      return false;
    }
    if (targetRole === 'Driver') {
      const matched = drivers.find(
        (d) => d.username.toLowerCase() === cleanId || d.phone.replace(/\s+/g, '') === idVal.replace(/\s+/g, ''),
      );
      if (matched) {
        onAuthenticated('Driver', matched);
        return true;
      }
      return false;
    }
    const matchedCust = customers.find(
      (c) =>
        c.email.toLowerCase() === cleanId ||
        c.phone.replace(/\s+/g, '') === idVal.replace(/\s+/g, ''),
    );
    if (matchedCust) {
      onAuthenticated('Customer', matchedCust);
      return true;
    }
    return false;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (role === 'Customer' && mode === 'signup') {
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          setError('Customer registration requires an internet connection. Use demo sign-in while offline.');
          return;
        }
        const res = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({name, phone, email, password}),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Registration failed');
          return;
        }
        onAuthenticated('Customer', data.user);
      } else if (role === 'Driver' && mode === 'signup') {
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          setError('Driver registration requires an internet connection.');
          return;
        }
        const res = await fetch('/api/auth/driver-signup', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            name,
            phone,
            username: dUsername,
            password,
            licenseNumber: dLicense,
            aadhaarNumber: dAadhaar,
            bankAccountNumber: dBankAcc,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Driver registration failed');
          return;
        }
        onAuthenticated('Driver', data.user);
      } else {
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          if (tryOfflineLogin(role, identifier, password)) return;
          setError('No cached offline account matches these credentials.');
          return;
        }
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({role, identifier, password}),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Sign in failed');
          return;
        }
        onAuthenticated(role, data.user);
      }
    } catch {
      if (mode === 'signin' && tryOfflineLogin(role, identifier, password)) {
        return;
      }
      setError('Unable to reach server. Please try again when internet returns.');
    } finally {
      setLoading(false);
    }
  };

  const quickLoginDriver = async (username: string) => {
    setIdentifier(username);
    setPassword('1234');
    setError('');
    setLoading(true);
    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (tryOfflineLogin('Driver', username, '1234')) return;
      }
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({role: 'Driver', identifier: username, password: '1234'}),
      });
      const data = await res.json();
      if (res.ok) onAuthenticated('Driver', data.user);
      else setError(data.error || 'Login failed');
    } catch {
      if (!tryOfflineLogin('Driver', username, '1234')) {
        setError('Unable to reach server.');
      }
    } finally {
      setLoading(false);
    }
  };

  const quickDemoLogin = async () => {
    setError('');
    setLoading(true);
    const idVal =
      role === 'Admin'
        ? 'admin'
        : role === 'Driver'
          ? drivers[0]?.username || 'ramesh'
          : customers[0]?.email || 'arun@travelsgo.demo';
    const pwVal = role === 'Admin' ? 'admin123' : role === 'Driver' ? '1234' : 'demo123';
    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (tryOfflineLogin(role, idVal, pwVal)) return;
      }
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({role, identifier: idVal, password: pwVal}),
      });
      const data = await res.json();
      if (res.ok) onAuthenticated(role, data.user);
      else setError(data.error || 'Demo login failed');
    } catch {
      if (!tryOfflineLogin(role, idVal, pwVal)) {
        setError('Unable to reach server.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-7 max-w-md w-full mx-auto shadow-[0_18px_46px_-18px_rgba(15,23,42,0.16)]">
      <div className="flex items-center gap-3.5 mb-5">
        <div className="w-11 h-11 rounded-xl bg-[var(--tg-primary)] text-white flex items-center justify-center shrink-0 shadow-xs">
          {role === 'Admin' ? (
            <ShieldCheck className="w-5 h-5" />
          ) : role === 'Driver' ? (
            <Car className="w-5 h-5" />
          ) : (
            <User className="w-5 h-5" />
          )}
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F172A] tracking-tight">
            {role === 'Admin'
              ? 'Super App Console'
              : role === 'Driver'
                ? mode === 'signup'
                  ? 'Driver Registration'
                  : 'Driver Mobile App'
                : mode === 'signup'
                  ? 'Create Customer Account'
                  : 'Customer Web & App Sign In'}
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5 leading-snug">
            {role === 'Driver'
              ? mode === 'signup'
                ? 'Register with license & bank details to start receiving trips'
                : 'Sign in or register as a verified driver'
              : role === 'Admin'
                ? 'Fleet registry, owner rentals, KYC & dispatch'
                : 'Book rides on Website or Mobile App'}
          </p>
        </div>
      </div>

      {(role === 'Customer' || role === 'Driver') && (
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError('');
            }}
            className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'signin'
                ? 'bg-white text-[#111B2B] shadow-xs'
                : 'text-[#64748B] hover:text-[#111B2B]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'signup'
                ? 'bg-white text-[#111B2B] shadow-xs'
                : 'text-[#64748B] hover:text-[#111B2B]'
            }`}
          >
            {role === 'Driver' ? 'Register Driver' : 'Sign Up'}
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {role === 'Customer' && mode === 'signup' ? (
          <>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50/60 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--tg-accent)] focus:bg-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">
                Mobile Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 00000"
                  className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50/60 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--tg-accent)] focus:bg-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#475569] mb-1">
                Email Address (optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50/60 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--tg-accent)] focus:bg-white"
              />
            </div>
          </>
        ) : role === 'Driver' && mode === 'signup' ? (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Driver name"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50/60 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--tg-accent)] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98..."
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50/60 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--tg-accent)] focus:bg-white"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Username *
                </label>
                <input
                  type="text"
                  required
                  value={dUsername}
                  onChange={(e) => setDUsername(e.target.value)}
                  placeholder="e.g. karthik"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50/60 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--tg-accent)] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  License No. *
                </label>
                <input
                  type="text"
                  required
                  value={dLicense}
                  onChange={(e) => setDLicense(e.target.value)}
                  placeholder="TN67 2020..."
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50/60 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--tg-accent)] focus:bg-white"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Aadhaar No.
                </label>
                <input
                  type="text"
                  value={dAadhaar}
                  onChange={(e) => setDAadhaar(e.target.value)}
                  placeholder="Optional now"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50/60 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--tg-accent)] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1">
                  Bank Account
                </label>
                <input
                  type="text"
                  value={dBankAcc}
                  onChange={(e) => setDBankAcc(e.target.value)}
                  placeholder="For payouts"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50/60 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--tg-accent)] focus:bg-white"
                />
              </div>
            </div>
          </>
        ) : (
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">
              {role === 'Driver'
                ? 'Driver Username'
                : role === 'Admin'
                  ? 'Admin Username'
                  : 'Phone or Email'}
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={
                  role === 'Driver' ? 'e.g. ramesh' : role === 'Admin' ? 'admin' : 'Email or phone'
                }
                className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50/60 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--tg-accent)] focus:bg-white"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#475569] mb-1">
            Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50/60 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--tg-accent)] focus:bg-white"
            />
          </div>
        </div>

        {error && (
          <p className="text-xs text-[#DC2626] bg-red-50 border border-red-200/80 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-11 rounded-xl bg-[var(--tg-accent)] hover:bg-[var(--tg-accent-hover)] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
        >
          <span>
            {loading
              ? 'Please wait...'
              : mode === 'signup'
                ? 'Register & Continue'
                : 'Sign In'}
          </span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      <div className="mt-4 pt-4 border-t border-slate-100">
        {role === 'Driver' ? (
          <div>
            <p className="text-[11px] font-medium text-[#64748B] mb-2">
              Quick demo sign in (Super Admin registered drivers):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {drivers.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => quickLoginDriver(d.username)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-[#111B2B] transition-colors cursor-pointer"
                >
                  {d.name.split(' ')[0]} ({d.username})
                </button>
              ))}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={quickDemoLogin}
            className="w-full h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#111B2B] transition-colors cursor-pointer"
          >
            {role === 'Admin'
              ? 'One-Click Demo Admin Login (admin / admin123)'
              : 'One-Click Demo Customer Login (Arun Kumar)'}
          </button>
        )}
      </div>
    </div>
  );
};
