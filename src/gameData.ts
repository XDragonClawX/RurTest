/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Tile, Building, Species, Tech, Achievement, ActionCard, TerrainType } from './types';

// Programmatic 600-tile grid representing the Rur course from Heimbach to Jülich
export const createInitialTiles = (): Tile[] => {
  const rurPathCoords = [
    [0, 16], [0, 15],
    [1, 15], [1, 14],
    [2, 14], [2, 13],
    [3, 13],
    [4, 13], [4, 14], [4, 15],
    [5, 15], [5, 16],
    [6, 16],
    [7, 16], [7, 15],
    [8, 15], [8, 14],
    [9, 14], [9, 13],
    [10, 13],
    [11, 13], [11, 12],
    [12, 12], [12, 11],
    [13, 11],
    [14, 11], [14, 12], [14, 13],
    [15, 13], [15, 14],
    [16, 14],
    [17, 14], [17, 13],
    [18, 13], [18, 12],
    [19, 12], [19, 11], [19, 10]
  ];

  const isRiverTile = (r: number, c: number): boolean => {
    return rurPathCoords.some(([rr, cc]) => rr === r && cc === c);
  };

  const railCoords = [
    [19, 11], [18, 11], [17, 11], [16, 11], [15, 11],
    [14, 11], [13, 11], [12, 11], [11, 11], [10, 11],
    [9, 11], [8, 11], [7, 11], [6, 11], [5, 11],
    [4, 11], [3, 12], [2, 12], [1, 12], [0, 12]
  ];

  const isRailTile = (r: number, c: number): boolean => {
    return railCoords.some(([rr, cc]) => rr === r && cc === c);
  };

  const getMinDistToRail = (r: number, c: number): number => {
    let minDist = 999;
    for (const [rr, cc] of railCoords) {
      const dist = Math.max(Math.abs(rr - r), Math.abs(cc - c));
      if (dist < minDist) {
        minDist = dist;
      }
    }
    return minDist;
  };

  const getInitialTerrain = (r: number, c: number): TerrainType => {
    if (isRiverTile(r, c)) return 'Wasser';

    // Paper mill Schoellershammer near Düren at row 9, col 12
    if (r === 9 && c === 12) return 'Gewerbe';

    // Heimbach area (South)
    if (r >= 17 && r <= 19 && c >= 9 && c <= 11) {
      return 'Siedlung';
    }
    // Kreuzau area (South-Middle)
    if (r >= 12 && r <= 14 && c >= 9 && c <= 11) {
      return 'Siedlung';
    }
    // Düren area (Middle, larger)
    if (r >= 7 && r <= 9 && c >= 9 && c <= 13) {
      return (r + c) % 2 === 0 ? 'Siedlung' : 'Gewerbe';
    }
    // Jülich area (North)
    if (r >= 1 && r <= 3 && c >= 10 && c <= 13) {
      return 'Siedlung';
    }

    // General programmatic distribution based on row and col (deterministic pseudo-randomness)
    const val = (Math.sin(r * 0.45) * 1.5 + Math.cos(c * 0.6) * 1.5 + (r + c) * 0.05) % 1;
    const rand = Math.abs(val);

    if (rand < 0.42) {
      return 'Acker';
    } else if (rand < 0.80) {
      return 'Wiese';
    } else if (rand < 0.92) {
      return 'Siedlung';
    } else {
      return 'Gewerbe';
    }
  };

  const tiles: Tile[] = [];

  for (let r = 0; r < 20; r++) {
    for (let c = 0; c < 30; c++) {
      const id = `${r}-${c}`;
      const terrain = getInitialTerrain(r, c);

      // Setup details for paper mill Schoellershammer
      const isSchoellershammer = r === 9 && c === 12;
      const buildingId = isSchoellershammer ? 'schoellershammer' : null;
      const buildingName = isSchoellershammer ? 'Schoellershammer Papierfabrik' : undefined;

      // Stations
      let isStation = false;
      let stationName: string | undefined = undefined;

      if (r === 18 && c === 11) {
        isStation = true;
        stationName = 'Heimbach (Nationalpark-Tor-Bahnh.)';
      } else if (r === 13 && c === 11) {
        isStation = true;
        stationName = 'Kreuzau Bahnhof';
      } else if (r === 8 && c === 11) {
        isStation = true;
        stationName = 'Düren Rurtalbahn (Hauptbahnhof)';
      } else if (r === 3 && c === 12) {
        isStation = true;
        stationName = 'Jülich Rurtalbahn (Kopfbahnhof)';
      }

      // Soil moisture balance
      let soilMoisture = 45;
      if (terrain === 'Wasser') {
        soilMoisture = 100;
      } else {
        // Closer to river -> higher soil moisture
        let minDistToWater = 999;
        for (const [rr, cc] of rurPathCoords) {
          const dist = Math.max(Math.abs(rr - r), Math.abs(cc - c));
          if (dist < minDistToWater) minDistToWater = dist;
        }
        if (minDistToWater === 1) {
          soilMoisture = 75;
        } else if (minDistToWater === 2) {
          soilMoisture = 60;
        } else if (minDistToWater === 3) {
          soilMoisture = 45;
        } else {
          soilMoisture = 30;
        }
      }

      const hasRail = isRailTile(r, c);

      // Unlocked state based on proximity to Rurtalbahn
      const minDistToRail = getMinDistToRail(r, c);
      const unlocked = minDistToRail <= 4;

      tiles.push({
        id,
        type: terrain,
        originalType: terrain,
        row: r,
        col: c,
        buildingId,
        buildingName,
        soilMoisture,
        reforested: false,
        hasRail,
        isStation,
        stationName,
        unlocked,
        originalReforested: false,
        originalBuildingId: buildingId
      });
    }
  }

  return tiles;
};

