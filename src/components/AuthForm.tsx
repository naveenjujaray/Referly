import React, { useState } from 'react';
import { triggerAuthChange } from '../lib/auth';
import { useToast } from './ToastContainer';
import { Mail, Lock, User as UserIcon, ArrowRight, Loader2 } from 'lucide-react';

export function AuthForm() {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const passwordRules = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /\d/.test(password),
    special: /[!@#$%^&*()_+={}\[\]|\\:;"'<>,.?/-]/.test(password)
  };
  const passwordValid = Object.values(passwordRules).every(Boolean);
  const passwordsMatch = !!password && !!confirmPassword && password === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError('');
    setPasswordError('');
    
    if (!email || !password) {
      showToast('error', 'Please fill in all required fields');
      return;
    }
    if (!isLogin) {
      if (!name) {
        showToast('error', 'Please provide a name');
        return;
      }
      if (!passwordValid) {
        return;
      }
      if (!passwordsMatch) {
        showToast('error', 'Passwords do not match');
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/signup';
      const body = isLogin ? { email, password } : { name, email, password };
      
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      
      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (err) {
        throw new Error(text || "Server Error (Invalid JSON response)");
      }
      
      if (!res.ok) {
        if (data.error === "No account found with this email") {
          setEmailError(data.error);
          return;
        }
        if (data.error === "Incorrect password") {
          setPasswordError(data.error);
          return;
        }
        throw new Error(data.error || 'Authentication failed');
      }

      localStorage.setItem('jwt', data.token);
      if (!isLogin) {
        showToast('success', 'Account created successfully!');
      }
      
      // We manually fetch user via our mock or just trigger change
      triggerAuthChange({
        uid: data.user.id,
        email: data.user.email,
        displayName: data.user.name,
      });

    } catch (e: any) {
      showToast('error', e.message || 'Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} className="space-y-4">
        {!isLogin && (
          <div className="relative">
            <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 pl-11 pr-4 bg-slate-50 dark:bg-slate-950/50 text-sm rounded-xl outline-none border border-slate-200 dark:border-slate-800 focus:border-[#2563eb] focus:ring-2 focus:ring-blue-500/20 text-slate-800 dark:text-slate-100 transition-all font-sans"
              disabled={loading}
            />
          </div>
        )}
        
        <div>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setEmailError('');
              }}
              className={`w-full h-11 pl-11 pr-4 bg-slate-50 dark:bg-slate-950/50 text-sm rounded-xl outline-none border focus:ring-2 focus:ring-blue-500/20 transition-all font-sans ${
                emailError
                  ? 'border-red-500 text-red-500 dark:text-red-400 focus:border-red-500'
                  : 'border-slate-200 dark:border-slate-800 focus:border-[#2563eb] text-slate-800 dark:text-slate-100'
              }`}
              disabled={loading}
            />
          </div>
          {emailError && <p className="mt-1 ml-1 text-xs text-red-500">{emailError}</p>}
        </div>

        <div>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setPasswordError('');
              }}
              className={`w-full h-11 pl-11 pr-4 bg-slate-50 dark:bg-slate-950/50 text-sm rounded-xl outline-none border focus:ring-2 focus:ring-blue-500/20 transition-all font-sans ${
                passwordError
                  ? 'border-red-500 text-red-500 dark:text-red-400 focus:border-red-500'
                  : 'border-slate-200 dark:border-slate-800 focus:border-[#2563eb] text-slate-800 dark:text-slate-100'
              }`}
              disabled={loading}
            />
          </div>
          {passwordError && <p className="mt-1 ml-1 text-xs text-red-500">{passwordError}</p>}
          
          {!isLogin && (
            <div className="mt-2 px-1 text-xs space-y-1 text-slate-600 dark:text-slate-400">
              <div className={`flex items-center gap-1.5 transition-colors ${passwordRules.length ? 'text-green-600 dark:text-green-400' : ''}`}>
                <span className="w-3 inline-block">{passwordRules.length ? '✓' : '•'}</span> At least 8 characters
              </div>
              <div className={`flex items-center gap-1.5 transition-colors ${passwordRules.uppercase ? 'text-green-600 dark:text-green-400' : ''}`}>
                <span className="w-3 inline-block">{passwordRules.uppercase ? '✓' : '•'}</span> One uppercase letter
              </div>
              <div className={`flex items-center gap-1.5 transition-colors ${passwordRules.lowercase ? 'text-green-600 dark:text-green-400' : ''}`}>
                <span className="w-3 inline-block">{passwordRules.lowercase ? '✓' : '•'}</span> One lowercase letter
              </div>
              <div className={`flex items-center gap-1.5 transition-colors ${passwordRules.number ? 'text-green-600 dark:text-green-400' : ''}`}>
                <span className="w-3 inline-block">{passwordRules.number ? '✓' : '•'}</span> One number
              </div>
              <div className={`flex items-center gap-1.5 transition-colors ${passwordRules.special ? 'text-green-600 dark:text-green-400' : ''}`}>
                <span className="w-3 inline-block">{passwordRules.special ? '✓' : '•'}</span> One special character
              </div>
            </div>
          )}
        </div>

        {!isLogin && (
          <div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
              <input
                type="password"
                placeholder="Confirm Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={`w-full h-11 pl-11 pr-4 bg-slate-50 dark:bg-slate-950/50 text-sm rounded-xl outline-none border transition-all font-sans ${
                  confirmPassword && !passwordsMatch
                    ? 'border-red-500 text-red-500 dark:text-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                    : confirmPassword && passwordsMatch
                    ? 'border-green-500 text-green-700 dark:text-green-300 focus:border-green-500 focus:ring-2 focus:ring-green-500/20'
                    : 'border-slate-200 dark:border-slate-800 focus:border-[#2563eb] focus:ring-2 focus:ring-blue-500/20 text-slate-800 dark:text-slate-100'
                }`}
                disabled={loading}
              />
            </div>
            {confirmPassword && (
              <p className={`mt-1 ml-1 text-xs ${passwordsMatch ? 'text-green-600 dark:text-green-400' : 'text-red-500'}`}>
                {passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
              </p>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || (!isLogin && (!passwordValid || !passwordsMatch || !name || !email))}
          className="w-full flex items-center justify-center gap-2 bg-[#2563eb] hover:bg-blue-700 text-white font-bold text-sm h-11 rounded-xl shadow-md hover:shadow-blue-500/20 active:scale-98 transition-all disabled:opacity-70 disabled:pointer-events-none"
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <>
              <span>{isLogin ? 'Login to Referly' : 'Create Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <div className="mt-6 text-center">
        <button
          type="button"
          onClick={() => {
            setIsLogin(!isLogin);
            setEmailError('');
            setPasswordError('');
            setPassword('');
            setConfirmPassword('');
          }}
          disabled={loading}
          className="text-sm font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300 transition-colors"
        >
          {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Login"}
        </button>
      </div>
    </div>
  );
}
