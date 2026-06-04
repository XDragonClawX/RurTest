/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Tile, Building, ActionCard, Species, Tech, Achievement, GameState, HistoryPoint, ActionCardId } from './types';
import { 
  BUILDINGS, createInitialTiles, INITIAL_ACTION_CARDS, 
  INITIAL_SPECIES, INITIAL_TECHS, INITIAL_ACHIEVEMENTS, 
  getMonthName, getYear 
} from './gameData';
import { GameMap } from './components/GameMap';
import { ActionCards } from './components/ActionCards';
import { SpeciesTracker } from './components/SpeciesTracker';
import { TechTree } from './components/TechTree';
import { ReportPanel } from './components/ReportPanel';
import { 
  Shield, Landmark, Coins, Award, Compass, Layers, 
  ArrowRight, Sparkles, BookOpen, Clock, Activity, 
  Settings, Volume2, Info, AlertTriangle, Train, ChevronRight,
  FlaskConical, Map, Trophy, FileText, LayoutDashboard, Database, HelpCircle
} from 'lucide-react';

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    const initialTiles = createInitialTiles();
    return {
      gold: 240, // Starting Euro
      research: 0, // Starting research points (🧪)
      np: 0, // Naturpunkte (NP)
      round: 1, // Round 1 corresponding to June 2026
      maxRounds: 40,
      bio: 35, // starting biodiversity
      h2o: 30, // starting water quality
      acceptance: 75, // starting acceptance
      climateRisk: 40, // starting climate disaster threat
      biosecurity: 100, // starting biosafety level
      cooperativeFounded: false,
      protestActive: false,
      paperMill: {
        mode: 'Produktion',
        targetMode: null,
        remainingRoundsForTransition: 0
      },
      tiles: initialTiles,
      actionCards: INITIAL_ACTION_CARDS,
      trackUnlockedTilesCount: 2,
      species: INITIAL_SPECIES,
      techs: INITIAL_TECHS,
      achievements: INITIAL_ACHIEVEMENTS,
      messageLog: ['Renaturierungs-Kampagne Düren gestartet! Juni 2026.'],
      history: [
        { round: 1, monthName: 'Juni 2026', bio: 35, h2o: 30, acceptance: 75, gold: 240, np: 0 }
      ]
    };
  });

  // UI States
  const [selectedCardId, setSelectedCardId] = useState<ActionCardId | null>(null);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [activeRurtalbahnAction, setActiveRurtalbahnAction] = useState<string | null>(null);
  const [rurtalbahnSwappedPositions, setRurtalbahnSwappedPositions] = useState<number[]>([]);
  const [showTutorial, setShowTutorial] = useState<boolean>(false);
  const [bottomMenuTab, setBottomMenuTab] = useState<'actions' | 'build'>('actions');
  const [bottomMenuCollapsed, setBottomMenuCollapsed] = useState<boolean>(false);
  const [activeView, setActiveView] = useState<'map' | 'species' | 'tech' | 'reports'>('map');
  const [hasWon, setHasWon] = useState<boolean>(false);
  const [hasEnded, setHasEnded] = useState<boolean>(false);
  const [hoveredTile, setHoveredTile] = useState<Tile | null>(null);

  // Custom Layer Toggles matching left sidebar EBENEN
  const [layerGis, setLayerGis] = useState<boolean>(true);
  const [layerSchutz, setLayerSchutz] = useState<boolean>(true);
  const [layerArten, setLayerArten] = useState<boolean>(true);
  const [layerH2O, setLayerH2O] = useState<boolean>(true);
  const [layerFlood, setLayerFlood] = useState<boolean>(false);

  // Modern Floating panels over the winding river background
  const [showRenaturierungPanel, setShowRenaturierungPanel] = useState<boolean>(false);
  const [showMonitoringPanel, setShowMonitoringPanel] = useState<boolean>(false);
  const [showAltarmExplainer, setShowAltarmExplainer] = useState<boolean>(false);

  // Active build selection
  const selectedBuildingForBuild: Building | null = BUILDINGS.find(b => b.id === selectedBuildingId) || null;

  // Active card
  const activeCard: ActionCard | null = gameState.actionCards.find(c => c.id === selectedCardId) || null;
  const currentCardStrength = activeCard ? activeCard.position + 1 : 1;

  // Compute stats on load
  useEffect(() => {
    // Perform any checks here
  }, []);

  const addLog = (msg: string) => {
    setGameState(prev => ({
      ...prev,
      messageLog: [msg, ...prev.messageLog.slice(0, 19)]
    }));
  };

  // Arche Nova card slide mechanics (activated cards Slide Back to slot 1, rest shift right)
  const shiftActionCard = (cardId: ActionCardId) => {
    setGameState(prev => {
      const updatedCards = [...prev.actionCards];
      const targetIndex = updatedCards.findIndex(c => c.id === cardId);
      if (targetIndex === -1) return prev;

      const activeCardObj = updatedCards[targetIndex];
      
      // Move active card to position 0 (Slide back to Slot 1, strength 1)
      // Shift elements at positions from 0 to targetIndex - 1 one slot to the right
      const sortedByPos = [...updatedCards].sort((a, b) => a.position - b.position);
      
      const usedCard = sortedByPos[targetIndex];
      // Cards that were to its left shift one index right
      for (let i = targetIndex - 1; i >= 0; i--) {
        sortedByPos[i].position = i + 1;
      }
      usedCard.position = 0;

      return {
        ...prev,
        actionCards: sortedByPos
      };
    });
  };

  // Apply card slot swap with Rurtalbahn Action
  const handleRurtalbahnSwap = (index: number) => {
    if (rurtalbahnSwappedPositions.includes(index)) {
      // already swapped, return
      return;
    }
    setRurtalbahnSwappedPositions(prev => [...prev, index]);
    addLog(`Rurtalbahn in Slot ${index + 1} eingegliedert! Transportaktionen freigeschaltet.`);
  };

  // Perform a primary non-placing or funding/research card action instantly
  const triggerInstantCardAction = (cardId: ActionCardId) => {
    const card = gameState.actionCards.find(c => c.id === cardId);
    if (!card) return;
    const strength = card.position + 1;

    if (cardId === 'funding') {
      let goldGain = 20;
      let resGain = 0;
      let npGain = 0;

      if (strength === 2) { goldGain = 40; resGain = 1; }
      else if (strength === 3) { goldGain = 70; resGain = 2; }
      else if (strength === 4) { goldGain = 110; resGain = 3; }
      else if (strength === 5) { goldGain = 180; resGain = 5; npGain = 15; }

      setGameState(prev => ({
        ...prev,
        gold: prev.gold + goldGain,
        research: prev.research + resGain,
        np: prev.np + npGain
      }));

      // Unlock "eu_role_model" achievement if np > 2000
      if (gameState.np + npGain >= 2000) {
        unlockAchievement('eu_role_model');
      }

      addLog(`Förderung angewandt (Stärke ${strength}): +${goldGain} Euro, +${resGain} 🧪, +${npGain} NP.`);
      shiftActionCard('funding');
      triggerNextTurn();
    } 
    
    else if (cardId === 'research') {
      let resGain = 2;
      let npGain = 0;

      if (strength === 2) { resGain = 4; npGain = 5; }
      else if (strength === 3) { resGain = 6; npGain = 10; }
      else if (strength === 4) { resGain = 8; npGain = 15; }
      else if (strength === 5) { resGain = 12; npGain = 25; }

      setGameState(prev => ({
        ...prev,
        research: prev.research + resGain,
        np: prev.np + npGain
      }));

      addLog(`Gewässer-Forschung (Stärke ${strength}): +${resGain} 🧪, +${npGain} NP.`);
      shiftActionCard('research');
      triggerNextTurn();
    }
  };

  // Handle a direct tile click for placing items, reforesting, modifying path
  const handleTileClick = (tile: Tile) => {
    // Direct shortcut: Clicking on the paper mill Schoellershammer without active card opens her control chest
    if (!selectedCardId && tile.buildingId === 'schoellershammer') {
      setShowRenaturierungPanel(true);
      setShowMonitoringPanel(false);
      addLog("Industrielles Kontrollpult für die Papierfabrik Schoellershammer geladen.");
      return;
    }

    if (!tile.unlocked && activeRurtalbahnAction !== 'erschliessen') {
      addLog(`Fehler: Dieses Feld ist noch nicht durch die Rurtalbahn erschlossen! Erschließen nötig.`);
      return;
    }

    // A. EXECUTING RURTALBAHN RAIL SUB-ACTIONS
    if (activeRurtalbahnAction) {
      if (activeRurtalbahnAction === 'erschliessen') {
        if (tile.unlocked) {
          addLog('Fehler: Dieses Feld ist bereits erschlossen!');
          return;
        }

        // Cost is 15 Euro
        if (gameState.gold < 15) {
          addLog('Fehler: Nicht genügend Budget zum Erschließen (15 Euro benötigt).');
          return;
        }

        setGameState(prev => {
          const updatedTiles = prev.tiles.map(t => t.id === tile.id ? { ...t, unlocked: true } : t);
          return {
            ...prev,
            gold: prev.gold - 15,
            tiles: updatedTiles
          };
        });

        addLog(`Rurtalbahn erschließt Feld [${tile.row}-${tile.col}] für zukünftige Baumaßnahmen!`);
        unlockAchievement('bahn_strategist');
        setActiveRurtalbahnAction(null);
        // Reset swapped pos
        setRurtalbahnSwappedPositions(prev => prev.filter(pos => pos !== 1)); // example track
        triggerNextTurn();
      }
      return;
    }

    // B. EXECUTING DECK HOVER & PLACING ACTIONS
    if (!selectedCardId) return;

    if (selectedCardId === 'plant') {
      if (tile.reforested) {
        addLog('Feld ist bereits vollständig als dichter Auenwald reforestiert.');
        return;
      }
      if (tile.type === 'Gewerbe' && tile.buildingId === 'schoellershammer') {
        addLog('Papierfabrik blockiert Forst-Aufwertungen auf diesem Feld.');
        return;
      }
      if (tile.type === 'Wasser' || tile.type === 'Siedlung') {
        addLog('Ungültiges Terrain für Auenforst.');
        return;
      }

      const cost = currentCardStrength === 1 ? 10 : currentCardStrength === 2 ? 0 : currentCardStrength === 3 ? 0 : currentCardStrength === 4 ? 10 : 0;
      const isAuen = currentCardStrength >= 2; // Strength >= 2 makes direct forested upgrade
      
      const isProtestUpgrade = gameState.protestActive;
      const penalty = isProtestUpgrade ? 6 : 0;
      const finalCost = cost + penalty;

      if (gameState.gold < finalCost) {
        addLog(`Zu wenig Budget! ${finalCost} Euro benötigt.`);
        return;
      }

      setGameState(prev => {
        const updatedTiles = prev.tiles.map(t => {
          if (t.id === tile.id) {
            return {
              ...t,
              type: isAuen ? t.type : 'Wiese' as const, // transforms Acker to Wiese
              reforested: isAuen ? true : t.reforested,
              soilMoisture: 75
            };
          }
          return t;
        });

        // Compute biodiversity improvement
        const bioBoost = isAuen ? 4 : 2;

        return {
          ...prev,
          gold: prev.gold - finalCost,
          tiles: updatedTiles,
          bio: Math.min(100, prev.bio + bioBoost),
          np: prev.np + (isAuen ? 15 : 5)
        };
      });

      addLog(`Pflanzen angewandt! Feld reforestiert zu ${isAuen ? 'Auenwald' : 'Wiese'}. Kosten: ${finalCost} Euro.`);
      unlockAchievement('first_action');
      setSelectedCardId(null);
      shiftActionCard('plant');
      triggerNextTurn();
    }

    else if (selectedCardId === 'water') {
      if (tile.type !== 'Wasser') {
        addLog('Wasser-Aktionen sind ausschließlich auf Flussfeldern (Rur) anwendbar.');
        return;
      }

      const cost = currentCardStrength === 1 ? 15 : currentCardStrength === 2 ? 20 : currentCardStrength === 3 ? 25 : currentCardStrength === 4 ? 30 : 40;
      const finalCost = cost + (gameState.protestActive ? 5 : 0);

      if (gameState.gold < finalCost) {
        addLog(`Ungenügende Finanzierung! ${finalCost} Euro nötig.`);
        return;
      }

      let connBoost = 2;
      let riskDrop = 0;

      if (currentCardStrength === 2) connBoost = 5;
      else if (currentCardStrength === 3) connBoost = 8;
      else if (currentCardStrength === 4) { connBoost = 12; riskDrop = 10; }
      else if (currentCardStrength === 5) { connBoost = 20; riskDrop = 20; }

      setGameState(prev => {
        // Boost adjacent tiles moisture to 75
        const updatedTiles = prev.tiles.map(t => {
          const isAdjacent = Math.abs(t.row - tile.row) <= 1 && Math.abs(t.col - tile.col) <= 1;
          if (isAdjacent && t.type !== 'Wasser') {
            return { ...t, soilMoisture: Math.max(t.soilMoisture, 75) };
          }
          return t;
        });

        return {
          ...prev,
          gold: prev.gold - finalCost,
          tiles: updatedTiles,
          h2o: Math.min(100, prev.h2o + connBoost),
          climateRisk: Math.max(0, prev.climateRisk - riskDrop)
        };
      });

      addLog(`Hydraulischer Eingriff durchgeführt! Durchgängigkeit um +${connBoost}% erhöht.`);
      setSelectedCardId(null);
      shiftActionCard('water');
      triggerNextTurn();
    }

    else if (selectedCardId === 'build' && selectedBuildingForBuild) {
      const b = selectedBuildingForBuild;

      // Check level limit of builder card
      if (currentCardStrength < b.buildLevel) {
        addLog(`Aktion gesperrt: Stärke ${currentCardStrength} unzureichend für ${b.name} (Baulevel ${b.buildLevel} erforderlich). Planen Sie die Slotstärke ein!`);
        return;
      }

      // Check specific building validation rules
      if (tile.type === 'Wasser' && b.id !== 'fischpass' && b.id !== 'sohlgleite') {
        addLog('Fehler: Die meisten Gebäude können ausschließlich auf Landflächen platziert werden!');
        return;
      }

      if (b.id === 'solardach' && tile.type !== 'Siedlung') {
        addLog('Fehler: Solardächer können nur auf bestehenden Siedlungsfeldern verankert werden.');
        return;
      }

      if (b.id === 'windkraft' && tile.type === 'Siedlung') {
        addLog('Fehler: Windkraftanlagen erfordern aus Sicherheitsgründen Abstand zu Siedlungen.');
        return;
      }

      if (tile.buildingId) {
        addLog('Feld ist bereits anderweitig bebaut.');
        return;
      }

      // Compute costs including Rurtalbahn proximity discount
      // Look if any tile within 2 items row/col distance has a station
      let distanceToStation = 99;
      gameState.tiles.forEach(t => {
        if (t.isStation) {
          const dist = Math.max(Math.abs(t.row - tile.row), Math.abs(t.col - tile.col));
          if (dist < distanceToStation) distanceToStation = dist;
        }
      });

      const hasDiscount = distanceToStation <= 2;
      const discount = hasDiscount ? 1 : 0;
      const strengthDiscount = currentCardStrength === 5 ? 1 : 0;
      
      const finalCost = Math.max(2, b.cost - discount - strengthDiscount + (gameState.protestActive ? 5 : 0));

      if (gameState.gold < finalCost) {
        addLog(`Nicht genügend Euro! ${finalCost} Euro benötigt.`);
        return;
      }

      // Special check for beaver and salmon
      if (b.id === 'biberstation' && !gameState.techs.find(t => t.id === 'biber_management')?.unlocked) {
        addLog('Fehler: "Biber-Management" Forschung muss erst abgeschlossen werden!');
        return;
      }

      if (b.id === 'lachsstation' && !gameState.techs.find(t => t.id === 'lachs_programm')?.unlocked) {
        addLog('Fehler: "Lachsprogramm Düren" Forschung muss abgeschlossen sein.');
        return;
      }

      // Apply building placement logic
      setGameState(prev => {
        const updatedTiles = prev.tiles.map(t => {
          if (t.id === tile.id) {
            return {
              ...t,
              buildingId: b.id,
              buildingName: b.name
            };
          }
          return t;
        });

        // Trigger building direct instant properties
        let bioChange = 0;
        let h2oChange = 0;
        let cRiskChange = 0;
        let acceptChange = 0;
        let npChange = 0;

        if (b.id === 'auwald') { bioChange = 4; cRiskChange = -5; }
        else if (b.id === 'altarm') { bioChange = 15; h2oChange = 10; cRiskChange = -10; npChange = 12; }
        else if (b.id === 'klaerwerk') { h2oChange = 15; bioChange = 10; }
        else if (b.id === 'sohlgleite') { h2oChange = 5; bioChange = 2; h2oChange += 8; } // represents Durchgängigkeit boost
        else if (b.id === 'fischpass') { h2oChange += 15; bioChange = 3; }
        else if (b.id === 'radweg') { acceptChange = 6; }
        else if (b.id === 'oekozentrale') { acceptChange = 5; }
        else if (b.id === 'windkraft' && !prev.cooperativeFounded) { acceptChange = -15; }
        else if (b.id === 'solarpark' && !prev.cooperativeFounded) { acceptChange = -10; }
        else if (b.id === 'parkplatz') { bioChange = -2; acceptChange = 2; }
        else if (b.id === 'infotafel') { acceptChange = 5; }

        return {
          ...prev,
          gold: prev.gold - finalCost,
          tiles: updatedTiles,
          bio: Math.min(100, Math.max(0, prev.bio + bioChange)),
          h2o: Math.min(100, Math.max(0, prev.h2o + h2oChange)),
          climateRisk: Math.max(0, prev.climateRisk + cRiskChange),
          acceptance: Math.min(100, Math.max(0, prev.acceptance + acceptChange)),
          np: prev.np + npChange
        };
      });

      addLog(`Gebäude erfolgreich platziert: ${b.name}. Kosten: ${finalCost} Euro (Bahnhof-Rabatt: -${discount} Euro).`);
      
      if (b.id === 'altarm') {
        unlockAchievement('oxbow_lake');
      }

      // Reset card selection
      setSelectedCardId(null);
      setSelectedBuildingId(null);
      shiftActionCard('build');
      triggerNextTurn();
    }
  };

  // Perform research of a technology
  const handleResearchTech = (id: string, cost: number) => {
    if (gameState.research < cost) {
      addLog('Ungenügender Forschungspool!');
      return;
    }

    setGameState(prev => {
      const updatedTechs = prev.techs.map(t => t.id === id ? { ...t, unlocked: true } : t);
      
      // Secondary effects on research completion
      let acceptBoost = 0;
      if (id === 'energiewende') {
        acceptBoost = 15; 
      }

      return {
        ...prev,
        research: prev.research - cost,
        techs: updatedTechs,
        acceptance: Math.min(100, prev.acceptance + acceptBoost)
      };
    });

    addLog(`Forschung abgeschlossen! "${gameState.techs.find(t => t.id === id)?.name}" steht nun bereit.`);
    
    if (id === 'energiewende') {
      addLog('Beteiligung der Windenergie abgeschlossen: Proteste vollständig neutralisiert!');
    }
  };

  // Ansiedeln species from handbook
  const handleUnlockSpecies = (id: string) => {
    const spec = gameState.species.find(x => x.id === id);
    if (!spec) return;

    setGameState(prev => {
      const updatedSpecies = prev.species.map(s => s.id === id ? { ...s, unlocked: true } : s);
      
      return {
        ...prev,
        species: updatedSpecies,
        np: prev.np + spec.npReward,
        bio: Math.min(100, prev.bio + 10)
      };
    });

    addLog(`Tierart ehemals ausgestorben, erfolgreich in der Rurtal-Aue angesiedelt: ${spec.name}! +${spec.npReward} NP.`);
    
    // Unlock species achievements
    if (id === 'biber') unlockAchievement('beaver_welcome');
    if (id === 'bachneunauge') unlockAchievement('ancient_fish');
    if (id === 'meerforelle') unlockAchievement('trout_herald');
    if (id === 'lachs') unlockAchievement('wrrl_lachs');

    // Biber + Eisvogel parallel synergy check!
    const isEisvogelUnlocked = id === 'eisvogel' || gameState.species.find(s => s.id === 'eisvogel')?.unlocked;
    const isBiberUnlocked = id === 'biber' || gameState.species.find(s => s.id === 'biber')?.unlocked;
    if (isEisvogelUnlocked && isBiberUnlocked) {
      setGameState(prev => ({
        ...prev,
        np: prev.np + 50,
        acceptance: Math.min(100, prev.acceptance + 12)
      }));
      addLog('🎥 SYNERGIE: "Biber & Eisvogel Naturfilm" wird im Dürener Kino uraufgeführt! +50 NP, +12 Bürgerakzeptanz.');
    }
  };

  // Helper to unlock specific visual achievements
  const unlockAchievement = (id: string) => {
    setGameState(prev => {
      const updatedAch = prev.achievements.map(a => a.id === id ? { ...a, unlocked: true, unlockedAt: prev.round } : a);
      return {
        ...prev,
        achievements: updatedAch
      };
    });
  };

  // Create the Citizen cooperative (Bürger Beteiligungsmodell)
  const handleCreateCooperative = () => {
    if (gameState.gold < 12 || gameState.research < 4) {
      addLog('Fehler: Genossen-Gründung erfordert 12 Euro und 4 Forschungspunkte (🧪).');
      return;
    }

    setGameState(prev => ({
      ...prev,
      gold: prev.gold - 12,
      research: prev.research - 4,
      cooperativeFounded: true,
      acceptance: Math.min(100, prev.acceptance + 25)
    }));

    addLog('👥 Bürger-Energiegenossenschaft erfolgreich gegründet! NIMBY Proteste unschädlich gemacht, +25% Akzeptanz.');
  };

  // Change operation mode for Paper mill Schoellershammer
  const handleSetPaperMillMode = (mode: 'Produktion' | 'Umrüstung' | 'Stilllegung' | 'Renaturierung') => {
    if (mode === 'Renaturierung') {
      const planResearched = gameState.techs.find(t => t.id === 'schoellershammer_trans')?.unlocked;
      if (!planResearched) {
        addLog('Fehler: Die Transformation erfordert die vorherige Erforschung von "Transformations-Planung" (20 🧪).');
        return;
      }
      if (gameState.acceptance < 60) {
        addLog('Fehler: Zu geringe Akzeptanz (<60%)! Die Belegschaft wehrt sich gegen die Umstrukturierung.');
        return;
      }
    }

    // Fast shift with Rurtalbahn active
    const rounds = rurtalbahnSwappedPositions.length > 0 ? 2 : 3;

    setGameState(prev => ({
      ...prev,
      paperMill: {
        ...prev.paperMill,
        targetMode: mode,
        remainingRoundsForTransition: rounds
      }
    }));

    addLog(`Schoellershammer-Planer eingeleitet: Transition in Modus "${mode}" beginnt. Dauer: ${rounds} Runden.`);
  };

  // Triggering the Rurtalbahn train sub-actions
  const triggerRurtalbahnSubaction = (subAction: 'transport' | 'erschliessen' | 'forschen') => {
    if (subAction === 'transport') {
      if (gameState.paperMill.mode === 'Produktion') {
        addLog('Fehler: Papierwerk im Vollbetrieb blockiert die Bahntrassen für Transportgüter!');
        return;
      }
      if (gameState.paperMill.targetMode === null) {
        addLog('Mitteilung: Umrüst- und Renaturierungs-Prozess leidet nicht unter Zeitnot, kein Transport nötig.');
        return;
      }

      setGameState(prev => ({
        ...prev,
        paperMill: {
          ...prev.paperMill,
          remainingRoundsForTransition: Math.max(0, prev.paperMill.remainingRoundsForTransition - 1)
        }
      }));

      addLog('🚂 Gütermaterialien herbeigefahren! Fabriktransition um 1 Runde beschleunigt.');
      unlockAchievement('bahn_strategist');
      // consume swap
      setRurtalbahnSwappedPositions(prev => prev.filter(pos => pos !== 0)); // reset first
      triggerNextTurn();
    }

    else if (subAction === 'erschliessen') {
      setActiveRurtalbahnAction('erschliessen');
      addLog('🚂 Wählen Sie auf der Karte ein gesperrtes Feld aus, um es für Bauvorhaben freizuschalten.');
    }

    else if (subAction === 'forschen') {
      setGameState(prev => ({
        ...prev,
        research: prev.research + 6,
        np: prev.np + 10
      }));
      addLog('🚂 Gewässermessdaten an allen Bahnhaltepunkten ausgewertet: +6 🧪, +10 NP!');
      unlockAchievement('bahn_strategist');
      setRurtalbahnSwappedPositions([]);
      triggerNextTurn();
    }
  };

  // The primary simulation end-of-turn handler
  const triggerNextTurn = () => {
    setGameState(prev => {
      const nextRound = prev.round + 1;
      const curYear = getYear(nextRound);

      if (nextRound > prev.maxRounds) {
        // End of campaign
        return prev;
      }

      // 1. Process Schoellershammer transition countdown
      let currentModeObj = prev.paperMill;
      let logMsgs: string[] = [];

      if (prev.paperMill.targetMode && prev.paperMill.remainingRoundsForTransition > 0) {
        const nextRemaining = prev.paperMill.remainingRoundsForTransition - 1;
        if (nextRemaining === 0) {
          currentModeObj = {
            mode: prev.paperMill.targetMode,
            targetMode: null,
            remainingRoundsForTransition: 0
          };
          logMsgs.push(`⚠️ Schoellershammer hat Transition vollendet! Neuer Betriebsmodus: ${prev.paperMill.targetMode}.`);
        } else {
          currentModeObj = {
            ...prev.paperMill,
            remainingRoundsForTransition: nextRemaining
          };
        }
      }

      // 2. Process Passive gains based on mode
      let passiveGold = 0;
      let passiveResearch = 0;
      let passiveNP = 0;
      let passiveBio = 0;
      let passiveH2O = 0;
      let passiveAcceptance = 0;

      // Mill Mode properties
      if (currentModeObj.mode === 'Produktion') {
        passiveGold += 35; // high revenue
        passiveNP -= 3;
        passiveBio -= 3;
        passiveH2O -= 4;
      } else if (currentModeObj.mode === 'Umrüstung') {
        passiveGold -= 15;
        passiveResearch += 2;
      } else if (currentModeObj.mode === 'Stilllegung') {
        passiveAcceptance -= 14; // High community protests
      } else if (currentModeObj.mode === 'Renaturierung') {
        passiveNP += 12;
        passiveBio += 5;
        passiveH2O += 5;
        passiveAcceptance += 5;
      }

      // 3. Process passive gains of active buildings
      prev.tiles.forEach(tile => {
        if (!tile.buildingId) return;
        const bId = tile.buildingId;
        if (bId === 'auwald') { passiveNP += 4; }
        else if (bId === 'totholz') { passiveNP += 2; }
        else if (bId === 'amphibien_teich') { passiveNP += 2; }
        else if (bId === 'vogelschutzhecke') { passiveNP += 1; }
        else if (bId === 'biberstation') { passiveNP += 4; }
        else if (bId === 'lachsstation') { passiveNP += 6; }
        else if (bId === 'infotafel') { passiveNP += 1; }
        else if (bId === 'solardach') { passiveGold += 5; }
        else if (bId === 'solarpark') { 
          passiveGold += 12; 
          if (nextRound >= 10 && !prev.cooperativeFounded) passiveAcceptance -= 2; 
        }
        else if (bId === 'windkraft') { 
          passiveGold += 20; 
          if (nextRound >= 10 && !prev.cooperativeFounded) passiveAcceptance -= 3; 
        }
        else if (bId === 'kompost') { passiveGold += 3; }
        else if (bId === 'radweg') { passiveGold += 1; }
        else if (bId === 'rastplatz') { passiveGold += 1; }
        else if (bId === 'oekozentrale') { passiveResearch += 2; }
      });

      // 4. BioSecurity & Progressive dynamics starting in year 2028 (Round 20+)
      let activeBiosecurity = prev.biosecurity;
      let activeProtest = prev.protestActive;

      // Acceptance triggers
      if (prev.acceptance < 40 && nextRound >= 10) {
        activeProtest = true;
      } else {
        activeProtest = false;
      }

      const is2028 = curYear >= 2028;
      if (is2028) {
        // Drop biosecurity by 2% each round
        activeBiosecurity = Math.max(0, prev.biosecurity - 2);
        if (activeBiosecurity < 50) {
          // Invasive crisis chance (15%)
          const dice = Math.random() < 0.15;
          if (dice) {
            passiveBio -= 10;
            logMsgs.push('👾 BIOLOGISCHE ALARM: Invasive Krebse bedrohen Fischbruten im Gewässer! Biodiversität sinkt um -10% due to low biosecurity.');
          }
        }
      }

      // Climate disasters threats (drought or flood events)
      let calculatedClimateRisk = prev.climateRisk;
      // Solar parks and wind power decrease carbon load, while trees reduce it too
      // Industry production adds risk
      const industrialLoad = currentModeObj.mode === 'Produktion' ? 8 : 0;
      const auwaldCount = prev.tiles.filter(t => t.buildingId === 'auwald').length;
      calculatedClimateRisk = Math.min(100, Math.max(0, prev.climateRisk + industrialLoad - auwaldCount));

      if (is2028 && calculatedClimateRisk > 55) {
        const checkEvent = Math.random() < 0.12;
        if (checkEvent) {
          const isDrought = Math.random() < 0.5;
          if (isDrought) {
            logMsgs.push('☀️ EXTREME TROCKENHEIT: Der historische Hitzesommer vertrocknet Nutzpflanzen und Auenböden! -50 Euro Ausfall.');
            passiveGold -= 50;
            calculatedClimateRisk = Math.min(100, calculatedClimateRisk + 10);
          } else {
            logMsgs.push('⛈️ HOCHWASSER-ALARM: Rurstausee-Polder überfluten angrenzende Äcker! -50 Euro, H2O Filter überlastet.');
            passiveH2O -= 12;
            passiveGold -= 50;
          }
        }
      }

      // Finish computation
      const finalGold = Math.max(0, prev.gold + passiveGold);
      const finalRF = prev.research + passiveResearch;
      const finalNP = prev.np + passiveNP;
      
      const valBio = Math.min(100, Math.max(0, prev.bio + passiveBio));
      const valH2O = Math.min(100, Math.max(0, prev.h2o + passiveH2O));
      const valAccept = Math.min(100, Math.max(0, prev.acceptance + passiveAcceptance));

      // Append logs
      logMsgs.forEach(m => prev.messageLog.unshift(m));

      const updatedHistoryPoint: HistoryPoint = {
        round: nextRound,
        monthName: getMonthName(nextRound),
        bio: valBio,
        h2o: valH2O,
        acceptance: valAccept,
        gold: finalGold,
        np: finalNP
      };

      return {
        ...prev,
        gold: finalGold,
        research: finalRF,
        np: finalNP,
        round: nextRound,
        bio: valBio,
        h2o: valH2O,
        acceptance: valAccept,
        biosecurity: activeBiosecurity,
        protestActive: activeProtest,
        climateRisk: calculatedClimateRisk,
        paperMill: currentModeObj,
        history: [...prev.history, updatedHistoryPoint],
        messageLog: [...prev.messageLog]
      };
    });
  };

  // Check Game State for campaign outcomes
  const currentYear = getYear(gameState.round);
  const reforestedTilesCount = gameState.tiles.filter(t => t.reforested).length;

  // Render check triggers
  const readyToWinObj = 
    gameState.bio >= 80 && 
    gameState.h2o >= 80 && 
    gameState.acceptance >= 80 && 
    gameState.paperMill.mode === 'Renaturierung' &&
    gameState.species.find(s => s.id === 'lachs')?.unlocked;

  const endTurnNotification = () => {
    triggerNextTurn();
    addLog(`Runde beendet. Monat vorgeschoben.`);
  };

  const handleRestart = () => {
    const freshTiles = createInitialTiles();
    setGameState({
      gold: 240,
      research: 0,
      np: 0,
      round: 1,
      maxRounds: 40,
      bio: 35,
      h2o: 30,
      acceptance: 75,
      climateRisk: 40,
      biosecurity: 100,
      cooperativeFounded: false,
      protestActive: false,
      paperMill: {
        mode: 'Produktion',
        targetMode: null,
        remainingRoundsForTransition: 0
      },
      tiles: freshTiles,
      actionCards: INITIAL_ACTION_CARDS,
      trackUnlockedTilesCount: 2,
      species: INITIAL_SPECIES,
      techs: INITIAL_TECHS,
      achievements: INITIAL_ACHIEVEMENTS,
      messageLog: ['Renaturierungs-Kampagne zurückgesetzt!'],
      history: [
        { round: 1, monthName: 'Juni 2026', bio: 35, h2o: 30, acceptance: 75, gold: 240, np: 0 }
      ]
    });
    setSelectedCardId(null);
    setSelectedBuildingId(null);
    setActiveRurtalbahnAction(null);
    setRurtalbahnSwappedPositions([]);
  };

  const getStrengthStats = (id: ActionCardId, strength: number) => {
    switch (id) {
      case 'funding':
        switch (strength) {
          case 1: return { title: 'Kommunalhilfe' };
          case 2: return { title: 'Kreiszuschuss' };
          case 3: return { title: 'Landesförderung' };
          case 4: return { title: 'Klimaschutzfonds' };
          case 5: return { title: 'EU LIFE+ Grant' };
          default: return { title: 'Förderung' };
        }
      case 'research':
        switch (strength) {
          case 1: return { title: 'Ufer-Monitoring' };
          case 2: return { title: 'Fischlaich-Prospektion' };
          case 3: return { title: 'Sedimentanalyse' };
          case 4: return { title: 'Elwas Datenabgleich' };
          case 5: return { title: 'Biostation Düren Kooperation' };
          default: return { title: 'Forschung' };
        }
      case 'plant':
        switch (strength) {
          case 1: return { title: 'Lokales Gärtnern' };
          case 2: return { title: 'Auenaufwertung' };
          case 3: return { title: 'Breitbandbepflanzung' };
          case 4: return { title: 'Sukzessions-Schutz' };
          case 5: return { title: 'Auenwald-Initiative' };
          default: return { title: 'Pflanzen' };
        }
      case 'water':
        switch (strength) {
          case 1: return { title: 'Strömungslenker' };
          case 2: return { title: 'Uferentfesselung' };
          case 3: return { title: 'Flussdynamisierung' };
          case 4: return { title: 'Hydrologischer Umbau' };
          case 5: return { title: 'System-Durchbruch' };
          default: return { title: 'Wasser leiten' };
        }
      case 'build':
        switch (strength) {
          case 1: return { title: 'Kleininfrastruktur' };
          case 2: return { title: 'Uferbiotope' };
          case 3: return { title: 'Wasserkraft-Mod' };
          case 4: return { title: 'Technikbauten' };
          case 5: return { title: 'EU LIFE+ Meilenstein' };
          default: return { title: 'Bauen' };
        }
      default:
        return { title: '' };
    }
  };

  const renderPaperGauge = (value: number) => {
    const strokeWidth = 3.5;
    const radius = 17;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (value / 100) * circumference;
    return (
      <div className="relative w-11 h-11 flex items-center justify-center filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.15)] bg-[#FCFAF2] rounded-full border border-amber-900/10">
        <svg className="w-11 h-11 transform -rotate-90">
          <circle cx="22" cy="22" r={radius} fill="transparent" stroke="#e6e1d5" strokeWidth={strokeWidth} />
          <circle 
            cx="22" 
            cy="22" 
            r={radius} 
            fill="transparent" 
            stroke="#10b981" 
            strokeWidth={strokeWidth} 
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute font-mono text-[9px] font-extrabold text-[#1A4B6E]">{value}%</div>
      </div>
    );
  };

  const renderWaterQualityBar = (value: number) => {
    return (
      <div className="flex flex-col gap-1 w-32 select-none">
        <div className="flex justify-between items-center text-[7px] font-mono leading-none tracking-wider text-[#1A4B6E] font-extrabold">
          <span>WASSERGÜTE GAUGE</span>
          <span>{value}%</span>
        </div>
        {/* Carved papercut channel */}
        <div className="h-3.5 bg-[#e6e1d5] border border-amber-900/15 rounded overflow-hidden p-[1px] relative shadow-[inset_0_1.5px_3px_rgba(0,0,0,0.12)] flex">
          <div 
            className="h-full bg-gradient-to-r from-sky-400 to-[#1A4B6E] rounded-sm transition-all duration-550"
            style={{ width: `${value}%` }}
          />
          {/* Interlaced wave notches mimicking cardstock layers */}
          <div className="absolute inset-0 pointer-events-none flex justify-around items-center px-1">
            <span className="w-[1.2px] h-2.5 bg-white/20"></span>
            <span className="w-[1.2px] h-2.5 bg-white/20"></span>
            <span className="w-[1.2px] h-2.5 bg-white/20"></span>
            <span className="w-[1.2px] h-2.5 bg-white/20"></span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#0A0D0B] text-slate-150 font-sans flex flex-col relative overflow-hidden select-none">
      
      {/* Decorative ambient background glows */}
      <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-emerald-900/10 rounded-full blur-[140px] pointer-events-none select-none z-0"></div>
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-cyan-900/10 rounded-full blur-[140px] pointer-events-none select-none z-0"></div>

      {/* 1. TOP PREMIUM HEADER WITH CUSTOM BRANDING & CLASSY OF-WHITE HUD CAPSULE */}
      <header className="w-full h-16 shrink-0 bg-[#0E1512]/95 backdrop-blur border-b border-emerald-950/40 px-6 flex items-center justify-between z-30 select-none">
        
        {/* Left: River Leaf Logo and Brand title */}
        <div className="flex items-center gap-3">
          <svg className="w-10 h-10 text-emerald-500 drop-shadow-[0_2px_10px_rgba(16,185,129,0.25)]" viewBox="0 0 100 100" fill="currentColor">
            <path d="M50 5C25 5 5 25 5 50C5 82.3 35.8 95 50 95C64.2 95 95 82.3 95 50C95 25 75 5 50 5Z" fill="rgba(16,185,129,0.08)" />
            <path d="M50 5C74.9 5 95 25.1 95 50C95 74.9 74.9 95 50 95C25.1 95 5 74.9 5 50C5 25.1 25.1 5 50 5Z" stroke="#10b981" strokeWidth="4.5" strokeLinecap="round" fill="none" opacity="0.4" />
            <path d="M35.7 39.5C31.5 45.4 30.1 52.8 32.5 59.4M64.3 60.5C68.5 54.6 69.9 47.2 67.5 40.6" stroke="#10b981" strokeWidth="5.5" strokeLinecap="round" fill="none" />
            <path d="M50 15C50 15 32 35 32 55C32 64.9 40.1 73 50 73C59.9 73 68 64.9 68 55C68 35 50 15 50 15ZM50 35Q42 45 42 55Q42 59 45 62Q48 65 50 65Q52 65 55 62Q58 59 58 55Q58 45 50 35Z" fill="#10b981" />
            <path d="M20 50Q35 25 50 50T80 50" stroke="#0ea5e9" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          </svg>
          <div className="flex flex-col">
            <div className="flex items-baseline gap-1 leading-none">
              <span className="font-display text-lg font-black tracking-tight text-emerald-500">RUR</span>
              <span className="font-display text-lg font-black tracking-tight text-slate-100">NATUR</span>
            </div>
            <span className="font-mono text-[7.5px] font-bold text-slate-400 tracking-[0.2em] uppercase mt-0.5 leading-none">
              RENATURIERUNGSSIMULATOR
            </span>
          </div>
        </div>

        {/* Center: Top Status HUD - Clean physical warm-cream folded paper ribbon */}
        <div className="hidden lg:flex items-center bg-[#FCFAF2] border border-amber-900/15 shadow-[0_6px_16px_rgba(0,0,0,0.25)] rounded-md px-5 py-1.5 gap-6 text-slate-900 select-none transform hover:scale-[1.01] transition-transform duration-350 relative">
          {/* Accent folds imitating layered cardstock */}
          <div className="absolute -left-1.5 top-2.5 w-1.5 h-6 bg-slate-400/35 rounded-l-sm pointer-events-none"></div>
          <div className="absolute -right-1.5 top-2.5 w-1.5 h-6 bg-slate-400/35 rounded-r-sm pointer-events-none"></div>

          {/* Naturpunkte Card */}
          <div className="flex items-center gap-2 border-r border-[#1a4b6e]/15 pr-5">
            <span className="text-sm">🍃</span>
            <div className="flex flex-col">
              <span className="text-[7.5px] font-mono font-bold text-[#1A4B6E] tracking-wider leading-none">NATURPUNKTE</span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-xs font-black text-slate-950 font-display">{gameState.np.toLocaleString('de-DE')}</span>
                <span className="text-[7.5px] font-mono font-bold text-emerald-600">
                  +{gameState.tiles.filter(t => t.reforested).length * 4 + (gameState.paperMill.mode === 'Renaturierung' ? 12 : 0)}/Z
                </span>
              </div>
            </div>
          </div>

          {/* Circular Biodiversity Index % paper gauge */}
          <div className="flex items-center gap-2.5 border-r border-[#1a4b6e]/15 pr-5">
            {renderPaperGauge(gameState.bio)}
            <div className="flex flex-col">
              <span className="text-[7.2px] font-mono font-bold text-[#1A4B6E] tracking-wider leading-none">BIODIVERSITÄT</span>
              <span className={`text-[7px] font-mono font-black uppercase tracking-wider mt-1 ${gameState.bio >= 65 ? 'text-emerald-700' : 'text-amber-700'}`}>
                {gameState.bio >= 80 ? 'EXCELLENT' : gameState.bio >= 50 ? 'STABIL' : 'SCHWACH'}
              </span>
            </div>
          </div>

          {/* Water Quality progress channel bar */}
          <div className="flex items-center gap-3">
            {renderWaterQualityBar(gameState.h2o)}
          </div>

          {/* Muted wood brand accent base divider */}
          <div className="flex items-center gap-2 border-l border-[#1a4b6e]/15 pl-5">
            <div className="w-5 h-5 rounded-md bg-[#8b5a2b]/35 border border-[#78350f]/15 flex items-center justify-center text-[10px]">🪵</div>
            <div className="flex flex-col">
              <span className="text-[7px] font-mono font-bold text-[#78350f] tracking-wider leading-none">BAU-STABILITÄT</span>
              <span className="text-[8px] font-mono font-extrabold text-[#78350f] leading-none mt-1">100% HOLZ</span>
            </div>
          </div>

        </div>

        {/* Right: Round Counter & Playback Mechanics */}
        <div className="flex items-center gap-3.5 select-none">
          
          <div className="flex items-center bg-[#17211E]/95 border border-emerald-950 px-3 py-1.5 rounded-xl gap-3">
            <div className="text-right">
              <div className="text-[8px] font-mono font-bold text-slate-400 tracking-wider">
                RUNDE {gameState.round}/40
              </div>
              <div className="text-[9.5px] text-emerald-400 font-mono font-black tracking-widest uppercase leading-none mt-0.5">
                {getMonthName(gameState.round).toUpperCase()} {getYear(gameState.round)}
              </div>
            </div>
            <div className="h-6 w-px bg-slate-800"></div>
            
            {/* Play/Pause/Next Media Buttons matching Picture layout */}
            <div className="flex items-center gap-1.5 text-slate-400">
              <button className="w-5 h-5 rounded-md hover:bg-slate-800 transition flex items-center justify-center text-[10px] cursor-pointer" title="Pause">⏸</button>
              <button 
                onClick={endTurnNotification}
                className="w-5 h-5 rounded-md bg-emerald-900/40 text-emerald-400 border border-emerald-800/30 hover:bg-emerald-800/50 hover:text-emerald-300 transition flex items-center justify-center text-[10px] cursor-pointer font-bold" 
                title="Monat fortführen"
              >
                ▶
              </button>
              <button 
                onClick={endTurnNotification}
                className="w-5 h-5 rounded-md hover:bg-slate-800 transition flex items-center justify-center text-[10px] cursor-pointer" 
                title="Überspringen"
              >
                ⏭
              </button>
            </div>
          </div>

          {/* Gear settings menu for handbuch / reset */}
          <button 
            onClick={() => setShowTutorial(true)}
            className="w-9 h-9 rounded-xl bg-[#17211E] border border-slate-850 flex items-center justify-center text-slate-300 hover:text-emerald-400 hover:border-emerald-500/30 transition-all cursor-pointer shadow"
            title="Szenario Handbuch und Ziele"
          >
            📋
          </button>
        </div>

      </header>

      {/* SUB-HUD SCENARIO STATUS PANEL TICKER */}
      <section className="w-full h-8 shrink-0 bg-[#0C1210]/95 border-b border-emerald-950/20 px-6 flex justify-between items-center z-20 text-[10.5px] font-mono tracking-wider text-slate-400 select-none">
        <div className="flex items-center gap-4">
          <span className="text-amber-500 font-bold">💰 {gameState.gold} € BILANZ</span>
          <span className="w-1.5 h-1.5 rounded-full bg-slate-800"></span>
          <span className="text-sky-400 font-bold">🧪 {gameState.research} FORSCHUNGS-RESOURCEN</span>
          <span className="w-1.5 h-1.5 rounded-full bg-slate-800"></span>
          <span className="text-emerald-400 font-bold">🤝 {gameState.acceptance}% BÜRGER-ZUSTIMMUNG</span>
        </div>
        <div className="flex gap-2 text-[9px] font-sans font-bold">
          <button 
            onClick={handleRestart}
            className="text-rose-400/90 hover:text-white bg-rose-950/25 border border-rose-900/40 px-2 py-0.5 rounded transition cursor-pointer"
          >
            KAMPAGNE NEUSTARTEN
          </button>
        </div>
      </section>

      {/* CORE WORKSPACE VIEW ROUTER */}
      <main className="flex-grow w-full overflow-hidden relative z-10 flex flex-row">
        
        {/* Alert banners if ecosystem stress occurs */}
        {(gameState.protestActive || gameState.climateRisk > 60 || gameState.biosecurity < 60) && (
          <div className="bg-amber-950/20 border border-amber-900/30 p-2.5 rounded-xl mb-3 flex items-center justify-between text-amber-300 text-[10.5px]">
            <div className="flex gap-1.5 items-center">
              <span>⚠️</span>
              <p className="font-bold">
                {gameState.protestActive ? 'Protest aktiv (+5 € Baukosten). ' : ''}
                {gameState.climateRisk > 60 ? 'Klimarisiko hoch. ' : ''}
                {gameState.biosecurity < 60 ? 'Biosecurity kritisch.' : ''}
              </p>
            </div>
            {gameState.protestActive && !gameState.cooperativeFounded && (
              <button 
                onClick={handleCreateCooperative}
                className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-2 py-0.5 rounded text-[8.5px]"
              >
                👥 Genossenschaft
              </button>
            )}
          </div>
        )}

        {/* 2. THE MAIN SANDBOX COMPOSITION LAYOUT */}
        <div className="flex-grow w-full h-full relative flex flex-row overflow-hidden z-10">
          
          {/* A. LEFT SIDEBAR: WERKZEUGE & EBENEN (The Command Center) */}
          <aside className="w-68 bg-[#0B0F0D]/90 backdrop-blur-md border-r border-[#15231C] p-4 shrink-0 flex flex-col justify-between overflow-y-auto no-scrollbar select-none z-20">
            
            {/* WERKZEUGE MENU SECTION */}
            <div className="space-y-4">
              <div>
                <span className="font-mono text-[8px] font-black tracking-[0.2em] text-[#4A725D] uppercase">SYS • NAVIGATOR</span>
                <h4 className="font-display text-[11px] font-bold tracking-wider text-slate-350 uppercase mt-0.5 mb-2">WERKZEUGE</h4>
                
                <div className="space-y-1.5">
                  <button 
                    onClick={() => {
                      setActiveView('map');
                      setShowRenaturierungPanel(false);
                      setShowMonitoringPanel(false);
                      addLog("Geländebotschaften aktualisiert: Sandbox fokussiert.");
                    }}
                    className={`w-full px-3 py-2 rounded-xl border flex items-center gap-2.5 transition-all text-left text-xs ${
                      activeView === 'map' && !showRenaturierungPanel && !showMonitoringPanel
                        ? 'bg-[#18231E]/95 text-emerald-400 font-bold border-emerald-500/30' 
                        : 'bg-[#1A2220]/25 text-slate-400 border-transparent hover:bg-[#1A2220]/65 hover:text-slate-200'
                    }`}
                  >
                    <span>🗺️</span>
                    <span>Gelände</span>
                  </button>

                  <button 
                    onClick={() => {
                      setBottomMenuTab('actions');
                      setBottomMenuCollapsed(false);
                      setSelectedCardId('water');
                      addLog("Gewässer-Aktivator gestartet.");
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#1A2220]/25 border border-transparent text-slate-400 hover:bg-[#1A2220]/65 hover:text-slate-200 transition-all text-left text-xs flex items-center gap-2.5"
                  >
                    <span>🌊</span>
                    <span>Gewässer</span>
                  </button>

                  <button 
                    onClick={() => {
                      setBottomMenuTab('actions');
                      setBottomMenuCollapsed(false);
                      setSelectedCardId('plant');
                      addLog("Vegetations-Pflanzungsmodul fokussiert.");
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#1A2220]/25 border border-transparent text-slate-400 hover:bg-[#1A2220]/65 hover:text-slate-200 transition-all text-left text-xs flex items-center gap-2.5"
                  >
                    <span>🌳</span>
                    <span>Vegetation</span>
                  </button>

                  <button 
                    onClick={() => {
                      setBottomMenuTab('build');
                      setBottomMenuCollapsed(false);
                      setSelectedBuildingId('fischpass');
                      addLog("Infrastruktur-Zusammenstellung.");
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#1A2220]/25 border border-transparent text-slate-400 hover:bg-[#1A2220]/65 hover:text-slate-200 transition-all text-left text-xs flex items-center gap-2.5"
                  >
                    <span>🔧</span>
                    <span>Infrastruktur</span>
                  </button>

                  <button 
                    onClick={() => {
                      setShowRenaturierungPanel(prev => !prev);
                      setShowMonitoringPanel(false);
                      addLog("Erschließung: Entwicklungs- & Forschungsbaum geöffnet.");
                    }}
                    className={`w-full px-3 py-2 rounded-xl border flex items-center gap-2.5 transition-all text-left text-xs ${
                      showRenaturierungPanel 
                        ? 'bg-[#18231E]/95 text-emerald-400 font-bold border-emerald-500/30' 
                        : 'bg-[#1A2220]/25 text-slate-400 border-transparent hover:bg-[#1A2220]/65 hover:text-slate-200'
                    }`}
                  >
                    <span>🧪</span>
                    <span>Renaturierung ★</span>
                  </button>

                  <button 
                    onClick={() => {
                      setShowMonitoringPanel(prev => !prev);
                      setShowRenaturierungPanel(false);
                      addLog("Telemetrie: Artenschutz und Logs geöffnet.");
                    }}
                    className={`w-full px-3 py-2 rounded-xl border flex items-center gap-2.5 transition-all text-left text-xs ${
                      showMonitoringPanel 
                        ? 'bg-[#18231E]/95 text-emerald-400 font-bold border-emerald-500/30' 
                        : 'bg-[#1A2220]/25 text-slate-400 border-transparent hover:bg-[#1A2220]/65 hover:text-slate-200'
                    }`}
                  >
                    <span>🦫</span>
                    <span>Monitoring</span>
                  </button>

                </div>
              </div>

              {/* EBENEN SWITCHES SECTION */}
              <div className="h-px bg-slate-800/40 my-3"></div>

              <div>
                <span className="font-mono text-[8px] font-black tracking-[0.2em] text-[#4A725D] uppercase">GIS OVERLAYS</span>
                <h4 className="font-display text-[11px] font-bold tracking-wider text-slate-350 uppercase mt-0.5 mb-2">METADATEN-EBENEN</h4>
                
                <div className="space-y-2 mt-2">
                  
                  {/* GIS-Daten Switche */}
                  <div className="flex items-center justify-between text-xs py-1">
                    <span className="text-slate-400 text-[11.5px]">Grid GIS-Daten</span>
                    <button 
                      onClick={() => setLayerGis(!layerGis)}
                      className={`w-8.5 h-5 rounded-full transition-all relative ${layerGis ? 'bg-emerald-600' : 'bg-slate-800'}`}
                    >
                      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all shadow ${layerGis ? 'left-4' : 'left-0.5'}`} />
                    </button>
                  </div>

                  {/* Schutzgebiete Switche */}
                  <div className="flex items-center justify-between text-xs py-1">
                    <span className="text-slate-400 text-[11.5px]">Schutzgebiete</span>
                    <button 
                      onClick={() => setLayerSchutz(!layerSchutz)}
                      className={`w-8.5 h-5 rounded-full transition-all relative ${layerSchutz ? 'bg-emerald-600' : 'bg-slate-800'}`}
                    >
                      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all shadow ${layerSchutz ? 'left-4' : 'left-0.5'}`} />
                    </button>
                  </div>

                  {/* Artenvorkommen Switche */}
                  <div className="flex items-center justify-between text-xs py-1">
                    <span className="text-slate-400 text-[11.5px]">Artenvorkommen</span>
                    <button 
                      onClick={() => setLayerArten(!layerArten)}
                      className={`w-8.5 h-5 rounded-full transition-all relative ${layerArten ? 'bg-emerald-600' : 'bg-slate-800'}`}
                    >
                      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all shadow ${layerArten ? 'left-4' : 'left-0.5'}`} />
                    </button>
                  </div>

                  {/* Wasserqualität Switche */}
                  <div className="flex items-center justify-between text-xs py-1">
                    <span className="text-slate-400 text-[11.5px]">Wasserqualität</span>
                    <button 
                      onClick={() => setLayerH2O(!layerH2O)}
                      className={`w-8.5 h-5 rounded-full transition-all relative ${layerH2O ? 'bg-emerald-600' : 'bg-slate-800'}`}
                    >
                      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all shadow ${layerH2O ? 'left-4' : 'left-0.5'}`} />
                    </button>
                  </div>

                  {/* Hochwassergefahr Switche */}
                  <div className="flex items-center justify-between text-xs py-1">
                    <span className="text-slate-400 text-[11.5px]">Hochwassergefahr</span>
                    <button 
                      onClick={() => setLayerFlood(!layerFlood)}
                      className={`w-8.5 h-5 rounded-full transition-all relative ${layerFlood ? 'bg-emerald-600' : 'bg-slate-800'}`}
                    >
                      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all shadow ${layerFlood ? 'left-4' : 'left-0.5'}`} />
                    </button>
                  </div>

                  {/* Quick Toggle All Button */}
                  <button 
                    onClick={() => {
                      const anyOff = !layerSchutz || !layerArten || !layerH2O || !layerFlood;
                      setLayerSchutz(anyOff);
                      setLayerArten(anyOff);
                      setLayerH2O(anyOff);
                      setLayerFlood(anyOff);
                      addLog(`Alle GIS Overlays ${anyOff ? 'aktiviert' : 'deaktiviert'}.`);
                    }}
                    className="w-full mt-3 py-1.5 rounded-lg border border-slate-800 text-[9px] font-mono font-bold text-slate-300 bg-[#161D1B] hover:bg-slate-800 tracking-wider text-center cursor-pointer"
                  >
                    [ ALLE EBENEN TOGGLEN ]
                  </button>

                </div>
              </div>

            </div>

            {/* LOWER COOPERATIVE & ECO METADATA SIGNALS */}
            <div className="space-y-2 mt-4">
              <div className="bg-emerald-950/20 border border-emerald-900/10 p-2.5 rounded-xl text-[10px] space-y-1.5">
                <span className="font-bold text-white block">🤝 GENOSSENSCHAFT?</span>
                <p className="text-slate-400 leading-normal text-[9.5px]">
                  {gameState.cooperativeFounded 
                    ? '✓ Rur-Energie eG ist gegründet! (+10% Bürgerakzeptanz).' 
                    : 'Bauen Sie Bürgerakzeptanz auf oder gründen Sie Genossenschaften ab 60%.'}
                </p>
                {gameState.protestActive && !gameState.cooperativeFounded && (
                  <button 
                    onClick={handleCreateCooperative}
                    className="w-full mt-2 bg-amber-600 hover:bg-amber-700 text-white font-bold py-1 rounded text-[9px] cursor-pointer animate-pulse"
                  >
                    Genossenschaft finanzieren
                  </button>
                )}
              </div>
              <div className="text-center">
                <span className="font-mono text-[8px] text-slate-600 block uppercase">DÜREN SERIOUS SIM V1.2</span>
              </div>
            </div>

          </aside>

          {/* B. CENTRAL VIEWER: ISOMETRIC NATURE RESTORATION STAGE (The core game map) */}
          <section className="flex-grow h-full relative overflow-hidden select-none bg-[#090D0B] flex flex-col items-center justify-center">
            
            {/* Ambient paper grid overlay lines */}
            <div className="absolute inset-0 pointer-events-none opacity-20 bg-[linear-gradient(rgba(16,185,129,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(16,185,129,0.02)_1px,transparent_1px)] bg-[size:48px_48px]"></div>
            
            {/* Soft dark vignette */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#0A0D0B]/80 via-transparent to-[#0A0D0B]/90 pointer-events-none" />

            {/* Central full-bleed map container filling all empty workspace boundaries */}
            <div className="w-full h-full relative z-10 pointer-events-auto flex items-center justify-center p-0">
              <GameMap 
                tiles={gameState.tiles}
                onTileClick={handleTileClick}
                selectedCard={selectedCardId}
                selectedBuildingForBuild={selectedBuildingForBuild}
                activeRurtalbahnAction={activeRurtalbahnAction}
                protestActive={gameState.protestActive}
                cooperativeFounded={gameState.cooperativeFounded}
                climateRisk={gameState.climateRisk}
                hoveredTile={hoveredTile}
                setHoveredTile={setHoveredTile}
                monthName={getMonthName(gameState.round)}
                layerGis={layerGis}
                layerSchutz={layerSchutz}
                layerArten={layerArten}
                layerH2O={layerH2O}
                layerFlood={layerFlood}
              />
            </div>

            {/* Float HUD card anchor badge */}
            <div className="absolute top-4 left-4 z-25 pointer-events-auto bg-[#161D1A]/95 border border-emerald-950/40 px-3 py-1.5 rounded-lg flex items-center gap-2 shadow-md">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="font-mono text-[8px] text-slate-300 font-extrabold tracking-widest uppercase">AKTIVES DÜREN RADAR-GRID</span>
            </div>

            {/* Quick action buttons for Schoellershammer and General Diagnostics */}
            <div className="absolute top-14 left-4 z-25 pointer-events-auto flex flex-col gap-2">
              <button 
                onClick={() => {
                  setShowRenaturierungPanel(true);
                  setShowMonitoringPanel(false);
                  addLog("Industriesteuerung für Papierfabrik geladen.");
                }}
                className="bg-[#1A4B6E] hover:bg-[#133852] border border-cyan-700 text-white font-mono text-[8px] font-bold px-2 py-1.5 rounded-md shadow-md hover:scale-105 transition-all text-left flex items-center gap-1.5 cursor-pointer"
              >
                <span>🏭</span> SCHOELLERSHAMMER CO
              </button>
              <button 
                onClick={() => {
                  setShowMonitoringPanel(true);
                  setShowRenaturierungPanel(false);
                  addLog("Diagnostik und Monitoringsystem gestartet.");
                }}
                className="bg-emerald-900/90 hover:bg-emerald-800/90 border border-emerald-650 text-white font-mono text-[8px] font-bold px-2 py-1.5 rounded-md shadow-md hover:scale-105 transition-all text-left flex items-center gap-1.5 cursor-pointer"
              >
                <span>🦫</span> ECO-BERICHT
              </button>
            </div>

            {/* REAL-TIME TARGET COMPLIANCE BOARD (Top Right Overlay) */}
            <div id="compliance-card" className="absolute top-4 right-4 z-20 w-72 bg-[#0B0F0D]/90 backdrop-blur border border-emerald-950/30 p-4 rounded-xl text-xs flex flex-col shadow-lg pointer-events-auto select-none">
              <span className="font-mono text-[8px] tracking-widest text-[#4A725D] uppercase block">ERHALTUNGSZIEL (EU-WRRL)</span>
              <h4 className="font-display text-[10.5px] font-extrabold text-white uppercase tracking-wider mt-0.5 mb-2.5">ZIEL: BIOLOGISCHE ENTWICKLUNG</h4>
              
              <div className="space-y-2 text-[11px]">
                
                {/* Condition 1: Wasserqualität */}
                <div className="flex items-center gap-2.5 justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[8.5px] font-bold ${
                      gameState.h2o >= 65 ? 'bg-emerald-950 text-emerald-400 border border-emerald-550' : 'bg-rose-950 text-rose-400 border border-rose-500/30'
                    }`}>
                      {gameState.h2o >= 65 ? '✓' : '×'}
                    </span>
                    <span className="text-slate-300 font-sans">Wassergüte {gameState.h2o}%</span>
                  </div>
                  <span className="font-mono text-[9px] text-[#4A725D] font-bold">{`>= 65%`}</span>
                </div>

                {/* Condition 2: Biodiversität */}
                <div className="flex items-center gap-2.5 justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[8.5px] font-bold ${
                      gameState.bio >= 60 ? 'bg-emerald-950 text-emerald-400 border border-emerald-550' : 'bg-rose-950 text-rose-400 border border-rose-500/30'
                    }`}>
                      {gameState.bio >= 60 ? '✓' : '×'}
                    </span>
                    <span className="text-slate-300 font-sans">Biodiversitäts-Faktor {gameState.bio}%</span>
                  </div>
                  <span className="font-mono text-[9px] text-[#4A725D] font-bold">{`>= 60%`}</span>
                </div>

                {/* Condition 3: Auenwald Develop check */}
                <div className="space-y-1 pt-1">
                  <div className="flex justify-between items-center text-[10.5px]">
                    <span className="text-slate-400 font-medium">Auen-Aufforstungen:</span>
                    <span className="font-mono text-[10px] font-bold text-white">{reforestedTilesCount} / 3</span>
                  </div>
                  <div className="w-full bg-[#141A18] h-1.5 rounded-full overflow-hidden border border-slate-800">
                    <div 
                      className="bg-emerald-500 h-full transition-all duration-500" 
                      style={{ width: `${Math.min(100, (reforestedTilesCount / 3) * 100)}%` }}
                    />
                  </div>
                </div>

              </div>
            </div>

            {/* C. BOTTOM CENTER: THE PREMIUM "ANNO/TERRA NIL" STYLE LAYERED PAPER TRAY BUILD MENU */}
            <div className="absolute bottom-4 left-4 right-[360px] z-20 pointer-events-auto h-48 bg-[#1A4B6E] border-2 border-[#103D5C] rounded-xl p-3.5 flex flex-row gap-5 shadow-[0_16px_32px_rgba(0,0,0,0.45)] select-none">
              
              {/* Card List Area: Layered dark blue cardboard framing */}
              <div className="flex-1 flex flex-col justify-between overflow-hidden">
                <div className="flex justify-between items-center bg-[#103D5C] px-3 py-1 rounded-md mb-2 border-b border-[#0D2E49]">
                  <div className="flex gap-4">
                    <span className="text-[9px] font-mono font-extrabold text-cyan-300 tracking-widest uppercase">
                      NATUR-RENATURIERUNGSWERKZEUGE
                    </span>
                  </div>
                  <span className="font-mono text-[8px] font-bold text-slate-300/60 uppercase">MASSNAHMEN-TRACH</span>
                </div>

                {/* Permanent 3 signature toolsquare-buttons */}
                <div className="flex-grow flex items-center gap-3 py-1 bg-[#103D5C]/35 rounded-lg px-2 border border-cyan-900/40">
                  
                  {/* Button 1: River Rewilding */}
                  <button 
                    onClick={() => {
                      setSelectedCardId('water');
                      setSelectedBuildingId(null);
                      addLog("Werkzeug geladen: River Rewilding (Fluss-Zug).");
                    }}
                    className={`relative w-24 h-24 rounded-lg bg-[#FCFAF2] border-2 flex flex-col items-center justify-center p-2.5 transition-all text-center group cursor-pointer ${
                      selectedCardId === 'water' && !selectedBuildingId
                        ? 'border-[#ea580c] -translate-y-1.5 shadow-[0_8px_16px_rgba(0,0,0,0.35)] bg-slate-50'
                        : 'border-amber-900/10 hover:-translate-y-1 hover:shadow-lg'
                    }`}
                  >
                    {/* Origami Stream SVG */}
                    <div className="w-12 h-12 flex items-center justify-center">
                      <svg className="w-12 h-12 text-cyan-500" viewBox="0 0 100 100">
                        <path d="M10,50 Q30,10 50,50 T90,50" fill="none" stroke="#22d3ee" strokeWidth="11" strokeLinecap="round" />
                        <path d="M10,50 Q30,10 50,50 T90,50" fill="none" stroke="#0ea5e9" strokeWidth="5.5" strokeLinecap="round" />
                        <path d="M15,44 Q30,24 45,47" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
                      </svg>
                    </div>
                    <span className="text-[8.5px] font-sans font-black text-[#1A4B6E] tracking-tight uppercase leading-tight mt-1.5">
                      RIVER REWILD
                    </span>
                    <span className="text-[7.5px] font-mono text-[#78350f] font-extrabold leading-none mt-0.5">SL {gameState.actionCards.find(c=>c.id==='water')?.position !== undefined ? (gameState.actionCards.find(c=>c.id==='water')!.position + 1) : 3} • 15€</span>
                  </button>

                  {/* Button 2: Reforestation */}
                  <button 
                    onClick={() => {
                      setSelectedCardId('plant');
                      setSelectedBuildingId(null);
                      addLog("Werkzeug geladen: Reforestation (Wald-Zug).");
                    }}
                    className={`relative w-24 h-24 rounded-lg bg-[#FCFAF2] border-2 flex flex-col items-center justify-center p-2.5 transition-all text-center group cursor-pointer ${
                      selectedCardId === 'plant' && !selectedBuildingId
                        ? 'border-[#ea580c] -translate-y-1.5 shadow-[0_8px_16px_rgba(0,0,0,0.35)] bg-slate-50'
                        : 'border-amber-900/10 hover:-translate-y-1 hover:shadow-lg'
                    }`}
                  >
                    {/* Origami Pine Trees SVG */}
                    <div className="w-12 h-12 flex items-center justify-center">
                      <svg className="w-12 h-12 text-emerald-500" viewBox="0 0 100 100">
                        <polygon points="25,55 45,55 35,25" fill="#047857" />
                        <polygon points="28,35 42,35 35,15" fill="#10b981" />
                        <polygon points="55,65 75,65 65,35" fill="#065f46" />
                        <polygon points="58,45 72,45 65,25" fill="#059669" />
                        <polygon points="35,70 65,70 50,30" fill="#064e3b" />
                        <polygon points="40,45 60,45 50,15" fill="#10b981" />
                        <rect x="47" y="70" width="6" height="8" fill="#78350f" />
                      </svg>
                    </div>
                    <span className="text-[8.5px] font-sans font-black text-[#1a4b6e] tracking-tight uppercase leading-tight mt-1.5">
                      REFORESTATION
                    </span>
                    <span className="text-[7.5px] font-mono text-[#78350f] font-extrabold leading-none mt-0.5 font-sans">SL {gameState.actionCards.find(c=>c.id==='plant')?.position !== undefined ? (gameState.actionCards.find(c=>c.id==='plant')!.position + 1) : 3} • 10€</span>
                  </button>

                  {/* Button 3: Bio-Filter Station / Purifier */}
                  <button 
                    onClick={() => {
                      setSelectedCardId('build');
                      setSelectedBuildingId('klaerwerk');
                      addLog("Werkzeug geladen: Bio-Filter Station (Klärwerks-Upgrade).");
                    }}
                    className={`relative w-24 h-24 rounded-lg bg-[#FCFAF2] border-2 flex flex-col items-center justify-center p-2.5 transition-all text-center group cursor-pointer ${
                      selectedCardId === 'build' && selectedBuildingId === 'klaerwerk'
                        ? 'border-[#ea580c] -translate-y-1.5 shadow-[0_8px_16px_rgba(0,0,0,0.35)] bg-slate-50'
                        : 'border-amber-900/10 hover:-translate-y-1 hover:shadow-lg'
                    }`}
                  >
                    {/* Low-Poly Research Hut SVG */}
                    <div className="w-12 h-12 flex items-center justify-center">
                      <svg className="w-12 h-12 text-amber-700" viewBox="0 0 100 100">
                        <polygon points="20,70 50,85 80,70 50,55" fill="#78350f" />
                        <polygon points="20,70 20,45 50,55 50,85" fill="#5c4033" />
                        <polygon points="80,70 80,45 50,55 50,85" fill="#8d6e63" />
                        <polygon points="20,45 50,20 50,55" fill="#ffe4e6" />
                        <polygon points="80,45 50,20 50,55" fill="#ffd1d5" />
                        <circle cx="50" cy="50" r="10" fill="#06b6d4" fillOpacity="0.8" />
                        <line x1="50" y1="20" x2="50" y2="10" stroke="#06b6d4" strokeWidth="2" />
                      </svg>
                    </div>
                    <span className="text-[8.5px] font-sans font-black text-[#1a4b6e] tracking-tight uppercase leading-tight mt-1.5">
                      BIO-FILTER
                    </span>
                    <span className="text-[7.5px] font-mono text-[#78350f] font-extrabold leading-none mt-0.5">SL 4 • 40€</span>
                  </button>

                  <div className="h-16 w-px bg-cyan-900/30 mx-1"></div>

                  {/* Secondary Browser Slide for raw serious actions */}
                  <div className="flex-1 flex flex-col justify-center text-left text-slate-300">
                    <span className="text-[7.5px] font-mono text-cyan-250 font-bold block leading-none uppercase">ERWEITERTES PORTFOLIO</span>
                    <p className="text-[8px] text-slate-400 mt-1 leading-relaxed">
                      Zusätzliche Spezialbauten (wie Kiesbänke, Fischpässe, Amphibienteiche) finden Sie im linken 
                      <strong> Werkzeuge & Ebenen</strong> Menboard unter "Bauen"!
                    </p>
                  </div>

                </div>
              </div>

              {/* Inspect Details Panel: Distinct physical soft-cream white paper card board with deep shadows */}
              <div 
                className="w-60 bg-[#FCFAF2] border border-amber-900/15 py-2.5 px-3 rounded shadow-[0_12px_24px_rgba(0,0,0,0.3)] flex flex-col justify-between text-slate-900 relative rotate-[0.5deg]"
                filter="url(#paperShadow)"
              >
                {/* Paper crease / staple decoration */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1 w-10 h-2 bg-amber-800/15 rounded-b-sm border-b border-amber-900/10 pointer-events-none"></div>
                
                {selectedCardId || selectedBuildingId ? (
                  <>
                    <div>
                      <div className="flex justify-between items-start leading-none border-b border-amber-950/10 pb-1 mb-1.5">
                        <h4 className="font-display text-[9.5px] font-black text-slate-900 uppercase tracking-wider truncate">
                          {selectedBuildingId === 'klaerwerk' 
                            ? "BIO-FILTER STATION" 
                            : selectedCardId === 'plant' 
                              ? "REFORESTATION" 
                              : selectedCardId === 'water' 
                                ? "RIVER REWILDING" 
                                : "Aktion gewählt"}
                        </h4>
                      </div>
                      
                      <p className="font-sans text-[7.5px] text-slate-600 leading-snug font-medium line-clamp-3">
                        {selectedBuildingId === 'klaerwerk' 
                          ? "Chemisch-biologische Filteranlage. Reinigt die Gewässerstrecke von Mikroplastik und Giften."
                          : selectedCardId === 'plant' 
                            ? "Setzt artenreichen Auenwald an feuchten Flusssegmenten der Rur-Niederung aus."
                            : selectedCardId === 'water' 
                              ? "Uferaufweitungen und Strömungshindernisse beleben Flussläufe für Fische."
                              : "Planen Sie Renaturierungsschritte zur Stabilisierung der Artenvielfalt."}
                      </p>

                      <div className="h-px bg-amber-900/5 my-1.5"></div>
                      
                      {/* Effect list */}
                      <span className="text-[7.2px] font-mono font-black text-[#1A4B6E] block tracking-normal leading-none uppercase">EFFEKTIVE SIMULATION:</span>
                      <p className="text-[7.5px] text-[#1e4e3a] font-bold mt-0.5 leading-normal">
                        {selectedBuildingId === 'klaerwerk' 
                          ? "+15% Wasserqualität, +10% Artenvielfalt, +2 NP/Runde" 
                          : selectedCardId === 'plant' 
                            ? "+4% Biodiversität & Reforest-Deckung im Umkreis" 
                            : "+3% Wasserqualität & Fischwanderungsgunst"}
                      </p>

                    </div>

                    <div className="space-y-1.5 shrink-0">
                      <div className="flex items-center justify-between text-[7px] font-mono text-slate-500 font-extrabold leading-none">
                        <span>RES-KOSTEN</span>
                        <span className="font-bold text-[#ea580c]">
                          {selectedBuildingId === 'klaerwerk' ? "40 Euro" : selectedCardId === 'plant' ? "10 Euro" : "15 Euro"}
                        </span>
                      </div>
                      
                      <button 
                        onClick={() => {
                          addLog("Eco-Radar aktiv: Klicken Sie ein Feld auf dem zentrierten 3D-Spielfeld an!");
                        }}
                        className="w-full py-1.5 bg-[#ea580c] hover:bg-[#c2410c] hover:scale-[1.01] transition-all rounded font-mono text-[8px] font-black text-white cursor-pointer select-none shadow-md border-b-2 border-[#9a3412]"
                      >
                        BODEN-RÜSTUNG AKTIVIEREN
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="h-full flex flex-col justify-center items-center text-center p-2">
                    <span className="text-[#1a4b6e] animate-bounce text-base">🔧</span>
                    <span className="text-[8.5px] text-[#1A4B6E] font-black block mt-1 uppercase tracking-wider">WERKZEUG WÄHLEN</span>
                    <span className="text-[7px] text-slate-500 mt-1 leading-normal">Klicken Sie links auf eines der 3 Hauptwerkzeuge im Holz-Tableau!</span>
                  </div>
                )}

              </div>

            </div>

            {/* D. BOTTOM RIGHT: ECO-LOG JOURNAL & SENSOR READER */}
            <div id="gis-radar" className="absolute bottom-4 right-4 z-20 w-[340px] h-[256px] bg-[#1A4B6E] border-2 border-[#103D5C] p-3 rounded-xl flex flex-col shadow-[0_16px_32px_rgba(0,0,0,0.45)] pointer-events-auto select-none">
              
              <div className="flex justify-between items-center bg-[#103D5C] px-2.5 py-1 rounded-md mb-2 shrink-0 border-b border-[#0D2E49]">
                <div className="flex gap-1.5 items-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
                  <span className="font-mono text-[9px] font-black tracking-widest text-cyan-300 uppercase">ECO-SPEKTRAL JOURNAL</span>
                </div>
                <span className="font-mono text-[8.5px] text-slate-300 font-bold uppercase">BERICHTE</span>
              </div>

              {/* Scrolling event logs panel styled like old typewriter receipts */}
              <div className="flex-grow bg-[#FCFAF2] rounded px-3 py-2 border border-amber-900/10 overflow-y-auto no-scrollbar shadow-[inset_0_2px_4px_rgba(0,0,0,0.08)] flex flex-col gap-1.5">
                
                {/* Active tile holographic sensor details readout */}
                <div className="bg-[#103D5C]/10 border border-indigo-900/10 rounded p-2 text-slate-900 font-mono text-[8px] space-y-1 select-text">
                  <span className="text-[#1A4B6E] font-black uppercase text-[8.5px] tracking-wide block border-b border-[#1A4B6E]/15 pb-0.5">GEOLOGISCHER RADAR-SCAN:</span>
                  {hoveredTile ? (
                    <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
                      <div>KOORDINATE: <span className="font-extrabold text-[#ea580c]">{`[Y:${hoveredTile.row}, X:${hoveredTile.col}]`}</span></div>
                      <div>TERRAIN: <span className="font-extrabold">{hoveredTile.type}</span></div>
                      <div>BODENFEUCHTE: <span className="font-extrabold">{hoveredTile.soilMoisture}%</span></div>
                      <div>BEFORSTET: <span className="font-extrabold">{hoveredTile.reforested ? 'JA (AUENWALD)' : 'NEIN'}</span></div>
                      <div className="col-span-2 mt-1 truncate border-t border-dashed border-amber-900/10 pt-1">
                        STRUKTUR: <span className="font-black text-amber-800">{hoveredTile.buildingId ? hoveredTile.buildingId.toUpperCase() : 'KEINE BAUMASSNAHME'}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-slate-500 italic">Maus über das 3D-Feld bewegen für automatischen Sensor-Scan...</div>
                  )}
                </div>

                <div className="h-px bg-amber-900/10 my-0.5"></div>

                {/* Log entries list */}
                <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 font-mono text-[7.5px] text-slate-700 select-text leading-tight uppercase">
                  {gameState.messageLog.slice(0, 15).map((log, index) => (
                    <div key={index} className="flex gap-1.5 items-start">
                      <span className="text-amber-700 select-none shrink-0">•</span>
                      <span>{log}</span>
                    </div>
                  ))}
                </div>

              </div>

              {/* Status footer inside the logger box */}
              {selectedCardId && (
                <div className="mt-2 py-1 bg-[#103D5C] px-2 rounded border border-cyan-800 flex justify-between items-center text-[7.5px] shrink-0">
                  <span className="text-cyan-300 font-extrabold tracking-wider uppercase truncate">PLATZIERUNGSMODUS: {selectedCardId.toUpperCase()}</span>
                  <button onClick={() => { setSelectedCardId(null); setSelectedBuildingId(null); }} className="text-rose-400 hover:text-rose-300 font-bold uppercase cursor-pointer">[BEENDEN]</button>
                </div>
              )}

            </div>

          </section>

          {/* E. FLOATING PANEL: RENATURIERUNG & INDUSTRIE-TRANSITION (Right slide-drawer) */}
          {showRenaturierungPanel && (
            <div 
              className="absolute right-0 top-0 bottom-0 w-100 bg-[#0A0E0C]/98 backdrop-blur border-l border-emerald-950/30 p-5 mt-0 overflow-y-auto no-scrollbar z-40 shadow-2xl animate-fade-in flex flex-col justify-between"
              style={{ contentVisibility: 'auto' }}
            >
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-slate-850 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px]">🧪</span>
                    <h3 className="font-display text-xs font-bold text-white tracking-widest uppercase">
                      RENATURIERUNG UND ENTWICKLUNGSBAUM
                    </h3>
                  </div>
                  <button 
                    onClick={() => setShowRenaturierungPanel(false)}
                    className="text-slate-500 hover:text-slate-200 text-sm font-bold bg-[#141A18] px-1.5 py-0.5 rounded cursor-pointer"
                  >
                    ×
                  </button>
                </div>

                <p className="font-sans text-[10.5px] text-slate-400 leading-normal">
                  Führen Sie wissenschaftliche Projekte durch und regulieren Sie den Produktionsbetrieb der Papierfabrik Schoellershammer, um Gewässerrichtlinien zu genügen.
                </p>

                {/* SCHOOLERSHAMMER PANEL WRAP */}
                <div className={`p-4 rounded-xl border ${
                  gameState.paperMill.mode === 'Produktion' ? 'bg-rose-950/10 border-rose-900/45' : 'bg-emerald-950/10 border-emerald-900/40'
                } text-[10.5px] space-y-2.5`}>
                  
                  <div className="flex items-center gap-2">
                    <span className="text-sm">🏭</span>
                    <div>
                      <h4 className="font-display text-xs font-black text-white uppercase tracking-wider leading-none">Papierfabrik Schoellershammer</h4>
                      <p className="text-[7.5px] font-mono mt-0.5 uppercase tracking-wider text-slate-400 font-bold">Betriebsauslastung regulieren</p>
                    </div>
                  </div>

                  <div className="bg-[#0A0D0C]/90 p-2.5 rounded border border-slate-900 text-slate-350 space-y-1 leading-relaxed">
                    <div className="flex justify-between text-[10px]">
                      <span>Aktueller Modus:</span>
                      <span className={`px-1.5 py-0.5 rounded-full font-mono font-bold leading-none ${
                        gameState.paperMill.mode === 'Produktion' ? 'bg-rose-900/30 text-rose-400 border border-rose-500/20' : 'bg-emerald-900/30 text-emerald-400 border border-emerald-500/20'
                      }`}>
                        {gameState.paperMill.mode.toUpperCase()}
                      </span>
                    </div>
                    <div className="h-0.5 bg-slate-900 my-1"></div>
                    {gameState.paperMill.mode === 'Produktion' ? (
                      <p className="text-rose-400 text-[10px]">⚠️ Vollbetrieb schädigt die Gewässergüte (-4%) passiv je Spielzug, bringt aber +35 Euro ein.</p>
                    ) : (
                      <p className="text-emerald-400 text-[10px]">✓ Renaturierung befriedigt die EU-Richtlinie vollständig (+15 NP, +5% Biotopwert je Spielzug).</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 text-[8.5px] font-mono">
                    <button 
                      disabled={gameState.paperMill.mode === 'Produktion' || !!gameState.paperMill.targetMode}
                      onClick={() => handleSetPaperMillMode('Produktion')}
                      className="py-1 bg-slate-900 hover:bg-slate-800 rounded font-bold border border-slate-800 disabled:opacity-30 cursor-pointer"
                    >
                      🏭 PRODUKTION
                    </button>
                    <button 
                      disabled={gameState.paperMill.mode === 'Renaturierung' || !!gameState.paperMill.targetMode}
                      onClick={() => handleSetPaperMillMode('Renaturierung')}
                      className={`py-1 rounded font-bold border disabled:opacity-30 cursor-pointer ${
                        gameState.techs.find(t => t.id === 'schoellershammer_trans')?.unlocked 
                          ? 'bg-emerald-800 text-white border-emerald-600 hover:bg-emerald-750' 
                          : 'bg-slate-900 text-slate-500 border-transparent'
                      }`}
                    >
                      🌿 RENATURIERUNG ★
                    </button>
                  </div>
                </div>

                {/* THE RESEARCH TECH TREE RENDER */}
                <div className="bg-[#141A18]/45 p-4 rounded-xl border border-slate-900">
                  <h4 className="font-mono text-[9px] font-bold text-slate-400 tracking-widest uppercase mb-2">FORSCHUNGSZWEIGE</h4>
                  <TechTree 
                    techs={gameState.techs}
                    researchPoints={gameState.research}
                    onResearchTech={handleResearchTech}
                  />
                </div>

                {/* DÜRENE RURTALBAHN SYSTEM */}
                <div className="bg-[#141A18]/45 p-3 rounded-xl border border-slate-900 text-[10.5px]">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-yellow-600">🚂</span>
                    <span className="font-display font-medium text-white uppercase tracking-wider">Rurtalbahn (Sonderfracht)</span>
                  </div>
                  
                  <div className="space-y-1.5 text-[9.5px]">
                    
                    <div className="flex justify-between items-center bg-[#0C1210] p-2 rounded">
                      <span className="text-slate-400">1. Werkstransition beschleunigen</span>
                      <button 
                        onClick={() => triggerRurtalbahnSubaction('transport')}
                        disabled={gameState.paperMill.mode === 'Produktion' || !gameState.paperMill.targetMode}
                        className="bg-emerald-800 hover:bg-emerald-750 text-white px-2 py-0.5 rounded disabled:opacity-30 cursor-pointer font-bold text-[9px]"
                      >
                        AKTIVIEREN
                      </button>
                    </div>

                    <div className="flex justify-between items-center bg-[#0C1210] p-2 rounded">
                      <span className="text-slate-400">2. Ackerbepflanzung erschließen (-15€)</span>
                      <button 
                        onClick={() => triggerRurtalbahnSubaction('erschliessen')}
                        className="bg-emerald-800 hover:bg-emerald-750 text-white px-2 py-0.5 rounded cursor-pointer font-bold text-[9px]"
                      >
                        ANMELDEN
                      </button>
                    </div>

                  </div>
                </div>

              </div>

              <div className="pt-4 border-t border-slate-900 text-center">
                <button 
                  onClick={() => setShowRenaturierungPanel(false)}
                  className="w-full bg-[#161D1B] hover:bg-slate-800 text-slate-300 py-2 border border-slate-850 rounded-xl font-mono text-xs cursor-pointer"
                >
                  DRAWER SCHLIESSEN
                </button>
              </div>

            </div>
          )}

          {/* F. FLOATING PANEL: MONITORING, CHRONIK & ARTENSCHUTZ (Left slide-drawer) */}
          {showMonitoringPanel && (
            <div 
              className="absolute left-0 top-0 bottom-0 w-100 bg-[#0A0E0C]/98 backdrop-blur border-r border-[#15231C] p-5 mt-0 overflow-y-auto no-scrollbar z-40 shadow-2xl animate-fade-in flex flex-col justify-between"
              style={{ contentVisibility: 'auto' }}
            >
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-slate-850 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px]">🦫</span>
                    <h3 className="font-display text-xs font-bold text-white tracking-widest uppercase">
                      MONITORING & CO-SYSTEM DIAGNOSTICS
                    </h3>
                  </div>
                  <button 
                    onClick={() => setShowMonitoringPanel(false)}
                    className="text-slate-500 hover:text-slate-200 text-sm font-bold bg-[#141A18] px-1.5 py-0.5 rounded cursor-pointer"
                  >
                    ×
                  </button>
                </div>

                {/* BIO-SPECIES TRACKER */}
                <div className="bg-[#141A18]/45 p-4 rounded-xl border border-slate-900">
                  <h4 className="font-display text-xs font-black text-white uppercase tracking-wider mb-1.5">🧬 REPATRIIERUNGS-STÄNDE</h4>
                  <SpeciesTracker 
                    species={gameState.species}
                    connectivity={gameState.h2o}
                    reforestedTilesCount={reforestedTilesCount}
                    onUnlockSpecies={handleUnlockSpecies}
                  />
                </div>

                {/* LIVE METADATA DATA CHRONICLE LOGS */}
                <div className="bg-[#141A18]/45 p-4 rounded-xl border border-slate-900 space-y-2">
                  <h4 className="font-mono text-[9px] font-bold text-slate-400 tracking-widest uppercase">CHRONOLOGICAL PROTOCOLS</h4>
                  <div className="h-32 overflow-y-auto no-scrollbar font-mono text-[9px] text-slate-450 space-y-1.5">
                    {gameState.messageLog.slice().reverse().map((log, idx) => (
                      <div key={idx} className="flex gap-2 items-start leading-tight border-b border-slate-900/50 pb-1">
                        <span className="text-emerald-500">✦</span>
                        <p className="text-slate-350">{log}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* SPECIES CHARTS CHRONICLE */}
                <div className="bg-[#141A18]/45 p-4 rounded-xl border border-slate-900">
                  <ReportPanel 
                    history={gameState.history}
                    achievements={gameState.achievements}
                    species={gameState.species}
                    np={gameState.np}
                    gold={gameState.gold}
                    bio={gameState.bio}
                    h2o={gameState.h2o}
                    acceptance={gameState.acceptance}
                    paperMillMode={gameState.paperMill.mode}
                    cooperativeFounded={gameState.cooperativeFounded}
                    round={gameState.round}
                    monthName={getMonthName(gameState.round)}
                  />
                </div>

              </div>

              <div className="pt-4 border-t border-slate-900 text-center select-none">
                <button 
                  onClick={() => setShowMonitoringPanel(false)}
                  className="w-full bg-[#161D1B] hover:bg-slate-800 text-slate-300 py-2 border border-slate-850 rounded-xl font-mono text-xs cursor-pointer"
                >
                  DIAGNOSTICS SCHLIESSEN
                </button>
              </div>

            </div>
          )}

        </div>

      </main>

      {/* BOTTOM MOBILE TAB NAVIGATION BAR */}
      <nav className="fixed bottom-0 left-0 right-0 h-16 bg-[#161C1A]/95 border-t border-slate-800/80 flex items-center justify-around px-4 pb-safe z-30 md:relative md:h-18 md:bg-[#1C2220]">
        
        {/* Simulation Tab */}
        <button 
          onClick={() => { setActiveView('map'); setSelectedCardId(null); setSelectedBuildingId(null); }}
          className={`flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-2xl transition-all cursor-pointer ${
            activeView === 'map' 
              ? 'bg-[#2E3C36] text-emerald-400 font-bold border border-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.15)]' 
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Map className="w-5 h-5" />
          <span className="text-[10px] font-display font-medium uppercase tracking-wider">Simulation</span>
        </button>
        
        {/* Stats Tab */}
        <button 
          onClick={() => { setActiveView('species'); setSelectedCardId(null); setSelectedBuildingId(null); }}
          className={`flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-2xl transition-all cursor-pointer ${
            activeView === 'species' 
              ? 'bg-[#2E3C36] text-emerald-400 font-bold border border-emerald-500/30' 
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Trophy className="w-5 h-5" />
          <span className="text-[10px] font-display font-medium uppercase tracking-wider">Stats</span>
        </button>

        {/* History Tab */}
        <button 
          onClick={() => { setActiveView('reports'); setSelectedCardId(null); setSelectedBuildingId(null); }}
          className={`flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-2xl transition-all cursor-pointer ${
            activeView === 'reports' 
              ? 'bg-[#2E3C36] text-emerald-400 font-bold border border-emerald-500/30' 
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <FileText className="w-5 h-5" />
          <span className="text-[10px] font-display font-medium uppercase tracking-wider">History</span>
        </button>

        {/* Build Tab */}
        <button 
          onClick={() => { setActiveView('tech'); setSelectedCardId(null); setSelectedBuildingId(null); }}
          className={`flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-2xl transition-all cursor-pointer ${
            activeView === 'tech' 
              ? 'bg-[#2E3C36] text-emerald-400 font-bold border border-emerald-500/30' 
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Settings className="w-5 h-5" />
          <span className="text-[10px] font-display font-medium uppercase tracking-wider">Build</span>
        </button>

      </nav>

      {/* MANUAL GUIDE MODAL (Accessible on demand) */}
      {showTutorial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md">
          <div className="w-full max-w-xl bg-[#1C2321] border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col font-sans select-none text-slate-300">
            
            <div className="p-6 bg-[#161C1A] border-b border-slate-800 flex justify-between items-center">
              <div className="flex gap-3 items-center">
                <span className="text-xl animate-spin">🌲</span>
                <div>
                  <span className="font-mono text-[9px] text-emerald-400 font-bold tracking-widest uppercase">SERIOUS GAME MANUAL</span>
                  <h4 className="font-display text-base font-bold text-white leading-tight">RurNova: Willkommen Planer!</h4>
                </div>
              </div>
              <button onClick={() => setShowTutorial(false)} className="text-slate-500 hover:text-slate-200 text-lg">×</button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[350px] space-y-4 no-scrollbar text-xs leading-relaxed text-slate-300">
              <p>Herzlichen Glückwunsch zur Berufung! Sie sind der leitende Öko-Planer des Kreises Düren zur schrittweisen Renaturierung der Dürener Rur-Aue gem. der europäischen Wasserrahmenrichtlinie (WRRL).</p>
              
              <div>
                <h5 className="font-display text-xs font-bold text-white mb-1.5">🗺️ IHR SPIELZIEL (SIEGKATEGORIEN)</h5>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Erreichen Sie in allen drei Hauptkonditionen einen Wert von mindestens <strong>80%</strong> (🧬 Biodiversität, 💧 Wassergüte, 🤝 Bürgerakzeptanz).</li>
                  <li>Die Papierfabrik Schoellershammer muss vollständig stillgelegt und als <strong>Renaturierung</strong> umgerüstet sein.</li>
                  <li>Siedeln Sie alle 4 Fischarten des Wanderpfads erfolgreich an (bis zum <strong>Atlantischen Lachs ★</strong>).</li>
                </ul>
              </div>

              <div>
                <h5 className="font-display text-xs font-bold text-white mb-1.5">🗂️ DIE KARTEN-TABLEAU MECHANIK (SLOT-SYSTEM)</h5>
                <p>Das Slot-System steuert Ihre Ressourcen. Die positionierte Karte im Aktionsbereich (Slot 1 bis 5) legt ihre Stufe (Stärke I bis V) fest. Nach Ausführung einer Aktion fällt diese wieder auf Slot 1 zurück, was die umliegenden Karten nach rechts verschiebt und sie stärkt! Planen Sie Ihre Spielzüge vorausschauend!</p>
              </div>

              <div>
                <h5 className="font-display text-xs font-bold text-white mb-1.5">🏭 SCHOELLERSHAMMER &amp; PROGRESSIVE DIFFICULTY</h5>
                <ul className="list-disc pl-5 space-y-1">
                  <li><strong>Modi Schoellershammer</strong>: Im Vollbetrieb spendet sie dringend notwendige Liquidität (+35 €), schädigt jedoch massiv Flora und Fauna. Wägen Sie ökonomische und ökologische Erfordernisse ab!</li>
                  <li><strong>Erhöhter Schwierigkeitsgrad (ab 2027)</strong>: NIMBY-Proteste verteuern Züge bei sinkender Akzeptanz. Ab 2028 drohen zudem Flutkatastrophen und Biosicherheitsfälle.</li>
                </ul>
              </div>
            </div>

            <div className="p-4 bg-[#161C1A] border-t border-slate-800 flex justify-end">
              <button 
                onClick={() => setShowTutorial(false)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-6 py-2 rounded-xl transition-all cursor-pointer"
              >
                SPIEL STARTEN 🚀
              </button>
            </div>

          </div>
        </div>
      )}

      {/* GAME OVER WIN/LOSE OVERLAY MODAL */}
      {gameState.round > gameState.maxRounds && (
        <div id="gameover-backdrop" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div id="gameover-modal" className="w-full max-w-xl bg-[#1C2321] border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col text-center text-slate-350">
            
            <div className="p-8 bg-[#161C1A] border-b border-slate-850 space-y-2">
              <span className="text-4xl">
                {readyToWinObj ? '🏆' : '💀'}
              </span>
              <span className="font-mono text-xs text-emerald-400 font-bold tracking-widest uppercase block">KAMPAGNEN-BERICHT</span>
              <h4 className="font-display text-xl font-extrabold text-white uppercase mt-1 leading-normal">
                {readyToWinObj ? 'ERSTKLASSIGER ERFOLG IN DER RUR-AUE!' : 'ZEITBEGRENZUNG ERREICHT (CAMPAGNENENDE)'}
              </h4>
              <p className="font-sans text-xs text-slate-400 font-medium">
                {readyToWinObj 
                  ? 'Sie haben die EU-Erhaltungsziele vollkommen realisiert. Der Lachs laicht wieder!'
                  : 'Das Projektjahr 2029 ist abgeschlossen, einige Erhaltungsziele stehen aus.'}
              </p>
            </div>

            <div className="p-6 space-y-4 text-xs font-sans text-slate-300">
              <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto text-left py-2">
                <div className="bg-[#141A18] p-3 rounded-xl border border-slate-850">
                  <span className="font-mono text-[9px] text-slate-500 uppercase font-bold">NATURPUNKTE ENDSTAND</span>
                  <p className="font-display font-extrabold text-base text-white mt-0.5">{gameState.np} NP</p>
                </div>
                <div className="bg-[#141A18] p-3 rounded-xl border border-slate-850">
                  <span className="font-mono text-[9px] text-slate-500 uppercase font-bold">BIODIVERSITÄTS-INDEX</span>
                  <p className="font-display font-extrabold text-base text-white mt-0.5">{gameState.bio}%</p>
                </div>
                <div className="bg-[#141A18] p-3 rounded-xl border border-slate-850">
                  <span className="font-mono text-[9px] text-slate-500 uppercase font-bold">GEWÄSSERGÜTE (WRRL)</span>
                  <p className="font-display font-extrabold text-base text-white mt-0.5">{gameState.h2o}%</p>
                </div>
                <div className="bg-[#141A18] p-3 rounded-xl border border-slate-850">
                  <span className="font-mono text-[9px] text-slate-500 uppercase font-bold">BÜRGERZUFRIEDENHEIT</span>
                  <p className="font-display font-extrabold text-base text-white mt-0.5">{gameState.acceptance}%</p>
                </div>
              </div>

              <div className="bg-[#141A18] p-4 rounded-xl border border-slate-850 text-center">
                <p className="font-bold text-white">Schoellershammer-Endzustand: {gameState.paperMill.mode}</p>
                <p className="mt-1">Etablierte Arten: {gameState.species.filter(s => s.unlocked).length} Tierarten repatriiert.</p>
              </div>
            </div>

            <div className="p-6 bg-[#161C1A] border-t border-slate-850 flex justify-center gap-3">
              <button 
                id="restart-campaign-gameover"
                onClick={handleRestart}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3 rounded-xl transition-all active:scale-95 shadow-sm cursor-pointer"
              >
                NEUE KAMPAGNE STARTEN 🔄
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