export const BUILDINGS: Building[] = [
  // CATEGORY: Ökologie (#4aab82)
  {
    id: 'auwald',
    name: 'Auwald-Pflanzung',
    category: 'Ökologie',
    cost: 20,
    buildLevel: 5,
    description: 'Naturwald aus Weich- und Hartholz, speichert CO2 und federt Fluten vollständig ab.',
    color: '#4aab82',
    icon: 'TreePine',
    effectText: '+4 NP/Runde, +4% Biodiversität, -5% Klimarisiko'
  },
  {
    id: 'totholz',
    name: 'Totholzstruktur',
    category: 'Ökologie',
    cost: 5,
    buildLevel: 2,
    description: 'Abgestorbene Baumstämme und Äste im Boden bieten Brutplätze und locken Insekten an.',
    color: '#4aab82',
    icon: 'Logs',
    effectText: '+2 NP/Runde, +3% Biodiversität'
  },
  {
    id: 'kiesbank',
    name: 'Kiesbank anlegen',
    category: 'Ökologie',
    cost: 12,
    buildLevel: 3,
    description: 'Sorgt für natürliche Strömungsmuster und dient Kieslaichern als hervorragendes Laichbett.',
    color: '#4aab82',
    icon: 'Sparkles',
    effectText: '+5 NP sofort, +10% Biodiversität, +2% Wasserqualität'
  },
  {
    id: 'altarm',
    name: 'Altarm-Reaktivierung',
    category: 'Ökologie',
    cost: 30,
    buildLevel: 5,
    description: 'Reaktiviert alte Flusskurven für Hochwasserschutz und Fischaufzucht (RIPARIA Kooperation).',
    color: '#4aab82',
    icon: 'Waves',
    effectText: '+12 NP sofort, +15% Biodiversität, +10% Wasserqualität, -10% Klimarisiko'
  },

  // CATEGORY: Wasser (#3d9cd4)
  {
    id: 'flutmulde',
    name: 'Flutmulde',
    category: 'Wasser',
    cost: 15,
    buildLevel: 3,
    description: 'Künstliche Vertiefung, die bei Hochwasser überschüssiges Wasser der Rur aufnimmt.',
    color: '#3d9cd4',
    icon: 'Droplet',
    effectText: '-8% Klimarisiko, +4% Wasserqualität'
  },
  {
    id: 'sohlgleite',
    name: 'Sohlgleite',
    category: 'Wasser',
    cost: 18,
    buildLevel: 3,
    description: 'Überwindet künstliche Abstürze durch eine raue Rampe für durchgängige Fischwanderung.',
    color: '#3d9cd4',
    icon: 'ShieldAlert',
    effectText: '+8% Gewässerdurchgängigkeit, +5% Wasserqualität'
  },
  {
    id: 'retentionsbecken',
    name: 'Retentionsbecken',
    category: 'Wasser',
    cost: 25,
    buildLevel: 3,
    description: 'Großes Becken zur kontrollierten Zurückhaltung von Flutwellen bei Starkregenfällen.',
    color: '#3d9cd4',
    icon: 'Layers',
    effectText: '-15% Klimarisiko, +6% Wasserqualität'
  },
  {
    id: 'fischpass',
    name: 'Fischpass',
    category: 'Wasser',
    cost: 35,
    buildLevel: 4,
    description: 'Bypass-Gerinne zur sicheren Passage von Turbinen und Wehren, essenziell für den Lachs.',
    color: '#3d9cd4',
    icon: 'Trophy',
    effectText: '+15% Gewässerdurchgängigkeit, +8% Wasserqualität'
  },
  {
    id: 'klaerwerk',
    name: 'Klärwerks-Upgrade',
    category: 'Wasser',
    cost: 40,
    buildLevel: 4,
    description: 'Chemisch-Biologische Filterstufe gegen Medikamentenspuren und Mikroplastik.',
    color: '#3d9cd4',
    icon: 'Wrench',
    effectText: '+15% Wasserqualität, +10% Biodiversität, +2 NP/Runde'
  },

  // CATEGORY: Fauna (#d4843c)
  {
    id: 'amphibien_teich',
    name: 'Amphibien-Teich',
    category: 'Fauna',
    cost: 10,
    buildLevel: 2,
    description: 'Flacher, besonnter Teich mit breitem Uferbewuchs für Kammmolche und Kreuzkröten.',
    color: '#d4843c',
    icon: 'Locate',
    effectText: '+5% Biodiversität, +2 NP/Runde'
  },
  {
    id: 'vogelschutzhecke',
    name: 'Vogelschutzhecke',
    category: 'Fauna',
    cost: 8,
    buildLevel: 2,
    description: 'Dichte Dornensträucher bieten sicheren Nistplatz und Winterbeeren für Neuntöter.',
    color: '#d4843c',
    icon: 'Feather',
    effectText: '+4% Biodiversität, +1 NP/Runde'
  },
  {
    id: 'biberstation',
    name: 'Biber-Station',
    category: 'Fauna',
    cost: 22,
    buildLevel: 4,
    description: 'Unterstützung für das Biberpaar aus Hürtgenwald zur Anlage natürlicher Totholzdämme.',
    color: '#d4843c',
    icon: 'Home',
    effectText: '+8% Biodiversität, +4 NP/Runde, -3% Klimarisiko',
    unlockedByTech: 'biber_management'
  },
  {
    id: 'lachsstation',
    name: 'Lachs-Aufzuchtstation',
    category: 'Fauna',
    cost: 45,
    buildLevel: 5,
    description: 'Bruthilfe zur Nachzucht und Auswilderung des vom Aussterben bedrohten Atlantischen Lachs.',
    color: '#d4843c',
    icon: 'Smile',
    effectText: '+12% Biodiversität, +6 NP/Runde, +4% Wasserqualität',
    unlockedByTech: 'lachs_programm'
  },

  // CATEGORY: Ressourcen (#9a7ac8)
  {
    id: 'solardach',
    name: 'Gebäude-Solardach',
    category: 'Ressourcen',
    cost: 15,
    buildLevel: 4,
    description: 'Nutzung vorhandener Dachflächen in Siedlungen. Erzeugt emissionsfrei Strom.',
    color: '#9a7ac8',
    icon: 'Sun',
    effectText: '+5 Euro/Runde. Neutraler Akzeptanzwert.'
  },
  {
    id: 'solarpark',
    name: 'Solarpark',
    category: 'Ressourcen',
    cost: 30,
    buildLevel: 5,
    description: 'Große PV-Solaranlage auf Freifläche. Verringert Bürgerakzeptanz ohne Agrar-Synergie.',
    color: '#9a7ac8',
    icon: 'Zap',
    effectText: '+12 Euro/Runde, aber -10% Bürgerakzeptanz (NIMBY) ab 2027.'
  },
  {
    id: 'kompost',
    name: 'Kompostanlage',
    category: 'Ressourcen',
    cost: 12,
    buildLevel: 4,
    description: 'Verwertung organischer Schlämme und Düngemittelrückstände zu Naturdünger.',
    color: '#9a7ac8',
    icon: 'Leaf',
    effectText: '+3 Euro/Runde, +3% Biodiversität'
  },
  {
    id: 'windkraft',
    name: 'Windkraftanlage',
    category: 'Ressourcen',
    cost: 45,
    buildLevel: 5,
    description: 'Moderne Windkraftanlage weit weg von Wohngebieten. Hoher Ertrag, stößt auf Widerstand.',
    color: '#9a7ac8',
    icon: 'Wind',
    effectText: '+20 Euro/Runde, aber -15% Bürgerakzeptanz (NIMBY) ab 2027.'
  },
  {
    id: 'oekozentrale',
    name: 'Öko-Zentrale',
    category: 'Ressourcen',
    cost: 35,
    buildLevel: 5,
    description: 'Zentrum für ökologische Bildung und Koordinierung der Bürger-Energiegenossenschaft.',
    color: '#9a7ac8',
    icon: 'Compass',
    effectText: '+2 Forschung/Runde, +5% Bürgerakzeptanz. Schaltet Bürgergenossenschaft frei!'
  },

  // CATEGORY: Infrastruktur (Grau)
  {
    id: 'radweg',
    name: 'Rurtal-Radweg',
    category: 'Infrastruktur',
    cost: 10,
    buildLevel: 1,
    description: 'Asphaltierter Freizeit-Radweg für umweltfreundlichen Tourismus.',
    color: '#95A5A6',
    icon: 'MapPin',
    effectText: '+6% Bürgerakzeptanz, +1 Euro/Runde'
  },
  {
    id: 'parkplatz',
    name: 'Natur-Wanderparkplatz',
    category: 'Infrastruktur',
    cost: 8,
    buildLevel: 1,
    description: 'Schotterparkplatz an der Aue. Bequem für Touristen, stört aber Bodenlebewesen.',
    color: '#95A5A6',
    icon: 'Grid',
    effectText: '+2% Bürgerakzeptanz, dichtet den Boden ab (-2% Biodiversität)'
  },
  {
    id: 'infotafel',
    name: 'Rur-Infotafel',
    category: 'Infrastruktur',
    cost: 5,
    buildLevel: 1,
    description: 'Lehrreiche Informationstafeln über das FFH-Schutzgebiet und heimische Fische.',
    color: '#95A5A6',
    icon: 'Info',
    effectText: '+5% Bürgerakzeptanz, +1 NP/Runde'
  },
  {
    id: 'rastplatz',
    name: 'Wald-Rastplatz',
    category: 'Infrastruktur',
    cost: 12,
    buildLevel: 2,
    description: 'Holzsitzbänke und Abfalleimer für Naherholungssuchende.',
    color: '#95A5A6',
    icon: 'Flag',
    effectText: '+8% Bürgerakzeptanz, +1 Euro/Runde'
  }
];

