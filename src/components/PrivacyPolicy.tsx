import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, ChevronDown, Eye, Lock } from 'lucide-react';
import { AppView } from '../types';

interface PrivacyPolicyProps {
  setView: (view: AppView) => void;
  isLoggedIn: boolean;
}

export const PrivacyPolicy: React.FC<PrivacyPolicyProps> = ({ setView, isLoggedIn }) => {
  const [activeMobileSection, setActiveMobileSection] = useState<number | null>(null);

  const sections = [
    {
      id: "collect",
      title: "1. Information We Collect",
      content: "We store minimal data strictly needed to operate the CRM directory. This includes your basic profile details, email address, secure Google authentication tokens, professional contacts manually registered on the platform, thumbs up/down networking peer feedback, and general platform usage statistics."
    },
    {
      id: "used",
      title: "2. How Information Is Used",
      content: "Your information is utilized solely to verify your platform access, organize your direct recruiter contact list, compute real-time statistics, secure the database against malicious registrations, and progressively iterate the visual CRM user experience."
    },
    {
      id: "responsibility",
      title: "3. Contact Information Responsibility",
      content: "When uploading or maintaining professional contacts, LinkedIn URLs, or email coordinates in the directory, you are solely responsible for ensuring you have appropriate peer permission, professional relationship context, or a legitimate basis to store their records."
    },
    {
      id: "sharing",
      title: "4. Data Sharing",
      content: "Referly does not sell, trade, or distribute your personal professional records to marketing companies. We only communicate directory data with verified infrastructure modules (such as secure Supabase and PostgreSQL servers) or under absolute legal binding or cloud security protection requests."
    },
    {
      id: "third-party",
      title: "5. Third-Party Services",
      content: "The environment integrates Google Authentication and lists outbound LinkedIn URLs. All actions on Google, LinkedIn, or personal employer target sites are governed independently by those specific provider privacy declarations."
    },
    {
      id: "retention",
      title: "6. Data Retention",
      content: "We host your saved contacts and voting states while your login remains registered. Deleted CRM contact listings or deleted accounts are wiped from production databases immediately. Subtle sync records might stay cached in backup states briefly strictly for community security audit logs."
    },
    {
      id: "security",
      title: "7. Security",
      content: "We align standard authorization barriers and Supabase or PostgreSQL Security parameters to defend your records. However, no cloud workflow over public internet systems is verified to be 100% immune to leaks or visual system penetration."
    },
    {
      id: "controls",
      title: "8. User Controls",
      content: "As a member of Referly, you are empowered with complete agency. You can instantly create, modify, or completely delete any contact listing you own, toggle its active candidate status, and control your own profiles."
    },
    {
      id: "age",
      title: "9. Age Restriction",
      content: "Referly is strictly created for adult professional communities, network builders, and job hunters. It is not designed to support nor intended for individuals under 18 years of age."
    },
    {
      id: "updates",
      title: "10. Privacy Updates",
      content: "Your privacy is a core mission. We may revise this layout framework from time to time as features or privacy frameworks grow. Any modifications will update the official 'Last updated' title above."
    }
  ];

  const handleBack = () => {
    setView('dashboard');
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
            <Eye className="w-3.5 h-3.5 text-[#2563eb]" />
            <span>Last updated: May 24, 2026</span>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="max-w-[860px] mx-auto text-left">
          
          {/* Title Area */}
          <div className="border-b border-slate-100 dark:border-slate-800/80 pb-8 mb-10">
            <span className="text-[11px] uppercase tracking-widest font-mono font-bold text-blue-600 dark:text-blue-400 font-sans">Referly Legal Policy</span>
            <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-none mt-2 font-sans">
              Privacy Policy
            </h1>
            <p className="text-base sm:text-lg text-slate-500 dark:text-slate-400 mt-3 font-medium leading-relaxed font-sans">
              How Referly respects and protects your information.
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
                <div className="p-5 rounded-2xl bg-blue-500/5 border border-blue-500/10 dark:border-blue-500/15 text-center">
                  <Lock className="w-5 h-5 text-[#2563eb] mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Your professional journey deserves privacy and trust.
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
