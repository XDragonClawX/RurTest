/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Tech } from '../types';
import { 
  Award, Briefcase, FlaskConical, Sprout, Sparkles, 
  Home, Compass, ShieldAlert, BookOpen 
} from 'lucide-react';

interface TechTreeProps {
  techs: Tech[];
  researchPoints: number;
  onResearchTech: (id: string, cost: number) => void;
}

export const TechTree: React.FC<TechTreeProps> = ({
  techs,
  researchPoints,
  onResearchTech
}) => {
  
  const getTechIcon = (id: string) => {
    switch (id) {
      case 'biber_management': return <Home className="w-5 h-5 text-amber-600" />;
      case 'lachs_programm': return <Award className="w-5 h-5 text-amber-500" />;
      case 'mikroschadstoffe': return <Sparkles className="w-5 h-5 text-sky-600" />;
      case 'energiewende': return <Compass className="w-5 h-5 text-emerald-600" />;
      case 'schoellershammer_trans': return <BookOpen className="w-5 h-5 text-slate-500" />;
      default: return <FlaskConical className="w-5 h-5 text-emerald-800" />;
    }
  };

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-3">
        <h3 className="font-display text-base font-bold text-slate-800 flex items-center gap-2">
          <FlaskConical className="w-5 h-5 text-emerald-700" />
          NATURSCHUTZ-FORSCHUNGSSPUREN
        </h3>
        <div className="bg-emerald-50 border border-emerald-200/80 px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 shadow-sm">
          <span className="animate-pulse text-xs">🧪</span>
          <span className="font-mono text-xs text-emerald-800 font-bold tracking-wider">RESEARCH POOL: <strong className="font-mono text-emerald-950 text-sm">{researchPoints} 🧪</strong></span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-5 gap-3.5">
        {techs.map((tech) => {
          const isAffordable = researchPoints >= tech.cost;
          const canResearch = !tech.unlocked && isAffordable;

          return (
            <div 
              key={tech.id}
              className={`game-card p-4 flex flex-col justify-between border cursor-default relative overflow-hidden transition-all duration-300 ${
                tech.unlocked 
                  ? 'bg-emerald-50/70 border-emerald-300 shadow-sm' 
                  : canResearch
                    ? 'bg-amber-50/50 border-amber-350 hover:border-amber-400 hover:-translate-y-0.5 shadow-xs'
                    : 'opacity-65 bg-slate-50 border-slate-200/60'
              }`}
            >
              <div>
                {/* Visual state headers */}
                <div className="flex justify-between items-center mb-2.5">
                  <span className="font-mono text-[9px] text-slate-400 font-bold uppercase">TECHNOLOGIE</span>
                  {tech.unlocked ? (
                    <span className="font-label-caps text-[8px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">ERFORSCHT</span>
                  ) : (
                    <span className="font-mono text-[9px] text-amber-600 font-bold flex items-center gap-0.5 bg-amber-50 px-1.5 py-0.5 rounded-full border border-amber-200/65">
                      {tech.cost} 🧪
                    </span>
                  )}
                </div>

                {/* Tech body info */}
                <div className="flex items-start gap-2.5 mb-2">
                  <div className={`p-1.5 rounded-lg border ${
                    tech.unlocked ? 'bg-white border-emerald-200/80 shadow-xs' : 'bg-white border-slate-200 shadow-xs'
                  }`}>
                    {getTechIcon(tech.id)}
                  </div>
                  <div>
                    <h4 className="font-display text-xs font-bold text-slate-800 leading-normal line-clamp-1">{tech.name}</h4>
                    <p className="font-sans text-[10.5px] text-slate-500 leading-snug line-clamp-2 mt-1 font-medium">{tech.description}</p>
                  </div>
                </div>
              </div>

              {/* Research Trigger Button */}
              <div className="mt-4 flex justify-end">
                {tech.unlocked ? (
                  <div className="text-[10px] text-emerald-700 font-mono flex items-center gap-1 font-bold">
                    ✓ Freigeschaltet
                  </div>
                ) : (
                  <button 
                    id={`research-tech-${tech.id}`}
                    onClick={() => {
                      if (canResearch) {
                        onResearchTech(tech.id, tech.cost);
                      }
                    }}
                    disabled={!canResearch}
                    className={`w-full font-label-caps text-[10px] font-bold py-1.5 px-3 rounded-lg text-center transition-all ${
                      canResearch 
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700 font-bold cursor-pointer shadow-xs active:scale-95' 
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed border-transparent'
                    }`}
                  >
                    {!isAffordable ? '🧪 ZU TEUER' : '🔬 ERFORSCHEN'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