export const INITIAL_ACTION_CARDS: ActionCard[] = [
  { id: 'funding', name: 'Förderung beantragen', position: 0, description: 'Sichere finanzielle Mittel und Forschungsgelder vom Kreis bis zur EU.', icon: 'Wallet' },
  { id: 'research', name: 'Gewässer-Forschung', position: 1, description: 'Erforsche biologische Indikatoren und schalte Naturschutztechnologien frei.', icon: 'FlaskConical' },
  { id: 'plant', name: 'Pflanzen & Aufwerten', position: 2, description: 'Wandle ungenutzte Acker- oder Industrieflächen in wertvolle Biotope und Auwälder um.', icon: 'Sprout' },
  { id: 'water', name: 'Wasser leiten', position: 3, description: 'Führe hydraulische Maßnahmen wie Flussdynamisierung oder Deichrückbauten durch.', icon: 'Sparkles' },
  { id: 'build', name: 'Bauen & Errichten', position: 4, description: 'Platziere Renaturierungsbauten, Fischtreppen, Energieerzeugung oder touristische Infrastruktur.', icon: 'Hammer' }
];

export const INITIAL_SPECIES: Species[] = [
  {
    id: 'groppe',
    name: 'Groppe / Bachforelle',
    latinName: 'Cottus gobio / Salmo trutta fario',
    requiredConnectivity: 0,
    npReward: 40,
    description: 'Kiesliebende Fischart, die auf flache, strukturreiche Gewässerabschnitte angewiesen ist.',
    history: 'Die Begradigungen der Rur und der Ausbau von Querbauwerken schnitten die Groppe von ihren historischen Laichplätzen im Dürener Oberlauf ab.',
    causeOfExtinction: 'Entwertung der Gewässersohle durch Verschlammung und massive Barrieren.',
    recoveryReason: 'Durch raue Rampen und neu eingebrachte Kiesbänke findet sie wieder ein optimales Jagd- und Fortpflanzungsrevier.',
    unlocked: true,
    icon: 'Fish'
  },
  {
    id: 'bachneunauge',
    name: 'Bachneunauge',
    latinName: 'Lampetra planeri',
    requiredConnectivity: 30,
    npReward: 70,
    description: 'Ein kieferloses Urwirbeltier. Seine Larven (Querder) leben jahrelang im Feinsediment ruhiger Flussbuchten.',
    history: 'Als empfindliches Rundmaul reagiert es extrem sensibel auf organische Schadstoffe und begradigte, sandfreie Ufer.',
    causeOfExtinction: 'Regulierungen und Zerstörungen flacher Schlammbänke sowie intensive künstliche Einleitungen.',
    recoveryReason: 'Schaffung von Altarmen und reaktivierten Uferdynamiken mit sandig-lehmigen Sedimentbänken bei über 30% Durchgängigkeit.',
    unlocked: false,
    icon: 'GlassWater'
  },
  {
    id: 'meerforelle',
    name: 'Meerforelle',
    latinName: 'Salmo trutta trutta',
    requiredConnectivity: 45,
    npReward: 90,
    description: 'Ein Wanderfisch, der als erwachsenes Tier im Meer lebt, zum Ablaichen jedoch Hunderte Kilometer aufwärts wandert.',
    history: 'Querbauwerke machten das Durchqueren der Dürener Industrieregion unmöglich; die Flüsse wurden vollständig verriegelt.',
    causeOfExtinction: 'Unüberwindbare Mühlen-, Fabrik- und Wasserkraftwehre entlang der Rur-Achse.',
    recoveryReason: 'Erhöhung der globalen Durchgängigkeit auf über 45% durch Fischtreppen und Sohlgleiten.',
    unlocked: false,
    icon: 'Plane'
  },
  {
    id: 'lachs',
    name: 'Atlantischer Lachs ★',
    latinName: 'Salmo salar',
    requiredConnectivity: 60,
    requiredSpeciesId: 'meerforelle',
    npReward: 160,
    description: 'Der König der Wanderfische. Ein exzellenter Bioindikator für ein vollkommen intaktes Flusssystem.',
    history: 'Früher in der Rur zahlreich vertreten. Bereits Anfang des 20. Jahrhunderts durch extreme Abwässer und Dürener Papierfabrik-Wehre ausgerottet.',
    causeOfExtinction: 'Kombination aus giftigen Fabrikrückständen und lückenloser Verbauung ohne Fischpässe.',
    recoveryReason: 'WRRL-Schlüsselzustand erreicht: Über 60% Gewässerdurchgängigkeit, Meerforellen angesiedelt und Errichtung der Lachsbrutstation.',
    unlocked: false,
    icon: 'Award'
  },
  // Extra fauna species
  {
    id: 'biber',
    name: 'Europäischer Biber',
    latinName: 'Castor fiber',
    requiredConnectivity: 0,
    requiredReforestedTiles: 2, // Requires some Auenwald
    npReward: 60,
    description: 'Der genialste Flussbaumeister der Natur. Gestaltet eigenhändig Feuchtbiotope.',
    history: 'Im 19. Jahrhundert wegen seines weichen Fells und Bibergeils im gesamten Rheinland vollständig ausgerottet.',
    causeOfExtinction: 'Gewässerbegradigung und rücksichtslose Bejagung.',
    recoveryReason: 'Bereitstellung von mindestens 2 Auenwald-Flächen und Etablierung des Biber-Managements.',
    unlocked: false,
    icon: 'Trees'
  },
  {
    id: 'eisvogel',
    name: 'Eisvogel',
    latinName: 'Alcedo atthis',
    requiredConnectivity: 0,
    requiredReforestedTiles: 4, // Needs extensive forests for nesting walls
    npReward: 50,
    description: 'Fliegender Edelstein. Er jagt kleine Fische in extrem klarem und strömungsberuhigtem Wasser.',
    history: 'Fehlende natürliche Steilufer und chemische Wassertrübung nahmen dem Eisvogel Brut- und Jagdmöglichkeiten.',
    causeOfExtinction: 'Uferbefestigung mit Beton/Steinschüttungen und Trübung durch Industrieabfälle.',
    recoveryReason: 'Durch Uferrenaturierung und reaktivierte Gewässerdurchgängigkeit gibt es wieder Steilufer zum Höhlenbau.',
    unlocked: false,
    icon: 'Flame'
  }
];

