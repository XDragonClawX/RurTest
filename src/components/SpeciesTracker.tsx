/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Species } from '../types';
import { 
  Award, Fish, Sparkles, AlertCircle, Info, BookOpen, 
  Trees, Flame, HelpCircle, CheckCircle2, ArrowRight
} from 'lucide-react';

interface SpeciesTrackerProps {
  species: Species[];
  connectivity: number;
  reforestedTilesCount: number;
  onUnlockSpecies: (id: string) => void;
}

export const SpeciesTracker: React.FC<SpeciesTrackerProps> = ({
  species,
  connectivity,
  reforestedTilesCount,
  onUnlockSpecies
}) => {
  const [selectedProfId, setSelectedProfId] = useState<string | null>(null);

  const getSpeciesIcon = (id: string, colorClass: string) => {
    switch (id) {
      case 'biber': return <Trees className={`w-5 h-5 ${colorClass}`} />;
      case 'eisvogel': return <Flame className={`w-5 h-5 ${colorClass}`} />;
      case 'lachs': return <Award className={`w-5 h-5 ${colorClass}`} />;
      default: return <Fish className={`w-5 h-5 ${colorClass}`} />;
    }
  };

  const getSpeciesProfile = (id: string): Species | undefined => {
    return species.find(x => x.id === id);
  };

  const selectedSpecies = selectedProfId ? getSpeciesProfile(selectedProfId) : null;
  const fishChain = species.filter(s => ['groppe', 'bachneunauge', 'meerforelle', 'lachs'].includes(s.id));
  const otherFauna = species.filter(s => !['groppe', 'bachneunauge', 'meerforelle', 'lachs'].includes(s.id));

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-display text-base font-bold text-slate-800 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-emerald-600" />
          ARTENSCHUTZ &amp; BIOLOGISCHER PFAD
        </h3>
        <span className="font-mono text-[10px] text-slate-400 font-medium">
          Rur-Konnektivität: <strong className="text-sky-600">{connectivity}%</strong> | Auenwald: <strong className="text-emerald-600">{reforestedTilesCount} Flächen</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Fish progression vertical timeline chain */}
        <div className="md:col-span-2 glass-panel border border-slate-200/80 bg-white/95 p-4 rounded-2xl flex flex-col justify-between shadow-sm">
          <div className="mb-3.5">
            <h4 className="font-display text-xs font-bold text-slate-800 tracking-wide uppercase">Wanderfisch-Meilensteine (WRRL Progression)</h4>
            <p className="font-sans text-[10px] text-slate-500">Schalte Querbauwerke frei, um anspruchsvollere Arten flussaufwärts anzusiedeln.</p>
          </div>

          <div className="relative flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 py-2">
            
            {/* Draw a connecting progress track in background */}
            <div className="absolute left-[20px] sm:left-4 sm:right-4 top-4 bottom-4 sm:bottom-auto sm:h-1 bg-slate-100 rounded pointer-events-none z-0">
              <div 
                className="bg-emerald-600 h-full rounded transition-all duration-500" 
                style={{ width: `${Math.min(100, (connectivity / 60) * 100)}%` }}
              />
            </div>

            {fishChain.map((fish, idx) => {
              const isLockedByConnectivity = connectivity < fish.requiredConnectivity;
              const hasPrevUnlocked = idx === 0 || fishChain[idx - 1].unlocked;
              
              // Salmon extra condition
              const isSalmonUnlocked = fish.id === 'lachs' && hasPrevUnlocked && connectivity >= 60;
              
              // Standard trigger
              const canBeUnlocked = !fish.unlocked && !isLockedByConnectivity && hasPrevUnlocked;

              return (
                <div 
                  key={fish.id}
                  onClick={() => setSelectedProfId(fish.id)}
                  className={`relative z-10 flex-1 flex flex-row sm:flex-col items-center gap-2.5 p-2 sm:p-3 rounded-xl border cursor-pointer transition-all ${
                    fish.unlocked 
                      ? 'bg-emerald-50 border-emerald-200 hover:bg-emerald-100/50' 
                      : canBeUnlocked
                        ? 'bg-amber-50 border-amber-300/60 animate-pulse hover:bg-amber-100'
                        : 'bg-slate-50/50 border-slate-100 opacity-60 hover:opacity-90'
                  }`}
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    fish.unlocked 
                      ? 'bg-emerald-600 text-white' 
                      : canBeUnlocked
                        ? 'bg-amber-400 text-white'
                        : 'bg-slate-200 text-slate-400'
                  }`}>
                    {fish.unlocked ? <CheckCircle2 className="w-5 h-5 stroke-[2.5]" /> : getSpeciesIcon(fish.id, 'w-5 h-5')}
                  </div>

                  <div className="text-left sm:text-center">
                    <h5 className="font-display text-[11px] font-bold text-slate-800 line-clamp-1">{fish.name}</h5>
                    <p className="font-mono text-[9px] text-slate-400 font-semibold">Durchgäng. ≥ {fish.requiredConnectivity}%</p>
                    
                    {/* Status badges */}
                    {fish.unlocked ? (
                      <span className="inline-block mt-1 font-label-caps text-[8px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded-full font-bold">ANGESIEDELT</span>
                    ) : canBeUnlocked ? (
                      <button 
                        id={`unlock-fish-${fish.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onUnlockSpecies(fish.id);
                        }}
                        className="mt-1 font-label-caps text-[8px] bg-amber-400 text-white px-1.5 py-0.5 rounded-full font-bold hover:bg-amber-500 shadow-xs cursor-pointer"
                      >
                        ANSIEDELN
                      </button>
                    ) : (
                      <span className="inline-block mt-1 font-label-caps text-[8px] bg-slate-100 text-slate-400 px-1.5 py-0.5 rounded-full font-bold">GESPERRT</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Fauna and environmental synergistic species */}
        <div className="glass-panel border border-slate-200/80 bg-white/95 p-4 rounded-2xl flex flex-col justify-between shadow-sm">
          <div className="mb-3">
            <h4 className="font-display text-xs font-bold text-slate-800 tracking-wide uppercase">Habitat-Spezialisten (Synergien)</h4>
            <p className="font-sans text-[10px] text-slate-500">Schaffen Sie Auenwald-Habitate, um Biber &amp; Eisvögel anzulocken.</p>
          </div>

          <div className="flex flex-col gap-2.5">
            {otherFauna.map((fauna) => {
              const reqAuen = fauna.requiredReforestedTiles || 0;
              const hasReqAuen = reforestedTilesCount >= reqAuen;
              
              const isBiber = fauna.id === 'biber';
              
              // Biber needs "biber_management" tech
              const isReady = !fauna.unlocked && hasReqAuen;

              return (
                <div 
                  key={fauna.id}
                  onClick={() => setSelectedProfId(fauna.id)}
                  className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-all ${
                    fauna.unlocked 
                      ? 'bg-emerald-50 border-emerald-200/80 shadow-xs' 
                      : isReady
                        ? 'bg-amber-50 border-amber-300 animate-pulse'
                        : 'bg-slate-50/50 border-slate-100 opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      fauna.unlocked ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-400'
                    }`}>
                      {getSpeciesIcon(fauna.id, 'w-4.5 h-4.5')}
                    </div>
                    <div>
                      <h5 className="font-display text-[11px] font-bold text-slate-800 leading-normal">{fauna.name}</h5>
                      <span className="font-mono text-[9px] text-slate-400 font-semibold">Min. {reqAuen} Auen-Knoten</span>
                    </div>
                  </div>

                  {fauna.unlocked ? (
                    <span className="font-label-caps text-[8px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">AKTIV</span>
                  ) : isReady ? (
                    <button 
                      id={`unlock-fauna-${fauna.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onUnlockSpecies(fauna.id);
                      }}
                      className="font-label-caps text-[8px] bg-amber-400 text-white px-2 py-0.5 rounded-full font-bold hover:bg-amber-500 cursor-pointer shadow-xs"
                    >
                      ANSPIELEN
                    </button>
                  ) : (
                    <span className="font-label-caps text-[8px] bg-slate-100 text-slate-400 px-2 py-0.5 rounded-full font-bold">WARTEN</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Interactive Species detailed Steckbrief Overlay */}
      {selectedSpecies && (
        <div id="species-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md">
          <div id="species-profile-modal" className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xl flex flex-col">
            
            {/* Header banner with name and scientific latin name */}
            <div className="p-6 bg-slate-50 border-b border-slate-100 relative flex justify-between items-start">
              <div>
                <span className="font-mono text-[9px] text-slate-400 font-bold tracking-widest uppercase">ECOLOGICAL FACT SHEET | SPECIES PROFILE</span>
                <h4 className="font-display text-lg font-bold text-slate-800 mt-1 leading-normal">{selectedSpecies.name}</h4>
                <p className="font-sans text-xs text-emerald-700 italic leading-tight">{selectedSpecies.latinName}</p>
              </div>
              <button 
                id="close-species-modal"
                onClick={() => setSelectedProfId(null)}
                className="text-slate-400 hover:text-slate-800 font-mono text-lg p-1 bg-slate-100 hover:bg-slate-200 rounded-full transition-all w-8 h-8 flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Profile contents */}
            <div className="p-6 overflow-y-auto max-h-[380px] space-y-4 no-scrollbar text-slate-800">
              
              {/* Rewards on unlock / Status info */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-150">
                  <span className="font-mono text-[9px] text-slate-400 font-bold uppercase">ARTENSCHUTZ-STATUS</span>
                  <p className="font-display font-bold text-sm text-slate-700 mt-1">
                    {selectedSpecies.unlocked ? '🟢 RE-ETABLIERT' : '🔴 AUSGEROTTET'}
                  </p>
                </div>
                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-150">
                  <span className="font-mono text-[9px] text-slate-400 font-bold uppercase">FORTSCHRITT-PRÄMIE</span>
                  <p className="font-display font-bold text-sm text-emerald-600 mt-1">+{selectedSpecies.npReward} Naturpunkte (NP)</p>
                </div>
              </div>

              {/* Bio description */}
              <div>
                <h5 className="font-display text-xs font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-emerald-600" /> BESCHREIBUNG
                </h5>
                <p className="font-sans text-xs text-slate-600 leading-relaxed font-medium">
                  {selectedSpecies.description}
                </p>
              </div>

              {/* History & historical occurrence in Rur */}
              <div>
                <h5 className="font-display text-xs font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-amber-500" /> HISTORISCHES IN DER RUR
                </h5>
                <p className="font-sans text-xs text-slate-600 leading-relaxed font-medium">
                  {selectedSpecies.history}
                </p>
              </div>

              {/* Cause of extinction */}
              <div className="bg-red-50 border border-red-100 p-3 rounded-xl">
                <h5 className="font-display text-xs font-bold text-red-700 mb-1 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-red-600" /> AUSROTTUNGSURSACHE (KREIS DÜREN)
                </h5>
                <p className="font-sans text-xs text-red-800 leading-relaxed font-medium">
                  {selectedSpecies.causeOfExtinction}
                </p>
              </div>

              {/* Recovery reason */}
              <div className="bg-emerald-50 border border-emerald-150 p-3 rounded-xl">
                <h5 className="font-display text-xs font-bold text-emerald-700 mb-1 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> RE-SOW-BEDINGUNG &amp; EFFEKT
                </h5>
                <p className="font-sans text-xs text-emerald-800 leading-relaxed font-medium">
                  {selectedSpecies.recoveryReason}
                </p>
              </div>

            </div>

            {/* Footer with closed action button in slate style */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button 
                id="close-species-modal-footer"
                onClick={() => setSelectedProfId(null)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-label-caps text-xs font-bold px-5 py-2.5 rounded-xl transition-all active:scale-95 cursor-pointer shadow-xs"
              >
                PROFIL SCHLIESSEN
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
