/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Tile, Building, ActionCardId } from '../types';
import { BUILDINGS } from '../gameData';
import { 
  TreePine, Droplets, Droplet, Fish, Anchor, Heart, 
  Settings, HelpCircle, AlertTriangle, HelpCircle as HelpIcon,
  Home, Compass, MapPin, Map, Navigation, Train
} from 'lucide-react';

interface GameMapProps {
  tiles: Tile[];
  onTileClick: (tile: Tile) => void;
  selectedCard: ActionCardId | null;
  selectedBuildingForBuild: Building | null;
  activeRurtalbahnAction: string | null;
  protestActive: boolean;
  cooperativeFounded: boolean;
  climateRisk: number;
  hoveredTile: Tile | null;
  setHoveredTile: (tile: Tile | null) => void;
  monthName: string;
  layerGis?: boolean;
  layerSchutz?: boolean;
  layerArten?: boolean;
  layerH2O?: boolean;
  layerFlood?: boolean;
}

export const GameMap: React.FC<GameMapProps> = ({
  tiles,
  onTileClick,
  selectedCard,
  selectedBuildingForBuild,
  activeRurtalbahnAction,
  protestActive,
  cooperativeFounded,
  climateRisk,
  hoveredTile,
  setHoveredTile,
  monthName,
  layerGis = true,
  layerSchutz = false,
  layerArten = false,
  layerH2O = false,
  layerFlood = false
}) => {
  // Dimensions for isometric projection (2:1 aspect ratio)
  const hexWidth = 110;
  const hexHeight = 55;

  // Track the comparison view split ratio (0 to 1). Left is Year 2026 original, Right is Current.
  const [sliderPosition, setSliderPosition] = useState<number>(0.5);
  const [isSliderActive, setIsSliderActive] = useState<boolean>(false);
  const [compareMode, setCompareMode] = useState<boolean>(false);

  // Track panning offset and dragging state
  const [pan, setPan] = useState({ x: -300, y: -450 });
  const [isPanning, setIsPanning] = useState(false);
  const [lastMousePos, setLastMousePos] = useState({ x: 0, y: 0 });
  const [hasDragged, setHasDragged] = useState(false);

  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement, MouseEvent>) => {
    if (e.button !== 0) return; // Only left-click dragging
    setIsPanning(true);
    setHasDragged(false);
    setLastMousePos({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement, MouseEvent>) => {
    if (!isPanning) return;
    const dx = e.clientX - lastMousePos.x;
    const dy = e.clientY - lastMousePos.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      setHasDragged(true);
    }
    setPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
    setLastMousePos({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUpOrLeave = () => {
    setIsPanning(false);
  };

  const handleTouchStart = (e: React.TouchEvent<SVGSVGElement>) => {
    if (e.touches.length !== 1) return;
    setIsPanning(true);
    setHasDragged(false);
    setLastMousePos({ x: e.touches[0].clientX, y: e.touches[0].clientY });
  };

  const handleTouchMove = (e: React.TouchEvent<SVGSVGElement>) => {
    if (!isPanning || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - lastMousePos.x;
    const dy = e.touches[0].clientY - lastMousePos.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      setHasDragged(true);
    }
    setPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
    setLastMousePos({ x: e.touches[0].clientX, y: e.touches[0].clientY });
  };

  // Computes center coordinates (cx, cy) for 2D grid projected into 2.5D Isometric Space
  const getCoordinates = (row: number, col: number) => {
    // True isometric projection formula:
    // row is y-axis (down-left), col is x-axis (down-right)
    const centerX = 330;
    const centerY = 115;
    const cx = centerX + (col - row) * (hexWidth / 2);
    const cy = centerY + (col + row) * (hexHeight / 2);
    return { cx, cy };
  };

  // Helper to determine if a tile is valid for current action
  const checkTileValidity = (tile: Tile): { valid: boolean; reason?: string } => {
    if (!tile.unlocked) {
      return { valid: false, reason: 'Rurtalbahn-Erschließung erforderlich' };
    }

    if (selectedCard === 'plant') {
      if (tile.type === 'Gewerbe' && tile.buildingId === 'schoellershammer') {
        return { valid: false, reason: 'Papierfabrik blockiert (Stilllegung / Renaturierung nötig)' };
      }
      if (tile.reforested) {
        return { valid: false, reason: 'Bereits Auenwald' };
      }
      if (tile.type === 'Wasser' || tile.type === 'Siedlung') {
        return { valid: false, reason: 'Ungültiges Terrain' };
      }
      return { valid: true };
    }

    if (selectedCard === 'water') {
      if (tile.type !== 'Wasser') {
        return { valid: false, reason: 'Nur auf Rur-Gewässerfeldern möglich' };
      }
      return { valid: true };
    }

    if (selectedCard === 'build' && selectedBuildingForBuild) {
      const b = selectedBuildingForBuild;

      // Special check for paper mill
      if (tile.buildingId === 'schoellershammer') {
        return { valid: false, reason: 'Papierfabrik blockiert Feld' };
      }

      // Check category-specific terrain restrictions
      if (b.category === 'Ökologie') {
        if (b.id === 'altarm' && (tile.type !== 'Acker' && tile.type !== 'Wiese')) {
          return { valid: false, reason: 'Muss auf Acker/Wiese neben Rur gebaut werden' };
        }
        if (tile.type === 'Wasser' || tile.type === 'Siedlung') {
          return { valid: false, reason: 'Nur auf Landflächen' };
        }
      }

      if (b.category === 'Wasser') {
        if (b.id === 'fischpass' || b.id === 'sohlgleite') {
          if (tile.type !== 'Wasser') {
            return { valid: false, reason: 'Nur direkt in der Rur baubar' };
          }
        } else {
          if (tile.type === 'Wasser' || tile.type === 'Siedlung') {
            return { valid: false, reason: 'An Land baubar' };
          }
        }
      }

      if (b.category === 'Fauna') {
        if (tile.type === 'Wasser' || tile.type === 'Siedlung') {
          return { valid: false, reason: 'Muss an Land errichtet werden' };
        }
      }

      if (b.category === 'Ressourcen') {
        if (b.id === 'solardach' && tile.type !== 'Siedlung') {
          return { valid: false, reason: 'Solardach benötigt Siedlungstyp' };
        }
        if (b.id === 'windkraft' && tile.type === 'Siedlung') {
          return { valid: false, reason: 'Sicherheitsabstand zu Siedlungen wahren' };
        }
        if (tile.type === 'Wasser') {
          return { valid: false, reason: 'Nicht im Wasser baubar' };
        }
      }

      if (b.category === 'Infrastruktur') {
        if (tile.type === 'Wasser') {
          return { valid: false, reason: 'Nicht im Wasser baubar' };
        }
      }

      // Tile has already another building
      if (tile.buildingId) {
        return { valid: false, reason: 'Feld bereits bebaut' };
      }

      return { valid: true };
    }

    if (activeRurtalbahnAction === 'erschliessen') {
      if (tile.unlocked) {
        return { valid: false, reason: 'Bereits erschlossen' };
      }
      // Must be near rail line (adjacent to hasRail)
      return { valid: true };
    }

    return { valid: false };
  };

  const getTileFillColor = (tile: Tile, isOriginal: boolean = false) => {
    const tileType = isOriginal ? tile.originalType : tile.type;
    const isReforested = isOriginal ? tile.originalReforested : tile.reforested;

    if (isReforested) {
      return 'url(#forestGrad)';
    }

    switch (tileType) {
      case 'Wasser':
        return 'url(#wasserGrad)';
      case 'Wiese':
        return 'url(#wieseGrad)';
      case 'Acker':
        return 'url(#ackerGrad)';
      case 'Gewerbe':
        return 'url(#gewerbeGrad)';
      case 'Siedlung':
        return 'url(#siedlungGrad)';
      default:
        return '#f1f5f9';
    }
  };

  const getBuildingLabel = (buildingId: string) => {
    const b = BUILDINGS.find(x => x.id === buildingId);
    return b ? b.name : buildingId;
  };

  // Standalone high-fidelity, detailed isometric vector illustrations for each building type
  const renderBuildingGraphics = (id: string, cx: number, cy: number, operating: boolean = true) => {
    switch (id) {
      case 'auwald':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            {/* Tree shadows */}
            <ellipse cx="-4" cy="5" rx="14" ry="7" fill="#020617" opacity="0.18" />
            <ellipse cx="6" cy="11" rx="10" ry="5" fill="#020617" opacity="0.18" />
            <ellipse cx="-10" cy="13" rx="8" ry="4" fill="#020617" opacity="0.18" />
            
            {/* Dense, layered organic foliage */}
            {/* Main Big Alder Tree */}
            <g transform="translate(-4, -14)">
              <rect x="-1.5" y="10" width="3" height="6" fill="#7c2d12" />
              {/* Layered leaf canopy (papercut card feel) */}
              <circle cx="0" cy="2" r="9.5" fill="#064e3b" />
              <circle cx="-1" cy="0" r="8.5" fill="#047857" />
              <circle cx="1.5" cy="-2.5" r="7" fill="#10b981" />
              <circle cx="-2.5" cy="-1.5" r="5" fill="#34d399" />
              <circle cx="3" cy="2" r="4.5" fill="#059669" />
            </g>
            
            {/* Secondary Willow Tree Right (hanging branches near river look) */}
            <g transform="translate(8, -6)">
              <rect x="-1" y="8" width="2" height="5" fill="#65350f" />
              <ellipse cx="0" cy="1.5" rx="8.2" ry="7.2" fill="#14532d" />
              <ellipse cx="1" cy="0.5" rx="7.2" ry="6.2" fill="#15803d" />
              {/* Drooping willow paths */}
              <path d="M -5,4 c 0,3 -2,6 -2,8" stroke="#16a34a" strokeWidth="1" fill="none" />
              <path d="M -1,5 c 0,4 -1,7 -1,10" stroke="#4ade80" strokeWidth="1.2" fill="none" />
              <path d="M 4,4 c 0,3 1,7 1,9" stroke="#15803d" strokeWidth="1" fill="none" />
            </g>
            
            {/* Small Undergrowth Birch Left */}
            <g transform="translate(-11, -3)">
              <rect x="-0.8" y="6" width="1.6" height="5" fill="#e2e8f0" />
              <circle cx="0" cy="1" r="5.2" fill="#166534" />
              <circle cx="-0.5" cy="-0.5" r="4.2" fill="#16a34a" />
              <circle cx="0.8" cy="0.4" r="3.2" fill="#4ade80" />
            </g>
            
            {/* Wild Reed & Red Poppy field dots on ground */}
            <path d="M -16,8 L -15,13 M -13,11 L -12,14 M 14,12 L 15,15" stroke="#047857" strokeWidth="1" />
            <circle cx="-12" cy="10" r="1.3" fill="#ef4444" />
            <circle cx="11" cy="14" r="1" fill="#3b82f6" />
            <circle cx="13" cy="9" r="1.2" fill="#f59e0b" />
          </g>
        );
      case 'totholz':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            {/* Soft shadows */}
            <ellipse cx="-4" cy="4" rx="13" ry="5.5" fill="#020617" opacity="0.15" />
            
            {/* Decaying detailed timber trunks */}
            <g transform="translate(-9, -6)">
              {/* Bottom Main Hollow Log */}
              <rect x="-1" y="4" width="17" height="4.8" rx="1.5" fill="#451a03" />
              <rect x="0" y="4.5" width="15" height="3.8" rx="1" fill="#78350f" />
              <ellipse cx="0" cy="6.4" rx="1" ry="1.9" fill="#1a0c02" /> {/* hollow center */}
              <path d="M 5,4.5 L 5,8.3 M 11,4.5 L 11,8.3" stroke="#451a03" strokeWidth="0.8" />
              
              {/* Stacked diagonal cracked log with bark markings */}
              <g transform="rotate(24, 7, 2)">
                <rect x="1" y="0.5" width="14" height="4.5" rx="1.5" fill="#451a03" />
                <rect x="2" y="1" width="12" height="3.5" rx="1" fill="#92400e" />
                <ellipse cx="14" cy="2.7" rx="0.8" ry="1.6" fill="#311102" />
                {/* Wood cracks details */}
                <line x1="5" y1="1" x2="8" y2="1" stroke="#451a03" strokeWidth="0.7" />
                <line x1="7" y1="4" x2="10" y2="4" stroke="#451a03" strokeWidth="0.7" />
              </g>
              
              {/* Organic colorful mushrooms (creme cap + red cap) */}
              <path d="M 3,4 Q 3,1 4,1 L 4.5,1 Q 5.5,1 5.5,4" fill="#f1f5f9" />
              <path d="M 2.2,1.5 c 0,-1.3 2.5,-1.3 2.5,0 Z" fill="#ef4444" /> {/* red cap mushroom */}
              
              <path d="M 12,4.2 Q 12,2.2 12.8,2.2 Q 13.6,2.2 13.6,4.2" fill="#fee2e2" />
              <path d="M 11.2,2.5 c 0,-1 2.2,-1 2.2,0 Z" fill="#b45309" /> {/* brown cap mushroom */}
              
              {/* High-fidelity glowing neon lichen spore spots (moss) */}
              <circle cx="7" cy="6" r="1.3" fill="#a3e635" />
              <circle cx="1.5" cy="5.5" r="0.9" fill="#84cc16" />
              <circle cx="10" cy="3.5" r="1.1" fill="#4ade80" />
            </g>
          </g>
        );
      case 'kiesbank':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            {/* Sand bank contour */}
            <path d="M -18,-5 C -8,-12 8,-9 18,-4 C 19,3 10,9 -5,8 C -17,7 -19,1 -18,-5 Z" fill="#fef08a" opacity="0.85" stroke="#fef08a" strokeWidth="1" />
            
            {/* Clusters of individual detailed shaded grey, cream and silver pebbles */}
            <ellipse cx="-1" cy="2" rx="3.5" ry="2" fill="#94a3b8" stroke="#475569" strokeWidth="0.6" />
            <ellipse cx="5" cy="-2" rx="2.8" ry="1.8" fill="#cbd5e1" stroke="#64748b" strokeWidth="0.5" />
            <ellipse cx="-6" cy="-1" rx="2.2" ry="1.5" fill="#64748b" stroke="#334155" strokeWidth="0.5" />
            <ellipse cx="3" cy="4" rx="2" ry="1.2" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="0.4" />
            
            {/* Little river weeds growing between gravel */}
            <path d="M -7,4 L -8,-1 M -13,2 L -14,-1 M 12,1 L 11,-2" stroke="#059669" strokeWidth="1" />
            
            {/* Elegant white water-current wash-line overlay */}
            <path d="M -22,1 Q -6,-7 14,-2" fill="none" stroke="#ffffff" strokeWidth="1.2" opacity="0.62" strokeLinecap="round" />
            <path d="M -15,7 Q -2,2 19,5" fill="none" stroke="#e0f2fe" strokeWidth="0.8" opacity="0.55" strokeLinecap="round" />
          </g>
        );
      case 'altarm':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            {/* Curving blue stream detour with natural bank */}
            <path d="M -26,-4 Q -10,13 8,-12 Q 18,4 26,-4" fill="none" stroke="#0891b2" strokeWidth="6.5" strokeLinecap="round" />
            <path d="M -26,-4 Q -10,13 8,-12 Q 18,4 26,-4" fill="none" stroke="#22d3ee" strokeWidth="3.5" strokeLinecap="round" />
            {/* Deep core water line */}
            <path d="M -24,-3.8 Q -10,12.2 8,-11.8 Q 18,3.8 24,-3.8" fill="none" stroke="#ffffff" strokeWidth="1.1" strokeLinecap="round" opacity="0.55" />
            
            {/* Wetlands riparian reeds along the channel edges */}
            <path d="M -12,6 L -13,0 M -8,6 L -7,1 M 2,1 L 3,-4 M 13,0 L 14,-4" stroke="#047857" strokeWidth="1" />
            <circle cx="-13" cy="0" r="0.75" fill="#78350f" /> {/* bulrush top */}
            <circle cx="3" cy="-4" r="0.75" fill="#78350f" />
            
            {/* Floating green waterlily pads */}
            <circle cx="-3" cy="-1.5" r="1.3" fill="#65a30d" />
            <circle cx="9" cy="0.5" r="1.5" fill="#22c55e" />
          </g>
        );
      case 'flutmulde':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            {/* Naturalized tiered swamp pool with shadows */}
            <ellipse cx="0" cy="1" rx="14" ry="8" fill="#14532d" opacity="0.4" />
            
            {/* Deep dark water layer */}
            <ellipse cx="0" cy="-0.5" rx="12.5" ry="7" fill="#0891b2" stroke="#047857" strokeWidth="1" />
            
            {/* Shallow clear turquoise center */}
            <ellipse cx="-1.5" cy="-1.2" rx="9" ry="5" fill="#22d3ee" fillOpacity="0.82" />
            
            {/* Riparian plant outlines */}
            <g transform="translate(-1, -1)">
              <line x1="-7" y1="3" x2="-8" y2="-3" stroke="#14532d" strokeWidth="1.2" />
              <line x1="-4" y1="4" x2="-4.5" y2="-1.5" stroke="#15803d" strokeWidth="1" />
              <line x1="6" y1="2" x2="6.5" y2="-4" stroke="#16a34a" strokeWidth="1.2" />
              <line x1="8.5" y1="3" x2="8" y2="-2" stroke="#14532d" strokeWidth="1.1" />
              
              {/* Bulrush brown cigar tip */}
              <rect x="5.7" y="-5.5" width="1.1" height="2" fill="#451a03" rx="0.5" />
            </g>
            
            {/* Small layered curving wooden arch footbridge over the wetlands pool */}
            <path d="M -8,-2 Q 0,-7 8,-2" fill="none" stroke="#78350f" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M -8,-2 Q 0,-7 8,-2" fill="none" stroke="#f59e0b" strokeWidth="1.3" strokeLinecap="round" />
            {/* Wooden railing supports */}
            <line x1="-5" y1="-3.5" x2="-5" y2="-0.8" stroke="#451a03" strokeWidth="0.8" />
            <line x1="0" y1="-5.2" x2="0" y2="-2.2" stroke="#451a03" strokeWidth="0.8" />
            <line x1="5" y1="-3.5" x2="5" y2="-0.8" stroke="#451a03" strokeWidth="0.8" />
          </g>
        );
      case 'sohlgleite':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            {/* Cascade channel base */}
            <ellipse cx="0" cy="1" rx="15" ry="8.2" fill="#0369a1" opacity="0.8" />
            
            {/* Stony row of modular circular grey structural barriers */}
            <g transform="translate(-13, -5)">
              {/* Boulder 1 Left */}
              <circle cx="4" cy="3.5" r="3.6" fill="#64748b" stroke="#475569" strokeWidth="0.9" />
              <circle cx="3" cy="2.5" r="1.5" fill="#cbd5e1" opacity="0.6" />
              
              {/* Boulder 2 Center */}
              <circle cx="12.5" cy="5.8" r="4.2" fill="#475569" stroke="#1e293b" strokeWidth="1" />
              <circle cx="11.2" cy="4.5" r="2" fill="#94a3b8" opacity="0.7" />
              
              {/* Boulder 3 Right */}
              <circle cx="21" cy="4.2" r="3.2" fill="#64748b" stroke="#475569" strokeWidth="0.9" />
            </g>
            
            {/* Whipping white-water cascade curves wrapped along boulders */}
            <path d="M -16,0 Q -4,6 8,1 T 17,2" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M -13,-3 Q -1,2 14,-1" fill="none" stroke="#00ffff" strokeWidth="1" opacity="0.55" strokeLinecap="round" />
            <path d="M -14,4 L -7,6" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="1.5 1" opacity="0.9" />
            <path d="M 6,5 L 12,6" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="1.5 1" opacity="0.9" />
          </g>
        );
      case 'retentionsbecken':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            {/* Giant structural concrete storage tank ring */}
            <ellipse cx="0" cy="4" rx="14.5" ry="9" fill="#1e293b" opacity="0.32" />
            
            {/* Outer concrete ring */}
            <ellipse cx="0" cy="0.5" rx="13.2" ry="7.5" fill="#475569" stroke="#334155" strokeWidth="1.5" />
            {/* Shiny steel safety gangway rails */}
            <ellipse cx="0" cy="-0.5" rx="12" ry="6.8" fill="none" stroke="#94a3b8" strokeWidth="0.8" />
            
            {/* Inner reservoir water */}
            <ellipse cx="0" cy="0.5" rx="10.8" ry="6" fill="#0284c7" />
            {/* Depth rings in water */}
            <ellipse cx="0.5" cy="1.2" rx="7.2" ry="4" fill="#075985" />
            <ellipse cx="1" cy="1.8" rx="4.2" ry="2.2" fill="#0c4a6e" />
            
            {/* Control valve platform */}
            <rect x="-10" y="-3.5" width="4" height="4.5" fill="#cbd5e1" stroke="#334155" strokeWidth="0.7" />
            <line x1="-8" y1="-3.5" x2="-8" y2="-0.5" stroke="#ea580c" strokeWidth="1" />
          </g>
        );
      case 'fischpass':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            {/* Shadow foundation */}
            <ellipse cx="0" cy="4.2" rx="14" ry="8" fill="#1e293b" opacity="0.25" />
            
            {/* Stepped rectangular concrete basin walls */}
            <g transform="translate(-13, -7)">
              <rect x="0" y="0" width="26" height="15" rx="1.5" fill="#94a3b8" stroke="#475569" strokeWidth="1.2" />
              
              {/* Inner pools filling water */}
              <rect x="2" y="2" width="22" height="11" fill="#0891b2" />
              
              {/* Stepped Concrete dividers baffle grid */}
              <line x1="2" y1="5.5" x2="16" y2="5.5" stroke="#475569" strokeWidth="1.5" />
              <line x1="10" y1="9.5" x2="24" y2="9.5" stroke="#475569" strokeWidth="1.5" />
              
              {/* Flow arrows paths inside pass */}
              <path d="M 4,3 M 3,3.5 L 21,3.5 L 21,7.5 L 5,7.5 L 5,11.5 L 23,11.5" fill="none" stroke="#22d3ee" strokeWidth="1.5" strokeLinecap="round" />
              
              {/* Water waves eddies */}
              <circle cx="5" cy="4" r="1.1" fill="#ffffff" opacity="0.8" />
              <circle cx="21" cy="8" r="1.1" fill="#ffffff" opacity="0.8" />
              <circle cx="6" cy="12" r="1.1" fill="#ffffff" opacity="0.8" />
            </g>
            
            {/* Shiny silver fish jumping up in dynamic arches */}
            <g transform="translate(-3, -11)">
              {/* Fish path 1 */}
              <path d="M -5,11 A 5,5 0 0,1 3,6" fill="none" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" />
              <polyline points="2.5,4.8 3.5,6.2 1.2,7.2" fill="#cbd5e1" stroke="#cbd5e1" strokeWidth="0.5" />
              <circle cx="-1" cy="7" r="1" fill="#0ea5e9" className="animate-ping" />
              
              {/* Fish path 2 */}
              <g transform="translate(7, 3) scale(-1, 1)">
                <path d="M -5,11 A 5,5 0 0,1 3,6" fill="none" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" />
                <polyline points="2.5,4.8 3.5,6.2 1.2,7.2" fill="#94a3b8" />
              </g>
            </g>
          </g>
        );
      case 'klaerwerk':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            {/* Foundation shadow */}
            <ellipse cx="0" cy="5" rx="18" ry="9" fill="#020617" opacity="0.28" />
            
            <g transform="translate(-16, -15)">
              {/* Core administrative filter warehouse */}
              <rect x="18" y="10" width="13.2" height="11.2" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
              <polygon points="17,10 24.6,5 32.2,10" fill="#334155" />
              {/* Glass portal */}
              <rect x="22.5" y="15" width="4.5" height="6.2" fill="#93c5fd" stroke="#475569" strokeWidth="0.6" />
              
              {/* Primary clarification tank */}
              <circle cx="10" cy="16" r="8.2" fill="#94a3b8" stroke="#475569" strokeWidth="1" />
              <circle cx="10" cy="16" r="6.6" fill="#0ea5e9" />
              <circle cx="10" cy="16" r="4" fill="#0284c7" />
              {/* Clarification rotating scraper bridge */}
              <line x1="10" y1="16" x2="16.5" y2="12.2" stroke="#475569" strokeWidth="1.2" />
              <circle cx="16.5" cy="12.2" r="0.8" fill="#ea580c" />
              
              {/* Connector Pipeline */}
              <path d="M 18,17 C 16,17 14,19 14,19" fill="none" stroke="#334155" strokeWidth="1.5" />
              
              {/* Fresh filtered water release outlet spill */}
              <ellipse cx="10" cy="22" rx="3.5" ry="1.8" fill="#a5f3fc" opacity="0.8" />
              <path d="M 10,21 L 10,24" stroke="#22d3ee" strokeWidth="1.2" />
            </g>
          </g>
        );
      case 'amphibien_teich':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            {/* Curved organic biotope pond */}
            <path d="M -13,-4 C -4,-11 9,-8 13,-3 C 14,3 4,9.5 -3,8.5 C -11,7.5 -14,1 -13,-4 Z" fill="#0284c7" stroke="#0ea5e9" strokeWidth="1.5" />
            
            {/* Shaded pond core */}
            <path d="M -10,-2 C -3,-8 7,-6 10,-2 C 10,2 2,7.5 -3,6.5 C -9,5.5 -11,2 -10,-2 Z" fill="#0c4a6e" />
            
            {/* Water grass reeds */}
            <path d="M -12,4 L -13,-1 M -10,6 L -11,2 M 8,5 L 9,0" stroke="#15803d" strokeWidth="1.1" />
            
            {/* Broad flat green lily pads */}
            <ellipse cx="-4" cy="-2" rx="2" ry="1.3" fill="#22c55e" stroke="#166534" strokeWidth="0.5" />
            <path d="M -2.2,-2 L -4,-2" stroke="#166534" strokeWidth="0.5" /> {/* cutout segment */}
            
            <ellipse cx="4" cy="1" rx="2.5" ry="1.6" fill="#16a34a" stroke="#14532d" strokeWidth="0.5" />
            <path d="M 6.4,1 L 4.1,1" stroke="#14532d" strokeWidth="0.5" />
            
            {/* Blooming bright pink lotus blossom details */}
            <g transform="translate(4, -1)">
              <circle cx="0" cy="0" r="1.3" fill="#f472b6" />
              <circle cx="-1" cy="-1" r="0.8" fill="#ec4899" />
              <circle cx="1" cy="-1" r="0.8" fill="#ec4899" />
              <circle cx="0" cy="1.2" r="0.9" fill="#f43f5e" />
              <circle cx="0" cy="0" r="0.5" fill="#fef08a" /> {/* core */}
            </g>
          </g>
        );
      case 'vogelschutzhecke':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            {/* Organic clump shrub shadow */}
            <ellipse cx="0" cy="5.5" rx="14.2" ry="7" fill="#020617" opacity="0.18" />
            
            {/* Dense interlocking forest bushes */}
            <g transform="translate(-11, -11)">
              {/* Sphere 1 Bottom Left */}
              <circle cx="6" cy="11.5" r="5.6" fill="#15803d" />
              {/* Sphere 2 Top Center */}
              <circle cx="11" cy="5.8" r="6.5" fill="#14532d" />
              {/* Sphere 3 Bottom Right */}
              <circle cx="16.5" cy="11.8" r="5.2" fill="#16a34a" />
              {/* Sphere 4 Cover Top Right */}
              <circle cx="17.2" cy="7" r="4.6" fill="#34d399" opacity="0.92" />
              
              {/* Delicate white wooden nesting birdhouses hanging */}
              <g transform="translate(11, 4.2)">
                <rect x="-1" y="2" width="2" height="4.5" fill="#5c2e0b" /> {/* pole */}
                <rect x="-2.2" y="-1.5" width="4.4" height="4" fill="#fcfaf2" stroke="#451a03" strokeWidth="0.6" />
                <polygon points="-3,-1.5 0,-4.1 3,-1.5" fill="#ef4444" stroke="#451a03" strokeWidth="0.6" />
                <circle cx="0" cy="0.8" r="0.8" fill="#1e293b" /> {/* entrance hole */}
              </g>
              
              {/* Tiny bright red/orange winterberry specks */}
              <circle cx="3.8" cy="10" r="0.9" fill="#ef4444" />
              <circle cx="7" cy="12.5" r="0.9" fill="#f97316" />
              <circle cx="15" cy="13.2" r="1" fill="#ef4444" />
              <circle cx="17.8" cy="9.8" r="0.8" fill="#f97316" />
              <circle cx="10" cy="8.2" r="1.1" fill="#ef4444" />
            </g>
          </g>
        );
      case 'biberstation':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            {/* Shadow overlay */}
            <ellipse cx="-4" cy="5.2" rx="16" ry="8" fill="#020617" opacity="0.22" />
            
            {/* Beaver observation timber ranger cabin */}
            <g transform="translate(-16, -14)">
              <rect x="0" y="8" width="13" height="10" fill="#78350f" stroke="#451a03" strokeWidth="1" />
              {/* Windows */}
              <rect x="2.5" y="11" width="3" height="3.5" fill="#ef4444" stroke="#451a03" strokeWidth="0.6" opacity="0.25" />
              <rect x="2.5" y="11" width="3" height="3.5" fill="#93c5fd" opacity="0.8" />
              <line x1="4" y1="11" x2="4" y2="14.5" stroke="#451a03" strokeWidth="0.5" />
              
              {/* Tilted cabin roof */}
              <polygon points="-1.5,8 6.5,1.5 14.5,8" fill="#a16207" stroke="#451a03" strokeWidth="0.9" />
              
              {/* Wooden pier deck */}
              <rect x="11.5" y="13.5" width="5.5" height="3.2" fill="#d97706" opacity="0.8" />
              <line x1="13.2" y1="13.5" x2="13.2" y2="16.7" stroke="#78350f" strokeWidth="0.5" />
              <line x1="15" y1="13.5" x2="15" y2="16.7" stroke="#78350f" strokeWidth="0.5" />
            </g>
            
            {/* Organic dome beaver lodge built of crossed dark twigs in dynamic water */}
            <g transform="translate(6, -4)">
              <ellipse cx="4" cy="6" rx="9" ry="6" fill="#312e81" opacity="0.22" />
              <ellipse cx="4" cy="4" rx="7.5" ry="5" fill="#78350f" stroke="#451a03" strokeWidth="0.9" />
              {/* Stacked twig paths */}
              <line x1="-1" y1="2" x2="8" y2="6.6" stroke="#451a03" strokeWidth="1.3" />
              <line x1="8" y1="2.2" x2="-1" y2="6.2" stroke="#451a03" strokeWidth="1.3" />
              <line x1="3.5" y1="0.5" x2="3.5" y2="7.5" stroke="#451a03" strokeWidth="1.3" />
              
              {/* Water current circle */}
              <path d="M -5,6 Q 3,10 12,6" fill="none" stroke="#22d3ee" strokeWidth="0.8" opacity="0.65" />
            </g>
          </g>
        );
      case 'lachsstation':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            {/* Station base shadow */}
            <ellipse cx="0" cy="5" rx="17.2" ry="8.8" fill="#020617" opacity="0.25" />
            
            <g transform="translate(-16, -15)">
              {/* Cedar-wood spawning facility house */}
              <rect x="1" y="8" width="13" height="11.5" fill="#b45309" stroke="#7c2d12" strokeWidth="1" />
              {/* Dark shingle roof */}
              <polygon points="-1,8 7.5,1.8 16,8" fill="#450a0a" stroke="#7c2d12" strokeWidth="0.9" />
              {/* Fish crest print on walls */}
              <path d="M 6.5,14 C 8,13 8.5,14 10,13" stroke="#f1f5f9" strokeWidth="0.5" fill="none" />
              
              {/* Concrete outdoor oxygenated fish holding breeding basin */}
              <rect x="15.5" y="10" width="14" height="9" fill="#64748b" stroke="#334155" strokeWidth="0.8" />
              <rect x="16.7" y="11" width="11.6" height="7.2" fill="#0284c7" />
              <ellipse cx="22.5" cy="14.6" rx="5.6" ry="3.2" fill="#0ea5e9" opacity="0.8" />
              
              {/* Bubbling aerator hose detail */}
              <line x1="14" y1="15" x2="16.7" y2="15" stroke="#cbd5e1" strokeWidth="1.5" />
              <circle cx="21" cy="13" r="0.75" fill="#ffffff" />
              <circle cx="24" cy="15" r="0.75" fill="#ffffff" opacity="0.8" />
            </g>
          </g>
        );
      case 'solardach':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            {/* Silicon active panel mounted on roof angle */}
            <g transform="translate(-12, -18)">
              {/* Slanted glass solar array panel */}
              <polygon points="0,5 15,1 21,11 6,15" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.1" />
              
              {/* Silicon matrix grid lines */}
              <line x1="7.5" y1="3" x2="13.5" y2="13" stroke="#3b82f6" strokeWidth="0.8" />
              <line x1="3" y1="7" x2="18.2" y2="3" stroke="#3b82f6" strokeWidth="0.8" />
              
              {/* Support bars */}
              <line x1="4" y1="13.5" x2="4" y2="19.5" stroke="#64748b" strokeWidth="1" />
              <line x1="16" y1="11.5" x2="16" y2="17.5" stroke="#64748b" strokeWidth="1" />
              
              {/* Sparkle reflection */}
              <polygon points="8,5 12,4 10,7" fill="#ffffff" opacity="0.6" />
            </g>
          </g>
        );
      case 'solarpark':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            {/* Shaded land panels shadow */}
            <ellipse cx="0" cy="4.2" rx="15" ry="7.5" fill="#020617" opacity="0.21" />
            
            {/* Array of angled tracking solar panels */}
            <g transform="translate(-15, -12)">
              {/* Panel Grid Left */}
              <polygon points="1,5.2 10.5,1.2 13.5,6.5 4,10.5" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="0.9" />
              <line x1="6.8" y1="8.5" x2="6.8" y2="14.5" stroke="#475569" strokeWidth="1.2" />
              
              {/* Panel Grid Right */}
              <polygon points="14,5.2 23.5,1.2 26.5,6.5 17,10.5" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="0.9" />
              <line x1="19.8" y1="8.5" x2="19.8" y2="14.5" stroke="#475569" strokeWidth="1.2" />
              
              {/* High voltage tracking cables */}
              <path d="M 6.8,11.5 Q 13.3,13.5 19.8,11.5" fill="none" stroke="#dc2626" strokeWidth="0.6" />
            </g>
          </g>
        );
      case 'kompost':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            <ellipse cx="0" cy="4.5" rx="14" ry="7.2" fill="#020617" opacity="0.18" />
            
            {/* Twin wooden organic processing compartments */}
            <g transform="translate(-14, -10)">
              {/* Container Left */}
              <rect x="0" y="3" width="11" height="10" fill="#78350f" stroke="#451a03" strokeWidth="1" />
              {/* Silt soil inside */}
              <polygon points="1,3 10,3 ... " fill="#1e1105" />
              <ellipse cx="5.5" cy="4" rx="4" ry="1.5" fill="#451a03" />
              
              {/* Container Right */}
              <rect x="14" y="3" width="11" height="10" fill="#78350f" stroke="#451a03" strokeWidth="1" />
              <ellipse cx="19.5" cy="4" rx="4" ry="1.5" fill="#78350f" />
              
              {/* Slabs lines */}
              <line x1="3" y1="3" x2="3" y2="13" stroke="#451a03" strokeWidth="0.7" />
              <line x1="8" y1="3" x2="8" y2="13" stroke="#451a03" strokeWidth="0.7" />
              <line x1="17" y1="3" x2="17" y2="13" stroke="#451a03" strokeWidth="0.7" />
              <line x1="22" y1="3" x2="22" y2="13" stroke="#451a03" strokeWidth="0.7" />
              
              {/* Active green sprout leaves growing out */}
              <path d="M 5,1 Q 5.5,-1 7.2,0.8" fill="none" stroke="#84cc16" strokeWidth="1" />
              <path d="M 19,1 Q 19.5,-1 21.2,0.8" fill="none" stroke="#84cc16" strokeWidth="1" />
            </g>
          </g>
        );
      case 'windkraft':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            {/* Angled sleek projection shadow of tower */}
            <polygon points="-2.5,4 4.5,4 18,-11 11,-11" fill="#020617" opacity="0.18" />
            
            {/* Elegant aerodynamic wind turbine tower */}
            <g transform="translate(0, -29)">
              {/* Tapered conical mast */}
              <polygon points="-1.5,33 1.5,33 0.6,-0.5 -0.6,-0.5" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="0.8" />
              
              {/* Rotor housing cabin */}
              <rect x="-1.8" y="-2" width="3.6" height="4" rx="1.2" fill="#f8fafc" stroke="#475569" strokeWidth="0.9" />
              {/* Red aviation safety warning print on cabin back */}
              <rect x="-1" y="-1.5" width="2" height="1" fill="#ef4444" />
              
              {/* Metallic center hub */}
              <circle cx="0.2" cy="0" r="1.8" fill="#cbd5e1" stroke="#475569" strokeWidth="1" />
              
              {/* Rotating-looking three massive safety-marked blades */}
              {/* Blade 1: Vertically pointing */}
              <g transform="rotate(0)">
                <polygon points="0.2,-1.2 -1,-23 1,-23" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.6" />
                <path d="M -0.8,-18 L 0.8,-18 M -1,-21 L 1,-21" stroke="#ef4444" strokeWidth="2" /> {/* aviation red tip stripes */}
              </g>
              
              {/* Blade 2: Angled right down */}
              <g transform="rotate(120)">
                <polygon points="0.2,-1.2 -1,-23 1,-23" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.6" />
                <path d="M -0.8,-18 L 0.8,-18 M -1,-21 L 1,-21" stroke="#ef4444" strokeWidth="2" />
              </g>
              
              {/* Blade 3: Angled left down */}
              <g transform="rotate(240)">
                <polygon points="0.2,-1.2 -1,-23 1,-23" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.6" />
                <path d="M -0.8,-18 L 0.8,-18 M -1,-21 L 1,-21" stroke="#ef4444" strokeWidth="2" />
              </g>
            </g>
          </g>
        );
      case 'oekozentrale':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            {/* Shadow */}
            <ellipse cx="0" cy="5.8" rx="16.5" ry="8.8" fill="#020617" opacity="0.3" />
            
            <g transform="translate(-15, -15)">
              {/* Timber organic central cabins */}
              <rect x="1" y="9" width="21" height="11.5" fill="#854d0e" stroke="#451a03" strokeWidth="1.2" />
              
              {/* Glowing thermal glass window panes */}
              <rect x="4.5" y="13.2" width="4.2" height="4.2" rx="0.5" fill="#fef08a" stroke="#451a03" strokeWidth="0.7" />
              <line x1="6.6" y1="13.2" x2="6.6" y2="17.4" stroke="#451a03" strokeWidth="0.5" />
              <line x1="4.5" y1="15.3" x2="8.7" y2="15.3" stroke="#451a03" strokeWidth="0.5" />
              
              {/* Glass Door */}
              <rect x="12.5" y="12" width="5.1" height="8.5" fill="#93c5fd" stroke="#451a03" strokeWidth="0.8" />
              
              {/* Highly realistic turf green roof swollen layer (overgrown with wildflowers) */}
              <polygon points="-2,9 11.5,1 25,9" fill="#14532d" stroke="#0f172a" strokeWidth="1.2" />
              <polygon points="-1,8 11.5,2.2 24,8" fill="#166534" />
              
              {/* Small colorful flower dots on roof */}
              <circle cx="5" cy="5" r="0.9" fill="#f43f5e" />
              <circle cx="17.5" cy="6" r="0.8" fill="#f59e0b" />
              <circle cx="11.2" cy="4" r="1.1" fill="#ec4899" />
              <circle cx="8" cy="7.2" r="0.8" fill="#3b82f6" />
              
              {/* Log chimney carrying soft smoke hoops */}
              <rect x="18" y="3.5" width="2.5" height="4.5" fill="#78350f" stroke="#451a03" strokeWidth="0.8" />
              <path d="M 19,1 C 18,-2 17,-3 15,-4 M 19.5,0.2 C 18.2,-1.2 18.2,-2.2 16.5,-3" fill="none" stroke="#cbd5e1" strokeWidth="0.8" opacity="0.6" />
              
              {/* Wood terrace picnic bench */}
              <rect x="23" y="15" width="5.5" height="3" fill="#78350f" stroke="#451a03" strokeWidth="0.6" />
              <line x1="23" y1="18" x2="28.5" y2="18" stroke="#451a03" strokeWidth="0.5" />
            </g>
          </g>
        );
      case 'radweg':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            {/* Asphalt split winding trail */}
            <path d="M -26,-2 C -10,-10 10,8 26,-2" fill="none" stroke="#475569" strokeWidth="4.2" strokeLinecap="round" />
            {/* Smooth cycling border safety lines */}
            <path d="M -26,-2 C -10,-10 10,8 26,-2" fill="none" stroke="#ffffff" strokeWidth="0.8" strokeDasharray="3 2" strokeLinecap="round" opacity="0.78" />
            
            {/* White bicycle icon decal on path */}
            <g transform="translate(-1, -3)" opacity="0.8">
              <circle cx="-1.8" cy="0.5" r="1" fill="none" stroke="#ffffff" strokeWidth="0.25" />
              <circle cx="1.8" cy="0.5" r="1" fill="none" stroke="#ffffff" strokeWidth="0.25" />
              <line x1="-1.8" y1="0.5" x2="0" y2="-0.8" stroke="#ffffff" strokeWidth="0.25" />
              <line x1="1.8" y1="0.5" x2="0.6" y2="-0.8" stroke="#ffffff" strokeWidth="0.25" />
            </g>
          </g>
        );
      case 'parkplatz':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            <ellipse cx="0" cy="4.2" rx="16" ry="8.8" fill="#1e293b" opacity="0.24" />
            
            {/* Paved stone gravel texture grid */}
            <g transform="translate(-15, -8)">
              <rect x="0" y="0" width="30" height="15.8" rx="2.5" fill="#94a3b8" stroke="#64748b" strokeWidth="1.2" />
              
              {/* White parking bay divider demarcations */}
              <line x1="5.6" y1="1.5" x2="5.6" y2="14" stroke="#ffffff" strokeWidth="0.8" strokeDasharray="1.5 1.5" opacity="0.8" />
              <line x1="11.2" y1="1.5" x2="11.2" y2="14" stroke="#ffffff" strokeWidth="0.8" strokeDasharray="1.5 1.5" opacity="0.8" />
              <line x1="18.8" y1="1.5" x2="18.8" y2="14" stroke="#ffffff" strokeWidth="0.8" strokeDasharray="1.5 1.5" opacity="0.8" />
              <line x1="24.4" y1="1.5" x2="24.4" y2="14" stroke="#ffffff" strokeWidth="0.8" strokeDasharray="1.5 1.5" opacity="0.8" />
              
              {/* Cute tiny scale wooden/plastic parked cars! (Adds immense detail and realism!) */}
              {/* Car 1: Magenta little compact car */}
              <g transform="translate(7.2, 5.2)">
                <rect x="-2" y="-1" width="4" height="2.2" rx="0.8" fill="#ec4899" stroke="#be123c" strokeWidth="0.4" />
                <rect x="-1" y="-0.5" width="2" height="1.2" rx="0.3" fill="#93c5fd" /> {/* windshield */}
              </g>
              
              {/* Car 2: Emerald green beetle car */}
              <g transform="translate(20.8, 8.2) rotate(10)">
                <rect x="-2.2" y="-1.2" width="4.4" height="2.4" rx="1" fill="#10b981" stroke="#047857" strokeWidth="0.4" />
                <rect x="-0.8" y="-0.6" width="2.4" height="1.2" rx="0.3" fill="#ffffff" opacity="0.9" />
              </g>
            </g>
          </g>
        );
      case 'infotafel':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            {/* Small post base shadows */}
            <ellipse cx="0" cy="5" rx="5" ry="2" fill="#020617" opacity="0.18" />
            
            {/* Wooden posts holding board */}
            <g transform="translate(-4, -14)">
              <rect x="2.5" y="8.5" width="0.9" height="9.5" fill="#5c2e0b" />
              <rect x="6.5" y="8.5" width="0.9" height="9.5" fill="#78350f" />
              
              {/* Top chart board */}
              <rect x="0" y="0" width="10" height="9" rx="1.5" fill="#fcfaf2" stroke="#5c2e0b" strokeWidth="0.8" />
              {/* Mini graphics on chart */}
              <path d="M 1.5,4.5 C 3,2.5 5,6 8,4.5" fill="none" stroke="#22d3ee" strokeWidth="0.8" />
              <circle cx="5" cy="2.5" r="0.75" fill="#22c55e" />
              <text x="5" cy="8" textAnchor="middle" className="fill-[#1A4B6E] font-sans text-[4.2px] font-black">RUR INFO</text>
            </g>
          </g>
        );
      case 'rastplatz':
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            {/* Canopy shadow */}
            <ellipse cx="12" cy="7" rx="11" ry="5.5" fill="#020617" opacity="0.18" />
            
            {/* Picnic table 1 */}
            <g transform="translate(-13, -2)">
              <rect x="0" y="3" width="9" height="2.5" fill="#92400e" stroke="#451a03" strokeWidth="0.8" />
              <line x1="1" y1="5.5" x2="1" y2="7.5" stroke="#451a03" strokeWidth="0.8" />
              <line x1="8" y1="5.5" x2="8" y2="7.5" stroke="#451a03" strokeWidth="0.8" />
              {/* bench left & right */}
              <line x1="-1.5" y1="4.8" x2="10.5" y2="4.8" stroke="#5c2e0b" strokeWidth="1.2" />
            </g>
            
            {/* Round bonfire brick ring pit */}
            <g transform="translate(-2, 5.2)">
              <circle cx="0" cy="0" r="2.8" fill="#475569" stroke="#1e293b" strokeWidth="0.8" />
              <circle cx="0" cy="0" r="1.6" fill="#f97316" className="animate-pulse" /> {/* embers */}
              <circle cx="0.3" cy="-0.3" r="0.8" fill="#f59e0b" />
            </g>
            
            {/* Giant majestic overhanging oak tree with swing/nature details */}
            <g transform="translate(11, -17)">
              <rect x="-1" y="11" width="2" height="7" fill="#5c2e0b" />
              {/* Large leaf layers */}
              <circle cx="0" cy="4" r="9" fill="#14532d" />
              <circle cx="-1.5" cy="2.5" r="7.5" fill="#15803d" />
              <circle cx="1.8" cy="1" r="6.5" fill="#16a34a" />
              <circle cx="-1.2" cy="-0.4" r="5" fill="#34d399" opacity="0.9" />
            </g>
          </g>
        );
      case 'schoellershammer':
        const factoryColor = operating ? "#991b1b" : "#475569"; // dull grey closed factory look!
        const waterReleaseFill = operating ? "#64748b" : "#22d3ee"; // purified water!
        
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            {/* Grand physical shadow */}
            <ellipse cx="0" cy="7" rx="22" ry="11" fill="#020617" opacity="0.38" />
            
            <g transform="translate(-23, -22)">
              {/* Main factory block */}
              <rect x="2" y="11" width="28" height="19.2" fill={factoryColor} stroke="#1e1b4b" strokeWidth="1.2" />
              
              {/* Windows grid lines */}
              <rect x="6" y="15" width="4.5" height="5.5" fill="#93c5fd" stroke="#1e1b4b" strokeWidth="0.8" />
              <line x1="8.2" y1="15" x2="8.2" y2="20.5" stroke="#1e1b4b" strokeWidth="0.5" />
              <line x1="6" y1="17.7" x2="10.5" y2="17.7" stroke="#1e1b4b" strokeWidth="0.5" />
              
              <rect x="14" y="15" width="4.5" height="5.5" fill="#93c5fd" stroke="#1e1b4b" strokeWidth="0.8" />
              <line x1="16.2" y1="15" x2="16.2" y2="20.5" stroke="#1e1b4b" strokeWidth="0.5" />
              <line x1="14" y1="17.7" x2="18.5" y2="17.7" stroke="#1e1b4b" strokeWidth="0.5" />
              
              {/* Big industrial folding gate */}
              <rect x="21.5" y="21" width="6.5" height="9.2" fill="#334155" stroke="#1e1b4b" strokeWidth="0.8" />
              <line x1="24.8" y1="21" x2="24.8" y2="30.2" stroke="#1e1b4b" strokeWidth="0.5" />
              
              {/* Multi-tier sawtooth physical industrial roofing */}
              <polygon points="1.2,11 6.5,5.5 11.5,11 16.5,5.5 21.5,11 26.5,5.5 31.2,11" fill="#334155" stroke="#0f172a" strokeWidth="1.2" />
              
              {/* Massive red brick chimney stack */}
              <g transform="translate(26, -1)">
                <rect x="0" y="0" width="4.5" height="15.2" fill={operating ? "#92400e" : "#57534e"} stroke="#0f172a" strokeWidth="1" />
                <rect x="-0.8" y="0" width="6.1" height="1.8" fill="#0f172a" />
                
                {/* Dynamically active billowing steam plumes */}
                {operating && (
                  <g className="animate-pulse">
                    <circle cx="2.2" cy="-4.5" r="4.2" fill="#f1f5f9" opacity="0.68" />
                    <circle cx="4.5" cy="-9.2" r="6.2" fill="#e2e8f0" opacity="0.48" />
                    <circle cx="7.2" cy="-14.5" r="8.2" fill="#ffffff" opacity="0.28" />
                  </g>
                )}
              </g>
              
              {/* Wastewater pipeline outlet leading to riverbed */}
              <path d="M -2,26 L 4,26" stroke="#475569" strokeWidth="2.5" />
              <ellipse cx="-2.5" cy="26" rx="2" ry="1.2" fill={waterReleaseFill} opacity="0.86" />
              
              {/* Industrial warning emblem on wall (or clean solar cell block if transformed!) */}
              {!operating ? (
                <rect x="6" y="24" width="10" height="3.8" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="0.6"/>
              ) : (
                <text x="11" y="28" fill="#fbbf24" fontStyle="bold" fontSize="6px" fontFamily="sans-serif">▲ W1</text>
              )}
            </g>
          </g>
        );
      default:
        return (
          <g transform={`translate(${cx}, ${cy})`} className="pointer-events-none">
            <circle cx="0" cy="0" r="10.8" className="fill-white stroke-emerald-600 stroke-2 shadow" />
            <circle cx="0" cy="0" r="7.6" className="fill-emerald-100" />
            <text x="0" y="2.5" textAnchor="middle" className="fill-emerald-800 font-sans text-[8.2px] font-black uppercase">
              {id.slice(0, 2)}
            </text>
          </g>
        );
    }
  };

  // Build points for drawing standard isometric diamond (2:1 aspect ratio)
  const getHexPointsString = (cx: number, cy: number) => {
    const w = hexWidth / 2;
    const h = hexHeight / 2;
    return [
      `${cx},${cy - h}`,       // Top
      `${cx + w},${cy}`,       // Right
      `${cx},${cy + h}`,       // Bottom
      `${cx - w},${cy}`        // Left
    ].join(' ');
  };

  // Helper for drawing concentric nested / scaled layers for physical paper-cut art effect
  const getScaledHexPointsString = (cx: number, cy: number, scale: number) => {
    const w = (hexWidth / 2) * scale;
    const h = (hexHeight / 2) * scale;
    return [
      `${cx},${cy - h}`,       // Top
      `${cx + w},${cy}`,       // Right
      `${cx},${cy + h}`,       // Bottom
      `${cx - w},${cy}`        // Left
    ].join(' ');
  };

  // Unique facet colors for raw low-poly 3D geometric facets
  const getFacetColors = (type: string, isReforested: boolean): string[] => {
    if (isReforested) {
      // Lush multi-layered eco greenhouse greens
      return ['#065f46', '#047857', '#10b981', '#064e3b', '#022c22', '#059669'];
    }
    switch (type) {
      case 'Wasser':
        // Vivid nested paper water layers - aligned with the image's cyan/teal low-poly facets
        return ['#22d3ee', '#0ea5e9', '#a5f3fc', '#0e7490', '#155e75', '#0891b2'];
      case 'Wiese':
        // Fresh restored eco pasture greens
        return ['#16a34a', '#22c55e', '#4ade80', '#14532d', '#15803d', '#166534'];
      case 'Acker':
        // Cardstock degraded / farm earth brown facets
        return ['#854d0e', '#a16207', '#b45309', '#451a03', '#78350f', '#92400e'];
      case 'Gewerbe':
        // Dull wood base / paper factory frames
        return ['#78350f', '#8b5a2b', '#a16207', '#451a03', '#5c4033', '#92400e'];
      case 'Siedlung':
        // Light cream pink papercut bases
        return ['#fda4af', '#fecdd3', '#ffe4e6', '#be123c', '#e11d48', '#f43f5e'];
      default:
        // Degraded greyish brown cardboard base
        return ['#78716c', '#8c8581', '#a8a29e', '#44403c', '#292524', '#57534e'];
    }
  };

  return (
    <div id="game-map-container" className="relative w-full h-full min-h-[500px] md:h-full bg-transparent border-0 rounded-none overflow-hidden flex flex-col justify-center items-center">
      
      {/* Background Interactive Map Overlay */}
      <div className="absolute inset-0 z-0 select-none pointer-events-none opacity-40 hex-grid"></div>
      
      {/* Dynamic Simulation Map Header */}
      <div className="absolute top-4 left-6 z-20 flex items-center gap-3">
        <div className="bg-emerald-50 border border-emerald-100/80 backdrop-blur-md px-3.5 py-1.5 rounded-xl flex items-center gap-2 shadow-sm">
          <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping"></span>
          <span className="font-label-caps text-[10px] text-emerald-800 font-bold tracking-widest uppercase">GIS ECO RADAR</span>
        </div>
        
        {/* Before After Toggle Button */}
        <button 
          id="toggle-compare-mode"
          onClick={() => setCompareMode(!compareMode)}
          className={`px-3 py-1.5 rounded-xl border font-label-caps text-[11px] font-bold transition-all shadow-sm cursor-pointer ${
            compareMode 
              ? 'bg-emerald-600 text-white border-emerald-600' 
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          {compareMode ? '⚡ VERGLEICH AKTIV' : '👀 VORHER / NACHHER'}
        </button>

        {/* Reset Pan button */}
        {(pan.x !== -300 || pan.y !== -450) && (
          <button 
            id="reset-map-pan"
            onClick={() => setPan({ x: -300, y: -450 })}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-label-caps text-[11px] font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer animate-in fade-in zoom-in duration-200"
            title="Karte zentrieren"
          >
            <Compass className="w-3.5 h-3.5 text-slate-500" />
            ZENTRIEREN
          </button>
        )}
      </div>

      {/* Season Label */}
      <div className="absolute top-4 right-6 z-20 bg-white/90 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-slate-200/50 shadow-sm flex items-center gap-2">
        <span className="material-symbols-outlined text-emerald-600 text-[14px]">calendar_month</span>
        <span className="font-label-caps text-[11px] font-bold text-slate-800 uppercase">{monthName}</span>
      </div>

      {/* Dual Screen Slider Mode */}
      {compareMode && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[90%] bg-white border border-slate-200 p-3 rounded-2xl shadow-lg flex flex-col gap-1.5 select-none text-xs">
          <div className="flex justify-between font-label-caps text-[10px] text-slate-500 font-bold">
            <span className="text-amber-700">STARTZUSTAND (MONAT 1)</span>
            <span className="text-emerald-700">AKTUELLER RENATURIERUNGSGRAD</span>
          </div>
          <div className="relative w-full h-8 flex items-center">
            <input 
              id="compare-slider-input"
              type="range" 
              min="0" 
              max="1" 
              step="0.01" 
              value={sliderPosition} 
              onChange={(e) => setSliderPosition(parseFloat(e.target.value))}
              onMouseDown={() => setIsSliderActive(true)}
              onMouseUp={() => setIsSliderActive(false)}
              className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-ew-resize accent-emerald-600"
            />
            {/* Split value marker */}
            <div 
              className="absolute pointer-events-none top-0 bottom-0 w-0.5 bg-emerald-600/80 shadow-[0_0_8px_rgba(16,185,129,0.8)]"
              style={{ left: `${sliderPosition * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Interactive Canvas SVG */}
      <div className="w-full h-full overflow-auto no-scrollbar flex items-center justify-center p-0 md:p-2">
        <svg 
          viewBox="-10 -10 650 420" 
          className={`w-full max-w-[920px] md:max-w-[1100px] lg:max-w-[1280px] h-auto drop-shadow-[0_15px_30px_rgba(0,0,0,0.5)] transform scale-110 sm:scale-115 md:scale-120 lg:scale-[1.35] transition-all duration-300 select-none ${isPanning ? 'cursor-grabbing' : 'cursor-grab'}`}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUpOrLeave}
          onMouseLeave={handleMouseUpOrLeave}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleMouseUpOrLeave}
          onTouchCancel={handleMouseUpOrLeave}
        >
          {/* Gradients declarations */}
          <defs>
            {/* Real cardstock paper-cut shadow filter */}
            <filter id="paperShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2.5" stdDeviation="1.8" floodColor="#000000" floodOpacity="0.45" />
            </filter>
            
            {/* Deep physical shadow filter for overlapping paper boards */}
            <filter id="deepPaperShadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="6" stdDeviation="4.5" floodColor="#020813" floodOpacity="0.6" />
            </filter>

            {/* Glowing active hologram filter for build previews */}
            <filter id="hologramGlow" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="1.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <radialGradient id="oceanGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="riverRipple" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#7dd3fc" />
              <stop offset="50%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
            
            <linearGradient id="forestGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#15803d" />
              <stop offset="100%" stopColor="#14532d" />
            </linearGradient>
            <linearGradient id="wasserGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0ea5e9" />
              <stop offset="100%" stopColor="#1d4ed8" />
            </linearGradient>
            <linearGradient id="wieseGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#a3e635" />
              <stop offset="100%" stopColor="#22c55e" />
            </linearGradient>
            <linearGradient id="ackerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
            <linearGradient id="gewerbeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
            <linearGradient id="siedlungGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#fbcfe8" />
              <stop offset="100%" stopColor="#fda4af" />
            </linearGradient>
          </defs>

          {/* Wraps isometric map elements in dragging translation coordinate system */}
          <g transform={`translate(${pan.x}, ${pan.y})`}>

          {/* Render Tiles with isometric Y-sorting (Painter's algorithm) */}
          {[...tiles]
            .sort((a, b) => {
              // Standard Painters algorithm: sort back-to-front by isometric depth sum (col + row)
              const depthA = a.col + a.row;
              const depthB = b.col + b.row;
              if (depthA === depthB) {
                // Break ties by col value
                return a.col - b.col;
              }
              return depthA - depthB;
            })
            .map((tile) => {
              const { cx, cy } = getCoordinates(tile.row, tile.col);
              const status = checkTileValidity(tile);
              const isHovered = hoveredTile?.id === tile.id;
              
              // Logic for compare mode visualization: splits screen based on sliderPosition x coordinate
              let drawOriginal = false;
              if (compareMode) {
                const svgXPercent = (cx - 100) / 450; // Normalized position relative to boundaries
                if (svgXPercent < sliderPosition) {
                  drawOriginal = true;
                }
              }

              const currentFill = getTileFillColor(tile, drawOriginal);
              const actualBuildingId = drawOriginal ? tile.originalBuildingId : tile.buildingId;
              const actualReforested = drawOriginal ? tile.originalReforested : tile.reforested;
              const getTileElevation = (t: typeof tile, original: boolean) => {
                const tType = original ? t.originalType : t.type;
                const isReforested = original ? t.originalReforested : t.reforested;
                const bId = original ? t.originalBuildingId : t.buildingId;
                
                if (tType === 'Wasser') return 0.15;
                let height = 0.95; // Base land height
                if (tType === 'Acker') height = 0.85;
                if (tType === 'Wiese') height = 1.35;
                if (tType === 'Gewerbe') height = 1.1;
                if (tType === 'Siedlung') height = 1.6;
                
                if (isReforested) height += 0.35;
                if (bId === 'auwald') height += 0.35;
                if (bId === 'schoellershammer') height += 0.15;
                
                // Organic wavy slopes based on coordinate positions
                const wave = Math.sin((t.row * 1.5) + (t.col * 1.1)) * 0.12;
                return height + wave;
              };

              const eh = getTileElevation(tile, drawOriginal) * 11;
              const tileType = drawOriginal ? tile.originalType : tile.type;

              // Compute border highlighting based on status
              let borderStroke = 'stroke-slate-350';
              let borderStrokeWidth = '1';
              let tileOpacity = '1';

              if (selectedCard && !compareMode) {
                if (status.valid) {
                  borderStroke = isHovered ? 'stroke-emerald-600 animate-pulse' : 'stroke-emerald-500/80';
                  borderStrokeWidth = isHovered ? '2.5' : '1.5';
                } else {
                  tileOpacity = '0.35';
                }
              } else if (isHovered) {
                borderStroke = 'stroke-amber-600';
                borderStrokeWidth = '2';
              }

              // Locked overlay styling
              if (!tile.unlocked && !compareMode) {
                tileOpacity = '0.45';
              }

              return (
                <g 
                  key={tile.id}
                  onClick={() => !hasDragged && onTileClick(tile)}
                  onMouseEnter={() => setHoveredTile(tile)}
                  onMouseLeave={() => setHoveredTile(null)}
                  className="transition-all duration-200 cursor-pointer"
                  style={{ opacity: tileOpacity }}
                >
                  {/* 3D Extruded Diorama Cliff Sides */}
                  {(() => {
                    const w = hexWidth / 2;
                    const h = hexHeight / 2;
                    
                    // Top vertices (elevated by eh)
                    const p = [
                      { x: cx, y: cy - eh - h },     // 0: Top
                      { x: cx + w, y: cy - eh },     // 1: Right
                      { x: cx, y: cy - eh + h },     // 2: Bottom
                      { x: cx - w, y: cy - eh }      // 3: Left
                    ];
                    
                    // Ground base anchors (extruded down by fixed base offset)
                    const extY = 22;
                    const b = [
                      { x: cx, y: cy + extY - h },   // 0: Top Base
                      { x: cx + w, y: cy + extY },   // 1: Right Base
                      { x: cx, y: cy + extY + h },   // 2: Bottom Base
                      { x: cx - w, y: cy + extY }    // 3: Left Base
                    ];

                    return (
                      <g className="pointer-events-none" filter="url(#paperShadow)">
                        {/* Left Cliff Side (SW slope) */}
                        <polygon 
                          points={`${p[3].x},${p[3].y} ${p[2].x},${p[2].y} ${b[2].x},${b[2].y} ${b[3].x},${b[3].y}`} 
                          fill="#5c4033" 
                          stroke="#31221a" 
                          strokeWidth="0.8" 
                        />
                        {/* Southwest Stratum clay texture belts */}
                        <polygon 
                          points={`${p[3].x},${p[3].y + (b[3].y - p[3].y)*0.45} ${p[2].x},${p[2].y + (b[2].y - p[2].y)*0.45} ${p[2].x},${p[2].y + (b[2].y - p[2].y)*0.6} ${p[3].x},${p[3].y + (b[3].y - p[3].y)*0.6}`} 
                          fill="#854d0e" 
                          opacity="0.8"
                        />
                        <polygon 
                          points={`${p[3].x},${p[3].y + (b[3].y - p[3].y)*0.15} ${p[2].x},${p[2].y + (b[2].y - p[2].y)*0.15} ${p[2].x},${p[2].y + (b[2].y - p[2].y)*0.25} ${p[3].x},${p[3].y + (b[3].y - p[3].y)*0.25}`} 
                          fill="#7c2d12" 
                          opacity="0.5"
                        />

                        {/* Right Cliff Side (SE slope - Shadowed) */}
                        <polygon 
                          points={`${p[2].x},${p[2].y} ${p[1].x},${p[1].y} ${b[1].x},${b[1].y} ${b[2].x},${b[2].y}`} 
                          fill="#3e2723" 
                          stroke="#221410" 
                          strokeWidth="0.8" 
                        />
                        {/* Southeast Stratum shadowed belts */}
                        <polygon 
                          points={`${p[2].x},${p[2].y + (b[2].y - p[2].y)*0.45} ${p[1].x},${p[1].y + (b[1].y - p[1].y)*0.45} ${p[1].x},${p[1].y + (b[1].y - p[1].y)*0.6} ${p[2].x},${p[2].y + (b[2].y - p[2].y)*0.6}`} 
                          fill="#450a0a" 
                          opacity="0.8"
                        />
                        <polygon 
                          points={`${p[2].x},${p[2].y + (b[2].y - p[2].y)*0.15} ${p[1].x},${p[1].y + (b[1].y - p[1].y)*0.15} ${p[1].x},${p[1].y + (b[1].y - p[1].y)*0.25} ${p[2].x},${p[2].y + (b[2].y - p[2].y)*0.25}`} 
                          fill="#451a03" 
                          opacity="0.5"
                        />
                      </g>
                    );
                  })()}

                  {/* Faceted Low-Poly 3D Geometric Facets on Cardstock Top Face */}
                  {(() => {
                    const w = hexWidth / 2;
                    const h = hexHeight / 2;
                    const p = [
                      { x: cx, y: cy - eh - h },     // 0: Top
                      { x: cx + w, y: cy - eh },     // 1: Right
                      { x: cx, y: cy - eh + h },     // 2: Bottom
                      { x: cx - w, y: cy - eh }      // 3: Left
                    ];
                    const colors = getFacetColors(tileType, !!actualReforested);

                    return (
                      <g className="pointer-events-none" filter="url(#paperShadow)">
                        {/* Facet Triangles meeting at elevated center (cx, cy - eh) */}
                        <polygon points={`${cx},${cy - eh} ${p[0].x},${p[0].y} ${p[1].x},${p[1].y}`} fill={colors[0]} />
                        <polygon points={`${cx},${cy - eh} ${p[1].x},${p[1].y} ${p[2].x},${p[2].y}`} fill={colors[1]} />
                        <polygon points={`${cx},${cy - eh} ${p[2].x},${p[2].y} ${p[3].x},${p[3].y}`} fill={colors[2]} />
                        <polygon points={`${cx},${cy - eh} ${p[3].x},${p[3].y} ${p[0].x},${p[0].y}`} fill={colors[3]} />

                        {/* Concentric layered paper-cut depth for river channels */}
                        {tileType === 'Wasser' && (
                          <g filter="url(#paperShadow)">
                            <polygon 
                              points={getScaledHexPointsString(cx, cy - eh, 0.82)} 
                              fill="#22d3ee" 
                              opacity="0.9"
                            />
                            <polygon 
                              points={getScaledHexPointsString(cx, cy - eh, 0.65)} 
                              fill="#0ea5e9" 
                              opacity="0.92"
                            />
                            <polygon 
                              points={getScaledHexPointsString(cx, cy - eh, 0.48)} 
                              fill="#0891b2" 
                              opacity="0.95"
                            />
                            <polygon 
                              points={getScaledHexPointsString(cx, cy - eh, 0.30)} 
                              fill="#155e75" 
                              opacity="0.98"
                            />
                          </g>
                        )}

                        {/* Layered green canopies for reforested woodland */}
                        {actualReforested && (
                          <g filter="url(#paperShadow)">
                            <polygon 
                              points={getScaledHexPointsString(cx, cy - eh, 0.8)} 
                              fill="#047857" 
                              opacity="0.9"
                            />
                            <polygon 
                              points={getScaledHexPointsString(cx, cy - eh, 0.54)} 
                              fill="#065f46" 
                              opacity="0.95"
                            />
                          </g>
                        )}

                        {/* Fine paper cardstock frame outline highlights */}
                        <polygon 
                          points={getHexPointsString(cx, cy - eh)}
                          fill="none"
                          className={`${borderStroke} transition-all duration-300`}
                          strokeWidth={borderStrokeWidth}
                          opacity={isHovered ? "0.95" : "0.5"}
                        />
                      </g>
                    );
                  })()}

                  {/* Construction Placement Blueprint Preview (Hologram Mode) */}
                  {isHovered && selectedCard && (
                    <g className="pointer-events-none" filter="url(#hologramGlow)">
                      {/* Dotted anchor lines */}
                      <line x1={cx} y1={cy - eh - 25} x2={cx} y2={cy - eh} stroke="#06b6d4" strokeWidth="1.2" strokeDasharray="2,2" />
                      <line x1={cx - hexWidth/2} y1={cy - eh - hexHeight/4 - 25} x2={cx - hexWidth/2} y2={cy - eh - hexHeight/4} stroke="#06b6d4" strokeWidth="1" strokeDasharray="2,2" />
                      <line x1={cx + hexWidth/2} y1={cy - eh - hexHeight/4 - 25} x2={cx + hexWidth/2} y2={cy - eh - hexHeight/4} stroke="#06b6d4" strokeWidth="1" strokeDasharray="2,2" />

                      <ellipse cx={cx} cy={cy - eh} rx={hexWidth/3.2} ry={hexHeight/3.2} fill="#22d3ee" fillOpacity="0.16" stroke="#22d3ee" strokeWidth="1.2" strokeDasharray="2,2" />

                      {/* Floating target placeholder graphic */}
                      <g transform={`translate(${cx}, ${cy - eh - 25})`}>
                        <polygon points={getHexPointsString(0, 0)} fill="#0c4a6e" fillOpacity="0.3" stroke="#22d3ee" strokeWidth="1.5" strokeDasharray="3,1.5" />
                        <circle cx="0" cy="-4" r="14" fill="#0891b2" fillOpacity="0.5" stroke="#22d3ee" strokeWidth="1.2" />
                        <circle cx="0" cy="-4" r="9" fill="#0e7490" fillOpacity="0.6" stroke="#22d3ee" strokeWidth="1.2" strokeDasharray="2,1" />
                        <rect x="-8.5" y="-12" width="4.5" height="14" fill="#22d3ee" fillOpacity="0.4" stroke="#22d3ee" strokeWidth="0.8" />
                        <rect x="4" y="-12" width="4.5" height="14" fill="#22d3ee" fillOpacity="0.4" stroke="#22d3ee" strokeWidth="0.8" />
                        <line x1="-14" y1="-4" x2="14" y2="-4" stroke="#22d3ee" strokeWidth="1.2" />
                        <line x1="0" y1="-14" x2="0" y2="4" stroke="#22d3ee" strokeWidth="1" />
                        <circle cx="0" cy="-14" r="2.5" fill="#22d3ee" className="animate-ping" />
                      </g>
                    </g>
                  )}

                  {/* Ground wildflowers/grass decorations for Wiese */}
                  {tileType === 'Wiese' && !actualReforested && (
                    <g className="fill-none stroke-emerald-800/40 pointer-events-none" strokeWidth="0.8" transform={`translate(${cx}, ${cy - eh})`}>
                      <path d="M -15,-6 L -13,-11 L -12,-6 M -13,-11 L -12,-7" />
                      <path d="M 17,4 L 19,-1 L 20,4 M 19,-1 L 20,3" />
                    </g>
                  )}

                  {/* Ground furrow ridges for Acker land */}
                  {tileType === 'Acker' && !actualReforested && (
                    <g className="fill-none stroke-amber-950/15 pointer-events-none" strokeWidth="1" transform={`translate(${cx}, ${cy - eh})`}>
                      <line x1="-25" y1="-8" x2="10" y2="10" />
                    <line x1="-15" y1="-12" x2="20" y2="5" />
                    <line x1="-35" y1="-4" x2="0" y2="14" />
                  </g>
                )}

                {/* Detailed rural residential cottages for Siedlung (without specific upgrades) */}
                {tileType === 'Siedlung' && !actualBuildingId && (
                  <g transform={`translate(${cx}, ${cy - eh})`} className="pointer-events-none">
                    <g transform="translate(-13, -11)">
                      <rect x="0" y="5" width="8" height="7" fill="#fee2e2" stroke="#e11d48" strokeWidth="0.7" />
                      <polygon points="0,5 4,1 8,5" fill="#f43f5e" stroke="#be123c" strokeWidth="0.7" />
                    </g>
                    <g transform="translate(3, -2)">
                      <rect x="0" y="4" width="7" height="6" fill="#fecdd3" stroke="#e11d48" strokeWidth="0.7" />
                      <polygon points="0,4 3.5,1 7,4" fill="#f43f5e" stroke="#be123c" strokeWidth="0.7" />
                    </g>
                  </g>
                )}

                {/* Traditional sawmill/commercial buildings for Gewerbe (without upgrades) */}
                {tileType === 'Gewerbe' && !actualBuildingId && (
                  <g transform={`translate(${cx}, ${cy - eh})`} className="pointer-events-none">
                    <g transform="translate(-8, -6)">
                      <rect x="0" y="4" width="14" height="7" fill="#cbd5e1" stroke="#475569" strokeWidth="0.7" />
                      <path d="M 0,4 L 3.5,0 L 3.5,4 L 7,0 L 7,4 L 10.5,0 L 10.5,4 L 14,0 L 14,4" fill="none" stroke="#475569" strokeWidth="0.7" />
                    </g>
                  </g>
                )}

                {/* Upgraded reforested forest vegetation clusters (Thick majestic woodlands) */}
                {actualReforested && (
                  <g transform={`translate(${cx}, ${cy - eh})`} className="pointer-events-none">
                    {/* Shadow overlay under canopies */}
                    <ellipse cx="0" cy="4" rx="14" ry="7.5" fill="#020617" opacity="0.18" />
                    
                    {/* Giant primary Pine */}
                    <g transform="translate(-10, -18)">
                      <path d="M 6,-4 L 12,8 L 9,8 L 11,14 L 1,14 L 3,8 L 0,8 Z" fill="#14532d" />
                      <rect x="5.5" y="14" width="1.5" height="4.5" fill="#5c2e0b" />
                    </g>
                    {/* Secondary Birch-looking Alder Tree */}
                    <g transform="translate(3, -11)">
                      <ellipse cx="0" cy="0" rx="6.5" ry="5.5" fill="#15803d" />
                      <rect x="-1" y="5.5" width="2" height="4" fill="#78350f" />
                    </g>
                    {/* Red berry bushes nestled */}
                    <circle cx="-1" cy="4.2" r="3.2" fill="#166534" />
                    <circle cx="-1" cy="2.5" r="1" fill="#ef4444" />
                    <circle cx="1" cy="4" r="1" fill="#ef4444" />
                  </g>
                )}

                 {/* Natural water ripple lines and detailed paper-cut structures on rivers */}
                {tileType === 'Wasser' && !actualReforested && (
                  <g className="pointer-events-none" transform={`translate(${cx}, ${cy - eh})`}>
                    {/* Curly paper-cut wave ribbons representing water currents */}
                    <path 
                      d="M -24,-3 Q -12,4 0,-4 T 24,-3" 
                      fill="none" 
                      stroke="#22d3ee" 
                      strokeWidth="1.8" 
                      strokeLinecap="round" 
                      opacity="0.85" 
                    />
                    <path 
                      d="M -20,-2 Q -10,5 0,-3 T 20,-2" 
                      fill="none" 
                      stroke="#a5f3fc" 
                      strokeWidth="0.8" 
                      strokeLinecap="round" 
                      opacity="0.9" 
                    />
                    <path 
                      d="M -6,5 Q -1,0 4,5 T 14,3" 
                      fill="none" 
                      stroke="#00f5ff" 
                      strokeWidth="1.2" 
                      strokeLinecap="round" 
                      opacity="0.75" 
                    />

                    {/* Sandy Gravel Beach on the right side of the river (from the image) */}
                    {(() => {
                      const seedVal = (Math.sin(tile.row * 12.9898 + tile.col * 78.233) * 43758.5453) % 1;
                      const hasSandBank = Math.abs(seedVal) > 0.40; // 60% of river tiles have this gorgeous pebble coast
                      if (!hasSandBank) return null;

                      const pebbles = [
                        { x: 12, y: 14, r: 4.5, fill: '#bdae9c', face: '#a89a87' },
                        { x: 22, y: 11, r: 3.5, fill: '#cfc4b6', face: '#bdae9c' },
                        { x: 30, y: 15, r: 5.0, fill: '#ebdcb9', face: '#cfc4b6' },
                        { x: 18, y: 7, r: 3.0, fill: '#ebdcb9', face: '#bdae9c' },
                        { x: 5, y: 17, r: 4.0, fill: '#dcd6cd', face: '#cfc4b6' },
                        { x: 26, y: 4, r: 3.2, fill: '#bdae9c', face: '#a89a87' },
                        { x: 35, y: 10, r: 4.5, fill: '#cfc4b6', face: '#bdae9c' },
                        { x: 10, y: 8, r: 3.8, fill: '#ebdcb9', face: '#cfc4b6' },
                      ];

                      return (
                        <g filter="url(#paperShadow)">
                          {/* Sand Bank underlay */}
                          <polygon 
                            points="0,18 45,5 54,0 45,-8 10,12" 
                            fill="#d4c2a5" 
                            stroke="#c0ae8f" 
                            strokeWidth="0.5" 
                          />
                          <polygon 
                            points="8,15 36,6 42,0 35,-6 15,10" 
                            fill="#ebdcb9" 
                            opacity="0.85"
                          />
                          {/* Low-Poly Pebbles / Gravel stones */}
                          {pebbles.map((peb, idx) => {
                            const px = peb.x;
                            const py = peb.y;
                            const r = peb.r;
                            return (
                              <g key={idx}>
                                {/* Shadow facet */}
                                <polygon 
                                  points={`${px - r},${py} ${px},${py - r * 0.7} ${px},${py + r * 0.7}`} 
                                  fill={peb.fill} 
                                />
                                {/* Highlight facet */}
                                <polygon 
                                  points={`${px},${py - r * 0.7} ${px + r},${py} ${px},${py + r * 0.7}`} 
                                  fill={peb.face} 
                                />
                                {/* Top facet */}
                                <polygon 
                                  points={`${px - r},${py} ${px},${py - r * 0.7} ${px + r},${py} ${px},${py - r * 0.3}`} 
                                  fill="#f5efe6" 
                                  opacity="0.5"
                                />
                              </g>
                            );
                          })}
                        </g>
                      );
                    })()}

                    {/* Tall, slender paper-cut reeds and cattails (bulrushes) on the left of the river */}
                    {(() => {
                      const seedVal = (Math.sin(tile.row * 45.3 + tile.col * 21.7) * 98765.4321) % 1;
                      const hasReeds = Math.abs(seedVal) > 0.35; // 65% of river tiles have tall reed clusters
                      if (!hasReeds) return null;

                      return (
                        <g transform="translate(-15, -4)" filter="url(#paperShadow)">
                          {/* Curved slender grass blades */}
                          <path d="M -15,4 Q -10,-12 -8,-18 Q -12,-9 -10,4" fill="#3f6212" />
                          <path d="M -11,4 Q -6,-16 -2,-21 Q -7,-11 -6,4" fill="#4d7c0f" />
                          <path d="M -7,4 Q -1,-14 3,-18 Q -3,-8 -2,4" fill="#65a30d" />
                          <path d="M -2,4 Q 4,-10 6,-14 Q 1,-5 1,4" fill="#4d7c0f" />
                          
                          {/* Tall cattail flower 1 */}
                          <line x1="-12" y1="4" x2="-8" y2="-15" stroke="#3f6212" strokeWidth="0.8" />
                          <rect x="-9.5" y="-19" width="3" height="7.5" rx="1.5" fill="#451a03" stroke="#220e02" strokeWidth="0.4" />
                          <line x1="-8" y1="-19" x2="-8" y2="-21" stroke="#ebdcb9" strokeWidth="0.6" />

                          {/* Tall cattail flower 2 */}
                          <line x1="-4" y1="4" x2="-1" y2="-20" stroke="#4d7c0f" strokeWidth="0.8" />
                          <rect x="-2.5" y="-24" width="3" height="8" rx="1.5" fill="#752e0a" stroke="#451a03" strokeWidth="0.4" />
                          <line x1="-1" y1="-24" x2="-1" y2="-26" stroke="#ebdcb9" strokeWidth="0.6" />
                        </g>
                      );
                    })()}

                    {/* Iconic perched papercut Kingfisher (Eisvogel) on a tree branch */}
                    {(() => {
                      // Place beautiful Eisvogel branches on selected coordinates along the river
                      const isScenicEisvogel = (tile.row === 4 && tile.col === 14) || 
                                               (tile.row === 11 && tile.col === 12) || 
                                               (tile.row === 16 && tile.col === 14);
                      if (!isScenicEisvogel) return null;

                      return (
                        <g filter="url(#paperShadow)">
                          {/* Low-poly branch extending over the river */}
                          <path 
                            d="M -35,5 L -24,0 L -12,-8 L 4,-12 L -6,0 L -20,6 Z" 
                            fill="#5c2e0b" 
                            stroke="#3b1d03" 
                            strokeWidth="0.6" 
                          />
                          <path 
                            d="M -24,0 L -12,-8 L 4,-12 L -1,-7 L -14,-1 L -24,0" 
                            fill="#78350f" 
                            opacity="0.85" 
                          />
                          <path 
                            d="M -18,-4 L -11,-14 L -8,-15 L -14,-7" 
                            fill="#5c2e0b" 
                          />
                          
                          {/* Green lowpoly pine/pasture needle clumps at branch base */}
                          <polygon points="-38,4 -32,-3 -28,8" fill="#3f6212" />
                          <polygon points="-35,5 -30,-8 -25,2" fill="#4d7c0f" />
                          <polygon points="-30,6 -24,-11 -20,4" fill="#65a30d" />

                          {/* THE KINGFISHER (Eisvogel) perched securely */}
                          <g transform="translate(-11, -15)">
                            {/* Low-poly chest and tummy in soft warm orange values */}
                            <polygon points="0,0 7,6 4,12 -3,10 -5,4" fill="#ea580c" />
                            <polygon points="7,6 7,2 2,2 4,12" fill="#f97316" />
                            
                            {/* Rich turquoise/blue feathers & tail */}
                            <polygon points="-5,4 -3,10 -8,11 -9,5" fill="#0284c7" />
                            <polygon points="-8,11 -12,18 -6,14" fill="#0369a1" /> 
                            <polygon points="-5,4 -9,5 -5,0 -1,-2" fill="#0ea5e9" stroke="#0284c7" strokeWidth="0.4" />
                            <polygon points="-5,0 -1,-2 3,2 0,5" fill="#22d3ee" /> 

                            {/* Head & elegant crown */}
                            <polygon points="-2,-2 3,-2 4,-7 -1,-8 -4,-5" fill="#06b6d4" />
                            <polygon points="3,-2 4,-7 1,-5" fill="#22d3ee" />
                            
                            {/* Head accents */}
                            <polygon points="-2,-3 1,-5 0,-2" fill="#f8fafc" />
                            <polygon points="4,-7 14,-5 3,-4" fill="#1e293b" />
                            
                            {/* Beady eye */}
                            <circle cx="1" cy="-5" r="0.75" fill="#0f172a" />
                          </g>
                        </g>
                      );
                    })()}
                  </g>
                )}

                {/* Railway tracks with highly detailed sleepers */}
                {tile.hasRail && (
                  <g className="pointer-events-none fill-none stroke-amber-800/80" strokeWidth="2.5" transform={`translate(${cx}, ${cy - eh})`}>
                    {/* Main track centerline */}
                    <line x1="-36" y1="-18" x2="36" y2="18" />
                    {/* Sleepers along the NE-SW diagonal perpendicular */}
                    <line x1="-28" y1="-11" x2="-22" y2="-17" strokeWidth="1.2" stroke="#451a03" />
                    <line x1="-18" y1="-6" x2="-12" y2="-12" strokeWidth="1.2" stroke="#451a03" />
                    <line x1="-8" y1="-1" x2="-2" y2="-7" strokeWidth="1.2" stroke="#451a03" />
                    <line x1="2" y1="4" x2="8" y2="-2" strokeWidth="1.2" stroke="#451a03" />
                    <line x1="12" y1="9" x2="18" y2="3" strokeWidth="1.2" stroke="#451a03" />
                    <line x1="22" y1="14" x2="28" y2="8" strokeWidth="1.2" stroke="#451a03" />
                    {/* Left and Right metal rails */}
                    <line x1="-34" y1="-19" x2="38" y2="17" strokeWidth="0.8" stroke="#cbd5e1" />
                    <line x1="-38" y1="-17" x2="34" y2="19" strokeWidth="0.8" stroke="#cbd5e1" />
                  </g>
                )}

                {/* Scenic platform station architecture with active signal lamp */}
                {tile.isStation && (
                  <g transform={`translate(${cx - 10}, ${cy - eh - 16})`} className="pointer-events-none fill-on-primary">
                    <rect x="0" y="4" width="18" height="11" rx="1.5" fill="#f8fafc" stroke="#475569" strokeWidth="1.2" />
                    <path d="M -3,4 L 21,4 L 9,-2 Z" fill="#94a3b8" />
                    <circle cx="9" cy="9" r="2.2" className="fill-amber-500 animate-pulse" />
                  </g>
                )}

                {/* Custom built building Vector drawings (Schoellershammer brick facades adjust dynamically!) */}
                {actualBuildingId && (
                  <g className="pointer-events-none">
                    {renderBuildingGraphics(actualBuildingId, cx, cy - eh, !actualReforested)}
                  </g>
                )}

                {/* GIS: Dynamic coordinate grids */}
                {layerGis && (
                  <text x={cx} y={cy - eh + 18} textAnchor="middle" className="fill-slate-100/40 font-mono text-[7px] font-semibold tracking-wider pointer-events-none select-none">
                    {`R${tile.row} C${tile.col}`}
                  </text>
                )}

                {/* GIS: Protected Area Zones with pulsating aura bounds */}
                {layerSchutz && (actualReforested || actualBuildingId === 'auwald' || actualBuildingId === 'altarm') && (
                  <g className="pointer-events-none">
                    <polygon 
                      points={getHexPointsString(cx, cy - eh)}
                      fill="rgba(16, 185, 129, 0.16)"
                      stroke="#10b981"
                      strokeWidth="2.2"
                      strokeDasharray="4 2"
                      className="animate-pulse"
                    />
                    <text x={cx} y={cy - eh - hexHeight / 3} textAnchor="middle" className="fill-emerald-400 font-bold font-mono text-[7.5px] tracking-widest drop-shadow">
                      SCHUTZZONE
                    </text>
                  </g>
                )}

                {/* GIS: Species Wildlife markers */}
                {layerArten && (tileType === 'Wasser' || actualBuildingId === 'biberstation' || actualBuildingId === 'lachsstation') && (
                  <g transform={`translate(${cx + 14}, ${cy - eh - 14})`} className="pointer-events-none">
                    <circle cx="0" cy="0" r="7.5" fill="#13231E" stroke="#10b981" strokeWidth="1" className="shadow" />
                    <text x="0" y="2.5" textAnchor="middle" className="text-[9px] leading-none select-none">
                      {actualBuildingId === 'biberstation' ? '🦫' : '🐟'}
                    </text>
                  </g>
                )}

                {/* GIS: Water Purity H2O Index */}
                {layerH2O && tileType === 'Wasser' && (
                  <g transform={`translate(${cx - 16}, ${cy - eh - 12})`} className="pointer-events-none">
                    <rect x="-11" y="-6" width="22" height="11" rx="3.5" fill="#0C1B20" stroke="#0ea5e9" strokeWidth="1" />
                    <text x="0" y="2.5" textAnchor="middle" className="fill-cyan-300 font-mono font-bold text-[7px] leading-none">
                      💧76%
                    </text>
                  </g>
                )}

                {/* GIS: Flood Warning Zones with risk flag */}
                {layerFlood && (tileType === 'Wiese' || tileType === 'Acker') && (
                  <g className="pointer-events-none">
                    <polygon 
                      points={getHexPointsString(cx, cy - eh)}
                      fill="rgba(245, 158, 11, 0.12)"
                      stroke="#f59e0b"
                      strokeWidth="1.5"
                      strokeDasharray="3 3"
                    />
                    <text x={cx} y={cy - eh} textAnchor="middle" className="fill-amber-400 font-bold font-sans text-[7.5px] tracking-wide bg-black/45 px-1 rounded">
                      ⚠️ RISIKO
                    </text>
                  </g>
                )}

                {/* Locks Overlay */}
                {!tile.unlocked && !compareMode && (
                  <g transform={`translate(${cx - 6}, ${cy - eh - 8})`} className="pointer-events-none opacity-90">
                    <circle cx="6" cy="6" r="8.5" className="fill-white stroke-slate-400 stroke-[1.5]" />
                    <text x="6" y="9" textAnchor="middle" className="fill-slate-650 font-sans font-bold text-[7.5px]">🔒</text>
                  </g>
                )}

                {/* Interactive Tooltips directly over elevated tiles */}
                {isHovered && !isSliderActive && (
                  <g transform={`translate(${cx}, ${cy - eh - 30})`} className="pointer-events-none z-50">
                    <rect x="-65" y="-18" width="130" height="24" rx="6" className="fill-slate-900/90 stroke-slate-700/35 shadow-lg" />
                    <text x="0" y="-3" textAnchor="middle" className="fill-white font-sans text-[9px] font-semibold">
                      {tile.isStation ? tile.stationName : (actualBuildingId ? getBuildingLabel(actualBuildingId) : tile.type)}
                      {tile.reforested ? ' (Auenwald)' : ''}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Permanent Elegant Floating Badges/Labels for Cities */}
          <g className="pointer-events-none select-none">
            {[
              { name: 'HEIMBACH', r: 18, c: 11, badge: '⛰️ Eifel-Nationalpark' },
              { name: 'KREUZAU', r: 13, c: 11, badge: '🌄 Voreifel-Ruraue' },
              { name: 'DÜREN', r: 8, c: 11, badge: '🏭 Rur-Stadt' },
              { name: 'JÜLICH', r: 3, c: 12, badge: '🏰 Forschungsstadt' },
            ].map(city => {
              const { cx, cy } = getCoordinates(city.r, city.c);
              const eh = 15; // Elevation height estimate for cities
              return (
                <g key={city.name} transform={`translate(${cx}, ${cy - eh - 45})`} filter="url(#paperShadow)">
                  {/* Outer subtle shadow */}
                  <rect x="-65" y="-14" width="130" height="28" rx="6" fill="#020617" opacity="0.45" />
                  {/* Main Banner body */}
                  <rect x="-60" y="-16" width="120" height="26" rx="6" fill="#0b1329" stroke="#10b981" strokeWidth="1.2" />
                  {/* Subtle top indicator dot */}
                  <circle cx="0" cy="-16" r="3" fill="#10b981" />
                  {/* City Title */}
                  <text x="0" y="-3" textAnchor="middle" className="fill-slate-100 font-sans font-black text-[9px] tracking-widest">
                    {city.name}
                  </text>
                  {/* City Subtitle / Info */}
                  <text x="0" y="6" textAnchor="middle" className="fill-emerald-400 font-sans text-[6.5px] font-bold tracking-wide">
                    {city.badge}
                  </text>
                </g>
              );
            })}
          </g>

          {/* REALISTIC SKY FOREGROUND ATMOSPHERE LAYER (Birds, Pollen draft, papercut clouds with drop shadows) */}
          <g className="pointer-events-none">
            {/* Soft Warm golden glow */}
            <rect width="600" height="400" fill="url(#oceanGlow)" opacity="0.32" />

            {/* Cloud Layer 1: Left floating cloud */}
            <g transform="translate(45, 45)" opacity="0.84" filter="url(#deepPaperShadow)">
              <path d="M 12 18 a 9 9 0 0 1 9 -9 h 27 a 9 9 0 0 1 9 9 v 1.2 a 4.5 4.5 0 0 1 4.5 4.5 a 4.5 4.5 0 0 1 -4.5 4.5 h -45 a 4.5 4.5 0 0 1 -4.5 -4.5 a 4.5 4.5 0 0 1 4.5 -4.5 Z" fill="#ffffff" />
              <path d="M 16 19 Q 28 11 40 19" stroke="#cbd5e1" strokeWidth="0.8" fill="none" />
            </g>

            {/* Cloud Layer 2: Right giant layered cloud */}
            <g transform="translate(430, 20)" opacity="0.75" filter="url(#deepPaperShadow)">
              {/* Complex curved physical paper cloud outline */}
              <path d="M 22,35 a 15,15 0 0,1 25,-10 a 18,18 0 0,1 32,-3 a 15,15 0 0,1 21,5 a 12,12 0 0,1 5,12 h -83 a 12,12 0 0,1 0,-14 Z" fill="#fcfaf2" />
              <circle cx="56" cy="18" r="15" fill="#ffffff" />
            </g>
            
            {/* Flock of Migrating Geese/Cranes flying dynamically */}
            <g transform="translate(240, 60)" opacity="0.72">
              {/* V Formation leading goose */}
              <path d="M 0,0 L 4,-2 L 3,1 L 0,0 Z" fill="#475569" stroke="#1e293b" strokeWidth="0.4" />
              <g transform="translate(-10, 8)">
                <path d="M 0,0 L 4,-2 L 3,1 L 0,0 Z" fill="#475569" stroke="#1e293b" strokeWidth="0.4" />
              </g>
              <g transform="translate(10, 11)">
                <path d="M 0,0 L 4,-2 L 3,1 L 0,0 Z" fill="#475569" stroke="#1e293b" strokeWidth="0.4" />
              </g>
              <g transform="translate(-20, 16)">
                <path d="M 0,0 L 4,-2 L 3,1 L 0,0 Z" fill="#475569" />
              </g>
              <g transform="translate(20, 22)">
                <path d="M 0,0 L 4,-2 L 3,1 L 0,0 Z" fill="#475569" />
              </g>
            </g>

            {/* Glowing environmental pollen particles swirling above forest tiles */}
            <g transform="translate(110, 130)">
              <circle cx="0" cy="0" r="1.8" fill="#86efac" className="animate-ping" />
              <circle cx="-16" cy="12" r="1.3" fill="#bef264" />
              <circle cx="12" cy="-9" r="1" fill="#86efac" opacity="0.6" />
            </g>
            <g transform="translate(340, 150)">
              <circle cx="0" cy="0" r="1.5" fill="#22d3ee" className="animate-pulse" />
              <circle cx="21" cy="-14" r="1.1" fill="#86efac" />
            </g>
          </g>

          </g>
        </svg>
      </div>

      {/* Action validation HUD bar */}
      {selectedCard && (
        <div id="action-hud-toast" className="absolute bottom-4 left-6 z-20 bg-white/95 border border-slate-200 px-4 py-2.5 rounded-2xl flex items-center gap-3 shadow-lg">
          <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700">
            <span className="material-symbols-outlined text-[18px]">build</span>
          </div>
          <div>
            <p className="font-label-caps text-[9px] text-slate-500 font-bold">AKTIVE MASSNAHME</p>
            <p className="text-slate-800 font-sans text-xs font-bold leading-none mt-0.5">
              {selectedCard === 'build' && selectedBuildingForBuild 
                ? `Errichte: ${selectedBuildingForBuild.name}` 
                : selectedCard === 'plant' 
                  ? 'Pflanzen: Flächenaufwertung zu Wiese/Auenwald' 
                  : selectedCard === 'water' 
                    ? 'Wasser leiten: Flussrenaturierung' 
                    : 'Karte auf Raster anwenden'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