export const INITIAL_TECHS: Tech[] = [
  { id: 'biber_management', name: 'Biber-Management', cost: 8, description: 'Fördert das friedliche Nebeneinander von Mensch und Biber sowie Habitat-Baumaßnahmen.', unlocked: false, icon: 'Home' },
  { id: 'lachs_programm', name: 'Lachsprogramm Düren', cost: 12, description: 'Nationale Zuchtkooperation zur Bereitstellung junger Salmoniden für die Wildbach-Auswilderung.', unlocked: false, icon: 'Award' },
  { id: 'mikroschadstoffe', name: '4. Reinigungsstufe', cost: 15, description: 'Technologien zur Elimination von Mikroplastik, Hormon- und Medikamentenspuren im Klärwerk.', unlocked: false, icon: 'Dribbble' },
  { id: 'energiewende', name: 'Bürgerbeteiligung Wind', cost: 14, description: 'Direkte Ausschüttung von Windkraft-Renditen an Dürener Bürger zur Auslöschung aller Protestaufschläge.', unlocked: false, icon: 'UserCheck' },
  { id: 'schoellershammer_trans', name: 'Transformations-Planung', cost: 20, description: 'Wissenschaftlicher Leitfaden zur vollständigen ökologischen Renaturierung der historischen Papierfabrik.', unlocked: false, icon: 'BookOpen' }
];

