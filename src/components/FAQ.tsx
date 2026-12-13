import React, { useState } from 'react';
import { ChevronDown, HelpCircle, MessageSquare, Mail, Globe } from 'lucide-react';
import { scrollToSection } from '../utils/navigation';

interface FaqItem {
  question: string;
  answer: string;
  showContactLinks?: boolean;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Who is Hissan Sethi?',
    answer:
      'Hissan Sethi is a Full Stack Web Developer and Computer Science student based in Peshawar, Pakistan. He builds modern, fast and scalable web applications using React, Next.js, Node.js, MongoDB, and MySQL.',
  },
  {
    question: 'What services does Hissan Sethi provide?',
    answer:
      'Hissan Sethi provides full stack website development, frontend development with React and Next.js, backend development with Node.js and Laravel, e-commerce websites, and portfolio websites.',
  },
  {
    question: 'What projects has Hissan Sethi built?',
    answer:
      'Hissan Sethi has built 8+ projects including HS Cloud (a cloud storage platform), Charsadda Chapal, Sethi Tech Store (an e-commerce website), FGPBS (an institutional web platform), and the HS Weathering app showing weather across countries and cities.',
  },
  {
    question: 'Where is Hissan Sethi based?',
    answer:
      'Hissan Sethi is based in Peshawar, Pakistan and works with clients worldwide remotely.',
  },
  {
    question: 'How can I contact Hissan Sethi?',
    answer:
      'You can contact Hissan Sethi through his portfolio website hissansethi.netlify.app, WhatsApp number +923133492982, or email hissansethi0@gmail.com.',
    showContactLinks: true,
  },
];

export const FAQ: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleIndex = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <section
      id="faq"
      className="py-24 relative border-t border-white/[0.08] bg-[#05070A] scroll-mt-20 sm:scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col items-start space-y-2 mb-14">
          <div className="text-xs font-mono font-semibold tracking-wider text-[#2D8CFF] uppercase flex items-center gap-2">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>FAQS</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Frequently Asked <span className="text-[#2D8CFF]">Questions</span>
          </h2>
          <p className="text-[#7F8A9A] text-base max-w-2xl">
            Quick answers about Hissan Sethi&apos;s background, full stack services, shipped projects, and direct contact details.
          </p>
        </div>

        {/* Accordion List */}
        <div className="max-w-4xl space-y-4">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.question}
                className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                  isOpen
                    ? 'bg-[#111A26] border-[#1683FF]/45 shadow-[0_0_24px_rgba(22,131,255,0.12)]'
                    : 'bg-[#0D141E] border-white/[0.08] hover:border-white/[0.16]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleIndex(idx)}
                  aria-expanded={isOpen}
                  className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span className="text-base sm:text-lg font-bold text-white leading-snug">
                    {item.question}
                  </span>
                  <span
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 transition-all duration-200 ${
                      isOpen
                        ? 'bg-[#1683FF]/15 border-[#1683FF]/40 text-[#2D8CFF] rotate-180'
                        : 'bg-[#080C12] border-white/[0.08] text-[#7F8A9A]'
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </span>
                </button>

                {isOpen && (
                  <div className="px-6 pb-6 pt-1 border-t border-white/[0.05] space-y-4">
                    <p className="text-sm sm:text-base text-[#B7C1D1] leading-relaxed">
                      {item.answer}
                    </p>

                    {item.showContactLinks && (
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <a
                          href="https://hissansethi.netlify.app"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#080C12] border border-white/[0.08] hover:border-[#2D8CFF]/40 text-xs font-mono text-[#B7C1D1] hover:text-white transition-colors"
                        >
                          <Globe className="w-3.5 h-3.5 text-[#2D8CFF]" />
                          <span>hissansethi.netlify.app</span>
                        </a>
                        <a
                          href="https://wa.me/923133492982"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#080C12] border border-white/[0.08] hover:border-[#2D8CFF]/40 text-xs font-mono text-[#B7C1D1] hover:text-white transition-colors"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-[#2D8CFF]" />
                          <span>+923133492982</span>
                        </a>
                        <a
                          href="mailto:hissansethi0@gmail.com"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#080C12] border border-white/[0.08] hover:border-[#2D8CFF]/40 text-xs font-mono text-[#B7C1D1] hover:text-white transition-colors"
                        >
                          <Mail className="w-3.5 h-3.5 text-[#2D8CFF]" />
                          <span>hissansethi0@gmail.com</span>
                        </a>
                        <a
                          href="#contact"
                          onClick={(e) => scrollToSection('#contact', e)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1683FF]/15 border border-[#1683FF]/35 hover:bg-[#1683FF]/25 text-xs font-mono text-[#2D8CFF] hover:text-white transition-colors cursor-pointer"
                        >
                          <span>Send a Message</span>
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
