import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Check, Copy, CheckSquare } from 'lucide-react';
import { Contact } from '../types';
import { useToast } from './ToastContainer';
import { db, doc, updateDoc, serverTimestamp } from '../lib/db';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (contactData: any) => Promise<void>;
  contact?: Contact | null; // If valid, we are in Edit Mode
  existingCompanies?: string[];
}

export const ContactModal: React.FC<ContactModalProps> = ({
  isOpen,
  onClose,
  onSave,
  contact = null,
  existingCompanies = [],
}) => {
  const { showToast } = useToast();

  const [company, setCompany] = useState('');
  const [name, setName] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneCode, setPhoneCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [linkedinVerified, setLinkedinVerified] = useState(false);
  const [active, setActive] = useState(true);

  // Email copy state
  const [emailCopied, setEmailCopied] = useState(false);

  // Validation feedback states
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [shake, setShake] = useState(false);

  // Suggestions states
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestionRef = useRef<HTMLDivElement>(null);

  const storageKey = contact 
    ? `contact_form_draft_edit_${contact.id}` 
    : 'contact_form_draft_create';

  const hasInitializedRef = useRef(false);

  const handleClose = useCallback(() => {
    sessionStorage.removeItem(storageKey);
    onClose();
  }, [onClose, storageKey]);

  // Initialize form fields when contact opens/changes or restore draft
  useEffect(() => {
    if (!isOpen) {
      hasInitializedRef.current = false;
      return;
    }

    const savedDraftStr = sessionStorage.getItem(storageKey);
    let draft: any = null;
    if (savedDraftStr) {
      try {
        draft = JSON.parse(savedDraftStr);
      } catch (e) {
        console.error('Failed to parse draft', e);
      }
    }

    if (draft) {
      setCompany(draft.company ?? '');
      setName(draft.name ?? '');
      setFullName(draft.fullName ?? '');
      setEmail(draft.email ?? '');
      setPhoneCode(draft.phoneCode ?? '+91');
      setPhoneNumber(draft.phoneNumber ?? '');
      setLinkedin(draft.linkedin ?? '');
      setLinkedinVerified(!!draft.linkedinVerified);
      setActive(draft.active !== false);
    } else if (contact) {
      setCompany(contact.company || '');
      setName(contact.name || '');
      setFullName(contact.fullName || '');
      setEmail(contact.email || '');
      
      if (contact.phone) {
        if (contact.phone.startsWith('+91')) {
          setPhoneCode('+91');
          setPhoneNumber(contact.phone.substring(3).trim());
        } else {
          setPhoneCode('+91');
          setPhoneNumber(contact.phone);
        }
      } else {
        setPhoneCode('+91');
        setPhoneNumber('');
      }
      
      setLinkedin(contact.linkedin || '');
      setLinkedinVerified(!!contact.linkedinVerified);
      setActive(contact.active !== false);
    } else {
      setCompany('');
      setName('');
      setFullName('');
      setEmail('');
      setPhoneCode('+91');
      setPhoneNumber('');
      setLinkedin('');
      setLinkedinVerified(false);
      setActive(true);
    }
    setErrors({});
    setTouched({});
    setShake(false);

    hasInitializedRef.current = true;
  }, [contact, isOpen, storageKey]);

  // Auto-save form draft updates to sessionStorage
  useEffect(() => {
    if (!isOpen || !hasInitializedRef.current) return;

    const draft = {
      company,
      name,
      fullName,
      email,
      phoneNumber,
      phoneCode,
      linkedin,
      linkedinVerified,
      active
    };

    sessionStorage.setItem(storageKey, JSON.stringify(draft));
  }, [
    isOpen,
    storageKey,
    company,
    name,
    fullName,
    email,
    phoneNumber,
    phoneCode,
    linkedin,
    linkedinVerified,
    active
  ]);

  // Handle escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleClose]);

  // Handle click outside for suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionRef.current && !suggestionRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Validation functions
  const validateField = useCallback((field: string, val: string): string => {
    if (field === 'company') {
      if (!val.trim()) return 'Company is required.';
      if (val.length > 100) return 'Company name is too long.';
    }
    if (field === 'name') {
      if (!val.trim()) return 'Name is required.';
      if (val.length > 50) return 'Name is too long.';
    }
    if (field === 'fullName') {
      if (!val.trim()) return 'Full Name is required.';
      if (val.length > 150) return 'Full Name is too long.';
    }
    if (field === 'email') {
      if (!val.trim()) return 'Email is required.';
      const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!regex.test(val)) return 'Please provide a valid email format.';
    }
    if (field === 'phone') {
      if (val.trim()) {
        const cleaned = val.replace(/\s+/g, '');
        // Validate phone format: 10 digits starting with 6-9
        const regex = /^[6-9]\d{9}$/;
        if (!regex.test(cleaned)) {
          return 'Enter a valid 10-digit number starting with 6–9.';
        }
      }
    }
    if (field === 'linkedin') {
      if (val.trim()) {
        if (!val.toLowerCase().includes('linkedin.com')) {
          return 'LinkedIn URL must contain linkedin.com.';
        }
      }
    }
    return '';
  }, []);

  // Set individual field validation
  const runValidation = useCallback((field: string, val: string) => {
    const errorMsg = validateField(field, val);
    setErrors((prev) => {
      const copy = { ...prev };
      if (errorMsg) {
        copy[field] = errorMsg;
      } else {
        delete copy[field];
      }
      return copy;
    });
  }, [validateField]);

  // Debounced validations
  const nameDebounceRef = useRef<NodeJS.Timeout | null>(null);
  useEffect(() => {
    if (touched['name']) {
      if (nameDebounceRef.current) clearTimeout(nameDebounceRef.current);
      nameDebounceRef.current = setTimeout(() => {
        runValidation('name', name);
      }, 200);
    }
    return () => {
      if (nameDebounceRef.current) clearTimeout(nameDebounceRef.current);
    };
  }, [name, runValidation, touched]);

  // Simple field change wrappers
  const handleCompanyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCompany(val);
    if (touched['company']) runValidation('company', val);

    if (val.trim()) {
      const filtered = existingCompanies.filter(c => 
        c.toLowerCase().includes(val.toLowerCase()) && 
        c.toLowerCase() !== val.trim().toLowerCase()
      ).slice(0, 5);
      setSuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const handleSelectSuggestion = (suggestion: string) => {
    setCompany(suggestion);
    setSuggestions([]);
    setShowSuggestions(false);
    runValidation('company', suggestion);
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value);
  };

  const handleFullNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setFullName(val);
    if (touched['fullName']) runValidation('fullName', val);
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setEmail(val);
    if (touched['email']) runValidation('email', val);
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setPhoneNumber(val);
    if (touched['phone']) runValidation('phone', val);
  };

  const handleLinkedinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setLinkedin(val);
    
    const linkedinRegex = /^https?:\/\/(www\.)?([a-z]{2,3}\.)?linkedin\.com\/(in|pub|company|school)\/[a-zA-Z0-9-_\.%]+\/?(?:\?.*)?$/i;
    
    if (val.trim() === '') {
      setLinkedinVerified(false);
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.linkedin;
        return copy;
      });
    } else if (linkedinRegex.test(val.trim())) {
      setLinkedinVerified(true);
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.linkedin;
        return copy;
      });
    } else {
      setLinkedinVerified(false);
      if (touched['linkedin']) {
        setErrors((prev) => ({
          ...prev,
          linkedin: 'Please enter a valid LinkedIn URL (e.g. https://linkedin.com/in/username).'
        }));
      }
    }
  };



  const handleBlur = (field: string, val: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    runValidation(field, val);
  };

  // Copy email helper
  const handleCopyEmail = async () => {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setEmailCopied(true);
      showToast('success', 'Email copied to clipboard');
      setTimeout(() => setEmailCopied(false), 2000);
    } catch (e) {
      showToast('error', 'Failed to copy email');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Set all fields to touched
    const allFields = ['company', 'name', 'fullName', 'email', 'phone', 'linkedin'];
    const newTouched: Record<string, boolean> = {};
    allFields.forEach((f) => {
      newTouched[f] = true;
    });
    setTouched(newTouched);

    // Validate all fields
    const newErrors: Record<string, string> = {};
    const companyError = validateField('company', company);
    const nameError = validateField('name', name);
    const fullNameError = validateField('fullName', fullName);
    const emailError = validateField('email', email);
    const phoneError = validateField('phone', phoneNumber);
    const linkedinError = validateField('linkedin', linkedin);

    if (companyError) newErrors.company = companyError;
    if (nameError) newErrors.name = nameError;
    if (fullNameError) newErrors.fullName = fullNameError;
    if (emailError) newErrors.email = emailError;
    if (phoneError) newErrors.phone = phoneError;
    if (linkedinError) newErrors.linkedin = linkedinError;

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      // Trigger error shake animation
      setShake(true);
      setTimeout(() => setShake(false), 500);
      showToast('error', 'Please resolve layout and validation errors first.');
      return;
    }

    const payload = {
      company: company.trim(),
      name: name.trim(),
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phoneNumber.trim() ? `${phoneCode} ${phoneNumber.trim()}` : '',
      linkedin: linkedin.trim(),
      linkedinVerified,
      active,
    };

    try {
      await onSave(payload);
      handleClose();
    } catch (err: any) {
      showToast('error', 'Sync failed. Unable to write contact.');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto" id="contact-modal-portal">
          {/* Backdrop blurring effect background */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-[4px] transition-all"
            id="contact-modal-backdrop"
          />

          {/* Form Modal Container */}
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              // Shake on validation error triggers on submit
              x: shake ? [-5, 5, -5, 5, -5, 0] : 0,
              transition: {
                y: { type: 'spring', damping: 25, stiffness: 250 },
                scale: { duration: 0.2 },
                x: { duration: 0.35, ease: 'linear' },
              },
            }}
            exit={{ opacity: 0, y: 20, scale: 0.95, transition: { duration: 0.2 } }}
            className="relative bg-white dark:bg-transparent dark:premium-glass-card rounded-[28px] w-full max-w-2xl p-6 md:p-8 overflow-hidden shadow-2xl border border-slate-100 dark:border-white/5 z-10 backdrop-blur-xl"
            id="contact-modal-body"
          >
            {/* Header */}
            <div className="flex items-center justify-between border border-slate-200/60 dark:border-[rgba(255,255,255,0.06)] bg-slate-50 dark:bg-[#0A1224] p-5 rounded-2xl mb-6 shadow-sm">
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 font-sans tracking-tight" id="modal-title">
                  {contact ? 'Modify Member Dossier' : 'Add New Contact'}
                </h3>
                <p className="text-xs text-slate-400 dark:text-slate-500 font-mono uppercase tracking-wider mt-1">
                  Empower others to grow
                </p>
              </div>
              <button
                onClick={handleClose}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer p-1.5 rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-white/10 dark:bg-[#0D1730] bg-white shadow-sm hover:scale-105 active:scale-95"
                id="modal-close-icon-btn"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Input Form */}
            <form onSubmit={handleSubmit} className="space-y-6" id="contact-form">
              {/* Row 1: Company + Name (two-column desktop, single mobile) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Company Name */}
                <div className="flex flex-col">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5 flex items-center">
                    Company <span className="text-red-500 ml-0.5">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="e.g. Google"
                      value={company}
                      onChange={handleCompanyChange}
                      onFocus={() => {
                        if (company.trim()) {
                          const filtered = existingCompanies.filter(c => 
                            c.toLowerCase().includes(company.toLowerCase()) && 
                            c.toLowerCase() !== company.trim().toLowerCase()
                          ).slice(0, 5);
                          if (filtered.length > 0) {
                            setSuggestions(filtered);
                            setShowSuggestions(true);
                          }
                        }
                      }}
                      onBlur={() => handleBlur('company', company)}
                      className={`w-full h-[44px] px-3.5 rounded-xl border font-sans text-sm outline-none transition-all ${
                        touched['company'] && errors.company
                          ? 'border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                          : touched['company'] && !errors.company && company.trim()
                          ? 'border-emerald-500 focus:border-emerald-500'
                          : 'border-slate-200 dark:border-slate-700 focus:border-[#2563eb] dark:focus:border-[#2563eb] dark:bg-slate-900/50 dark:text-slate-100'
                      }`}
                      id="input-company"
                      autoComplete="off"
                    />
                    {touched['company'] && !errors.company && company.trim() && (
                      <Check className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-emerald-500" />
                    )}

                    {/* Suggestions Dropdown */}
                    <AnimatePresence>
                      {showSuggestions && suggestions.length > 0 && (
                        <motion.div
                          ref={suggestionRef}
                          initial={{ opacity: 0, y: -5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -5 }}
                          className="absolute z-60 left-0 right-0 top-full mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden"
                        >
                          <div className="py-1">
                            {suggestions.map((suggestion, index) => (
                              <button
                                key={index}
                                type="button"
                                onClick={() => handleSelectSuggestion(suggestion)}
                                className="w-full text-left px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center justify-between group"
                              >
                                <span className="text-slate-700 dark:text-slate-200">{suggestion}</span>
                                <span className="text-[10px] text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity uppercase font-bold tracking-tight">Existing</span>
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                  {touched['company'] && errors.company && (
                    <span className="text-xs text-red-500 mt-1 pl-1" id="error-company">
                      {errors.company}
                    </span>
                  )}
                </div>

                {/* Name */}
                <div className="flex flex-col">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5 flex items-center">
                    Call Name <span className="text-red-500 ml-0.5">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="e.g. John (Short Name)"
                      value={name}
                      onChange={handleNameChange}
                      onBlur={() => handleBlur('name', name)}
                      className={`w-full h-[44px] px-3.5 rounded-xl border font-sans text-sm outline-none transition-all ${
                        touched['name'] && errors.name
                          ? 'border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                          : touched['name'] && !errors.name && name.trim()
                          ? 'border-emerald-500 focus:border-emerald-500'
                          : 'border-slate-200 dark:border-slate-700 focus:border-[#2563eb] dark:focus:border-[#2563eb] dark:bg-slate-900/50 dark:text-slate-100'
                      }`}
                      id="input-name"
                    />
                    {touched['name'] && !errors.name && name.trim() && (
                      <Check className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-emerald-500" />
                    )}
                  </div>
                  {touched['name'] && errors.name && (
                    <span className="text-xs text-red-500 mt-1 pl-1" id="error-name">
                      {errors.name}
                    </span>
                  )}
                </div>
              </div>

              {/* Row 2: Full Name + Email (two-column desktop, single mobile) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Full Name */}
                <div className="flex flex-col">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5 flex items-center">
                    Full Name <span className="text-red-500 ml-0.5">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="e.g. John Doe"
                      value={fullName}
                      onChange={handleFullNameChange}
                      onBlur={() => handleBlur('fullName', fullName)}
                      className={`w-full h-[44px] px-3.5 rounded-xl border font-sans text-sm outline-none transition-all ${
                        touched['fullName'] && errors.fullName
                          ? 'border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                          : touched['fullName'] && !errors.fullName && fullName.trim()
                          ? 'border-emerald-500 focus:border-emerald-500'
                          : 'border-slate-200 dark:border-slate-700 focus:border-[#2563eb] dark:focus:border-[#2563eb] dark:bg-slate-900/50 dark:text-slate-100'
                      }`}
                      id="input-fullname"
                    />
                    {touched['fullName'] && !errors.fullName && fullName.trim() && (
                      <Check className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-emerald-500" />
                    )}
                  </div>
                  {touched['fullName'] && errors.fullName && (
                    <span className="text-xs text-red-500 mt-1 pl-1" id="error-fullname">
                      {errors.fullName}
                    </span>
                  )}
                </div>

                {/* Email Address */}
                <div className="flex flex-col">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5 flex items-center">
                    Email Address <span className="text-red-500 ml-0.5">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      placeholder="e.g. johndoe@company.com"
                      value={email}
                      onChange={handleEmailChange}
                      onBlur={() => handleBlur('email', email)}
                      onClick={() => {
                        if (contact && email && email === contact.email) {
                          handleCopyEmail();
                        }
                      }}
                      title={contact && email && email === contact.email ? 'Click anywhere inside to copy the pre-filled email' : undefined}
                      className={`w-full h-[44px] pl-3.5 pr-11 rounded-xl border font-sans text-sm outline-none transition-all ${
                        touched['email'] && errors.email
                          ? 'border-red-500 focus:border-[#2563eb]'
                          : touched['email'] && !errors.email && email.trim()
                          ? 'border-emerald-500 focus:border-emerald-500'
                          : 'border-slate-200 dark:border-slate-700 focus:border-[#2563eb] dark:focus:border-[#2563eb] dark:bg-slate-900/50 dark:text-slate-100'
                      }`}
                      id="input-email"
                    />
                    {/* Clipboard copy micro-interaction directly in right edge of input */}
                    {email.trim() && !errors.email && (
                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-[#2563eb] dark:hover:text-[#3b82f6] rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer"
                        title="Copy to Clipboard"
                        id="input-email-copy-btn"
                      >
                        {emailCopied ? (
                          <Check className="w-4 h-4 text-emerald-500 transition-all scale-110" />
                        ) : (
                          <Copy className="w-4 h-4 transition-transform hover:scale-105" />
                        )}
                      </button>
                    )}
                  </div>
                  {touched['email'] && errors.email && (
                    <span className="text-xs text-red-500 mt-1 pl-1" id="error-email">
                      {errors.email}
                    </span>
                  )}
                </div>
              </div>

              {/* Row 3: Split Layout Phone + LinkedIn Profile */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Phone Number with dropdown and flag */}
                <div className="flex flex-col">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5">
                    Phone Number (10-digit) <span className="text-slate-400 font-normal lowercase">(optional)</span>
                  </label>
                  <div className="flex items-center gap-2">
                    {/* Country code prefix selector */}
                    <div className="flex items-center justify-center gap-1.5 px-2.5 h-[44px] min-w-[80px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-sans text-sm text-slate-700 dark:text-slate-350 select-none">
                      <span className="text-base select-none">🇮🇳</span>
                      <span className="font-medium">+91</span>
                    </div>
                    {/* Phone component input */}
                    <div className="relative flex-1">
                      <input
                        type="tel"
                        placeholder="98765 43210"
                        value={phoneNumber}
                        onChange={handlePhoneChange}
                        onBlur={() => handleBlur('phone', phoneNumber)}
                        className={`w-full h-[44px] px-3.5 rounded-xl border font-sans text-sm outline-none transition-all ${
                          touched['phone'] && errors.phone
                            ? 'border-red-500 focus:border-red-500'
                            : touched['phone'] && !errors.phone && phoneNumber.trim()
                            ? 'border-emerald-500 focus:border-emerald-500'
                            : 'border-slate-200 dark:border-slate-700 focus:border-[#2563eb] dark:focus:border-[#2563eb] dark:bg-slate-900/50 dark:text-slate-100'
                        }`}
                        id="input-phone"
                      />
                      {touched['phone'] && !errors.phone && phoneNumber.trim() && (
                        <Check className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-emerald-500" />
                      )}
                    </div>
                  </div>
                  {touched['phone'] && errors.phone && (
                    <span className="text-xs text-red-500 mt-1 pl-1" id="error-phone">
                      {errors.phone}
                    </span>
                  )}
                </div>

                {/* LinkedIn Profile */}
                <div className="flex flex-col">
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                      LinkedIn Profile URL <span className="text-slate-400 font-normal lowercase">(optional)</span>
                    </label>
                    {linkedinVerified && (
                      <span className="text-[10px] text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 px-1.5 py-0.5 rounded font-sans font-bold flex items-center gap-0.5 animate-pulse">
                        <Check className="w-2.5 h-2.5" /> Verified
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        placeholder="e.g. https://linkedin.com/in/username"
                        value={linkedin}
                        onChange={handleLinkedinChange}
                        onBlur={() => handleBlur('linkedin', linkedin)}
                        className={`w-full h-[44px] px-3.5 rounded-xl border font-sans text-sm outline-none transition-all ${
                          touched['linkedin'] && errors.linkedin
                            ? 'border-red-500 focus:border-red-500'
                            : linkedinVerified
                            ? 'border-emerald-500 focus:border-emerald-500 dark:bg-slate-900/50 dark:text-slate-100'
                            : 'border-slate-200 dark:border-slate-700 focus:ring-1 focus:ring-[#0a66c2]/80 focus:border-[#0a66c2] dark:focus:border-[#0a66c2] dark:bg-slate-900/50 dark:text-slate-100'
                        }`}
                        id="input-linkedin"
                      />
                      {linkedinVerified && (
                        <Check className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-emerald-500" />
                      )}
                    </div>
                  </div>
                  {touched['linkedin'] && errors.linkedin && (
                    <span className="text-xs text-red-500 mt-1 pl-1" id="error-linkedin">
                      {errors.linkedin}
                    </span>
                  )}
                </div>
              </div>

              {/* Row 4: Status Toggle */}
              <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/35 rounded-2xl border border-slate-100 dark:border-slate-800/80">
                <div className="flex flex-col max-w-[80%]">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Active only
                  </span>
                  <span className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                    (currently working in that company)
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs font-bold uppercase tracking-wider ${active ? 'text-emerald-500' : 'text-slate-400 dark:text-slate-500'}`}>
                    {active ? 'Yes' : 'No'}
                  </span>
                  {/* Custom Toggle Switch */}
                  <button
                    type="button"
                    onClick={() => setActive(!active)}
                    className={`relative inline-flex h-6 w-12 items-center rounded-full transition-colors focus:outline-none pointer-events-auto cursor-pointer ${
                      active ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                    id="input-active-toggle"
                  >
                    <span
                      className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white transition-transform duration-200 cubic-bezier(0.4, 0, 0.2, 1) ${
                        active ? 'translate-x-[25px]' : 'translate-x-[3px]'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col md:flex-row gap-3 pt-4 mt-6 border-t border-slate-200/60 dark:border-[rgba(255,255,255,0.06)] justify-end">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-5 py-2.5 bg-white dark:bg-[#0D1730] hover:bg-slate-50 dark:hover:bg-white/5 text-slate-700 dark:text-slate-300 font-semibold text-sm rounded-xl transition-all active:scale-98 cursor-pointer text-center border border-slate-200 dark:border-[rgba(255,255,255,0.06)] shadow-sm"
                  id="modal-cancel-btn"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#2563eb] hover:bg-[#1e3a5f] text-white font-medium text-sm rounded-xl transition-all shadow-md active:scale-98 cursor-pointer text-center border border-transparent shadow-sm"
                  id="modal-submit-btn"
                >
                  {contact ? 'Update Contact' : 'Save Contact'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
