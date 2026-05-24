import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, ChevronDown, Award, Sparkles, Heart } from 'lucide-react';
import { AppView } from '../types';

interface CommunityGuidelinesProps {
  setView: (view: AppView) => void;
  isLoggedIn: boolean;
}

export const CommunityGuidelines: React.FC<CommunityGuidelinesProps> = ({ setView, isLoggedIn }) => {
  const [activeMobileSection, setActiveMobileSection] = useState<number | null>(null);

  const sections = [
    {
      id: "respect",
      title: "1. Be Respectful",
      content: "Treat every member of our community professionally and kindly. Support one another in job hunts, networking connections, and strategic professional navigation."
    },
    {
      id: "genuine",
      title: "2. Be Genuine",
      content: "Do not create fake identities, fake profile summaries, or submit deceptive referrals. Ensure LinkedIn coordinates and professional opportunities are real, transparent, and accurate."
    },
    {
      id: "privacy",
      title: "3. Respect Privacy",
      content: "Always respect the confidential nature of private outreach. Do not misuse phone configurations, private email addresses, or coordinates of professionals in our workspace."
    },
    {
      id: "spam",
      title: "4. Avoid Spam",
      content: "Refrain from blasting mass copy-paste automated templates or marketing pitches. Keep your career outreach highly specialized, precise, and relevant to the specific contacts you message."
    },
    {
      id: "opportunities",
      title: "5. Share Helpful Opportunities",
      content: "Referly thrives when we share verified hiring contacts, direct mentorship channels, open corporate pipelines, and constructive guidance. Elevate peer careers with genuine knowledge."
    },
    {
      id: "professional",
      title: "6. Keep It Professional",
      content: "Harassment, hate speech, offensive behavior, systemic discrimination, or publishing misleading claims is strictly banned and monitored in the directory."
    },
    {
      id: "protect",
      title: "7. Protect the Community",
      content: "If you observe a listing representing fraudulent recruiter roles, broken or offensive URLs, or harmful behavior, actively downvote with peer feedback buttons or alert the management."
    },
    {
      id: "fair-use",
      title: "8. Fair Use",
      content: "Do not scraped lists from Referly, launch systemic bot crawls, or compile directory entries to export into commercial list-selling databases."
    },
    {
      id: "consequences",
      title: "9. Consequences",
      content: "Systemic abuse of the contact lists, fraudulent entry spam, or repeated reports of harassment from verified peers will lead to rapid restriction or complete ban from Referly."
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
            <Sparkles className="w-3.5 h-3.5 text-[#2563eb]" />
            <span>Last updated: May 24, 2026</span>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="max-w-[860px] mx-auto text-left">
          
          {/* Title Area */}
          <div className="border-b border-slate-100 dark:border-slate-800/80 pb-8 mb-10">
            <span className="text-[11px] uppercase tracking-widest font-mono font-bold text-blue-600 dark:text-blue-400 font-sans">Referly Conduct Guidelines</span>
            <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-none mt-2 font-sans">
              Community Guidelines
            </h1>
            <p className="text-base sm:text-lg text-slate-500 dark:text-slate-400 mt-3 font-medium leading-relaxed font-sans">
              Simple principles for building meaningful professional relationships.
            </p>
          </div>

          <div className="lg:grid lg:grid-cols-[1fr_250px] lg:gap-10">
            
            {/* Left Content Column */}
            <div className="space-y-8">
              
              {/* Desktop view (Full flat list of terms) */}
              <div className="hidden lg:block space-y-10">
                {sections.map((sec) => (
                  <section key={sec.id} id={sec.id} className="scroll-mt-24">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-3 font-sans">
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
                        <span className="font-bold text-sm text-slate-900 dark:text-slate-200 font-sans">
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
                            <div className="p-4 bg-white dark:bg-slate-900/10 border-t border-slate-100 dark:border-slate-800/80 text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
                              {sec.content}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>

              {/* Positive Closing Section */}
              <div className="pt-8 border-t border-slate-100 dark:border-slate-800/80">
                <div className="p-6 rounded-2xl bg-gradient-to-tr from-[#1e3a5f] to-[#2563eb] text-white text-center shadow-lg shadow-blue-500/10">
                  <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center mx-auto mb-3">
                    <Heart className="w-5 h-5 text-white" />
                  </div>
                  <h4 className="text-base font-bold font-sans">
                    Great careers grow through meaningful relationships.
                  </h4>
                  <p className="text-xs text-blue-100 mt-1.5 font-sans">
                    Let’s build a community that helps people move forward.
                  </p>
                </div>
              </div>

            </div>

            {/* Desktop Quick Sidebar navigation */}
            <aside className="hidden lg:block sticky top-28 self-start max-h-[80vh] overflow-y-auto pr-2">
              <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block mb-3 font-mono">
                Conduct Principles
              </span>
              <nav className="space-y-2 font-sans">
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
