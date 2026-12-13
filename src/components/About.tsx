import React, { useState } from 'react';
import { MapPin, GraduationCap, Code2, Compass, Check, ArrowRight, Award, Maximize2, X } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { scrollToSection } from '../utils/navigation';

export const About: React.FC = () => {
  const { profile } = usePortfolio();
  const [imageModalOpen, setImageModalOpen] = useState(false);

  // Studio portrait on Cloudinary CDN distinct from hero portrait, with local fallback
  const DEFAULT_ABOUT_PIC = 'https://res.cloudinary.com/dcaomiuls/image/upload/v1793560716/d5uxrx5dqjjnfxv8av3z.jpg';
  const aboutPicSrc = profile.aboutPicUrl || DEFAULT_ABOUT_PIC;

  const corePrinciples = [
    {
      title: 'Deliberate Architecture',
      desc: 'Modular React & Next.js components with clean state separation, avoiding unneeded packages or bloated templates.',
    },
    {
      title: 'Responsive by Nature',
      desc: 'Ensuring typography, touch targets, and grid layouts adapt smoothly from 320px mobile screens up to ultrawide displays.',
    },
    {
      title: 'Real-World Functionality',
      desc: 'Building working applications with real data flows, database synchronization, and direct customer inquiry channels.',
    },
    {
      title: 'Fast & Optimized',
      desc: 'Prioritizing rapid initial paint, clean DOM structures, optimized media delivery, and zero lag interactions.',
    },
  ];

  return (
    <section id="about" className="py-24 relative border-t border-white/[0.08] bg-[#05070A] scroll-mt-20 sm:scroll-mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col items-start space-y-2 mb-16">
          <div className="text-xs font-mono font-semibold tracking-wider text-[#2D8CFF] uppercase">
            ABOUT ME
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Behind the <span className="text-[#2D8CFF]">Code</span>
          </h2>
          <p className="text-[#7F8A9A] text-base max-w-2xl">
            Computer science student and Full Stack Web Developer based in Peshawar, Pakistan.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          
          {/* Main Story Column */}
          <div className="lg:col-span-7 space-y-6 text-[#B7C1D1] leading-relaxed text-base">
            
            {/* About Hissan Sethi - Key Overview & Milestones with Picture Area */}
            <div className="p-6 sm:p-8 rounded-2xl bg-[#0D141E] border border-white/[0.08] shadow-xl relative flow-root">
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mb-4">
                About Hissan Sethi
              </h2>
              
              {/* Bio & Milestones Content Area with Wrapped Picture */}
              <div className="relative flow-root">
                {/* Floated Picture Area (Adjusts text around it, with Electric Blue Rim Glow & Zoom Lightbox) */}
                <div 
                  className="float-right ml-4 sm:ml-6 mb-3 sm:mb-4 w-28 xs:w-32 sm:w-40 md:w-44 group relative cursor-pointer select-none"
                  onClick={() => setImageModalOpen(true)}
                  title="Click to view full portrait"
                >
                  {/* Electric Blue Rim Glow behind portrait */}
                  <div className="absolute -inset-1 bg-gradient-to-tr from-[#1683FF]/35 to-[#2D8CFF]/15 rounded-2xl blur-md opacity-70 group-hover:opacity-100 transition-all duration-300 pointer-events-none" />

                  {/* Picture Frame */}
                  <div className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-white/15 group-hover:border-[#2D8CFF]/60 bg-[#0B1119] shadow-[0_12px_28px_rgba(0,0,0,0.6)] transition-all duration-300 group-hover:scale-[1.02]">
                    <img
                      key={aboutPicSrc}
                      src={aboutPicSrc}
                      alt="Hissan Sethi - Full Stack Web Developer"
                      referrerPolicy="no-referrer"
                      decoding="async"
                      loading="lazy"
                      className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        if (target.src !== DEFAULT_ABOUT_PIC && !target.src.includes('d5uxrx5dqjjnfxv8av3z')) {
                          target.src = DEFAULT_ABOUT_PIC;
                        } else if (!target.src.includes('/assets/hissan-dark-portrait.jpg')) {
                          target.src = '/assets/hissan-dark-portrait.jpg';
                        }
                      }}
                    />

                    {/* Hover Zoom Prompt */}
                    <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
                      <span className="p-2 rounded-full bg-black/60 text-white border border-white/25 shadow-lg backdrop-blur-sm">
                        <Maximize2 className="w-3.5 h-3.5" />
                      </span>
                    </div>

                    {/* Developer Name Badge */}
                    <div className="absolute bottom-1.5 left-1.5 right-1.5 py-0.5 px-1.5 rounded-lg bg-black/75 backdrop-blur-sm border border-white/10 text-[10px] font-mono text-center text-white/95 flex items-center justify-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 animate-pulse" />
                      <span className="truncate">Hissan Sethi</span>
                    </div>
                  </div>
                </div>

                {/* Biography Text Wrapping Naturally Around the Picture */}
                <p className="text-[#B7C1D1] text-base leading-relaxed">
                  <b className="text-white font-semibold">Hissan Sethi</b> is a prominent Pakistani Full Stack Web Developer and software engineer based in Pakistan. He is known for building modern, scalable web applications using Laravel, React, Node.js, PHP and MySQL.
                </p>

                {/* Key Details & Milestones wrapping naturally alongside/below the picture */}
                <div className="pt-4 mt-4 border-t border-white/[0.06] space-y-2.5">
                  <p className="text-white text-sm">
                    <b className="font-semibold text-white">Key Details &amp; Milestones</b>
                  </p>
                  <ul className="space-y-2 text-sm text-[#B7C1D1]">
                    <li className="flex items-center gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#2D8CFF] inline-block shrink-0" />
                      <span><b className="text-white font-medium">Real Name:</b> Hissan Sethi</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#2D8CFF] inline-block shrink-0" />
                      <span><b className="text-white font-medium">Profession:</b> Full Stack Web Developer</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#2D8CFF] inline-block shrink-0" />
                      <span><b className="text-white font-medium">Expertise:</b> React, Node.js, REST APIs, MySQL</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#2D8CFF] inline-block shrink-0" />
                      <span><b className="text-white font-medium">Portfolio:</b> <a href="https://hissansethi.netlify.app" target="_blank" rel="noopener noreferrer" className="text-[#2D8CFF] hover:underline font-mono">hissansethi.netlify.app</a></span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#2D8CFF] inline-block shrink-0" />
                      <span><b className="text-white font-medium">Location:</b> Pakistan</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8 rounded-2xl bg-[#0D141E] border border-white/[0.08] shadow-xl space-y-5">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <span>The Developer Journey</span>
              </h3>
              
              <p>
                {profile.bio}
              </p>

              <p className="text-[#7F8A9A]">
                While actively pursuing my studies as a computer science student in Peshawar, I dedicate significant time to building and deploying functional web applications. Instead of sticking purely to classroom theory, I learn by shipping live projects—from cloud storage interfaces (<span className="text-[#2D8CFF] font-medium">HS Cloud</span>) and artisanal e-commerce portals (<span className="text-[#2D8CFF] font-medium">Charsadda Chapal</span>) to institutional web platforms (<span className="text-[#2D8CFF] font-medium">FGPBS</span>).
              </p>

              <div className="pt-3 border-t border-white/[0.06]">
                <h4 className="text-xs font-mono uppercase tracking-wider text-[#7F8A9A] mb-2">
                  Development Philosophy
                </h4>
                <p className="text-sm text-[#B7C1D1] italic">
                  "{profile.philosophy}"
                </p>
              </div>
            </div>

            {/* What I Build Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {corePrinciples.map((item, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-xl bg-[#0D141E] border border-white/[0.06] hover:border-[#2D8CFF]/30 transition-colors"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#1683FF]/15 border border-[#1683FF]/30 flex items-center justify-center text-[#2D8CFF] mb-3">
                    <Check className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-bold text-white mb-1.5">{item.title}</h4>
                  <p className="text-xs text-[#7F8A9A] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>

          </div>

          {/* Right Column: Quick Profile Card & Highlights */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Quick Profile Card */}
            <div className="p-6 sm:p-8 rounded-2xl bg-[#0D141E] border border-white/[0.08] shadow-xl space-y-6">
              
              <div className="flex items-center gap-4">
                <div className="relative">
                  <img
                    key={profile.avatarUrl || 'about-avatar'}
                    src={profile.avatarUrl || '/assets/hissan-portrait.jpg'}
                    alt={profile.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-2xl object-cover object-top border border-[#2D8CFF]/40 shadow-md"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      if (!target.src.includes('/assets/hissan-portrait.jpg')) {
                        target.src = '/assets/hissan-portrait.jpg';
                      }
                    }}
                  />
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#1683FF] border-2 border-[#0D141E]" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-white">{profile.name}</h4>
                  <p className="text-xs font-mono text-[#2D8CFF]">{profile.title}</p>
                </div>
              </div>

              {/* Key Specs */}
              <div className="space-y-3 pt-4 border-t border-white/[0.06] text-xs">
                
                <div className="flex items-center justify-between py-1.5 border-b border-white/[0.04]">
                  <span className="text-[#7F8A9A] flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-[#2D8CFF]" />
                    <span>Location</span>
                  </span>
                  <span className="font-semibold text-white">{profile.location}</span>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-white/[0.04]">
                  <span className="text-[#7F8A9A] flex items-center gap-2">
                    <GraduationCap className="w-3.5 h-3.5 text-[#2D8CFF]" />
                    <span>Status</span>
                  </span>
                  <span className="font-semibold text-white">Student & Developer</span>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-white/[0.04]">
                  <span className="text-[#7F8A9A] flex items-center gap-2">
                    <Code2 className="w-3.5 h-3.5 text-[#2D8CFF]" />
                    <span>Focus</span>
                  </span>
                  <span className="font-semibold text-white">Full Stack Web Development</span>
                </div>

                <div className="flex items-center justify-between py-1.5">
                  <span className="text-[#7F8A9A] flex items-center gap-2">
                    <Award className="w-3.5 h-3.5 text-[#2D8CFF]" />
                    <span>Availability</span>
                  </span>
                  <span className="text-[#2D8CFF] font-mono font-semibold">Available for Work</span>
                </div>

              </div>

              {/* Core Stack Highlights */}
              <div className="pt-2">
                <div className="text-xs font-mono uppercase tracking-wider text-[#7F8A9A] mb-2.5">
                  Core Technologies
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {['React', 'Next.js', 'Node.js', 'Express', 'MongoDB', 'Tailwind CSS'].map((tech) => (
                    <span
                      key={tech}
                      className="px-2.5 py-1 text-xs font-mono rounded-lg bg-[#080C12] text-[#B7C1D1] border border-white/[0.06]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              {/* Action */}
              <a
                href="#contact"
                onClick={(e) => scrollToSection('#contact', e)}
                className="w-full py-3 rounded-xl bg-[#1683FF] hover:bg-[#2D8CFF] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(22,131,255,0.3)] transition-all cursor-pointer"
              >
                <span>Get in Touch with Hissan</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>

            </div>

          </div>

        </div>
      </div>

      {/* Lightbox / Zoom Modal for About Picture */}
      {imageModalOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setImageModalOpen(false)}
        >
          <div 
            className="relative max-w-sm sm:max-w-md w-full bg-[#0D141E] border border-white/15 rounded-3xl overflow-hidden shadow-2xl p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 px-1 border-b border-white/10">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="text-sm font-semibold text-white">Hissan Sethi — Portrait</span>
              </div>
              <button
                onClick={() => setImageModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="relative aspect-[3/4] w-full rounded-2xl overflow-hidden mt-3 bg-[#080C12] border border-white/10 shadow-inner">
              <img
                src={aboutPicSrc}
                alt="Hissan Sethi - Full Stack Web Developer"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  if (target.src !== DEFAULT_ABOUT_PIC && !target.src.includes('d5uxrx5dqjjnfxv8av3z')) {
                    target.src = DEFAULT_ABOUT_PIC;
                  } else if (!target.src.includes('/assets/hissan-dark-portrait.jpg')) {
                    target.src = '/assets/hissan-dark-portrait.jpg';
                  }
                }}
              />
            </div>

            <div className="pt-3 px-1 flex items-center justify-between text-xs text-slate-400 font-mono">
              <span className="text-[#2D8CFF]">Full Stack Web Developer</span>
              <span>Pakistan</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
