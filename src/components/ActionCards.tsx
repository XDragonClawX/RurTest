/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ActionCard, ActionCardId } from '../types';
import { 
  Briefcase, FlaskConical, Sprout, Sparkles, 
  Hammer, Train, AlertCircle, Coins, Heart 
} from 'lucide-react';

interface ActionCardsProps {
  cards: ActionCard[];
  onSelectCard: (cardId: ActionCardId) => void;
  selectedCardId: ActionCardId | null;
  onActivateRurtalbahnSwap: (index: number) => void;
  rurtalbahnSwappedPositions: number[]; // Positions that have been swapped with Rurtalbahn
  gold: number;
}

export const ActionCards: React.FC<ActionCardsProps> = ({
  cards,
  onSelectCard,
  selectedCardId,
  onActivateRurtalbahnSwap,
  rurtalbahnSwappedPositions,
  gold
}) => {
  // Translate card id to current localized description based on strength
  const getStrengthStats = (id: ActionCardId, strength: number) => {
    switch (id) {
      case 'funding':
        switch (strength) {
          case 1: return { title: 'Kommunalhilfe', text: '+20 Euro', icon: '💰' };
          case 2: return { title: 'Kreiszuschuss', text: '+40 Euro, +1 Forschung (🧪)', icon: '🧪' };
          case 3: return { title: 'Landesförderung', text: '+70 Euro, +2 Forschung (🧪)', icon: '🏛️' };
          case 4: return { title: 'Klimaschutzfonds', text: '+110 Euro, +3 Forschung (🧪)', icon: '🌱' };
          case 5: return { title: 'EU LIFE+ Grant', text: '+180 Euro, +5 Forschung (🧪), +15 Naturpunkte (NP)', icon: '🇪🇺' };
          default: return { title: 'Förderung', text: '', icon: '' };
        }
      case 'research':
        switch (strength) {
          case 1: return { title: 'Ufer-Monitoring', text: '+2 Forschung (🧪)', icon: '🧪' };
          case 2: return { title: 'Fischlaich-Prospektion', text: '+4 Forschung (🧪), +5 NP', icon: '🐟' };
          case 3: return { title: 'Sedimentanalyse', text: '+6 Forschung (🧪), +10 NP', icon: '🧬' };
          case 4: return { title: 'Elwas Datenabgleich', text: '+8 Forschung (🧪), +15 NP', icon: '📡' };
          case 5: return { title: 'Biostation Düren Kooperation', text: '+12 Forschung (🧪), +25 NP', icon: '🔬' };
          default: return { title: 'Forschung', text: '', icon: '' };
        }
      case 'plant':
        switch (strength) {
          case 1: return { title: 'Lokales Gärtnern', text: 'Wandle 1 Acker -> Wiese (kostet 10 Euro)', icon: '🌱' };
          case 2: return { title: 'Auenaufwertung', text: 'Acker -> Wiese (Gratis) oder Wiese -> Auenwald (kostet 20 Euro)', icon: '🌳' };
          case 3: return { title: 'Breitbandbepflanzung', text: 'Wandle 2 Acker -> Wiese (Gratis) oder 1 -> Auenwald (kostet 15 Euro)', icon: '🌲' };
          case 4: return { title: 'Sukzessions-Schutz', text: 'Wandle 2 Wiesen -> Auenwald (kosten je 10 Euro)', icon: '🍃' };
          case 5: return { title: 'Auenwald-Initiative', text: 'Wandle 2 beliebige karge Felder -> Auenwald (Vollkommen Gratis!)', icon: '🌿' };
          default: return { title: 'Pflanzen', text: '', icon: '' };
        }
      case 'water':
        switch (strength) {
          case 1: return { title: 'Strömungslenker', text: '+2% Durchgängigkeit (kostet 15 Euro)', icon: '💧' };
          case 2: return { title: 'Uferentfesselung', text: '+5% Durchgängigkeit, sättigt Bodenfeuchtigkeit (kostet 20 Euro)', icon: '🌊' };
          case 3: return { title: 'Flussdynamisierung', text: 'Bohre Flussarm auf, +8% Durchgängigkeit (kostet 25 Euro)', icon: '🌀' };
          case 4: return { title: 'Hydrologischer Umbau', text: '+12% Gewässerdurchgängigkeit, -10% Hochwassergefahr (kostet 30 Euro)', icon: '🏞️' };
          case 5: return { title: 'System-Durchbruch', text: '+20% Gewässerdurchgängigkeit, -20% Hochwassergefahr (kostet 40 Euro)', icon: '🌟' };
          default: return { title: 'Wasser leiten', text: '', icon: '' };
        }
      case 'build':
        switch (strength) {
          case 1: return { title: 'Kleininfrastruktur', text: 'Baue Baulevel 1 Bauwerke (Radweg, Infotafel, Parkplatz)', icon: '🔨' };
          case 2: return { title: 'Uferbiotope', text: 'Baue bis Baulevel 2 (Totholz, Amphibienteich, Vogelschutz, Rastplatz)', icon: '🦆' };
          case 3: return { title: 'Wasserkraft-Mod', text: 'Baue bis Baulevel 3 (Flutmulde, Sohlgleite, Retentionsbecken, Kiesbank)', icon: '⚙️' };
          case 4: return { title: 'Technikbauten', text: 'Baue bis Baulevel 4 (Klärwerk, Biberstation*, Solardach, Kompost)', icon: '🔧' };
          case 5: return { title: 'EU LIFE+ Meilenstein', text: 'Baue Großprojekte Baulevel 5 (Auwald, Altarm, Lachsstation, Solarpark, Wind, ÖkoZ) mit -1 Rabatt!', icon: '🏆' };
          default: return { title: 'Bauen', text: '', icon: '' };
        }
      default:
        return { title: '', text: '', icon: '' };
    }
  };

  const getCardIconComponent = (id: ActionCardId) => {
    switch (id) {
      case 'funding': return <Briefcase className="w-5 h-5 text-amber-600" />;
      case 'research': return <FlaskConical className="w-5 h-5 text-sky-600" />;
      case 'plant': return <Sprout className="w-5 h-5 text-emerald-600" />;
      case 'water': return <Sparkles className="w-5 h-5 text-sky-500" />;
      case 'build': return <Hammer className="w-5 h-5 text-slate-600" />;
    }
  };

  const getBorderColor = (id: ActionCardId, isSelected: boolean) => {
    if (isSelected) {
      switch (id) {
        case 'plant': return 'border-2 border-emerald-500 shadow-[0_4px_15px_rgba(16,185,129,0.15)] ring-2 ring-emerald-500/20';
        case 'water': return 'border-2 border-sky-500 shadow-[0_4px_15px_rgba(14,165,233,0.15)] ring-2 ring-sky-500/20';
        case 'research': return 'border-2 border-sky-500 shadow-[0_4px_15px_rgba(14,165,233,0.15)] ring-2 ring-sky-500/20';
        default: return 'border-2 border-emerald-500 shadow-[0_4px_15px_rgba(16,185,129,0.15)] ring-2 ring-emerald-500/20';
      }
    }
    return 'border border-slate-200/60 bg-white/90 hover:bg-white';
  };

  const getRomanNumeral = (strength: number) => {
    const numerals = ['I', 'II', 'III', 'IV', 'V'];
    return numerals[strength - 1] || '';
  };

  // Render cards sorted by position (0 to 4 left-to-right)
  const sortedCards = [...cards].sort((a, b) => a.position - b.position);

  return (
    <div className="w-full select-none">
      <div className="flex justify-between items-center mb-3">
        <h3 className="font-display text-base font-bold text-slate-800 flex items-center gap-2">
          <span className="material-symbols-outlined text-emerald-600 text-[18px]">calendar_view_week</span>
          AKTIONS-TABLEAU <span className="font-mono text-xs text-slate-400 font-medium">(SLOT-SYSTEM)</span>
        </h3>
        <p className="font-mono text-[10px] text-slate-500 max-w-sm text-right leading-tight">
          Nutzung setzt Karte auf Stärke I zurück. Karten links rücken auf und werden stärker. Upgradepfad wächst nach rechts!
        </p>
      </div>

      {/* Grid of 5 action slots */}
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-3.5">
        {sortedCards.map((card) => {
          const strength = card.position + 1;
          const isSelected = selectedCardId === card.id;
          const info = getStrengthStats(card.id, strength);
          const isSwappedBahn = rurtalbahnSwappedPositions.includes(card.position);

          return (
            <div 
              key={card.id}
              onClick={() => onSelectCard(card.id)}
              className={`game-card relative overflow-hidden flex flex-col p-4 cursor-pointer hover:-translate-y-1 ${getBorderColor(card.id, isSelected)}`}
            >
              {/* Card Strength Header Label */}
              <div className="flex justify-between items-center mb-3">
                <span className="text-[10px] font-mono text-slate-400 font-bold tracking-wider">SLOT {card.position + 1}</span>
                <span className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                  strength === 5 
                    ? 'bg-emerald-100 text-emerald-800' 
                    : strength >= 3 
                      ? 'bg-sky-100 text-sky-800' 
                      : 'bg-slate-100 text-slate-600'
                }`}>
                  STÄRKE {getRomanNumeral(strength)}
                </span>
              </div>

              {/* Swapped with Rurtalbahn banner */}
              {isSwappedBahn && (
                <div className="absolute top-10 left-0 right-0 py-1 bg-amber-500 text-white font-label-caps text-[9px] font-bold text-center z-10 flex items-center justify-center gap-1 shadow-sm">
                  <Train className="w-3 h-3 fill-white" /> RURTALBAHN SWAP
                </div>
              )}

              {/* Title & Icon of Card */}
              <div className="flex items-center gap-2.5 mb-2.5">
                <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                  {getCardIconComponent(card.id)}
                </div>
                <div>
                  <h4 className="font-display text-xs font-bold text-slate-800 line-clamp-1">{card.name}</h4>
                  <p className="font-sans text-[10px] text-slate-500 line-clamp-1">{card.description}</p>
                </div>
              </div>

              {/* Divider */}
              <div className="h-px bg-slate-200/60 my-2.5"></div>

              {/* Contextual effect stats */}
              <div className="flex-grow flex flex-col justify-end">
                <div className="flex items-center gap-1.5 mb-1 bg-slate-50 p-1.5 rounded-lg border border-slate-100">
                  <span className="text-sm">{info.icon}</span>
                  <span className="font-display text-[11px] text-slate-700 font-bold line-clamp-1">{info.title}</span>
                </div>
                <p className="font-sans text-[11px] text-emerald-700 font-semibold leading-tight select-none">
                  {info.text}
                </p>
              </div>

              {/* Trigger indicator */}
              <div className="mt-3 flex justify-between items-center text-[10px] text-slate-400 font-mono">
                <span>Stufe {strength}</span>
                <span className="text-emerald-600 hover:underline">Anwenden</span>
              </div>

              {/* Quick exchange with Rurtalbahn (Train) slot */}
              <button 
                id={`swap-bahn-${card.position}`}
                onClick={(e) => {
                  e.stopPropagation(); // prevent card selection
                  onActivateRurtalbahnSwap(card.position);
                }}
                title="Temporär durch Rurtalbahn-Transportaktion ersetzen"
                className="absolute top-1 right-24 bg-slate-100/80 border border-slate-200 hover:border-amber-500 p-1 rounded text-slate-500 hover:text-amber-600 transition-all text-[9.5px] font-mono flex items-center gap-0.5 cursor-pointer"
              >
                <Train className="w-2.5 h-2.5" /> Swap
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
