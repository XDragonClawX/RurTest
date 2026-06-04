/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type TerrainType = 'Wiese' | 'Acker' | 'Wasser' | 'Siedlung' | 'Gewerbe';

export interface Tile {
  id: string;
  type: TerrainType;
  originalType: TerrainType;
  row: number; // row coordinate (for hex rendering)
  col: number; // col coordinate (for hex rendering)
  buildingId: string | null;
  buildingName?: string;
  soilMoisture: number; // 0 to 100
  reforested: boolean; // True if upgraded to Auenwald
  hasRail: boolean; // True if the train track runs through this tile
  isStation: boolean; // True if one of the 3 Rurtalbahn stations
  stationName?: string; // If isStation is true, name of station (e.g., Lendersdorf, Untermaubach, Heimbach)
  unlocked: boolean; // Is buildable near Rurtalbahn
  originalReforested: boolean; // for before-after slider
  originalBuildingId: string | null;
}

export type BuildingCategory = 'Ökologie' | 'Wasser' | 'Fauna' | 'Ressourcen' | 'Infrastruktur';

export interface Building {
  id: string;
  name: string;
  category: BuildingCategory;
  cost: number;
  buildLevel: number; // minimum builder card strength to build (1-5)
  description: string;
  color: string;
  icon: string; // Lucide icon name
  effectText: string;
  unlockedByTech?: string; // id of required technology, if any
}

export type ActionCardId = 'build' | 'plant' | 'water' | 'funding' | 'research';

export interface ActionCard {
  id: ActionCardId;
  name: string;
  position: number; // 0 to 4 (0 = Strength 1, 4 = Strength 5)
  description: string;
  icon: string;
}

export type SchoellershammerMode = 'Produktion' | 'Umrüstung' | 'Stilllegung' | 'Renaturierung';

export interface PaperMillState {
  mode: SchoellershammerMode;
  targetMode: SchoellershammerMode | null;
  remainingRoundsForTransition: number;
}

export interface Species {
  id: string;
  name: string;
  latinName: string;
  requiredConnectivity: number;
  requiredSpeciesId?: string; // depends on another species being unlocked
  requiredReforestedTiles?: number; // e.g., beaver might require some auenwald
  npReward: number; // NP reward on unlock
  description: string;
  history: string;
  causeOfExtinction: string;
  recoveryReason: string;
  unlocked: boolean;
  icon: string;
}

export interface Tech {
  id: string;
  name: string;
  cost: number; // research points
  description: string;
  unlocked: boolean;
  icon: string;
}

export type AchievementType = 'progression' | 'challenge';

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlocked: boolean;
  type: AchievementType;
  unlockedAt?: number; // round number when unlocked
}

export interface HistoryPoint {
  round: number;
  monthName: string;
  bio: number;
  h2o: number;
  acceptance: number;
  gold: number;
  np: number;
}

export interface GameState {
  gold: number;
  research: number; // 🧪 points
  np: number; // Naturpunkte
  round: number; // 1 to 40
  maxRounds: number;
  bio: number; // 0 to 100
  h2o: number; // 0 to 100
  acceptance: number; // 0 to 100
  climateRisk: number; // 0 to 100
  biosecurity: number; // 0 to 100
  cooperativeFounded: boolean;
  protestActive: boolean;
  paperMill: PaperMillState;
  tiles: Tile[];
  actionCards: ActionCard[];
  trackUnlockedTilesCount: number;
  species: Species[];
  techs: Tech[];
  achievements: Achievement[];
  messageLog: string[];
  history: HistoryPoint[];
}
