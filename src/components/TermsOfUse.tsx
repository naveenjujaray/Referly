import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, ChevronDown, Shield, FileText } from 'lucide-react';
import { AppView } from '../types';

interface TermsOfUseProps {
  setView: (view: AppView) => void;
  isLoggedIn: boolean;
}

export const TermsOfUse: React.FC<TermsOfUseProps> = ({ setView, isLoggedIn }) => {
  const [activeMobileSection, setActiveMobileSection] = useState<number | null>(null);

  const sections = [
    {
      id: "acceptance",
      title: "1. Acceptance of Terms",
      content: "By accessing or using the Referly platform, you agree to comply with and be bound by these Terms of Use. If you do not agree to these terms, please do not use our services."
    },
    {
      id: "purpose",
      title: "2. Platform Purpose",
      content: "Referly is a professional networking and opportunity-sharing platform designed to help users organize connections, referrals, career outreach, and professional opportunities. Referly is strictly an directory tool. We are NOT an employer, recruiting agency, staffing company, or hiring authority. We do not hire, staff, or place candidates directly."
    },
    {
      id: "eligibility",
      title: "3. Eligibility",
      content: "To use Referly, you must be at least 18 years of age. You agree to provide accurate and complete professional integration details, behave professionally in all interactions, avoid impersonation, and refrain from engaging in any unlawful activities on the platform."
    },
    {
      id: "accounts",
      title: "4. User Accounts",
      content: "You are solely responsible for managing your Referly account, maintaining the confidentiality of your session details, and all contents, lists, or information shared. You must notify us immediately of any unauthorized access or breach of account security."
    },
    {
      id: "conduct",
      title: "5. Community Conduct",
      content: "We strive to maintain a high level of professional integrity. Prohibited behaviors include, but are not limited to: harassment, hate speech, submitting fake or deceptive referrals, impersonation, sending spam, phishing, scams, publishing misleading opportunities, misusing contact credentials, or unauthorized automated scraping of platform directory records."
    },
    {
      id: "guarantee",
      title: "6. No Employment or Referral Guarantee",
      content: "Referly does not guarantee job interviews, personal referrals, active employment placement, monetary compensation, recruiter/hiring manager responses, specific hiring decisions, or career success. Our community and tools are designed to facilitate outreach but do not guarantee professional outcomes."
    },
    {
      id: "content",
      title: "7. User Content Responsibility",
      content: "You retain full responsibility and ownership of all information, profile details, comments, outreach history, and professional networking data that you submit, sync, or upload to the platform."
    },
    {
      id: "third-party",
      title: "8. Third-Party Services",
      content: "Google authentication, LinkedIn credentials, external employer databases, and third-party links accessed through Referly belong to their respective operators. Referly is entirely independent and not affiliated with, endorsed by, or partnered with employers, LinkedIn, Google, or other external networks."
    },
    {
      id: "availability",
      title: "9. Platform Availability",
      content: "While we seek to ensure a continuous and stable experience, Referly undergoes occasional maintenance, feature updates, or bug fixes. Occasional downtime, delay, or temporary service interruptions may occur without liability."
    },
    {
      id: "restrictions",
      title: "10. Account Restrictions",
      content: "Referly reserves the right to suspend or permanently restrict access to users who engage in community abuse, harmful behavior, repeated guideline violations, or general misuse of the platform resources."
    },
    {
      id: "limitation",
      title: "11. Limitation of Responsibility",
      content: "We work hard to provide a reliable experience, but cannot guarantee uninterrupted access, accuracy of third-party information, or outcomes related to opportunities shared through the platform. Your use of Referly is entirely at your own discretion."
    },
    {
      id: "updates",
      title: "12. Updates to Terms",
      content: "These terms may occasionally be updated as Referly evolves to support new features or adhere to community requirements. We will update the 'Last updated' label at the top of this document accordingly."
    }
  ];

  const handleBack = () => {
    if (isLoggedIn) {
      setView('dashboard');
    } else {
      // Return to landing page state
      setView('dashboard'); // Assuming dashboard handler correctly handles login routing
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const toggleMobileSection = (index: number) => {
    setActiveMobileSection(activeMobileSection === index ? null : index);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#0f172a] text-slate-800 dark:text-slate-100 font-sans transition-colors duration-200">
      
      {/* Sticky Top Header Section */}
      <header className="sticky top-0 z-30 w-full bg-white/95 dark:bg-[#0f172a]/95 backdrop-blur-md border-b border-slate-100 dark:border-slate-800/80 transition-shadow">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <button
            onClick={handleBack}
            className="group flex items-center gap-2 text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 text-sm font-medium transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            <span>{isLoggedIn ? 'Back to Hub' : 'Back to Login'}</span>
          </button>
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono tracking-wide font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
            <FileText className="w-3.5 h-3.5 text-blue-500" />
            <span>Last updated: May 24, 2026</span>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="max-w-[860px] mx-auto text-left">
          
          {/* Title Area */}
          <div className="border-b border-slate-100 dark:border-slate-800/80 pb-8 mb-10">
            <span className="text-[11px] uppercase tracking-widest font-mono font-bold text-blue-600 dark:text-blue-400">Referly Legal Policy</span>
            <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-none mt-2 font-sans">
              Terms of Use
            </h1>
            <p className="text-base sm:text-lg text-slate-500 dark:text-slate-400 mt-3 font-medium leading-relaxed">
              The principles that help keep Referly respectful, safe, and useful for everyone.
            </p>
          </div>

          <div className="lg:grid lg:grid-cols-[1fr_250px] lg:gap-10">
            
            {/* Left Content Column */}
            <div className="space-y-8">
              
              {/* Desktop view (Full flat list of terms) */}
              <div className="hidden lg:block space-y-10">
                {sections.map((sec) => (
                  <section key={sec.id} id={sec.id} className="scroll-mt-24">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-3">
                      {sec.title}
                    </h3>
                    <p className="text-[14.5px] sm:text-[15px] text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
                      {sec.content}
                    </p>
                  </section>
                ))}
              </div>

              {/* Mobile / Tablet Accordion View */}
              <div className="lg:hidden space-y-3.5">
                {sections.map((sec, idx) => {
                  const isOpen = activeMobileSection === idx;
                  return (
                    <div 
                      key={sec.id} 
                      className="border border-slate-100 dark:border-slate-800/80 rounded-2xl overflow-hidden transition-all duration-200"
                    >
                      <button
                        onClick={() => toggleMobileSection(idx)}
                        className="w-full flex items-center justify-between p-4 bg-slate-50/50 dark:bg-slate-900/40 hover:bg-slate-100/50 dark:hover:bg-slate-900/80 text-left transition-colors cursor-pointer"
                      >
                        <span className="font-bold text-sm text-slate-900 dark:text-slate-200">
                          {sec.title}
                        </span>
                        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-blue-500' : ''}`} />
                      </button>
                      
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                          >
                            <div className="p-4 bg-white dark:bg-slate-900/10 border-t border-slate-100 dark:border-slate-800/80 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                              {sec.content}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>

              {/* Legal Closing microcopy */}
              <div className="pt-8 border-t border-slate-100 dark:border-slate-800/80">
                <div className="p-5 rounded-2xl bg-[#2563eb]/5 border border-blue-500/10 dark:border-blue-500/15 text-center">
                  <Shield className="w-5 h-5 text-blue-500 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Thanks for helping build a respectful, opportunity-driven community.
                  </p>
                </div>
              </div>

            </div>

            {/* Desktop Quick Sidebar navigation */}
            <aside className="hidden lg:block sticky top-28 self-start max-h-[80vh] overflow-y-auto pr-2">
              <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block mb-3 font-mono">
                Document Sections
              </span>
              <nav className="space-y-2">
                {sections.map((sec) => (
                  <a
                    key={sec.id}
                    href={`#${sec.id}`}
                    className="block text-xs font-medium text-slate-500 hover:text-blue-500 dark:text-slate-400 dark:hover:text-blue-400 py-1 transition-colors leading-relaxed"
                  >
                    {sec.title}
                  </a>
                ))}
              </nav>
            </aside>

          </div>

        </div>
      </div>
    </div>
  );
};
