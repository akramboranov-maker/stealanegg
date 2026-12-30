import { TILE_SIZE } from './constants';
import { MissionCategory, MissionDef, CutsceneLine } from './types';

function loc(tx: number, ty: number) {
  return { x: tx * TILE_SIZE, y: ty * TILE_SIZE };
}

function makeCutscene(speaker: string, role: string, skin: string, hair: string, color: string, lines: string[]): CutsceneLine[] {
  return lines.map((text, idx) => ({
    speaker: idx % 2 === 1 ? 'You' : speaker,
    role: idx % 2 === 1 ? 'Protagonist' : role,
    text,
    color: idx % 2 === 1 ? '#f59e0b' : color,
    skin: idx % 2 === 1 ? '#d6a57c' : skin,
    hair: idx % 2 === 1 ? '#0f172a' : hair,
  }));
}

// 55 completely unique, handcrafted & richly varied missions across 9 categories!
export function createMissions(keyLocations: Record<string, { x: number; y: number; name: string }>): MissionDef[] {
  const k = (id: string, fallbackX: number, fallbackY: number) =>
    keyLocations[id] ? { x: keyLocations[id].x, y: keyLocations[id].y } : loc(fallbackX, fallbackY);

  const bank = k('bank', 54, 58);
  const police = k('police', 70, 58);
  const hospital = k('hospital', 76, 58);
  const market = k('supermarket', 70, 64);
  const garage = k('garage', 76, 64);
  const mall = k('mall', 88, 58);
  const club = k('nightclub', 85, 64);
  const diner = k('restaurant', 53, 64);
  const dealer = k('dealership', 70, 74);
  const airport = k('airport', 104, 125);
  const harbor = k('harbor', 36, 125);
  const beach = k('beach_cafe', 23, 74);
  const lighthouse = k('lighthouse', 20, 34);
  const lake = k('lake_cabin', 80, 22);
  const lodge = k('mountain_lodge', 128, 32);
  const office = k('office', 60, 58);

  const missions: MissionDef[] = [
    // ==================== 12 MAIN STORY MISSIONS ====================
    {
      id: 'story_01', num: 1, title: 'Welcome to Los Pixelos', category: 'story',
      description: 'Meet your contact at the Downtown Diner to kick off your rise in the city.',
      district: 'downtown', startX: diner.x, startY: diner.y, rewardCash: 1500, rewardXp: 150,
      objectives: [
        { type: 'goto', label: 'Head to the Downtown Diner', x: diner.x, y: diner.y, radius: 64 },
        { type: 'talk', label: 'Talk to the fixer outside', x: diner.x + 20, y: diner.y + 10, radius: 75, targetName: 'Slick' },
      ],
      cutscene: makeCutscene('Slick', 'Street Fixer', '#8d5524', '#0f172a', '#3b82f6', [
        'Welcome to Los Pixelos, kid. Bright pixels, big money, and zero patience for rookies.',
        'I did not come here to flip burgers. What is the first job?',
        'Check the dealership, grab a fast ride, and show Downtown you can handle the streets.',
      ]),
    },
    {
      id: 'story_02', num: 2, title: 'Keys to the City', category: 'story',
      description: 'Pick up a hot Comet GT outside Premium Motorsport and test-drive it to the Garage.',
      district: 'downtown', startX: dealer.x, startY: dealer.y, rewardCash: 2200, rewardXp: 200,
      objectives: [
        { type: 'drive_vehicle', label: 'Get behind the wheel of any vehicle', vehicleClass: 'sports' },
        { type: 'goto', label: 'Deliver the car to Los Pixelos Auto Garage', x: garage.x, y: garage.y, radius: 75 },
      ],
      cutscene: makeCutscene('Mechanic Joe', 'Auto Shop Owner', '#e7bd98', '#3b1f14', '#f97316', [
        'Nice paint job! Bring any stolen or bought wheels here and I will make them purr.',
        'Keep a bay open. Something tells me we will be regulars.',
      ]),
    },
    {
      id: 'story_03', num: 3, title: 'Neon Introduction', category: 'story',
      description: 'Meet DJ Nova at Club Mirage to collect encrypted harbor coordinates.',
      district: 'downtown', startX: club.x, startY: club.y, rewardCash: 2800, rewardXp: 240,
      objectives: [
        { type: 'goto', label: 'Drive to Club Mirage', x: club.x, y: club.y, radius: 68 },
        { type: 'enter_building', label: 'Step inside Club Mirage', buildingCategory: 'nightclub' },
      ],
      cutscene: makeCutscene('DJ Nova', 'Club Promoter', '#d6a57c', '#0ea5e9', '#ec4899', [
        'Half the city secrets pass through this booth before midnight.',
        'Then turn the bass down and point me toward the cargo.',
        'Dock 7 at Pacific Harbor. Look sharp — the yard guards are jumpy tonight.',
      ]),
    },
    {
      id: 'story_04', num: 4, title: 'Harbor Signal', category: 'story',
      description: 'Infiltrate Dock 7 Warehouse area and recover 3 dropped data crates.',
      district: 'harbor', startX: harbor.x, startY: harbor.y, rewardCash: 3800, rewardXp: 300,
      objectives: [
        { type: 'goto', label: 'Reach Pacific Harbor Dock 7', x: harbor.x, y: harbor.y, radius: 85 },
        { type: 'collect', label: 'Sweep the shipping pier markers', x: loc(54, 128).x, y: loc(54, 128).y, radius: 80 },
        { type: 'deliver', label: 'Return intel to Maze Plaza Tower', x: office.x, y: office.y, radius: 80 },
      ],
      cutscene: makeCutscene('Director Vance', 'Syndicate Broker', '#f1c7a4', '#64748b', '#38bdf8', [
        'Clean sweep at the docks. The harbor masters never even blinked.',
        'Hope the payout matches the saltwater on my shoes.',
      ]),
    },
    {
      id: 'story_05', num: 5, title: 'Street Heat', category: 'story',
      description: 'A rival crew is muscling Eastgate Industrial. Knock out 3 crew members.',
      district: 'industrial', startX: loc(124, 74).x, startY: loc(124, 74).y, rewardCash: 4500, rewardXp: 350, wantedTrigger: 2,
      objectives: [
        { type: 'goto', label: 'Head to Eastgate Industrial yard', x: loc(124, 74).x, y: loc(124, 74).y, radius: 95 },
        { type: 'defeat', label: 'Defeat 3 hostile crew members', count: 3, current: 0 },
      ],
      cutscene: makeCutscene('Slick', 'Street Fixer', '#8d5524', '#0f172a', '#ef4444', [
        'Eastgate just got loud. Sirens are closing in from two blocks over.',
        'Good thing I brought my fast shoes.',
      ]),
    },
    {
      id: 'story_06', num: 6, title: 'Ghost of Downtown', category: 'story',
      description: 'Lose your wanted level after grabbing the vault blueprint outside the Bank.',
      district: 'downtown', startX: bank.x, startY: bank.y, rewardCash: 5500, rewardXp: 400, wantedTrigger: 2,
      objectives: [
        { type: 'goto', label: 'Scout Pacific Standard Bank entrance', x: bank.x, y: bank.y, radius: 70 },
        { type: 'escape_police', label: 'Shake off the LPPD pursuit' },
      ],
      cutscene: makeCutscene('Elena Reyes', 'Getaway Driver', '#d6a57c', '#3b1f14', '#dc2626', [
        'You lost two cruisers between 5th and the boardwalk? Not bad at all.',
        'We are just getting warmed up for the main event.',
      ]),
    },
    {
      id: 'story_07', num: 7, title: 'Skyline Clearance', category: 'story',
      description: 'Drive south to Pixel International Airport and locate the standby aircraft.',
      district: 'airport', startX: airport.x, startY: airport.y, rewardCash: 6200, rewardXp: 450,
      objectives: [
        { type: 'goto', label: 'Reach Airport Control Tower', x: airport.x, y: airport.y, radius: 90 },
        { type: 'drive_vehicle', label: 'Board an aircraft or helicopter', vehicleClass: 'airplane' },
      ],
      cutscene: makeCutscene('Captain Holt', 'Bush Pilot', '#f1c7a4', '#78350f', '#0284c7', [
        'Runway is clear and wind is steady. Take her up over the skyline whenever you are ready.',
        'Wait till they see us circling Maze Tower.',
      ]),
    },
    {
      id: 'story_08', num: 8, title: 'Summit Rendezvous', category: 'story',
      description: 'Make the climb to Mount Chiliad Summit Lodge to meet the mountain lookout.',
      district: 'mountains', startX: lodge.x, startY: lodge.y, rewardCash: 7000, rewardXp: 500,
      objectives: [
        { type: 'goto', label: 'Travel to Mount Chiliad Summit Lodge', x: lodge.x, y: lodge.y, radius: 95 },
        { type: 'goto', label: 'Check the snowy lookout peak', x: loc(134, 22).x, y: loc(134, 22).y, radius: 85 },
      ],
      cutscene: makeCutscene('Scout Vera', 'Peak Lookout', '#e7bd98', '#0f172a', '#a855f7', [
        'You can see the whole county from up here. Every road, every boat, every patrol.',
        'Then tell me where the armored convoy stops.',
      ]),
    },
    {
      id: 'story_09', num: 9, title: 'Coastal Escape Plan', category: 'story',
      description: 'Set up the secondary extraction route along Vespucci Pier and the Lighthouse.',
      district: 'beach', startX: beach.x, startY: beach.y, rewardCash: 7500, rewardXp: 520,
      objectives: [
        { type: 'goto', label: 'Check Vespucci Pier Cafe', x: beach.x, y: beach.y, radius: 80 },
        { type: 'goto', label: 'Tag the Coastal Lighthouse', x: lighthouse.x, y: lighthouse.y, radius: 80 },
      ],
      cutscene: makeCutscene('Kai Sato', 'Harbor Scout', '#e7bd98', '#0ea5e9', '#facc15', [
        'Speedboat is fueled and hidden right past the breakers.',
        'If the alarm trips, we hit open water in ninety seconds.',
      ]),
    },
    {
      id: 'story_10', num: 10, title: 'Mall Lockdown', category: 'story',
      description: 'Pick up disguise kits at Rockford Shopping Mall before the heist begins.',
      district: 'downtown', startX: mall.x, startY: mall.y, rewardCash: 8200, rewardXp: 560,
      objectives: [
        { type: 'enter_building', label: 'Enter Rockford Shopping Mall', buildingCategory: 'mall' },
        { type: 'deliver', label: 'Deliver kits to Eclipse Penthouse', x: loc(92, 64).x, y: loc(92, 64).y, radius: 75 },
      ],
      cutscene: makeCutscene('Maya Brooks', 'Insider', '#6b3f1d', '#1e1b4b', '#9333ea', [
        'All four disguises accounted for. The bank vault shifts change at dawn.',
        'Tomorrow this city remembers our names.',
      ]),
    },
    {
      id: 'story_11', num: 11, title: 'The Pacific Score', category: 'story',
      description: 'Hit Pacific Standard Bank, grab the main ledger, and escape the citywide response!',
      district: 'downtown', startX: bank.x, startY: bank.y, rewardCash: 25000, rewardXp: 1200, wantedTrigger: 3,
      objectives: [
        { type: 'enter_building', label: 'Enter Pacific Standard Bank', buildingCategory: 'bank' },
        { type: 'goto', label: 'Break out to the getaway road', x: loc(56, 65).x, y: loc(56, 65).y, radius: 80 },
        { type: 'escape_police', label: 'Evade the 3-star police response' },
      ],
      cutscene: makeCutscene('Victor Kane', 'Heist Lead', '#f1c7a4', '#64748b', '#f59e0b', [
        'Vault open, ledgers secure, zero casualties. Textbook Los Pixelos artistry.',
        'Now split up and vanish until the stars fade.',
      ]),
    },
    {
      id: 'story_12', num: 12, title: 'Kings of Pixel World', category: 'story',
      description: 'Complete the victory tour: Harbor, Airport, and the grand finale at Club Mirage.',
      district: 'downtown', startX: club.x, startY: club.y, rewardCash: 40000, rewardXp: 2000,
      rewardItem: 'Crown of Los Pixelos',
      objectives: [
        { type: 'goto', label: 'Meet the crew at Harbor Dock', x: harbor.x, y: harbor.y, radius: 85 },
        { type: 'goto', label: 'Salute the runway at Airport', x: loc(116, 130).x, y: loc(116, 130).y, radius: 95 },
        { type: 'goto', label: 'Celebrate at Club Mirage', x: club.x, y: club.y, radius: 80 },
      ],
      cutscene: makeCutscene('All Crew', 'Los Pixelos Legends', '#d6a57c', '#0f172a', '#facc15', [
        'From corner couriers to owning every neon block in Los Pixelos.',
        'The whole map is ours — now let us enjoy the sunset.',
      ]),
    },

    // ==================== 8 DRIVING MISSIONS ====================
    {
      id: 'drv_01', num: 13, title: 'Highway Loop Run', category: 'driving',
      description: 'Cruise the full Downtown ring highway touching all four corners.',
      district: 'highway', startX: loc(33, 49).x, startY: loc(33, 49).y, rewardCash: 1800, rewardXp: 160,
      objectives: [
        { type: 'race', label: 'Hit all 4 ring highway checkpoints', checkpoints: [loc(33, 49), loc(112, 49), loc(112, 112), loc(33, 112)] },
      ],
    },
    {
      id: 'drv_02', num: 14, title: 'Beach Boulevard Glide', category: 'driving',
      description: 'Follow the scenic coast from the Lighthouse down to Vespucci Pier.',
      district: 'beach', startX: lighthouse.x, startY: lighthouse.y, rewardCash: 1600, rewardXp: 150,
      objectives: [
        { type: 'race', label: 'Cruise coastal checkpoints', checkpoints: [loc(24, 42), loc(24, 62), loc(24, 82), loc(24, 102)] },
      ],
    },
    {
      id: 'drv_03', num: 15, title: 'Industrial Drift Test', category: 'driving',
      description: 'Thread wide turns through Eastgate Industrial alleys.',
      district: 'industrial', startX: loc(120, 56).x, startY: loc(120, 56).y, rewardCash: 2100, rewardXp: 180,
      objectives: [
        { type: 'race', label: 'Clear Eastgate drift zones', checkpoints: [loc(128, 56), loc(128, 76), loc(128, 96), loc(113, 96)] },
      ],
    },
    {
      id: 'drv_04', num: 16, title: 'Countryside Cruiser', category: 'driving',
      description: 'Take a smooth Sunday drive past Paleto Lake and Vinewood Suburbs.',
      district: 'countryside', startX: loc(48, 48).x, startY: loc(48, 48).y, rewardCash: 1700, rewardXp: 155,
      objectives: [
        { type: 'race', label: 'Drive north countryside loop', checkpoints: [loc(64, 40), loc(82, 34), loc(98, 38), loc(108, 48)] },
      ],
    },
    {
      id: 'drv_05', num: 17, title: 'Emergency Response', category: 'driving',
      description: 'Rush medical supplies from Pillbox Medical to the Airport Tower.',
      district: 'downtown', startX: hospital.x, startY: hospital.y, rewardCash: 2400, rewardXp: 210, timeLimit: 75,
      objectives: [
        { type: 'goto', label: 'Pick up at Pillbox Hospital', x: hospital.x, y: hospital.y, radius: 75 },
        { type: 'deliver', label: 'Deliver to Airport Tower', x: airport.x, y: airport.y, radius: 85 },
      ],
    },
    {
      id: 'drv_06', num: 18, title: 'Midnight Taxi Fare', category: 'driving',
      description: 'Shuttle a VIP passenger between Downtown Diner, Mall, and Beach Cafe.',
      district: 'downtown', startX: diner.x, startY: diner.y, rewardCash: 1900, rewardXp: 170,
      objectives: [
        { type: 'race', label: 'Drop VIP stops', checkpoints: [diner, mall, beach] },
      ],
    },
    {
      id: 'drv_07', num: 19, title: 'Runway Speed Check', category: 'driving',
      description: 'Floor it end-to-end across the Pixel International runway.',
      district: 'airport', startX: loc(90, 129).x, startY: loc(90, 129).y, rewardCash: 2300, rewardXp: 200,
      objectives: [
        { type: 'race', label: 'Blast down the tarmac', checkpoints: [loc(92, 129), loc(116, 129), loc(142, 129)] },
      ],
    },
    {
      id: 'drv_08', num: 20, title: 'Harbor Tow Route', category: 'driving',
      description: 'Navigate heavy piers from Dock 7 to the Maritime warehouse.',
      district: 'harbor', startX: harbor.x, startY: harbor.y, rewardCash: 2200, rewardXp: 190,
      objectives: [
        { type: 'race', label: 'Inspect harbor piers', checkpoints: [loc(36, 128), loc(54, 128), loc(72, 128)] },
      ],
    },

    // ==================== 8 DELIVERY MISSIONS ====================
    {
      id: 'del_01', num: 21, title: 'Hot Pizza Dash', category: 'delivery',
      description: 'Deliver warm slices from Downtown Diner to Vinewood Suburbs before they cool.',
      district: 'downtown', startX: diner.x, startY: diner.y, rewardCash: 1400, rewardXp: 130, timeLimit: 65,
      objectives: [
        { type: 'goto', label: 'Grab pizza box at Diner', x: diner.x, y: diner.y, radius: 65 },
        { type: 'deliver', label: 'Deliver to Suburbs porch', x: loc(44, 34).x, y: loc(44, 34).y, radius: 75 },
      ],
    },
    {
      id: 'del_02', num: 22, title: 'MegaMart Restock', category: 'delivery',
      description: 'Haul fresh crates from Eastgate Industrial back to MegaMart 24/7.',
      district: 'industrial', startX: loc(126, 84).x, startY: loc(126, 84).y, rewardCash: 1850, rewardXp: 165,
      objectives: [
        { type: 'goto', label: 'Load crates at Eastgate depot', x: loc(126, 84).x, y: loc(126, 84).y, radius: 80 },
        { type: 'deliver', label: 'Drop at MegaMart 24/7', x: market.x, y: market.y, radius: 75 },
      ],
    },
    {
      id: 'del_03', num: 23, title: 'VIP Suit Drop', category: 'delivery',
      description: 'Deliver tailored apparel from Pixel Apparel to the Maze Plaza Tower.',
      district: 'downtown', startX: loc(59, 64).x, startY: loc(59, 64).y, rewardCash: 1550, rewardXp: 140,
      objectives: [
        { type: 'deliver', label: 'Drop garment bag at Maze Plaza', x: office.x, y: office.y, radius: 75 },
      ],
    },
    {
      id: 'del_04', num: 24, title: 'Airport Cargo Express', category: 'delivery',
      description: 'Transfer priority freight from Pacific Harbor to Alpha Hangar.',
      district: 'harbor', startX: harbor.x, startY: harbor.y, rewardCash: 2800, rewardXp: 240, timeLimit: 85,
      objectives: [
        { type: 'goto', label: 'Collect parcel at Harbor', x: harbor.x, y: harbor.y, radius: 80 },
        { type: 'deliver', label: 'Deliver to Airport Hangar', x: loc(114, 125).x, y: loc(114, 125).y, radius: 85 },
      ],
    },
    {
      id: 'del_05', num: 25, title: 'Mountain Supply Drop', category: 'delivery',
      description: 'Bring winter provisions up to Chiliad Summit Lodge.',
      district: 'mountains', startX: loc(112, 48).x, startY: loc(112, 48).y, rewardCash: 3200, rewardXp: 270,
      objectives: [
        { type: 'deliver', label: 'Deliver supplies to Summit Lodge', x: lodge.x, y: lodge.y, radius: 85 },
      ],
    },
    {
      id: 'del_06', num: 26, title: 'Club Sound Gear', category: 'delivery',
      description: 'Rush replacement mixer boards to Club Mirage before showtime.',
      district: 'downtown', startX: garage.x, startY: garage.y, rewardCash: 2000, rewardXp: 180,
      objectives: [
        { type: 'deliver', label: 'Drop sound gear at Club Mirage', x: club.x, y: club.y, radius: 75 },
      ],
    },
    {
      id: 'del_07', num: 27, title: 'Lake Cabin Courier', category: 'delivery',
      description: 'Deliver sealed mail from LPPD HQ to the Paleto Lake Cabin.',
      district: 'countryside', startX: police.x, startY: police.y, rewardCash: 2200, rewardXp: 195,
      objectives: [
        { type: 'deliver', label: 'Bring mail to Paleto Lake Cabin', x: lake.x, y: lake.y, radius: 80 },
      ],
    },
    {
      id: 'del_08', num: 28, title: 'Coastal Parts Run', category: 'delivery',
      description: 'Drop spare marine spark plugs at the South Fishing Pier.',
      district: 'beach', startX: garage.x, startY: garage.y, rewardCash: 2100, rewardXp: 185,
      objectives: [
        { type: 'deliver', label: 'Bring marine kit to South Pier', x: loc(16, 99).x, y: loc(16, 99).y, radius: 80 },
      ],
    },

    // ==================== 6 RACING MISSIONS ====================
    {
      id: 'race_01', num: 29, title: 'Downtown Grand Prix', category: 'racing',
      description: 'Blaze through 6 tight urban checkpoints across Downtown Los Pixelos.',
      district: 'downtown', startX: loc(48, 64).x, startY: loc(48, 64).y, rewardCash: 4500, rewardXp: 340, timeLimit: 70,
      objectives: [
        { type: 'race', label: 'Finish the Downtown GP circuit', checkpoints: [loc(64, 64), loc(80, 64), loc(96, 64), loc(96, 80), loc(80, 80), loc(64, 80)] },
      ],
    },
    {
      id: 'race_02', num: 30, title: 'Midnight Highway Sprint', category: 'racing',
      description: 'High-speed highway drag spanning east to west.',
      district: 'highway', startX: loc(33, 80).x, startY: loc(33, 80).y, rewardCash: 4200, rewardXp: 320, timeLimit: 50,
      objectives: [
        { type: 'race', label: 'Sprint down Avenue 80', checkpoints: [loc(50, 80), loc(72, 80), loc(96, 80), loc(112, 80), loc(136, 80)] },
      ],
    },
    {
      id: 'race_03', num: 31, title: 'Vespucci Drift Cup', category: 'racing',
      description: 'Quick beachfront sprint past palms and ocean piers.',
      district: 'beach', startX: loc(26, 48).x, startY: loc(26, 48).y, rewardCash: 3600, rewardXp: 280, timeLimit: 55,
      objectives: [
        { type: 'race', label: 'Clear beachfront gates', checkpoints: [loc(24, 58), loc(24, 74), loc(24, 92), loc(24, 110)] },
      ],
    },
    {
      id: 'race_04', num: 32, title: 'Pacific Boat Regatta', category: 'racing',
      description: 'Steer a speedboat across 4 coastal ocean buoys.',
      district: 'harbor', startX: loc(14, 77).x, startY: loc(14, 77).y, rewardCash: 5000, rewardXp: 380,
      objectives: [
        { type: 'drive_vehicle', label: 'Pilot a speedboat', vehicleClass: 'boat' },
        { type: 'race', label: 'Race coastal buoys', checkpoints: [loc(13, 95), loc(13, 120), loc(24, 138), loc(46, 138)] },
      ],
    },
    {
      id: 'race_05', num: 33, title: 'Skyline Air Trial', category: 'racing',
      description: 'Soar above the city blocks inside a helicopter or airplane.',
      district: 'airport', startX: airport.x, startY: airport.y, rewardCash: 6500, rewardXp: 460,
      objectives: [
        { type: 'drive_vehicle', label: 'Take off in aircraft or helicopter', vehicleClass: 'helicopter' },
        { type: 'race', label: 'Fly over 4 landmark skies', checkpoints: [loc(74, 70), loc(134, 24), loc(20, 32), loc(110, 128)] },
      ],
    },
    {
      id: 'race_06', num: 34, title: 'Cross-County Ironman', category: 'racing',
      description: 'Ultimate endurance race spanning all 4 corners of Pixel World.',
      district: 'highway', startX: loc(32, 48).x, startY: loc(32, 48).y, rewardCash: 9000, rewardXp: 650, timeLimit: 110,
      objectives: [
        { type: 'race', label: 'Conquer all 4 corners', checkpoints: [loc(22, 34), loc(128, 28), loc(138, 128), loc(36, 124)] },
      ],
    },

    // ==================== 7 EXPLORATION MISSIONS ====================
    {
      id: 'exp_01', num: 35, title: 'Postcard: Beach Pier', category: 'exploration',
      description: 'Walk all the way to the end of the iconic Vespucci Fishing Pier.',
      district: 'beach', startX: loc(9, 73).x, startY: loc(9, 73).y, rewardCash: 1200, rewardXp: 120,
      objectives: [{ type: 'goto', label: 'Reach the west pier tip', x: loc(9, 73).x, y: loc(9, 73).y, radius: 65 }],
    },
    {
      id: 'exp_02', num: 36, title: 'Top of the World', category: 'exploration',
      description: 'Climb through the pines to the snowy peak of Mount Chiliad.',
      district: 'mountains', startX: loc(134, 22).x, startY: loc(134, 22).y, rewardCash: 2500, rewardXp: 240,
      objectives: [{ type: 'goto', label: 'Stand at the snow summit', x: loc(134, 22).x, y: loc(134, 22).y, radius: 80 }],
    },
    {
      id: 'exp_03', num: 37, title: 'Lighthouse Watch', category: 'exploration',
      description: 'Discover the historic northern Coastal Lighthouse.',
      district: 'beach', startX: lighthouse.x, startY: lighthouse.y, rewardCash: 1600, rewardXp: 150,
      objectives: [{ type: 'goto', label: 'Visit the Coastal Lighthouse', x: lighthouse.x, y: lighthouse.y, radius: 75 }],
    },
    {
      id: 'exp_04', num: 38, title: 'Paleto Lake Retreat', category: 'exploration',
      description: 'Explore the peaceful fishing lake hidden in the countryside.',
      district: 'countryside', startX: lake.x, startY: lake.y, rewardCash: 1500, rewardXp: 145,
      objectives: [{ type: 'goto', label: 'Visit Paleto Lake shore', x: loc(80, 24).x, y: loc(80, 24).y, radius: 85 }],
    },
    {
      id: 'exp_05', num: 39, title: 'Harbor Surveyor', category: 'exploration',
      description: 'Visit all three concrete cargo docks along Pacific Harbor.',
      district: 'harbor', startX: loc(36, 132).x, startY: loc(36, 132).y, rewardCash: 2200, rewardXp: 200,
      objectives: [{ type: 'race', label: 'Survey the 3 docks', checkpoints: [loc(36, 132), loc(54, 132), loc(72, 132)] }],
    },
    {
      id: 'exp_06', num: 40, title: 'Interior Architect', category: 'exploration',
      description: 'Step inside the grand Rockford Shopping Mall.',
      district: 'downtown', startX: mall.x, startY: mall.y, rewardCash: 1400, rewardXp: 140,
      objectives: [{ type: 'enter_building', label: 'Enter Rockford Mall', buildingCategory: 'mall' }],
    },
    {
      id: 'exp_07', num: 41, title: 'Runway Observer', category: 'exploration',
      description: 'Explore both hangars at Pixel International Airport.',
      district: 'airport', startX: loc(114, 125).x, startY: loc(114, 125).y, rewardCash: 2100, rewardXp: 190,
      objectives: [{ type: 'race', label: 'Check Alpha & Bravo hangars', checkpoints: [loc(114, 125), loc(128, 125)] }],
    },

    // ==================== 6 CHARACTER INTERACTION / SOCIAL MISSIONS ====================
    {
      id: 'soc_01', num: 42, title: 'New Wardrobes', category: 'social',
      description: 'Visit Pixel Apparel to refresh your street look.',
      district: 'downtown', startX: loc(59, 64).x, startY: loc(59, 64).y, rewardCash: 1300, rewardXp: 120,
      objectives: [{ type: 'enter_building', label: 'Enter Pixel Apparel', buildingCategory: 'clothing' }],
    },
    {
      id: 'soc_02', num: 43, title: 'Checkup Time', category: 'social',
      description: 'Drop by Pillbox Medical Center and greet the doctors.',
      district: 'downtown', startX: hospital.x, startY: hospital.y, rewardCash: 1350, rewardXp: 125,
      objectives: [{ type: 'enter_building', label: 'Enter Pillbox Hospital', buildingCategory: 'hospital' }],
    },
    {
      id: 'soc_03', num: 44, title: 'Nightlife Network', category: 'social',
      description: 'Mingle inside Club Mirage and talk to local regulars.',
      district: 'downtown', startX: club.x, startY: club.y, rewardCash: 1600, rewardXp: 150,
      objectives: [{ type: 'enter_building', label: 'Visit Club Mirage', buildingCategory: 'nightclub' }],
    },
    {
      id: 'soc_04', num: 45, title: 'Banking Connections', category: 'social',
      description: 'Open an account at Pacific Standard Bank.',
      district: 'downtown', startX: bank.x, startY: bank.y, rewardCash: 1800, rewardXp: 160,
      objectives: [{ type: 'enter_building', label: 'Visit Pacific Standard Bank', buildingCategory: 'bank' }],
    },
    {
      id: 'soc_05', num: 46, title: 'Captain’s Briefing', category: 'social',
      description: 'Stop by LPPD Headquarters to stay off the active radar.',
      district: 'downtown', startX: police.x, startY: police.y, rewardCash: 1700, rewardXp: 155,
      objectives: [{ type: 'enter_building', label: 'Enter LPPD Headquarters', buildingCategory: 'police' }],
    },
    {
      id: 'soc_06', num: 47, title: 'Corner Store Run', category: 'social',
      description: 'Stock up on snacks and supplies at MegaMart 24/7.',
      district: 'downtown', startX: market.x, startY: market.y, rewardCash: 1250, rewardXp: 120,
      objectives: [{ type: 'enter_building', label: 'Enter MegaMart 24/7', buildingCategory: 'supermarket' }],
    },

    // ==================== 5 SPECIAL CHALLENGES ====================
    {
      id: 'chl_01', num: 48, title: 'Pier Fishing Derby', category: 'challenge',
      description: 'Cast your line at any fishing pier or lake and catch 2 fish.',
      district: 'beach', startX: loc(9, 73.5).x, startY: loc(9, 73.5).y, rewardCash: 2500, rewardXp: 240,
      objectives: [{ type: 'fish', label: 'Catch 2 fish at a fishing spot', count: 2, current: 0 }],
    },
    {
      id: 'chl_02', num: 49, title: 'Most Wanted Survival', category: 'challenge',
      description: 'Trigger a 2-star pursuit and make a clean escape.',
      district: 'downtown', startX: loc(72, 80).x, startY: loc(72, 80).y, rewardCash: 4000, rewardXp: 320, wantedTrigger: 2,
      objectives: [{ type: 'escape_police', label: 'Lose your wanted level cleanly' }],
    },
    {
      id: 'chl_03', num: 50, title: 'Street Cleanup', category: 'challenge',
      description: 'Clear 2 hostile gang members patrolling Eastgate Industrial.',
      district: 'industrial', startX: loc(124, 72).x, startY: loc(124, 72).y, rewardCash: 3500, rewardXp: 290,
      objectives: [{ type: 'defeat', label: 'Defeat 2 hostile NPCs', count: 2, current: 0 }],
    },
    {
      id: 'chl_04', num: 51, title: 'Railroad Chaser', category: 'challenge',
      description: 'Board the animated Pixel Express locomotive looping the county.',
      district: 'highway', startX: loc(27, 64).x, startY: loc(27, 64).y, rewardCash: 3800, rewardXp: 300,
      objectives: [{ type: 'drive_vehicle', label: 'Board the Pixel Express train', vehicleClass: 'train' }],
    },
    {
      id: 'chl_05', num: 52, title: 'Two-Wheel Trickster', category: 'challenge',
      description: 'Jump on a Viper 900R motorcycle and blaze across 3 avenues.',
      district: 'downtown', startX: loc(68, 82).x, startY: loc(68, 82).y, rewardCash: 2800, rewardXp: 240,
      objectives: [
        { type: 'drive_vehicle', label: 'Mount a motorcycle', vehicleClass: 'motorcycle' },
        { type: 'race', label: 'Hit downtown avenue gates', checkpoints: [loc(64, 64), loc(80, 80), loc(96, 64)] },
      ],
    },

    // ==================== 3 SECRET MISSIONS ====================
    {
      id: 'sec_01', num: 53, title: 'Secret: Ghost of Chiliad', category: 'secret',
      description: 'Hidden legend of a golden summit relic guarded by thin mountain air.',
      district: 'mountains', startX: loc(134, 22).x, startY: loc(134, 22).y, rewardCash: 12000, rewardXp: 800,
      rewardItem: 'Chiliad Relic',
      objectives: [{ type: 'goto', label: 'Reach the unmarked snowy summit peak', x: loc(134, 22).x, y: loc(134, 22).y, radius: 60 }],
    },
    {
      id: 'sec_02', num: 54, title: 'Secret: Midnight Harbor Smuggler', category: 'secret',
      description: 'A quiet drop hidden behind Maritime Supply at the far south pier.',
      district: 'harbor', startX: loc(73, 134).x, startY: loc(73, 134).y, rewardCash: 10000, rewardXp: 700,
      rewardItem: 'Smuggler Compass',
      objectives: [{ type: 'goto', label: 'Investigate the far south pier', x: loc(73, 134).x, y: loc(73, 134).y, radius: 65 }],
    },
    {
      id: 'sec_03', num: 55, title: 'Secret: Wings Over Los Pixelos', category: 'secret',
      description: 'Prove you own the skies by flying from the airport straight over Maze Tower.',
      district: 'airport', startX: loc(98, 129).x, startY: loc(98, 129).y, rewardCash: 15000, rewardXp: 1000,
      rewardItem: 'Golden Aviator Wings',
      objectives: [
        { type: 'drive_vehicle', label: 'Pilot an airplane or helicopter', vehicleClass: 'airplane' },
        { type: 'goto', label: 'Fly directly over Downtown Tower', x: office.x, y: office.y, radius: 110 },
      ],
    },
  ];

  return missions;
}

export const MISSION_CATEGORY_LABELS: Record<MissionCategory, string> = {
  story: 'Main Story',
  side: 'Side',
  driving: 'Driving',
  delivery: 'Delivery',
  racing: 'Racing',
  exploration: 'Exploration',
  social: 'Social',
  challenge: 'Challenge',
  secret: 'Secret',
};