export const INITIAL_ACHIEVEMENTS: Achievement[] = [
  { id: 'first_action', name: '🌱 Erste Maßnahme', description: 'Du hast deine erste Renaturierungsmaßnahme in der Dürener Rur-Aue gestartet.', icon: 'Check', unlocked: false, type: 'progression' },
  { id: 'beaver_welcome', name: '🦫 Biber willkommen', description: 'Ein europäisches Biberpaar hat sich erfolgreich in einem deiner Auenwälder eingenistet.', icon: 'Home', unlocked: false, type: 'progression' },
  { id: 'ancient_fish', name: '🦎 Urart gesichert', description: 'Das seltene Bachneunauge laicht wieder im feinsandigen Unterlauf der Rur.', icon: 'Compass', unlocked: false, type: 'progression' },
  { id: 'trout_herald', name: '🐠 Lachs-Vorbote', description: 'Die herbstliche Wanderung der Meerforelle wurde per Laser-Fischzähler im Oberlauf nachgewiesen.', icon: 'Zap', unlocked: false, type: 'progression' },
  { id: 'wrrl_lachs', name: '🐟 WRRL 2027 Erfüllt', description: 'Der anspruchsvolle Atlantische Lachs kehrt vollständig in die Rur zurück (komplette Progression).', icon: 'Award', unlocked: false, type: 'progression' },
  { id: 'renaturiert_victory', name: '🏆 Renaturiert!', description: 'Ziel erreicht: Alle ökologischen Zustandswerte (Bio, Wasser, Aue/Akzeptanz) liegen über 80%.', icon: 'Trophy', unlocked: false, type: 'progression' },
  { id: 'oxbow_lake', name: '🌊 Altarm reaktiviert', description: 'Du hast die RIPARIA-Partnerschaft besiegelt und neuen Lebensraum geflutet.', icon: 'Waves', unlocked: false, type: 'progression' },
  { id: 'research_station', name: '🔬 Forschungsstation', description: 'Mindestens 6 Öko-Zentralen oder fortgeschrittene Forschungsknoten aufgedeckt.', icon: 'FlaskConical', unlocked: false, type: 'progression' },
  { id: 'crisis_manager', name: '⚡ Krisenmanager', description: 'Mindestens 3 Extremereignisse (Dürre/Flut) erfolgreich abgefedert oder gelöst.', icon: 'Activity', unlocked: false, type: 'challenge' },
  { id: 'frugal_efficiency', name: '💰 Sparfuchs', description: 'Gewinne das Spiel mit einem Endbudget von weniger als 50 Euro.', icon: 'Coins', unlocked: false, type: 'challenge' },
  { id: 'factory_change', name: '🌿 Fabrik-Wandel', description: 'Die traditionsreiche Papierfabrik Schoellershammer wurde erfolgreich stillgelegt und renaturiert.', icon: 'Leaf', unlocked: false, type: 'challenge' },
  { id: 'bahn_strategist', name: '🚂 Rurtalbahn-Stratege', description: 'Führe im Lauf einer Partie mindestens 8 Rurtalbahn-Unteraktionen durch.', icon: 'TrendingUp', unlocked: false, type: 'challenge' },
  { id: 'full_ecosystem', name: '🦅 Vollständiges Ökosystem', description: 'Alle 6 anspruchsvollen Tierarten (4 Fische + Biber + Eisvogel) sind angesiedelt.', icon: 'Heart', unlocked: false, type: 'challenge' },
  { id: 'expert_victory', name: '🔴 Krisenmodus-Sieg', description: 'Führe das System trotz schwerster Klimakatastrophen und Dürren im Jahr 2028/2029 zum Sieg.', icon: 'ShieldAlert', unlocked: false, type: 'challenge' },
  { id: 'diplomacy', name: '🌾 Diplomatie', description: 'Bürgerakzeptanz liegt zeitgleich mit der Fabrik-Transformation über 85%.', icon: 'UserCheck', unlocked: false, type: 'challenge' },
  { id: 'eu_role_model', name: '🇪🇺 EU-Vorbild', description: 'Erreiche über 2000 Naturpunkte (NP) und beantrage die EU-LIFE+ Auszeichnung.', icon: 'Globe', unlocked: false, type: 'challenge' }
];

export const getMonthName = (round: number): string => {
  const startMonth = 5; // June (0-based: January = 0, June = 5)
  const startYear = 2026;
  const currentMonthIdx = (startMonth + (round - 1)) % 12;
  const currentYear = startYear + Math.floor((startMonth + (round - 1)) / 12);
  
  const GermanMonths = [
    'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
    'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
  ];
  
  return `${GermanMonths[currentMonthIdx]} ${currentYear}`;
};

export const getYear = (round: number): number => {
  const startMonth = 5; 
  const startYear = 2026;
  return startYear + Math.floor((startMonth + (round - 1)) / 12);
};
