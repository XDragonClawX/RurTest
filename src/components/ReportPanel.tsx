/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { HistoryPoint, Achievement, Species } from '../types';
import { 
  Trophy, TrendingUp, HelpCircle, FileText, Printer, Award,
  CheckCircle, Globe, Flag, Landmark, Share2, Clipboard, Zap
} from 'lucide-react';

interface ReportPanelProps {
  history: HistoryPoint[];
  achievements: Achievement[];
  species: Species[];
  np: number;
  gold: number;
  bio: number;
  h2o: number;
  acceptance: number;
  paperMillMode: string;
  cooperativeFounded: boolean;
  round: number;
  monthName: string;
}

export const ReportPanel: React.FC<ReportPanelProps> = ({
  history,
  achievements,
  species,
  np,
  gold,
  bio,
  h2o,
  acceptance,
  paperMillMode,
  cooperativeFounded,
  round,
  monthName
}) => {
  const [activeTab, setActiveTab] = useState<'charts' | 'achievements' | 'news' | 'certificate'>('charts');

  // SVG Line Chart Drawer
  const drawLineChart = (dataKey: 'bio' | 'h2o' | 'acceptance', colorHex: string, title: string) => {
    if (history.length === 0) return null;
    
    const chartHeight = 110;
    const chartWidth = 320;
    const padding = 20;

    const maxRoundIdx = 40;
    const points = history.map((p) => {
      const rx = padding + ((p.round - 1) / maxRoundIdx) * (chartWidth - padding * 2);
      // Invert Y axes: 100% at top (value: padding), 0% at bottom (value: chartHeight - padding)
      const ry = (chartHeight - padding) - (p[dataKey] / 100) * (chartHeight - padding * 2);
      return `${rx},${ry}`;
    }).join(' ');

    const lastPoint = history[history.length - 1];
    const curVal = lastPoint ? lastPoint[dataKey] : 0;

    return (
      <div className="glass-panel border border-slate-200/80 bg-white/95 p-4 rounded-2xl flex-1 min-w-[240px] shadow-sm">
        <div className="flex justify-between items-center mb-2.5">
          <span className="font-display text-xs font-bold text-slate-700 uppercase">{title}</span>
          <span className="font-mono text-sm font-bold" style={{ color: colorHex }}>{curVal}%</span>
        </div>
        <div className="relative w-full">
          <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-auto">
            {/* Grid background markers */}
            <line x1={padding} y1={padding} x2={chartWidth - padding} y2={padding} className="stroke-slate-200/50" strokeDasharray="3 3"/>
            <line x1={padding} y1={chartHeight / 2} x2={chartWidth - padding} y2={chartHeight / 2} className="stroke-slate-200/50" strokeDasharray="3 3"/>
            <line x1={padding} y1={chartHeight - padding} x2={chartWidth - padding} y2={chartHeight - padding} className="stroke-slate-200" />

            {/* Gradient fill area under the line */}
            {points && (
              <polygon 
                points={`${padding},${chartHeight - padding} ${points} ${chartWidth - padding},${chartHeight - padding}`} 
                fill={`url(#area-${dataKey})`} 
                opacity="0.12"
              />
            )}

            {/* Actual line */}
            {points && (
              <polyline 
                points={points} 
                fill="none" 
                stroke={colorHex} 
                strokeWidth="2.5" 
                strokeLinecap="round" 
                strokeLinejoin="round" 
              />
            )}

            {/* Gradients */}
            <defs>
              <linearGradient id={`area-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={colorHex} />
                <stop offset="100%" stopColor={colorHex} stopOpacity="0" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>
    );
  };

  const unlockedCount = achievements.filter(x => x.unlocked).length;
  const unlockedPercent = Math.round((unlockedCount / achievements.length) * 100);

  // Trigger printable view for the Certificate
  const triggerPrintWindow = () => {
    window.print();
  };

  return (
    <div className="w-full select-none">
      
      {/* Navigation Tab Header */}
      <div className="flex border-b border-slate-200 mb-5 overflow-x-auto no-scrollbar gap-1.5 pb-1">
        <button 
          id="tab-charts"
          onClick={() => setActiveTab('charts')}
          className={`px-4 py-2.5 font-label-caps text-[11px] font-bold border-b-2 transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
            activeTab === 'charts' 
              ? 'text-emerald-700 border-emerald-600 bg-emerald-50/60 rounded-t-xl' 
              : 'text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-50 rounded-t-xl'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" /> METRICS &amp; GRAPHS
        </button>
        <button 
          id="tab-achievements"
          onClick={() => setActiveTab('achievements')}
          className={`px-4 py-2.5 font-label-caps text-[11px] font-bold border-b-2 transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
            activeTab === 'achievements' 
              ? 'text-emerald-700 border-emerald-600 bg-emerald-50/60 rounded-t-xl' 
              : 'text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-50 rounded-t-xl'
          }`}
        >
          <Trophy className="w-3.5 h-3.5 text-amber-500" /> TROPHÄEN ({unlockedCount}/16)
        </button>
        <button 
          id="tab-news"
          onClick={() => setActiveTab('news')}
          className={`px-4 py-2.5 font-label-caps text-[11px] font-bold border-b-2 transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
            activeTab === 'news' 
              ? 'text-emerald-700 border-emerald-600 bg-emerald-50/60 rounded-t-xl' 
              : 'text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-50 rounded-t-xl'
          }`}
        >
          <FileText className="w-3.5 h-3.5 text-amber-600" /> HEADLINES (NEWS)
        </button>
        <button 
          id="tab-certificate"
          onClick={() => setActiveTab('certificate')}
          className={`px-4 py-2.5 font-label-caps text-[11px] font-bold border-b-2 transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
            activeTab === 'certificate' 
              ? 'text-emerald-700 border-emerald-600 bg-emerald-50/60 rounded-t-xl' 
              : 'text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-50 rounded-t-xl'
          }`}
        >
          <Award className="w-3.5 h-3.5 text-amber-500" /> ZERTIFIKAT
        </button>
      </div>

      {/* TAB: CHARTS & INDEX PROGRESSION */}
      {activeTab === 'charts' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {drawLineChart('bio', '#10b981', '🧬 BIODIVERSITÄTSWERTE (FFH/NSG)')}
            {drawLineChart('h2o', '#0ea5e9', '💧 WRRL WASSER-QUALITÄT')}
            {drawLineChart('acceptance', '#f43f5e', '🤝 SOZIALE AKZEPTANZ / BÜRGER')}
          </div>
          
          <div className="bg-emerald-50/50 border border-emerald-200/50 p-4.5 rounded-2xl shadow-sm">
            <h4 className="font-display text-xs font-bold text-emerald-800 mb-2 uppercase tracking-wider">Wissenschaftliche Analyse (ELWAS &amp; LINFOS NRW)</h4>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs font-sans text-slate-700">
              <div>
                <p className="font-mono text-[9px] text-slate-400 font-bold uppercase">Durchgängigkeit</p>
                <p className="font-display text-sm font-bold text-slate-800 mt-1">{bio > 50 ? 'GUT (Durchlässig)' : 'MÄSSIG bis KRITISCH'}</p>
                <p className="mt-1 text-[11px] text-slate-500 leid-relaxed">Kieslaicher wie Groppen kehren flussweit zurück.</p>
              </div>
              <div>
                <p className="font-mono text-[9px] text-slate-400 font-bold uppercase">Paperfabrik-Modus</p>
                <p className="font-display text-sm font-bold text-emerald-700 mt-1">{paperMillMode}</p>
                <p className="mt-1 text-[11px] text-slate-500 leid-relaxed">Wichtiges steuerndes Element der Dürener Wertschöpfung.</p>
              </div>
              <div>
                <p className="font-mono text-[9px] text-slate-400 font-bold uppercase">Genossenschaft</p>
                <p className="font-display text-sm font-bold text-slate-800 mt-1">{cooperativeFounded ? '✅ GEGRÜNDET' : '❌ FEHLEND'}</p>
                <p className="mt-1 text-[11px] text-slate-500 leid-relaxed">Neutralisiert NIMBY-Proteste für energetischen Ausbau.</p>
              </div>
              <div>
                <p className="font-mono text-[9px] text-slate-400 font-bold uppercase">Siegbedingungen</p>
                <p className="font-display text-sm font-bold text-emerald-700 mt-1">
                  {bio >= 80 && h2o >= 80 && acceptance >= 80 ? '🏆 BEREIT' : 'AUSFÜHREND'}
                </p>
                <p className="mt-1 text-[11px] text-slate-500 leid-relaxed">Echte ökologische Schwellenwerte gem. EU-Vorgabe 2027.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: ACHIEVEMENTS PROG */}
      {activeTab === 'achievements' && (
        <div>
          <div className="mb-4 bg-emerald-50/50 border border-emerald-100/60 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <h4 className="font-display text-xs font-bold text-slate-800">RENOVIERUNGS-TROPHÄEN ({unlockedCount}/16)</h4>
              <p className="font-sans text-[10.5px] text-slate-500 mt-0.5">Achievements auf Basis von Terra Nil &amp; Timberborn-System.</p>
            </div>
            <div className="w-1/3 bg-slate-200 rounded-full h-2.5 overflow-hidden">
              <div 
                className="bg-amber-400 h-full rounded transition-all duration-500" 
                style={{ width: `${unlockedPercent}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5 max-h-[300px] overflow-y-auto no-scrollbar">
            {achievements.map((ach) => (
              <div 
                key={ach.id}
                className={`game-card p-3 border transition-all ${
                  ach.unlocked 
                    ? 'bg-amber-50/40 border-amber-300/80 shadow-sm' 
                    : 'bg-slate-50/50 border-slate-200/50 opacity-55'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                    ach.unlocked ? 'bg-amber-400 text-white shadow-sm' : 'bg-slate-200 text-slate-400'
                  }`}>
                    {ach.unlocked ? <CheckCircle className="w-4 h-4 text-white" /> : <Trophy className="w-4 h-4" />}
                  </div>
                  <div>
                    <h5 className="font-display text-[11px] font-bold text-slate-800 line-clamp-1">{ach.name}</h5>
                    <p className="font-sans text-[10px] text-slate-500 leading-tight line-clamp-2">{ach.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: NEWS / HEADLINES */}
      {activeTab === 'news' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          
          {/* Dürener Nachrichten card 1 */}
          <div className="bg-[#fcfaeb] text-black border-2 border-black/80 p-5 rounded font-serif max-w-xl mx-auto shadow-xl flex flex-col justify-between">
            <div>
              <div className="text-center border-b-4 border-black pb-2 mb-3.5">
                <span className="font-mono text-[9px] font-bold tracking-widest uppercase">EXTRA-BLATT | DÜRENER NACHRICHTEN</span>
                <h3 className="font-serif text-xl font-bold tracking-tight uppercase leading-none mt-1">DÜRENER ZEITUNG</h3>
                <span className="font-mono text-[8px] italic">{monthName} | AUSGABE NORD-RHEIN</span>
              </div>
              <p className="font-mono text-[9px] font-bold text-red-700 tracking-wider mb-2">++ WRRL DIREKTEVAKUIERUNG ++</p>
              <h4 className="font-serif text-sm font-bold leading-tight mb-2 uppercase">
                {bio >= 60 
                  ? '„Jahrhundertsensation: Erste Bachneunaugen-Nachweise in der Rur seit 40 Jahren!“'
                  : '„Rur braucht Aufwind: EU Kommission rügt mangelnde Gewässerdurchgängigkeit“'}
              </h4>
              <p className="font-sans text-xs text-black/80 leading-relaxed">
                {bio >= 60 
                  ? 'Forschungsleiter der Dürener Biostation äußern sich euphorisch. Durch den gezielten Rückbau von Barrieren und Sohlgleiten gelang den Rundmälern der Aufstieg zu neuen sandigen Bruthabitaten.'
                  : 'Mit Sorge betrachten Bürger den Zustand im Kreis Düren. Durch Wehre und Einleitungen bleibt die wandernde Tierwelt vom Oberlauf abgeschnitten. Maßnahmen müssen dringend intensiviert werden.'}
              </p>
            </div>
            <div className="border-t border-black/40 pt-2.5 mt-4 text-[9px] font-mono flex justify-between uppercase">
              <span>Redakteur: Ch. von Styp</span>
              <span>Preis: 0.15 Pf.</span>
            </div>
          </div>

          {/* Dürener Nachrichten card 2 (Economic / Paper Industry Focus) */}
          <div className="bg-[#fcfaeb] text-black border-2 border-black/80 p-5 rounded font-serif max-w-xl mx-auto shadow-xl flex flex-col justify-between">
            <div>
              <div className="text-center border-b-4 border-black pb-2 mb-3.5">
                <span className="font-mono text-[9px] font-bold tracking-widest uppercase">WIRTSCHAFTS-RADAR NRW</span>
                <h3 className="font-serif text-xl font-bold tracking-tight uppercase leading-none mt-1">RUR-COURANT</h3>
                <span className="font-mono text-[8px] italic">{monthName} | INDUSTRIE &amp; NATUR</span>
              </div>
              <p className="font-mono text-[9px] font-bold text-blue-800 tracking-wider mb-2">++ SCHOELLERSHAMMER TRANSFORMATION ++</p>
              <h4 className="font-serif text-sm font-bold leading-tight mb-2 uppercase">
                {paperMillMode === 'Renaturierung' 
                  ? '„Historischer Kompromiss: Papiergigant Schoellershammer weicht grünem Auenwald!“'
                  : paperMillMode === 'Stilllegung'
                    ? '„Wohnzimmer-Streit eskaliert: Stilllegung sorgt für Unruhe unter den Gewerkschaften“'
                    : '„Volldampf voraus: Schoellershammer sichert Wirtschaftsstandort Düren“'}
              </h4>
              <p className="font-sans text-xs text-black/80 leading-relaxed">
                {paperMillMode === 'Renaturierung' 
                  ? 'Die erfolgreiche Etablierung des EU-Umweltfonds sichert Arbeitsplätze und ermöglicht ökologische Rekultivierung. Ein herausragendes Beispiel für die Symbiose aus Industrie und Habitatbildung.'
                  : paperMillMode === 'Stilllegung'
                    ? 'Die Schließung ohne sozialen Umstrukturierungsplan zieht massiven Protest nach sich. Experten rufen die Beteiligten auf, tragfähige Energietransformationen zügig umzusetzen.'
                    : 'Die Papierfabrik sprudelt Erträge aus, bringt aber den Fluss an seine ökologischen Belastungsgrenzen. Umweltschützer mahnen eine baldige Umrüstung an.'}
              </p>
            </div>
            <div className="border-t border-black/40 pt-2.5 mt-4 text-[9px] font-mono flex justify-between uppercase">
              <span>Rur-Aue Pressebüro</span>
              <span>Echtzeitdokumentation</span>
            </div>
          </div>

        </div>
      )}

      {/* TAB: CERTIFICATE / ENDGAME PRINTABLE VIEW */}
      {activeTab === 'certificate' && (
        <div className="max-w-xl mx-auto">
          {/* Certificate Board style */}
          <div id="ecological-certificate" className="bg-[#FAF8F5] border-4 border-double border-slate-400 p-8 rounded-3xl text-center shadow-lg relative select-text text-slate-800 print:bg-white print:text-black print:border-black">
            
            {/* Visual laurels stamp in print */}
            <div className="absolute top-6 right-6 p-2 rounded-full border-2 border-emerald-600/40 w-16 h-16 flex items-center justify-center text-emerald-700/60 text-[10px] font-mono font-bold uppercase rotate-12 select-none print:border-black print:text-black">
              ECOLOGICAL APPROVED
            </div>

            <div className="mb-4">
              <span className="font-mono text-[10px] text-slate-400 font-bold tracking-widest uppercase print:text-black font-semibold">EU WATER FRAMEWORK DIRECTIVE (WRRL 2027)</span>
              <h3 className="font-display text-xl font-black text-slate-800 uppercase mt-1 print:text-black">RENATURIERUNGS-URKUNDE</h3>
              <p className="font-sans text-xs text-emerald-700 mt-0.5 font-bold print:text-black">RUR-AUE KREIS DÜREN, REGION DEUTSCHLAND</p>
            </div>

            <div className="h-0.5 bg-slate-200 my-4 mx-8 print:bg-black"></div>

            <div className="space-y-3 font-sans text-xs text-slate-700 leading-relaxed print:text-black">
              <p>Hiermit wird zertifiziert, dass die Renaturierung der Rur-Aue und ihre hydrologische Revitalisierung unter Führung des Öko-Planers erfolgreich umgesetzt wurde.</p>
              
              <div className="grid grid-cols-2 gap-4 py-4 max-w-sm mx-auto text-left font-sans">
                <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-xs print:bg-stone-100 print:border-black">
                  <span className="font-mono text-[8px] text-slate-400 font-bold uppercase">NATURPUNKTE POOL (NP)</span>
                  <p className="font-display font-black text-base text-slate-800 mt-0.5 print:text-black">{np} NP</p>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-xs print:bg-stone-100 print:border-black">
                  <span className="font-mono text-[8px] text-slate-400 font-bold uppercase">WANDERFISCHE UNLOCKED</span>
                  <p className="font-display font-black text-base text-slate-800 mt-0.5 print:text-black">
                    {species.filter(s => s.unlocked && ['groppe', 'bachneunauge', 'meerforelle', 'lachs'].includes(s.id)).length} von 4
                  </p>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-xs print:bg-stone-100 print:border-black">
                  <span className="font-mono text-[8px] text-slate-400 font-bold uppercase">WASSER-INDEX (WRRL)</span>
                  <p className="font-display font-black text-base text-sky-600 mt-0.5 print:text-blue-800">{h2o}%</p>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-xs print:bg-stone-100 print:border-black">
                  <span className="font-mono text-[8px] text-slate-400 font-bold uppercase">BIODIVERSITÄT (FFH)</span>
                  <p className="font-display font-black text-base text-emerald-600 mt-0.5 print:text-green-800">{bio}%</p>
                </div>
              </div>

              <p className="text-[11px] text-slate-500">Dieses Dokument dient als Nachweis für die nachhaltige Entwicklung und Erreichung der gemeinschaftlichen Gewässerschutz-Zielvorgaben für zukünftige Generationen.</p>
            </div>

            <div className="h-0.5 bg-slate-200 my-4 mx-8 print:bg-black"></div>

            {/* Signature section */}
            <div className="flex justify-between items-end mt-4 px-6 text-[10px] font-mono text-slate-500 print:text-black">
              <div className="text-left font-sans">
                <p className="underline font-serif italic text-slate-700 font-bold print:text-black">Christian von Styp</p>
                <p className="text-[8px] uppercase mt-0.5">Leiter der Biologischen Station</p>
              </div>
              <div className="text-right font-sans">
                <p className="underline font-serif italic text-slate-700 font-bold print:text-black">{monthName}</p>
                <p className="text-[8px] uppercase mt-0.5">Dürer Auenbehörde</p>
              </div>
            </div>

          </div>

          {/* Trigger button */}
          <div className="mt-4 flex justify-center gap-3">
            <button 
              id="print-certificate"
              onClick={triggerPrintWindow}
              className="bg-emerald-600 text-white hover:bg-emerald-700 font-label-caps text-xs font-bold px-4 py-2.5 rounded-xl transition-all active:scale-95 flex items-center gap-1.5 shadow cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> PDF / ZERTIFIKAT DRUCKEN
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
