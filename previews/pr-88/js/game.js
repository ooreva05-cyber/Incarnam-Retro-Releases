
    let currentScene = 'MAIN_MENU';
    const SAVE_KEY = 'incarnam_rpg_save_v6';
    let memoryFallbackSave = null, activeBagFilter = 'all', pendingActionConfirmation = null;
    const MAX_LEVEL = 200, EXPLORATION_ZOOM = 1.45, WALK_SPEED_PX = 2.2, OW_ZOOM_MIN = 1.25, OW_ZOOM_MAX = 1.9;
    const TEMPLE_CENTER = { x: 22, y: 116 }, TEMPLE_HALF_SIZE = 10;

    const STATUE_CONFIG = {
      iop:      { statueX: 18, statueY: 119, spawnX: 19, spawnY: 119, label: 'Statue de Iop', prop: 'statue_iop', accent: '#ef4444' },
      eniripsa: { statueX: 18, statueY: 113, spawnX: 18, spawnY: 114, label: "Statue d'Eniripsa", prop: 'statue_eniripsa', accent: '#ec4899' },
      cra:      { statueX: 25, statueY: 113, spawnX: 25, spawnY: 114, label: 'Statue de Crâ', prop: 'statue_cra', accent: '#22c55e' }
    };

    const AUBERGE_BOUNDS = { minX: 64, maxX: 66, minY: 66, maxY: 70 }, AUBERGE_SUN_POS = { x: 67, y: 68 };
    const OVERWORLD_PORTALS = [{ x: AUBERGE_SUN_POS.x, y: AUBERGE_SUN_POS.y, instanceId: 'auberge_incarnam', label: "Auberge d'Incarnam" }];
    const ZAAPS_LIST = [
      { id: 'temple',    name: 'Temple Céleste',            x: 29,  y: 96,  standX: 29,  standY: 97, flash: 0 },
      { id: 'champs',    name: 'Plaines des Champs (Nord)', x: 30,  y: 54,  standX: 31,  standY: 55,  flash: 0 },
      { id: 'lac',       name: 'Rivage du Lac',             x: 84,  y: 78,  standX: 84,  standY: 79,  flash: 0 },
      { id: 'cimetiere', name: 'Le Cimetière',              x: 133, y: 85,  standX: 134, standY: 86,  flash: 0 }
    ];
    let zaaps_decouverts = {};

    const INVENTORY_SLOT_COUNT = 64;
    const classesData = {
      iop: {
        id: 'iop', name: 'Iop', role: 'Guerrier', classTitle: 'Le cœur d’Iop', classDescription: 'Une classe de guerriers. Leurs sorts offensifs leurs permettent de faire d’énormes dégâts.', icon: '⚔️', baseHp: 45, pa: 5, pm: 2, defaultTunic: '#dc2626', defaultCape: '#7f1d1d',
        spells: [
          { id: 'bond',                name: 'Bond',                 icon: '🌀', kind: 'teleport', elem: 'Air', statKey: 'agilite',        obtainLevel: 1,   cost: [6,5,5,5,5,5], poVals: [[1,2],[1,2],[1,3],[1,4],[1,5],[1,6]], mod: false, vals: [[2,2],[2,2],[3,3],[4,4],[5,5],[6,6]], desc: 'Téléporte le lanceur sur une case libre à portée.' },
          { id: 'intimidation',        name: 'Intimidation',         icon: '💢', kind: 'damage',   elem: 'Air', statKey: 'agilite',      obtainLevel: 1,   cost: [4,4,3,3,3,2], poVals: [[1,1],[1,1],[1,1],[1,1],[1,1],[1,1]], mod: false, vals: [[1,2],[2,3],[3,4],[4,5],[5,6],[5,9]], push: [1,2,2,3,3,4], lineOnly: true, desc: 'Dégâts Air et fait reculer la cible ; dégâts de poussée si elle est bloquée.' },
          { id: 'pression',            name: 'Pression',             icon: '⚔️', kind: 'damage',   elem: 'Terre',  statKey: 'force',        obtainLevel: 1,   cost: [5,5,4,4,3,2], poVals: [[1,2],[1,2],[1,2],[1,2],[1,2],[1,2]], mod: false, vals: [[5,9],[6,10],[6,10],[7,11],[8,12],[9,13]], desc: 'Frappe de puissance Terre à courte portée.' },
          { id: 'compulsion',          name: 'Compulsion',           icon: '🌀', kind: 'damage',   elem: 'Terre',  statKey: 'force',        obtainLevel: 3,   cost: [4,4,3,3,3,2], poVals: [[0,1],[0,1],[0,1],[0,1],[0,1],[0,1]], mod: false, vals: [[6,10],[7,11],[8,12],[9,13],[10,14],[12,16]], desc: 'Onde de force Terre au prix d’un effort douloureux.' },
          { id: 'epee_divine',         name: 'Épée Divine',          icon: '🗡️', kind: 'damage',   elem: 'Feu',    statKey: 'intelligence', obtainLevel: 6,   cost: [5,5,5,5,4,3], poVals: [[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]], mod: false, vals: [[8,12],[9,13],[10,14],[11,15],[12,16],[14,18]], zone: { type: 'cross', size: 1, center: 'self' }, desc: 'Lame enflammée autour du lanceur, augmente ses dommages.' },
          { id: 'epee_destin',         name: 'Épée du Destin',       icon: '🗡️', kind: 'damage',   elem: 'Feu',    statKey: 'intelligence', obtainLevel: 9,   cost: [6,6,5,5,5,4], poVals: [[1,1],[1,1],[1,1],[1,1],[1,1],[1,1]], mod: false, vals: [[10,14],[11,15],[12,16],[13,17],[14,18],[16,20]], lineOnly: true, castPerTurn: 2, zone: { type: 'line', size: Infinity }, desc: 'Frappe en ligne et peut toucher plusieurs ennemis.' },
          { id: 'guide_bravoure',      name: 'Guide de Bravoure',    icon: '📜', kind: 'buff',     elem: 'Terre', statKey: 'force',        obtainLevel: 13,  cost: 2, poVals: [[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]], mod: false, buff: { type: 'dommages', vals: [2,3,4,5,6,10], turns: 2 }, lineOfSight: false, desc: 'Augmente les dommages du lanceur et de ses alliés.' },
          { id: 'amplification',       name: 'Amplification',        icon: '📜', kind: 'buff',     elem: 'Terre', statKey: 'force',        obtainLevel: 17,  cost: 1, poVals: [[0,1],[0,1],[0,1],[0,1],[0,1],[0,1]], mod: false, buff: { type: 'dommages', vals: [2,3,4,5,8,12], turns: 1 }, lineOfSight: false, desc: 'Augmente les dommages infligés pendant le tour.' },
          { id: 'epee_destructrice',   name: 'Épée Destructrice',    icon: '🗡️', kind: 'damage',   elem: 'Feu',    statKey: 'intelligence', obtainLevel: 21,  cost: [6,6,6,6,5,4], poVals: [[1,2],[1,2],[1,2],[1,2],[1,2],[1,2]], mod: false, vals: [[12,16],[13,17],[14,18],[15,19],[16,20],[18,22]], lineOnly: true, desc: 'Frappe Feu dévastatrice en ligne.' },
          { id: 'couper',              name: 'Couper',               icon: '⛓️', kind: 'damage',   elem: 'Terre',  statKey: 'force',        obtainLevel: 26,  cost: [5,5,5,4,4,3], poVals: [[1,2],[1,2],[1,3],[1,3],[1,3],[1,3]], mod: true, vals: [[3,8],[4,9],[5,10],[6,11],[8,13],[11,16]], retrait_pm: [1,1,1,1,2,2], lineOnly: true, desc: 'Entaille Terre qui ralentit la cible (Retrait PM).' },
          { id: 'souffle',             name: 'Souffle',              icon: '🌪️', kind: 'damage',   elem: 'Terre',  statKey: 'force',        obtainLevel: 31,  cost: [3,3,3,3,3,2], poVals: [[2,3],[2,4],[2,5],[2,6],[2,7],[2,8]], mod: false, vals: [[8,12],[9,13],[10,14],[11,15],[12,16],[14,18]], push: 1, pushFromCenter: true, zone: { type: 'cross', size: 1 }, desc: 'Coup de vent Terre qui repousse la zone ciblée.' },
          { id: 'vitalite',            name: 'Vitalité',             icon: '📜', kind: 'buff',     elem: 'Terre', statKey: 'force',        obtainLevel: 36,  cost: [4,4,4,4,4,3], poVals: [[0,1],[0,1],[0,1],[0,1],[0,1],[0,1]], mod: false, buff: { type: 'vitalite', vals: [90,110,130,150,180,300], turns: 20 }, lineOnly: true, lineOfSight: false, desc: 'Augmente la vitalité du lanceur.' },
          { id: 'epee_jugement',       name: 'Épée du Jugement',     icon: '🗡️', kind: 'damage',   elem: 'Air',    statKey: 'agilite',      obtainLevel: 42,  cost: [6,6,6,5,5,4], poVals: [[1,3],[1,3],[1,3],[1,3],[1,3],[1,3]], mod: false, vals: [[10,14],[11,15],[12,16],[13,17],[14,18],[16,20]], steal: true, lineOfSight: false, desc: 'Frappe Air qui vole de la vie à la cible.' },
          { id: 'puissance',           name: 'Puissance',            icon: '📜', kind: 'buff',     elem: 'Feu', statKey: 'force',        obtainLevel: 48,  cost: [6,6,6,6,5,4], poVals: [[0,1],[0,1],[0,1],[0,1],[0,1],[0,2]], mod: false, buff: { type: 'puissance', vals: [20,32,45,55,70,100], turns: 3 }, lineOnly: true, desc: 'Augmente les dommages en pourcentage.' },
          { id: 'mutilation',          name: 'Mutilation',           icon: '💢', kind: 'damage',   elem: 'Terre',  statKey: 'force',        obtainLevel: 54,  cost: [3,3,3,3,2,2], poVals: [[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]], mod: false, vals: [[14,18],[15,19],[16,20],[17,21],[18,22],[20,24]], selfPct: 1, castPerTurn: 4, lineOfSight: false, desc: 'Augmente les dommages, mais fait perdre de la vie.' },
          { id: 'tempete_puissance',   name: 'Tempête de Puissance', icon: '🌪️', kind: 'damage',   elem: 'Feu',    statKey: 'intelligence', obtainLevel: 60,  cost: [4,4,4,3,3,3], poVals: [[3,4],[3,4],[3,4],[3,4],[3,4],[3,5]], mod: false, vals: [[21,25],[24,28],[27,31],[31,35],[36,40],[36,40]], castPerTarget: 3, desc: 'Dégâts de Feu en zone (frappe une cible pour l’instant).' },
          { id: 'epee_celeste',        name: 'Épée Céleste',         icon: '🗡️', kind: 'damage',   elem: 'Feu',    statKey: 'intelligence', obtainLevel: 70,  cost: [6,6,6,5,4,4], poVals: [[0,3],[0,3],[0,3],[0,3],[0,3],[0,4]], mod: false, vals: [[18,22],[19,23],[20,24],[21,25],[22,26],[24,28]], lineOnly: true, zone: { type: 'circle', size: 2 }, desc: 'Éclairs de Feu sur la zone ciblée.' },
          { id: 'concentration',       name: 'Concentration',        icon: '⚔️', kind: 'damage',   elem: 'Terre',  statKey: 'force',        obtainLevel: 80,  cost: 2, poVals: [[1,1],[1,1],[1,1],[1,1],[1,1],[1,1]], mod: false, vals: [[2,10],[4,12],[6,14],[6,14],[9,17],[13,21]], lineOnly: true, castPerTarget: 3, desc: 'Dégâts Terre économiques en PA.' },
          { id: 'epee_iop',            name: 'Épée de Iop',          icon: '🗡️', kind: 'damage',   elem: 'Terre',  statKey: 'force',        obtainLevel: 90,  cost: [6,6,5,5,5,4], poVals: [[1,3],[1,4],[1,4],[1,4],[1,4],[1,4]], mod: true, vals: [[25,30],[26,31],[27,32],[28,33],[29,34],[31,36]], lineOnly: true, castPerTurn: 2, zone: { type: 'cross', size: 3 }, desc: 'Frappe croisée Terre sur plusieurs ennemis.' },
          { id: 'colere_iop',          name: 'Colère de Iop',        icon: '💥', kind: 'damage',   elem: 'Terre',  statKey: 'force',        obtainLevel: 100, cost: 7, poVals: [[1,1],[1,1],[1,1],[1,1],[1,1],[1,1]], mod: false, vals: [[43,62],[44,63],[45,64],[46,65],[47,66],[51,70]], cooldown: 4, desc: 'Sort ultime Terre, gagne en puissance à chaque relance.' }
        ]
      },
      eniripsa: {
        id: 'eniripsa', name: 'Eniripsa', role: 'Soigneur', classTitle: 'Les mains d’Eniripsa', classDescription: 'Une classe de guérisseurs. Ils utilisent leurs sorts pour soigner et booster leurs alliés.', icon: '🧚', baseHp: 45, pa: 5, pm: 2, defaultTunic: '#ec4899', defaultCape: '#9d174d',
        spells: [
          { id: 'mot_interdit',        name: 'Mot Interdit',          icon: '🔥', kind: 'damage', elem: 'Feu',    statKey: 'intelligence', obtainLevel: 1,   cost: [6,6,5,5,4,3], poVals: [[1,4],[1,4],[1,4],[1,4],[1,4],[1,4]], mod: true, vals: [[3,8],[4,9],[5,10],[6,11],[8,13],[11,16]], desc: 'Attaque Feu très puissante pour une Eniripsa.' },
          { id: 'mot_frayeur',         name: 'Mot de Frayeur',        icon: '👻', kind: 'push',   elem: 'Air', statKey: 'intelligence', obtainLevel: 1,   cost: [3,3,2,2,2,1], poVals: [[1,1],[1,2],[1,2],[1,3],[1,4],[1,5]], mod: true, push: 1, lineOnly: true, castPerTarget: 3, desc: 'Fait reculer un ennemi d’une case.' },
          { id: 'mot_curatif',         name: 'Mot Curatif',           icon: '💚', kind: 'heal',   elem: 'Feu', statKey: 'intelligence', obtainLevel: 1,   cost: [6,6,5,5,4,3], poVals: [[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]], mod: false, vals: [[5,11],[7,13],[9,15],[11,17],[13,19],[17,25]], castPerTurn: 1, lineOfSight: false, desc: 'Rend des points de vie au lanceur.' },
          { id: 'mot_soignant',        name: 'Mot Soignant',          icon: '💚', kind: 'heal',   elem: 'Feu', statKey: 'intelligence', obtainLevel: 3,   cost: [4,4,4,3,3,2], poVals: [[1,3],[1,3],[1,4],[1,5],[1,6],[1,8]], mod: true, vals: [[3,6],[4,7],[5,8],[6,9],[8,11],[11,14]], castPerTarget: 3, desc: 'Soigne un allié à distance.' },
          { id: 'mot_blessant',        name: 'Mot Blessant',          icon: '💠', kind: 'damage', elem: 'Air',    statKey: 'agilite',      obtainLevel: 6,   cost: 3, poVals: [[1,3],[1,4],[1,5],[1,6],[1,7],[1,8]], mod: true, vals: [[8,10],[9,11],[10,12],[11,13],[12,14],[16,18]], desc: 'Occasionne des dommages de type Air.' },
          { id: 'mot_stimulant',       name: 'Mot Stimulant',         icon: '⚡', kind: 'buff',   elem: 'Feu', statKey: 'intelligence', obtainLevel: 9,   cost: [3,2,2,2,2,2], poVals: [[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]], mod: false, buff: { type: 'pa', vals: [1,2,2,2,2,2], turns: 3 }, selfPct: 10, cooldown: 5, zone: { type: 'cross', size: 2, center: 'self' }, desc: '+PA au lanceur, mais lui fait perdre 10% de sa vie.' },
          { id: 'mot_prevention',      name: 'Mot de Prévention',     icon: '🛡️', kind: 'shield', elem: 'Terre', statKey: 'intelligence', obtainLevel: 13,  cost: [4,4,4,3,3,3], poVals: [[0,1],[0,2],[0,3],[0,4],[0,6],[0,7]], mod: true, vals: [[9,9],[12,12],[16,16],[20,20],[23,23],[30,30]], lineOnly: true, lineOfSight: false, cooldown: 10, desc: 'Réduit les dommages subis (bouclier).' },
          { id: 'mot_drainant',        name: 'Mot Drainant',          icon: '⚡', kind: 'debuff', elem: 'Feu', statKey: 'intelligence', obtainLevel: 17,  cost: [3,3,3,3,3,2], poVals: [[1,1],[1,3],[1,5],[1,7],[1,10],[1,12]], mod: true, retrait_pa: [2,2,3,3,3,3], selfPct: 2, castPerTarget: 1, desc: 'Retire des PA à l’ennemi, mais blesse le lanceur.' },
          { id: 'mot_revital',         name: 'Mot Revitalisant',      icon: '💚', kind: 'heal',   elem: 'Feu', statKey: 'intelligence', obtainLevel: 21,  cost: [3,3,3,3,2,2], poVals: [[0,4],[0,4],[0,4],[0,4],[0,4],[0,4]], mod: true, vals: [[1,5],[1,6],[1,7],[1,8],[1,9],[7,11]], castPerTurn: 3, zone: { type: 'circle', size: 2 }, desc: 'Soigne une zone autour de la cible (soigne le lanceur).' },
          { id: 'mot_regeneration',    name: 'Mot de Régénération',   icon: '💚', kind: 'heal',   elem: 'Feu', statKey: 'intelligence', obtainLevel: 26,  cost: 3, poVals: [[0,0],[0,0],[0,1],[0,1],[0,2],[0,3]], mod: false, vals: [[1,4],[1,4],[1,4],[1,4],[1,4],[3,6]], lineOnly: true, castPerTarget: 1, desc: 'Permet au lanceur de se régénérer.' },
          { id: 'mot_epine',           name: 'Mot d’Epine',       icon: '🌵', kind: 'buff',   elem: 'Terre', statKey: 'intelligence', obtainLevel: 31,  cost: 2, poVals: [[0,1],[0,1],[0,1],[0,1],[0,1],[0,1]], mod: false, buff: { type: 'renvoi', vals: [3,4,5,6,7,9], turns: 2 }, lineOnly: true, lineOfSight: false, castPerTurn: 1, cooldown: 3, desc: 'Renvoie une partie des dommages subis.' },
          { id: 'mot_jouvence',        name: 'Mot de Jouvence',       icon: '🌟', kind: 'utilitaire', elem: 'Terre', statKey: 'intelligence', obtainLevel: 36, cost: [6,6,5,5,4,3], poVals: [[0,1],[0,2],[0,4],[0,6],[0,10],[0,11]], mod: true, desc: 'Enlève les envoûtements lancés sur un allié.' },
          { id: 'mot_vampirique',      name: 'Mot Vampirique',        icon: '🩸', kind: 'damage', elem: 'Eau',    statKey: 'chance',       obtainLevel: 42,  cost: 4, poVals: [[0,4],[0,4],[0,4],[0,4],[0,4],[0,4]], mod: true, vals: [[17,22],[18,24],[19,26],[20,28],[21,30],[31,40]], steal: true, lineOnly: true, castPerTarget: 2, desc: 'Blesse un ennemi et vole un peu de sa vie.' },
          { id: 'mot_sacrifice',       name: 'Mot de Sacrifice',      icon: '💚', kind: 'utilitaire', elem: 'Feu', statKey: 'intelligence', obtainLevel: 48, cost: [6,5,5,5,5,4], poVals: [[1,3],[1,4],[1,4],[1,4],[1,5],[1,6]], mod: false, castPerTarget: 2, desc: 'Sacrifie des PDV pour soigner un allié (nécessite des alliés).' },
          { id: 'mot_amitie',          name: 'Mot d’Amitié',      icon: '🐇', kind: 'summon', elem: 'Feu', statKey: 'intelligence', obtainLevel: 54,  cost: 4, poVals: [[1,1],[1,1],[1,1],[1,1],[1,1],[1,3]], mod: false, cooldown: 11, desc: 'Invoque un Lapino Guérisseur (invocations bientôt disponibles).' },
          { id: 'mot_immobilisation',  name: 'Mot d’Immobilisation', icon: '⏳', kind: 'debuff', elem: 'Eau', statKey: 'intelligence', obtainLevel: 60,  cost: [6,5,5,5,4,3], poVals: [[1,4],[1,4],[1,5],[1,7],[1,7],[1,8]], mod: true, retrait_pm: 4, castPerTurn: 1, cooldown: 10, desc: 'Empêche la cible de se déplacer (Retrait PM).' },
          { id: 'mot_envol',           name: 'Mot d’Envol',       icon: '🪽', kind: 'buff',   elem: 'Air', statKey: 'intelligence', obtainLevel: 70,  cost: [3,3,2,2,1,1], poVals: [[0,1],[0,1],[0,1],[0,1],[0,1],[0,1]], mod: false, buff: { type: 'po', vals: [1,2,2,2,3,3], turns: 1 }, lineOnly: true, castPerTurn: 1, desc: 'Augmente la portée du lanceur.' },
          { id: 'mot_silence',         name: 'Mot de Silence',        icon: '🔇', kind: 'debuff', elem: 'Feu', statKey: 'intelligence', obtainLevel: 80,  cost: [6,5,5,5,4,3], poVals: [[0,1],[0,1],[0,1],[0,1],[0,1],[0,1]], mod: false, retrait_pa: [3,3,4,4,5,5], cooldown: 3, zone: { type: 'circle', size: 2 }, desc: 'Retire des PA à tous ceux qui se trouvent dans la zone.' },
          { id: 'mot_altruisme',       name: 'Mot d’Altruisme',   icon: '💚', kind: 'heal',   elem: 'Feu', statKey: 'intelligence', obtainLevel: 90,  cost: 6, poVals: [[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]], mod: false, vals: [[30,50],[40,65],[50,80],[60,95],[70,110],[80,125]], cooldown: 11, zone: { type: 'circle', size: Infinity, center: 'self' }, desc: 'Soigne le lanceur et tous ses alliés.' },
          { id: 'mot_reconstitution',  name: 'Mot de Reconstitution', icon: '💚', kind: 'heal',   elem: 'Feu', statKey: 'intelligence', obtainLevel: 100, cost: [8,7,7,7,6,4], poVals: [[0,4],[0,5],[0,5],[0,5],[0,6],[0,7]], mod: true, vals: [[101,200],[101,200],[151,250],[201,300],[301,400],[401,500]], lineOnly: true, cooldown: 10, desc: 'Restaure de façon conséquente la vie.' }
        ]
      },
      cra: {
        id: 'cra', name: 'Crâ', role: 'Archer', classTitle: 'L’étendue de Crâ', classDescription: 'Une classe d’archers. Ils sont spécialisés dans les attaques à distance.', icon: '🏹', baseHp: 45, pa: 5, pm: 2, defaultTunic: '#16a34a', defaultCape: '#14532d',
        spells: [
          { id: 'fleche_recul',        name: 'Flèche de Recul',       icon: '🏹', kind: 'damage', elem: 'Air',    statKey: 'agilite',      obtainLevel: 1,   cost: 4, poVals: [[1,3],[1,4],[1,5],[1,6],[1,7],[1,8]], mod: false, vals: [[11,14],[12,15],[13,16],[14,17],[15,18],[18,21]], push: [3,3,3,3,3,4], lineOnly: true, castPerTarget: 1, desc: 'Dommages Air et pousse la cible.' },
          { id: 'fleche_empoisonnee',  name: 'Flèche Empoisonnée',    icon: '☠️', kind: 'damage', elem: 'Terre', statKey: 'force',        obtainLevel: 1,   cost: 4, poVals: [[2,5],[2,6],[2,7],[2,8],[2,9],[2,10]], mod: true, vals: [[2,3],[3,4],[4,5],[5,6],[6,7],[9,10]], damageTurns: 2, castPerTarget: 1, desc: 'Dommages Terre sur plusieurs tours.' },
          { id: 'fleche_magique',      name: 'Flèche Magique',        icon: '🎯', kind: 'damage', elem: 'Feu',    statKey: 'intelligence', obtainLevel: 1,   cost: 4, poVals: [[1,7],[1,8],[1,9],[1,10],[1,11],[1,12]], mod: true, vals: [[9,11],[10,12],[11,13],[12,14],[13,15],[20,22]], castPerTarget: 2, desc: 'Dommages Feu et vole la portée de la cible.' },
          { id: 'fleche_glacee',       name: 'Flèche Glacée',         icon: '❄️', kind: 'damage', elem: 'Feu',    statKey: 'intelligence', obtainLevel: 3,   cost: 3, poVals: [[1,5],[1,6],[1,7],[1,8],[1,9],[1,10]], mod: true, vals: [[4,6],[5,7],[6,8],[7,9],[8,10],[9,10]], retrait_pa: 2, castPerTarget: 2, desc: 'Dommages Feu et retire des PA.' },
          { id: 'fleche_enflammee',    name: 'Flèche Enflammée',      icon: '🔥', kind: 'damage', elem: 'Feu',    statKey: 'intelligence', obtainLevel: 6,   cost: 4, poVals: [[1,3],[1,4],[1,5],[1,6],[1,7],[1,8]], mod: true, vals: [[13,15],[14,16],[15,17],[16,18],[17,19],[21,23]], push: 1, lineOnly: true, castPerTurn: 2, zone: { type: 'line', size: 4 }, desc: 'Dommages Feu en ligne et pousse les cibles.' },
          { id: 'tir_eloigne',         name: 'Tir Éloigné',           icon: '📜', kind: 'buff',   elem: 'Air', statKey: 'agilite',      obtainLevel: 9,   cost: 2, poVals: [[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]], mod: false, buff: { type: 'po', vals: [1,2,3,4,5,6], turns: 3 }, lineOnly: true, cooldown: 5, desc: 'Augmente la portée du lanceur.' },
          { id: 'fleche_expiation',    name: 'Flèche d’Expiation', icon: '💧', kind: 'damage', elem: 'Eau',    statKey: 'chance',       obtainLevel: 13,  cost: 4, poVals: [[8,10],[8,10],[8,10],[8,10],[8,10],[8,10]], mod: true, vals: [[23,25],[25,27],[27,29],[29,31],[31,33],[37,39]], cooldown: 3, desc: 'Dommages Eau à très longue portée.' },
          { id: 'oeil_taupe',          name: 'Œil de Taupe',          icon: '🦉', kind: 'damage', elem: 'Eau',    statKey: 'chance',       obtainLevel: 17,  cost: 3, poVals: [[1,5],[1,6],[1,7],[1,8],[1,9],[1,10]], mod: true, vals: [[8,10],[9,11],[10,12],[11,13],[12,14],[15,17]], steal: true, cooldown: 4, zone: { type: 'circle', size: 2 }, desc: 'Vole de la vie (Eau) autour de la cible et réduit sa portée.' },
          { id: 'tir_critique',        name: 'Tir Critique',          icon: '📜', kind: 'buff',   elem: 'Air', statKey: 'agilite',      obtainLevel: 21,  cost: 2, poVals: [[0,1],[0,2],[0,3],[0,4],[0,5],[0,6]], mod: true, buff: { type: 'crit', vals: [9,10,11,12,13,14], turns: 3 }, cooldown: 5, desc: 'Augmente la probabilité de coup critique.' },
          { id: 'fleche_immobilisation', name: 'Flèche d’Immobilisation', icon: '💧', kind: 'damage', elem: 'Eau', statKey: 'chance',   obtainLevel: 26,  cost: 2, poVals: [[1,5],[1,6],[1,7],[1,8],[1,9],[1,10]], mod: true, vals: [[3,4],[4,5],[5,6],[6,7],[7,8],[9,10]], retrait_pm: 1, castPerTarget: 2, desc: 'Dommages Eau et vole des PM à la cible.' },
          { id: 'fleche_punitive',     name: 'Flèche Punitive',       icon: '🎯', kind: 'damage', elem: 'Terre',  statKey: 'force',        obtainLevel: 31,  cost: 4, poVals: [[6,8],[6,8],[6,8],[6,8],[6,8],[6,8]], mod: true, vals: [[15,17],[17,19],[19,21],[23,25],[25,27],[31,33]], cooldown: 2, desc: 'Dommages Terre lourds à longue portée.' },
          { id: 'tir_puissant',        name: 'Tir Puissant',          icon: '📜', kind: 'buff',   elem: 'Feu', statKey: 'agilite',      obtainLevel: 36,  cost: 3, poVals: [[0,1],[0,2],[0,3],[0,4],[0,5],[0,6]], mod: true, buff: { type: 'puissance', vals: [110,120,130,140,150,250], turns: 2 }, cooldown: 6, desc: 'Augmente les dommages des sorts et des armes.' },
          { id: 'fleche_harcelante',   name: 'Flèche Harcelante',     icon: '🏹', kind: 'damage', elem: 'Air',    statKey: 'agilite',      obtainLevel: 42,  cost: 3, poVals: [[1,7],[1,8],[1,9],[1,10],[1,11],[1,12]], mod: true, vals: [[5,7],[6,8],[7,9],[8,10],[9,11],[13,15]], lineOfSight: false, castPerTarget: 2, desc: 'Dommages Air sans ligne de vue.' },
          { id: 'fleche_cinglante',    name: 'Flèche Cinglante',      icon: '🎯', kind: 'damage', elem: 'Terre',  statKey: 'force',        obtainLevel: 48,  cost: 3, poVals: [[1,5],[1,6],[1,7],[1,8],[1,9],[1,10]], mod: true, vals: [[6,7],[7,8],[8,9],[9,10],[10,11],[13,14]], retrait_pm: [2,2,2,2,2,3], castPerTarget: 1, desc: 'Dommages Terre et retire des PM.' },
          { id: 'fleche_persecutrice', name: 'Flèche Persécutrice',   icon: '🏹', kind: 'damage', elem: 'Air',    statKey: 'agilite',      obtainLevel: 54,  cost: 3, poVals: [[5,8],[5,8],[5,8],[5,8],[5,8],[5,8]], mod: true, vals: [[2,4],[3,5],[4,6],[5,7],[6,8],[11,13]], lineOnly: true, castPerTarget: 2, desc: 'Dommages Air et Feu.' },
          { id: 'fleche_destructrice', name: 'Flèche Destructrice',   icon: '🎯', kind: 'damage', elem: 'Terre',  statKey: 'force',        obtainLevel: 60,  cost: 4, poVals: [[5,8],[5,8],[5,8],[5,8],[5,8],[5,8]], mod: true, vals: [[13,15],[15,17],[17,19],[19,21],[21,23],[26,28]], castPerTarget: 2, desc: 'Dommages Terre et réduit les dommages de la cible.' },
          { id: 'fleche_absorbante',   name: 'Flèche Absorbante',     icon: '🩸', kind: 'damage', elem: 'Air',    statKey: 'agilite',      obtainLevel: 70,  cost: 4, poVals: [[5,8],[5,8],[5,8],[5,8],[5,8],[5,8]], mod: true, vals: [[13,15],[15,17],[17,19],[19,21],[21,23],[26,28]], steal: true, castPerTarget: 2, desc: 'Vole de la vie dans l’élément Air.' },
          { id: 'fleche_ralentissante', name: 'Flèche Ralentissante', icon: '❄️', kind: 'damage', elem: 'Eau',    statKey: 'chance',       obtainLevel: 80,  cost: 5, poVals: [[1,8],[1,8],[1,8],[1,8],[1,8],[1,8]], mod: true, vals: [[13,15],[15,17],[17,19],[19,21],[21,23],[26,28]], retrait_pa: 2, lineOnly: true, castPerTurn: 2, zone: { type: 'circle', size: 2 }, desc: 'Dommages Eau en zone et retire des PA.' },
          { id: 'fleche_explosive',    name: 'Flèche Explosive',      icon: '💥', kind: 'damage', elem: 'Feu',    statKey: 'intelligence', obtainLevel: 90,  cost: 4, poVals: [[1,8],[1,8],[1,8],[1,8],[1,8],[1,8]], mod: true, vals: [[21,25],[25,29],[29,33],[33,37],[37,41],[45,49]], zone: { type: 'circle', size: 2 }, desc: 'Dommages de Feu en zone cercle autour de la cible.' },
          { id: 'maitrise_arc',        name: 'Maîtrise de l’Arc', icon: '📜', kind: 'buff',   elem: 'Air', statKey: 'agilite',      obtainLevel: 100, cost: 2, poVals: [[0,1],[0,1],[0,1],[0,1],[0,1],[0,1]], mod: true, buff: { type: 'puissance', vals: [30,40,50,60,80,100], turns: 3 }, desc: 'Augmente les dommages à l’arc.' }
        ]
      }
    };

    const ELEMENT_ICONS = { Terre: '🪨', Feu: '🔥', Eau: '💧', Air: '🌀' };
    const DOFUS_ICON_DEFS = {
      vitalite:     { bg: '#dc2626', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C7 16.5 3.5 13.4 3.5 9.7 3.5 7 5.6 5 8.1 5c1.6 0 3 .8 3.9 2.1C12.9 5.8 14.3 5 15.9 5c2.5 0 4.6 2 4.6 4.7 0 3.7-3.5 6.8-8.5 10.8z" fill="#fff"/></svg>' },
      force:        { bg: '#8a5a2b', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 17.5l-2-6 3.5-5.5 6-1.5 5 3.5 1 5.5-4 4.5-6.5 1z" fill="#fff"/><path d="M9 9.5l4-1.5 3.5 2.5.5 3.5-3.5 2-4-1z" fill="#8a5a2b" opacity=".55"/></svg>' },
      intelligence: { bg: '#ea580c', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c.6 3.2-3.4 5.2-3.4 8.8 0 2 1.5 3.4 3.4 3.4s3.4-1.5 3.4-3.4c0-1-.4-1.9-1-2.8 2.7 1.2 4.1 3.2 4.1 5.4 0 3.4-2.9 6.3-6.5 6.3s-6.5-2.9-6.5-6.3C5.5 8.4 11 6.6 12 2.5z" fill="#fff"/></svg>' },
      chance:       { bg: '#2563eb', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5c3 4 5.5 6.9 5.5 9.7a5.5 5.5 0 0 1-11 0c0-2.8 2.5-5.7 5.5-9.7z" fill="#fff"/></svg>' },
      agilite:      { bg: '#16a34a', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5h16M6 10.5h12M8 14.5h8M10 18.5h4" stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>' },
      pa:           { bg: '#d97706', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.7-5 2.7 1.1-5.5L4 8.7 9.6 8 12 3z" fill="#fff"/></svg>' },
      pm:           { bg: '#15803d', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10h9V5l7 7-7 7v-5H4v-4z" fill="#fff"/></svg>' },
      initiative:   { bg: '#64748b', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5" fill="#fff"/><path d="M12 7.5V12l3.2 1.9" stroke="#64748b" stroke-width="2" fill="none" stroke-linecap="round"/></svg>' },
      portee:       { bg: '#4f46e5', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5.5" stroke="#fff" stroke-width="2" fill="none"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>' },
      invocations:  { bg: '#a16207', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="7.5" cy="9" r="1.7" fill="#fff"/><circle cx="12" cy="7.2" r="1.7" fill="#fff"/><circle cx="16.5" cy="9" r="1.7" fill="#fff"/><path d="M12 11c2.9 0 5.2 2.1 5.2 4.5 0 1.7-1.4 2.7-2.8 2.3-1.6-.5-3.2-.5-4.8 0-1.4.4-2.8-.6-2.8-2.3C6.8 13.1 9.1 11 12 11z" fill="#fff"/></svg>' },
      critique:     { bg: '#dc2626', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5" stroke="#fff" stroke-width="2" fill="none"/><circle cx="12" cy="12" r="2.8" fill="#fff"/></svg>' },
      xp:           { bg: '#ca8a04', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l7-7 7 7M5 19l7-7 7 7" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
      puissance:    { bg: '#f59e0b', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L5 13h5l-1.5 9L19 10h-5.5L13 2z" fill="#fff"/></svg>' },
      dommages:     { bg: '#57534e', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10.5 13.5 8-10h3l-.2 3.2-9.6 8.8z" fill="#fff" stroke="#fff" stroke-width=".8" stroke-linejoin="round"/><path d="m11.1 13 8.6-9" stroke="#fff" stroke-width=".8"/><path d="m7.1 9.5 7.4 7.2-2.2 2.1-7.4-7.2z" fill="#fff" stroke="#fff" stroke-width="1" stroke-linejoin="round"/><path d="m7.1 13.2 3.8 3.7-4.1 4.1-3.8-3.7z" fill="#fff" stroke="#fff" stroke-width="1" stroke-linejoin="round"/><circle cx=\"3.5\" cy=\"18.8\" r=\"1.7\" fill=\"#fff\" stroke="#fff\" stroke-width=".8\"/></svg>' },
      soins:        { bg: '#059669', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C7 16.5 3.5 13.4 3.5 9.7 3.5 7 5.6 5 8.1 5c1.6 0 3 .8 3.9 2.1C12.9 5.8 14.3 5 15.9 5c2.5 0 4.6 2 4.6 4.7 0 3.7-3.5 6.8-8.5 10.8z" fill="#fff"/><path d="M11.2 8.6h1.6v2h2v1.6h-2v2h-1.6v-2h-2v-1.6h2v-2z" fill="#059669"/></svg>' },
      bouclier:     { bg: '#475569', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 2.4v5.3c0 4.6-3 7.9-7 9.8-4-1.9-7-5.2-7-9.8V5.4L12 3z" fill="#fff"/></svg>' },
      retrait_pa:   { bg: '#b91c1c', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="16" text-anchor="middle" font-size="9.5" font-weight="900" fill="#fff" font-family="Tahoma, sans-serif">PA</text></svg>' },
      res_pa:       { bg: '#1d4ed8', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="16" text-anchor="middle" font-size="9.5" font-weight="900" fill="#fff" font-family="Tahoma, sans-serif">PA</text></svg>' },
      retrait_pm:   { bg: '#a16207', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="16" text-anchor="middle" font-size="9.5" font-weight="900" fill="#fff" font-family="Tahoma, sans-serif">PM</text></svg>' },
      res_pm:       { bg: '#0e7490', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="16" text-anchor="middle" font-size="9.5" font-weight="900" fill="#fff" font-family="Tahoma, sans-serif">PM</text></svg>' },
      tacle:        { bg: '#7c3aed', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3.5h4v8.5a1.5 1.5 0 0 0 3 0V3.5h4v8.5a5.5 5.5 0 0 1-11 0V3.5z" fill="#fff"/><path d="M6.5 3.5h4v3.5h-4zM13.5 3.5h4v3.5h-4z" fill="#7c3aed"/></svg>' },
      fuite:        { bg: '#64748b', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5l-7 7 7 7" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' }
    };
    DOFUS_ICON_DEFS.dommages.svg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 2.5 22 5 11 16l-3.5 1L8.5 13z" fill="#fff" stroke="#fff" stroke-width=".8" stroke-linejoin="round"/><path d="m8.1 12.6 3.3 3.3-2.2 2.2-3.3-3.3z" fill="#fff" stroke="#fff" stroke-width="1" stroke-linejoin="round"/><path d="m6.2 14.8 3 3-4 4-3-3z" fill="#fff" stroke="#fff" stroke-width="1" stroke-linejoin="round"/><circle cx="3.4" cy="20.6" r="1.4" fill="#fff"/></svg>';
    function getIconSVG(name, square) {
      const d = DOFUS_ICON_DEFS[name] || DOFUS_ICON_DEFS.vitalite;
      return `<span class="dofus-icon" data-icon="${name}"><span class="di-gem${square ? ' di-sq' : ''}" style="background:${d.bg}">${d.svg}</span></span>`;
    }
    function elementIconHtml(elem) {
      return getIconSVG({ Terre: 'force', Feu: 'intelligence', Eau: 'chance', Air: 'agilite' }[elem] || 'force');
    }
    const ZONE_ICON_DEFS = {
      foret: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2L7 9h2.5L6 14h3l-3.5 5h13L15 14h3l-3.5-5H17L12 2z" fill="#15803d"/><rect x="11" y="19" width="2" height="3.5" fill="#6e4a23"/></svg>',
      prairie: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21c0-6 2-9 3.5-11M19 21c0-6-2-9-3.5-11M12 21V8" stroke="#65a30d" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>',
      champs: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22V6" stroke="#ca8a04" stroke-width="1.8" stroke-linecap="round"/><path d="M12 9C9.5 9 8 7.5 8 5c2.5 0 4 1.5 4 4zm0 0c2.5 0 4-1.5 4-4-2.5 0-4 1.5-4 4zM12 14c-2.5 0-4-1.5-4-4 2.5 0 4 1.5 4 4zm0 0c2.5 0 4-1.5 4-4-2.5 0-4 1.5-4 4zM12 19c-2.5 0-4-1.5-4-4 2.5 0 4 1.5 4 4zm0 0c2.5 0 4-1.5 4-4-2.5 0-4 1.5-4 4z" fill="#ca8a04"/></svg>',
      lac: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 14c2-2.5 4-2.5 6 0s4 2.5 6 0 4-2.5 6 0" stroke="#0284c7" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M3 19c2-2.5 4-2.5 6 0s4 2.5 6 0 4-2.5 6 0" stroke="#0284c7" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".55"/></svg>',
      cimetiere: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 21v-9.5a5 5 0 0 1 10 0V21" fill="#71717a"/><rect x="4.5" y="20" width="15" height="2.4" fill="#52525b"/><path d="M12 9.5V16M9.8 11.6h4.4" stroke="#e4e4e7" stroke-width="1.5" stroke-linecap="round"/></svg>',
      temple: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 8.5L12 4l7.5 4.5V10h-15V8.5z" fill="#e2e8f0"/><path d="M6.5 11.5h2.2V18H6.5zM10.9 11.5h2.2V18h-2.2zM15.3 11.5h2.2V18h-2.2z" fill="#e2e8f0"/><rect x="4.5" y="18.5" width="15" height="2.2" fill="#e2e8f0"/></svg>',
      void: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17.5a4 4 0 0 1 .6-7.9 5 5 0 0 1 9.7 1.4 3.4 3.4 0 0 1-.8 6.5H7z" fill="#e2e8f0"/></svg>',
      bridge: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="8" width="18" height="2.4" fill="#92400e"/><path d="M6.5 10.4v8M12 10.4v8M17.5 10.4v8" stroke="#92400e" stroke-width="2.2"/><rect x="3" y="15.5" width="18" height="2" fill="#a16207" opacity=".85"/></svg>',
      road: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 21c1-6 1-12 0-18M14.5 21c-1-6-1-12 0-18" stroke="#b45309" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M12 5.5V8M12 11v2.5M12 16.5V19" stroke="#b45309" stroke-width="1.6" stroke-linecap="round"/></svg>',
      white_island: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 17.5l-2-6 3.5-5.5 6-1.5 5 3.5 1 5.5-4 4.5-6.5 1z" fill="#e2e8f0"/><path d="M9 9.5l4-1.5 3.5 2.5.5 3.5-3.5 2-4-1z" fill="#cbd5e1"/></svg>',
      joueur: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a6.2 6.2 0 0 1 6.2 6.2C18.2 12.8 12 21 12 21S5.8 12.8 5.8 8.2A6.2 6.2 0 0 1 12 2z" fill="#dc2626"/><circle cx="12" cy="8.2" r="2.3" fill="#fff"/></svg>',
      zaap: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="#1d4ed8"/><circle cx="12" cy="12" r="5.2" fill="#60a5fa"/><circle cx="12" cy="12" r="2" fill="#fff"/></svg>'
    };
    function getZoneIconSVG(zone) {
      const svg = ZONE_ICON_DEFS[zone] || '';
      return svg ? `<span class="dofus-icon zone-icon">${svg}</span>` : '';
    }
    Object.values(classesData).forEach(cls => cls.spells.forEach(sp => {
      sp.castPerTurn = typeof sp.castPerTurn === 'number' ? sp.castPerTurn : null;
      sp.castPerTarget = typeof sp.castPerTarget === 'number' ? sp.castPerTarget : null;
      sp.cooldown = typeof sp.cooldown === 'number' ? sp.cooldown : null;
      sp.lineOnly = !!sp.lineOnly;
      sp.lineOfSight = sp.lineOfSight !== false;
    }));

    const CLOTHING_PALETTES = [
      { id: 'crimson', label: 'Rouge Iop', tunic: '#dc2626', cape: '#7f1d1d' },
      { id: 'cobalt',  label: 'Bleu Astrub', tunic: '#2563eb', cape: '#1e3a8a' },
      { id: 'emerald', label: 'Vert Crâ', tunic: '#16a34a', cape: '#14532d' },
      { id: 'rose',    label: 'Rose Eniripsa', tunic: '#ec4899', cape: '#9d174d' },
      { id: 'gold',    label: 'Or Solaire', tunic: '#d97706', cape: '#78350f' },
      { id: 'violet',  label: 'Ombre Violet', tunic: '#7c3aed', cape: '#4c1d95' },
      { id: 'slate',   label: 'Gris Corbeau', tunic: '#475569', cape: '#1e293b' },
      { id: 'ivory',   label: 'Blanc Céleste', tunic: '#e2e8f0', cape: '#64748b' }
    ];

    const EQUIP_SLOT_META = {
      arme:     { label: 'Arme',     slotType: 'arme' },     bouclier: { label: 'Bouclier', slotType: 'bouclier' },
      coiffe:   { label: 'Coiffe',  slotType: 'coiffe' },   cape:     { label: 'Cape',    slotType: 'cape' },
      collier:  { label: 'Collier', slotType: 'collier' },  anneau1:  { label: 'Anneau',  slotType: 'anneau' },
      anneau2:  { label: 'Anneau',  slotType: 'anneau' },   ceinture: { label: 'Ceinture',slotType: 'ceinture' },
      bottes:   { label: 'Bottes',  slotType: 'bottes' },   familier: { label: 'Familier',slotType: 'familier' },
      dofus1:   { label: 'Dofus',   slotType: 'dofus' },    dofus2:   { label: 'Dofus',   slotType: 'dofus' },
      dofus3:   { label: 'Dofus',   slotType: 'dofus' },    dofus4:   { label: 'Dofus',   slotType: 'dofus' },
      dofus5:   { label: 'Dofus',   slotType: 'dofus' },    dofus6:   { label: 'Dofus',   slotType: 'dofus' }
    };

    const DEFAULT_INVENTORY = [
      { id: 'epee_bois',    name: 'Épée en bois',          icon: '🗡️', cat: 'equip', slotType: 'arme',      qty: 1, lvl: 1, stats: { dommages: 2 }, desc: '+2 Dommages' },
      { id: 'bouclier_bois', name: 'Bouclier en bois',     icon: '🛡️', cat: 'equip', slotType: 'bouclier',  qty: 1, lvl: 1, stats: { bouclier: 5 }, desc: '+5 Bouclier' },
      { id: 'coiffe_piou',  name: 'Coiffe du Piou',        icon: '🎩', cat: 'equip', slotType: 'coiffe',   qty: 1, stats: { vitalite: 10, agilite: 10 }, desc: '+10 Vitalité, +10 Agilité' },
      { id: 'cape_bois',    name: 'Cape de Boisaille',     icon: '🧣', cat: 'equip', slotType: 'cape',     qty: 1, stats: { force: 10, puissance: 5 }, desc: '+10 Force, +5 Puissance' },
      { id: 'amu_bouftou',  name: 'Collier du Bouftou',    icon: '📿', cat: 'equip', slotType: 'collier',  qty: 1, stats: { intelligence: 10, soins: 3 }, desc: '+10 Intelligence, +3 Soins' },
      { id: 'anneau_vent',  name: 'Anneau Brise-Vent',     icon: '💍', cat: 'equip', slotType: 'anneau',   qty: 1, stats: { chance: 10, dommages: 3 }, desc: '+10 Chance, +3 Dommages' },
      { id: 'ceint_cuir',   name: 'Ceinture en Cuir',      icon: '🎗️', cat: 'equip', slotType: 'ceinture', qty: 1, stats: { tacle: 10, fuite: 10, bouclierPct: 10 }, desc: '+10 Tacle, +10 Fuite, +10% Bouclier' },
      { id: 'bottes_cuir',  name: 'Bottes du Voyageur',    icon: '🥾', cat: 'equip', slotType: 'bottes',   qty: 1, stats: { pm: 1, res_pm: 10 }, desc: '+1 PM, +10 Résistance PM' },
      { id: 'chacha',       name: 'Familier Chacha',       icon: '🐱', cat: 'equip', slotType: 'familier', qty: 1, stats: { retrait_pa: 12, res_pa: 10 }, desc: '+12 Retrait PA, +10 Résistance PA' },
      { id: 'dofus_pourpre',name: 'Dofus Pourpre (Éclat)', icon: '🥚', cat: 'equip', slotType: 'dofus',    qty: 1, stats: { puissance: 15, bouclier: 5 }, desc: '+15 Puissance, +5 Bouclier' },
      { id: 'pain_inc',     name: "Pain d'Incarnam",       icon: '🥖', cat: 'consumable', lvl: 3, hpRestore: 7, qty: 3, desc: 'Restaure 7 PV (hors combat).' },
      { id: 'laine_bouf',   name: 'Laine de Bouftou',      icon: '🧶', cat: 'resource',   qty: 2, desc: 'Ressource récoltée sur Incarnam.' }
    ];

    function createFreshStats() { return { vitalite: 0, force: 0, intelligence: 0, chance: 0, agilite: 0 }; }
    function createFreshEquipBonus() { return { vitalite:0,force:0,intelligence:0,chance:0,agilite:0,puissance:0,dommages:0,soins:0,bouclier:0,bouclierPct:0,pa:0,pm:0,retrait_pa:0,res_pa:0,retrait_pm:0,res_pm:0,tacle:0,fuite:0,coupsCritiques:0,initiative:0,portee:0,invocations:0,resTerre:0,resFeu:0,resEau:0,resAir:0 }; }
    function createEmptyEquipment() { return { coiffe:null,cape:null,collier:null,anneau1:null,anneau2:null,ceinture:null,bottes:null,familier:null,dofus1:null,dofus2:null,dofus3:null,dofus4:null,dofus5:null,dofus6:null }; }

    const MOB_TYPES = {
      tofu:    { name: 'Petit Tofu', icon: '\ud83d\udc24', level: 1, hp: 30, pa: 3, pm: 5, dmg: 6,  xp: 35,  kamas: 12, init: 90,  tacle: 0,  fuite: 25, biomes: ['champs'] },
      rose_demoniaque: { name: 'Rose D\u00e9moniaque Fragile', icon: '\ud83c\udf39', level: 2, hp: 34, pa: 3, pm: 2, dmg: 7,  xp: 45,  kamas: 16, init: 55,  tacle: 0,  fuite: 15, biomes: ['champs'] },
      tournesol: { name: 'Petit Tournesol Sauvage', icon: '\ud83c\udf3b', level: 3, hp: 40, pa: 3, pm: 2, dmg: 8,  xp: 55,  kamas: 20, init: 35,  tacle: 5,  fuite: 0,  biomes: ['champs'] },
      pissenlit: { name: 'Pissenlit Diabolique Apeur\u00e9', icon: '\ud83c\udf3c', level: 3, hp: 32, pa: 3, pm: 4, dmg: 6,  xp: 50,  kamas: 18, init: 70,  tacle: 0,  fuite: 30, biomes: ['champs'] },
      champ_champ: { name: 'Champ Champ Vuln\u00e9rable', icon: '\ud83c\udf44', level: 5, hp: 60, pa: 4, pm: 2, dmg: 10, xp: 110, kamas: 45, init: 30,  tacle: 10, fuite: 0,  rare: true, biomes: ['champs'] },
      piou_rouge:     { name: 'Piou Rouge',     icon: '\ud83d\udc26', level: 1, hp: 20, pa: 3, pm: 4, dmg: 4, xp: 25, kamas: 8, init: 100, tacle: 0, fuite: 35, biomes: ['champs', 'prairie', 'lac'] },
      piou_bleu:      { name: 'Piou Bleu',      icon: '\ud83d\udc26', level: 1, hp: 20, pa: 3, pm: 4, dmg: 4, xp: 25, kamas: 8, init: 100, tacle: 0, fuite: 35, biomes: ['champs', 'prairie', 'lac'] },
      piou_turquoise: { name: 'Piou Turquoise', icon: '\ud83d\udc26', level: 1, hp: 20, pa: 3, pm: 4, dmg: 4, xp: 25, kamas: 8, init: 100, tacle: 0, fuite: 35, biomes: ['champs', 'prairie', 'lac'] },
      piou_rose:      { name: 'Piou Rose',      icon: '\ud83d\udc26', level: 1, hp: 20, pa: 3, pm: 4, dmg: 4, xp: 25, kamas: 8, init: 100, tacle: 0, fuite: 35, biomes: ['champs', 'prairie', 'lac'] },
      piou_jaune:     { name: 'Piou Jaune',     icon: '\ud83d\udc26', level: 1, hp: 20, pa: 3, pm: 4, dmg: 4, xp: 25, kamas: 8, init: 100, tacle: 0, fuite: 35, biomes: ['champs', 'prairie', 'lac'] },
      bouftou:  { name: 'Petit Bouftou', icon: '\ud83d\udc11', level: 2, hp: 52, pa: 4, pm: 3, dmg: 9,  xp: 78,  kamas: 30, init: 45, tacle: 12, fuite: 10, biomes: ['prairie'] },
      boufton_blanc: { name: 'Jeune Boufton Blanc', icon: '\ud83d\udc11', level: 3, hp: 46, pa: 4, pm: 3, dmg: 8,  xp: 70,  kamas: 26, init: 45, tacle: 8,  fuite: 12, biomes: ['prairie'] },
      boufton_noir:  { name: 'Jeune Boufton Noir',  icon: '\ud83d\udc11', level: 3, hp: 50, pa: 4, pm: 3, dmg: 9,  xp: 75,  kamas: 28, init: 48, tacle: 8,  fuite: 12, biomes: ['prairie'] },
      chef_guerre_bouftou: { name: 'Jeune Chef De Guerre Bouftou', icon: '\ud83d\udc0f', level: 6, hp: 95, pa: 5, pm: 4, dmg: 14, xp: 220, kamas: 90, init: 60, tacle: 25, fuite: 5, rare: true, aggro: true, biomes: ['prairie'] },
      moskito: { name: 'Moskito Fragile', icon: '\ud83e\udeb0', level: 3, hp: 30, pa: 3, pm: 5, dmg: 6,  xp: 50,  kamas: 15, init: 75, tacle: 0,  fuite: 20, biomes: ['foret'] },
      sanglier: { name: 'Jeune Sanglier', icon: '\ud83d\udc17', level: 5, hp: 55, pa: 4, pm: 3, dmg: 11, xp: 85,  kamas: 32, init: 40, tacle: 18, fuite: 0,  biomes: ['foret'] },
      arakne:  { name: 'Arakne Immature', icon: '\ud83d\udd77\ufe0f', level: 3, hp: 36, pa: 3, pm: 5, dmg: 7,  xp: 48,  kamas: 18, init: 60, tacle: 8,  fuite: 18, biomes: ['foret'] },
      larve:        { name: 'Larve Immature Verte',  icon: '\ud83d\udc1b', level: 2, hp: 42, pa: 4, pm: 2, dmg: 8, xp: 60, kamas: 22, init: 40, tacle: 15, fuite: 0, biomes: ['foret'] },
      larve_bleue:  { name: 'Larve Immature Bleue',  icon: '\ud83d\udc1b', level: 3, hp: 42, pa: 4, pm: 2, dmg: 8, xp: 65, kamas: 24, init: 40, tacle: 15, fuite: 0, biomes: ['foret'] },
      larve_orange: { name: 'Larve Immature Orange', icon: '\ud83d\udc1b', level: 4, hp: 48, pa: 4, pm: 2, dmg: 9, xp: 72, kamas: 28, init: 40, tacle: 15, fuite: 0, biomes: ['foret'] },
      crabe:   { name: 'Crabe Imprudent', icon: '\ud83e\udd80', level: 4, hp: 58, pa: 4, pm: 3, dmg: 10, xp: 90, kamas: 34, init: 35, tacle: 20, fuite: 0, biomes: ['lac'] },
      chafer:  { name: 'Chafer', icon: '\ud83d\udc80', level: 8, hp: 88, pa: 5, pm: 3, dmg: 11, xp: 130, kamas: 48, init: 50, tacle: 22, fuite: 8, biomes: ['cimetiere'], aggro: true }
    };
    const MOB_DROPS = {
      bouftou: [
        { id: 'laine_bouf', name: 'Laine de Bouftou', icon: '🧶', chance: 0.75, minQty: 1, maxQty: 3, desc: 'Ressource récoltée sur Incarnam.' },
        { id: 'amu_bouf_drop', name: 'Collier du Bouftou', icon: '🔗', cat: 'equip', slotType: 'collier', chance: 0.06, minQty: 1, maxQty: 1, stats: { intelligence: 4, soins: 1 }, desc: '+4 Intelligence, +1 Soin' },
        { id: 'bottes_bouf', name: 'Bottes du Bouftou', icon: '\ud83e\udd7e', cat: 'equip', slotType: 'bottes', set: 'bouftou', chance: 0.05, minQty: 1, maxQty: 1, stats: { force: 3, intelligence: 2 }, desc: '+3 Force, +2 Intelligence \u2014 Panoplie Bouftou' },
        { id: 'ceint_bouf', name: 'Ceinture du Bouftou', icon: '\ud83c\udf97\ufe0f', cat: 'equip', slotType: 'ceinture', set: 'bouftou', chance: 0.05, minQty: 1, maxQty: 1, stats: { force: 3, intelligence: 2 }, desc: '+3 Force, +2 Intelligence \u2014 Panoplie Bouftou' }
      ],
      tofu: [
        { id: 'patte_tofu', name: 'Patte de Tofu', icon: '🍗', chance: 0.6, minQty: 1, maxQty: 2, desc: 'Ressource récoltée sur Incarnam.' },
        { id: 'pain_inc', name: "Pain d'Incarnam", icon: '🥖', cat: 'consumable', lvl: 3, hpRestore: 7, chance: 0.2, minQty: 1, maxQty: 1, desc: 'Restaure 7 PV (hors combat).' },
        { id: 'coiffe_tofu', name: 'Coiffe du Tofu', icon: '\ud83c\udfa9', cat: 'equip', slotType: 'coiffe', set: 'tofu', chance: 0.07, minQty: 1, maxQty: 1, stats: { agilite: 4 }, desc: '+4 Agilit\u00e9 \u2014 Panoplie Tofu' },
        { id: 'amu_tofu', name: 'Collier du Tofu', icon: '\ud83d\udd17', cat: 'equip', slotType: 'collier', set: 'tofu', chance: 0.06, minQty: 1, maxQty: 1, stats: { agilite: 3, initiative: 20 }, desc: '+3 Agilit\u00e9, +20 Initiative \u2014 Panoplie Tofu' },
        { id: 'bottes_tofu', name: 'Bottes du Tofu', icon: '\ud83e\udd7e', cat: 'equip', slotType: 'bottes', set: 'tofu', chance: 0.06, minQty: 1, maxQty: 1, stats: { agilite: 4 }, desc: '+4 Agilit\u00e9 \u2014 Panoplie Tofu' }
      ],
      arakne: [
        { id: 'patte_arakne', name: "Patte d'Arakne", icon: '🦵', chance: 0.65, minQty: 1, maxQty: 2, desc: 'Ressource récoltée sur Incarnam.' },
        { id: 'soie_arakne', name: "Soie d'Arakne", icon: '🕸️', chance: 0.45, minQty: 1, maxQty: 3, desc: 'Filage précieux récolté sur Incarnam.' },
        { id: 'coiffe_ara', name: "Coiffe d'Arakne", icon: '\ud83c\udfa9', cat: 'equip', slotType: 'coiffe', set: 'arakne', chance: 0.08, minQty: 1, maxQty: 1, stats: { chance: 4 }, desc: '+4 Chance \u2014 Panoplie Arakne' },
        { id: 'cape_ara', name: "Cape d'Arakne", icon: '\ud83e\udde3', cat: 'equip', slotType: 'cape', set: 'arakne', chance: 0.07, minQty: 1, maxQty: 1, stats: { chance: 4 }, desc: '+4 Chance \u2014 Panoplie Arakne' },
        { id: 'amu_ara', name: "Collier d'Arakne", icon: '\ud83d\udd17', cat: 'equip', slotType: 'collier', set: 'arakne', chance: 0.06, minQty: 1, maxQty: 1, stats: { chance: 5 }, desc: '+5 Chance \u2014 Panoplie Arakne' }
      ],
      larve: [
        { id: 'bave_larve', name: 'Bave de Larve', icon: '🫧', chance: 0.65, minQty: 1, maxQty: 3, desc: 'Ressource visqueuse récoltée sur Incarnam.' },
        { id: 'coiffe_lar', name: 'Coiffe Larvesque', icon: '\ud83c\udfa9', cat: 'equip', slotType: 'coiffe', set: 'larvesque', chance: 0.07, minQty: 1, maxQty: 1, stats: { puissance: 3, soins: 1 }, desc: '+3 Puissance, +1 Soin \u2014 Panoplie Larvesque' },
        { id: 'cape_lar', name: 'Cape Larvesque', icon: '\ud83e\udde3', cat: 'equip', slotType: 'cape', set: 'larvesque', chance: 0.06, minQty: 1, maxQty: 1, stats: { puissance: 3, bouclier: 3 }, desc: '+3 Puissance, +3 Bouclier \u2014 Panoplie Larvesque' },
        { id: 'anneau_lar', name: 'Anneau Larvesque', icon: '\ud83d\udc8d', cat: 'equip', slotType: 'anneau', set: 'larvesque', chance: 0.06, minQty: 1, maxQty: 1, stats: { soins: 2, bouclier: 2 }, desc: '+2 Soins, +2 Bouclier \u2014 Panoplie Larvesque' }
      ],
      chafer: [
        { id: 'os_chafer', name: 'Os de Chafer', icon: '🦴', chance: 0.7, minQty: 1, maxQty: 2, desc: 'Ressource récoltée sur Incarnam.' },
        { id: 'dofus_pourpre_drop', name: 'Dofus Pourpre (Éclat)', icon: '🥚', cat: 'equip', slotType: 'dofus', chance: 0.03, minQty: 1, maxQty: 1, stats: { puissance: 8, bouclier: 3 }, desc: '+8 Puissance, +3 Bouclier' },
        { id: 'coiffe_chaf', name: 'Coiffe du Chafer', icon: '\ud83c\udfa9', cat: 'equip', slotType: 'coiffe', set: 'chafer', chance: 0.07, minQty: 1, maxQty: 1, stats: { force: 6, coupsCritiques: 4 }, desc: '+6 Force, +4% Coups Critiques \u2014 Panoplie Chafer' },
        { id: 'cape_chaf', name: 'Cape du Chafer', icon: '\ud83e\udde3', cat: 'equip', slotType: 'cape', set: 'chafer', chance: 0.06, minQty: 1, maxQty: 1, stats: { force: 6, coupsCritiques: 4 }, desc: '+6 Force, +4% Coups Critiques \u2014 Panoplie Chafer' }
      ],
      boufton_blanc: [
        { id: 'laine_boufton', name: 'Laine de Boufton', icon: '\ud83e\uddf6', chance: 0.7, minQty: 1, maxQty: 3, desc: 'Laine claire r\u00e9colt\u00e9e sur Incarnam.' }
      ],
      boufton_noir: [
        { id: 'laine_noire', name: 'Laine Noire', icon: '\u26ab\ufe0f', chance: 0.7, minQty: 1, maxQty: 3, desc: 'Laine sombre r\u00e9colt\u00e9e sur Incarnam.' }
      ],
      chef_guerre_bouftou: [
        { id: 'corne_chef', name: 'Corne de Chef de Guerre', icon: '\ud83e\udeb6', chance: 0.5, minQty: 1, maxQty: 2, desc: 'Troph\u00e9e du chef de guerre bouftou.' },
        { id: 'laine_boufton', name: 'Laine de Boufton', icon: '\ud83e\uddf6', chance: 0.4, minQty: 1, maxQty: 2, desc: 'Laine claire r\u00e9colt\u00e9e sur Incarnam.' },
        { id: 'coiffe_bouf', name: 'Coiffe du Chef de Guerre', icon: '\ud83c\udfa9', cat: 'equip', slotType: 'coiffe', set: 'bouftou', chance: 0.06, minQty: 1, maxQty: 1, stats: { force: 5, intelligence: 4 }, desc: '+5 Force, +4 Intelligence \u2014 Panoplie Bouftou' },
        { id: 'cape_bouf', name: 'Cape du Chef de Guerre', icon: '\ud83e\udde3', cat: 'equip', slotType: 'cape', set: 'bouftou', chance: 0.06, minQty: 1, maxQty: 1, stats: { force: 5, intelligence: 4 }, desc: '+5 Force, +4 Intelligence \u2014 Panoplie Bouftou' }
      ],
      rose_demoniaque: [
        { id: 'petale_rose', name: 'P\u00e9tale Diabolique', icon: '\ud83c\udf39', chance: 0.6, minQty: 1, maxQty: 2, desc: 'P\u00e9tale mal\u00e9fique de rose d\u00e9moniaque.' }
      ],
      tournesol: [
        { id: 'graine_tournesol', name: 'Graines de Tournesol', icon: '\ud83c\udf3b', chance: 0.65, minQty: 1, maxQty: 3, desc: 'Graines sauvages r\u00e9colt\u00e9es sur Incarnam.' }
      ],
      pissenlit: [
        { id: 'pollen_pissenlit', name: 'Pollen de Pissenlit', icon: '\ud83c\udf2c\ufe0f', chance: 0.6, minQty: 1, maxQty: 2, desc: 'Pollen apeur\u00e9 qui s\u2019envole au moindre souffle.' }
      ],
      champ_champ: [
        { id: 'piece_champ', name: 'Pi\u00e8ce d\u2019Or Fongique', icon: '\ud83e\ude99', chance: 0.4, minQty: 1, maxQty: 2, desc: 'Pi\u00e8ce brillante poussant sur le champignon.' },
        { id: 'spore_champ', name: 'Spore Molle', icon: '\ud83c\udf44', chance: 0.55, minQty: 1, maxQty: 3, desc: 'Spore visqueuse de Champ Champ.' }
      ],
      moskito: [
        { id: 'aile_moskito', name: 'Aile de Moskito', icon: '\ud83e\udeb0', chance: 0.6, minQty: 1, maxQty: 2, desc: 'Aile fragile de moustique g\u00e9ant.' },
        { id: 'trompe_moskito', name: 'Trompe de Moskito', icon: '\ud83e\udeb0', chance: 0.35, minQty: 1, maxQty: 1, desc: 'Trompe suceuse de sang r\u00e9colt\u00e9e sur Incarnam.' }
      ],
      sanglier: [
        { id: 'cote_sanglier', name: 'C\u00f4telette de Sanglier', icon: '\ud83c\udf56', chance: 0.6, minQty: 1, maxQty: 2, desc: 'Viande de sanglier jeune.' },
        { id: 'defl_sanglier', name: 'D\u00e9fl M\u00e9dullaire', icon: '\ud83e\udeb4', chance: 0.3, minQty: 1, maxQty: 1, desc: 'Moelle de sanglier appr\u00e9ci\u00e9e des alchimistes.' }
      ],
      larve_bleue: [
        { id: 'bave_larve_bleue', name: 'Bave de Larve Bleue', icon: '\ud83e\udee7', chance: 0.65, minQty: 1, maxQty: 3, desc: 'Bave bleut\u00e9e de larve immature.' },
        { id: 'coiffe_lar', name: 'Coiffe Larvesque', icon: '\ud83c\udfa9', cat: 'equip', slotType: 'coiffe', set: 'larvesque', chance: 0.07, minQty: 1, maxQty: 1, stats: { puissance: 3, soins: 1 }, desc: '+3 Puissance, +1 Soin \u2014 Panoplie Larvesque' },
        { id: 'cape_lar', name: 'Cape Larvesque', icon: '\ud83e\udde3', cat: 'equip', slotType: 'cape', set: 'larvesque', chance: 0.06, minQty: 1, maxQty: 1, stats: { puissance: 3, bouclier: 3 }, desc: '+3 Puissance, +3 Bouclier \u2014 Panoplie Larvesque' },
        { id: 'anneau_lar', name: 'Anneau Larvesque', icon: '\ud83d\udc8d', cat: 'equip', slotType: 'anneau', set: 'larvesque', chance: 0.06, minQty: 1, maxQty: 1, stats: { soins: 2, bouclier: 2 }, desc: '+2 Soins, +2 Bouclier \u2014 Panoplie Larvesque' }
      ],
      larve_orange: [
        { id: 'bave_larve_orange', name: 'Bave de Larve Orange', icon: '\ud83e\udee7', chance: 0.65, minQty: 1, maxQty: 3, desc: 'Bave orang\u00e9e de larve immature.' },
        { id: 'coiffe_lar', name: 'Coiffe Larvesque', icon: '\ud83c\udfa9', cat: 'equip', slotType: 'coiffe', set: 'larvesque', chance: 0.07, minQty: 1, maxQty: 1, stats: { puissance: 3, soins: 1 }, desc: '+3 Puissance, +1 Soin \u2014 Panoplie Larvesque' },
        { id: 'cape_lar', name: 'Cape Larvesque', icon: '\ud83e\udde3', cat: 'equip', slotType: 'cape', set: 'larvesque', chance: 0.06, minQty: 1, maxQty: 1, stats: { puissance: 3, bouclier: 3 }, desc: '+3 Puissance, +3 Bouclier \u2014 Panoplie Larvesque' },
        { id: 'anneau_lar', name: 'Anneau Larvesque', icon: '\ud83d\udc8d', cat: 'equip', slotType: 'anneau', set: 'larvesque', chance: 0.06, minQty: 1, maxQty: 1, stats: { soins: 2, bouclier: 2 }, desc: '+2 Soins, +2 Bouclier \u2014 Panoplie Larvesque' }
      ],
      crabe: [
        { id: 'pince_crabe', name: 'Pince de Crabe', icon: '\ud83e\udd80', chance: 0.6, minQty: 1, maxQty: 2, desc: 'Pince robuste du crabe imprudent.' },
        { id: 'chair_crabe', name: 'Chair de Crabe', icon: '\ud83c\udf6a', chance: 0.4, minQty: 1, maxQty: 2, desc: 'Chair d\u00e9licate r\u00e9colt\u00e9e au bord du lac.' }
      ],
      piou_rouge: [
        { id: 'plume_piou', name: 'Plume de Piou', icon: '\ud83e\udeb6', chance: 0.5, minQty: 1, maxQty: 2, desc: 'Plume color\u00e9e de piou.' },
        { id: 'coiffe_piou_rouge', name: 'Cr\u00eate du Piou Rouge', icon: '\ud83c\udfa9', cat: 'equip', slotType: 'coiffe', set: 'piou_rouge', chance: 0.08, minQty: 1, maxQty: 1, stats: { intelligence: 5 }, desc: '+5 Intelligence \u2014 Panoplie Piou Rouge' },
        { id: 'amu_piou_rouge', name: 'Plumage du Piou Rouge', icon: '\ud83d\udd17', cat: 'equip', slotType: 'collier', set: 'piou_rouge', chance: 0.06, minQty: 1, maxQty: 1, stats: { intelligence: 4 }, desc: '+4 Intelligence \u2014 Panoplie Piou Rouge' }
      ],
      piou_bleu: [
        { id: 'plume_piou', name: 'Plume de Piou', icon: '\ud83e\udeb6', chance: 0.5, minQty: 1, maxQty: 2, desc: 'Plume color\u00e9e de piou.' },
        { id: 'coiffe_piou_bleu', name: 'Cr\u00eate du Piou Bleu', icon: '\ud83c\udfa9', cat: 'equip', slotType: 'coiffe', set: 'piou_bleu', chance: 0.08, minQty: 1, maxQty: 1, stats: { chance: 5 }, desc: '+5 Chance \u2014 Panoplie Piou Bleu' },
        { id: 'amu_piou_bleu', name: 'Plumage du Piou Bleu', icon: '\ud83d\udd17', cat: 'equip', slotType: 'collier', set: 'piou_bleu', chance: 0.06, minQty: 1, maxQty: 1, stats: { chance: 4 }, desc: '+4 Chance \u2014 Panoplie Piou Bleu' }
      ],
      piou_turquoise: [
        { id: 'plume_piou', name: 'Plume de Piou', icon: '\ud83e\udeb6', chance: 0.5, minQty: 1, maxQty: 2, desc: 'Plume color\u00e9e de piou.' },
        { id: 'coiffe_piou_turquoise', name: 'Cr\u00eate du Piou Turquoise', icon: '\ud83c\udfa9', cat: 'equip', slotType: 'coiffe', set: 'piou_turquoise', chance: 0.08, minQty: 1, maxQty: 1, stats: { agilite: 5 }, desc: '+5 Agilit\u00e9 \u2014 Panoplie Piou Turquoise' },
        { id: 'amu_piou_turquoise', name: 'Plumage du Piou Turquoise', icon: '\ud83d\udd17', cat: 'equip', slotType: 'collier', set: 'piou_turquoise', chance: 0.06, minQty: 1, maxQty: 1, stats: { agilite: 4 }, desc: '+4 Agilit\u00e9 \u2014 Panoplie Piou Turquoise' }
      ],
      piou_rose: [
        { id: 'plume_piou', name: 'Plume de Piou', icon: '\ud83e\udeb6', chance: 0.5, minQty: 1, maxQty: 2, desc: 'Plume color\u00e9e de piou.' },
        { id: 'coiffe_piou_rose', name: 'Cr\u00eate du Piou Rose', icon: '\ud83c\udfa9', cat: 'equip', slotType: 'coiffe', set: 'piou_rose', chance: 0.08, minQty: 1, maxQty: 1, stats: { soins: 2, puissance: 3, vitalite: 8 }, desc: '+2 Soins, +3 Puissance, +8 Vitalit\u00e9 \u2014 Panoplie Piou Rose' },
        { id: 'amu_piou_rose', name: 'Plumage du Piou Rose', icon: '\ud83d\udd17', cat: 'equip', slotType: 'collier', set: 'piou_rose', chance: 0.06, minQty: 1, maxQty: 1, stats: { soins: 3, vitalite: 6 }, desc: '+3 Soins, +6 Vitalit\u00e9 \u2014 Panoplie Piou Rose' }
      ],
      piou_jaune: [
        { id: 'plume_piou', name: 'Plume de Piou', icon: '\ud83e\udeb6', chance: 0.5, minQty: 1, maxQty: 2, desc: 'Plume color\u00e9e de piou.' },
        { id: 'coiffe_piou_jaune', name: 'Cr\u00eate du Piou Jaune', icon: '\ud83c\udfa9', cat: 'equip', slotType: 'coiffe', set: 'piou_jaune', chance: 0.08, minQty: 1, maxQty: 1, stats: { force: 5 }, desc: '+5 Force \u2014 Panoplie Piou Jaune' },
        { id: 'amu_piou_jaune', name: 'Plumage du Piou Jaune', icon: '\ud83d\udd17', cat: 'equip', slotType: 'collier', set: 'piou_jaune', chance: 0.06, minQty: 1, maxQty: 1, stats: { force: 4 }, desc: '+4 Force \u2014 Panoplie Piou Jaune' }
      ],
};

    const player = {
      name: 'Aventurier', classId: 'iop', tunicColor: '#dc2626', capeColor: '#7f1d1d',
      level: 1, xp: 0, xpToNext: 100, kamas: 0, statPoints: 0, spellPoints: 0,
      stats: createFreshStats(), equipBonus: createFreshEquipBonus(), equipment: createEmptyEquipment(),
      hp: null,
      spellLevels: {}, spellBar: [], itemBar: Array(12).fill(null), inventory: JSON.parse(JSON.stringify(DEFAULT_INVENTORY)), quests: {}
    };
    let activeHotbarMode = 'items';

    const draftChar = { classId: 'iop', paletteIdx: 0 };
    function getCurrentClass() { return classesData[player.classId]; }
    function getTotalStat(k) { return (player.stats[k] || 0) + (player.equipBonus[k] || 0); }
    function formatStatSplit(k) { const base = player.stats[k] || 0, bonus = player.equipBonus[k] || 0; return bonus > 0 ? `${base} (+${bonus})` : `${base}`; }
    function getTotalPA() { return getCurrentClass().pa + (player.equipBonus.pa || 0); }
    function getTotalPM() { return getCurrentClass().pm + (player.equipBonus.pm || 0); }
    function getPlayerMaxHp() { return getCurrentClass().baseHp + (player.level - 1) * 5 + getTotalStat('vitalite'); }
    function getRetraitPA() { return player.equipBonus.retrait_pa || 0; }
    function getResPA() { return player.equipBonus.res_pa || 0; }
    function getRetraitPM() { return player.equipBonus.retrait_pm || 0; }
    function getResPM() { return player.equipBonus.res_pm || 0; }
    function getTacle() { return player.equipBonus.tacle || 0; }
    function getFuite() { return player.equipBonus.fuite || 0; }
    function getBonusPortee() { return player.equipBonus.portee || 0; }
    function getInvocationLimit() { return 1 + (player.equipBonus.invocations || 0); }
    function getSpellCritChance() { return Math.min(75, 5 + (player.equipBonus.coupsCritiques || 0)); }
    function spellRankIdx(lvl) { return Math.max(0, Math.min(5, (lvl || 1) - 1)); }
    function spellNetRange(sp, lvl) { if (Array.isArray(sp.vals)) { const v = sp.vals[spellRankIdx(lvl)]; return [v[0], v[1]]; } const v = sp.baseVal + (lvl - 1) * 4; return [v, v + 2]; }
    function spellCost(sp, lvl) { return Array.isArray(sp.cost) ? sp.cost[spellRankIdx(lvl)] : sp.cost; }
    function spellPoRange(sp, lvl) { return Array.isArray(sp.poVals) ? sp.poVals[spellRankIdx(lvl)] : [sp.minR, sp.maxR]; }
    function getLevelXpBonusPercent() { return (player.level - 1) * 3; }
    function getXpForLevel(lvl) { return Math.round(100 * Math.pow(lvl, 1.45)); }

    const PANOPLIES = {
      bouftou:        { name: 'Panoplie Bouftou',        pieces: ['coiffe_bouf', 'cape_bouf', 'bottes_bouf', 'ceint_bouf'], bonus2: { force: 5, intelligence: 5 }, bonus3: { force: 10, intelligence: 10, vitalite: 20 }, bonus4: { force: 18, intelligence: 18, vitalite: 40 } },
      tofu:           { name: 'Panoplie Tofu',           pieces: ['coiffe_tofu', 'amu_tofu', 'bottes_tofu'], bonus2: { agilite: 6 }, bonus3: { agilite: 14, initiative: 50 } },
      arakne:         { name: 'Panoplie Arakne',         pieces: ['coiffe_ara', 'cape_ara', 'amu_ara'], bonus2: { chance: 6 }, bonus3: { chance: 14, dommages: 4 } },
      larvesque:      { name: 'Panoplie Larvesque',      pieces: ['coiffe_lar', 'cape_lar', 'anneau_lar'], bonus2: { puissance: 8, soins: 2 }, bonus3: { puissance: 15, soins: 5, bouclier: 8 } },
      chafer:         { name: 'Panoplie Chafer',         pieces: ['coiffe_chaf', 'cape_chaf'], bonus2: { coupsCritiques: 10, vitalite: -20 } },
      piou_rouge:     { name: 'Panoplie Piou Rouge',     pieces: ['coiffe_piou_rouge', 'amu_piou_rouge'], bonus2: { intelligence: 10 } },
      piou_bleu:      { name: 'Panoplie Piou Bleu',      pieces: ['coiffe_piou_bleu', 'amu_piou_bleu'], bonus2: { chance: 10 } },
      piou_turquoise: { name: 'Panoplie Piou Turquoise', pieces: ['coiffe_piou_turquoise', 'amu_piou_turquoise'], bonus2: { agilite: 10 } },
      piou_rose:      { name: 'Panoplie Piou Rose',      pieces: ['coiffe_piou_rose', 'amu_piou_rose'], bonus2: { soins: 3, puissance: 8, vitalite: 25 } },
      piou_jaune:     { name: 'Panoplie Piou Jaune',     pieces: ['coiffe_piou_jaune', 'amu_piou_jaune'], bonus2: { force: 10 } }
    };
    const PANO_STAT_LABELS = { vitalite: 'Vitalit\u00e9', force: 'Force', intelligence: 'Intelligence', chance: 'Chance', agilite: 'Agilit\u00e9', puissance: 'Puissance', dommages: 'Dommages', soins: 'Soins', bouclier: 'Bouclier', bouclierPct: 'Valeur bouclier', pa: 'PA', pm: 'PM', retrait_pa: 'Retrait PA', res_pa: 'R\u00e9sistance PA', retrait_pm: 'Retrait PM', res_pm: 'R\u00e9sistance PM', coupsCritiques: 'Coups Critiques', initiative: 'Initiative', tacle: 'Tacle', fuite: 'Fuite', portee: 'Port\u00e9e', invocations: 'Invocations', resTerre: 'R\u00e9sistance Terre', resFeu: 'R\u00e9sistance Feu', resEau: 'R\u00e9sistance Eau', resAir: 'R\u00e9sistance Air' };
    const PANO_STAT_ICONS = {
      vitalite: 'vitalite', force: 'force', intelligence: 'intelligence', chance: 'chance', agilite: 'agilite',
      puissance: 'puissance', dommages: 'dommages', soins: 'soins', bouclier: 'bouclier', bouclierPct: 'bouclier',
      pa: 'pa', pm: 'pm', retrait_pa: 'retrait_pa', res_pa: 'res_pa', retrait_pm: 'retrait_pm', res_pm: 'res_pm',
      coupsCritiques: 'critique', initiative: 'initiative', tacle: 'tacle', fuite: 'fuite', portee: 'portee', invocations: 'invocations',
      resTerre: 'force', resFeu: 'intelligence', resEau: 'chance', resAir: 'agilite'
    };
    function equipmentStatHtml(key, value) {
      const icon = getIconSVG(PANO_STAT_ICONS[key] || 'puissance');
      const percent = key === 'bouclierPct' || key === 'coupsCritiques';
      const amount = `${value > 0 ? '+' : ''}${value}${percent ? '%' : ''}`;
      const label = escapeHtml(PANO_STAT_LABELS[key] || key);
      return `<span class="inv-stat-line">${icon}<span>${amount} ${label}</span></span>`;
    }
    function recomputeEquipBonuses() {
      const maxHpBefore = getPlayerMaxHp();
      const b = createFreshEquipBonus();
      const setCounts = {};
      Object.values(player.equipment).forEach(it => {
        if (!it) return;
        if (it.stats) Object.entries(it.stats).forEach(([k, v]) => { b[k] = (b[k] || 0) + v; });
        if (it.set && PANOPLIES[it.set] && PANOPLIES[it.set].pieces.includes(it.id)) setCounts[it.set] = (setCounts[it.set] || 0) + 1;
      });
      player.setCounts = setCounts;
      Object.entries(setCounts).forEach(([sid, n]) => {
        const P = PANOPLIES[sid];
        [P.bonus2, P.bonus3, P.bonus4].forEach((bon, idx) => {
          if (bon && n >= idx + 2) Object.entries(bon).forEach(([k, v]) => { b[k] = (b[k] || 0) + v; });
        });
      });
      player.equipBonus = b;
      compensateHpChange(maxHpBefore);
    }

    let podsImmobileToastAt = 0;
    function getPodsMax() { return 50 * player.level; }
    function getPodsSpeedFactor() {
      const p = getTotalPods(), m = getPodsMax();
      if (p > m * 2) return 0;
      if (p > m) return 0.5;
      return 1;
    }
    function notifyPodsMovementAttempt() {
      const speedFactor = getPodsSpeedFactor();
      if (speedFactor >= 1) return;
      const now = performance.now();
      if (now - podsImmobileToastAt < 1200) return;
      podsImmobileToastAt = now;
      showToast(speedFactor === 0 ? 'Trop chargé ! Videz votre inventaire pour vous déplacer.' : 'Trop chargé : déplacement ralenti !');
    }
    function getPods(item) {
      if (!item) return 0;
      if (item.pods !== undefined && item.pods !== null) return item.pods;
      if (item.cat === 'equip') return 10;
      return 1;
    }
    function getTotalPods() { return player.inventory.reduce((s, it) => s + getPods(it) * (it.qty || 1), 0); }
    let invDetailId = null;
    function findInvItemById(id) {
      if (!id) return null;
      const bag = player.inventory.find(i => i.id === id);
      if (bag) return bag;
      for (const it of Object.values(player.equipment)) if (it && it.id === id) return it;
      return null;
    }
    function invCategoryLabel(item) {
      if (item.cat === 'equip') { const m = Object.values(EQUIP_SLOT_META).find(mm => mm.slotType === item.slotType); return m ? m.label : 'Équipement'; }
      if (item.cat === 'consumable') return 'Consommable';
      if (item.cat === 'quest') return 'Objet de quête';
      if (item.cat === 'resource') return 'Ressource';
      return 'Objet';
    }
    function showInvDetail(item) {
      const box = document.getElementById('inv-detail'); if (!box) return;
      if (!item) { invDetailId = null; box.innerHTML = '<div class="inv-detail-empty">Cliquez sur un objet du sac ou de l\'équipement pour voir ses détails.</div>'; return; }
      invDetailId = item.id;
      const pods = getPods(item);
      let html = '<div class="inv-detail-title">' + item.icon + ' ' + escapeHtml(item.name) + '</div>';
      html += '<div class="inv-detail-meta">Niv. ' + (item.lvl || 1) + ' • ' + escapeHtml(invCategoryLabel(item)) + ' • ' + pods + (pods > 1 ? ' pods' : ' pod') + '</div>';
      const eff = [];
      if (item.stats) Object.entries(item.stats).forEach(([k, v]) => { eff.push(equipmentStatHtml(k, v)); });
      if (item.hpRestore) eff.push(`<span class="inv-stat-line">${getIconSVG('vitalite')}<span>+${item.hpRestore} PV (consommable)</span></span>`);
      if (eff.length) html += '<div class="inv-detail-effects">' + eff.map(e => '<div>' + e + '</div>').join('') + '</div>';
      if (item.desc) html += '<div class="inv-detail-desc">' + escapeHtml(item.desc) + '</div>';
      const inBag = player.inventory.some(i => i.id === item.id), prix = sellPriceItem(item);
      if (prix > 0 || inBag) {
        html += '<div class="inv-detail-actions">';
        if (prix > 0) html += '<span class="inv-detail-price">Valeur : ' + prix + ' K</span>';
        if (inBag && item.cat !== 'quest') html += '<button class="inv-detail-btn" onclick="destroyItemStack(\'' + item.id + '\')">🗑 Détruire</button>';
        html += '</div>';
      }
      if (item.set && PANOPLIES[item.set]) {
        const P = PANOPLIES[item.set], n = Math.min((player.setCounts || {})[item.set] || 0, P.pieces.length);
        html += '<div class="inv-set-box"><div class="inv-set-title">' + escapeHtml(P.name) + ' — ' + n + '/' + P.pieces.length + ' portée' + (n > 1 ? 's' : '') + '</div>';
        [[2, P.bonus2], [3, P.bonus3], [4, P.bonus4]].forEach(pair => {
          const cnt = pair[0], bon = pair[1];
          if (!bon) return;
          const statsHtml = Object.entries(bon).map(([k, v]) => equipmentStatHtml(k, v)).join('');
          html += '<div class="inv-set-bonus ' + (n >= cnt ? 'pano-ok' : 'pano-off') + '"><span>' + cnt + ' pièces :</span> ' + statsHtml + '</div>';
        });
        html += '</div>';
      }
      box.innerHTML = html;
    }
    function eqSlotClick(k) {
      const eq = player.equipment[k];
      if (!eq) return;
      showInvDetail(eq);
    }
    function eqSlotDoubleClick(k) {
      if (!player.equipment[k]) return;
      unequipSlot(k);
    }
    function sellPriceItem(item) {
      if (!item || item.cat === 'quest') return 0;
      if (item.cat === 'equip') return 10 + 5 * (item.lvl || 1);
      if (item.cat === 'consumable') return 2;
      return 1;
    }
    function destroyItemStack(id) {
      const idx = player.inventory.findIndex(i => i.id === id);
      if (idx < 0) return;
      const it = player.inventory[idx];
      if (it.cat === 'quest') { showToast('Objet de quête : impossible à détruire.'); return; }
      const n = it.qty || 1;
      showActionConfirmation('Question', `Veux-tu vraiment détruire ${n} × ${it.name} ?`, () => destroyItemStackConfirmed(id));
    }
    function destroyItemStackConfirmed(id) {
      const idx = player.inventory.findIndex(i => i.id === id);
      if (idx < 0) return;
      const it = player.inventory[idx];
      if (it.cat === 'quest') { showToast('Objet de quête : impossible à détruire.'); return; }
      const n = it.qty || 1;
      player.inventory.splice(idx, 1);
      invDetailId = null;
      showToast('🗑 ' + n + '× ' + it.name + ' détruit' + (n > 1 ? 's' : '') + '.');
      updateHudAll(); renderInventairePanel(); refreshOpenPanels(); saveGameState();
    }
    function sellItem(id) {
      const idx = player.inventory.findIndex(i => i.id === id);
      if (idx < 0) return;
      const it = player.inventory[idx], price = sellPriceItem(it);
      if (price <= 0) { showToast('Le marchand ne veut pas de cet objet.'); return; }
      it.qty = (it.qty || 1) - 1;
      if (it.qty <= 0) player.inventory.splice(idx, 1);
      player.kamas += price;
      showToast('+' + price + ' kamas (' + it.name + ')');
      updateHudAll(); renderMarchandPanel(); renderInventairePanel(); refreshOpenPanels(); saveGameState();
    }
    function renderMarchandPanel() {
      const box = document.getElementById('marchand-list'); if (!box) return;
      document.getElementById('marchand-kamas').textContent = player.kamas;
      const sellable = player.inventory.filter(i => sellPriceItem(i) > 0);
      box.innerHTML = '';
      if (!sellable.length) { box.innerHTML = '<div class="inv-detail-empty">Vous n\'avez rien à vendre au marchand.</div>'; return; }
      sellable.forEach(item => {
        const row = document.createElement('div'); row.className = 'marchand-row';
        const price = sellPriceItem(item);
        row.innerHTML = `<span class="inv-slot-icon">${item.icon}</span><span style="flex:1;font-weight:800;color:#2c2216;">${escapeHtml(item.name)}${item.qty > 1 ? ' ×' + item.qty : ''}</span><span style="font-weight:900;color:#78350f;">${price} K</span><button class="add-stat-btn" onclick="sellItem('${item.id}')">Vendre 1</button>`;
        box.appendChild(row);
      });
    }
    function addItemToBag(item) {
      if (!item) return false;
      const addQty = item.qty || 1;
      const existing = player.inventory.find(i => i.id === item.id);
      if (existing) { existing.qty = (existing.qty || 1) + addQty; refreshOpenPanels(); return true; }
      if (player.inventory.length >= INVENTORY_SLOT_COUNT) { showToast('Sac plein !'); return false; }
      player.inventory.push(JSON.parse(JSON.stringify(item))); refreshOpenPanels(); return true;
    }

    function equipItemFromBag(bagIdx) {
      const item = player.inventory[bagIdx]; if (!item || item.cat !== 'equip') return;
      let target = item.slotType;
      if (item.slotType === 'anneau') target = !player.equipment.anneau1 ? 'anneau1' : (!player.equipment.anneau2 ? 'anneau2' : 'anneau1');
      else if (item.slotType === 'dofus') {
        target = null; for (let i = 1; i <= 6; i++) if (!player.equipment[`dofus${i}`]) { target = `dofus${i}`; break; }
        if (!target) target = 'dofus1';
      }
      const prev = player.equipment[target];
      player.equipment[target] = item;
      if (prev) player.inventory[bagIdx] = prev; else player.inventory.splice(bagIdx, 1);
      recomputeEquipBonuses(); updateHudAll(); renderInventairePanel(); refreshOpenPanels(); saveGameState();
      showToast(`✅ Équipé : ${item.name}`);
    }

    function unequipSlot(slotKey) {
      const item = player.equipment[slotKey]; if (!item) return;
      if (player.inventory.length >= INVENTORY_SLOT_COUNT) { showToast('⚠️ Sac plein !'); return; }
      player.equipment[slotKey] = null; player.inventory.push(item);
      recomputeEquipBonuses(); updateHudAll(); renderInventairePanel(); refreshOpenPanels(); saveGameState();
      showToast(`Retiré : ${item.name}`);
    }

    function initClassSpellLevels(id) { player.spellLevels = {}; classesData[id].spells.forEach(sp => { if (player.level >= sp.obtainLevel) player.spellLevels[sp.id] = 1; }); }
    function unlockEligibleSpells() { getCurrentClass().spells.forEach(sp => { if (player.level >= sp.obtainLevel && !player.spellLevels[sp.id]) player.spellLevels[sp.id] = 1; }); }
    function normalizeSpellBar(layout) {
      const valid = new Set(getCurrentClass().spells.filter(sp => player.level >= sp.obtainLevel && player.spellLevels[sp.id]).map(sp => sp.id));
      const result = Array(12).fill(null), used = new Set();
      if (Array.isArray(layout)) layout.slice(0, 12).forEach((id, index) => { if (valid.has(id) && !used.has(id)) { result[index] = id; used.add(id); } });
      else getCurrentClass().spells.forEach(sp => { if (valid.has(sp.id) && !used.has(sp.id)) { const empty = result.indexOf(null); if (empty >= 0) { result[empty] = sp.id; used.add(sp.id); } } });
      player.spellBar = result;
    }
    function moveSpellToBar(spellId, targetIndex, sourceIndex = null) {
      const sp = getCurrentClass().spells.find(s => s.id === spellId);
      if (!sp || player.level < sp.obtainLevel || !player.spellLevels[spellId] || targetIndex < 0 || targetIndex >= 12) return;
      normalizeSpellBar(player.spellBar);
      const oldTarget = player.spellBar[targetIndex];
      if (sourceIndex !== null && sourceIndex >= 0 && sourceIndex < 12 && player.spellBar[sourceIndex] === spellId) {
        player.spellBar[sourceIndex] = oldTarget;
        player.spellBar[targetIndex] = spellId;
      } else {
        const existing = player.spellBar.indexOf(spellId);
        if (existing >= 0) player.spellBar[existing] = null;
        player.spellBar[targetIndex] = spellId;
      }
      renderBottomSpellBar(); renderSortsPanel(); saveGameState();
    }
    function beginSpellDrag(event, spellId, sourceIndex = null) {
      event.dataTransfer.setData('text/plain', spellId);
      event.dataTransfer.setData('application/x-spell-slot', sourceIndex === null ? '' : String(sourceIndex));
      event.dataTransfer.effectAllowed = sourceIndex === null ? 'copy' : 'move';
    }
    function normalizeItemBar(layout) {
      player.itemBar = Array.from({ length: 12 }, (_, index) => {
        const entry = Array.isArray(layout) ? layout[index] : null;
        if (!entry || typeof entry !== 'object' || entry.cat !== 'consumable' || typeof entry.id !== 'string' || typeof entry.icon !== 'string') return null;
        return { id: entry.id, name: String(entry.name || entry.id), icon: entry.icon, cat: 'consumable' };
      });
    }
    function assignItemToBar(item, targetIndex) {
      if (!item || item.cat !== 'consumable' || targetIndex < 0 || targetIndex >= 12) return;
      normalizeItemBar(player.itemBar);
      player.itemBar[targetIndex] = { id: item.id, name: item.name, icon: item.icon, cat: 'consumable' };
      renderHotbar();
      saveGameState();
    }
    function clearItemBarSlot(index) {
      if (index < 0 || index >= 12 || !player.itemBar[index]) return;
      player.itemBar[index] = null;
      renderHotbar();
      saveGameState();
    }
    function moveItemBarEntry(sourceIndex, targetIndex) {
      if (sourceIndex < 0 || sourceIndex >= 12 || targetIndex < 0 || targetIndex >= 12 || sourceIndex === targetIndex) return;
      const source = player.itemBar[sourceIndex];
      if (!source) return;
      player.itemBar[sourceIndex] = player.itemBar[targetIndex];
      player.itemBar[targetIndex] = source;
      renderHotbar();
      saveGameState();
    }
    function beginItemBarDrag(event, index) {
      event.dataTransfer.setData('application/x-item-bar-slot', String(index));
      event.dataTransfer.effectAllowed = 'move';
    }
    function beginConsumableDrag(event, item) {
      event.dataTransfer.setData('text/plain', item.id);
      event.dataTransfer.setData('application/x-consumable-id', item.id);
      event.dataTransfer.effectAllowed = 'copy';
    }
    function wireConsumableDrop(slot, index) {
      slot.addEventListener('dragover', event => {
        event.preventDefault();
        event.dataTransfer.dropEffect = Array.from(event.dataTransfer.types).includes('application/x-item-bar-slot') ? 'move' : 'copy';
        slot.classList.add('drag-over');
      });
      slot.addEventListener('dragleave', () => slot.classList.remove('drag-over'));
      slot.addEventListener('drop', event => {
        event.preventDefault();
        slot.classList.remove('drag-over');
        const sourceIndex = event.dataTransfer.getData('application/x-item-bar-slot');
        if (sourceIndex !== '') { moveItemBarEntry(Number(sourceIndex), index); return; }
        const itemId = event.dataTransfer.getData('application/x-consumable-id');
        const item = player.inventory.find(entry => entry.id === itemId && entry.cat === 'consumable');
        if (item) assignItemToBar(item, index);
      });
    }
    function wireSpellDrop(slot, index) {
      slot.addEventListener('dragover', event => { event.preventDefault(); slot.classList.add('drag-over'); });
      slot.addEventListener('dragleave', () => slot.classList.remove('drag-over'));
      slot.addEventListener('drop', event => {
        event.preventDefault(); slot.classList.remove('drag-over');
        const spellId = event.dataTransfer.getData('text/plain'), rawSource = event.dataTransfer.getData('application/x-spell-slot');
        moveSpellToBar(spellId, index, rawSource === '' ? null : Number(rawSource));
      });
    }

    function grantExperience(baseXp) {
      if (player.level >= MAX_LEVEL) { showToast('Niveau maximum (200) atteint !'); return; }
      const maxHpBefore = getPlayerMaxHp();
      const gained = Math.round(baseXp * (1 + getLevelXpBonusPercent() / 100));
      player.xp += gained; let lvls = 0;
      while (player.xp >= player.xpToNext && player.level < MAX_LEVEL) {
        player.xp -= player.xpToNext; player.level += 1; player.statPoints += 5; player.spellPoints += 1;
        player.xpToNext = getXpForLevel(player.level); lvls++; unlockEligibleSpells();
      }
      if (player.level >= MAX_LEVEL) player.xp = 0;
      addChatMessage(`✨ +${gained} XP (Gain d'XP : +${getLevelXpBonusPercent()}%).`, '#0369a1');
      if (lvls > 0) { addChatMessage(`🎉 Niveau ${player.level} atteint ! (+${lvls * 5} pts carac., +${lvls} pt sort)`, '#b45309'); showToast(`🎉 Niveau ${player.level} !`); }
      compensateHpChange(maxHpBefore);
      updateHudAll(); refreshOpenPanels(); saveGameState();
    }

    function testLevelUp(count = 1) {
      if (player.level >= MAX_LEVEL) { showToast('Niveau 200 atteint !'); return; }
      const maxHpBefore = getPlayerMaxHp();
      const target = Math.min(MAX_LEVEL, player.level + count), diff = target - player.level;
      player.level = target; player.xp = 0; player.xpToNext = getXpForLevel(player.level);
      player.statPoints += diff * 5; player.spellPoints += diff; unlockEligibleSpells();
      addChatMessage(`🎉 Niveau ${player.level} atteint ! (+${diff * 5} pts carac., +${diff} pt sort)`, '#b45309');
      compensateHpChange(maxHpBefore);
      updateHudAll(); refreshOpenPanels(); saveGameState();
    }

    function testJumpLevel101() { if (player.level >= 101) showToast('Déjà niveau 101+ !'); else testLevelUp(101 - player.level); }
    function statPointCost(key) { return Math.floor(Math.max(0, player.stats[key] || 0) / 100) + 1; }
    function addStatPoint(key, requested = 1) {
      if (player.statPoints <= 0 || currentScene === 'COMBAT') return;
      const maxHpBefore = getPlayerMaxHp();
      const pointsToAdd = Math.max(1, Math.min(10, Math.floor(requested) || 1));
      let added = 0, spent = 0;
      while (added < pointsToAdd) {
        const cost = Math.floor(Math.max(0, (player.stats[key] || 0) + added) / 100) + 1;
        if (spent + cost > player.statPoints) break;
        spent += cost;
        added++;
      }
      if (!added) return;
      player.stats[key] = (player.stats[key] || 0) + added;
      player.statPoints -= spent;
      compensateHpChange(maxHpBefore); updateHudAll(); refreshOpenPanels(); saveGameState();
    }

    function upgradeSpell(spellId) {
      const sp = getCurrentClass().spells.find(s => s.id === spellId); if (!sp) return;
      const curLvl = player.spellLevels[spellId]; if (!curLvl || curLvl >= 6) return;
      if (curLvl === 5 && player.level < sp.obtainLevel + 100) { showToast(`Niveau ${sp.obtainLevel + 100} requis pour le niveau 6 !`); return; }
      if (player.spellPoints < curLvl) { showToast(`Il faut ${curLvl} point(s) de sort !`); return; }
      showActionConfirmation('Améliorer un sort', `Attention, vous allez utiliser ${curLvl} point${curLvl > 1 ? 's' : ''} de sort pour passer le sort ${sp.name} au niveau ${curLvl + 1}. Êtes-vous sûr de vouloir continuer ?`, () => upgradeSpellConfirmed(spellId));
    }
    function upgradeSpellConfirmed(spellId) {
      const sp = getCurrentClass().spells.find(s => s.id === spellId); if (!sp) return;
      const curLvl = player.spellLevels[spellId]; if (!curLvl || curLvl >= 6) return;
      if (curLvl === 5 && player.level < sp.obtainLevel + 100) { showToast(`Niveau ${sp.obtainLevel + 100} requis pour le niveau 6 !`); return; }
      if (player.spellPoints < curLvl) { showToast(`Il faut ${curLvl} point(s) de sort !`); return; }
      player.spellPoints -= curLvl; player.spellLevels[spellId] = curLvl + 1;
      addChatMessage(`✨ ${sp.name} passe niveau ${curLvl + 1} !`, '#0369a1'); updateHudAll(); refreshOpenPanels(); openSpellDetail(spellId); saveGameState();
    }

    function refreshOpenPanels() {
      if (document.getElementById('panel-personnage').classList.contains('open')) { renderCaracteristiquesPanel(); renderPersonnagePanel(); }
      if (document.getElementById('panel-inventaire').classList.contains('open')) renderInventairePanel();
      const spPanelR = document.getElementById('spell-panel');
      if (spPanelR && spPanelR.classList && spPanelR.classList.contains('open')) renderSortsPanel();
      const qPanelR = document.getElementById('panel-quetes');
      if (qPanelR && qPanelR.classList && qPanelR.classList.contains('open')) renderQuestsPanel();
    }

    // ===== QUÊTES, PNJ & ANCRAGE DES PANNEAUX =====
    const QUESTS = {
      eau_du_bain: {
        id: 'eau_du_bain', name: 'Eau du bain', giver: 'Tenva Lakruche',
        desc: 'Tenva Lakruche a besoin d’eau pour ses nymphes. Rapporte-lui 4 Eau prélevées sur les Crabes du Lac.',
        objective: { item: 'quest_eau', itemName: 'Eau', qty: 4, label: 'Ramener à Tenva Lakruche' },
        dropMob: 'crabe', dropChance: 0.5,
        rewards: { xp: 75, kamas: 25 }
      }
    };
    const QUEST_ITEM_DEFS = {
      quest_eau: { id: 'quest_eau', name: 'Eau', icon: '💧', cat: 'quest', questId: 'eau_du_bain', desc: 'Une fiole d’eau pure demandée par Tenva Lakruche.' }
    };
    function questState(qid) { return (player.quests && player.quests[qid]) || 'off'; }
    function countQuestItem(itemId) { return player.inventory.filter(i => i.id === itemId && i.cat === 'quest').reduce((s, i) => s + (i.qty || 1), 0); }
    function acceptQuest(qid) {
      const q = QUESTS[qid]; if (!q || questState(qid) !== 'off') return;
      if (!player.quests) player.quests = {};
      player.quests[qid] = 'active';
      addChatMessage('📜 Quête lancée : ' + q.name + ' — ' + q.objective.label + ' : x' + q.objective.qty + ' ' + q.objective.itemName + '.', '#0369a1');
      showToast('Quête lancée : ' + q.name);
      renderQuestsPanel(); saveGameState();
    }
    function removeAllQuestItems(qid) { for (let i = player.inventory.length - 1; i >= 0; i--) { const it = player.inventory[i]; if (it && it.cat === 'quest' && it.questId === qid) player.inventory.splice(i, 1); } }
    function turnInQuest(qid) {
      const q = QUESTS[qid]; if (!q || questState(qid) !== 'active') return;
      if (countQuestItem(q.objective.item) < q.objective.qty) { showToast('Objectif non terminé !'); return; }
      removeAllQuestItems(qid);
      player.quests[qid] = 'done'; player.kamas += q.rewards.kamas;
      addChatMessage('📜 Quête terminée : ' + q.name + ' (+' + q.rewards.xp + ' XP, +' + q.rewards.kamas + ' kamas).', '#15803d');
      showToast('Quête terminée : ' + q.name + ' !');
      grantExperience(q.rewards.xp);
      renderQuestsPanel(); renderInventairePanel(); updateHudAll(); saveGameState();
    }
    function rollQuestDrops(type) {
      const out = [];
      Object.values(QUESTS).forEach(q => {
        if (questState(q.id) !== 'active' || q.dropMob !== type) return;
        if (Math.random() < q.dropChance) { const d = QUEST_ITEM_DEFS[q.objective.item]; if (d) out.push({ id: d.id, name: d.name, icon: d.icon, cat: 'quest', questId: d.questId, qty: 1, desc: d.desc }); }
      });
      return out;
    }
    function renderQuestsPanel() {
      const main = document.getElementById('quest-main'), list = document.getElementById('quest-list');
      if (!main || !list) return;
      const activeQ = Object.values(QUESTS).find(q => questState(q.id) === 'active');
      if (activeQ) {
        const have = countQuestItem(activeQ.objective.item), need = activeQ.objective.qty, complete = have >= need;
        main.innerHTML = '<div class="quest-step-title">Étape : ' + escapeHtml(activeQ.name) + '</div>'
          + '<div class="quest-desc">' + escapeHtml(activeQ.desc) + '</div>'
          + '<div class="quest-objective">' + escapeHtml(activeQ.objective.label) + ' : x' + need + ' ' + escapeHtml(activeQ.objective.itemName) + ' <strong>(' + Math.min(have, need) + '/' + need + ')</strong></div>'
          + '<div class="quest-rewards">Récompenses : ' + activeQ.rewards.xp + ' XP • ' + activeQ.rewards.kamas + ' kamas</div>'
          + (complete ? '<div class="quest-rewards" style="margin-top:7px;color:#15803d;">✔ Objectif atteint ! Retourne voir ' + escapeHtml(activeQ.giver) + ' pour terminer la quête.</div>' : '');
      } else {
        main.innerHTML = '<div class="quest-empty">Aucune quête en cours.</div>'
          + '<div class="quest-desc" style="margin-top:6px;">Explore la carte et clique sur un PNJ (nom en doré au-dessus de sa tête) pour lancer une quête.</div>';
      }
      let rows = '';
      Object.values(QUESTS).forEach(q => {
        const st = questState(q.id);
        const lbl = st === 'done' ? '<span class="quest-state-done">✔ Terminée</span>' : st === 'active' ? '<span class="quest-state-active">● En cours</span>' : '<span class="quest-state-off">○ Non lancée</span>';
        rows += '<div class="quest-row"><span>' + escapeHtml(q.name) + '</span>' + lbl + '</div>';
      });
      list.innerHTML = '<div class="quest-step-title" style="margin-bottom:5px;">Liste des quêtes</div>' + rows;
    }
    function openQuestsPanel() {
      const p = document.getElementById('panel-quetes'); if (!p) return;
      const wasOpen = p.classList.contains('open'); closeAllHudModals();
      if (wasOpen) return;
      p.classList.add('open'); renderQuestsPanel(); anchorDockPanel(p, document.getElementById('btn-menu-quetes'));
    }
    function closeQuestsPanel() { const p = document.getElementById('panel-quetes'); if (p) p.classList.remove('open'); }
    function openInventoryPanel() {
      const p = document.getElementById('panel-inventaire'); if (!p) return;
      const wasOpen = p.classList.contains('open'); closeAllHudModals();
      if (wasOpen) return;
      p.classList.add('open'); anchorDockPanel(p, document.getElementById('btn-menu-inv')); renderInventairePanel(); showInvDetail(findInvItemById(invDetailId));
    }
    function closeInventoryPanel() { const p = document.getElementById('panel-inventaire'); if (p) p.classList.remove('open'); }
    function openCaracPanel() {
      const p = document.getElementById('panel-personnage'); if (!p) return;
      const wasOpen = p.classList.contains('open'); closeAllHudModals();
      if (wasOpen) return;
      p.classList.add('open'); renderCaracteristiquesPanel(); renderPersonnagePanel(); anchorDockPanel(p, document.getElementById('btn-menu-carac'));
    }
    function closeCaracPanel() { const p = document.getElementById('panel-personnage'); if (p) p.classList.remove('open'); }
    function anchorDockPanel(panel, btn) {
      if (!panel || !btn) return;
      panel.style.maxHeight = '';
      const s = globalUiScale || 1;
      const dock = panel.offsetParent, hud = document.getElementById('dofus-bottom-hud');
      if (dock && hud) {
        const dockRect = dock.getBoundingClientRect(), hudRect = hud.getBoundingClientRect();
        const dockScale = dock.offsetHeight ? dockRect.height / dock.offsetHeight : s;
        const lift = (dockRect.top - hudRect.top) / dockScale;
        panel.style.bottom = lift >= 0 ? `calc(100% + ${lift}px)` : `calc(100% - ${-lift}px)`;
      }
      const b = btn.getBoundingClientRect ? btn.getBoundingClientRect() : { left: 0, width: 0 };
      const margin = 12, vw = window.innerWidth || 1280;
      panel.style.right = 'auto';
      const estW = (panel.offsetWidth || 0) * s;
      let desired = (b.left || 0) + (b.width || 0) / 2 - estW / 2;
      desired = Math.max(margin, Math.min(desired, vw - estW - margin));
      const op = panel.offsetParent;
      if (op && op.getBoundingClientRect) panel.style.left = Math.round((desired - op.getBoundingClientRect().left) / s) + 'px';
      else panel.style.left = Math.round(desired / s) + 'px';
      // Auto-correction : mesure la position réelle à l'écran et ajuste (indépendant du zoom)
      for (let i = 0; i < 6; i++) {
        const r = panel.getBoundingClientRect();
        if (!r || !r.width) break;
        const targetLeft = Math.max(margin, Math.min((b.left || 0) + (b.width || 0) / 2 - r.width / 2, vw - r.width - margin));
        const dl = targetLeft - r.left;
        if (Math.abs(dl) < 1) break;
        const lw = panel.offsetWidth || r.width;
        const sEff = lw > 0 ? r.width / lw : s;
        const cur = parseFloat(panel.style.left) || 0;
        panel.style.left = Math.round(cur + dl / sEff) + 'px';
      }
      const rf = panel.getBoundingClientRect();
      if (rf && rf.width) {
        const lw2 = panel.offsetWidth || rf.width;
        const s2 = lw2 > 0 ? rf.width / lw2 : s;
        const cur2 = parseFloat(panel.style.left) || 0;
        const overR = rf.right - (vw - margin);
        if (overR > 0) panel.style.left = Math.round(cur2 - overR / s2) + 'px';
        else { const overL = margin - rf.left; if (overL > 0) panel.style.left = Math.round(cur2 + overL / s2) + 'px'; }
      }
      // Recalcule depuis la hauteur CSS de référence afin que les réouvertures ne réduisent pas le panneau.
      const rv = panel.getBoundingClientRect();
      if (rv && rv.height) {
        const lh3 = panel.offsetHeight || rv.height;
        const sV = lh3 > 0 ? rv.height / lh3 : s;
        const availableHeight = (rv.bottom - 70) / sV;
        if (availableHeight < lh3) panel.style.maxHeight = Math.max(240, Math.floor(availableHeight)) + 'px';
      }
    }
    function positionFloatingHudWindows() {
      const hud = document.getElementById('dofus-bottom-hud');
      const map = document.getElementById('big-minimap-modal');
      const spellDetails = document.getElementById('spell-detail-float');
      if (!hud) return;
      const scale = globalUiScale || 1;
      const availableHeight = Math.max(0, Math.floor(window.innerHeight / scale - hud.offsetHeight - 40));
      if (map) {
        map.style.setProperty('--hud-banner-height', `${hud.offsetHeight}px`);
        map.style.setProperty('--map-window-max-height', `${Math.min(520, availableHeight)}px`);
        map.style.setProperty('--map-canvas-max-height', `${Math.max(0, Math.min(360, availableHeight - 130))}px`);
      }
      if (spellDetails) {
        spellDetails.style.setProperty('--hud-banner-height', `${hud.offsetHeight}px`);
        spellDetails.style.setProperty('--spell-detail-max-height', `${availableHeight}px`);
      }
    }
    function repositionOpenPanels() {
      [['spell-panel', 'btn-menu-sorts'], ['panel-quetes', 'btn-menu-quetes'], ['panel-inventaire', 'btn-menu-inv'], ['panel-personnage', 'btn-menu-carac']].forEach(pair => {
        const p = document.getElementById(pair[0]);
        if (p && p.classList.contains('open')) anchorDockPanel(p, document.getElementById(pair[1]));
      });
      positionFloatingHudWindows();
    }
    const OVERWORLD_PNJS = [];
    function spawnOverworldPnjs() {
      if (OVERWORLD_PNJS.length) return;
      let spot = null;
      for (let y = 1; y < OW_ROWS - 1 && !spot; y++) for (let x = 1; x < OW_COLS - 1 && !spot; x++) {
        const t = worldMap[y] && worldMap[y][x];
        if (!t || !t.walkable || t.prop || t.biome === 'void' || t.biome === 'lac') continue;
        const nearLac = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(d => { const n = worldMap[y + d[1]] && worldMap[y + d[1]][x + d[0]]; return n && n.biome === 'lac'; });
        if (nearLac) spot = { x, y };
      }
      if (!spot) for (let y = 1; y < OW_ROWS - 1 && !spot; y++) for (let x = 1; x < OW_COLS - 1 && !spot; x++) { const t = worldMap[y] && worldMap[y][x]; if (t && t.walkable && !t.prop && t.biome === 'lac') spot = { x, y }; }
      if (!spot) for (let y = 1; y < OW_ROWS - 1 && !spot; y++) for (let x = 1; x < OW_COLS - 1 && !spot; x++) { const t = worldMap[y] && worldMap[y][x]; if (t && t.walkable && !t.prop && MOB_GROUP_CONFIG[t.biome]) spot = { x, y }; }
      if (!spot) spot = { x: Math.floor(OW_COLS / 2), y: Math.floor(OW_ROWS / 2) };
      const w = owTileToWorld(spot.x, spot.y);
      OVERWORLD_PNJS.push({ id: 'tenva', name: 'Tenva Lakruche', x: spot.x, y: spot.y, wx: w.x, wy: w.y });
    }
    function pnjNearPoint(wx, wy, radius = 34) { for (const p of OVERWORLD_PNJS) { if (Math.hypot(p.wx - wx, p.wy - wy) <= radius) return p; } return null; }
    function openPnjContextMenu(pnj, cx, cy) {
      if (!pnj || combatState) return;
      const menu = document.getElementById('pnj-context-menu'); if (!menu) return;
      let body = '';
      Object.values(QUESTS).forEach(q => {
        const st = questState(q.id);
        if (st === 'off') {
          body += '<div class="zcm-question">' + escapeHtml(q.desc) + '</div>'
            + '<button class="mcm-btn" onclick="acceptQuest(\'' + q.id + '\'); closePnjContextMenu();">📜 Accepter la quête : ' + escapeHtml(q.name) + '</button>';
        } else if (st === 'active') {
          const have = countQuestItem(q.objective.item), need = q.objective.qty;
          body += '<div class="zcm-question" style="font-weight:800;">' + escapeHtml(q.objective.label) + ' : x' + need + ' ' + escapeHtml(q.objective.itemName) + ' <strong>(' + Math.min(have, need) + '/' + need + ')</strong></div>';
          if (have >= need) body += '<button class="mcm-btn attack" onclick="turnInQuest(\'' + q.id + '\'); closePnjContextMenu();">✔ Rendre la quête</button>';
          else body += '<div class="zcm-question">Les ' + escapeHtml(q.objective.itemName) + ' se trouvent sur les Crabes du Lac.</div>';
        } else {
          body += '<div class="zcm-question" style="font-weight:800;">Merci encore pour ton aide, aventurier !</div>';
        }
      });
      menu.innerHTML = '<div class="mcm-title">🧍 ' + escapeHtml(pnj.name) + ' (PNJ)</div>' + body;
      const p = owGroupScreenPos(pnj.wx, pnj.wy);
      menu.style.visibility = 'hidden'; menu.style.display = 'block';
      const mw = menu.offsetWidth, mh = menu.offsetHeight;
      let px = p.x - mw / 2, py = p.y + 26 * p.scale;
      px = Math.max(10, Math.min(window.innerWidth - mw - 10, px));
      if (py + mh > window.innerHeight - 10) py = p.y - 44 * p.scale - mh;
      menu.style.left = Math.max(10, px) + 'px';
      menu.style.top = Math.max(10, py) + 'px';
      menu.style.visibility = 'visible';
    }
    function closePnjContextMenu() { const m = document.getElementById('pnj-context-menu'); if (m) m.style.display = 'none'; }
    function drawOverworldPnj(c, pnj) {
      drawGenericPlayer(c, pnj.wx, pnj.wy, 1, false, '#60a5fa', '#1e3a8a');
      const st = questState('eau_du_bain');
      const mark = st === 'off' ? '!' : (st === 'active' ? '?' : '✔');
      c.save(); c.font = 'bold 12px Segoe UI'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 3;
      c.strokeStyle = 'rgba(15,23,42,0.85)';
      c.strokeText(pnj.name, pnj.wx, pnj.wy - 36); c.fillStyle = '#fde047'; c.fillText(pnj.name, pnj.wx, pnj.wy - 36);
      c.strokeText(mark, pnj.wx, pnj.wy - 50); c.fillStyle = st === 'done' ? '#a3e635' : '#f87171'; c.fillText(mark, pnj.wx, pnj.wy - 50);
      c.restore();
    }

    function saveGameState() {
      const data = {
        name: player.name, classId: player.classId, tunicColor: player.tunicColor, capeColor: player.capeColor,
        level: player.level, xp: player.xp, xpToNext: player.xpToNext, hp: typeof player.hp === 'number' ? player.hp : getPlayerMaxHp(), kamas: player.kamas,
        statPoints: player.statPoints, spellPoints: player.spellPoints, stats: player.stats,
        equipment: player.equipment, spellLevels: player.spellLevels, spellBar: player.spellBar, itemBar: player.itemBar, inventory: player.inventory, quests: player.quests || {},
        wx: owPlayer.wx, wy: owPlayer.wy, zaaps: zaaps_decouverts
      };
      memoryFallbackSave = data;
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) {}
    }

    function loadSavedGameData() {
      try { const raw = localStorage.getItem(SAVE_KEY); if (raw) { const p = JSON.parse(raw); if (p && p.classId && classesData[p.classId]) return p; } } catch (e) {}
      return memoryFallbackSave;
    }

    function manualSaveGame() { saveGameState(); closeAllHudModals(); addChatMessage('💾 Partie sauvegardée !', '#15803d'); showToast('💾 Sauvegarde effectuée !'); }

    function setScreenVisibility(scene) {
      const leavingCombat = currentScene === 'COMBAT' && scene !== 'COMBAT';
      if (scene === 'COMBAT') activeHotbarMode = 'spells';
      else if (scene === 'OVERWORLD' || scene === 'INTERIOR') activeHotbarMode = 'items';
      currentScene = scene;
      if (scene === 'COMBAT') setChatChannel('combat');
      else if (leavingCombat) setChatChannel('system');
      document.getElementById('main-menu-screen').classList.toggle('active', scene === 'MAIN_MENU');
      document.getElementById('char-create-screen').classList.toggle('active', scene === 'CHAR_CREATE');
      document.getElementById('overworld-screen').classList.toggle('active', scene === 'OVERWORLD');
      document.getElementById('interior-screen').classList.toggle('active', scene === 'INTERIOR');
      document.getElementById('combat-screen').classList.toggle('active', scene === 'COMBAT');
      document.getElementById('global-hud-layer').classList.toggle('visible', scene === 'OVERWORLD' || scene === 'INTERIOR' || scene === 'COMBAT');
      const caBtns = document.getElementById('combat-actions');
      if (caBtns) caBtns.classList.toggle('off', scene !== 'COMBAT');
      renderHotbarModeTabs();
      if (scene === 'COMBAT') { renderCombatHudSpellBar(); renderCombatTimeline(); renderCombatChallenges(); }
      else if (scene === 'OVERWORLD' || scene === 'INTERIOR') renderBottomSpellBar();
      if (scene === 'OVERWORLD') resizeOverworldCanvas();
      else if (scene === 'INTERIOR') resizeInteriorCanvas();
      else if (scene === 'COMBAT') resizeCombatCanvas();
    }

    function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }

    function refreshMainMenu() {
      const save = loadSavedGameData(), playBtn = document.getElementById('btn-play-save'), infoBox = document.getElementById('mm-save-info');
      if (save) {
        const cls = classesData[save.classId]; playBtn.disabled = false;
        infoBox.innerHTML = `💾 Sauvegarde : <strong style="color:#9a3412;">${escapeHtml(save.name)}</strong> (${cls.name} (${cls.role}) • Niv. ${save.level || 1} • 🪙 ${save.kamas} K)`;
      } else { playBtn.disabled = true; infoBox.textContent = 'Aucune sauvegarde trouvée. Créez un personnage pour commencer !'; }
    }

    function openCharacterCreation() { draftChar.classId = 'iop'; draftChar.paletteIdx = 0; document.getElementById('cc-name-input').value = ''; renderCreationOptions(); updateCreatePreview(); setScreenVisibility('CHAR_CREATE'); }
    function returnToMainMenu() { refreshMainMenu(); setScreenVisibility('MAIN_MENU'); }
    function quitToMainMenu() {
      closeAllHudModals();
      if (currentScene === 'INTERIOR') { const ret = instanceState.returnCoords, pos = owTileToWorld(ret.x, ret.y); owPlayer.wx = pos.x; owPlayer.wy = pos.y; }
      saveGameState(); refreshMainMenu(); setScreenVisibility('MAIN_MENU');
    }

    function renderCreationOptions() {
      const cg = document.getElementById('cc-class-grid'); cg.innerHTML = '';
      Object.values(classesData).forEach(cls => {
        const card = document.createElement('div'); card.className = `cc-class-card ${draftChar.classId === cls.id ? 'selected' : ''}`;
        card.onclick = () => { draftChar.classId = cls.id; const idx = CLOTHING_PALETTES.findIndex(p => p.tunic === cls.defaultTunic); if (idx >= 0) draftChar.paletteIdx = idx; renderCreationOptions(); updateCreatePreview(); };
        card.innerHTML = `<div class="cc-class-icon">${classIconHtml(cls.id)}</div><div class="cc-class-title">${escapeHtml(cls.classTitle)}</div><div class="cc-class-role">${escapeHtml(cls.classDescription)}</div><div class="cc-class-stats">${getIconSVG('vitalite')} ${cls.baseHp} PV<br>${getIconSVG('pa')} ${cls.pa} PA •<span class=\"pr-dot\" style=\"display:inline-block;vertical-align:-1px;\"></span> ${cls.pm} PM</div>`;
        cg.appendChild(card);
      });
      const sw = document.getElementById('cc-color-swatches'); sw.innerHTML = '';
      CLOTHING_PALETTES.forEach((pal, idx) => {
        const btn = document.createElement('button'); btn.className = `swatch-btn ${draftChar.paletteIdx === idx ? 'selected' : ''}`;
        btn.style.backgroundColor = pal.tunic; btn.title = pal.label;
        btn.onclick = () => { draftChar.paletteIdx = idx; renderCreationOptions(); updateCreatePreview(); };
        sw.appendChild(btn);
      });
    }

    function updateCreatePreview() {
      const rawName = document.getElementById('cc-name-input').value.trim(), cls = classesData[draftChar.classId];
      document.getElementById('cc-preview-label').textContent = `${rawName || 'Aventurier'} • ${cls.classTitle}`;
      document.getElementById('cc-statue-hint').textContent = `Départ : ${STATUE_CONFIG[cls.id].label}`;
    }

    function normalizeCharacterName(name) { const trimmed = String(name || '').trim(); return trimmed ? trimmed.charAt(0).toLocaleUpperCase('fr-FR') + trimmed.slice(1) : ''; }
    function confirmCharacterCreation() {
      const rawName = normalizeCharacterName(document.getElementById('cc-name-input').value);
      if (rawName.length < 4) { showToast("⚠️ Le nom doit comporter au moins 4 caractères !"); document.getElementById('cc-name-input').focus(); return; }
      const pal = CLOTHING_PALETTES[draftChar.paletteIdx] || CLOTHING_PALETTES[0];
      player.name = rawName; player.classId = draftChar.classId; player.tunicColor = pal.tunic; player.capeColor = pal.cape;
      player.level = 1; player.xp = 0; player.xpToNext = 100; player.kamas = 0; player.statPoints = 0; player.spellPoints = 0;
      player.stats = createFreshStats(); player.equipment = createEmptyEquipment(); recomputeEquipBonuses();
      player.hp = getPlayerMaxHp();
      player.inventory = JSON.parse(JSON.stringify(DEFAULT_INVENTORY)); player.itemBar = Array(12).fill(null); initClassSpellLevels(player.classId); normalizeSpellBar(null);
      zaaps_decouverts = {}; minimapBaseImage = null; bigMapBaseImage = null; spawnPlayerAtClassStatue(player.classId); saveGameState(); launchOverworldFromMenu(true);
    }

    function loadExistingSaveAndPlay() {
      const save = loadSavedGameData(); if (!save) return;
      player.name = normalizeCharacterName(save.name || 'Aventurier'); if (player.name.length < 4) player.name = 'Aventurier'; player.classId = save.classId;
      player.tunicColor = save.tunicColor || classesData[save.classId].defaultTunic;
      player.capeColor = save.capeColor || classesData[save.classId].defaultCape;
      player.level = save.level || 1; player.xp = save.xp || 0; player.xpToNext = save.xpToNext || getXpForLevel(player.level);
      player.kamas = typeof save.kamas === 'number' ? save.kamas : 0; player.statPoints = save.statPoints || 0; player.spellPoints = save.spellPoints || 0;
      player.stats = save.stats ? { ...createFreshStats(), ...save.stats } : createFreshStats();
      player.equipment = save.equipment ? { ...createEmptyEquipment(), ...save.equipment } : createEmptyEquipment(); recomputeEquipBonuses();
      player.hp = typeof save.hp === 'number' ? Math.max(1, Math.min(getPlayerMaxHp(), save.hp)) : getPlayerMaxHp();
      player.spellLevels = save.spellLevels || {}; unlockEligibleSpells(); normalizeSpellBar(save.spellBar);
      player.inventory = Array.isArray(save.inventory) ? save.inventory : JSON.parse(JSON.stringify(DEFAULT_INVENTORY));
      normalizeItemBar(save.itemBar);
      player.quests = save.quests ? { ...save.quests } : {};
      zaaps_decouverts = save.zaaps ? { ...save.zaaps } : {}; minimapBaseImage = null; bigMapBaseImage = null;
      if (typeof save.wx === 'number' && typeof save.wy === 'number' && isWorldPosWalkable(save.wx, save.wy, OW_COLS, OW_ROWS, worldMap)) { owPlayer.wx = save.wx; owPlayer.wy = save.wy; }
      else spawnPlayerAtClassStatue(player.classId);
      owPlayer.waypoints = []; owPlayer.pendingZaap = null; owPlayer.pendingPortal = null; owPlayer.pendingMob = null; launchOverworldFromMenu(false);
    }

    function launchOverworldFromMenu(isNew) {
      lastBiomeId = ''; owCamera.zoom = OW_ZOOM_MIN; setScreenVisibility('OVERWORLD'); resizeOverworldCanvas(); centerCameraOnPlayer(true); updateHudAll();
      chatHistory.system.length = 0; chatHistory.combat.length = 0; setChatChannel('system');
      if (isNew) { addChatMessage(`⚔️ Bienvenue sur Incarnam, ${player.name} (${getCurrentClass().name}) !`, '#9a3412'); addChatMessage(`🏛️ Vous apparaissez au pied de la ${STATUE_CONFIG[player.classId].label}.`, '#0369a1'); showToast(`Bienvenue ${player.name} !`); }
      else { addChatMessage(`💾 Partie chargée : ${player.name} (${getCurrentClass().name} Niv. ${player.level}).`, '#0369a1'); showToast(`Bon retour ${player.name} !`); }
    }

    function drawHudPortraitsAndPaperdoll() {
      const portrait = document.getElementById('profileAvatarCanvas');
      if (portrait) { const c = portrait.getContext('2d'); c.clearRect(0, 0, portrait.width, portrait.height); c.save(); c.translate(portrait.width/2, portrait.height*1.07); c.scale(2.35, 2.35); drawGenericPlayer(c, 0, 0, 1, false, player.tunicColor, player.capeColor, true); c.restore(); }
      const pd = document.getElementById('invPaperdollCanvas');
      if (pd) { const c = pd.getContext('2d'); c.clearRect(0, 0, pd.width, pd.height); c.save(); c.translate(pd.width/2, pd.height*0.78); c.scale(1.65, 1.65); drawGenericPlayer(c, 0, 0, 1, false, player.tunicColor, player.capeColor, true); c.restore(); }
    }

    function renderHotbarModeTabs() {
      [['spells', 'hotbar-tab-spells'], ['items', 'hotbar-tab-items']].forEach(([mode, id]) => {
        const button = document.getElementById(id);
        if (!button) return;
        const active = activeHotbarMode === mode;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
      });
    }
    function setHotbarMode(mode) {
      if (mode !== 'spells' && mode !== 'items') return;
      activeHotbarMode = mode;
      renderHotbar();
    }
    function renderHotbar() {
      const tip = document.getElementById('hotbar-hover-tip'); if (tip) tip.style.display = 'none';
      renderHotbarModeTabs();
      if (currentScene === 'COMBAT' && activeHotbarMode === 'spells') renderCombatHudSpellBar();
      else renderBottomSpellBar();
    }
    function renderConsumableHotbar() {
      const bar = document.getElementById('hud-spell-bar'); if (!bar) return; bar.innerHTML = '';
      normalizeItemBar(player.itemBar);
      for (let i = 0; i < 12; i++) {
        const shortcut = player.itemBar[i], slot = document.createElement('div');
        const count = shortcut ? player.inventory.filter(item => item.id === shortcut.id && item.cat === 'consumable').reduce((total, item) => total + Math.max(0, item.qty || 0), 0) : 0;
        slot.className = `hud-spell-slot item-shortcut ${shortcut ? '' : 'empty'} ${shortcut && count === 0 ? 'depleted' : ''}`;
        wireConsumableDrop(slot, i);
        if (shortcut) {
          slot.title = `${shortcut.name}${count > 0 ? ` (x${count})` : ' (épuisé)'} — Glisser hors de l’emplacement pour retirer`;
          slot.innerHTML = `<span class="hud-spell-icon">${shortcut.icon}</span>${count > 0 ? `<span class="hud-item-qty">${count}</span>` : ''}`;
          slot.draggable = true;
          slot.addEventListener('dragstart', event => beginItemBarDrag(event, i));
          slot.addEventListener('dragend', event => {
            if (event.dataTransfer.dropEffect === 'none') clearItemBarSlot(i);
          });
          slot.onclick = () => {
            const bagIndex = player.inventory.findIndex(item => item.id === shortcut.id && item.cat === 'consumable');
            if (bagIndex < 0) { showToast('Aucun exemplaire de cet objet.'); return; }
            consumeItem(bagIndex);
          };
        }
        bar.appendChild(slot);
      }
    }
    const SPELL_GLYPHS = {
      sword: '<path d="m25 3 4-1-1 5L13 24l-5-5L23 4z" fill="#fff2d2" stroke="#30231a" stroke-width="1.4" stroke-linejoin="round"/><path d="m8 18 6 6-3 3-6-6z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1.3"/><path d="m4 22 6 6" stroke="#30231a" stroke-width="2.2" stroke-linecap="round"/>',
      doubleSword: '<path d="m21 4 4-1-1 5-12 13-4-4zM7 5l-4-1 1 5 12 13 4-4z" fill="#fff2d2" stroke="#30231a" stroke-width="1.35" stroke-linejoin="round"/><path d="m11 18 10 0M11 14l-2 2" stroke="var(--spell-accent)" stroke-width="2.3" stroke-linecap="round"/>',
      arrow: '<path d="m4 25 17-17 2 2L6 27z" fill="#fff2d2" stroke="#30231a" stroke-width="1.4"/><path d="m18 8 10-4-4 10-1-5z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1.2" stroke-linejoin="round"/><path d="m5 24-1-6 5 3m-3 6 6-1-3-5" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1.1" stroke-linejoin="round"/>',
      fireArrow: '<path d="M8 22c-4-5 1-8 1-12 3 2 4 4 4 6 4-4 3-9 3-11 7 6 9 12 5 18-3 5-10 5-13-1z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1.2"/><path d="m3 27 17-17 2 2L5 29z" fill="#fff2d2" stroke="#30231a" stroke-width="1.2"/><path d="m19 10 9-4-4 9-1-4z" fill="#f8d77a" stroke="#30231a" stroke-width="1"/>',
      iceArrow: '<path d="M8 8 24 24M24 8 8 24M16 4v24M4 16h24" stroke="var(--spell-accent)" stroke-width="2.4" stroke-linecap="round"/><path d="m4 25 17-17 2 2L6 27z" fill="#fff2d2" stroke="#30231a" stroke-width="1.2"/><path d="m18 8 10-4-4 10-1-5z" fill="#9ce5f2" stroke="#30231a" stroke-width="1"/>',
      poisonArrow: '<path d="m4 25 17-17 2 2L6 27z" fill="#fff2d2" stroke="#30231a" stroke-width="1.2"/><path d="m18 8 10-4-4 10-1-5z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1"/><path d="M10 6c0 2-2 3-2 5a2 2 0 0 0 4 0c0-2-2-3-2-5zm9 10c0 1.5-1.5 2.5-1.5 4a1.5 1.5 0 0 0 3 0c0-1.5-1.5-2.5-1.5-4z" fill="#b5dc6b" stroke="#30231a" stroke-width=".9"/>',
      waterArrow: '<path d="M8 8 24 24M24 8 8 24" stroke="#80d8ea" stroke-width="2" stroke-linecap="round"/><path d="m4 25 17-17 2 2L6 27z" fill="#fff2d2" stroke="#30231a" stroke-width="1.2"/><path d="m18 8 10-4-4 10-1-5z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1"/><path d="M10 10c0 2-2 3-2 5a2 2 0 0 0 4 0c0-2-2-3-2-5z" fill="#8de0ee"/>',
      target: '<circle cx="15" cy="17" r="10" fill="#e8d7b6" stroke="#34271c" stroke-width="1.5"/><circle cx="15" cy="17" r="6" fill="none" stroke="var(--spell-accent)" stroke-width="2"/><circle cx="15" cy="17" r="2" fill="#fff2d2" stroke="#34271c" stroke-width="1"/><path d="m3 28 13-13 2 2L5 30z" fill="#fff2d2" stroke="#34271c" stroke-width="1.1"/><path d="m14 15 11-10-4 12-2-4z" fill="var(--spell-accent)" stroke="#34271c" stroke-width="1"/>',
      bow: '<path d="M7 4c18 4 18 20 0 24M7 4v24" fill="none" stroke="#e5c27a" stroke-width="3" stroke-linecap="round"/><path d="M7 4c7 7 7 17 0 24" fill="none" stroke="#fff2d2" stroke-width="1.2"/><path d="M7 16h20" stroke="#fff2d2" stroke-width="1.5"/><path d="m23 12 6 4-6 4z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1"/>',
      burst: '<path d="m16 2 3 8 8-3-4 8 7 4-9 1-1 9-5-7-8 5 3-9-8-4 9-1z" fill="var(--spell-accent)" stroke="#34271c" stroke-width="1.5" stroke-linejoin="round"/><path d="m16 9 1.5 5 4.5 1.5-4.5 1.5L16 23l-1.5-6-4.5-1.5 4.5-1.5z" fill="#fff2d2"/>',
      wind: '<path d="M4 10h16c6 0 6-7 1-7-2 0-3 1-3 3M3 16h22c4 0 4 6 0 6-2 0-3-1-3-3M5 22h7" fill="none" stroke="#fff2d2" stroke-width="2.8" stroke-linecap="round"/><path d="M4 10h9M3 16h11" stroke="var(--spell-accent)" stroke-width="1.4" stroke-linecap="round"/>',
      portal: '<circle cx="16" cy="16" r="11" fill="none" stroke="#fff2d2" stroke-width="2.5"/><ellipse cx="16" cy="16" rx="5" ry="10" fill="none" stroke="var(--spell-accent)" stroke-width="2"/><path d="M4 16h24M16 4v24" stroke="#fff2d2" stroke-width="1.1" opacity=".8"/>',
      scroll: '<path d="M7 5h16v20H7a3 3 0 0 1 0-6h13V5z" fill="#f1dfb8" stroke="#34271c" stroke-width="1.5" stroke-linejoin="round"/><path d="M10 10h9m-9 4h7m-7 8h9" stroke="var(--spell-accent)" stroke-width="2" stroke-linecap="round"/><path d="M7 19a3 3 0 0 0 0 6" fill="none" stroke="#34271c" stroke-width="1.4"/>',
      vial: '<path d="M12 3h8v4l-2 2v3l5 8a5 5 0 0 1-4 8H8a5 5 0 0 1-4-8l5-8V9L7 7V3z" fill="#f0dfbd" stroke="#34271c" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 20h15l1 2a4 4 0 0 1-4 4H8a4 4 0 0 1-3-2z" fill="var(--spell-accent)" stroke="#34271c" stroke-width="1"/><path d="M10 4h12M9 15h12" stroke="#fff4d8" stroke-width="1.5"/>',
      heart: '<path d="M16 27S4 20 4 12a6 6 0 0 1 11-3 6 6 0 0 1 11 3c0 8-10 15-10 15z" fill="#f4d2bf" stroke="#34271c" stroke-width="1.5"/><path d="M16 11v9m-4.5-4.5h9" stroke="var(--spell-accent)" stroke-width="2.6" stroke-linecap="round"/>',
      shield: '<path d="M16 3 27 7v8c0 7-5 11-11 14C10 26 5 22 5 15V7z" fill="#efe1c0" stroke="#34271c" stroke-width="1.7"/><path d="M16 7v17c4-2 7-5 7-10V9z" fill="var(--spell-accent)"/><path d="m12 16 3 3 6-7" fill="none" stroke="#fff7e2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
      lightning: '<path d="m18 2-12 16h8l-1 12 13-18h-8z" fill="var(--spell-accent)" stroke="#34271c" stroke-width="1.6" stroke-linejoin="round"/><path d="m18 7-7 10h6l-1 6 7-10h-6z" fill="#fff2d2"/>',
      thorn: '<path d="M16 28V5m0 8c-5 0-8-3-8-8 5 0 8 3 8 8zm0 6c5 0 8-3 8-8-5 0-8 3-8 8z" fill="var(--spell-accent)" stroke="#34271c" stroke-width="1.5" stroke-linejoin="round"/><path d="m12 25 4-4 4 4" fill="none" stroke="#fff2d2" stroke-width="1.8"/>',
      star: '<path d="m16 2 4 9 10 1-7.5 6.5 2.2 10L16 23l-8.7 5.5 2.2-10L2 12l10-1z" fill="var(--spell-accent)" stroke="#34271c" stroke-width="1.4" stroke-linejoin="round"/><path d="m16 8 2 5 5 .5-4 3.5 1 5-4-2.8-4 2.8 1-5-4-3.5 5-.5z" fill="#fff2d2"/>',
      ghost: '<path d="M7 27V14a9 9 0 0 1 18 0v13l-4-3-3 3-3-3-4 3z" fill="#eee7d6" stroke="#34271c" stroke-width="1.5" stroke-linejoin="round"/><circle cx="13" cy="15" r="1.5" fill="var(--spell-accent)"/><circle cx="20" cy="15" r="1.5" fill="var(--spell-accent)"/><path d="M14 20h5" stroke="#34271c" stroke-width="1.4" stroke-linecap="round"/>',
      hourglass: '<path d="M8 4h16M8 28h16M10 5c0 5 3 7 6 11-3 4-6 6-6 11m12-22c0 5-3 7-6 11 3 4 6 6 6 11" fill="none" stroke="#f1e4c9" stroke-width="2.2" stroke-linecap="round"/><path d="m12 9 4 5 4-5m-8 14 4-5 4 5z" fill="var(--spell-accent)" stroke="#34271c" stroke-width="1"/>',
      wings: '<path d="M15 15C8 5 4 6 4 6c0 7 3 11 11 12-6 2-8 5-8 9 5 0 9-2 11-8 2 6 6 8 11 8 0-4-2-7-8-9 8-1 11-5 11-12 0 0-4-1-11 9z" fill="#f1e5c7" stroke="#34271c" stroke-width="1.5" stroke-linejoin="round"/><path d="M16 17 9 9m7 9 14-9M16 18 9 24m7-6 14 6" stroke="var(--spell-accent)" stroke-width="1.4"/>',
      mute: '<path d="M5 12v8h6l8 6V6l-8 6z" fill="#f1e5c7" stroke="#34271c" stroke-width="1.5" stroke-linejoin="round"/><path d="m22 12 7 8m0-8-7 8" stroke="var(--spell-accent)" stroke-width="2.4" stroke-linecap="round"/>',
      bunny: '<path d="M11 14C7 8 8 2 11 3c3 1 3 7 3 10m5 1c4-6 3-12 0-11-3 1-3 7-3 10" fill="#f3e8d2" stroke="#34271c" stroke-width="1.4"/><ellipse cx="16" cy="20" rx="9" ry="7" fill="#f3e8d2" stroke="#34271c" stroke-width="1.5"/><circle cx="13" cy="19" r="1" fill="#34271c"/><circle cx="19" cy="19" r="1" fill="#34271c"/><path d="M14 23h4" stroke="var(--spell-accent)" stroke-width="2" stroke-linecap="round"/>',
      blood: '<path d="M16 3c3 5 9 10 9 16a9 9 0 0 1-18 0c0-6 6-11 9-16z" fill="var(--spell-accent)" stroke="#34271c" stroke-width="1.5"/><path d="M12 20c1 2 3 3 5 2" fill="none" stroke="#fff2d2" stroke-width="2" stroke-linecap="round"/>',
      sunBlade: '<path d="m18 4 4-2-2 7-12 14-4-4z" fill="#eee2c3" stroke="#30231a" stroke-width="1.4" stroke-linejoin="round"/><path d="m8 20 7-8-4 10z" fill="#fff9e8"/><path d="m7 18 5 5-3 3-5-5z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1.2"/><path d="M20 2V0m4 5 3-2m-1 7h3m-8 0 1 3" stroke="#f8d77a" stroke-width="1.5"/>',
      flameBlade: '<path d="M7 25 21 9l2 2L9 27z" fill="#eee2c3" stroke="#30231a" stroke-width="1.3"/><path d="m19 10 9-6-4 10-2-4z" fill="#fff0bd" stroke="#30231a" stroke-width="1"/><path d="M8 19c-4-4 2-6 1-10 4 2 4 5 3 7 4-2 4-5 4-7 5 7 2 12-4 13z" fill="var(--spell-accent)" stroke="#542a20" stroke-width="1.2"/><path d="m6 22 5 4-3 3-5-4z" fill="#c59c5b" stroke="#30231a" stroke-width="1"/>',
      swordBurst: '<path d="m5 26 17-20 2 2L7 28z" fill="#f1e4c5" stroke="#30231a" stroke-width="1.3"/><path d="m19 7 8-5-3 9-2-3z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1"/><path d="m16 13 2-5 2 5 5 2-5 2-2 5-2-5-5-2z" fill="#f3d16f" stroke="#8c3d1c" stroke-width="1.1"/><path d="m5 23 5 4-3 3-5-4z" fill="#b38a4c" stroke="#30231a" stroke-width="1"/>',
      slash: '<path d="m4 23 18-19 2 2L6 25z" fill="#f1e4c5" stroke="#30231a" stroke-width="1.2"/><path d="m20 5 8-3-4 9-2-4z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1"/><path d="M3 13 14 6m-9 13 12-7" stroke="#fff1d2" stroke-width="1.5" stroke-linecap="round"/><path d="m5 21 5 5-3 3-5-5z" fill="#b38a4c" stroke="#30231a" stroke-width="1"/>',
      lightningBlade: '<path d="m5 26 18-21 2 2L7 28z" fill="#f1e4c5" stroke="#30231a" stroke-width="1.3"/><path d="m20 6 8-4-4 10-2-4z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1"/><path d="m13 7 4 4-3 2 4 4-8-3 3-2z" fill="#f8d77a" stroke="#8c3d1c" stroke-width=".8"/><path d="m5 23 5 4-3 3-5-4z" fill="#b38a4c" stroke="#30231a" stroke-width="1"/>',
      celestialBlade: '<path d="m5 25 18-21 2 2L7 27z" fill="#f1e4c5" stroke="#30231a" stroke-width="1.3"/><path d="m20 5 8-3-4 9-2-4z" fill="#e8d27d" stroke="#30231a" stroke-width="1"/><path d="m15 4 1.5 4 4 .5-3.2 2.7 1 4-3.3-2.2-3.5 2.2 1-4-3-2.7 4-.5z" fill="var(--spell-accent)" stroke="#574222" stroke-width=".8"/><path d="m5 22 5 4-3 3-5-4z" fill="#b38a4c" stroke="#30231a" stroke-width="1"/>',
      chargeFist: '<path d="M8 19c-3-2-2-6 0-6V8c0-2 3-2 3 0V5c0-2 3-2 3 0V4c0-2 3-2 3 0v2c1-2 4-1 3 2l-1 6c4 0 6 3 5 6l-2 6H11z" fill="#ead7b3" stroke="#30231a" stroke-width="1.5" stroke-linejoin="round"/><path d="M10 19h12l-1.5 6h-9z" fill="var(--spell-accent)" opacity=".8"/><path d="m5 5 3 2m16-2-3 2M4 13h3m19 0h3" stroke="#f8d77a" stroke-width="1.5"/>',
      powerRune: '<path d="m16 3 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="none" stroke="var(--spell-accent)" stroke-width="1.8" stroke-linejoin="round"/><path d="M16 7v12m-5-6h10m-8-4 6 8m0-8-6 8" stroke="#f2e3bf" stroke-width="1.2"/><circle cx="16" cy="13" r="2" fill="#f8d77a"/>',
      aura: '<circle cx="16" cy="16" r="9" fill="none" stroke="var(--spell-accent)" stroke-width="1.7" stroke-dasharray="2 2"/><circle cx="16" cy="16" r="5" fill="#ead7b3" stroke="#30231a" stroke-width="1.2"/><path d="m16 8 1.8 5.2 5.2 1.8-5.2 1.8L16 22l-1.8-5.2L9 15l5.2-1.8z" fill="var(--spell-accent)" stroke="#30231a" stroke-width=".8"/><path d="M16 2v3m0 22v3M2 16h3m22 0h3" stroke="#f5e1a8" stroke-width="1.4"/>',
      heartRune: '<path d="M16 25S5 19 5 12a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 7-9 13-9 13z" fill="#ead7b3" stroke="#30231a" stroke-width="1.4"/><path d="M16 11v9m-4.5-4.5h9" stroke="var(--spell-accent)" stroke-width="2.2" stroke-linecap="round"/><path d="m6 7-2-2m22 2 2-2" stroke="#f8d77a" stroke-width="1.4"/>',
      bloodBlade: '<path d="m5 25 18-21 2 2L7 27z" fill="#eee2c3" stroke="#30231a" stroke-width="1.3"/><path d="m20 5 8-3-4 9-2-4z" fill="#d9c7a4" stroke="#30231a" stroke-width="1"/><path d="m5 22 5 4-3 3-5-4z" fill="#a77c43" stroke="#30231a" stroke-width="1"/><path d="M18 15c2 3 4 5 4 7a4 4 0 0 1-8 0c0-2 2-4 4-7z" fill="var(--spell-accent)" stroke="#53251f" stroke-width="1"/>',
      fireVortex: '<path d="M16 28c-7 0-12-5-10-11 1-3 4-5 4-9 4 2 5 6 4 8 4-3 5-7 4-11 8 6 10 12 6 18-2 3-5 5-8 5z" fill="var(--spell-accent)" stroke="#49231c" stroke-width="1.4"/><path d="M16 23c-3 0-5-2-4-5l3-4c1 3 4 4 4 6a3 3 0 0 1-3 3z" fill="#f8d77a"/><path d="M4 25c4-3 7-3 10-2m10-15 4-2" fill="none" stroke="#f6e5bb" stroke-width="1.3"/>',
      wrath: '<path d="m16 2 3 9 9-3-5 8 7 5-10 1-4 8-4-8-10-1 7-5-5-8 9 3z" fill="var(--spell-accent)" stroke="#34271c" stroke-width="1.4" stroke-linejoin="round"/><path d="m16 9 2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z" fill="#f8d77a"/><path d="M16 1v3m14 13-3-1M2 17l3-1" stroke="#fff2d2" stroke-width="1.3"/>',
      giantBlade: '<path d="m15 2 6-1-2 8-13 15-4-4z" fill="#eee2c3" stroke="#30231a" stroke-width="1.5" stroke-linejoin="round"/><path d="m7 20 9-10-4 13z" fill="#fff9e8"/><path d="m5 20 6 6-3 3-6-6z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1.2"/><path d="m19 5 10 5-11-1 6 6-9-3 6 8-9-7z" fill="none" stroke="#e8c66c" stroke-width="1.2" stroke-linejoin="round"/>',
      fireRune: '<path d="M16 3c1 5-4 7-3 11 2-1 3-2 4-5 5 4 7 8 5 12-1 4-5 6-9 4-5-2-6-7-3-11 1 3 2 4 4 4-2-5 1-9 2-15z" fill="var(--spell-accent)" stroke="#44241d" stroke-width="1.4"/><path d="M16 15c2 2 3 4 1 6-1 1-3 0-3-1s1-3 2-5z" fill="#f6e5bb"/><path d="M4 28h24" stroke="#d7bd85" stroke-width="1.2"/>',
      recoilArrow: '<path d="m5 26 17-17 2 2L7 28z" fill="#efe1c0" stroke="#30231a" stroke-width="1.3"/><path d="m19 9 9-4-4 10-1-5z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1"/><path d="m8 15-5-2 3 5-5 1 8 3m-5 4 5-1-2-4" fill="none" stroke="#e8d4a9" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
      arcaneArrow: '<path d="m4 27 18-18 2 2L6 29z" fill="#efe1c0" stroke="#30231a" stroke-width="1.2"/><path d="m19 9 9-4-4 10-1-5z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1"/><path d="m9 10 1-4 2 3 4-1-2 4 2 3-4-1-3 3 1-4-3-2z" fill="#e7d18b" stroke="#59431f" stroke-width=".8"/>',
      rangeBow: '<path d="M7 4c18 4 18 20 0 24M7 4v24" fill="none" stroke="#c49b58" stroke-width="3" stroke-linecap="round"/><path d="M7 4c7 7 7 17 0 24" fill="none" stroke="#f3e4c2" stroke-width="1.2"/><path d="M7 16h19" stroke="#e9dcc0" stroke-width="1.4"/><path d="m23 12 6 4-6 4z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1"/><path d="M12 7h8m-6 18h8m-6-9h9" stroke="#f4e3b8" stroke-width="1" stroke-dasharray="1.5 1.5"/>',
      owlEye: '<path d="M4 16c3-8 8-11 12-11s9 3 12 11c-3 8-8 11-12 11S7 24 4 16z" fill="#d8c49c" stroke="#30231a" stroke-width="1.4"/><circle cx="16" cy="16" r="7" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1.2"/><circle cx="16" cy="16" r="3" fill="#f3e8d2" stroke="#30231a" stroke-width="1"/><circle cx="16" cy="16" r="1.3" fill="#30231a"/><path d="m12 6 4-4 4 4" fill="#e3c36c" stroke="#30231a" stroke-width="1"/>',
      precisionBow: '<path d="M7 4c17 4 17 20 0 24M7 4v24" fill="none" stroke="#b18b52" stroke-width="3" stroke-linecap="round"/><path d="M7 4c7 7 7 17 0 24" fill="none" stroke="#f3e4c2" stroke-width="1.2"/><path d="M7 16h19" stroke="#eee0bf" stroke-width="1.3"/><path d="m23 12 6 4-6 4z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1"/><circle cx="20" cy="16" r="5" fill="none" stroke="#f8d77a" stroke-width="1"/><circle cx="20" cy="16" r="2" fill="none" stroke="#f8d77a" stroke-width=".8"/>',
      trapArrow: '<path d="m4 26 18-18 2 2L6 28z" fill="#efe1c0" stroke="#30231a" stroke-width="1.2"/><path d="m19 9 9-4-4 10-1-5z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1"/><path d="m7 6 5 4-3 4 6 3-4 6m5-13 5 4-3 4 5 3" fill="none" stroke="#eee0bf" stroke-width="1.5" stroke-linecap="round"/><path d="m6 5 2 2m15 12 3 2" stroke="#f8d77a" stroke-width="1.4"/>',
      powerBow: '<path d="M7 4c18 4 18 20 0 24M7 4v24" fill="none" stroke="#b18b52" stroke-width="3" stroke-linecap="round"/><path d="M7 4c7 7 7 17 0 24" fill="none" stroke="#f3e4c2" stroke-width="1.2"/><path d="M7 16h19" stroke="#efe1c0" stroke-width="1.4"/><path d="m23 12 6 4-6 4z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1"/><path d="m16 6 1.6 3.2 3.6.5-2.6 2.4.6 3.5-3.2-1.7-3.2 1.7.6-3.5-2.6-2.4 3.6-.5z" fill="#f8d77a" stroke="#59431f" stroke-width=".7"/>',
      doubleArrow: '<path d="m3 25 15-15 2 2L5 27zM8 29l15-15 2 2L10 31z" fill="#efe1c0" stroke="#30231a" stroke-width="1.1"/><path d="m16 12 9-4-4 10-1-5zM21 17l9-4-4 10-1-5z" fill="var(--spell-accent)" stroke="#30231a" stroke-width=".9"/><path d="m5 23 4 4-2 2-4-4z" fill="#bd9252"/>',
      netArrow: '<path d="m4 25 17-17 2 2L6 27z" fill="#efe1c0" stroke="#30231a" stroke-width="1.2"/><path d="m18 9 10-4-4 10-1-5z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1"/><path d="m8 8 12 12m-7-14L25 17M6 17 18 5" fill="none" stroke="#d8c99e" stroke-width="1"/><path d="M8 8h6v6H8z" fill="none" stroke="#594b35" stroke-width=".8"/>',
      splitArrow: '<path d="m4 26 13-15 2 2L6 28z" fill="#efe1c0" stroke="#30231a" stroke-width="1.1"/><path d="m15 13 10-8-4 11-1-4z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1"/><path d="m16 15 10 10 2-2-10-10z" fill="#eee0bf" stroke="#30231a" stroke-width="1.1"/><path d="m22 21 7 4-7 4 1-4z" fill="var(--spell-accent)" stroke="#30231a" stroke-width=".9"/>',
      jaggedArrow: '<path d="m4 26 17-18 2 2L6 28z" fill="#eee0bf" stroke="#30231a" stroke-width="1.2"/><path d="m19 9 9-4-4 10-1-5z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1"/><path d="m10 17 3-5 1 4 4-2-3 6-1-3-4 2z" fill="#f8d77a" stroke="#574222" stroke-width=".7"/>',
      bloodArrow: '<path d="m4 26 17-18 2 2L6 28z" fill="#eee0bf" stroke="#30231a" stroke-width="1.2"/><path d="m19 9 9-4-4 10-1-5z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1"/><path d="M13 8c2 3 4 5 4 7a4 4 0 0 1-8 0c0-2 2-4 4-7z" fill="#b9432f" stroke="#54231d" stroke-width="1"/><path d="m5 24 4 4-3 2-4-4z" fill="#b18b52"/>',
      hourglassArrow: '<path d="m4 26 17-18 2 2L6 28z" fill="#eee0bf" stroke="#30231a" stroke-width="1.2"/><path d="m19 9 9-4-4 10-1-5z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1"/><path d="M9 5h9M9 19h9M10 6c0 3 2 4 4 6-2 2-4 3-4 6m7-12c0 3-2 4-4 6 2 2 4 3 4 6" fill="none" stroke="#e9d8b5" stroke-width="1.1"/><path d="m12 8 2 3 2-3m-4 8 2-3 2 3z" fill="#f8d77a"/>',
      fireBurst: '<path d="M8 23c-5-6 2-9 1-15 4 2 5 5 4 8 4-3 5-7 4-10 7 7 9 14 4 20-4 5-12 4-13-3z" fill="var(--spell-accent)" stroke="#49231c" stroke-width="1.3"/><path d="m17 14 1.5 4 4 .5-3.2 2.6 1 4-3.3-2.2-3.5 2.2 1-4-3-2.6 4-.5z" fill="#f8d77a"/><path d="M5 10 3 8m22 2 2-2" stroke="#f5e3bc" stroke-width="1.5"/>',
      bowRune: '<path d="M7 4c17 4 17 20 0 24M7 4v24" fill="none" stroke="#b18b52" stroke-width="3" stroke-linecap="round"/><path d="M7 4c7 7 7 17 0 24" fill="none" stroke="#f3e4c2" stroke-width="1.2"/><path d="M7 16h18" stroke="#eee0bf" stroke-width="1.2"/><path d="m22 12 6 4-6 4z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1"/><circle cx="15" cy="16" r="5" fill="none" stroke="#f8d77a" stroke-width="1"/><path d="M15 10v12m-6-6h12" stroke="#f8d77a" stroke-width=".9"/>',
      healHands: '<path d="M5 17c0-2 2-3 3-1l4 4V9c0-2 3-2 3 0v5-8c0-2 3-2 3 0v8-6c0-2 3-2 3 0v8-4c0-2 3-2 3 0v7c0 5-4 8-9 8h-2c-4 0-8-4-8-10z" fill="#e8d9ba" stroke="#30231a" stroke-width="1.3" stroke-linejoin="round"/><path d="M17 7V2m-2.5 2.5h5" stroke="var(--spell-accent)" stroke-width="1.8" stroke-linecap="round"/>',
      drainOrb: '<circle cx="16" cy="16" r="10" fill="#d9c69e" stroke="#30231a" stroke-width="1.3"/><circle cx="16" cy="16" r="6" fill="var(--spell-accent)" opacity=".82"/><path d="M16 8v16m-6-8h12m-10-4 8 8m0-8-8 8" stroke="#f5e7c7" stroke-width="1.2"/><path d="m16 2 2 4h-4zM16 30l-2-4h4z" fill="#392b20"/>',
      leafHeal: '<path d="M6 24C5 10 14 4 27 5c0 13-7 22-21 19z" fill="var(--spell-accent)" stroke="#30231a" stroke-width="1.4"/><path d="M7 25 22 9m-9 10-1-7m5 2 6 1" fill="none" stroke="#f5e8cb" stroke-width="1.4" stroke-linecap="round"/><path d="m16 3 1.5 3.5L21 8l-3.5 1.5L16 13l-1.5-3.5L11 8l3.5-1.5z" fill="#f8d77a"/>',
      regen: '<path d="M25 14a9 9 0 0 0-16-5L6 12m0-6v6h6m-1 4a9 9 0 0 0 16 5l3-3m0 6v-6h-6" fill="none" stroke="var(--spell-accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 8c2 3 5 6 5 9a5 5 0 0 1-10 0c0-3 3-6 5-9z" fill="#ead8b6" stroke="#30231a" stroke-width="1.2"/>',
      groupHeal: '<circle cx="16" cy="10" r="4" fill="#ead8b6" stroke="#30231a" stroke-width="1"/><circle cx="7" cy="15" r="3" fill="#ead8b6" stroke="#30231a" stroke-width="1"/><circle cx="25" cy="15" r="3" fill="#ead8b6" stroke="#30231a" stroke-width="1"/><path d="M8 26c0-5 3-8 8-8s8 3 8 8m-20 0c0-4 2-6 5-6m19 6c0-4-2-6-5-6" fill="none" stroke="var(--spell-accent)" stroke-width="2" stroke-linecap="round"/><path d="M16 7v6m-3-3h6" stroke="#b9432f" stroke-width="1.3"/>',
      rebirth: '<path d="M16 27c-7-4-11-9-9-15 1-3 4-5 7-3l2 3 2-3c3-2 6 0 7 3 2 6-2 11-9 15z" fill="#ead8b6" stroke="#30231a" stroke-width="1.3"/><path d="M16 21c-3-3-3-6 0-10 3 4 3 7 0 10z" fill="var(--spell-accent)"/><path d="m16 2 1.5 3.5L21 7l-3.5 1.5L16 12l-1.5-3.5L11 7l3.5-1.5z" fill="#f8d77a"/>'
    };
    function getSpellAccent(sp) { return ({ Terre: '#a66f22', Feu: '#b9432f', Eau: '#287f9e', Air: '#4f7d3e' }[sp.elem] || '#9b702a'); }
    const SPELL_GLYPH_KEYS = {
      bond: 'portal', intimidation: 'burst', pression: 'sword', compulsion: 'chargeFist',
      epee_divine: 'sunBlade', epee_destin: 'flameBlade', guide_bravoure: 'scroll', amplification: 'aura',
      epee_destructrice: 'swordBurst', couper: 'slash', souffle: 'wind', vitalite: 'heartRune',
      epee_jugement: 'lightningBlade', puissance: 'powerRune', mutilation: 'bloodBlade',
      tempete_puissance: 'fireVortex', epee_celeste: 'celestialBlade', concentration: 'doubleSword',
      epee_iop: 'giantBlade', colere_iop: 'wrath',
      fleche_recul: 'recoilArrow', fleche_empoisonnee: 'poisonArrow', fleche_magique: 'arcaneArrow',
      fleche_glacee: 'iceArrow', fleche_enflammee: 'fireArrow', tir_eloigne: 'rangeBow',
      fleche_expiation: 'waterArrow', oeil_taupe: 'owlEye', tir_critique: 'precisionBow',
      fleche_immobilisation: 'trapArrow', fleche_punitive: 'target', tir_puissant: 'powerBow',
      fleche_harcelante: 'doubleArrow', fleche_cinglante: 'netArrow', fleche_persecutrice: 'splitArrow',
      fleche_destructrice: 'jaggedArrow', fleche_absorbante: 'bloodArrow',
      fleche_ralentissante: 'hourglassArrow', fleche_explosive: 'fireBurst', maitrise_arc: 'bowRune',
      mot_interdit: 'fireRune', mot_frayeur: 'ghost', mot_curatif: 'heart', mot_soignant: 'healHands',
      mot_blessant: 'wind', mot_stimulant: 'lightning', mot_prevention: 'shield', mot_drainant: 'drainOrb',
      mot_revital: 'leafHeal', mot_regeneration: 'regen', mot_epine: 'thorn', mot_jouvence: 'star',
      mot_vampirique: 'blood', mot_sacrifice: 'vial', mot_amitie: 'bunny', mot_immobilisation: 'hourglass',
      mot_envol: 'wings', mot_silence: 'mute', mot_altruisme: 'groupHeal', mot_reconstitution: 'rebirth'
    };
    function spellGlyphKey(sp) {
      return SPELL_GLYPH_KEYS[sp.id] || (sp.kind === 'heal' ? 'heart' : sp.kind === 'shield' ? 'shield' : sp.kind === 'buff' ? 'star' : 'burst');
    }
    function spellIconHtml(sp) {
      return `<svg class="spell-glyph" viewBox="0 0 32 32" aria-hidden="true" style="--spell-accent:${getSpellAccent(sp)}"><path d="M3 1.75h26v28.5H3z" fill="#d6c29a" fill-opacity=".28" stroke="#33271d" stroke-width="1.25"/><path d="M5 3.75h22v24.5H5z" fill="none" stroke="#f4e5c4" stroke-width=".85"/><path d="m3.7 5.2 2 2m20.6 0 2-2m-24.6 21.6 2-2m20.6 0 2 2" fill="none" stroke="#33271d" stroke-width=".7"/><circle cx="16" cy="16" r="12.65" fill="var(--spell-accent)" fill-opacity=".46" stroke="#493a29" stroke-width=".9"/><circle cx="16" cy="16" r="11.25" fill="none" stroke="#f4e5c4" stroke-width=".55"/><circle cx="16" cy="16" r="10.45" fill="none" stroke="#493a29" stroke-width=".55"/><path d="M3.3 7 7 3.3m21.7 3.7L25 3.3M3.3 25 7 28.7m21.7-3.7L25 28.7" fill="none" stroke="var(--spell-accent)" stroke-width="1.15"/><path d="M5 6h3M24 6h3M5 26h3m16 0h3" stroke="#f4e5c4" stroke-width=".8"/><circle cx="4.25" cy="4.25" r=".7" fill="var(--spell-accent)"/><circle cx="27.75" cy="4.25" r=".7" fill="var(--spell-accent)"/><circle cx="4.25" cy="27.75" r=".7" fill="var(--spell-accent)"/><circle cx="27.75" cy="27.75" r=".7" fill="var(--spell-accent)"/><g transform="translate(2.4 2.4) scale(.85)">${SPELL_GLYPHS[spellGlyphKey(sp)]}</g></svg>`;
    }
    function renderBottomSpellBar() {
      const bar = document.getElementById('hud-spell-bar'); if (!bar) return; bar.innerHTML = '';
      renderHotbarModeTabs();
      if (activeHotbarMode === 'items') { renderConsumableHotbar(); return; }
      normalizeSpellBar(player.spellBar);
      for (let i = 0; i < 12; i++) {
        const slot = document.createElement('div'), spellId = player.spellBar[i], sp = getCurrentClass().spells.find(s => s.id === spellId);
        slot.className = `hud-spell-slot ${sp ? '' : 'empty'}`;
        wireSpellDrop(slot, i);
        if (sp) {
          const spellLevel = player.spellLevels[sp.id] || 1;
          const range = spellPoRange(sp, spellLevel);
          slot.dataset.spellTip = `${sp.name} (${spellCost(sp, spellLevel)} PA • Portée ${range[0]}-${range[1]})`;
          slot.draggable = true; slot.addEventListener('dragstart', event => beginSpellDrag(event, sp.id, i)); slot.ondblclick = () => openSpellDetail(sp.id, 'floating');
          slot.style.setProperty('--spell-accent', getSpellAccent(sp));
          slot.innerHTML = `<span class="hud-spell-icon">${spellIconHtml(sp)}</span>`;
        }
        bar.appendChild(slot);
      }
    }

    function anyDockPanelOpen() { return ['spell-panel', 'panel-quetes', 'panel-inventaire', 'panel-personnage'].some(id => { const p = document.getElementById(id); return p && p.classList.contains('open'); }); }
    function isHudDockBlockingPoint(x, y) {
      const containsPoint = el => {
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      };
      if (containsPoint(document.getElementById('dofus-bottom-hud'))) return true;
      if (containsPoint(document.getElementById('big-minimap-modal')?.querySelector('.modal-box'))) return true;
      return ['spell-panel', 'panel-quetes', 'panel-inventaire', 'panel-personnage'].some(id => {
        const panel = document.getElementById(id);
        return panel && panel.classList.contains('open') && containsPoint(panel);
      });
    }
    function showActionConfirmation(title, message, onConfirm) {
      document.getElementById('action-confirm-title').textContent = title;
      document.getElementById('action-confirm-message').textContent = message;
      pendingActionConfirmation = onConfirm;
      document.getElementById('action-confirm-modal').classList.add('open');
    }
    function cancelActionConfirmation() {
      const modal = document.getElementById('action-confirm-modal');
      if (modal) modal.classList.remove('open');
      pendingActionConfirmation = null;
    }
    function acceptActionConfirmation() {
      const action = pendingActionConfirmation;
      cancelActionConfirmation();
      if (action) action();
    }
    function closeAllHudModals() { document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open')); pendingActionConfirmation = null; ['spell-panel', 'panel-quetes', 'panel-inventaire', 'panel-personnage', 'big-minimap-modal'].forEach(id => { const p = document.getElementById(id); if (p) p.classList.remove('open'); }); owHoverMob = null; owHoverTile = null; owHoverPlayer = false; intHoverPlayer = false; combatHoverTile = null; combatHoverPlayer = false; if (combatState && combatState.zoneHoverTiles) combatState.zoneHoverTiles.clear(); renderCombatTargetPanel(); closeSpellDetail(); closePnjContextMenu(); bigMapHi = null; bigMapHiBiome = null; const bz = document.getElementById('big-map-zone-name'); if (bz) bz.textContent = ''; }
    function openHudModal(id) {
      if (id === 'panel-sorts') { openSpellPanel(); return; }
      if (id === 'panel-quetes') { openQuestsPanel(); return; }
      if (id === 'panel-inventaire') { openInventoryPanel(); return; }
      if (id === 'panel-personnage') { openCaracPanel(); return; }
      const t = document.getElementById(id); if (!t) return;
      const wasOpen = t.classList.contains('open'); closeAllHudModals(); if (wasOpen) return;
      if (id === 'big-minimap-modal') positionFloatingHudWindows();
      if (id === 'big-minimap-modal') drawBigMinimap();
      else if (id === 'mob-inspect-modal') renderMobInspect();
      else if (id === 'panel-marchand') renderMarchandPanel();
      t.classList.add('open');
    }
    function openSpellPanel() {
      const p = document.getElementById('spell-panel'); if (!p) return;
      const wasOpen = p.classList.contains('open'); closeAllHudModals();
      if (wasOpen) return;
      activeHotbarMode = 'spells';
      renderHotbar();
      p.classList.add('open'); renderSortsPanel(); anchorDockPanel(p, document.getElementById('btn-menu-sorts'));
    }
    function closeSpellPanel() { const p = document.getElementById('spell-panel'); if (p) p.classList.remove('open'); closeSpellDetail(); }
    function closeSpellDetail() {
      const d = document.getElementById('sp-detail');
      if (d) d.innerHTML = '<div class="sp-detail-placeholder">Clique sur un sort de la liste pour afficher ses détails complets ici.</div>';
      const floating = document.getElementById('spell-detail-float');
      if (floating) { floating.classList.remove('open'); floating.innerHTML = ''; }
      spellDetailSpell = null;
      spellDetailTargetId = 'sp-detail';
    }
    document.querySelectorAll('.modal-overlay').forEach(ov => ov.addEventListener('click', e => {
      if (e.target !== ov) return;
      if (ov.id === 'action-confirm-modal') cancelActionConfirmation();
      else closeAllHudModals();
    }));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && document.getElementById('action-confirm-modal').classList.contains('open')) cancelActionConfirmation();
    });

    const STAT_TIPS = {
      vitalite: 'Chaque point augmente vos Points de Vie maximum de 1.',
      force: 'Augmente les dégâts de vos sorts Terre (+1 % par point).',
      intelligence: 'Augmente les dégâts de vos sorts Feu (+1 % par point).',
      chance: 'Augmente les dégâts de vos sorts Eau (+1 % par point).',
      agilite: 'Augmente les dégâts de vos sorts Air (+1 % par point).',
      initiative: 'Détermine l\u2019ordre de jeu : plus elle est élevée, plus vous jouez tôt dans le tour.',
      pa: 'Points d\u2019Action : chaque tour, ils financent vos sorts et attaques.',
      pm: 'Points de Mouvement : nombre de cases que vous pouvez parcourir chaque tour.',
      portee: 'Augmente la portée de vos sorts (+1 PO par point).',
      invocations: 'Nombre maximum d\u2019invocations simultanées sur le terrain.',
      xp: 'Augmente l\u2019expérience gagnée à la fin des combats.',
      puissance: 'Augmente tous vos dégâts (+1 % par point).',
      dommages: 'Ajoute des dégâts fixes supplémentaires à toutes vos attaques.',
      soins: 'Augmente l\u2019efficacité de vos sorts de soin.',
      bouclier: 'Augmente les boucliers que vous octroient vos sorts.',
      cc: 'Chance qu\u2019un sort inflige un coup critique (dégâts × 1,5).',
      retrait_pa: 'Chance de retirer des Points d\u2019Action à l\u2019adversaire.',
      res_pa: 'Résiste aux tentatives adverses de retrait de vos Points d\u2019Action.',
      retrait_pm: 'Chance de retirer des Points de Mouvement à l\u2019adversaire.',
      res_pm: 'Résiste aux tentatives adverses de retrait de vos Points de Mouvement.',
      tacle: 'Réduit la capacité de l\u2019adversaire à s\u2019éloigner de vous (s\u2019oppose à sa Fuite).',
      fuite: 'Permet d\u2019échapper au tacle adverse pour vous déplacer librement.',
      resTerre: 'Réduit les dégâts Terre subis (+1 % par point, maximum 50 %).',
      resFeu: 'Réduit les dégâts Feu subis (+1 % par point, maximum 50 %).',
      resEau: 'Réduit les dégâts Eau subis (+1 % par point, maximum 50 %).',
      resAir: 'Réduit les dégâts Air subis (+1 % par point, maximum 50 %).'
    };
    function statTipAttrs(k, n, tip) { return `data-stat-name="${n}" data-stat-tip="${tip === undefined ? (STAT_TIPS[k] || '') : tip}"`; }
    function getResElem(elem) { return Math.max(0, Math.min(50, getTotalStat('res' + elem))); }
    function getMobElemRes(type) {
      const els = ['Terre', 'Feu', 'Eau', 'Air'];
      let h = 0;
      for (let i = 0; i < type.length; i++) h = (h * 31 + type.charCodeAt(i)) % 997;
      const strong = els[h % 4];
      const weak = els[(h % 4 + 1 + ((h >> 2) % 3)) % 4];
      return { strong, weak };
    }
    function positionHotbarHoverTip(ev) {
      const tip = document.getElementById('hotbar-hover-tip'); if (!tip || tip.style.display !== 'block') return;
      const tw = tip.offsetWidth || 180, th = tip.offsetHeight || 36;
      tip.style.left = Math.max(8, Math.min(window.innerWidth - tw - 8, ev.clientX + 12)) + 'px';
      tip.style.top = Math.max(8, Math.min(window.innerHeight - th - 8, ev.clientY - th - 10)) + 'px';
    }
    document.addEventListener('mouseover', ev => {
      const slot = ev.target && ev.target.closest ? ev.target.closest('.hud-spell-slot[data-spell-tip]') : null;
      const tip = document.getElementById('hotbar-hover-tip');
      if (!slot || !tip) return;
      tip.textContent = slot.getAttribute('data-spell-tip') || '';
      tip.style.display = 'block';
      positionHotbarHoverTip(ev);
    });
    document.addEventListener('mousemove', positionHotbarHoverTip);
    document.addEventListener('mouseout', ev => {
      const slot = ev.target && ev.target.closest ? ev.target.closest('.hud-spell-slot[data-spell-tip]') : null;
      const next = ev.relatedTarget && ev.relatedTarget.closest ? ev.relatedTarget.closest('.hud-spell-slot[data-spell-tip]') : null;
      const tip = document.getElementById('hotbar-hover-tip');
      if (slot && slot !== next && tip) tip.style.display = 'none';
    });
    (function () {
      if (!document.addEventListener) return;
      document.addEventListener('mousemove', ev => {
        const tipEl = document.getElementById('stat-hover-tip');
        if (!tipEl) return;
        const t = ev && ev.target && ev.target.closest ? ev.target.closest('[data-stat-tip], [data-zone-tip]') : null;
        if (!t) { tipEl.style.display = 'none'; tipEl.classList.remove('zone-tip'); return; }
        const isZoneTip = t.hasAttribute('data-zone-tip');
        tipEl.classList.toggle('zone-tip', isZoneTip);
        const title = isZoneTip ? 'Zone du sort' : (t.getAttribute('data-stat-name') || '');
        const body = isZoneTip ? t.getAttribute('data-zone-tip') : (t.getAttribute('data-stat-tip') || '');
        tipEl.innerHTML = '<div class="sht-title">' + title + '</div><div class="sht-body">' + body + '</div>';
        tipEl.style.display = 'block';
        const tw = tipEl.offsetWidth || 180, th = tipEl.offsetHeight || 40;
        tipEl.style.left = Math.max(8, Math.min((window.innerWidth || 1280) - tw - 8, (ev.clientX || 0) + 14)) + 'px';
        tipEl.style.top = Math.max(8, Math.min((window.innerHeight || 720) - th - 8, (ev.clientY || 0) - th - 12)) + 'px';
      });
    })();
    function renderCaracteristiquesPanel() {
      document.getElementById('c-stat-points').textContent = player.statPoints;
      document.getElementById('carac-primary-grid').innerHTML = `
        <div class="stat-box" ${statTipAttrs('vitalite', 'Points de Vie')}><span>${getIconSVG('vitalite')} Points de Vie</span><strong>${ensurePlayerHp()} / ${getPlayerMaxHp()}</strong></div>
        <div class="stat-box" ${statTipAttrs('initiative', 'Initiative')}><span>${getIconSVG('initiative')} Initiative</span><strong>${getInitiative()}</strong></div>
        <div class="stat-box" ${statTipAttrs('pa', "Points d'Action")}><span>${getIconSVG('pa')} Points d'Action</span><strong>${getTotalPA()}</strong></div>
        <div class="stat-box" ${statTipAttrs('pm', 'Points de Mouvement')}><span>${getIconSVG('pm')} Points de Mouvement</span><strong>${getTotalPM()}</strong></div>
        <div class="stat-box" ${statTipAttrs('portee', 'Portée')}><span>${getIconSVG('portee')} Portée</span><strong>+${getBonusPortee()} PO</strong></div>
        <div class="stat-box" ${statTipAttrs('invocations', 'Invocations')}><span>${getIconSVG('invocations')} Invocations</span><strong>${getInvocationLimit()}</strong></div>`;
      const list = document.getElementById('carac-main-list'); list.innerHTML = '';
      [{k:'vitalite',i:'vitalite',n:'Vitalité',d:'Augmente les Points de Vie'},{k:'force',i:'force',n:'Force (Terre)',d:'Augmente les sorts Terre'},{k:'intelligence',i:'intelligence',n:'Intelligence (Feu)',d:'Augmente les sorts Feu'},{k:'chance',i:'chance',n:'Chance (Eau)',d:'Augmente les sorts Eau'},{k:'agilite',i:'agilite',n:'Agilité (Air)',d:'Augmente les sorts Air'}].forEach(r => {
        const row = document.createElement('div'); row.className = 'carac-row';
        const cost = statPointCost(r.k);
        const btn = player.statPoints >= cost && currentScene !== 'COMBAT' ? `<button class="spell-plus-btn add-stat-btn" ${statTipAttrs('statCost', 'Coût d’amélioration', `Coût : ${cost} pour 1 point. Maj+clic : jusqu'à 10 points.`)} aria-label="Augmenter ${r.n}, coût ${cost}" onclick="addStatPoint('${r.k}', event.shiftKey ? 10 : 1)">+</button>` : '';
        row.innerHTML = `<div class="carac-name" ${statTipAttrs(r.k, r.n)}><strong>${getIconSVG(r.i)} ${r.n}</strong><span>${r.d}</span></div><div class="carac-controls"><span class="carac-val">${formatStatSplit(r.k)}</span>${btn}</div>`;
        list.appendChild(row);
      });
      document.getElementById('carac-derived-grid').innerHTML = `
        <div class="stat-box" ${statTipAttrs('cc', 'Coups critiques')}><span>${getIconSVG('critique')} Coups critiques</span><strong>${getSpellCritChance()} % (base 5 %)</strong></div>
        <div class="stat-box" ${statTipAttrs('xp', "Gain d'XP")}><span>${getIconSVG('xp')} Gain d'XP</span><strong>+${getLevelXpBonusPercent()}%</strong></div>
        <div class="stat-box" ${statTipAttrs('puissance', 'Puissance')}><span>${getIconSVG('puissance')} Puissance</span><strong>${getTotalStat('puissance')}</strong></div>
        <div class="stat-box" ${statTipAttrs('dommages', 'Bonus Dommages')}><span>${getIconSVG('dommages')} Bonus Dommages</span><strong>+${getTotalStat('dommages')}</strong></div>
        <div class="stat-box" ${statTipAttrs('soins', 'Bonus Soins')}><span>${getIconSVG('soins')} Bonus Soins</span><strong>+${getTotalStat('soins')}</strong></div>
        <div class="stat-box" ${statTipAttrs('bouclier', 'Bonus Bouclier')}><span>${getIconSVG('bouclier')} Bonus Bouclier</span><strong>+${getTotalStat('bouclier')} (+${getTotalStat('bouclierPct')}%)</strong></div>
        <div class="stat-box" ${statTipAttrs('retrait_pa', 'Retrait PA')}><span>${getIconSVG('retrait_pa')} Retrait PA</span><strong>${getRetraitPA()}</strong></div>
        <div class="stat-box" ${statTipAttrs('res_pa', 'Résistance PA')}><span>${getIconSVG('res_pa')} Résistance PA</span><strong>${getResPA()}</strong></div>
        <div class="stat-box" ${statTipAttrs('retrait_pm', 'Retrait PM')}><span>${getIconSVG('retrait_pm')} Retrait PM</span><strong>${getRetraitPM()}</strong></div>
        <div class="stat-box" ${statTipAttrs('res_pm', 'Résistance PM')}><span>${getIconSVG('res_pm')} Résistance PM</span><strong>${getResPM()}</strong></div>
        <div class="stat-box" ${statTipAttrs('tacle', 'Tacle')}><span>${getIconSVG('tacle')} Tacle</span><strong>${getTacle()}</strong></div>
        <div class="stat-box" ${statTipAttrs('fuite', 'Fuite')}><span>${getIconSVG('fuite')} Fuite</span><strong>${getFuite()}</strong></div>
        <div class="stat-box" ${statTipAttrs('resTerre', 'Résistance Terre')}><span>${getIconSVG('force', true)} Résistance Terre</span><strong>${getResElem('Terre')} %</strong></div>
        <div class="stat-box" ${statTipAttrs('resFeu', 'Résistance Feu')}><span>${getIconSVG('intelligence', true)} Résistance Feu</span><strong>${getResElem('Feu')} %</strong></div>
        <div class="stat-box" ${statTipAttrs('resEau', 'Résistance Eau')}><span>${getIconSVG('chance', true)} Résistance Eau</span><strong>${getResElem('Eau')} %</strong></div>
        <div class="stat-box" ${statTipAttrs('resAir', 'Résistance Air')}><span>${getIconSVG('agilite', true)} Résistance Air</span><strong>${getResElem('Air')} %</strong></div>`;
    }

    function renderPersonnagePanel() {
      const cls = getCurrentClass();
      document.getElementById('p-char-title').textContent = player.name;
      document.getElementById('cp-name').textContent = player.name;
      document.getElementById('cp-lvl').textContent = `Niv. ${player.level} — ${cls.name} (${cls.role})`;
      document.getElementById('p-stat-xp-text').textContent = player.level >= MAX_LEVEL ? 'NIVEAU MAX' : `${player.xp} / ${player.xpToNext} XP`;
      document.getElementById('p-stat-xp-bar').style.width = player.level >= MAX_LEVEL ? '100%' : `${(player.xp / player.xpToNext) * 100}%`;
    }

    function setBagFilter(f, btn) { activeBagFilter = f; document.querySelectorAll('.bag-tab').forEach(b => b.classList.remove('active')); if (btn) btn.classList.add('active'); renderInventairePanel(); }

    function renderInventairePanel() {
      const pdNameEl = document.getElementById('inv-paperdoll-name');
      if (pdNameEl) pdNameEl.textContent = `${player.name} (${getCurrentClass().name})`;
      const pdHpEl = document.getElementById('inv-paperdoll-hp');
      if (pdHpEl) pdHpEl.innerHTML = `${getIconSVG('vitalite')} ${getPlayerMaxHp()} PV`;
      const podsTxtEl = document.getElementById('pods-gauge-text');
      if (podsTxtEl) podsTxtEl.textContent = getTotalPods() + ' / ' + getPodsMax();
      const podsFill = document.getElementById('pods-bar-fill');
      if (podsFill) {
        const p = getTotalPods(), m = getPodsMax(), pct = Math.min(100, (p / m) * 100);
        podsFill.style.width = pct.toFixed(1) + '%';
        podsFill.classList.toggle('over', p > m * 2);
        podsFill.classList.toggle('warn', p > m && p <= m * 2);
      }
      drawHudPortraitsAndPaperdoll();
      Object.entries(EQUIP_SLOT_META).forEach(([k, meta]) => {
        const el = document.getElementById(`eq-${k}`), eq = player.equipment[k];
        if (eq) { el.classList.add('filled'); el.title = `${eq.name}${eq.set && PANOPLIES[eq.set] ? ' — ' + PANOPLIES[eq.set].name : ''} (${eq.desc}) — Cliquer pour les détails, double-cliquer pour retirer`; el.innerHTML = `<span class="eq-slot-icon">${eq.icon}</span>`; }
        else { el.classList.remove('filled'); el.title = meta.label; el.innerHTML = `<span class="eq-slot-hint">${meta.label}</span>`; }
      });
      const grid = document.getElementById('inv-grid-container'); grid.innerHTML = '';
      document.getElementById('inv-kamas').textContent = player.kamas;
      const filtered = player.inventory.map((item, idx) => ({ item, idx })).filter(e => activeBagFilter === 'all' || e.item.cat === activeBagFilter);
      const totalSlots = INVENTORY_SLOT_COUNT;
      const gridStyle = getComputedStyle(grid), gapX = parseFloat(gridStyle.columnGap) || 0, gapY = parseFloat(gridStyle.rowGap) || 0;
      const availableWidth = Math.max(0, grid.clientWidth - (parseFloat(gridStyle.paddingLeft) || 0) - (parseFloat(gridStyle.paddingRight) || 0));
      const availableHeight = Math.max(0, grid.clientHeight - (parseFloat(gridStyle.paddingTop) || 0) - (parseFloat(gridStyle.paddingBottom) || 0));
      const slotSize = grid.clientWidth && grid.clientHeight
        ? Math.max(1, Math.floor(Math.min(44, (availableWidth - gapX * 7) / 8, (availableHeight - gapY * 7) / 8)))
        : 48;
      grid.style.gridTemplateColumns = `repeat(8, ${slotSize}px)`;
      grid.style.gridTemplateRows = `repeat(8, ${slotSize}px)`;
      const buildBagSlot = (entry) => {
        const slot = document.createElement('div');
        slot.className = `inv-slot ${entry ? 'filled' : ''}`;
        if (entry) {
          const { item, idx } = entry;
          slot.innerHTML = `<span class="inv-slot-icon">${item.icon}</span>${item.qty > 1 ? `<span class="inv-slot-qty">x${item.qty}</span>` : ''}`;
          slot.title = item.cat === 'equip' ? `${item.name} (${item.desc}) — Double-cliquer pour équiper` : `${item.name} : ${item.desc}`;
          slot.onclick = () => showInvDetail(item);
          if (item.cat === 'equip') slot.ondblclick = () => equipItemFromBag(idx);
          if (item.cat === 'consumable') {
            slot.title += ' — Double-cliquer pour consommer, glisser vers la barre pour créer un raccourci';
            slot.draggable = true;
            slot.addEventListener('dragstart', event => beginConsumableDrag(event, item));
            slot.ondblclick = () => consumeItem(idx);
          }
        }
        return slot;
      };
      for (let i = 0; i < totalSlots; i++) grid.appendChild(buildBagSlot(filtered[i]));
      showInvDetail(findInvItemById(invDetailId));
    }
    function resolveConsumableHeal(item) {
      if (item && item.hpRestore) return item.hpRestore;
      if (item && item.id) {
        for (const defs of Object.values(MOB_DROPS)) {
          const d = defs.find(x => x.id === item.id);
          if (d && d.hpRestore) return d.hpRestore;
        }
      }
      return 0;
    }
    function consumeItem(bagIdx) {
      const item = player.inventory[bagIdx]; if (!item || item.cat !== 'consumable') return;
      if (currentScene === 'COMBAT') { showToast('Impossible de consommer en combat !'); return; }
      const heal = resolveConsumableHeal(item);
      if (heal <= 0) { showToast('Cet objet ne se consomme pas.'); return; }
      player.hp = Math.min(getPlayerMaxHp(), ensurePlayerHp() + heal);
      item.qty = (item.qty || 1) - 1; if (item.qty <= 0) player.inventory.splice(bagIdx, 1);
      addChatMessage('❤️ ' + item.name + ' : +' + heal + ' PV (' + player.hp + '/' + getPlayerMaxHp() + ').', '#15803d');
      showToast('+' + heal + ' PV (' + item.name + ')');
      updateHudAll(); renderInventairePanel(); saveGameState();
    }

    function fighterBuffs(f) { return f.buffs || (f.buffs = []); }
    function getBuffVal(f, key) { return fighterBuffs(f).filter(b => b.key === key).reduce((s, b) => s + b.val, 0); }
    function applyFighterBuff(f, key, val, turns) { const arr = fighterBuffs(f), ex = arr.find(b => b.key === key); if (ex) { ex.val = Math.max(ex.val, val); ex.turns = Math.max(ex.turns, turns); } else arr.push({ key, val, turns }); }
    function tickFighterBuffs(f) { const arr = fighterBuffs(f); for (let i = arr.length - 1; i >= 0; i--) { arr[i].turns -= 1; if (arr[i].turns <= 0) { if (arr[i].key === 'vitalite') { f.maxHp = Math.max(1, f.maxHp - arr[i].val); f.hp = Math.min(f.hp, f.maxHp); } arr.splice(i, 1); } } }
    function computeSpellEffectValue(sp, lvl) {
      const r = spellNetRange(sp, lvl), base = r[0] + Math.floor(Math.random() * (r[1] - r[0] + 1)), pf = combatState ? combatState.playerFighter : null;
      if (sp.kind === 'shield') return Math.round((base + getTotalStat('bouclier')) * (1 + getTotalStat('bouclierPct') / 100));
      const pct = getTotalStat(sp.statKey) + getTotalStat('puissance') + (pf ? getBuffVal(pf, 'puissance') : 0);
      const flat = (sp.kind === 'heal' ? getTotalStat('soins') : getTotalStat('dommages')) + (pf ? getBuffVal(pf, 'dommages') : 0);
      return Math.round(base * (1 + pct / 100)) + flat;
    }
    const BUFF_LABELS = { dommages: v => '+' + v + ' de dommages', puissance: v => 'Augmente les dommages de ' + v + ' %', vitalite: v => '+' + v + ' en vitalité', po: v => '+' + v + ' à la portée', crit: v => '+' + v + ' aux coups critiques', pa: v => '+' + v + ' PA', renvoi: v => 'Renvoie ' + v + ' dommages' };
    function spellBuffText(sp, lvl) { const b = sp.buff, i = spellRankIdx(lvl), v = Array.isArray(b.vals) ? b.vals[i] : b.vals, t = Array.isArray(b.turns) ? b.turns[i] : b.turns; return (BUFF_LABELS[b.type] || (x => 'Bonus ' + x))(v) + ' (' + t + ' tour' + (t > 1 ? 's' : '') + ')'; }

    let spellTypeFilter = 'all';
    const SPELL_TYPE_CATEGORIES = { damage: 'degats', heal: 'soins', shield: 'soins', buff: 'bonus', debuff: 'retraits', teleport: 'placement', push: 'placement', summon: 'utilitaires', utilitaire: 'utilitaires' };
    function setSpellTypeFilter(v) { spellTypeFilter = v; renderSortsPanel(); }

    function renderSortsPanel() {
      const cls = getCurrentClass(); document.getElementById('s-panel-title').textContent = `Tes sorts`;
      document.getElementById('s-spell-points').textContent = player.spellPoints;
      normalizeSpellBar(player.spellBar);
      const list = document.getElementById('s-spells-list'); list.innerHTML = '';
      const shown = cls.spells.filter(sp => spellTypeFilter === 'all' || (SPELL_TYPE_CATEGORIES[sp.kind] || 'utilitaires') === spellTypeFilter);
      shown.forEach(sp => {
        const curLvl = player.spellLevels[sp.id] || 0, unlocked = player.level >= sp.obtainLevel && curLvl > 0;
        const lv6Req = sp.obtainLevel + 100;
        let right = '';
        if (!unlocked) right = `<span class="locked-tag">Requis : Niv. ${sp.obtainLevel}</span>`;
        else if (curLvl >= 6) right = `<span class="locked-tag" style="color:#15803d;border-color:#15803d;">Niveau maximum</span>`;
        else if (curLvl === 5 && player.level < lv6Req) right = `<span class="locked-tag">Niv. 6 (requiert Niv. ${lv6Req})</span>`;
        else right = `<span class="s-next-cost">Coût du niveau suivant : ${curLvl}</span><button class="spell-plus-btn" ${player.spellPoints < curLvl ? 'disabled' : ''} title="Monter au niveau ${curLvl + 1} (${curLvl} pt${curLvl > 1 ? 's' : ''})" onclick="event.stopPropagation(); upgradeSpell('${sp.id}')">+</button>`;
        const row = document.createElement('div');
        row.className = `spell-row ${unlocked ? '' : 'locked-card'}`;
        row.onclick = () => openSpellDetail(sp.id);
        row.innerHTML = `<span class="spell-row-icon" style="--spell-accent:${getSpellAccent(sp)};" title="${unlocked ? 'Glisser vers un emplacement de la barre de sorts' : 'Sort verrouillé'}">${spellIconHtml(sp)}</span><div class="spell-row-main"><div class="spell-row-name">${sp.name} <span class="spell-row-lvl">${unlocked ? 'Niv. ' + curLvl : 'Non appris'}</span></div><div class="spell-row-desc">${sp.desc}</div></div><div class="spell-row-right">${right}</div>`;
        const iconEl = unlocked ? row.querySelector('.spell-row-icon') : null;
        if (iconEl) { iconEl.draggable = true; iconEl.addEventListener('dragstart', event => beginSpellDrag(event, sp.id)); }
        list.appendChild(row);
      });
    }

    function openSpellDetail(spellId, presentation = 'panel') {
      const sp = getCurrentClass().spells.find(s => s.id === spellId); if (!sp) return;
      if (presentation === 'floating') {
        closeAllHudModals();
        const floating = document.getElementById('spell-detail-float'); if (!floating) return;
        positionFloatingHudWindows();
        spellDetailTargetId = 'spell-detail-float';
        floating.classList.add('open');
      } else {
        const panel = document.getElementById('spell-panel'); if (!panel) return;
        if (!panel.classList.contains('open')) openSpellPanel();
        spellDetailTargetId = 'sp-detail';
      }
      spellDetailViewLvl = player.spellLevels[sp.id] || 1;
      renderSpellDetail(sp);
    }

    function switchSpellDetailTab(tab) {
      document.getElementById('sdt-normal').classList.toggle('active', tab === 'normal');
      document.getElementById('sdt-crit').classList.toggle('active', tab === 'crit');
      document.getElementById('sd-tab-normal').style.display = tab === 'normal' ? 'grid' : 'none';
      document.getElementById('sd-tab-crit').style.display = tab === 'crit' ? 'grid' : 'none';
    }

    let spellDetailSpell = null, spellDetailViewLvl = 1, spellDetailTargetId = 'sp-detail';

    function spellZoneInfo(sp) {
      const z = sp.zone; if (!z) return null;
      const count = z.size === Infinity ? '∞' : z.size;
      if (z.type === 'cross') return { count, tip: `Effet de zone en croix sur ${z.size} ${z.size > 1 ? 'cases' : 'case'}.` };
      if (z.type === 'circle') return { count, tip: `Effet de zone en cercle sur un rayon de ${z.size} ${z.size > 1 ? 'cases' : 'case'}.` };
      if (z.type === 'line') return { count, tip: z.size === Infinity ? 'Effet de zone en ligne illimitée.' : `Effet de zone en ligne sur ${z.size} ${z.size > 1 ? 'cases' : 'case'}.` };
      return null;
    }
    function spellZoneEffectChipHtml(sp) {
      const zi = spellZoneInfo(sp); if (!zi) return '';
      const marks = {
        cross: '<svg class="sd-zone-mark" viewBox="0 0 18 18" aria-hidden="true"><g stroke="#166534" stroke-width=".7"><rect x="6.5" y=".5" width="5" height="5" rx=".5" fill="#84cc16"/><rect x=".5" y="6.5" width="5" height="5" rx=".5" fill="#65a30d"/><rect x="6.5" y="6.5" width="5" height="5" rx=".5" fill="#4d7c0f"/><rect x="12.5" y="6.5" width="5" height="5" rx=".5" fill="#65a30d"/><rect x="6.5" y="12.5" width="5" height="5" rx=".5" fill="#84cc16"/></g></svg>',
        circle: '<svg class="sd-zone-mark" viewBox="0 0 18 18" aria-hidden="true"><ellipse cx="9" cy="9" rx="7.5" ry="5.8" fill="#65a30d" stroke="#166534" stroke-width="1.2"/><ellipse cx="9" cy="7.6" rx="6.1" ry="3.8" fill="#84cc16" opacity=".85"/></svg>',
        line: '<svg class="sd-zone-mark" viewBox="0 0 18 18" aria-hidden="true"><g stroke="#166534" stroke-width=".7"><path d="M1 6.2 5.2 4l3.2 1.7-4.2 2.2z" fill="#84cc16"/><path d="m6 9.2 4.2-2.2 3.2 1.7-4.2 2.2z" fill="#65a30d"/><path d="m11 12.2 4.2-2.2 2.8 1.6-4.2 2.2z" fill="#4d7c0f"/></g></svg>'
      };
      return `<span class="sd-zone-chip" data-zone-type="${sp.zone.type}" data-zone-tip="${escapeHtml(zi.tip)}" tabindex="0" aria-label="${escapeHtml(zi.tip)}">${marks[sp.zone.type]}<span>${zi.count}</span></span>`;
    }
    function spellEffectIconHtml(type) {
      const icons = {
        steal: '<path d="M12 2C9 6 5 10 5 14a7 7 0 0 0 14 0c0-4-4-8-7-12z" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.5"/><path d="M9 15a3 3 0 0 0 3 3" fill="none" stroke="#fee2e2" stroke-width="1.5" stroke-linecap="round"/>',
        push: '<path d="M3 12h13m-5-5 5 5-5 5" fill="none" stroke="#7c3aed" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 6v12" stroke="#a78bfa" stroke-width="2" stroke-linecap="round"/>',
        pa: '<path d="M12 2.5 20 7v10l-8 4.5L4 17V7z" fill="#f59e0b" stroke="#92400e" stroke-width="1.4"/><path d="M8 12h8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>',
        pm: '<path d="M12 2.5 20 7v10l-8 4.5L4 17V7z" fill="#38bdf8" stroke="#075985" stroke-width="1.4"/><path d="M8 12h8m-3-3 3 3-3 3" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
        range: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="#2563eb" stroke-width="1.8"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="#60a5fa" stroke-width="1.8"/><circle cx="12" cy="12" r="1.6" fill="#1d4ed8"/>',
        boost: '<path d="m12 2 2.7 6.1L21 9l-4.7 4.2 1.3 6.4-5.6-3.3-5.6 3.3 1.3-6.4L3 9l6.3-.9z" fill="#facc15" stroke="#a16207" stroke-width="1.3"/>',
        vitality: '<path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" fill="#fb7185" stroke="#9f1239" stroke-width="1.4"/>',
        shield: '<path d="M12 2 20 5v6c0 5-3.4 8.5-8 11-4.6-2.5-8-6-8-11V5z" fill="#38bdf8" stroke="#075985" stroke-width="1.5"/><path d="M12 5v13M6 9h12" stroke="#e0f2fe" stroke-width="1.5"/>',
        teleport: '<path d="M3 12h14M12 5l7 7-7 7" fill="none" stroke="#7c3aed" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="5" cy="12" r="2" fill="#c4b5fd"/>',
        utility: '<path d="M12 2.5 20 7v10l-8 4.5L4 17V7z" fill="#a78bfa" stroke="#5b21b6" stroke-width="1.4"/><path d="m9 9 6 6m0-6-6 6" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'
      };
      return `<span class="sd-effect-icon" aria-hidden="true"><svg viewBox="0 0 24 24">${icons[type] || icons.utility}</svg></span>`;
    }
    function spellEffectLines(sp, lvl, crit) {
      const KIND_WORDS = { damage: 'Dommages', heal: 'Soins', shield: 'Bouclier', teleport: 'Téléportation', buff: 'Bonus', debuff: 'Retrait', summon: 'Invocation', utilitaire: 'Utilitaire' };
      const kindWord = KIND_WORDS[sp.kind] || 'Dommages';
      const lines = [];
      const valueKind = sp.kind === 'damage' || sp.kind === 'heal' || sp.kind === 'shield';
      if (valueKind) {
        const r = crit ? spellNetCritRange(sp, lvl) : spellNetRange(sp, lvl);
        const damageDuration = sp.damageTurns ? ` (${sp.damageTurns} tours)` : '';
        lines.push({ icon: sp.kind === 'damage' ? 'element' : sp.kind === 'heal' ? 'vitality' : 'shield', text: `${sp.steal ? 'Vole' : kindWord + ' :'} ${r[0]} à ${r[1]} (${sp.elem.toLowerCase()})${damageDuration}` });
        const pv = sp.push ? (Array.isArray(sp.push) ? sp.push[spellRankIdx(lvl)] : sp.push) : 0;
        if (pv) lines.push({ icon: 'push', text: `Fait reculer de ${pv} case${pv > 1 ? 's' : ''}` });
        if (sp.selfPct) lines.push({ icon: 'vitality', text: `Contrecoup : ${sp.selfPct} % des PV du lanceur` });
      }
      if (sp.kind === 'buff') {
        const buffIcons = { po: 'range', dommages: 'boost', puissance: 'boost', pa: 'pa', vitalite: 'vitality', crit: 'boost', renvoi: 'shield' };
        lines.push({ icon: buffIcons[sp.buff.type] || 'boost', text: spellBuffText(sp, lvl) });
        if (sp.selfPct) lines.push({ icon: 'vitality', text: `Contrecoup : ${sp.selfPct} % des PV du lanceur` });
      }
      if (sp.kind === 'teleport') lines.push({ icon: 'teleport', text: `Téléporte à une distance de ${spellNetRange(sp, lvl)[0]} cases maximum.` });
      const rp = Array.isArray(sp.retrait_pa) ? sp.retrait_pa[spellRankIdx(lvl)] : sp.retrait_pa;
      const rm = Array.isArray(sp.retrait_pm) ? sp.retrait_pm[spellRankIdx(lvl)] : sp.retrait_pm;
      if (rp > 0) lines.push({ icon: 'pa', text: `PA perdus à la cible : ${rp} (1 tour)` });
      if (rm > 0) lines.push({ icon: 'pm', text: `PM perdus à la cible : ${rm} (1 tour)` });
      if (sp.kind === 'summon') lines.push({ icon: 'utility', text: 'Invoque une créature alliée (bientôt disponible).' });
      if (sp.kind === 'utilitaire') lines.push({ icon: 'utility', text: 'Enlève les envoûtements magiques.' });
      return lines;
    }
    function renderSpellDetail(sp) {
      spellDetailSpell = sp;
      const viewLvl = Math.max(1, Math.min(6, spellDetailViewLvl || 1));
      const KIND_TYPES = { damage: 'de dégâts', heal: 'de soin', shield: 'de bouclier', teleport: 'de téléportation', buff: 'de bonus', debuff: 'de retrait', summon: "d'invocation", utilitaire: 'utilitaire' };
      const kindType = KIND_TYPES[sp.kind] || 'de dégâts';
      const poBonus = sp.mod ? getBonusPortee() : 0;
      const pills = [1, 2, 3, 4, 5, 6].map(lv => `<button type="button" class="sd-lvl-pill ${lv === viewLvl ? 'active' : ''}" onclick="switchSpellDetailLevel(${lv})">${lv}</button>`).join('');
      const effectHtml = crit => {
        const lines = spellEffectLines(sp, viewLvl, crit);
        let out = '';
        for (let i = 0; i < 5; i++) {
          if (i < lines.length) {
            const effectIcon = lines[i].icon === 'element' ? elementIconHtml(sp.elem) : spellEffectIconHtml(lines[i].icon);
            const text = `${effectIcon}<span class="sd-effect-text">• ${lines[i].text}</span>`;
            out += `<div class="sd-effect-line">${text}${i === 0 ? spellZoneEffectChipHtml(sp) : ''}</div>`;
          }
          else out += '<div class="sd-effect-line sd-effect-empty">&nbsp;</div>';
        }
        return out;
      };
      const mk = t => `<div class="spell-detail-row"><span>${t}</span></div>`;
      const infoRows = [
        mk('Probabilité de coup critique : 5 %'),
        mk('CC actuels : ' + getSpellCritChance() + ' %'),
        mk('Nb. de lancers par tour : ' + (sp.castPerTurn === null ? '-' : sp.castPerTurn)),
        mk('Nb. de lancers par tour par cible : ' + (sp.castPerTarget === null ? '-' : sp.castPerTarget)),
        mk('Nb. de tours entre deux lancers : ' + (sp.cooldown === null ? '-' : sp.cooldown))
      ].join('');
      const flags = [
        { label: 'Portée modifiable', enabled: sp.mod },
        { label: 'Ligne de vue', enabled: sp.lineOfSight },
        { label: 'Lancer en ligne', enabled: sp.lineOnly },
        { label: 'Sort de zone', enabled: !!sp.zone }
      ];
      const flagRows = flags.map(fl => {
        const label = `<span class="${fl.enabled ? 'yes' : 'no'}">${fl.enabled ? '✓' : '✗'}</span>${fl.label}`;
        return `<div class="sd-flag">${label}</div>`;
      }).join('');
      const box = document.getElementById(spellDetailTargetId); if (!box) return;
      box.innerHTML = `
        <div class="sp-detail-head"><h3><span class="spell-detail-icon" style="--spell-accent:${getSpellAccent(sp)}">${spellIconHtml(sp)}</span>${sp.name}</h3><span class="sd-cost-chips"><span class="sd-chip">${spellCost(sp, viewLvl)} PA</span><span class="sd-chip">${spellPoRange(sp, viewLvl)[0]}-${spellPoRange(sp, viewLvl)[1] + poBonus} PO</span></span><button class="close-btn" onclick="closeSpellDetail()">✕</button></div>
        <p style="font-size:.82rem;color:#5c4932;font-weight:700;">${sp.desc}</p>
        <div class="spell-detail-row"><span>Niveau de sorts</span><span class="sd-lvls">${pills}</span></div>
        <div class="spell-detail-row"><span>Sort ${kindType} • Niveau ${viewLvl} • Requis : Niveau ${viewLvl >= 6 ? sp.obtainLevel + 100 : sp.obtainLevel}</span></div>
        <div class="sd-tabs">
          <button class="sd-tab active" id="sdt-normal" type="button" onclick="switchSpellDetailTab('normal')">Normaux</button>
          <button class="sd-tab" id="sdt-crit" type="button" onclick="switchSpellDetailTab('crit')">Critiques</button>
        </div>
        <div class="sd-section-label">Effet</div>
        <div id="sd-tab-normal" class="sd-effect">${effectHtml(false)}</div>
        <div id="sd-tab-crit" class="sd-effect" style="display:none;">${effectHtml(true)}</div>
        <div class="sd-bottom"><div class="sd-infos">${infoRows}</div><div class="sd-flags sd-flags-col">${flagRows}</div></div>`;
    }

    function spellNetCritRange(sp, lvl) { const r = spellNetRange(sp, lvl); return [Math.round(r[0] * 1.5), Math.round(r[1] * 1.5)]; }
    function switchSpellDetailLevel(lvl) {
      if (!spellDetailSpell || lvl < 1 || lvl > 6) return;
      spellDetailViewLvl = lvl; renderSpellDetail(spellDetailSpell);
    }

    const chatHistory = { system: [], combat: [] };
    let activeChatChannel = 'system';
    const CHAT_ZONE_MESSAGES = [
      ['Temple Céleste', 'temple', '🏛️'], ['Plaines des Champs', 'champs', '🌿'],
      ["Prairie d'Incarnam", 'prairie', '🌿'], ["Forêt d'Incarnam", 'foret', '🌲'],
      ['bord du Lac', 'lac', '💧'], ["Cimetière d'Incarnam", 'cimetiere', '🪦'],
      ["Île en Pierres Blanches", 'white_island', '🪨']
    ];
    const CHAT_EVENT_ICONS = [
      ['❤️', '<path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" fill="#e11d48" stroke="#881337" stroke-width="1.2"/><path d="M8 9c.4-1.6 1.8-2.2 3-1.8" fill="none" stroke="#fff1f2" stroke-width="1.5" stroke-linecap="round"/>'],
      ['✨', '<path d="m8 2 1.8 6.2L16 10l-6.2 1.8L8 18l-1.8-6.2L0 10l6.2-1.8L8 2z" transform="translate(4 2)" fill="#facc15" stroke="#a16207" stroke-width="1"/><path d="m18 15 .8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8L18 15z" fill="#fff7ae"/>'],
      ['🎉', '<path d="m4 18 13-13 3 3L7 21z" fill="#f97316" stroke="#9a3412" stroke-width="1"/><path d="m4 18 3 3-4 1z" fill="#facc15"/><circle cx="7" cy="5" r="1.5" fill="#2563eb"/><circle cx="17" cy="3" r="1.2" fill="#e11d48"/><circle cx="21" cy="13" r="1.4" fill="#16a34a"/>'],
      ['📜', '<path d="M6 3h12v17H6a3 3 0 0 1 0-6h10V6H6a3 3 0 0 1 0-3z" fill="#f5deb3" stroke="#92400e" stroke-width="1.5"/><path d="M9 8h6M9 11h5" stroke="#a16207" stroke-width="1.2" stroke-linecap="round"/>'],
      ['💾', '<path d="M4 3h13l3 3v15H4z" fill="#60a5fa" stroke="#1e3a8a" stroke-width="1.5"/><path d="M7 3v6h9V3M7 21v-7h10v7" fill="#dbeafe" stroke="#1e3a8a" stroke-width="1.2"/><path d="M9 17h6" stroke="#2563eb" stroke-width="1.2"/>'],
      ['🌀', '<circle cx="12" cy="12" r="9" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.4"/><path d="M12 5a7 7 0 1 1-6.4 4.2A5 5 0 1 0 12 7" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="12" r="1.5" fill="#fff"/>'],
      ['⚔️', '<path d="m5 3 3 1-1 5 9 9 2 3-3-2-9-9-5 1-1-3 5 1z" transform="translate(3 0)" fill="#cbd5e1" stroke="#334155" stroke-width="1.2"/><path d="m19 3-3 1 1 5-9 9-2 3 3-2 9-9 5 1 1-3-5 1z" transform="translate(-3 0)" fill="#f8fafc" stroke="#334155" stroke-width="1.2"/>'],
      ['🛡️', '<path d="M12 2 20 5v6c0 5-3.4 8.5-8 11-4.6-2.5-8-6-8-11V5z" fill="#38bdf8" stroke="#075985" stroke-width="1.5"/><path d="M12 5v13M6 9h12" stroke="#e0f2fe" stroke-width="1.5"/>'],
      ['💀', '<path d="M12 3a8 8 0 0 0-5 14v3h10v-3a8 8 0 0 0-5-14z" fill="#f8fafc" stroke="#475569" stroke-width="1.5"/><circle cx="9" cy="11" r="1.6" fill="#334155"/><circle cx="15" cy="11" r="1.6" fill="#334155"/><path d="M10 16h4m-3 0v2m2-2v2" stroke="#334155" stroke-width="1.3"/>'],
      ['🎁', '<rect x="3" y="9" width="18" height="12" rx="1.5" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.4"/><path d="M2 7h20v4H2zM12 7v14" fill="#facc15" stroke="#a16207" stroke-width="1.2"/><path d="M12 7C6 7 6 2 9 3c2 .5 3 4 3 4zm0 0c6 0 6-5 3-4-2 .5-3 4-3 4z" fill="#4ade80" stroke="#166534" stroke-width="1"/>'],
      ['🏆', '<path d="M7 3h10v5a5 5 0 0 1-10 0zM7 5H3v2a4 4 0 0 0 5 4m9-6h4v2a4 4 0 0 1-5 4M12 13v5m-4 3h8m-7-3h6" fill="#facc15" stroke="#92400e" stroke-width="1.4" stroke-linejoin="round"/>'],
      ['🏳️', '<path d="M6 21V3m1 1c5-3 8 3 13 0v9c-5 3-8-3-13 0" fill="#f8fafc" stroke="#475569" stroke-width="1.5" stroke-linejoin="round"/><path d="M7 5c4-2 7 3 12 1v3c-5 2-8-3-12-1z" fill="#ef4444"/>'],
      ['🔒', '<rect x="4" y="10" width="16" height="11" rx="2" fill="#fbbf24" stroke="#92400e" stroke-width="1.5"/><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="#78350f" stroke-width="2"/><circle cx="12" cy="15" r="1.4" fill="#78350f"/>'],
      ['⏰', '<circle cx="12" cy="13" r="8" fill="#fef3c7" stroke="#92400e" stroke-width="1.5"/><path d="M12 8v5l3 2M8 2h8M5 5 3 3m16 2 2-2" fill="none" stroke="#92400e" stroke-width="1.5" stroke-linecap="round"/>']
    ];
    function renderChatMessages() {
      const box = document.getElementById('chat-messages');
      if (!box) return;
      box.innerHTML = '';
      chatHistory[activeChatChannel].forEach(entry => {
        const line = document.createElement('div');
        line.className = 'chat-line';
        line.style.color = entry.color;
        const zone = CHAT_ZONE_MESSAGES.find(([phrase]) => entry.text.includes(phrase));
        const eventIcon = zone ? null : CHAT_EVENT_ICONS.find(([prefix]) => entry.text.startsWith(prefix));
        const prefix = zone ? zone[2] : eventIcon && eventIcon[0];
        const icon = zone ? getZoneIconSVG(zone[1]) : eventIcon ? `<svg class="chat-message-icon" viewBox="0 0 24 24" aria-hidden="true">${eventIcon[1]}</svg>` : '';
        if (icon) {
          line.innerHTML = `<span class="chat-custom-emoji">${icon}</span><span>${escapeHtml(entry.text.slice(prefix.length).trimStart())}</span>`;
        } else line.textContent = entry.text;
        box.appendChild(line);
      });
      box.scrollTop = box.scrollHeight;
    }
    function setChatChannel(channel) {
      if (channel !== 'system' && channel !== 'combat') return;
      activeChatChannel = channel;
      const title = document.getElementById('chat-channel-title');
      if (title) title.textContent = channel === 'combat' ? 'Canal Combat' : 'Canal Système / Info';
      [['system', 'chat-channel-system'], ['combat', 'chat-channel-combat']].forEach(([name, id]) => {
        const button = document.getElementById(id);
        if (button) { button.classList.toggle('active', channel === name); button.setAttribute('aria-pressed', String(channel === name)); }
      });
      renderChatMessages();
    }
    function addChatMessage(txt, col = '#2c2216') {
      chatHistory.system.push({ text: String(txt), color: col });
      if (chatHistory.system.length > 100) chatHistory.system.shift();
      if (activeChatChannel === 'system') renderChatMessages();
    }
    let globalUiScale = 1;
    function computeGlobalUiScale() { return Math.max(0.5, Math.min(1, Math.min(window.innerWidth / 1280, window.innerHeight / 800))); }
    function applyGlobalUiScale() { globalUiScale = computeGlobalUiScale(); document.documentElement.style.setProperty('--ui-scale', String(globalUiScale)); repositionOpenPanels(); const invP = document.getElementById('panel-inventaire'); if (invP && invP.classList.contains('open')) renderInventairePanel(); }
    window.addEventListener('resize', applyGlobalUiScale);
    applyGlobalUiScale();

    let toastTimer = null;
    function showToast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2500); }

    function spawnPlayerAtClassStatue(id) { const cfg = STATUE_CONFIG[id] || STATUE_CONFIG.iop, pos = owTileToWorld(cfg.spawnX, cfg.spawnY); owPlayer.wx = pos.x; owPlayer.wy = pos.y; owPlayer.waypoints = []; owPlayer.pendingZaap = null; owPlayer.pendingPortal = null; owPlayer.pendingMob = null; centerCameraOnPlayer(true); updateHudAll(); }

    function ensurePlayerHp() { if (typeof player.hp !== 'number') player.hp = getPlayerMaxHp(); return player.hp; }
    function compensateHpChange(maxBefore) {
      if (typeof player.hp !== 'number') player.hp = maxBefore;
      const gain = getPlayerMaxHp() - maxBefore;
      if (gain > 0) player.hp = Math.min(getPlayerMaxHp(), player.hp + gain);
      player.hp = Math.max(0, Math.min(player.hp, getPlayerMaxHp()));
    }
    function updateProfileHpBar() {
      const pf = combatState ? combatState.playerFighter : null;
      const pwrap = document.getElementById('hud-profile-wrap');
      if (pwrap) pwrap.classList.toggle('in-combat', !!combatState);
      const max = pf ? pf.maxHp : getPlayerMaxHp(), hp = pf ? pf.hp : Math.max(0, ensurePlayerHp());
      const t = document.getElementById('profile-hp-val'); if (t) t.textContent = `${hp} / ${max} PV`;
      const f = document.getElementById('profile-hp-fill'); if (f) f.style.width = Math.max(0, Math.min(100, Math.round((hp / max) * 100))) + '%';
      const pa = document.getElementById('profile-pa-val'), pm = document.getElementById('profile-pm-val');
      if (pa) pa.textContent = pf ? pf.pa : getTotalPA();
      if (pm) pm.textContent = pf ? pf.pm : getTotalPM();
    }
    let hpRegenAcc = 0;
    function tickHpRegen() {
      const max = getPlayerMaxHp();
      if (currentScene === 'COMBAT' || combatState || ensurePlayerHp() >= max) { hpRegenAcc = 0; return; }
      const now = performance.now();
      if (!hpRegenAcc) { hpRegenAcc = now; return; }
      if (now - hpRegenAcc >= 5000) { hpRegenAcc = now; player.hp = Math.min(max, player.hp + 1); updateProfileHpBar(); }
    }

    function updateHudAll() {
      const cls = getCurrentClass();
      const clsIcon = document.getElementById('profile-class-icon');
      if (clsIcon) clsIcon.innerHTML = CLASS_ICON_SVG[cls.id] || CLASS_ICON_SVG.iop;
      updateProfileHpBar();
      const xpPercent = player.level >= MAX_LEVEL ? 0 : Math.min(100, Math.max(0, (player.xp / player.xpToNext) * 100));
      const xpRemaining = Math.max(0, player.xpToNext - player.xp);
      const xpMessage = player.level >= MAX_LEVEL ? 'Niveau maximum atteint' : `${xpRemaining} XP restantes avant le niveau ${player.level + 1}`;
      const xpFrame = document.getElementById('profile-xp-frame');
      xpFrame.style.setProperty('--xp-progress', `${xpPercent}%`);
      xpFrame.setAttribute('aria-label', `${player.name}, niveau ${player.level}. ${xpMessage}`);
      const sP = document.getElementById('notif-stat-pts'); sP.textContent = player.statPoints; sP.classList.toggle('show', player.statPoints > 0);
      const spP = document.getElementById('notif-spell-pts'); spP.textContent = player.spellPoints; spP.classList.toggle('show', player.spellPoints > 0);
      drawHudPortraitsAndPaperdoll(); renderBottomSpellBar();
    }

    function interactWithZaap(z) {
      if (!z) return;
      if (!zaaps_decouverts[z.id]) { zaaps_decouverts[z.id] = true; z.flash = 1.0; minimapBaseImage = null; bigMapBaseImage = null; saveGameState(); addChatMessage(`🌀 Zaap découvert : ${z.name}`, '#0369a1'); showToast(`✨ Zaap découvert : ${z.name} !`); }
      else openZaapMenu(z);
    }
    function computeZaapCost(a, b) { return Math.max(10, Math.round(Math.hypot(b.x - a.x, b.y - a.y) * 0.9)); }
    function openZaapMenu(curZ) {
      closeAllHudModals(); document.getElementById('zaap-modal-title').textContent = `🌀 Zaap : ${curZ.name}`;
      document.getElementById('zaap-origin-label').textContent = `Départ : ${curZ.name}`; document.getElementById('zaap-kamas-display').textContent = player.kamas;
      const list = document.getElementById('zaap-destinations-list'); list.innerHTML = '';
      const others = ZAAPS_LIST.filter(z => z.id !== curZ.id && zaaps_decouverts[z.id]);
      if (others.length === 0) list.innerHTML = `<div class="info-card" style="justify-content:center;text-align:center;padding:18px;"><p>Aucun autre Zaap découvert.</p></div>`;
      else others.forEach(dest => {
        const dist = Math.round(Math.hypot(dest.x - curZ.x, dest.y - curZ.y)), cost = computeZaapCost(curZ, dest), ok = player.kamas >= cost;
        const card = document.createElement('div'); card.className = 'info-card';
        card.innerHTML = `<div><h3>🌀 ${dest.name}</h3><p>Distance : ${dist} cases • Coût : <strong style="color:${ok?'#9a3412':'#b91c1c'};">🪙 ${cost} Kamas</strong></p></div><button class="zaap-tp-btn" ${!ok?'disabled':''} onclick="teleportToZaap('${dest.id}',${cost})">${ok?`Téléporter (${cost} K)`:`Insuffisant (${cost} K)`}</button>`;
        list.appendChild(card);
      });
      document.getElementById('zaap-modal').classList.add('open');
    }
    function teleportToZaap(destId, cost) {
      const dest = ZAAPS_LIST.find(z => z.id === destId); if (!dest || !zaaps_decouverts[dest.id] || player.kamas < cost) return;
      player.kamas -= cost; const pos = owTileToWorld(dest.standX, dest.standY);
      owPlayer.wx = pos.x; owPlayer.wy = pos.y; owPlayer.waypoints = []; owPlayer.pendingZaap = null; owPlayer.pendingPortal = null; owPlayer.pendingMob = null;
      dest.flash = 1.0; closeAllHudModals(); centerCameraOnPlayer(true); updateHudAll(); saveGameState();
      addChatMessage(`🌀 Téléportation vers le Zaap ${dest.name} (-${cost} Kamas).`, '#0369a1');
    }

    // =========================================================================
    // 2. MONDE OUVERT : INCARNAM & INTÉRIEUR
    // =========================================================================
    const owCanvas = document.getElementById('overworldCanvas'), owCtx = owCanvas.getContext('2d');
    const mmCanvas = document.getElementById('minimapCanvas'), mmCtx = mmCanvas.getContext('2d');
    const OW_COLS = 160, OW_ROWS = 160, OW_TILE_W = 64, OW_TILE_H = 32;
    const BIOME_INFO = {
      void:{label:'Le Vide',color:'#0c4a6e',walkable:false,chat:null}, bridge:{label:'Pont',color:'#92400e',walkable:true,chat:null},
      temple:{label:'Temple Céleste',color:'#e2e8f0',walkable:true,chat:'🏛️ Vous entrez dans le Temple Céleste.'},
      champs:{label:'Plaines des Champs',color:'#65a30d',walkable:true,chat:'🌿 Vous entrez dans les Plaines des Champs.'},
      road:{color:'#d6c49e',walkable:true,chat:null},
      prairie:{label:'La Prairie',color:'#65a30d',walkable:true,chat:"🌿 Vous entrez dans la Prairie d'Incarnam."},
      foret:{label:'La Forêt',color:'#15803d',walkable:true,chat:"🌲 Vous entrez dans la Forêt d'Incarnam."},
      lac:{label:'Le Lac',color:'#0284c7',walkable:false,chat:'💧 Vous arrivez au bord du Lac.'},
      cimetiere:{label:'Le Cimetière',color:'#3f3f46',walkable:true,chat:"🪦 Vous entrez dans le Cimetière d'Incarnam."},
      white_island:{label:'Île Pierres Blanches',color:'#f8fafc',walkable:true,chat:"🪨 Vous arrivez sur l'Île en Pierres Blanches."}
    };
    const worldMap = [];
    function tileHash(x, y) { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123; return n - Math.floor(n); }
    function distToSegment(px, py, x1, y1, x2, y2) { const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy; if (l2 === 0) return Math.hypot(px - x1, py - y1); const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2)); return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy)); }

    function initIncarnamMap() {
      const roadSegmentsUV = [[-74,138,-2,135],[-14,136,-34,92],[-34,92,-10,86],[10,86,36,92],[-1,135,-2,167],[-19,182,-46,182],[-1,135,36,158],[15,178,36,158],[36,158,60,158],[15,192,34,198],[34,198,48,218],[48,218,48,232]];
      for (let y = 0; y < OW_ROWS; y++) {
        const row = [];
        for (let x = 0; x < OW_COLS; x++) {
          const u = x - y, v = x + y, seed = tileHash(x, y), wave = Math.sin(u * 0.12) * 3.2 + Math.cos(v * 0.12) * 3.2;
          const distMain = Math.hypot((u + 6) / 72.0, (v - 138) / 84.0), edge = 1.0 + Math.sin(u * 0.09 + v * 0.08) * 0.055;
          const distWhite = Math.hypot((u - 91) / 9.5, (v - 158) / 11.0) + Math.sin(u * 0.3 + v * 0.3) * 0.08;
          const distCim = Math.hypot((u - 48) / 21.0, (v - 222) / 19.0) + Math.sin(u * 0.22 + v * 0.22) * 0.07;
          const onCimPass = distToSegment(u, v, 28, 192, 44, 210) <= 2.4;
          const inTemple = Math.max(Math.abs(x - TEMPLE_CENTER.x), Math.abs(y - TEMPLE_CENTER.y)) <= TEMPLE_HALF_SIZE;
          const onBr1 = (v >= 84 && v <= 87 && u >= -11 && u <= 11), onBr2 = (v >= 156 && v <= 159 && u >= 58 && u <= 84);
          let biome = 'void', lacWalkable = false;
          if (onBr1 || onBr2) biome = 'bridge'; else if (distWhite <= 1.0) biome = 'white_island'; else if (distCim <= 1.0 || onCimPass) biome = 'cimetiere'; else if (inTemple) biome = 'temple';
          else if (distMain <= edge && u >= -76) {
            const inG = (u >= 24 && v >= 196), inF = (v <= 115 && Math.abs(u + wave * 0.35) <= 6.5), dL = Math.hypot((u + 2) / 16.5, (v - 186) / 20.0) + wave * 0.025;
            if (inF || inG) biome = 'void'; else if (v <= 116 + wave * 0.5) biome = 'champs'; else if (dL <= 1.42) biome = 'lac'; else if (u <= -18 + wave && v >= 154 + wave * 0.5) biome = 'foret'; else biome = 'prairie';
            if (biome === 'lac') lacWalkable = Math.hypot((u + 2) / 16.5, (v - 186) / 20.0) > 0.78;
            if (biome !== 'void' && biome !== 'lac') for (const [u1, v1, u2, v2] of roadSegmentsUV) if (distToSegment(u, v, u1, v1, u2, v2) <= 2.6 + (seed - 0.5) * 0.4) { biome = 'road'; break; }
          }
          if ((x >= 62 && x <= 71 && y >= 64 && y <= 72) || (y === 68 && x >= 67 && x <= 74)) biome = 'road';
          row.push({ biome, walkable: biome === 'lac' ? lacWalkable : BIOME_INFO[biome].walkable, prop: null, seed, isTransition: false, isChalkSlab: false, zaapObj: null, portalObj: null });
        }
        worldMap.push(row);
      }
      for (let y = 0; y < OW_ROWS; y++) for (let x = 0; x < OW_COLS; x++) {
        const tile = worldMap[y][x]; if (tile.biome === 'void') continue;
        for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nx = x + dx, ny = y + dy; if (nx >= 0 && nx < OW_COLS && ny >= 0 && ny < OW_ROWS && worldMap[ny][nx].biome !== tile.biome && worldMap[ny][nx].biome !== 'void') { tile.isTransition = true; break; } }
        const r = tile.seed;
        if (tile.biome === 'temple') {
          const dx = Math.abs(x - TEMPLE_CENTER.x), dy = Math.abs(y - TEMPLE_CENTER.y);
          if ((!(x >= TEMPLE_CENTER.x + TEMPLE_HALF_SIZE - 3 && y <= TEMPLE_CENTER.y - TEMPLE_HALF_SIZE + 3) && !((dx <= 2 && dy === TEMPLE_HALF_SIZE) || (dy <= 2 && dx === TEMPLE_HALF_SIZE)) && (dx === TEMPLE_HALF_SIZE || dy === TEMPLE_HALF_SIZE) && (dx + dy) % 3 === 0) || (dx === 6 && dy === 6)) { tile.prop = 'pillar'; tile.walkable = false; }
        } else if (tile.biome === 'champs') {
          if (Math.sin(x * 0.36 + y * 0.21) * Math.cos(y * 0.34 - x * 0.19) + r * 0.25 > 0.58) tile.isChalkSlab = true;
          else if (!tile.isTransition) { if (r < 0.03) { tile.prop = 'tree_oak'; tile.walkable = false; } else if (r < 0.055) { tile.prop = 'rock'; tile.walkable = false; } else if (r < 0.18) tile.prop = 'flowers'; }
        } else if (tile.biome === 'lac') { if (!tile.walkable) { if (r < 0.025) tile.prop = 'water_rock'; else if (r < 0.085) tile.prop = 'lilypad'; } else if (!tile.isTransition && r < 0.02) { tile.prop = 'rock'; tile.walkable = false; } else if (!tile.isTransition && r < 0.05) tile.prop = 'flowers'; }
        else if (tile.biome === 'prairie' && !tile.isTransition) { if (Math.hypot((x-y+2)/16.5,(x+y-186)/20.0)>1.08){ if (r<0.04){tile.prop='tree_oak';tile.walkable=false;} else if(r<0.065){tile.prop='rock';tile.walkable=false;} else if(r<0.20)tile.prop='flowers'; } }
        else if (tile.biome === 'foret' && !tile.isTransition) { if (r<0.08){tile.prop='tree_pine';tile.walkable=false;} else if(r<0.12){tile.prop='tree_oak';tile.walkable=false;} else if(r<0.14){tile.prop='rock_mossy';tile.walkable=false;} else if(r<0.22)tile.prop='bush'; else if(r<0.27)tile.prop='mushroom'; }
        else if (tile.biome === 'cimetiere' && !tile.isTransition) { const u=x-y,v=x+y; if(distToSegment(u,v,44,210,48,232)>1.8&&(v>=205||u>=40)){ if(r<0.025){tile.prop='crypt_monument';tile.walkable=false;} else if(r<0.13){tile.prop='tombstone';tile.walkable=false;} else if(r<0.175){tile.prop='dead_tree';tile.walkable=false;} else if(r<0.21){tile.prop='rock_dark';tile.walkable=false;} } }
      }
      for (let ay = AUBERGE_BOUNDS.minY; ay <= AUBERGE_BOUNDS.maxY; ay++) for (let ax = AUBERGE_BOUNDS.minX; ax <= AUBERGE_BOUNDS.maxX; ax++) { worldMap[ay][ax].prop = null; worldMap[ay][ax].walkable = false; }
      OVERWORLD_PORTALS.forEach(p => { worldMap[p.y][p.x].prop = 'sun_trigger'; worldMap[p.y][p.x].walkable = true; worldMap[p.y][p.x].portalObj = p; });
      Object.values(STATUE_CONFIG).forEach(cfg => { worldMap[cfg.statueY][cfg.statueX].biome = 'temple'; worldMap[cfg.statueY][cfg.statueX].prop = cfg.prop; worldMap[cfg.statueY][cfg.statueX].walkable = false; worldMap[cfg.spawnY][cfg.spawnX].biome = 'temple'; worldMap[cfg.spawnY][cfg.spawnX].prop = null; worldMap[cfg.spawnY][cfg.spawnX].walkable = true; });
      ZAAPS_LIST.forEach(z => { worldMap[z.y][z.x].prop = 'zaap'; worldMap[z.y][z.x].walkable = false; worldMap[z.y][z.x].zaapObj = z; worldMap[z.standY][z.standX].prop = null; worldMap[z.standY][z.standX].walkable = true; });
    }

    function worldToTile(wx, wy, cols, rows) { const gx = Math.round((wx/(OW_TILE_W/2)+wy/(OW_TILE_H/2))/2), gy = Math.round((wy/(OW_TILE_H/2)-wx/(OW_TILE_W/2))/2); return (gx>=0&&gx<cols&&gy>=0&&gy<rows)?{x:gx||0,y:gy||0}:null; }
    function worldToFloatTile(wx, wy) { return { x: (wx/(OW_TILE_W/2)+wy/(OW_TILE_H/2))/2, y: (wy/(OW_TILE_H/2)-wx/(OW_TILE_W/2))/2 }; }
    function isWorldPosWalkable(wx, wy, cols, rows, grid) { for (const [ox,oy] of [[0,0],[6,0],[-6,0],[0,3],[0,-3]]) { const t=worldToTile(wx+ox,wy+oy,cols,rows); if(!t||!grid[t.y][t.x].walkable) return false; } return true; }
    function hasLineOfSight(wx1, wy1, wx2, wy2, cols, rows, grid) { const d=Math.hypot(wx2-wx1,wy2-wy1), s=Math.max(1,Math.ceil(d/8)); for(let i=1;i<=s;i++){const t=i/s; if(!isWorldPosWalkable(wx1+(wx2-wx1)*t,wy1+(wy2-wy1)*t,cols,rows,grid))return false;} return true; }
    function moveAndSlideEntity(ent, vx, vy, cols, rows, grid) {
      if (isWorldPosWalkable(ent.wx+vx, ent.wy+vy, cols, rows, grid)) { ent.wx+=vx; ent.wy+=vy; return true; }
      const u1x=0.8944,u1y=0.4472,u2x=-0.8944,u2y=0.4472,d1=vx*u1x+vy*u1y,d2=vx*u2x+vy*u2y;
      for (const [sx,sy] of [[d1*u1x,d1*u1y],[d2*u2x,d2*u2y],[vx,0],[0,vy]]) if ((Math.abs(sx)>0.05||Math.abs(sy)>0.05)&&isWorldPosWalkable(ent.wx+sx,ent.wy+sy,cols,rows,grid)) { ent.wx+=sx; ent.wy+=sy; return true; }
      return false;
    }

    // INTÉRIEUR AUBERGE
    const intCanvas = document.getElementById('interiorCanvas'), intCtx = intCanvas.getContext('2d');
    const INTERIOR_INSTANCES = { auberge_incarnam: { id: 'auberge_incarnam', name: "Auberge d'Incarnam", icon: '🍺', cols: 11, rows: 11, spawnPos: { x: 8, y: 5 }, exitPos: { x: 9, y: 5 }, buildGrid: buildAubergeInteriorGrid } };
    const instanceState = { activeInstance: null, grid: [], exitArmed: false, returnCoords: { x: AUBERGE_SUN_POS.x, y: AUBERGE_SUN_POS.y }, camera: { x: 0, y: 0, zoom: 1.8 }, hoverTile: null, clickTarget: null, player: { wx: 0, wy: 0, facing: -1, waypoints: [], isMoving: false, pendingAction: null } };
    let intHoverPlayer = false;
    let heldMoveTarget = null;

    function buildAubergeInteriorGrid(cols, rows) {
      const grid = [];
      for (let y=0;y<rows;y++){ const r=[]; for(let x=0;x<cols;x++){ const w=(x===0||y===0||x===cols-1||y===rows-1); r.push({ type:w?'void_wall':'wood', walkable:!w, isRug:(x>=4&&x<=6&&y>=4&&y<=6), prop:null }); } grid.push(r); }
      grid[5][1].prop='fireplace';grid[5][1].walkable=false; grid[3][6].prop='bar';grid[3][6].walkable=false; grid[3][7].prop='bar';grid[3][7].walkable=false; grid[3][8].prop='bar';grid[3][8].walkable=false;
      grid[2][7].prop='tavernier';grid[2][7].walkable=false; grid[2][9].prop='barrel';grid[2][9].walkable=false; grid[3][9].prop='barrel';grid[3][9].walkable=false;
      grid[4][3].prop='table';grid[4][3].walkable=false; grid[7][3].prop='table';grid[7][3].walkable=false; grid[7][6].prop='table';grid[7][6].walkable=false;
      grid[3][3].prop='stool'; grid[5][3].prop='stool'; grid[8][3].prop='stool'; grid[7][5].prop='stool'; grid[5][9].prop='exit_sun'; grid[5][9].walkable=true;
      return grid;
    }

    function updateZoneLvlBadge(biomeKey) {
      const el = document.getElementById('hud-zone-lvl-badge'); if (!el) return;
      const cfg = biomeKey ? MOB_GROUP_CONFIG[biomeKey] : null;
      el.textContent = cfg ? '(Niveau ' + cfg.conseille + '+)' : '';
      el.style.display = cfg ? 'inline-block' : 'none';
    }
    function enterInstance(instanceId, returnX, returnY) {
      const def = INTERIOR_INSTANCES[instanceId]; if (!def) return;
      instanceState.returnCoords = { x: returnX, y: returnY }; instanceState.activeInstance = def;
      instanceState.grid = def.buildGrid(def.cols, def.rows); instanceState.hoverTile = null; instanceState.clickTarget = null; instanceState.exitArmed = false;
      const pos = intTileToWorld(def.spawnPos.x, def.spawnPos.y), ip = instanceState.player;
      ip.wx = pos.x; ip.wy = pos.y; ip.facing = -1; ip.waypoints = []; ip.isMoving = false; ip.pendingAction = null;
      setScreenVisibility('INTERIOR'); document.getElementById('mm-biome-label').textContent = `${def.icon} ${def.name}`; updateZoneLvlBadge(null);
      resizeInteriorCanvas(); centerInteriorCamera(true); updateHudAll();
      addChatMessage(`☀️ Vous entrez dans l'${def.name}.`, '#9a3412'); showToast(`🍺 Bienvenue dans l'${def.name}`);
    }

    function exitInstanceToOverworld() {
      const def = instanceState.activeInstance, ret = instanceState.returnCoords;
      setScreenVisibility('OVERWORLD'); const pos = owTileToWorld(ret.x, ret.y);
      owPlayer.wx = pos.x; owPlayer.wy = pos.y; owPlayer.waypoints = []; owPlayer.isMoving = false; owPlayer.pendingPortal = null; owPlayer.pendingZaap = null;
      sunCooldown = true; instanceState.activeInstance = null; resizeOverworldCanvas(); centerCameraOnPlayer(true); saveGameState();
      if (lastBiomeId && BIOME_INFO[lastBiomeId]) document.getElementById('mm-biome-label').innerHTML = getZoneIconSVG(lastBiomeId) + ' ' + BIOME_INFO[lastBiomeId].label;
      updateZoneLvlBadge(lastBiomeId);
      if (def) { addChatMessage(`🚪 Vous sortez de l'${def.name}.`, '#0369a1'); showToast(`Retour sur Incarnam (${ret.x}, ${ret.y})`); }
    }

    function resizeInteriorCanvas() { intCanvas.width = intCanvas.clientWidth || 1280; intCanvas.height = intCanvas.clientHeight || 720; }
    function intTileToWorld(gx, gy) { return { x: (gx - gy)*(OW_TILE_W/2), y: (gx + gy)*(OW_TILE_H/2) }; }
    function intScreenToWorld(sx, sy) { return { wx: (sx - intCanvas.width/2)/instanceState.camera.zoom + instanceState.camera.x, wy: (sy - intCanvas.height/2)/instanceState.camera.zoom + instanceState.camera.y }; }
    function centerInteriorCamera(instant = false) {
      if (!instanceState.activeInstance) return; const ip = instanceState.player;
      if (instant) { instanceState.camera.x = ip.wx; instanceState.camera.y = ip.wy - 20; }
      else { instanceState.camera.x += (ip.wx - instanceState.camera.x)*0.12; instanceState.camera.y += ((ip.wy - 20) - instanceState.camera.y)*0.12; }
    }

    function findInteriorWaypoints(sWx, sWy, tWx, tWy) {
      const def = instanceState.activeInstance, grid = instanceState.grid;
      if (hasLineOfSight(sWx, sWy, tWx, tWy, def.cols, def.rows, grid)) return [{ wx: tWx, wy: tWy }];
      const sT = worldToTile(sWx, sWy, def.cols, def.rows), gT = worldToTile(tWx, tWy, def.cols, def.rows);
      if (!sT || !gT || !grid[gT.y][gT.x].walkable) return null;
      const queue = [[sT]], visited = new Set([`${sT.x},${sT.y}`]);
      while (queue.length > 0) {
        const path = queue.shift(), curr = path[path.length - 1];
        if (curr.x === gT.x && curr.y === gT.y) { const wps = path.slice(1).map(t => { const p = intTileToWorld(t.x, t.y); return { wx: p.x, wy: p.y }; }); if (wps.length > 0) wps[wps.length-1] = { wx: tWx, wy: tWy }; else wps.push({ wx: tWx, wy: tWy }); return wps; }
        for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
          const nx = curr.x + dx, ny = curr.y + dy, k = `${nx},${ny}`;
          if (nx<0||nx>=def.cols||ny<0||ny>=def.rows||!grid[ny][nx].walkable||visited.has(k)) continue;
          if (dx!==0 && dy!==0 && (!grid[curr.y][nx].walkable || !grid[ny][curr.x].walkable)) continue;
          visited.add(k); queue.push([...path, { x: nx, y: ny }]);
        }
      }
      return null;
    }

    intCanvas.addEventListener('wheel', e => e.preventDefault(), { passive: false });
    intCanvas.addEventListener('mousedown', e => {
      if (currentScene !== 'INTERIOR' || e.button !== 0 || document.querySelector('.modal-overlay.open')) return;
      heldMoveTarget = null;
      if (isHudDockBlockingPoint(e.clientX, e.clientY)) return;
      if (anyDockPanelOpen()) { closeAllHudModals(); return; }
      const rect = intCanvas.getBoundingClientRect(), { wx, wy } = intScreenToWorld(e.clientX - rect.left, e.clientY - rect.top);
      const def = instanceState.activeInstance, tile = worldToTile(wx, wy, def.cols, def.rows); if (!tile) return;
      const cell = instanceState.grid[tile.y][tile.x], ip = instanceState.player;
      if (cell.prop === 'tavernier') {
        const tPos = intTileToWorld(tile.x, tile.y);
        if (Math.hypot(ip.wx - tPos.x, ip.wy - tPos.y) < 60) { openHudModal('panel-marchand'); return; }
        let best = null, bd = 1e9;
        for (const [ddx, ddy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          const nx = tile.x + ddx, ny = tile.y + ddy;
          if (nx < 0 || ny < 0 || nx >= def.cols || ny >= def.rows || !instanceState.grid[ny][nx].walkable) continue;
          const p2 = intTileToWorld(nx, ny), dd = Math.hypot(ip.wx - p2.x, ip.wy - p2.y);
          if (dd < bd) { bd = dd; best = p2; }
        }
        if (best) { const wps = findInteriorWaypoints(ip.wx, ip.wy, best.x, best.y); if (wps) { ip.waypoints = wps; ip.pendingAction = 'MARCHAND'; instanceState.clickTarget = { wx: best.x, wy: best.y, alpha: 1 }; if (wps.length) { notifyPodsMovementAttempt(); heldMoveTarget = { scene: 'INTERIOR', x: tile.x, y: tile.y }; } } }
        return;
      }
      if (tile.x === def.exitPos.x && tile.y === def.exitPos.y) {
        const sunPos = intTileToWorld(def.exitPos.x, def.exitPos.y);
        if (Math.hypot(ip.wx - sunPos.x, ip.wy - sunPos.y) < 20) { exitInstanceToOverworld(); return; }
        const wps = findInteriorWaypoints(ip.wx, ip.wy, sunPos.x, sunPos.y);
        if (wps) { ip.waypoints = wps; ip.pendingAction = 'EXIT'; instanceState.clickTarget = { wx: sunPos.x, wy: sunPos.y, alpha: 1 }; if (wps.length) { notifyPodsMovementAttempt(); heldMoveTarget = { scene: 'INTERIOR', x: tile.x, y: tile.y }; } }
        return;
      }
      if (!isWorldPosWalkable(wx, wy, def.cols, def.rows, instanceState.grid)) return;
      ip.pendingAction = null; const wps = findInteriorWaypoints(ip.wx, ip.wy, wx, wy);
      if (wps) { ip.waypoints = wps; instanceState.clickTarget = { wx, wy, alpha: 1 }; if (wps.length) { notifyPodsMovementAttempt(); heldMoveTarget = { scene: 'INTERIOR', x: tile.x, y: tile.y }; } }
    });
    intCanvas.addEventListener('mousemove', e => {
      if (currentScene !== 'INTERIOR') return;
      if (anyDockPanelOpen() || isHudDockBlockingPoint(e.clientX, e.clientY)) {
        instanceState.hoverTile = null; intHoverPlayer = false; intCanvas.style.cursor = 'default';
        return;
      }
      const rect = intCanvas.getBoundingClientRect(), { wx, wy } = intScreenToWorld(e.clientX - rect.left, e.clientY - rect.top);
      const def = instanceState.activeInstance; instanceState.hoverTile = worldToTile(wx, wy, def.cols, def.rows);
      intHoverPlayer = Math.hypot(wx - instanceState.player.wx, wy - instanceState.player.wy) < 25;
      if ((e.buttons & 1) && heldMoveTarget && heldMoveTarget.scene === 'INTERIOR' && instanceState.hoverTile && (instanceState.hoverTile.x !== heldMoveTarget.x || instanceState.hoverTile.y !== heldMoveTarget.y)) {
        const target = intTileToWorld(instanceState.hoverTile.x, instanceState.hoverTile.y);
        if (isWorldPosWalkable(target.x, target.y, def.cols, def.rows, instanceState.grid)) {
          const wps = findInteriorWaypoints(instanceState.player.wx, instanceState.player.wy, target.x, target.y);
          if (wps) { instanceState.player.pendingAction = null; instanceState.player.waypoints = wps; instanceState.clickTarget = { wx: target.x, wy: target.y, alpha: 1 }; heldMoveTarget = { scene: 'INTERIOR', x: instanceState.hoverTile.x, y: instanceState.hoverTile.y }; }
        }
      }
      intCanvas.style.cursor = (instanceState.hoverTile && (instanceState.grid[instanceState.hoverTile.y][instanceState.hoverTile.x].walkable || instanceState.grid[instanceState.hoverTile.y][instanceState.hoverTile.x].prop === 'tavernier')) ? 'pointer' : 'default';
    });
    intCanvas.addEventListener('mouseleave', () => { intHoverPlayer = false; instanceState.hoverTile = null; });

    function updateInteriorPlayer() {
      const ip = instanceState.player, def = instanceState.activeInstance; if (document.querySelector('.modal-overlay.open')) return;
      const walkSpd = WALK_SPEED_PX * getPodsSpeedFactor();
      if (walkSpd <= 0) return;
      let kx = 0, ky = 0;
      if (keysDown['ArrowUp']||keysDown['z']||keysDown['Z']||keysDown['w']||keysDown['W']) ky -= 1;
      if (keysDown['ArrowDown']||keysDown['s']||keysDown['S']) ky += 1;
      if (keysDown['ArrowLeft']||keysDown['q']||keysDown['Q']||keysDown['a']||keysDown['A']) kx -= 1;
      if (keysDown['ArrowRight']||keysDown['d']||keysDown['D']) kx += 1;
      ip.isMoving = false;
      if (kx !== 0 || ky !== 0) {
        ip.waypoints = []; ip.pendingAction = null;
        const len = Math.hypot(kx, ky), vx = (kx/len)*walkSpd, vy = (ky/len)*walkSpd;
        if (Math.abs(vx)>0.1) ip.facing = vx>0?1:-1;
        ip.isMoving = moveAndSlideEntity(ip, vx, vy, def.cols, def.rows, instanceState.grid);
      } else if (ip.waypoints.length > 0) {
        const t = ip.waypoints[0], dx = t.wx - ip.wx, dy = t.wy - ip.wy, dist = Math.hypot(dx, dy);
        if (Math.abs(dx)>0.2) ip.facing = dx>0?1:-1;
        if (dist <= walkSpd) { if (isWorldPosWalkable(t.wx, t.wy, def.cols, def.rows, instanceState.grid)) { ip.wx = t.wx; ip.wy = t.wy; } ip.waypoints.shift(); if (ip.waypoints.length === 0 && ip.pendingAction === 'EXIT') { exitInstanceToOverworld(); return; } if (ip.waypoints.length === 0 && ip.pendingAction === 'MARCHAND') { ip.pendingAction = null; openHudModal('panel-marchand'); } }
        else { const m = moveAndSlideEntity(ip, (dx/dist)*walkSpd, (dy/dist)*walkSpd, def.cols, def.rows, instanceState.grid); ip.isMoving = m; if (!m) ip.waypoints = []; }
      }
      const sunPos = intTileToWorld(def.exitPos.x, def.exitPos.y), dSun = Math.hypot(ip.wx - sunPos.x, ip.wy - sunPos.y);
      if (dSun > 30) instanceState.exitArmed = true;
      if (dSun < 16 && instanceState.exitArmed) { exitInstanceToOverworld(); return; }
      centerInteriorCamera(false);
      const curT = worldToTile(ip.wx, ip.wy, def.cols, def.rows);
      if (curT) document.getElementById('hud-coords-badge').textContent = `(${curT.x}, ${curT.y})`;
    }

    function drawInteriorScene() {
      updateInteriorPlayer(); if (currentScene !== 'INTERIOR') return;
      const w = intCanvas.width, h = intCanvas.height, bg = intCtx.createRadialGradient(w/2,h/2,80,w/2,h/2,w*0.65);
      bg.addColorStop(0,'#302016'); bg.addColorStop(1,'#120b07'); intCtx.fillStyle=bg; intCtx.fillRect(0,0,w,h);
      const def = instanceState.activeInstance, grid = instanceState.grid, ip = instanceState.player;
      intCtx.save(); intCtx.translate(w/2,h/2); intCtx.scale(instanceState.camera.zoom, instanceState.camera.zoom); intCtx.translate(-instanceState.camera.x, -instanceState.camera.y);
      drawInteriorWalls(intCtx, def.cols, def.rows);
      const drawables = [];
      for (let y=1; y<def.rows-1; y++) for (let x=1; x<def.cols-1; x++) {
        const cell = grid[y][x], { x: wx, y: wy } = intTileToWorld(x, y);
        drawSeamlessDiamond(intCtx, wx, wy, cell.isRug ? '#a82020' : '#854d0e');
        if (cell.prop === 'exit_sun') { drawSunTrigger(intCtx, wx, wy); intCtx.save(); intCtx.font='bold 10px Segoe UI'; intCtx.textAlign='center'; intCtx.fillStyle='#fef08a'; intCtx.fillText('☀️ Sortir', wx, wy-16); intCtx.restore(); }
        else if (cell.prop === 'stool') drawInteriorStool(intCtx, wx, wy);
        else if (cell.prop === 'fireplace') drawables.push({ depth: x+y, y, draw: () => drawInteriorFireplace(intCtx, wx, wy) });
        else if (cell.prop === 'table') drawables.push({ depth: x+y, y, draw: () => drawInteriorTable(intCtx, wx, wy) });
        else if (cell.prop === 'barrel') drawables.push({ depth: x+y, y, draw: () => drawInteriorBarrel(intCtx, wx, wy) });
        else if (cell.prop === 'bar') drawables.push({ depth: x+y, y, draw: () => drawInteriorBarCounter(intCtx, wx, wy) });
        else if (cell.prop === 'tavernier') drawables.push({ depth: x+y, y, draw: () => drawTavernierNPC(intCtx, wx, wy) });
      }
      if (instanceState.clickTarget && instanceState.clickTarget.alpha > 0) { const ct = instanceState.clickTarget; intCtx.strokeStyle=`rgba(250,204,21,${ct.alpha})`; intCtx.lineWidth=2; intCtx.beginPath(); intCtx.ellipse(ct.wx,ct.wy,13*(1.3-ct.alpha*0.3),6.5*(1.3-ct.alpha*0.3),0,0,Math.PI*2); intCtx.stroke(); ct.alpha=Math.max(0,ct.alpha-0.025); }
      const pf = worldToFloatTile(ip.wx, ip.wy);
      drawables.push({ depth: pf.x+pf.y+0.05, y: pf.y, draw: () => drawGenericPlayer(intCtx, ip.wx, ip.wy, ip.facing, ip.isMoving, player.tunicColor, player.capeColor) });
      drawables.sort((a,b) => a.depth-b.depth || a.y-b.y); drawables.forEach(d => d.draw());
      if (intHoverPlayer) drawCanvasHoverLabel(intCtx, ip.wx, ip.wy, `${player.name} (Niv. ${player.level})`);
      intCtx.restore();
    }

    function drawInteriorWalls(c, cols, rows) {
      const wH=68, tC=intTileToWorld(1,1), lC=intTileToWorld(1,rows-2), rC=intTileToWorld(cols-2,1);
      const pT={x:tC.x,y:tC.y-OW_TILE_H/2}, pL={x:lC.x-OW_TILE_W/2,y:lC.y}, pR={x:rC.x+OW_TILE_W/2,y:rC.y};
      c.fillStyle='#e7d5b8'; c.beginPath(); c.moveTo(pL.x,pL.y); c.lineTo(pT.x,pT.y); c.lineTo(pT.x,pT.y-wH); c.lineTo(pL.x,pL.y-wH); c.closePath(); c.fill(); c.strokeStyle='#451a03'; c.lineWidth=2; c.stroke();
      c.fillStyle='#d6c19c'; c.beginPath(); c.moveTo(pT.x,pT.y); c.lineTo(pR.x,pR.y); c.lineTo(pR.x,pR.y-wH); c.lineTo(pT.x,pT.y-wH); c.closePath(); c.fill(); c.stroke();
      c.fillStyle='#78350f'; c.beginPath(); c.moveTo(pL.x,pL.y); c.lineTo(pT.x,pT.y); c.lineTo(pT.x,pT.y-16); c.lineTo(pL.x,pL.y-16); c.closePath(); c.fill(); c.stroke();
      c.fillStyle='#5c2d0c'; c.beginPath(); c.moveTo(pT.x,pT.y); c.lineTo(pR.x,pR.y); c.lineTo(pR.x,pR.y-16); c.lineTo(pT.x,pT.y-16); c.closePath(); c.fill(); c.stroke();
      for (const fx of [3,7]) { const wP=intTileToWorld(fx,1), wx=wP.x+8, wy=wP.y-34; c.fillStyle='#bae6fd'; c.fillRect(wx-10,wy-16,20,22); c.strokeStyle='#451a03'; c.lineWidth=2; c.strokeRect(wx-10,wy-16,20,22); }
    }
    function drawInteriorFireplace(c, cx, cy) { c.fillStyle='#475569'; c.fillRect(cx-16,cy-52,32,54); c.fillStyle='#1e293b'; c.beginPath(); c.arc(cx,cy-12,11,Math.PI,0); c.lineTo(cx+11,cy+2); c.lineTo(cx-11,cy+2); c.closePath(); c.fill(); c.fillStyle='#f97316'; c.beginPath(); c.ellipse(cx,cy-6,8,11,0,0,Math.PI*2); c.fill(); c.fillStyle='#fde047'; c.beginPath(); c.ellipse(cx,cy-4,4,6,0,0,Math.PI*2); c.fill(); }
    function drawInteriorBarCounter(c, cx, cy) { const hw=OW_TILE_W*0.45, hh=OW_TILE_H*0.45, h=22; c.fillStyle='#78350f'; c.beginPath(); c.moveTo(cx-hw,cy); c.lineTo(cx,cy+hh); c.lineTo(cx,cy+hh-h); c.lineTo(cx-hw,cy-h); c.closePath(); c.fill(); c.fillStyle='#5c2d0c'; c.beginPath(); c.moveTo(cx+hw,cy); c.lineTo(cx,cy+hh); c.lineTo(cx,cy+hh-h); c.lineTo(cx+hw,cy-h); c.closePath(); c.fill(); c.fillStyle='#b45309'; c.beginPath(); c.moveTo(cx,cy-hh-h); c.lineTo(cx+hw,cy-h); c.lineTo(cx,cy+hh-h); c.lineTo(cx-hw,cy-h); c.closePath(); c.fill(); }
    function drawInteriorBarrel(c, cx, cy) { c.fillStyle='rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(cx,cy+2,12,6,0,0,Math.PI*2); c.fill(); c.fillStyle='#92400e'; c.beginPath(); c.ellipse(cx,cy-10,11,14,0,0,Math.PI*2); c.fill(); }
    function drawInteriorTable(c, cx, cy) { c.fillStyle='rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(cx,cy+2,20,10,0,0,Math.PI*2); c.fill(); c.fillStyle='#451a03'; c.fillRect(cx-12,cy-14,4,15); c.fillRect(cx+8,cy-14,4,15); c.fillStyle='#b45309'; c.beginPath(); c.moveTo(cx,cy-26); c.lineTo(cx+22,cy-15); c.lineTo(cx,cy-4); c.lineTo(cx-22,cy-15); c.closePath(); c.fill(); }
    function drawInteriorStool(c, cx, cy) { c.fillStyle='#78350f'; c.fillRect(cx-4,cy-6,2,7); c.fillRect(cx+2,cy-6,2,7); c.fillStyle='#b45309'; c.beginPath(); c.ellipse(cx,cy-7,7,3.5,0,0,Math.PI*2); c.fill(); }
    function drawTavernierNPC(c, cx, cy) { const b=Math.sin(animTime*1.5)*1.5; c.save(); c.translate(cx,cy-14+b); c.fillStyle='#78350f'; c.beginPath(); c.roundRect(-10,-14,20,26,5); c.fill(); c.fillStyle='#f8fafc'; c.fillRect(-7,-8,14,18); c.fillStyle='#fde68a'; c.beginPath(); c.arc(0,-23,10,0,Math.PI*2); c.fill(); c.fillStyle='#0f172a'; c.fillRect(-4,-24,2.5,3); c.fillRect(2,-24,2.5,3); c.restore(); c.save(); c.font='bold 10px Segoe UI'; c.textAlign='center'; c.fillStyle='#fde047'; c.fillText('🍺 Tavernier', cx, cy-50); c.restore(); }

    // =========================================================================
    // 4. LOGIQUE OVERWORLD & MINIMAP
    // =========================================================================
    const owPlayer = { wx: 0, wy: 0, facing: 1, waypoints: [], isMoving: false, pendingZaap: null, pendingPortal: null, pendingMob: null };
    const overworldMobs = [];
    let activeMob = null;
    const MOB_GROUP_COUNT = 26, MOB_MAX_MEMBERS = 8, MOB_RESPAWN_MS = 45000, MOB_WANDER_SPEED = 0.5, MOB_CHASE_SPEED = 0.95, MOB_AGGRO_DIST = 110, MOB_CONTACT_DIST = 16, MOB_LEASH_DIST = 560;
    const MOB_GROUP_CONFIG = {
      prairie:   { min: 1, max: 8, conseille: 1, levelSpread: 1, species: ['bouftou', 'bouftou', 'boufton_blanc', 'boufton_noir', 'piou_rouge', 'piou_bleu', 'piou_rose'], rare: 'chef_guerre_bouftou' },
      champs:    { min: 1, max: 8, conseille: 3, levelSpread: 1, species: ['tofu', 'tofu', 'rose_demoniaque', 'tournesol', 'pissenlit', 'piou_jaune', 'piou_turquoise'], rare: 'champ_champ' },
      foret:     { min: 1, max: 8, conseille: 4, levelSpread: 2, species: ['arakne', 'arakne', 'moskito', 'sanglier', 'larve', 'larve_bleue', 'larve_orange'], rare: null },
      lac:       { min: 1, max: 8, conseille: 6, levelSpread: 1, species: ['crabe', 'crabe', 'piou_rouge', 'piou_bleu', 'piou_turquoise', 'piou_rose', 'piou_jaune'], rare: null },
      cimetiere: { min: 1, max: 5, conseille: 8, levelSpread: 2, species: ['chafer'], rare: null }
    };
    function placeMobAt(m, x, y) { const p = owTileToWorld(x, y); m.wx = p.x; m.wy = p.y; m.gx = x; m.gy = y; m.homeX = x; m.homeY = y; m.alive = true; m.target = null; m.moving = false; m.waitTimer = 1000 + Math.random() * 2500; m.facing = Math.random() < 0.5 ? 1 : -1; }
    function randomGroupSize(cfg) {
      const r = Math.random();
      let t;
      if (r < 0.36) t = 0;
      else if (r < 0.66) t = 1;
      else if (r < 0.90) t = 2;
      else t = 3 + Math.floor(Math.pow(Math.random(), 1.5) * (cfg.max - cfg.min - 2));
      return Math.max(cfg.min, Math.min(cfg.max, cfg.min + t));
    }
    function assignGroupMembers(g, biome) {
      const cfg = MOB_GROUP_CONFIG[biome] || MOB_GROUP_CONFIG.prairie;
      const count = randomGroupSize(cfg);
      g.members = [];
      g.zoneLvl = cfg.conseille;
      for (let i = 0; i < count; i++) {
        let st;
        if (cfg.rare && Math.random() < 0.08) st = cfg.rare;
        else st = cfg.species[Math.floor(Math.random() * cfg.species.length)];
        const T = MOB_TYPES[st];
        const lvl = Math.max(1, cfg.conseille + (T.rare ? 2 : 0) + Math.floor(Math.random() * (cfg.levelSpread + 1)) - Math.floor(cfg.levelSpread / 2));
        g.members.push({ type: st, level: lvl });
      }
      g.members.sort((a, b) => b.level - a.level);
      g.type = g.members[0].type; g.count = count;
      updateGroupRewards(g);
    }
    function relocateMob(m) {
      for (let i = 0; i < 900; i++) {
        const x = 2 + Math.floor(tileHash(i * 13.7 + m.seedA, m.seedB) * (OW_COLS - 4));
        const y = 2 + Math.floor(tileHash(m.seedA, i * 7.3 + m.seedB) * (OW_ROWS - 4));
        const t = worldMap[y] && worldMap[y][x];
        if (t && t.walkable && !t.prop && MOB_GROUP_CONFIG[t.biome]) { placeMobAt(m, x, y); assignGroupMembers(m, t.biome); return; }
      }
      m.alive = true; m.target = null; m.moving = false;
    }
    function spawnOverworldMobs() {
      if (overworldMobs.length > 0) return;
      let guard = 0;
      while (overworldMobs.length < MOB_GROUP_COUNT && guard++ < 40000) {
        const x = 2 + Math.floor(tileHash(guard * 7.13, 3.77) * (OW_COLS - 4));
        const y = 2 + Math.floor(tileHash(5.19, guard * 3.31) * (OW_ROWS - 4));
        const t = worldMap[y] && worldMap[y][x];
        if (!t || t.biome === 'void') continue;
        let biomeKey = (t.walkable && !t.prop && MOB_GROUP_CONFIG[t.biome]) ? t.biome : null, sx = x, sy = y;
        if (!biomeKey && t.biome === 'lac') {
          for (let r = 1; r <= 3 && !biomeKey; r++) for (let dy = -r; dy <= r && !biomeKey; dy++) for (let dx = -r; dx <= r && !biomeKey; dx++) {
            const n = worldMap[y + dy] && worldMap[y + dy][x + dx];
            if (n && n.walkable && !n.prop && MOB_GROUP_CONFIG[n.biome]) { biomeKey = 'lac'; sx = x + dx; sy = y + dy; }
          }
        }
        if (!biomeKey) continue;
        const g = { type: 'tofu', seedA: sx + guard * 0.37, seedB: sy + guard * 0.11, wx: 0, wy: 0, gx: sx, gy: sy, homeX: sx, homeY: sy, facing: 1, moving: false, target: null, waitTimer: 0, alive: true, respawnAt: 0 };
        assignGroupMembers(g, biomeKey);
        placeMobAt(g, sx, sy);
        overworldMobs.push(g);
      }
    }
    function followerOffset(i) {
      const offs = [[0, 0], [26, 14], [-26, 14], [26, -14], [-26, -14], [0, 26], [46, 2], [-46, 2]];
      return offs[i] || [0, 0];
    }
    function mobNearPoint(wx, wy, radius = 34) {
      for (const m of overworldMobs) {
        if (!m.alive) continue;
        const n = (m.members && m.members.length) || 1;
        for (let i = 0; i < n; i++) {
          const off = followerOffset(i);
          if (Math.hypot(wx - (m.wx + off[0]), wy - (m.wy + off[1])) <= radius) return m;
        }
      }
      return null;
    }
    function getInitiative() { return 60 + player.level * 2 + (player.equipBonus.initiative || 0); }
    function getMobMemberDef(type, level) {
      const T = MOB_TYPES[type], mul = 1 + 0.15 * (level - 1);
      return { name: `${T.name} Niv.${level}`, type, level, hp: Math.round(T.hp * mul), pa: T.pa, pm: T.pm, dmg: Math.round(T.dmg * mul), tacle: T.tacle, fuite: T.fuite, init: T.init || 40, xp: Math.round(T.xp * mul), kamas: Math.round(T.kamas * mul), elemRes: getMobElemRes(type) };
    }
    function updateGroupRewards(g) {
      g.totalLevel = g.members.reduce((s, m) => s + m.level, 0);
      const bonus = 1 + 0.1 * (g.members.length - 1);
      g.xpGain = Math.round(g.members.reduce((s, m) => s + getMobMemberDef(m.type, m.level).xp, 0) * bonus);
      g.kamasGain = Math.round(g.members.reduce((s, m) => s + getMobMemberDef(m.type, m.level).kamas, 0) * bonus);
    }
    function groupIsAggressive(g) { return g.totalLevel >= player.level && g.members.some(m => { const d = MOB_TYPES[m.type]; return d && d.aggro; }); }
    function groupSpeciesLabel(g) { const c = {}; g.members.forEach(m => { c[m.type] = (c[m.type] || 0) + 1; }); return Object.entries(c).map(([t, n]) => `${n}x ${MOB_TYPES[t].name}`).join(' · '); }
    function groupLevelLabel(g) { return `${g.totalLevel} (${g.members.map(m => m.level).join(', ')})`; }
    function rollMobDrop(type) {
      const out = [];
      (MOB_DROPS[type] || []).forEach(d => {
        if (Math.random() >= d.chance) return;
        const qty = d.minQty === d.maxQty ? d.minQty : d.minQty + Math.floor(Math.random() * (d.maxQty - d.minQty + 1));
        const item = { id: d.id, name: d.name, icon: d.icon, cat: d.cat || 'resource', qty, desc: d.desc };
        if (d.hpRestore) item.hpRestore = d.hpRestore;
        if (d.lvl) item.lvl = d.lvl;
        if (d.slotType) item.slotType = d.slotType;
        if (d.set) item.set = d.set;
        if (d.stats) item.stats = JSON.parse(JSON.stringify(d.stats));
        out.push(item);
      });
      return out;
    }
    function startMobCombat(mob) {
      if (!mob || !mob.alive || combatState) return;
      owPlayer.waypoints = []; owPlayer.pendingZaap = null; owPlayer.pendingPortal = null; owPlayer.pendingMob = null;
      activeMob = mob; returnSceneFromCombat = 'OVERWORLD';
      closeAllHudModals(); closeMobContextMenu(); closeZaapContextMenu(); setScreenVisibility('COMBAT'); resizeCombatCanvas(); initCombatScene(); resetCombatCamera();
    }
    let contextMob = null, contextZaap = null;
    const COMBAT_TURN_MS = 30000;
    function groupStars(g) {
      let s = g.members.length <= 2 ? 1 : g.members.length <= 4 ? 2 : g.members.length <= 6 ? 3 : 4;
      if (g.members.some(m => MOB_TYPES[m.type] && MOB_TYPES[m.type].rare)) s += 1;
      if (g.zoneLvl && g.totalLevel >= g.zoneLvl * 2.5) s += 1;
      return Math.max(1, Math.min(5, s));
    }
    function owGroupScreenPos(wx, wy) {
      const rect = owCanvas.getBoundingClientRect(), scale = rect.width / owCanvas.width;
      const sx = (wx - owCamera.x) * owCamera.zoom + owCanvas.width / 2, sy = (wy - owCamera.y) * owCamera.zoom + owCanvas.height / 2;
      return { x: rect.left + sx * scale, y: rect.top + sy * scale, scale };
    }
    function openMobContextMenu(mob, cx, cy) {
      if (!mob || !mob.alive || combatState) return;
      contextMob = mob;
      updateGroupRewards(mob);
      const menu = document.getElementById('mob-context-menu'); if (!menu) return;
      menu.innerHTML = '<div class="mcm-title">' + (mob.members.length > 1 ? 'Monstres' : 'Monstre') + '</div>'
        + '<button class="mcm-btn attack" onclick="orderAttackMob(contextMob);">\u2694\ufe0f Attaquer</button>'
        + '<button class="mcm-btn inspect" onclick="closeMobContextMenu(); openHudModal(\'mob-inspect-modal\');">\ud83d\udd0d Examiner</button>';
      const p = owGroupScreenPos(mob.wx, mob.wy);
      menu.style.visibility = 'hidden'; menu.style.display = 'block';
      const mw = menu.offsetWidth, mh = menu.offsetHeight;
      let px = p.x - mw / 2, py = p.y + 26 * p.scale;
      px = Math.max(10, Math.min(window.innerWidth - mw - 10, px));
      if (py + mh > window.innerHeight - 10) py = p.y - 44 * p.scale - mh;
      menu.style.left = Math.max(10, px) + 'px';
      menu.style.top = Math.max(10, py) + 'px';
      menu.style.visibility = 'visible';
    }
    function updateMobHoverTip() {
      const tip = document.getElementById('mob-hover-tip'); if (!tip) return;
      if (currentScene !== 'OVERWORLD' || !owHoverMob || !owHoverMob.alive || combatState || document.querySelector('.modal-overlay.open')) { tip.style.display = 'none'; return; }
      const m = owHoverMob, stars = groupStars(m);
      let starsHtml = '';
      for (let i = 0; i < 5; i++) starsHtml += '<span class="' + (i < stars ? 'mht-star' : 'mht-star-off') + '">\u2605</span>';
      const maxHp = m.members.reduce((total, member) => total + getMobMemberDef(member.type, member.level).hp, 0);
      const name = m.members.map(member => MOB_TYPES[member.type].name).join(', ');
      tip.innerHTML = '<div class="mht-name">' + escapeHtml(name) + '</div>'
        + '<div class="mht-health">PV : ' + maxHp + ' / ' + maxHp + '</div>'
        + '<div class="mht-health-track"><span style="width:100%"></span></div>'
        + '<div>Niveau ' + m.totalLevel + '</div>'
        + '<div class="mht-stars">' + starsHtml + '</div>'
        + '<div class="mht-xp">XP : ~' + m.xpGain + '</div>'
        + '<div class="mht-members">' + m.members.map(mb => (MOB_TYPES[mb.type].rare ? '<span class="mht-rare">' + MOB_TYPES[mb.type].name + '</span>' : MOB_TYPES[mb.type].name) + ' (Niv. ' + mb.level + ')').join('<br>') + '</div>';
      const p = owGroupScreenPos(m.wx, m.wy);
      tip.style.display = 'block';
      const tw = tip.offsetWidth, th = tip.offsetHeight;
      const tx = Math.max(8, Math.min(window.innerWidth - tw - 8, p.x - tw / 2));
      const ty = Math.max(8, Math.min(window.innerHeight - th - 8, p.y - 34 * p.scale - th));
      tip.style.left = tx + 'px';
      tip.style.top = ty + 'px';
    }
    function closeMobContextMenu() { const m = document.getElementById('mob-context-menu'); if (m) m.style.display = 'none'; }
    function openZaapContextMenu(z) {
      if (!z || combatState) return;
      contextZaap = z;
      const menu = document.getElementById('zaap-context-menu'); if (!menu) return;
      menu.innerHTML = '<div class="mcm-title">\ud83c\udf00 Zaap</div>'
        + '<div class="zcm-question">Voulez-vous utiliser ce zaap ?</div>'
        + '<button class="mcm-btn" onclick="confirmUseZaap(contextZaap);">\ud83c\udf00 Utiliser</button>'
        + '<button class="mcm-btn" onclick="closeZaapContextMenu();">Annuler</button>';
      const wp = owTileToWorld(z.x, z.y), p = owGroupScreenPos(wp.x, wp.y);
      menu.style.visibility = 'hidden'; menu.style.display = 'block';
      const mw = menu.offsetWidth, mh = menu.offsetHeight;
      let px = p.x - mw / 2, py = p.y + 26 * p.scale;
      px = Math.max(10, Math.min(window.innerWidth - mw - 10, px));
      if (py + mh > window.innerHeight - 10) py = p.y - 44 * p.scale - mh;
      menu.style.left = Math.max(10, px) + 'px';
      menu.style.top = Math.max(10, py) + 'px';
      menu.style.visibility = 'visible';
    }
    function closeZaapContextMenu() { const m = document.getElementById('zaap-context-menu'); if (m) m.style.display = 'none'; }
    function confirmUseZaap(z) {
      closeZaapContextMenu();
      if (!z || combatState) return;
      const zPos = owTileToWorld(z.standX, z.standY);
      if (Math.hypot(owPlayer.wx - zPos.x, owPlayer.wy - zPos.y) < 44) { owPlayer.waypoints = []; owPlayer.pendingZaap = null; owPlayer.pendingPortal = null; owPlayer.pendingMob = null; interactWithZaap(z); return; }
      const wps = findOverworldWaypoints(owPlayer.wx, owPlayer.wy, zPos.x, zPos.y);
      owPlayer.pendingPortal = null; owPlayer.pendingMob = null;
      if (wps) { owPlayer.waypoints = wps; owPlayer.pendingZaap = z; owClickTarget = { wx: zPos.x, wy: zPos.y, alpha: 1 }; if (wps.length) notifyPodsMovementAttempt(); }
      else interactWithZaap(z);
    }
    function orderAttackMob(mob) {
      closeMobContextMenu();
      if (!mob || !mob.alive || combatState) return;
      const wps = findOverworldWaypoints(owPlayer.wx, owPlayer.wy, mob.wx, mob.wy);
      owPlayer.pendingZaap = null; owPlayer.pendingPortal = null;
      if (wps) { owPlayer.waypoints = wps; owPlayer.pendingMob = mob; owClickTarget = { wx: mob.wx, wy: mob.wy, alpha: 1 }; if (wps.length) notifyPodsMovementAttempt(); }
      else startMobCombat(mob);
    }
    function renderMobInspect() {
      if (!contextMob) return;
      const m = contextMob;
      updateGroupRewards(m);
      const title = document.getElementById('mob-inspect-title');
      if (title) title.textContent = '🔍 Groupe de monstres (niveau ' + m.totalLevel + ')';
      const bySpecies = {};
      m.members.forEach(mb => { if (!bySpecies[mb.type]) bySpecies[mb.type] = { count: 0, levels: [] }; bySpecies[mb.type].count++; bySpecies[mb.type].levels.push(mb.level); });
      let html = '<div class="mi-summary"><span>⭐ XP totale estimée : <b>' + m.xpGain + '</b></span><span>💰 Kamas estimés : <b>' + m.kamasGain + '</b></span></div>';
      html += '<div class="mi-species-list">';
      Object.entries(bySpecies).forEach(([t, info]) => {
        const drops = (MOB_DROPS[t] || []).map(d => {
          const qty = d.minQty !== d.maxQty ? ' (x' + d.minQty + '-' + d.maxQty + ')' : '';
          return '<div class="mi-drop"><span>' + d.icon + ' ' + d.name + '</span><b>' + Math.round(d.chance * 100) + '%' + qty + '</b></div>';
        }).join('');
        const er = MOB_TYPES[t] ? getMobElemRes(t) : null;
        html += '<div class="mi-species"><div class="mi-species-title">' + (MOB_TYPES[t] ? MOB_TYPES[t].icon + ' ' + MOB_TYPES[t].name : t) + ' ×' + info.count + ' <em>(Niv. ' + info.levels.join(', ') + ')</em></div>' + (er ? '<div class="mi-res">Résistance ' + er.strong + ' : +25 % · Faiblesse ' + er.weak + ' : -25 %</div>' : '') + (drops || '<div class="mi-drop">Aucun butin répertorié</div>') + '</div>';
      });
      html += '</div>';
      const body = document.getElementById('mob-inspect-body');
      if (body) body.innerHTML = html;
    }
    function combatMainAction() {
      if (!combatState || combatState.activeMove || combatState.combatEnded) return;
      if (combatState.phase === 'PLACEMENT') validatePlacement(); else endPlayerTurn();
    }
    function confirmAbandonCombat() {
      if (!combatState || combatState.combatEnded) return;
      openHudModal('abandon-confirm-modal');
    }
    function beginTurnTimer() { combatState.timerEnd = Date.now() + COMBAT_TURN_MS; }
    function setCombatTimerRing(frac) {
      const f = document.getElementById('profile-xp-frame');
      if (!f) return;
      const pct = Math.round(Math.max(0, Math.min(1, frac)) * 100);
      f.style.setProperty('--xp-progress', pct + '%');
    }
    function showTurnNotice(name) {
      const t = document.getElementById('combat-turn-notice-text');
      if (t) t.textContent = '🔔 Début du tour de ' + name;
      const box = document.getElementById('combat-turn-notice');
      if (box) box.style.display = 'block';
    }
    function tickCombatTimer() {
      if (!combatState || combatState.combatEnded) return;
      const line = document.getElementById('combat-countdown');
      const countable = combatState.phase === 'PLACEMENT' || (combatState.phase === 'FIGHT' && combatState.turn === 'PLAYER');
      if (!countable || !combatState.timerEnd) { if (line) line.textContent = ''; setCombatTimerRing(0); return; }
      setCombatTimerRing(1 - (combatState.timerEnd - Date.now()) / COMBAT_TURN_MS);
      const rem = Math.max(0, Math.ceil((combatState.timerEnd - Date.now()) / 1000));
      if (line) line.textContent = rem + 's';
      if (rem <= 0) {
        combatState.timerEnd = null;
        if (line) line.textContent = '';
        if (combatState.phase === 'PLACEMENT') { addCombatLog('⏰ Temps écoulé : le combat démarre automatiquement.', '#fbbf24'); validatePlacement(); }
        else if (combatState.turn === 'PLAYER') { addCombatLog('⏰ Temps écoulé : tour passé.', '#fbbf24'); endPlayerTurn(); }
      }
    }
    function updateOverworldMobs() {
      if (!worldMap.length) return;
      const now = performance.now(), modalOpen = document.querySelector('.modal-overlay.open');
      for (const m of overworldMobs) {
        if (!m.alive) { if (now >= m.respawnAt) relocateMob(m); continue; }
        if (currentScene !== 'OVERWORLD' || combatState) break;
        if (modalOpen) continue;
        const dP = Math.hypot(owPlayer.wx - m.wx, owPlayer.wy - m.wy);
        const aggro = groupIsAggressive(m);
        const home = owTileToWorld(m.homeX, m.homeY);
        const chasing = aggro && dP < MOB_AGGRO_DIST && Math.hypot(m.wx - home.x, m.wy - home.y) < MOB_LEASH_DIST;
        m.chasing = chasing;
        if (dP < MOB_CONTACT_DIST && (chasing || owPlayer.pendingMob === m)) { startMobCombat(m); return; }
        if (owPlayer.pendingMob === m) {
          if (!m.alive) { owPlayer.pendingMob = null; }
          else if (owPlayer.waypoints.length === 0) {
            const wps2 = findOverworldWaypoints(owPlayer.wx, owPlayer.wy, m.wx, m.wy);
            if (wps2 && wps2.length) { owPlayer.waypoints = wps2; owClickTarget = { wx: m.wx, wy: m.wy, alpha: 1 }; }
            else owPlayer.pendingMob = null;
          }
        }
        let speed = MOB_WANDER_SPEED;
        if (chasing) {
          m.target = { wx: owPlayer.wx, wy: owPlayer.wy };
          speed = MOB_CHASE_SPEED;
        } else {
          m.waitTimer -= 16;
          if (!m.target && m.waitTimer <= 0) {
            for (let i = 0; i < 10; i++) {
              const nx = m.homeX + Math.round((Math.random() - 0.5) * 8), ny = m.homeY + Math.round((Math.random() - 0.5) * 8);
              const t = worldMap[ny] && worldMap[ny][nx];
              if (t && t.walkable && !t.prop) { const wp = owTileToWorld(nx, ny); m.target = { wx: wp.x, wy: wp.y }; break; }
            }
            m.waitTimer = 1500 + Math.random() * 2500;
          }
        }
        m.moving = false;
        if (m.target) {
          const dx = m.target.wx - m.wx, dy = m.target.wy - m.wy, dist = Math.hypot(dx, dy);
          if (dist < 2.5) { m.target = null; m.waitTimer = 1500 + Math.random() * 3000; }
          else {
            if (Math.abs(dx) > 0.1) m.facing = dx > 0 ? 1 : -1;
            if (moveAndSlideEntity(m, (dx / dist) * speed, (dy / dist) * speed, OW_COLS, OW_ROWS, worldMap)) m.moving = true;
            else { m.target = null; m.waitTimer = 800 + Math.random() * 1800; }
          }
        }
      }
    }
    const MOB_SPRITES = {
      bouftou: { base: 'bouftou', c1: '#f8fafc' },
      boufton_blanc: { base: 'bouftou', c1: '#ffffff' },
      boufton_noir: { base: 'bouftou', c1: '#292524' },
      chef_guerre_bouftou: { base: 'bouftou', c1: '#8a5a2b', big: true },
      tofu: { base: 'tofu' },
      piou_rouge: { base: 'piou', c1: '#dc2626', c2: '#fca5a5' },
      piou_bleu: { base: 'piou', c1: '#2563eb', c2: '#93c5fd' },
      piou_turquoise: { base: 'piou', c1: '#0d9488', c2: '#5eead4' },
      piou_rose: { base: 'piou', c1: '#db2777', c2: '#f9a8d4' },
      piou_jaune: { base: 'piou', c1: '#eab308', c2: '#fde047' },
      larve: { base: 'larve', c1: '#4ade80', c2: '#166534' },
      larve_bleue: { base: 'larve', c1: '#60a5fa', c2: '#1e40af' },
      larve_orange: { base: 'larve', c1: '#fb923c', c2: '#9a3412' },
      rose_demoniaque: { base: 'rose' },
      tournesol: { base: 'tournesol' },
      pissenlit: { base: 'pissenlit' },
      champ_champ: { base: 'champchamp' },
      moskito: { base: 'moskito' },
      sanglier: { base: 'sanglier' },
      crabe: { base: 'crabe' },
      arakne: { base: 'arakne' },
      chafer: { base: 'chafer' }
    };
    function drawMobBody(c, type, f, moving, phase) {
      const sp = MOB_SPRITES[type] || MOB_SPRITES.chafer;
      const bounce = moving ? Math.abs(Math.sin(animTime * 6 + phase)) * 2.5 : Math.sin(animTime * 2 + phase) * 0.8;
      c.save(); c.translate(0, -bounce);
      if (sp.big) c.scale(1.2, 1.2);
      c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(0, bounce + 2, 13, 5.5, 0, 0, Math.PI * 2); c.fill();
      const base = sp.base;
      if (base === 'bouftou') {
        c.fillStyle = sp.c1;
        c.beginPath(); c.arc(-8 * f, -8, 7.5, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(0, -10, 9, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(-3 * f, -15, 6.5, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(4.5 * f, -12, 4.5, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(0,0,0,0.14)';
        c.beginPath(); c.ellipse(-5 * f, -5, 8, 3.4, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#44403c'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(-3, -3); c.lineTo(-3, -0.5); c.moveTo(4, -3); c.lineTo(4, -0.5); c.stroke();
        c.fillStyle = '#44403c';
        c.beginPath(); c.ellipse(9.5 * f, -13, 5.6, 5.2, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fca5a5';
        c.beginPath(); c.arc(11.4 * f, -14, 1.6, 0, Math.PI * 2); c.fill();
      } else if (base === 'tofu') {
        c.fillStyle = '#fefce8'; c.beginPath(); c.ellipse(0, -11, 7.5, 9.5, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#e2d477'; c.lineWidth = 1.2; c.stroke();
        c.fillStyle = '#f59e0b'; c.beginPath(); c.moveTo(8 * f, -12); c.lineTo(13 * f, -10); c.lineTo(8 * f, -8.5); c.closePath(); c.fill();
        c.fillStyle = '#1f2937'; c.beginPath(); c.arc(4 * f, -14, 1.3, 0, Math.PI * 2); c.fill();
      } else if (base === 'piou') {
        const peck = Math.sin(animTime * 3 + phase) * 0.8;
        c.strokeStyle = '#f59e0b'; c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(-2.5, -3); c.lineTo(-2.5, -0.5); c.moveTo(2.5, -3); c.lineTo(2.5, -0.5); c.stroke();
        c.fillStyle = sp.c1;
        c.beginPath(); c.ellipse(0, -9, 7, 6.5, 0, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(5.5 * f, -13 - peck, 4.6, 0, Math.PI * 2); c.fill();
        c.fillStyle = sp.c2;
        c.beginPath(); c.ellipse(-5 * f, -10, 5, 3.4, 0.4 * f, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(4.4 * f, -17.5 - peck, 1.5, 0, Math.PI * 2); c.arc(6.2 * f, -18.6 - peck, 1.3, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#f59e0b';
        c.beginPath(); c.moveTo(9 * f, -13.5 - peck); c.lineTo(13.5 * f, -12.2 - peck); c.lineTo(9 * f, -10.8 - peck); c.closePath(); c.fill();
        c.fillStyle = '#1f2937';
        c.beginPath(); c.arc(6.4 * f, -14.4 - peck, 1.1, 0, Math.PI * 2); c.fill();
      } else if (base === 'larve') {
        c.fillStyle = sp.c1;
        c.beginPath(); c.ellipse(-6.5 * f, -7.5, 6.5, 5, 0, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.ellipse(0, -8.5 - Math.sin(animTime * 5 + phase) * 1, 7, 5.5, 0, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.ellipse(6.5 * f, -7, 6.5, 5, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = sp.c2;
        c.beginPath(); c.arc(9 * f, -7.5, 1.4, 0, Math.PI * 2); c.fill();
      } else if (base === 'rose') {
        const sway = Math.sin(animTime * 2 + phase) * 1.4;
        c.strokeStyle = '#166534'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(0, -1); c.quadraticCurveTo(sway, -8, sway * 1.2, -14); c.stroke();
        c.fillStyle = '#166534';
        c.beginPath(); c.ellipse(-5 * f, -8, 4, 1.8, -0.5, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.ellipse(5 * f, -10, 4, 1.8, 0.5, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#e11d48';
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + animTime * 0.4;
          c.beginPath(); c.ellipse(sway * 1.2 + Math.cos(a) * 4.4, -18 + Math.sin(a) * 3.4, 4, 2.8, a, 0, Math.PI * 2); c.fill();
        }
        c.fillStyle = '#9f1239';
        c.beginPath(); c.arc(sway * 1.2, -18, 3, 0, Math.PI * 2); c.fill();
      } else if (base === 'tournesol') {
        const sway = Math.sin(animTime * 1.6 + phase) * 1.2;
        c.strokeStyle = '#15803d'; c.lineWidth = 2.2;
        c.beginPath(); c.moveTo(0, -1); c.quadraticCurveTo(sway, -8, sway, -14); c.stroke();
        c.fillStyle = '#15803d';
        c.beginPath(); c.ellipse(-5 * f, -9, 4.5, 1.9, -0.45, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.ellipse(5 * f, -11, 4.5, 1.9, 0.45, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#facc15';
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          c.beginPath(); c.ellipse(sway + Math.cos(a) * 5.2, -19 + Math.sin(a) * 5.2, 3.2, 1.9, a, 0, Math.PI * 2); c.fill();
        }
        c.fillStyle = '#78350f';
        c.beginPath(); c.arc(sway, -19, 3.6, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fde047';
        c.beginPath(); c.arc(sway - 1, -20, 1, 0, Math.PI * 2); c.arc(sway + 1.2, -18.4, 1, 0, Math.PI * 2); c.fill();
      } else if (base === 'pissenlit') {
        const sway = Math.sin(animTime * 1.3 + phase) * 1.6;
        c.strokeStyle = '#4d7c0f'; c.lineWidth = 1.8;
        c.beginPath(); c.moveTo(0, -1); c.quadraticCurveTo(sway * 0.6, -8, sway, -14); c.stroke();
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 + Math.sin(animTime * 2 + i) * 0.08;
          const ex = sway + Math.cos(a) * 5.6, ey = -18 + Math.sin(a) * 3.6;
          c.strokeStyle = 'rgba(255,255,255,0.92)'; c.lineWidth = 1;
          c.beginPath(); c.moveTo(sway, -18); c.quadraticCurveTo(sway + Math.cos(a) * 3.4, -19.4 + Math.sin(a) * 1.2, ex, ey); c.stroke();
          c.fillStyle = 'rgba(255,255,255,0.85)';
          c.beginPath(); c.arc(ex, ey, 1, 0, Math.PI * 2); c.fill();
        }
        c.fillStyle = '#f8fafc';
        c.beginPath(); c.arc(sway, -18, 2, 0, Math.PI * 2); c.fill();
      } else if (base === 'champchamp') {
        const squish = Math.sin(animTime * 3 + phase) * 0.8;
        c.fillStyle = '#f5ebd6';
        c.beginPath(); c.ellipse(0, -4, 3.6, 5 + squish, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#dc2626';
        c.beginPath(); c.ellipse(0, -13 + squish * 0.3, 10.5, 7.5, 0, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.ellipse(0, -9 + squish * 0.3, 12, 3, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fef9f2';
        c.beginPath(); c.arc(-4.5, -15 + squish * 0.3, 1.7, 0, Math.PI * 2); c.arc(3.5, -16.5 + squish * 0.3, 1.4, 0, Math.PI * 2); c.arc(6.5, -13.5 + squish * 0.3, 1.2, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#facc15'; c.strokeStyle = '#a16207'; c.lineWidth = 1;
        [[-6, -7.5], [1.5, -6], [7, -8.5]].forEach(function (p) { c.beginPath(); c.ellipse(p[0], p[1], 2.4, 1.5, 0.2, 0, Math.PI * 2); c.fill(); c.stroke(); });
        c.fillStyle = '#1c1917';
        c.beginPath(); c.arc(-1.6 * f - 0.7, -12 + squish * 0.3, 1.1, 0, Math.PI * 2); c.arc(1.6 * f + 0.7, -12 + squish * 0.3, 1.1, 0, Math.PI * 2); c.fill();
      } else if (base === 'moskito') {
        const flap = Math.sin(animTime * 14 + phase) * 3.4;
        c.fillStyle = 'rgba(226,232,240,0.7)';
        c.beginPath(); c.ellipse(-3 * f, -18 - flap * 0.5, 8, 3, -0.5, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.ellipse(-2 * f, -16 + flap * 0.5, 8, 3, 0.4, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#78716c';
        c.beginPath(); c.ellipse(0, -11, 7.5, 5, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#a8a29e';
        c.beginPath(); c.ellipse(-6.5 * f, -10.4, 4.6, 3, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#57534e';
        c.beginPath(); c.arc(7 * f, -12, 3.4, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#44403c'; c.lineWidth = 1.3;
        c.beginPath(); c.moveTo(9.5 * f, -12); c.lineTo(15.5 * f, -9.5); c.stroke();
        c.fillStyle = '#1c1917';
        c.beginPath(); c.arc(7.6 * f, -13.2, 1.1, 0, Math.PI * 2); c.fill();
      } else if (base === 'sanglier') {
        const trot = moving ? Math.sin(animTime * 9 + phase) * 1.6 : 0;
        c.strokeStyle = '#5b3311'; c.lineWidth = 2.4;
        [[-6, trot], [-1, -trot], [4, trot]].forEach(function (l) { c.beginPath(); c.moveTo(l[0], -4); c.lineTo(l[0], -0.5 + l[1]); c.stroke(); });
        c.fillStyle = '#78350f';
        c.beginPath(); c.ellipse(-1, -9, 10, 6.4, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#5b3311'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(-6, -13); c.lineTo(-9, -16); c.stroke();
        c.fillStyle = '#92400e';
        c.beginPath(); c.arc(9.5 * f, -9.5, 4.6, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#5b3311';
        c.beginPath(); c.ellipse(11.5 * f, -8, 2.6, 1.9, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fef3c7';
        c.beginPath(); c.moveTo(11 * f, -11.5); c.quadraticCurveTo(14.5 * f, -13.5, 14 * f, -10.5); c.quadraticCurveTo(12.5 * f, -10.2, 11 * f, -10.4); c.fill();
        c.fillStyle = '#1c1917';
        c.beginPath(); c.arc(9 * f, -11, 1.1, 0, Math.PI * 2); c.fill();
      } else if (base === 'crabe') {
        const scuttle = Math.sin(animTime * 10 + phase) * (moving ? 2 : 0.6);
        c.strokeStyle = '#991b1b'; c.lineWidth = 1.8;
        for (let i = 0; i < 3; i++) {
          const off = i - 1, sw = scuttle * (i === 1 ? -1 : 1);
          c.beginPath(); c.moveTo(-4, -6); c.lineTo(-9 - off * 2, -3 + sw); c.lineTo(-12 - off * 2.6, 0.5 - sw); c.stroke();
          c.beginPath(); c.moveTo(4, -6); c.lineTo(9 + off * 2, -3 - sw); c.lineTo(12 + off * 2.6, 0.5 + sw); c.stroke();
        }
        c.fillStyle = '#dc2626';
        c.beginPath(); c.ellipse(0, -8, 10, 6.6, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#b91c1c';
        c.beginPath(); c.ellipse(0, -10, 7.5, 3.6, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#dc2626';
        c.beginPath(); c.arc(-11 * f, -11, 3.6, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(11 * f, -11, 3.6, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fca5a5';
        c.beginPath(); c.arc(-11 * f, -13.5, 2, 0, Math.PI * 2); c.arc(11 * f, -13.5, 2, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#1c1917';
        c.beginPath(); c.arc(-3 * f, -10.5, 1.3, 0, Math.PI * 2); c.arc(3 * f, -10.5, 1.3, 0, Math.PI * 2); c.fill();
      } else if (base === 'arakne') {
        c.strokeStyle = '#3f2b46'; c.lineWidth = 1.6;
        for (let i = 0; i < 4; i++) {
          const la = -0.9 + i * 0.55, sw = Math.sin(animTime * 8 + i) * (moving ? 2.2 : 0.6);
          c.beginPath(); c.moveTo(0, -9); c.lineTo(Math.cos(la) * 8, -4 + sw * 0.4); c.lineTo(Math.cos(la) * 13, 1 + sw); c.stroke();
          c.beginPath(); c.moveTo(0, -9); c.lineTo(-Math.cos(la) * 8, -4 - sw * 0.4); c.lineTo(-Math.cos(la) * 13, 1 - sw); c.stroke();
        }
        c.fillStyle = '#6b21a8'; c.beginPath(); c.ellipse(-2, -9, 9, 7, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#7e22ce'; c.beginPath(); c.ellipse(-2, -10, 6, 4.5, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#312e81'; c.beginPath(); c.arc(8 * f, -11, 4.5, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#f87171'; c.beginPath(); c.arc(9 * f, -12.5, 1.1, 0, Math.PI * 2); c.arc(11 * f, -11.5, 1.1, 0, Math.PI * 2); c.fill();
      } else {
        c.fillStyle = '#e7e5e4'; c.fillRect(-5, -14, 10, 12);
        c.fillStyle = '#d6d3d1'; c.beginPath(); c.arc(0, -19, 6, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#1c1917'; c.beginPath(); c.arc(-2.2 * f - 0.8, -20, 1.5, 0, Math.PI * 2); c.arc(2.2 * f + 0.8, -20, 1.5, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#92400e'; c.lineWidth = 2; c.beginPath(); c.moveTo(8 * f, -4); c.lineTo(14 * f, -18); c.stroke();
      }
      c.restore();
    }
    function drawOverworldMob(c, mob) {
      const members = (mob.members && mob.members.length) ? mob.members : [{ type: mob.type, level: mob.level }];
      const drawn = members.map((mb, i) => { const off = followerOffset(i); return { mb, i, x: mob.wx + off[0], y: mob.wy + off[1] }; });
      drawn.sort((a, b) => a.y - b.y);
      for (const d of drawn) {
        c.save(); c.translate(d.x, d.y);
        drawMobBody(c, d.mb.type, mob.facing, mob.moving, mob.seedA + d.i * 1.7);
        c.restore();
      }
      if (mob.chasing) {
        c.save(); c.translate(mob.wx, mob.wy);
        c.font = 'bold 15px Segoe UI'; c.textAlign = 'center';
        c.globalAlpha = 0.8 + 0.2 * Math.abs(Math.sin(animTime * 5));
        c.fillStyle = '#ef4444'; c.fillText('\ud83d\ude20', 0, -46);
        c.restore();
      }
    }
    const owCamera = { x: 0, y: 0, zoom: OW_ZOOM_MIN };
    let owHoverTile = null, owHoverMob = null, owHoverPlayer = false, owClickTarget = null, sunCooldown = false;

    function owTileToWorld(gx, gy) { return { x: (gx - gy)*(OW_TILE_W/2), y: (gx + gy)*(OW_TILE_H/2) }; }
    function owScreenToWorld(sx, sy) { return { wx: (sx - owCanvas.width/2)/owCamera.zoom + owCamera.x, wy: (sy - owCanvas.height/2)/owCamera.zoom + owCamera.y }; }
    function centerCameraOnPlayer(instant = false) { if (instant) { owCamera.x = owPlayer.wx; owCamera.y = owPlayer.wy; } else { owCamera.x += (owPlayer.wx - owCamera.x)*0.12; owCamera.y += (owPlayer.wy - owCamera.y)*0.12; } }
    function recenterActiveCamera() { if (currentScene === 'OVERWORLD') centerCameraOnPlayer(true); else if (currentScene === 'INTERIOR') centerInteriorCamera(true); }

    class MinHeap {
      constructor() { this.data = []; }
      push(item) { this.data.push(item); let i = this.data.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (this.data[p].f <= this.data[i].f) break; [this.data[p], this.data[i]] = [this.data[i], this.data[p]]; i = p; } }
      pop() { const top = this.data[0], last = this.data.pop(); if (this.data.length > 0) { this.data[0] = last; let i = 0; const n = this.data.length; while (true) { let s = i; const l = 2*i+1, r = 2*i+2; if (l < n && this.data[l].f < this.data[s].f) s = l; if (r < n && this.data[r].f < this.data[s].f) s = r; if (s === i) break; [this.data[i], this.data[s]] = [this.data[s], this.data[i]]; i = s; } } return top; }
      get size() { return this.data.length; }
    }

    function findOverworldWaypoints(sWx, sWy, tWx, tWy) {
      if (hasLineOfSight(sWx, sWy, tWx, tWy, OW_COLS, OW_ROWS, worldMap)) return [{ wx: tWx, wy: tWy }];
      const sT = worldToTile(sWx, sWy, OW_COLS, OW_ROWS), gT = worldToTile(tWx, tWy, OW_COLS, OW_ROWS);
      if (!sT || !gT || !worldMap[gT.y][gT.x].walkable) return null;
      const total = OW_COLS*OW_ROWS, gScore = new Float32Array(total).fill(1e9), cameFrom = new Int32Array(total).fill(-1), closed = new Uint8Array(total);
      const sIdx = sT.y*OW_COLS+sT.x, gIdx = gT.y*OW_COLS+gT.x; gScore[sIdx] = 0;
      const heap = new MinHeap(); heap.push({ idx: sIdx, f: Math.hypot(sT.x-gT.x, sT.y-gT.y) });
      const dirs8 = [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
      let iter = 0;
      while (heap.size > 0 && iter < 24000) {
        iter++; const { idx } = heap.pop();
        if (idx === gIdx) {
          const tiles = []; let curr = gIdx; while (curr !== -1) { tiles.push({ x: curr % OW_COLS, y: Math.floor(curr / OW_COLS) }); curr = cameFrom[curr]; }
          tiles.reverse(); const wps = tiles.slice(1).map(t => { const p = owTileToWorld(t.x, t.y); return { wx: p.x, wy: p.y }; });
          if (wps.length > 0) wps[wps.length-1] = { wx: tWx, wy: tWy }; else wps.push({ wx: tWx, wy: tWy });
          return wps;
        }
        if (closed[idx]) continue; closed[idx] = 1;
        const cx = idx % OW_COLS, cy = Math.floor(idx / OW_COLS);
        for (const [dx, dy, cost] of dirs8) {
          const nx = cx + dx, ny = cy + dy; if (nx<0||nx>=OW_COLS||ny<0||ny>=OW_ROWS||!worldMap[ny][nx].walkable) continue;
          if (dx!==0 && dy!==0 && (!worldMap[cy][nx].walkable || !worldMap[ny][cx].walkable)) continue;
          const nIdx = ny*OW_COLS+nx; if (closed[nIdx]) continue;
          const tG = gScore[idx] + cost; if (tG < gScore[nIdx]) { cameFrom[nIdx] = idx; gScore[nIdx] = tG; heap.push({ idx: nIdx, f: tG + Math.hypot(nx-gT.x, ny-gT.y) }); }
        }
      }
      return null;
    }

    function resizeOverworldCanvas() { owCanvas.width = owCanvas.clientWidth || 1280; owCanvas.height = owCanvas.clientHeight || 720; }
    function fitStage() {
      const stage = document.getElementById('game-stage');
      let s = window.innerHeight / 720, sw = window.innerWidth / s, sh = 720;
      if (sw < 1280) { s = window.innerWidth / 1280; sw = 1280; sh = window.innerHeight / s; }
      stage.style.width = Math.round(sw) + 'px';
      stage.style.height = Math.round(sh) + 'px';
      document.documentElement.style.setProperty('--stage-scale', String(Math.max(0.2, Math.min(5, s))));
    }
    window.addEventListener('resize', () => { fitStage(); resizeOverworldCanvas(); resizeInteriorCanvas(); resizeCombatCanvas(); });
    owCanvas.addEventListener('contextmenu', e => e.preventDefault());
    owCanvas.addEventListener('wheel', e => { if (currentScene === 'OVERWORLD') e.preventDefault(); }, { passive: false });

    document.addEventListener('mousedown', e => { if (e.target === owCanvas || e.target === intCanvas || e.target === combatCanvas) return; const cm = document.getElementById('mob-context-menu'); if (cm && cm.style.display === 'block' && !cm.contains(e.target)) closeMobContextMenu(); const pm2 = document.getElementById('pnj-context-menu'); if (pm2 && pm2.style.display === 'block' && !pm2.contains(e.target)) closePnjContextMenu(); const zm = document.getElementById('zaap-context-menu'); if (zm && zm.style.display === 'block' && !zm.contains(e.target)) closeZaapContextMenu(); });
    owCanvas.addEventListener('mousedown', e => {
      closeMobContextMenu(); closeZaapContextMenu(); closePnjContextMenu();
      if (currentScene !== 'OVERWORLD' || e.button !== 0 || document.querySelector('.modal-overlay.open')) return;
      heldMoveTarget = null;
      if (isHudDockBlockingPoint(e.clientX, e.clientY)) return;
      if (anyDockPanelOpen()) { closeAllHudModals(); return; }
      const rect = owCanvas.getBoundingClientRect(), { wx, wy } = owScreenToWorld((e.clientX - rect.left) * (owCanvas.width / rect.width), (e.clientY - rect.top) * (owCanvas.height / rect.height));
      const tile = worldToTile(wx, wy, OW_COLS, OW_ROWS); if (!tile) return;
      const cell = worldMap[tile.y][tile.x];
      const pnjHere = pnjNearPoint(wx, wy, 34);
      if (pnjHere) {
        closeMobContextMenu(); closeZaapContextMenu();
        owPlayer.waypoints = []; owPlayer.pendingMob = null; owPlayer.pendingZaap = null; owPlayer.pendingPortal = null;
        openPnjContextMenu(pnjHere, e.clientX, e.clientY);
        return;
      }
      const mobHere = mobNearPoint(wx, wy, 34);
      if (mobHere) {
        owPlayer.waypoints = []; owPlayer.pendingMob = null; owPlayer.pendingZaap = null; owPlayer.pendingPortal = null;
        openMobContextMenu(mobHere, e.clientX, e.clientY);
        return;
      }
      if (cell.zaapObj) {
        owPlayer.waypoints = []; owPlayer.pendingZaap = null; owPlayer.pendingPortal = null; owPlayer.pendingMob = null;
        openZaapContextMenu(cell.zaapObj);
        return;
      }
      if (cell.portalObj) {
        const p = cell.portalObj, pPos = owTileToWorld(p.x, p.y);
        if (Math.hypot(owPlayer.wx - pPos.x, owPlayer.wy - pPos.y) < 22) { owPlayer.waypoints = []; owPlayer.pendingPortal = null; enterInstance(p.instanceId, p.x, p.y); }
        else { const wps = findOverworldWaypoints(owPlayer.wx, owPlayer.wy, pPos.x, pPos.y); if (wps) { owPlayer.waypoints = wps; owPlayer.pendingPortal = p; owPlayer.pendingZaap = null; owClickTarget = { wx: pPos.x, wy: pPos.y, alpha: 1 }; if (wps.length) { notifyPodsMovementAttempt(); heldMoveTarget = { scene: 'OVERWORLD', x: tile.x, y: tile.y }; } } }
        return;
      }
      if (!isWorldPosWalkable(wx, wy, OW_COLS, OW_ROWS, worldMap)) {
        const st = Object.values(STATUE_CONFIG).find(s => s.statueX === tile.x && s.statueY === tile.y);
        if (st) showToast(st.label); return;
      }
      owPlayer.pendingZaap = null; owPlayer.pendingPortal = null; owPlayer.pendingMob = null;
      const wps = findOverworldWaypoints(owPlayer.wx, owPlayer.wy, wx, wy);
      if (wps) { owPlayer.waypoints = wps; owClickTarget = { wx, wy, alpha: 1 }; if (wps.length) { notifyPodsMovementAttempt(); heldMoveTarget = { scene: 'OVERWORLD', x: tile.x, y: tile.y }; } }
    });

    owCanvas.addEventListener('wheel', e => { if (currentScene !== 'OVERWORLD') return; e.preventDefault(); if (anyDockPanelOpen() || isHudDockBlockingPoint(e.clientX, e.clientY)) return; owCamera.zoom = Math.max(OW_ZOOM_MIN, Math.min(OW_ZOOM_MAX, owCamera.zoom * (e.deltaY < 0 ? 1.1 : 0.92))); }, { passive: false });
    owCanvas.addEventListener('contextmenu', e => {
      e.preventDefault();
      if (currentScene !== 'OVERWORLD' || combatState || document.querySelector('.modal-overlay.open') || anyDockPanelOpen() || isHudDockBlockingPoint(e.clientX, e.clientY)) return;
      const rect = owCanvas.getBoundingClientRect(), { wx, wy } = owScreenToWorld((e.clientX - rect.left) * (owCanvas.width / rect.width), (e.clientY - rect.top) * (owCanvas.height / rect.height));
      const mobHere = mobNearPoint(wx, wy, 34);
      if (mobHere) { closeMobContextMenu(); closePnjContextMenu(); orderAttackMob(mobHere); }
    });

    window.addEventListener('mousemove', e => {
      if (currentScene !== 'OVERWORLD') return;
      if (anyDockPanelOpen() || isHudDockBlockingPoint(e.clientX, e.clientY) || e.target !== owCanvas) {
        owHoverMob = null; owHoverTile = null; owHoverPlayer = false; owCanvas.style.cursor = 'default';
        return;
      }
      const rect = owCanvas.getBoundingClientRect(), { wx, wy } = owScreenToWorld((e.clientX - rect.left) * (owCanvas.width / rect.width), (e.clientY - rect.top) * (owCanvas.height / rect.height));
      owHoverMob = mobNearPoint(wx, wy, 34);
      owHoverPlayer = Math.hypot(wx - owPlayer.wx, wy - owPlayer.wy) < 25;
      owHoverTile = worldToTile(wx, wy, OW_COLS, OW_ROWS);
      if ((e.buttons & 1) && heldMoveTarget && heldMoveTarget.scene === 'OVERWORLD' && owHoverTile && (owHoverTile.x !== heldMoveTarget.x || owHoverTile.y !== heldMoveTarget.y)) {
        const cell = worldMap[owHoverTile.y][owHoverTile.x];
        if (cell && cell.walkable && !cell.zaapObj && !cell.portalObj && !pnjNearPoint(wx, wy, 30) && !owHoverMob) {
          const target = owTileToWorld(owHoverTile.x, owHoverTile.y);
          const wps = findOverworldWaypoints(owPlayer.wx, owPlayer.wy, target.x, target.y);
          if (wps) { owPlayer.pendingZaap = null; owPlayer.pendingPortal = null; owPlayer.pendingMob = null; owPlayer.waypoints = wps; heldMoveTarget = { scene: 'OVERWORLD', x: owHoverTile.x, y: owHoverTile.y }; }
        }
      }
      if (owHoverTile) { const cell = worldMap[owHoverTile.y][owHoverTile.x]; owCanvas.style.cursor = pnjNearPoint(wx, wy, 30) ? 'pointer' : (owHoverMob ? 'crosshair' : ((cell.walkable || cell.zaapObj) ? 'pointer' : 'default')); }
      else owCanvas.style.cursor = 'default';
    });
    owCanvas.addEventListener('mouseleave', () => { owHoverMob = null; owHoverTile = null; owHoverPlayer = false; });

    const keysDown = {};
    window.addEventListener('keydown', e => {
      keysDown[e.key] = true;
      const active = document.activeElement, tag = active && active.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (active && active.isContentEditable);
      const movementKey = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'z', 'Z', 'w', 'W', 's', 'S', 'q', 'Q', 'a', 'A', 'd', 'D'].includes(e.key);
      if (movementKey && !e.repeat && !typing && !document.querySelector('.modal-overlay.open') && (currentScene === 'OVERWORLD' || currentScene === 'INTERIOR')) notifyPodsMovementAttempt();
      if ((e.key === 'c' || e.key === 'C') && (currentScene === 'OVERWORLD' || currentScene === 'INTERIOR')) recenterActiveCamera();
      if ((e.key === 'm' || e.key === 'M') && (currentScene === 'OVERWORLD' || currentScene === 'INTERIOR')) { const bm = document.getElementById('big-minimap-modal'); if (bm.classList.contains('open')) closeAllHudModals(); else openHudModal('big-minimap-modal'); }
      if (e.key === 'Escape') { closeAllHudModals(); cancelCombatSpell(); }
      if (currentScene === 'COMBAT' && combatState && !combatState.combatEnded && combatState.phase === 'FIGHT') {
        if (e.key === 'F1' || e.code === 'F1') { e.preventDefault(); endPlayerTurn(); return; }
        const m = /^([1-7])$/.exec(e.key);
        if (m) { e.preventDefault(); const idx = (e.ctrlKey || e.altKey) ? 6 + parseInt(m[1], 10) : parseInt(m[1], 10) - 1; const spellId = player.spellBar[idx]; if (spellId) toggleCombatSpell(spellId); return; }
      }
    });
    window.addEventListener('mouseup', e => { if (e.button === 0) heldMoveTarget = null; });
    window.addEventListener('keyup', e => { keysDown[e.key] = false; });

    let lastBiomeId = '', saveTick = 0;
    function updateOverworldPlayer() {
      if (document.querySelector('.modal-overlay.open')) return;
      const walkSpd = WALK_SPEED_PX * getPodsSpeedFactor();
      if (walkSpd <= 0) return;
      let kx = 0, ky = 0;
      if (keysDown['ArrowUp']||keysDown['z']||keysDown['Z']||keysDown['w']||keysDown['W']) ky -= 1;
      if (keysDown['ArrowDown']||keysDown['s']||keysDown['S']) ky += 1;
      if (keysDown['ArrowLeft']||keysDown['q']||keysDown['Q']||keysDown['a']||keysDown['A']) kx -= 1;
      if (keysDown['ArrowRight']||keysDown['d']||keysDown['D']) kx += 1;

      owPlayer.isMoving = false;
      if (kx !== 0 || ky !== 0) {
        owPlayer.waypoints = []; owPlayer.pendingZaap = null; owPlayer.pendingPortal = null; owPlayer.pendingMob = null;
        const len = Math.hypot(kx, ky), vx = (kx/len)*walkSpd, vy = (ky/len)*walkSpd;
        if (Math.abs(vx)>0.1) owPlayer.facing = vx>0?1:-1;
        owPlayer.isMoving = moveAndSlideEntity(owPlayer, vx, vy, OW_COLS, OW_ROWS, worldMap);
      } else if (owPlayer.waypoints.length > 0) {
        const t = owPlayer.waypoints[0], dx = t.wx - owPlayer.wx, dy = t.wy - owPlayer.wy, dist = Math.hypot(dx, dy);
        if (Math.abs(dx)>0.2) owPlayer.facing = dx>0?1:-1;
        if (dist <= walkSpd) {
          if (isWorldPosWalkable(t.wx, t.wy, OW_COLS, OW_ROWS, worldMap)) { owPlayer.wx = t.wx; owPlayer.wy = t.wy; }
          owPlayer.waypoints.shift();
          if (owPlayer.waypoints.length === 0 && owPlayer.pendingZaap) { const z = owPlayer.pendingZaap; owPlayer.pendingZaap = null; interactWithZaap(z); }
          else if (owPlayer.waypoints.length === 0 && owPlayer.pendingPortal) { const p = owPlayer.pendingPortal; owPlayer.pendingPortal = null; enterInstance(p.instanceId, p.x, p.y); return; }
        } else { const m = moveAndSlideEntity(owPlayer, (dx/dist)*walkSpd, (dy/dist)*walkSpd, OW_COLS, OW_ROWS, worldMap); owPlayer.isMoving = m; if (!m) { owPlayer.waypoints = []; owPlayer.pendingZaap = null; owPlayer.pendingPortal = null; owPlayer.pendingMob = null; } }
      }

      const sunPos = owTileToWorld(AUBERGE_SUN_POS.x, AUBERGE_SUN_POS.y);
      if (Math.hypot(owPlayer.wx - sunPos.x, owPlayer.wy - sunPos.y) < 16) {
        if (!sunCooldown) { sunCooldown = true; owPlayer.waypoints = []; owPlayer.pendingPortal = null; enterInstance('auberge_incarnam', AUBERGE_SUN_POS.x, AUBERGE_SUN_POS.y); return; }
      } else sunCooldown = false;

      centerCameraOnPlayer(false);
      const curTile = worldToTile(owPlayer.wx, owPlayer.wy, OW_COLS, OW_ROWS);
      if (curTile) {
        document.getElementById('hud-coords-badge').textContent = `(${curTile.x}, ${curTile.y})`;
        const tile = worldMap[curTile.y][curTile.x];
        const resolvedTile = tile.biome === 'road' || tile.biome === 'bridge' ? mapZoneResolve(curTile.x, curTile.y) : tile;
        const b = resolvedTile && resolvedTile.biome;
        if (b && b !== 'road' && b !== 'bridge' && b !== lastBiomeId) { const prev = lastBiomeId; lastBiomeId = b; document.getElementById('mm-biome-label').innerHTML = getZoneIconSVG(b) + ' ' + BIOME_INFO[b].label; updateZoneLvlBadge(b); if (prev !== '' && BIOME_INFO[b].chat) addChatMessage(BIOME_INFO[b].chat, '#5c4932'); }
      }
      if (++saveTick % 90 === 0) saveGameState();
    }

    // RENDU OVERWORLD & MINIMAPS
    let animTime = 0, minimapBaseImage = null;
    const dayClouds = Array.from({ length: 14 }, (_, i) => ({ x: tileHash(i,10), y: tileHash(i,11), size: 0.75 + tileHash(i,12)*0.75, speed: 0.00008 + tileHash(i,14)*0.00012 }));

    function drawDaySkyWithClouds() {
      const w = owCanvas.width, h = owCanvas.height, grad = owCtx.createLinearGradient(0,0,0,h);
      grad.addColorStop(0,'#38bdf8'); grad.addColorStop(0.55,'#7dd3fc'); grad.addColorStop(1,'#bae6fd');
      owCtx.fillStyle = grad; owCtx.fillRect(0,0,w,h);
      for (const cl of dayClouds) { cl.x=(cl.x+cl.speed)%1.25; const cx=(cl.x-0.12)*w,cy=cl.y*h,s=cl.size; owCtx.fillStyle='rgba(255,255,255,0.52)'; owCtx.beginPath(); owCtx.ellipse(cx,cy,85*s,26*s,0,0,Math.PI*2); owCtx.ellipse(cx-38*s,cy-2*s,55*s,24*s,0,0,Math.PI*2); owCtx.ellipse(cx+42*s,cy-2*s,58*s,24*s,0,0,Math.PI*2); owCtx.fill(); }
    }

    const mapClouds = Array.from({ length: 9 }, (_, i) => ({ x: tileHash(i, 21), y: tileHash(i, 22), size: 0.7 + tileHash(i, 23) * 0.8 }));
    function paintSky(c, w, h) {
      const grad = c.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#38bdf8'); grad.addColorStop(0.55, '#7dd3fc'); grad.addColorStop(1, '#bae6fd');
      c.fillStyle = grad; c.fillRect(0, 0, w, h);
      for (const cl of mapClouds) { const cx = (cl.x % 1.25 - 0.12) * w, cy = cl.y * h, s = cl.size; c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(cx, cy, 58 * s, 17 * s, 0, 0, Math.PI * 2); c.ellipse(cx - 27 * s, cy - 2 * s, 38 * s, 15 * s, 0, 0, Math.PI * 2); c.ellipse(cx + 29 * s, cy - 2 * s, 40 * s, 15 * s, 0, 0, Math.PI * 2); c.fill(); }
    }
    let owMapExtents = null;
    function computeMapExtents() {
      if (owMapExtents) return owMapExtents;
      let umin = 1e9, umax = -1e9, vmin = 1e9, vmax = -1e9;
      for (let y = 0; y < OW_ROWS; y++) for (let x = 0; x < OW_COLS; x++) {
        const t = worldMap[y] && worldMap[y][x]; if (!t || t.biome === 'void') continue;
        const u = x - y, v = x + y;
        if (u < umin) umin = u; if (u > umax) umax = u; if (v < vmin) vmin = v; if (v > vmax) vmax = v;
      }
      owMapExtents = { umin, umax, vmin, vmax };
      return owMapExtents;
    }
    function fitScaleK(w, h) {
      const e = computeMapExtents();
      const eu = Math.max(Math.abs(e.umin), Math.abs(e.umax)), ev = Math.max(Math.abs(e.vmin - 159), Math.abs(e.vmax - 159));
      return Math.min(w * 0.5 / eu, h * 0.5 / ev);
    }
    function mapZoneResolve(x, y) {
      const t = worldMap[y] && worldMap[y][x]; if (!t || t.biome === 'void') return null;
      if (t.biome !== 'road' && t.biome !== 'bridge') return t;
      if (t.biome === 'bridge') for (let i = 1; i < 80; i++) {
        const n = worldMap[y - i] && worldMap[y - i][x + i];
        if (n && n.biome !== 'void' && n.biome !== 'road' && n.biome !== 'bridge') return n;
      }
      for (let radius = 1; radius <= 12; radius++) {
        for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
          const n = worldMap[y + dy] && worldMap[y + dy][x + dx];
          if (n && n.biome !== 'void' && n.biome !== 'road' && n.biome !== 'bridge') return n;
        }
      }
      return null;
    }
    function renderMapToCanvas(tC, cell, dotR) {
      const c = tC.getContext('2d');
      for (let y=0; y<OW_ROWS; y++) for (let x=0; x<OW_COLS; x++) {
        const t = worldMap[y][x]; if (!t || t.biome === 'void') continue;
        const fused = t.biome === 'road', src = fused ? (mapZoneResolve(x, y) || t) : t;
        if (x>=AUBERGE_BOUNDS.minX && x<=AUBERGE_BOUNDS.maxX && y>=AUBERGE_BOUNDS.minY && y<=AUBERGE_BOUNDS.maxY) c.fillStyle = '#b45309';
        else if (t.isChalkSlab) c.fillStyle = '#f1f5f9';
        else if (t.prop==='tombstone'||t.prop==='crypt_monument') c.fillStyle = '#71717a';
        else if (fused && src === t) c.fillStyle = mapTileColor(t, x, y);
        else c.fillStyle = mapTileColor(src, x, y);
        c.fillRect(x*cell, y*cell, cell + 0.5, cell + 0.5);
      }
      ZAAPS_LIST.forEach(z => { const zx = (z.x + 0.5)*cell, zy = (z.y + 0.5)*cell; c.fillStyle = zaaps_decouverts[z.id] ? '#38bdf8' : '#cbd5e1'; c.beginPath(); c.arc(zx, zy, dotR, 0, Math.PI*2); c.fill(); c.strokeStyle = '#0f172a'; c.lineWidth = 1.2; c.stroke(); });
    }

    const MM_CELL = 4, MM_SS = 2, MM_DISP = 1.2;
    function mmProj(fx, fy) { const K = fitScaleK(mmCanvas.width, mmCanvas.height) * MM_DISP; return { x: mmCanvas.width / 2 + (fx - fy) * K, y: mmCanvas.height / 2 + (fx + fy - 159) * K }; }
    function buildMinimapBase() {
      const tmp = document.createElement('canvas'); tmp.width = OW_COLS * MM_CELL; tmp.height = OW_ROWS * MM_CELL;
      renderMapToCanvas(tmp, MM_CELL, 7);
      minimapBaseImage = rotateFlatMap(tmp, mmCanvas.width * MM_SS, mmCanvas.height * MM_SS, MM_SS, fitScaleK(mmCanvas.width, mmCanvas.height) * Math.SQRT2 / MM_CELL, null);
    }

    let minimapZoom = 1, minimapPanX = 0, minimapPanY = 0, minimapDrag = null, minimapLastPf = null;
    function zoomMinimap(change) { minimapZoom = Math.max(0.75, Math.min(1.6, minimapZoom + change)); }
    mmCanvas.addEventListener('wheel', e => { e.preventDefault(); zoomMinimap(e.deltaY < 0 ? 0.15 : -0.15); }, { passive: false });
    mmCanvas.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      minimapDrag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      mmCanvas.setPointerCapture(e.pointerId);
      mmCanvas.parentElement.classList.add('dragging');
    });
    mmCanvas.addEventListener('pointermove', e => {
      if (!minimapDrag || minimapDrag.id !== e.pointerId) return;
      const rect = mmCanvas.getBoundingClientRect();
      minimapPanX += (e.clientX - minimapDrag.x) * mmCanvas.width / rect.width;
      minimapPanY += (e.clientY - minimapDrag.y) * mmCanvas.height / rect.height;
      minimapDrag.x = e.clientX; minimapDrag.y = e.clientY;
    });
    function stopMinimapDrag(e) {
      if (!minimapDrag || minimapDrag.id !== e.pointerId) return;
      minimapDrag = null;
      mmCanvas.parentElement.classList.remove('dragging');
    }
    mmCanvas.addEventListener('pointerup', stopMinimapDrag);
    mmCanvas.addEventListener('pointercancel', stopMinimapDrag);
    function drawMinimap() {
      if (!minimapBaseImage) buildMinimapBase();
      let rWx = owPlayer.wx, rWy = owPlayer.wy;
      if (currentScene === 'INTERIOR') { const p = owTileToWorld(instanceState.returnCoords.x, instanceState.returnCoords.y); rWx = p.x; rWy = p.y; }
      const pf = worldToFloatTile(rWx, rWy), z = minimapZoom, pp = mmProj(pf.x, pf.y);
      if (minimapLastPf && (Math.abs(minimapLastPf.x - pf.x) > 0.01 || Math.abs(minimapLastPf.y - pf.y) > 0.01)) { minimapPanX = 0; minimapPanY = 0; }
      minimapLastPf = pf;
      mmCtx.clearRect(0, 0, mmCanvas.width, mmCanvas.height);
      paintSky(mmCtx, mmCanvas.width, mmCanvas.height);
      const D = MM_DISP, centerX = mmCanvas.width/2, centerY = mmCanvas.height/2;
      mmCtx.drawImage(minimapBaseImage, centerX - (mmCanvas.width/2*D + (pp.x - mmCanvas.width/2))*z + minimapPanX, centerY - (mmCanvas.height/2*D + (pp.y - mmCanvas.height/2))*z + minimapPanY, minimapBaseImage.width/MM_SS*z*D, minimapBaseImage.height/MM_SS*z*D);
      if (currentScene === 'OVERWORLD') for (const m of overworldMobs) { if (!m.alive) continue; const mf = worldToFloatTile(m.wx, m.wy); const mp = mmProj(mf.x, mf.y); const sx2 = centerX + (mp.x - pp.x)*z + minimapPanX, sy2 = centerY + (mp.y - pp.y)*z + minimapPanY; if (sx2 > 0 && sx2 < mmCanvas.width && sy2 > 0 && sy2 < mmCanvas.height) { mmCtx.fillStyle = '#f59e0b'; mmCtx.beginPath(); mmCtx.arc(sx2, sy2, 2.4, 0, Math.PI * 2); mmCtx.fill(); } }
      for (const pj of OVERWORLD_PNJS) { const jf = worldToFloatTile(pj.wx, pj.wy); const jp = mmProj(jf.x, jf.y); const jx = centerX + (jp.x - pp.x)*z + minimapPanX, jy = centerY + (jp.y - pp.y)*z + minimapPanY; if (jx > 0 && jx < mmCanvas.width && jy > 0 && jy < mmCanvas.height) { mmCtx.fillStyle = '#facc15'; mmCtx.beginPath(); mmCtx.arc(jx, jy, 2.8, 0, Math.PI * 2); mmCtx.fill(); } }
      mmCtx.fillStyle = '#ef4444'; mmCtx.beginPath(); mmCtx.arc(centerX + minimapPanX, centerY + minimapPanY, 6, 0, Math.PI*2); mmCtx.fill(); mmCtx.strokeStyle = '#ffffff'; mmCtx.lineWidth = 2.2; mmCtx.stroke();
    }

    var bigMapHi = null, bigMapHiBiome = null;
    let bigMapZoom = 1, bigMapPanX = 0, bigMapPanY = 0, bigMapBaseImage = null, bigMapDrag = null;
    const BIGMAP_CELL = 4, BIGMAP_CW = 540, BIGMAP_CH = 540, BIGMAP_SS = 2;
    function bigMapK() { return fitScaleK(BIGMAP_CW, BIGMAP_CH); }
    function rotateFlatMap(tmp, w, h, ss, s, bg) {
      const off = document.createElement('canvas'); off.width = w; off.height = h;
      const c = off.getContext('2d');
      if (bg) { c.fillStyle = bg; c.fillRect(0, 0, w, h); }
      c.imageSmoothingEnabled = true;
      c.translate(w / 2, h / 2); c.rotate(Math.PI / 4); c.scale(s * ss, s * ss);
      c.drawImage(tmp, -tmp.width / 2, -tmp.height / 2);
      return off;
    }
    function bigMapProj(fx, fy) { const K = bigMapK(); return { x: BIGMAP_CW / 2 + (fx - fy) * K, y: BIGMAP_CH / 2 + (fx + fy - 159) * K }; }
    function bigMapToTile(mx, my) {
      const X = (mx - BIGMAP_CW / 2 - bigMapPanX) / bigMapZoom, Y = (my - BIGMAP_CH / 2 - bigMapPanY) / bigMapZoom;
      const K = bigMapK(), u = X / K, v = Y / K;
      return { x: Math.round((u + v + 159) / 2), y: Math.round((v - u + 159) / 2) };
    }
    function buildBigMapBase() {
      const tmp = document.createElement('canvas'); tmp.width = OW_COLS * BIGMAP_CELL; tmp.height = OW_ROWS * BIGMAP_CELL;
      renderMapToCanvas(tmp, BIGMAP_CELL, 9);
      bigMapBaseImage = rotateFlatMap(tmp, BIGMAP_CW * BIGMAP_SS, BIGMAP_CH * BIGMAP_SS, BIGMAP_SS, bigMapK() * Math.SQRT2 / BIGMAP_CELL, null);
    }
    function buildBigMapHighlight(biome) {
      const tmp = document.createElement('canvas'); tmp.width = OW_COLS * BIGMAP_CELL; tmp.height = OW_ROWS * BIGMAP_CELL;
      const tc = tmp.getContext('2d'); tc.fillStyle = 'rgba(255,255,255,0.22)';
      for (let y = 0; y < OW_ROWS; y++) for (let x = 0; x < OW_COLS; x++) {
        const t = worldMap[y][x];
        if (!t || t.biome === 'void') continue;
        const zb = (t.biome === 'road' || t.biome === 'bridge') ? (mapZoneResolve(x, y) || t).biome : t.biome;
        if (zb !== biome) continue;
        tc.fillRect(x * BIGMAP_CELL, y * BIGMAP_CELL, BIGMAP_CELL, BIGMAP_CELL);
      }
      bigMapHi = rotateFlatMap(tmp, BIGMAP_CW * BIGMAP_SS, BIGMAP_CH * BIGMAP_SS, BIGMAP_SS, bigMapK() * Math.SQRT2 / BIGMAP_CELL, null);
      bigMapHiBiome = biome;
    }
    function clearBigMapHover() { bigMapHi = null; bigMapHiBiome = null; const bz = document.getElementById('big-map-zone-name'); if (bz) bz.textContent = ''; drawBigMinimap(); }
    function drawBigMinimap() {
      const bigC = document.getElementById('bigMinimapCanvas'); if (!bigC) return;
      if (!bigMapBaseImage) buildBigMapBase();
      const bCtx = bigC.getContext('2d');
      bCtx.setTransform(1, 0, 0, 1, 0, 0);
      bCtx.clearRect(0, 0, bigC.width, bigC.height);
      paintSky(bCtx, bigC.width, bigC.height);
      bCtx.save();
      bCtx.translate(BIGMAP_CW / 2 + bigMapPanX, BIGMAP_CH / 2 + bigMapPanY);
      bCtx.scale(bigMapZoom, bigMapZoom);
      bCtx.drawImage(bigMapBaseImage, -BIGMAP_CW / 2, -BIGMAP_CH / 2, BIGMAP_CW, BIGMAP_CH);
      if (bigMapHi) bCtx.drawImage(bigMapHi, -BIGMAP_CW / 2, -BIGMAP_CH / 2, BIGMAP_CW, BIGMAP_CH);
      for (const m of overworldMobs) { if (!m.alive) continue; const mf = worldToFloatTile(m.wx, m.wy); const p = bigMapProj(mf.x, mf.y); bCtx.fillStyle = '#f59e0b'; bCtx.beginPath(); bCtx.arc(p.x - BIGMAP_CW / 2, p.y - BIGMAP_CH / 2, 5 / bigMapZoom, 0, Math.PI * 2); bCtx.fill(); }
      for (const pj of OVERWORLD_PNJS) { const jf = worldToFloatTile(pj.wx, pj.wy); const jp = bigMapProj(jf.x, jf.y); bCtx.fillStyle = '#facc15'; bCtx.beginPath(); bCtx.arc(jp.x - BIGMAP_CW / 2, jp.y - BIGMAP_CH / 2, 6 / bigMapZoom, 0, Math.PI * 2); bCtx.fill(); }
      let rWx = owPlayer.wx, rWy = owPlayer.wy;
      if (currentScene === 'INTERIOR') { const p = owTileToWorld(instanceState.returnCoords.x, instanceState.returnCoords.y); rWx = p.x; rWy = p.y; }
      const pf = worldToFloatTile(rWx, rWy), pp = bigMapProj(pf.x, pf.y);
      bCtx.fillStyle = '#ef4444'; bCtx.beginPath(); bCtx.arc(pp.x - BIGMAP_CW / 2, pp.y - BIGMAP_CH / 2, 7 / bigMapZoom, 0, Math.PI*2); bCtx.fill(); bCtx.strokeStyle = '#ffffff'; bCtx.lineWidth = 2.2 / bigMapZoom; bCtx.stroke();
      bCtx.restore();
    }
    const bigMapCanvasEl = document.getElementById('bigMinimapCanvas');
    function bigMapScreenPos(proj) { return { x: BIGMAP_CW / 2 + bigMapPanX + (proj.x - BIGMAP_CW / 2) * bigMapZoom, y: BIGMAP_CH / 2 + bigMapPanY + (proj.y - BIGMAP_CH / 2) * bigMapZoom }; }
    function updateBigMapBanner(mx, my, tPos, biome) {
      const el = document.getElementById('big-map-zone-name'); if (!el) return;
      let txt = '';
      let ico = '';
      let rWx = owPlayer.wx, rWy = owPlayer.wy;
      if (currentScene === 'INTERIOR') { const p = owTileToWorld(instanceState.returnCoords.x, instanceState.returnCoords.y); rWx = p.x; rWy = p.y; }
      const pf = worldToFloatTile(rWx, rWy), ps = bigMapScreenPos(bigMapProj(pf.x, pf.y));
      if (Math.hypot(mx - ps.x, my - ps.y) <= 12) { txt = 'Votre position'; ico = getZoneIconSVG('joueur'); }
      else {
        const z = ZAAPS_LIST.find(zz => (zz.x === tPos.x && zz.y === tPos.y) || (zz.standX === tPos.x && zz.standY === tPos.y));
        if (z) { txt = zaaps_decouverts[z.id] ? 'Zaap : ' + z.name : 'Zaap inconnu'; ico = getZoneIconSVG('zaap'); }
        else if (biome && BIOME_INFO[biome]) { const cfg = MOB_GROUP_CONFIG[biome]; txt = BIOME_INFO[biome].label + (cfg ? ' \u2014 Niveau ' + cfg.conseille + '+' : ''); ico = getZoneIconSVG(biome); }
      }
      el.innerHTML = ico + txt;
    }
    function bigMapHover(mx, my) {
      const tPos = bigMapToTile(mx, my);
      const tile = worldMap[tPos.y] && worldMap[tPos.y][tPos.x];
      let biome = null;
      if (tile && tile.biome !== 'void') {
        const resolvedTile = tile.biome === 'road' || tile.biome === 'bridge' ? mapZoneResolve(tPos.x, tPos.y) : tile;
        if (resolvedTile && resolvedTile.biome !== 'road' && resolvedTile.biome !== 'bridge') biome = resolvedTile.biome;
      }
      if (biome && biome !== bigMapHiBiome) { buildBigMapHighlight(biome); drawBigMinimap(); }
      else if (!biome && bigMapHiBiome) { bigMapHi = null; bigMapHiBiome = null; drawBigMinimap(); }
      updateBigMapBanner(mx, my, tPos, biome);
    }
    bigMapCanvasEl.addEventListener('pointerdown', e => { if (e.button !== 0) return; bigMapDrag = { id: e.pointerId, x: e.clientX, y: e.clientY }; bigMapCanvasEl.setPointerCapture(e.pointerId); bigMapCanvasEl.style.cursor = 'grabbing'; });
    bigMapCanvasEl.addEventListener('pointermove', e => {
      const rect = bigMapCanvasEl.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * bigMapCanvasEl.width / rect.width, my = (e.clientY - rect.top) * bigMapCanvasEl.height / rect.height;
      if (bigMapDrag && bigMapDrag.id === e.pointerId) {
        bigMapPanX += (e.clientX - bigMapDrag.x) * bigMapCanvasEl.width / rect.width;
        bigMapPanY += (e.clientY - bigMapDrag.y) * bigMapCanvasEl.height / rect.height;
        bigMapDrag.x = e.clientX; bigMapDrag.y = e.clientY;
        drawBigMinimap();
        return;
      }
      bigMapHover(mx, my);
    });
    function stopBigMapDrag(e) { if (!bigMapDrag || bigMapDrag.id !== e.pointerId) return; bigMapDrag = null; bigMapCanvasEl.style.cursor = 'grab'; }
    bigMapCanvasEl.addEventListener('pointerup', stopBigMapDrag);
    bigMapCanvasEl.addEventListener('pointercancel', stopBigMapDrag);
    bigMapCanvasEl.addEventListener('pointerleave', () => { clearBigMapHover(); });
    bigMapCanvasEl.addEventListener('wheel', e => {
      e.preventDefault();
      const rect = bigMapCanvasEl.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * bigMapCanvasEl.width / rect.width, my = (e.clientY - rect.top) * bigMapCanvasEl.height / rect.height;
      const oldZ = bigMapZoom;
      bigMapZoom = Math.max(0.6, Math.min(1.5, bigMapZoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
      if (bigMapZoom !== oldZ) {
        const k = bigMapZoom / oldZ;
        bigMapPanX = mx - BIGMAP_CW / 2 - (mx - BIGMAP_CW / 2 - bigMapPanX) * k;
        bigMapPanY = my - BIGMAP_CH / 2 - (my - BIGMAP_CH / 2 - bigMapPanY) * k;
      }
      drawBigMinimap();
    }, { passive: false });
    document.getElementById('big-minimap-modal').addEventListener('wheel', e => { e.preventDefault(); }, { passive: false });

    function getOverworldTileColor(tile, x, y) {
      const alt = tile.seed > 0.5;
      switch (tile.biome) {
        case 'temple': { const dx = Math.abs(x-TEMPLE_CENTER.x), dy = Math.abs(y-TEMPLE_CENTER.y); if (dx<=2&&dy<=2) return (dx===0&&dy===0)?'#fef08a':'#fde047'; if (dx<=1||dy<=1) return '#fef9c3'; if (dx===TEMPLE_HALF_SIZE||dy===TEMPLE_HALF_SIZE) return '#cbd5e1'; return '#e2e8f0'; }
        case 'champs': return tile.isChalkSlab ? (alt?'#f8fafc':'#f1f5f9') : (tile.isTransition?'#78b01a':(alt?'#65a30d':'#619d0c'));
        case 'bridge': return alt ? '#92400e' : '#85390d';
        case 'road': return (x>=67&&x<=71&&y===68) ? '#e5d4b3' : (alt ? '#d6c49e' : '#d0bd95');
        case 'prairie': return tile.isTransition ? '#74ab18' : (alt ? '#65a30d' : '#5f9a0c');
        case 'foret': return tile.isTransition ? '#1f8a42' : (alt ? '#15803d' : '#147838');
        case 'lac': { const d = Math.hypot((x-y+2)/16.5,(x+y-186)/20.0), w = Math.sin(animTime*2+x*0.55+y*0.55)>0.45; return d<0.45?(w?'#0369a1':'#075985'):(d<0.78?(w?'#38bdf8':'#0284c7'):(alt?'#e7d7a4':'#dcc98f')); }
        case 'cimetiere': return tile.isTransition ? '#4b5563' : (alt ? '#3f3f46' : '#393940');
        case 'white_island': return alt ? '#ffffff' : '#f8fafc';
        default: return '#65a30d';
      }
    }

    function mapTileColor(tile, x, y) {
      const alt = tile.seed > 0.5;
      switch (tile.biome) {
        case 'temple': return (Math.abs(x-TEMPLE_CENTER.x)<=1||Math.abs(y-TEMPLE_CENTER.y)<=1) ? '#fef9c3' : '#e2e8f0';
        case 'champs': return tile.isChalkSlab ? '#f1f5f9' : (tile.isTransition ? '#78b01a' : (alt ? '#7cb518' : '#74ad15'));
        case 'bridge': return alt ? '#92400e' : '#85390d';
        case 'road': return alt ? '#d6c49e' : '#d0bd95';
        case 'prairie': return tile.isTransition ? '#74ab18' : (alt ? '#65a30d' : '#5f9a0c');
        case 'foret': return tile.isTransition ? '#1f8a42' : (alt ? '#15803d' : '#147838');
        case 'lac': { const d = Math.hypot((x-y+2)/16.5,(x+y-186)/20.0); return d<0.45?'#075985':(d<0.78?'#0284c7':(alt?'#e7d7a4':'#dcc98f')); }
        case 'cimetiere': return tile.isTransition ? '#4b5563' : (alt ? '#3f3f46' : '#393940');
        case 'white_island': return alt ? '#ffffff' : '#f8fafc';
        default: return '#65a30d';
      }
    }

    function drawSeamlessDiamond(ctxT, cx, cy, fill) { ctxT.beginPath(); ctxT.moveTo(cx,cy-OW_TILE_H/2); ctxT.lineTo(cx+OW_TILE_W/2,cy); ctxT.lineTo(cx,cy+OW_TILE_H/2); ctxT.lineTo(cx-OW_TILE_W/2,cy); ctxT.closePath(); ctxT.fillStyle=fill; ctxT.fill(); ctxT.strokeStyle=fill; ctxT.lineWidth=1.1; ctxT.stroke(); }

    function drawOverworldScene() {
      updateOverworldPlayer(); updateOverworldMobs(); if (currentScene !== 'OVERWORLD') return; drawDaySkyWithClouds();
      const corners = [{sx:0,sy:0},{sx:owCanvas.width,sy:0},{sx:0,sy:owCanvas.height},{sx:owCanvas.width,sy:owCanvas.height}];
      let minGx=OW_COLS, maxGx=0, minGy=OW_ROWS, maxGy=0;
      for (const c of corners) { const wx=(c.sx-owCanvas.width/2)/owCamera.zoom+owCamera.x, wy=(c.sy-owCanvas.height/2)/owCamera.zoom+owCamera.y, gx=(wx/(OW_TILE_W/2)+wy/(OW_TILE_H/2))/2, gy=(wy/(OW_TILE_H/2)-wx/(OW_TILE_W/2))/2; minGx=Math.min(minGx,gx);maxGx=Math.max(maxGx,gx);minGy=Math.min(minGy,gy);maxGy=Math.max(maxGy,gy); }
      const startX=Math.max(0,Math.floor(minGx)-5), endX=Math.min(OW_COLS-1,Math.ceil(maxGx)+6), startY=Math.max(0,Math.floor(minGy)-5), endY=Math.min(OW_ROWS-1,Math.ceil(maxGy)+6);
      owCtx.save(); owCtx.translate(owCanvas.width/2,owCanvas.height/2); owCtx.scale(owCamera.zoom,owCamera.zoom); owCtx.translate(-owCamera.x,-owCamera.y);
      const drawables=[], pf=worldToFloatTile(owPlayer.wx,owPlayer.wy);
      if (endX>=AUBERGE_BOUNDS.minX-2&&startX<=AUBERGE_BOUNDS.maxX+2&&endY>=AUBERGE_BOUNDS.minY-2&&startY<=AUBERGE_BOUNDS.maxY+2) {
        const doorPos=owTileToWorld(AUBERGE_BOUNDS.maxX,68), inFront=(pf.x>AUBERGE_BOUNDS.maxX&&pf.y>=AUBERGE_BOUNDS.minY-0.5)||(pf.y>AUBERGE_BOUNDS.maxY&&pf.x>=AUBERGE_BOUNDS.minX-0.5);
        drawables.push({depth:inFront?(pf.x+pf.y-1):(pf.x+pf.y+1),y:AUBERGE_BOUNDS.maxY,draw:()=>drawAuberge(owCtx,doorPos.x,doorPos.y)});
      }
      for (let y=startY; y<=endY; y++) for (let x=startX; x<=endX; x++) {
        const tile=worldMap[y][x], {x:wx,y:wy}=owTileToWorld(x,y); if (tile.biome==='void') continue;
        const cR=(x+1>=OW_COLS||worldMap[y][x+1].biome==='void'), cL=(y+1>=OW_ROWS||worldMap[y+1][x].biome==='void');
        if (tile.biome==='bridge') drawBridgeDeck(owCtx,wx,wy,cL,cR); else if(cL||cR) drawIslandCliff(owCtx,wx,wy,cL,cR,tile.biome==='white_island'||tile.biome==='temple');
        drawSeamlessDiamond(owCtx,wx,wy,getOverworldTileColor(tile,x,y));
        if (tile.biome==='bridge'&&[84,87,156,159].includes(x+y)) drawBridgePost(owCtx,wx,wy);
        if (tile.prop==='sun_trigger') drawSunTrigger(owCtx,wx,wy); else if(tile.prop==='flowers') drawSmallFlowers(owCtx,wx,wy,tile.seed); else if(tile.prop==='bush') drawBush(owCtx,wx,wy); else if(tile.prop==='mushroom') drawMushrooms(owCtx,wx,wy); else if(tile.prop==='lilypad') drawLilypad(owCtx,wx,wy,tile.seed);
        if (tile.prop==='zaap'&&tile.zaapObj) drawables.push({depth:x+y,y,draw:()=>drawOverworldZaap(owCtx,wx,wy,tile.zaapObj)});
        else if (tile.prop==='pillar') drawables.push({depth:x+y,y,draw:()=>drawTemplePillar(owCtx,wx,wy)});
        else if (tile.prop==='statue_iop') drawables.push({depth:x+y,y,draw:()=>drawClassStatue(owCtx,wx,wy,'iop')});
        else if (tile.prop==='statue_eniripsa') drawables.push({depth:x+y,y,draw:()=>drawClassStatue(owCtx,wx,wy,'eniripsa')});
        else if (tile.prop==='statue_cra') drawables.push({depth:x+y,y,draw:()=>drawClassStatue(owCtx,wx,wy,'cra')});
        else if (tile.prop==='tree_oak') drawables.push({depth:x+y,y,draw:()=>drawOakTree(owCtx,wx,wy)});
        else if (tile.prop==='tree_pine') drawables.push({depth:x+y,y,draw:()=>drawPineTree(owCtx,wx,wy)});
        else if (tile.prop==='tombstone') drawables.push({depth:x+y,y,draw:()=>drawTombstone(owCtx,wx,wy,tile.seed)});
        else if (tile.prop==='crypt_monument') drawables.push({depth:x+y,y,draw:()=>drawCryptMonument(owCtx,wx,wy)});
        else if (tile.prop==='dead_tree') drawables.push({depth:x+y,y,draw:()=>drawDeadTree(owCtx,wx,wy)});
        else if (tile.prop==='rock') drawables.push({depth:x+y,y,draw:()=>drawBoulder(owCtx,wx,wy,'#94a3b8','#64748b')});
        else if (tile.prop==='rock_mossy') drawables.push({depth:x+y,y,draw:()=>drawBoulder(owCtx,wx,wy,'#64748b','#475569',true)});
        else if (tile.prop==='rock_dark') drawables.push({depth:x+y,y,draw:()=>drawBoulder(owCtx,wx,wy,'#52525b','#27272a')});
        else if (tile.prop==='water_rock') drawables.push({depth:x+y,y,draw:()=>drawWaterRock(owCtx,wx,wy)});
      }
      if (owClickTarget && owClickTarget.alpha > 0) { owCtx.strokeStyle=`rgba(250,204,21,${owClickTarget.alpha})`; owCtx.lineWidth=2; owCtx.beginPath(); owCtx.ellipse(owClickTarget.wx,owClickTarget.wy,13*(1.3-owClickTarget.alpha*0.3),6.5*(1.3-owClickTarget.alpha*0.3),0,0,Math.PI*2); owCtx.stroke(); owClickTarget.alpha=Math.max(0,owClickTarget.alpha-0.025); }
      for (const m of overworldMobs) { if (!m.alive) continue; const mf = worldToFloatTile(m.wx, m.wy); drawables.push({ depth: mf.x + mf.y + 0.04, y: mf.y, draw: () => drawOverworldMob(owCtx, m) }); }
      for (const pj of OVERWORLD_PNJS) { const jf = worldToFloatTile(pj.wx, pj.wy); drawables.push({ depth: jf.x + jf.y + 0.045, y: jf.y, draw: () => drawOverworldPnj(owCtx, pj) }); }
      drawables.push({depth:pf.x+pf.y+0.05,y:pf.y,draw:()=>drawGenericPlayer(owCtx,owPlayer.wx,owPlayer.wy,owPlayer.facing,owPlayer.isMoving,player.tunicColor,player.capeColor)});
      drawables.sort((a,b)=>a.depth-b.depth||a.y-b.y); drawables.forEach(d=>d.draw());
      if (owHoverPlayer) drawCanvasHoverLabel(owCtx, owPlayer.wx, owPlayer.wy, `${player.name} (Niv. ${player.level})`);
      owCtx.restore(); drawMinimap();
    }

    function drawCreatePreview() { const pC=document.getElementById('ccPreviewCanvas'); if(!pC)return; const pCtx=pC.getContext('2d'); pCtx.clearRect(0,0,pC.width,pC.height); const pal=CLOTHING_PALETTES[draftChar.paletteIdx]||CLOTHING_PALETTES[0]; pCtx.save(); pCtx.translate(pC.width/2,pC.height*0.68); pCtx.scale(2.1,2.1); drawGenericPlayer(pCtx,0,0,1,false,pal.tunic,pal.cape); pCtx.restore(); }

    // DESSINS PARTAGÉS
    function drawOverworldZaap(c, cx, cy, z) { const disc=!!zaaps_decouverts[z.id], hov=owHoverTile&&owHoverTile.x===z.x&&owHoverTile.y===z.y; if(z.flash>0)z.flash=Math.max(0,z.flash-0.03); c.fillStyle='rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(cx,cy+3,24,10,0,0,Math.PI*2); c.fill(); c.fillStyle='#475569'; c.beginPath(); c.ellipse(cx,cy,22,9,0,0,Math.PI*2); c.fill(); c.strokeStyle=disc?'#64748b':'#475569'; c.lineWidth=8; c.beginPath(); c.arc(cx,cy-26,17,Math.PI,0); c.lineTo(cx+17,cy); c.moveTo(cx-17,cy-26); c.lineTo(cx-17,cy); c.stroke(); c.fillStyle=disc?`rgba(56,189,248,${0.72+Math.sin(animTime*3)*0.2})`:'rgba(15,23,42,0.55)'; c.beginPath(); c.ellipse(cx,cy-19,12,19,0,0,Math.PI*2); c.fill(); if(hov||disc){const lbl=disc?`🌀 Zaap : ${z.name}`:`❓ Zaap`; c.save(); c.font='bold 11px Segoe UI'; c.textAlign='center'; c.lineJoin='round'; c.lineWidth=3; c.strokeStyle='rgba(15,23,42,0.85)'; c.strokeText(lbl,cx,cy-55); c.fillStyle=disc?'#7dd3fc':'#fde047'; c.fillText(lbl,cx,cy-55); c.restore();} }
    function drawAuberge(c, cx, cy) {
      const fX=cx-64,fY=cy+48,lX=cx-160,lY=cy,rX=cx+96,rY=cy-32,bX=cx,bY=cy-80,hG=38,hU=32,wH=hG+hU;
      c.fillStyle='rgba(0,0,0,0.25)'; c.beginPath(); c.moveTo(lX-8,lY+4); c.lineTo(fX,fY+12); c.lineTo(rX+14,rY+6); c.lineTo(bX,bY); c.closePath(); c.fill();
      c.fillStyle='#f5e6c8'; c.beginPath(); c.moveTo(lX,lY); c.lineTo(fX,fY); c.lineTo(fX,fY-hG); c.lineTo(lX,lY-hG); c.closePath(); c.fill(); c.strokeStyle='#5c2d0c'; c.lineWidth=2; c.stroke();
      c.fillStyle='#fde68a'; c.beginPath(); c.moveTo(fX,fY); c.lineTo(rX,rY); c.lineTo(rX,rY-hG); c.lineTo(fX,fY-hG); c.closePath(); c.fill(); c.stroke();
      const dX=cx+16,dY=cy+8; c.fillStyle='#451a03'; c.beginPath(); c.arc(dX,dY-21,10,Math.PI,0); c.lineTo(dX+10,dY); c.lineTo(dX-10,dY); c.closePath(); c.fill();
      const out=5,uFX=fX,uFY=fY-hG+out*0.5,uLX=lX-out,uLY=lY-hG,uRX=rX+out,uRY=rY-hG;
      c.fillStyle='#fef3c7'; c.beginPath(); c.moveTo(uLX,uLY); c.lineTo(uFX,uFY); c.lineTo(uFX,uFY-hU); c.lineTo(uLX,uLY-hU); c.closePath(); c.fill(); c.stroke();
      c.fillStyle='#fde68a'; c.beginPath(); c.moveTo(uFX,uFY); c.lineTo(uRX,uRY); c.lineTo(uRX,uRY-hU); c.lineTo(uFX,uFY-hU); c.closePath(); c.fill(); c.stroke();
      const eLX=uLX-8,eLY=uLY-hU+4,eFX=uFX,eFY=uFY-hU+6,eRX=uRX+8,eRY=uRY-hU+4,eBX=bX,eBY=bY-wH,rSX=(eLX+eFX)/2+12,rSY=(eLY+eFY)/2-48,rEX=(eBX+eRX)/2-12,rEY=(eBY+eRY)/2-48;
      c.fillStyle='#9a3412'; c.beginPath(); c.moveTo(eLX,eLY); c.lineTo(eFX,eFY); c.lineTo(rSX,rSY); c.closePath(); c.fill(); c.stroke();
      c.fillStyle='#b45309'; c.beginPath(); c.moveTo(eFX,eFY); c.lineTo(eRX,eRY); c.lineTo(rEX,rEY); c.lineTo(rSX,rSY); c.closePath(); c.fill(); c.stroke();
      c.fillStyle='#7c2d12'; c.beginPath(); c.moveTo(eLX,eLY); c.lineTo(eBX,eBY); c.lineTo(eRX,eRY); c.lineTo(rEX,rEY); c.lineTo(rSX,rSY); c.closePath(); c.fill(); c.stroke();
      c.save(); c.font='bold 12px Segoe UI'; c.textAlign='center'; c.fillStyle='#fef08a'; c.fillText("🍺 Auberge d'Incarnam",(rSX+rEX)/2,Math.min(rSY,rEY)-22); c.restore();
    }
    function drawSunTrigger(c, cx, cy) { const p=1+Math.sin(animTime*3)*0.14,r=animTime*0.8; c.save(); c.translate(cx,cy); c.fillStyle='rgba(250,204,21,0.38)'; c.beginPath(); c.ellipse(0,0,20*p,10*p,0,0,Math.PI*2); c.fill(); c.strokeStyle='#fde047'; c.lineWidth=2; for(let i=0;i<8;i++){const a=r+i*Math.PI/4; c.beginPath(); c.moveTo(Math.cos(a)*9*p,Math.sin(a)*9*p*0.52); c.lineTo(Math.cos(a)*15*p,Math.sin(a)*15*p*0.52); c.stroke();} c.fillStyle='#facc15'; c.beginPath(); c.ellipse(0,0,9,4.8,0,0,Math.PI*2); c.fill(); c.restore(); }
    function drawBridgeDeck(ctxT, cx, cy, lS, rS) { const hw=OW_TILE_W/2,hh=OW_TILE_H/2,d=9; if(lS){ctxT.beginPath();ctxT.moveTo(cx-hw,cy);ctxT.lineTo(cx,cy+hh);ctxT.lineTo(cx,cy+hh+d);ctxT.lineTo(cx-hw,cy+d);ctxT.closePath();ctxT.fillStyle='#451a03';ctxT.fill();} if(rS){ctxT.beginPath();ctxT.moveTo(cx+hw,cy);ctxT.lineTo(cx,cy+hh);ctxT.lineTo(cx,cy+hh+d);ctxT.lineTo(cx+hw,cy+d);ctxT.closePath();ctxT.fillStyle='#291202';ctxT.fill();} }
    function drawBridgePost(c, cx, cy) { c.fillStyle='#451a03'; c.fillRect(cx-2,cy-10,4,10); c.fillStyle='#b45309'; c.fillRect(cx-3,cy-11,6,3); }
    function drawClassStatue(c, cx, cy, id) { const cfg=STATUE_CONFIG[id],hw=22,hh=11,pH=14; c.fillStyle='rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(cx,cy+4,24,11,0,0,Math.PI*2); c.fill(); c.beginPath(); c.moveTo(cx-hw,cy); c.lineTo(cx,cy+hh); c.lineTo(cx,cy+hh-pH); c.lineTo(cx-hw,cy-pH); c.closePath(); c.fillStyle='#94a3b8'; c.fill(); c.beginPath(); c.moveTo(cx+hw,cy); c.lineTo(cx,cy+hh); c.lineTo(cx,cy+hh-pH); c.lineTo(cx+hw,cy-pH); c.closePath(); c.fillStyle='#64748b'; c.fill(); c.beginPath(); c.moveTo(cx,cy-hh-pH); c.lineTo(cx+hw,cy-pH); c.lineTo(cx,cy+hh-pH); c.lineTo(cx-hw,cy-pH); c.closePath(); c.fillStyle='#cbd5e1'; c.fill(); c.fillStyle=cfg.accent; c.fillRect(cx-10,cy-6,8,5); c.fillStyle='#e2e8f0'; c.fillRect(cx-7,cy-42,14,26); c.beginPath(); c.arc(cx,cy-49,7,0,Math.PI*2); c.fill(); c.save(); c.font='bold 10px Segoe UI'; c.textAlign='center'; c.fillStyle='#f8fafc'; c.fillText(cfg.label, cx, cy-65); c.restore(); }
    function drawIslandCliff(ctxT, cx, cy, lS, rS, st=false) { const hw=OW_TILE_W/2,hh=OW_TILE_H/2,tH=14,bH=34; if(lS){ctxT.beginPath();ctxT.moveTo(cx-hw,cy);ctxT.lineTo(cx,cy+hh);ctxT.lineTo(cx,cy+hh+tH);ctxT.lineTo(cx-hw,cy+tH);ctxT.closePath();ctxT.fillStyle=st?'#cbd5e1':'#78716c';ctxT.fill();ctxT.beginPath();ctxT.moveTo(cx-hw,cy+tH);ctxT.lineTo(cx,cy+hh+tH);ctxT.lineTo(cx,cy+hh+bH);ctxT.lineTo(cx-hw,cy+bH);ctxT.closePath();ctxT.fillStyle=st?'#64748b':'#44403c';ctxT.fill();} if(rS){ctxT.beginPath();ctxT.moveTo(cx+hw,cy);ctxT.lineTo(cx,cy+hh);ctxT.lineTo(cx,cy+hh+tH);ctxT.lineTo(cx+hw,cy+tH);ctxT.closePath();ctxT.fillStyle=st?'#94a3b8':'#57534e';ctxT.fill();ctxT.beginPath();ctxT.moveTo(cx+hw,cy+tH);ctxT.lineTo(cx,cy+hh+tH);ctxT.lineTo(cx,cy+hh+bH);ctxT.lineTo(cx+hw,cy+bH);ctxT.closePath();ctxT.fillStyle=st?'#475569':'#292524';ctxT.fill();} }
    function drawSmallFlowers(c, cx, cy, s) { c.fillStyle=s<0.14?'#fde047':'#f472b6'; c.beginPath(); c.arc(cx-8,cy-2,2.2,0,Math.PI*2); c.fill(); c.beginPath(); c.arc(cx+6,cy+3,2,0,Math.PI*2); c.fill(); }
    function drawBush(c, cx, cy) { c.fillStyle='#14532d'; c.beginPath(); c.arc(cx-5,cy-4,7,0,Math.PI*2); c.arc(cx+5,cy-4,7,0,Math.PI*2); c.arc(cx,cy-8,8,0,Math.PI*2); c.fill(); }
    function drawMushrooms(c, cx, cy) { c.fillStyle='#fef3c7'; c.fillRect(cx-5,cy-4,3,4); c.fillStyle='#dc2626'; c.beginPath(); c.arc(cx-3.5,cy-5,4,Math.PI,0); c.fill(); }
    function drawLilypad(c, cx, cy, s) { c.fillStyle='#15803d'; c.beginPath(); c.ellipse(cx,cy,9,4.5,0,0.2,Math.PI*1.85); c.lineTo(cx,cy); c.closePath(); c.fill(); if(s<0.045){c.fillStyle='#f472b6';c.beginPath();c.arc(cx-1,cy-2,3,0,Math.PI*2);c.fill();} }
    function drawBoulder(c, cx, cy, lC, dC, m=false) { c.fillStyle='rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(cx,cy+3,16,7,0,0,Math.PI*2); c.fill(); c.fillStyle=lC; c.beginPath(); c.moveTo(cx-13,cy+2); c.lineTo(cx-9,cy-12); c.lineTo(cx+2,cy-15); c.lineTo(cx+13,cy-6); c.lineTo(cx+12,cy+3); c.closePath(); c.fill(); c.fillStyle=dC; c.beginPath(); c.moveTo(cx+2,cy-15); c.lineTo(cx+13,cy-6); c.lineTo(cx+12,cy+3); c.lineTo(cx-2,cy+4); c.closePath(); c.fill(); if(m){c.fillStyle='#22c55e';c.beginPath();c.ellipse(cx-3,cy-11,7,3,-0.2,0,Math.PI*2);c.fill();} }
    function drawWaterRock(c, cx, cy) { const r=16+Math.sin(animTime*2+cx)*2; c.strokeStyle='rgba(224,242,254,0.6)'; c.lineWidth=1.5; c.beginPath(); c.ellipse(cx,cy+1,r,r*0.45,0,0,Math.PI*2); c.stroke(); drawBoulder(c,cx,cy,'#475569','#1e293b'); }
    function drawTemplePillar(c, cx, cy) { c.fillStyle='rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(cx,cy+3,16,8,0,0,Math.PI*2); c.fill(); c.fillStyle='#cbd5e1'; c.fillRect(cx-9,cy-42,18,44); c.fillStyle='#94a3b8'; c.fillRect(cx+2,cy-42,7,44); c.fillStyle='#f8fafc'; c.fillRect(cx-12,cy-47,24,6); c.fillStyle='#facc15'; c.fillRect(cx-9,cy-40,18,3); }
    function drawOakTree(c, cx, cy) { c.fillStyle='rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(cx,cy+3,18,9,0,0,Math.PI*2); c.fill(); c.fillStyle='#78350f'; c.fillRect(cx-4,cy-22,8,24); c.fillStyle='#15803d'; c.beginPath(); c.arc(cx-10,cy-28,13,0,Math.PI*2); c.arc(cx+10,cy-28,13,0,Math.PI*2); c.fill(); c.fillStyle='#22c55e'; c.beginPath(); c.arc(cx,cy-38,16,0,Math.PI*2); c.fill(); }
    function drawPineTree(c, cx, cy) { c.fillStyle='rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(cx,cy+3,16,8,0,0,Math.PI*2); c.fill(); c.fillStyle='#451a03'; c.fillRect(cx-4,cy-16,8,18); c.fillStyle='#064e3b'; c.beginPath(); c.moveTo(cx,cy-58); c.lineTo(cx+18,cy-14); c.lineTo(cx-18,cy-14); c.closePath(); c.fill(); c.fillStyle='#065f46'; c.beginPath(); c.moveTo(cx,cy-66); c.lineTo(cx+14,cy-30); c.lineTo(cx-14,cy-30); c.closePath(); c.fill(); }
    function drawTombstone(c, cx, cy, s) { c.fillStyle='rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(cx,cy+3,13,6,0,0,Math.PI*2); c.fill(); if(s<0.065){c.fillStyle='#71717a';c.fillRect(cx-3,cy-28,6,30);c.fillRect(cx-10,cy-22,20,5);}else{c.fillStyle='#52525b';c.beginPath();c.arc(cx,cy-18,9,Math.PI,0);c.lineTo(cx+9,cy+2);c.lineTo(cx-9,cy+2);c.closePath();c.fill();} }
    function drawCryptMonument(c, cx, cy) { c.fillStyle='rgba(0,0,0,0.4)'; c.beginPath(); c.ellipse(cx,cy+4,20,9,0,0,Math.PI*2); c.fill(); c.fillStyle='#52525b'; c.fillRect(cx-14,cy-26,28,28); c.fillStyle='#71717a'; c.beginPath(); c.moveTo(cx,cy-42); c.lineTo(cx+17,cy-26); c.lineTo(cx-17,cy-26); c.closePath(); c.fill(); }
    function drawDeadTree(c, cx, cy) { c.fillStyle='rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(cx,cy+3,12,6,0,0,Math.PI*2); c.fill(); c.strokeStyle='#44403c'; c.lineWidth=5; c.beginPath(); c.moveTo(cx,cy+2); c.lineTo(cx,cy-34); c.stroke(); c.lineWidth=3; c.beginPath(); c.moveTo(cx,cy-20); c.lineTo(cx-12,cy-34); c.moveTo(cx,cy-25); c.lineTo(cx+13,cy-38); c.stroke(); }

    function drawCanvasHoverLabel(c, cx, cy, text) {
      c.save();
      c.font = 'bold 12px Segoe UI';
      c.textAlign = 'center';
      const width = c.measureText(text).width + 16, height = 22, top = cy - 62;
      c.fillStyle = 'rgba(0,0,0,.72)';
      c.beginPath();
      c.roundRect(cx - width / 2, top, width, height, 5);
      c.fill();
      c.fillStyle = '#fff';
      c.fillText(text, cx, top + 15);
      c.restore();
    }

    function drawGenericPlayer(c, cx, cy, facing, isMoving, tunicCol, capeCol, noShadow = false) {
      const bob = isMoving ? Math.abs(Math.sin(animTime * 2.2)) * -3 : Math.sin(animTime * 1.5) * 1.4;
      if (!noShadow) { c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(cx, cy + 2, 15, 7, 0, 0, Math.PI * 2); c.fill(); }
      c.save(); c.translate(cx, cy - 14 + bob); c.scale(facing, 1);
      c.fillStyle = capeCol || '#7f1d1d'; c.beginPath(); c.moveTo(-9, -10); c.lineTo(-15, 13); c.lineTo(15, 13); c.lineTo(9, -10); c.closePath(); c.fill();
      c.fillStyle = tunicCol || '#dc2626'; c.beginPath(); c.roundRect(-9, -14, 18, 25, 5); c.fill();
      c.fillStyle = '#fde68a'; c.beginPath(); c.arc(0, -23, 10, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#1e293b'; c.beginPath(); c.moveTo(-13, -26); c.lineTo(13, -26); c.lineTo(4, -41); c.closePath(); c.fill();
      c.fillStyle = '#0f172a'; c.fillRect(-3, -25, 2.5, 3); c.fillRect(3, -25, 2.5, 3);
      c.restore();
    }

    // =========================================================================
    // 6. SCÈNE DE COMBAT : TACLE / FUITE & RETRAIT PA / PM
    // =========================================================================
    const combatCanvas = document.getElementById('combatCanvas'), cCtx = combatCanvas.getContext('2d');
    const COMBAT_COLS = 20, COMBAT_ROWS = 14, ISO_W = 72, ISO_H = 36;
    const combatCam = { x: 0, y: 0, zoom: 1 };
    let combatState = null, combatHoverTile = null, combatHoverPlayer = false, isDraggingCombatCam = false, combatHasDragged = false, combatDragButton = null, combatLeftDown = false, combatLeftDragged = false, combatDragStart = { x: 0, y: 0 }, combatCamStart = { x: 0, y: 0 };
    let returnSceneFromCombat = 'OVERWORLD';

    function launchTestCombat() { activeMob = null; returnSceneFromCombat = (currentScene === 'INTERIOR') ? 'INTERIOR' : 'OVERWORLD'; closeAllHudModals(); setScreenVisibility('COMBAT'); resizeCombatCanvas(); initCombatScene(); resetCombatCamera(); }
    function recapFormatDuration(totalSec) {
      const p2 = n => String(n).padStart(2, '0');
      return `${p2(Math.floor(totalSec / 3600))}:${p2(Math.floor((totalSec % 3600) / 60))}:${p2(totalSec % 60)}`;
    }
    const CLASS_ICON_SVG = {
      iop: '<svg viewBox="0 0 96 96" aria-hidden="true"><defs><linearGradient id="iop-steel" x1=".2" y1=".9" x2=".8" y2=".1"><stop stop-color="#738094"/><stop offset=".45" stop-color="#f7f7ee"/><stop offset=".7" stop-color="#c5ccd2"/><stop offset="1" stop-color="#667085"/></linearGradient><radialGradient id="iop-stone"><stop stop-color="#fff8e6"/><stop offset="1" stop-color="#e6d3a5"/></radialGradient></defs><circle cx="48" cy="48" r="46" fill="#f7edcf"/><circle cx="48" cy="48" r="42" fill="#201936" stroke="#f5e8c5" stroke-width="2"/><circle cx="48" cy="48" r="37" fill="none" stroke="#08080b" stroke-width="7" stroke-dasharray="12 5" transform="rotate(-8 48 48)"/><circle cx="48" cy="48" r="32" fill="#73717a" stroke="#302849" stroke-width="2"/><circle cx="48" cy="48" r="28" fill="url(#iop-stone)" stroke="#151219" stroke-width="3"/><path d="M20 63 67 21l11-6-4 13-46 43z" fill="url(#iop-steel)" stroke="#3b4149" stroke-width="2" stroke-linejoin="round"/><path d="m29 67 41-42-34 45z" fill="#eef1ef" opacity=".8"/><path d="m19 62 12 12-10 10-14-12z" fill="#31465a" stroke="#161923" stroke-width="2"/><path d="m14 58 16 15-5 6-17-15z" fill="#d2a54b" stroke="#44351c" stroke-width="2"/><path d="m9 62 16 14m-9-22 16 14" stroke="#5c4727" stroke-width="4"/><path d="m57 59 9-9-3 15 13-6-9 13 13 4-17 1-7 12-1-16-12 5 8-11-11-5z" fill="#f28c00" stroke="#b45309" stroke-width="1.5"/><path d="m48 28 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#fbbf24" opacity=".85"/></svg>',
      cra: '<svg viewBox="0 0 96 96" aria-hidden="true"><defs><radialGradient id="cra-stone"><stop stop-color="#fff7e2"/><stop offset="1" stop-color="#e4d3a7"/></radialGradient></defs><circle cx="48" cy="48" r="46" fill="#f7edcf"/><circle cx="48" cy="48" r="42" fill="#201936" stroke="#f5e8c5" stroke-width="2"/><circle cx="48" cy="48" r="37" fill="none" stroke="#08080b" stroke-width="7" stroke-dasharray="12 5" transform="rotate(7 48 48)"/><circle cx="48" cy="48" r="32" fill="#73717a" stroke="#302849" stroke-width="2"/><circle cx="48" cy="48" r="28" fill="url(#cra-stone)" stroke="#151219" stroke-width="3"/><circle cx="65" cy="36" r="12" fill="none" stroke="#33284a" stroke-width="3"/><circle cx="65" cy="36" r="7" fill="none" stroke="#a53b25" stroke-width="2"/><circle cx="65" cy="36" r="2.5" fill="#a53b25"/><path d="M27 15c26 12 29 54 0 66" fill="none" stroke="#173d20" stroke-width="7" stroke-linecap="round"/><path d="M27 16c19 15 21 49 0 64" fill="none" stroke="#76a14b" stroke-width="2.5"/><path d="M27 17v62" stroke="#f5e8c5" stroke-width="2"/><path d="m17 69 43-43" stroke="#37383a" stroke-width="3.6" stroke-linecap="round"/><path d="m54 28 15-12-7 18-3-7z" fill="#8b0d0b" stroke="#3e1112" stroke-width="1.5"/><path d="m13 65 8 8-8 8-8-8z" fill="#8b0d0b" stroke="#3e1112" stroke-width="1.5"/><path d="m28 56 26-26" stroke="#45464a" stroke-width="3" stroke-linecap="round"/><path d="m50 33 11-9-5 14-2-6z" fill="#8b0d0b"/><path d="m40 44 16-16" stroke="#45464a" stroke-width="2.5" stroke-linecap="round"/><path d="m53 30 8-6-3 10-2-5z" fill="#8b0d0b"/></svg>',
      eniripsa: '<svg viewBox="0 0 96 96" aria-hidden="true"><defs><radialGradient id="eni-stone"><stop stop-color="#fff7e2"/><stop offset="1" stop-color="#e4d3a7"/></radialGradient></defs><circle cx="48" cy="48" r="46" fill="#f7edcf"/><circle cx="48" cy="48" r="42" fill="#201936" stroke="#f5e8c5" stroke-width="2"/><circle cx="48" cy="48" r="37" fill="none" stroke="#08080b" stroke-width="7" stroke-dasharray="12 5" transform="rotate(-9 48 48)"/><circle cx="48" cy="48" r="32" fill="#73717a" stroke="#302849" stroke-width="2"/><circle cx="48" cy="48" r="28" fill="url(#eni-stone)" stroke="#151219" stroke-width="3"/><ellipse cx="46" cy="79" rx="31" ry="5" fill="#584c33" opacity=".35"/><path d="M44 10h10v8l-3 4v39c0 11-18 11-18 0V22l-3-4v-8h14" fill="#79130e" stroke="#401711" stroke-width="2"/><path d="M37 38h14v22c0 7-14 7-14 0z" fill="#f29b13"/><path d="M44 14h10M37 42h14" stroke="#ffc94e" stroke-width="3" stroke-linecap="round"/><path d="M25 35h8v6l3 4v24c0 10-19 10-19 0V45l3-4v-6h5" fill="#17451f" stroke="#302c14" stroke-width="2"/><path d="M19 54h14v15c0 7-14 7-14 0z" fill="#8d9f25"/><path d="M19 49h14" stroke="#d4cb67" stroke-width="3"/><path d="M67 31h8v7l3 4v28c0 10-19 10-19 0V42l3-4v-7h5" fill="#10545c" stroke="#173b3b" stroke-width="2"/><path d="M62 52h14v18c0 7-14 7-14 0z" fill="#77c9c3"/><path d="M62 47h14" stroke="#d2f3df" stroke-width="3"/><circle cx="49" cy="9" r="4" fill="#f6aa19" stroke="#4b2620" stroke-width="1.5"/></svg>'
    };
    Object.assign(CLASS_ICON_SVG, {
      iop: '<svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="44" fill="#f4e8cc" stroke="#1c1a20" stroke-width="4"/><circle cx="48" cy="48" r="38" fill="none" stroke="#29252a" stroke-width="2" stroke-dasharray="2 4"/><circle cx="48" cy="48" r="32" fill="#eee0bf" stroke="#8b7557" stroke-width="2"/><path d="m23 68 42-46 12-6-4 14-42 45z" fill="#dce2e4" stroke="#302c32" stroke-width="2.5" stroke-linejoin="round"/><path d="m29 64 34-37" stroke="#fff9e9" stroke-width="3" stroke-linecap="round"/><path d="m20 63 14 13-9 10-15-14z" fill="#ba3831" stroke="#302c32" stroke-width="2"/><path d="m17 59 18 17-5 5-18-17z" fill="#e1bb68" stroke="#302c32" stroke-width="2"/><path d="m58 60 8-8-2 12 12-5-7 11 12 3-14 3-6 10-2-13-11 5 7-10-10-5z" fill="#f5b52e" stroke="#8c3d1c" stroke-width="1.8" stroke-linejoin="round"/><path d="m61 64 5-2-2 5 5-2-4 5 5 1-7 2-3 5-1-7-5 2 3-5-5-2z" fill="#fff3c4"/></svg>',
      cra: '<svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="44" fill="#f4e8cc" stroke="#1c1a20" stroke-width="4"/><circle cx="48" cy="48" r="38" fill="none" stroke="#29252a" stroke-width="2" stroke-dasharray="2 4"/><circle cx="48" cy="48" r="32" fill="#eee0bf" stroke="#8b7557" stroke-width="2"/><path d="M24 18c30 13 32 47 0 60" fill="none" stroke="#355d32" stroke-width="7" stroke-linecap="round"/><path d="M24 18c22 16 24 44 0 60" fill="none" stroke="#9bbd62" stroke-width="2.5"/><path d="M24 18v60" stroke="#493a29" stroke-width="2"/><path d="m20 70 48-48m-39 49 34-34m-25 34 22-22" fill="none" stroke="#594d3b" stroke-width="3.2" stroke-linecap="round"/><path d="m62 25 14-12-6 18-3-7zM48 38l13-10-5 16-3-6zM38 52l12-9-4 15-3-6z" fill="#a6372e" stroke="#3b2b24" stroke-width="1.5" stroke-linejoin="round"/><path d="m15 66 8 8-8 8-8-8z" fill="#a6372e" stroke="#3b2b24" stroke-width="1.5"/></svg>',
      eniripsa: '<svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="44" fill="#f4e8cc" stroke="#1c1a20" stroke-width="4"/><circle cx="48" cy="48" r="38" fill="none" stroke="#29252a" stroke-width="2" stroke-dasharray="2 4"/><circle cx="48" cy="48" r="32" fill="#eee0bf" stroke="#8b7557" stroke-width="2"/><path d="M22 35h13v6l3 5v25a9 9 0 0 1-18 0V46l3-5z" fill="#4e733f" stroke="#302c32" stroke-width="2"/><path d="M21 53h18v16a9 9 0 0 1-18 0z" fill="#9bbd62"/><path d="M21 49h18" stroke="#e9ddab" stroke-width="3"/><path d="M43 23h13v7l-3 4v38a10 10 0 0 1-20 0V34l-3-4v-7h13" fill="#a43c30" stroke="#302c32" stroke-width="2"/><path d="M35 48h18v24a10 10 0 0 1-18 0z" fill="#e7a847"/><path d="M35 44h18" stroke="#f5d686" stroke-width="3"/><path d="M68 35h12v6l3 5v25a9 9 0 0 1-18 0V46l3-5z" fill="#4b7580" stroke="#302c32" stroke-width="2"/><path d="M65 53h18v16a9 9 0 0 1-18 0z" fill="#8dc4bf"/><path d="M65 49h18" stroke="#d9efdf" stroke-width="3"/><path d="m44 57 4 4 7-8" fill="none" stroke="#fff5da" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    });
    function classIconHtml(classId) {
      const c = classesData[classId];
      const svg = CLASS_ICON_SVG[classId] || CLASS_ICON_SVG.iop;
      return `<span class="recap-icon-badge class-emblem"${c ? ` title="${c.name}"` : ''}>${svg}</span>`;
    }
    const DEATH_ICON_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6c4.6 0 7.8 3 7.8 7.2 0 2.4-1.1 4.1-2.7 5.2-.7.5-1 1-1 1.7v1.4c0 .8-.7 1.5-1.5 1.5H9.4c-.8 0-1.5-.7-1.5-1.5v-1.4c0-.7-.3-1.2-1-1.7-1.6-1.1-2.7-2.8-2.7-5.2 0-4.2 3.2-7.2 7.8-7.2z" fill="#f6f1e2" stroke="#2c2216" stroke-width="1.2" stroke-linejoin="round"/><ellipse cx="9.2" cy="10" rx="1.9" ry="2.2" fill="#2c2216"/><ellipse cx="14.8" cy="10" rx="1.9" ry="2.2" fill="#2c2216"/><path d="M12 12.4l1.1 1.9h-2.2l1.1-1.9z" fill="#2c2216"/><path d="M9.6 17.4h4.8v2.2H9.6z" fill="#f6f1e2" stroke="#2c2216" stroke-width=".9"/><path d="M10.8 17.4v2.2M12 17.4v2.2M13.2 17.4v2.2" stroke="#2c2216" stroke-width=".8"/></svg>';
    function deathIconHtml() {
      return `<span class="recap-icon-badge" title="Perdant">${DEATH_ICON_SVG}</span>`;
    }
    function itemBadges(drops) {
      if (!drops || !drops.length) return '<span class="recap-empty-cell">—</span>';
      return drops.map(d => `<span class="recap-item-badge" title="${escapeHtml(d.name)}">${d.icon}${d.qty > 1 ? `<span class="recap-item-qty">\u00d7${d.qty}</span>` : ''}</span>`).join('');
    }
    function recapDurationLine() {
      const rounds = combatState ? (combatState.rounds || 1) : 1;
      const dur = combatState ? Math.max(0, Math.round((Date.now() - combatState.startedAt) / 1000)) : 0;
      return `Durée : ${recapFormatDuration(dur)} (${rounds} tour${rounds > 1 ? 's' : ''})`;
    }
    function showCombatRecapPanel(rw, gainedLoot) {
      document.getElementById('recap-title').textContent = '🏆 Victoire';
      document.getElementById('recap-duration').textContent = recapDurationLine();
      const pctBefore = Math.min(100, Math.round((combatState ? combatState.xpBefore : player.xp) / (combatState ? combatState.xpToNextBefore : player.xpToNext) * 100));
      const pctAfter = Math.min(100, Math.round(player.xp / player.xpToNext * 100));
      const cls = getCurrentClass();
      document.getElementById('recap-winners').innerHTML =
        `<tr><td><span class="recap-name">${escapeHtml(player.name)} (${cls.name})</span></td><td>${player.level}</td><td><div class="recap-xp-cell"><div class="recap-xp-bar"><div class="recap-xp-fill-base" style="width:${pctBefore}%"></div><div class="recap-xp-fill-gain" style="left:${pctBefore}%;width:${Math.max(0, pctAfter - pctBefore)}%"></div></div><span class="recap-xp-val">+${rw.xp}</span></div></td><td style="color:#b45309;">+${rw.kamas}</td><td><div class="recap-item-icons">${itemBadges(gainedLoot)}</div></td></tr>`;
      const lost = (rw.members && rw.members.length) ? rw.members : (combatState && combatState.enemies ? combatState.enemies.map(e => ({ name: e.name, type: e.type, level: e.level, drops: [] })) : []);
      document.getElementById('recap-losers').innerHTML = lost.length ? lost.map(m => {
        return `<tr><td>${deathIconHtml()} <span class="recap-name">${escapeHtml(m.name)}</span></td><td>${m.level || '—'}</td><td class="recap-empty-cell">0</td><td class="recap-empty-cell">0</td><td class="recap-empty-cell">—</td></tr>`;
      }).join('') : '<tr><td colspan="5" class="recap-empty-cell">—</td></tr>';
      document.getElementById('combat-recap-overlay').classList.add('open');
    }
    function showCombatDefeatPanel() {
      if (!combatState) return;
      document.getElementById('recap-title').textContent = '💀 Défaite';
      document.getElementById('recap-duration').textContent = recapDurationLine();
      const survivors = combatState.enemies.filter(e => e.hp > 0);
      document.getElementById('recap-winners').innerHTML = survivors.map((e, i) => {
        return `<tr><td>${i === 0 ? '👑 ' : ''}<span class="recap-name">${escapeHtml(e.name)}</span></td><td>${e.level}</td><td class="recap-empty-cell">0</td><td class="recap-empty-cell">0</td><td class="recap-empty-cell">—</td></tr>`;
      }).join('') || '<tr><td colspan="5" class="recap-empty-cell">—</td></tr>';
      document.getElementById('recap-losers').innerHTML = `<tr><td>${deathIconHtml()} <span class="recap-name">${escapeHtml(player.name)} (${getCurrentClass().name})</span></td><td>${player.level}</td><td class="recap-empty-cell">0</td><td class="recap-empty-cell">0</td><td class="recap-empty-cell">—</td></tr>`;
      combatState.defeatPending = true;
      document.getElementById('combat-recap-overlay').classList.add('open');
    }
    function closeCombatRecap() {
      document.getElementById('combat-recap-overlay').classList.remove('open');
      const wasDefeat = combatState && combatState.defeatPending;
      exitCombatToOverworld();
      if (wasDefeat) { activeMob = null; spawnPlayerAtClassStatue(player.classId); addChatMessage('💀 Tu te réveilles au Temple Céleste...', '#94a3b8'); }
    }
    function abandonCombat() {
      if (!combatState || combatState.combatEnded) return;
      combatState.combatEnded = true;
      addCombatLog('🏳️ Abandon du combat !', '#ef4444');
      setChatChannel('system');
      setTimeout(showCombatDefeatPanel, 500);
    }

    function exitCombatToOverworld() {
      if (combatState && combatState.playerFighter) player.hp = Math.max(1, Math.min(getPlayerMaxHp(), combatState.playerFighter.hp));
      addCombatLog('— Fin du combat —', '#fbbf24');
      combatState = null;
      renderCombatTargetPanel();
      const ro = document.getElementById('combat-recap-overlay'); if (ro) ro.classList.remove('open');
      setScreenVisibility(returnSceneFromCombat); resizeOverworldCanvas(); resizeInteriorCanvas(); updateHudAll();
    }
    function resizeCombatCanvas() { if (currentScene !== 'COMBAT') return; combatCanvas.width = combatCanvas.clientWidth; combatCanvas.height = combatCanvas.clientHeight; }
    function resetCombatCamera() { if (combatState && combatState.centre) { const p = combatTileToWorld(combatState.centre.x, combatState.centre.y); combatCam.x = p.x; combatCam.y = p.y; } else { combatCam.x = 0; combatCam.y = 0; } combatCam.zoom = EXPLORATION_ZOOM; }
    function addCombatLog(msg, color = '#cbd5e1') {
      chatHistory.combat.push({ text: String(msg), color });
      if (chatHistory.combat.length > 150) chatHistory.combat.shift();
      if (activeChatChannel === 'combat') renderChatMessages();
    }

    const COMBAT_FORMATIONS = [
      { name: 'en ligne', offsets: [[0,1],[0,2],[0,3],[0,4],[1,2],[2,2],[-1,2],[-2,2]] },
      { name: 'en cercle', offsets: [[0,-2],[1,-1],[2,0],[2,1],[1,2],[0,2],[-1,-1],[-2,0]] },
      { name: 'dispers\u00e9e', offsets: [[-2,-2],[2,-2],[-3,1],[3,1],[-1,3],[2,-1],[-2,2],[1,-3]] },
      { name: 'en retrait', offsets: [[-1,2],[1,2],[-2,3],[2,3],[0,3],[-1,4],[1,4],[0,5]] }
    ];
    function buildCombatArena() {
      const pT = (worldMap.length && owPlayer) ? (worldToTile(owPlayer.wx, owPlayer.wy, OW_COLS, OW_ROWS) || { x: Math.floor(OW_COLS / 2), y: Math.floor(OW_ROWS / 2) }) : { x: 6, y: 3 };
      const mT = (activeMob && worldMap.length) ? (worldToTile(activeMob.wx, activeMob.wy, OW_COLS, OW_ROWS) || pT) : pT;
      const cx = Math.round((pT.x + mT.x) / 2), cy = Math.round((pT.y + mT.y) / 2);
      const ox = Math.max(0, Math.min(Math.max(0, OW_COLS - COMBAT_COLS), cx - Math.floor(COMBAT_COLS / 2)));
      const oy = Math.max(0, Math.min(Math.max(0, OW_ROWS - COMBAT_ROWS), cy - Math.floor(COMBAT_ROWS / 2)));
      const map = [], grid = [];
      for (let y = 0; y < COMBAT_ROWS; y++) {
        const row = [], grow = [];
        for (let x = 0; x < COMBAT_COLS; x++) {
          const cell = (worldMap[oy + y] && worldMap[oy + y][ox + x]) ? worldMap[oy + y][ox + x] : null;
          row.push(cell ? { biome: cell.biome, prop: cell.prop || '', walkable: cell.walkable !== false } : { biome: 'prairie', prop: '', walkable: true });
          grow.push(cell && cell.walkable === false ? 1 : 0);
        }
        map.push(row); grid.push(grow);
      }
      const formation = COMBAT_FORMATIONS[Math.floor(Math.random() * COMBAT_FORMATIONS.length)];
      return { map, grid, formation, formationName: formation.name,
        pTile: { x: Math.min(COMBAT_COLS - 1, Math.max(0, pT.x - ox)), y: Math.min(COMBAT_ROWS - 1, Math.max(0, pT.y - oy)) },
        mTile: { x: Math.min(COMBAT_COLS - 1, Math.max(0, mT.x - ox)), y: Math.min(COMBAT_ROWS - 1, Math.max(0, mT.y - oy)) },
        cx: Math.round((pT.x + mT.x) / 2) - ox, cy: Math.round((pT.y + mT.y) / 2) - oy };
    }
    function collectSpawnCells(grid, anchor, offsets, count, exclude) {
      const seen = new Set(), out = [];
      const add = (x, y) => {
        const k = x + ',' + y;
        if (x < 0 || y < 0 || x >= COMBAT_COLS || y >= COMBAT_ROWS || seen.has(k)) return;
        seen.add(k);
        if (grid[y][x] === 1) return;
        if (exclude && exclude.has(k)) return;
        out.push({ x, y });
      };
      (offsets || []).forEach(o => add(anchor.x + o[0], anchor.y + o[1]));
      const q = [[anchor.x, anchor.y]], visited = new Set([anchor.x + ',' + anchor.y]);
      while (q.length && out.length < count) {
        const [cx, cy] = q.shift();
        for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const nx = cx + dx, ny = cy + dy, k = nx + ',' + ny;
          if (nx < 0 || ny < 0 || nx >= COMBAT_COLS || ny >= COMBAT_ROWS || visited.has(k)) continue;
          visited.add(k);
          if (grid[ny][nx] === 1) continue;
          if (out.length < count && !out.some(c => c.x === nx && c.y === ny)) out.push({ x: nx, y: ny });
          q.push([nx, ny]);
        }
      }
      return out.slice(0, count);
    }
    function initCombatScene() {
      const cls = getCurrentClass(), maxHp = getPlayerMaxHp(), maxPa = getTotalPA(), maxPm = getTotalPM();
      addCombatLog('— Début du combat —', '#fbbf24');
      const arena = buildCombatArena();
      const members = activeMob && Array.isArray(activeMob.members) && activeMob.members.length ? activeMob.members.slice(0, MOB_MAX_MEMBERS) : [{ type: 'bouftou', level: 3 }];
      const redCells = collectSpawnCells(arena.grid, arena.mTile, arena.formation.offsets, 8, null);
      const redShuffled = (redCells.length ? redCells : (arena.mTile ? [arena.mTile] : [])).slice().sort(() => Math.random() - 0.5);
      if (!redShuffled.length) redShuffled.push({ x: 0, y: 0 });
      const redKeys = new Set(redCells.map(c => c.x + ',' + c.y));
      const enemies = members.map((mb, i) => {
        const d = getMobMemberDef(mb.type, mb.level), es = redShuffled[i % redShuffled.length];
        return { name: d.name, type: mb.type, level: d.level, x: es.x, y: es.y, renderX: es.x, renderY: es.y,
          hp: d.hp, maxHp: d.hp, hoverDisplayHp: d.hp, shield: 0, pa: d.pa, maxPa: d.pa, pm: d.pm, maxPm: d.pm, dmg: d.dmg, init: d.init,
          tacle: d.tacle, fuite: d.fuite, elemRes: d.elemRes, retrait_pa: 12, res_pa: 12, retrait_pm: 12, res_pm: 12, hitFlash: 0, xpShare: 0, kamasShare: 0 };
      });
      const blueCells = collectSpawnCells(arena.grid, arena.pTile, arena.formation.offsets, 8, redKeys);
      if (blueCells.length) arena.pTile = blueCells[0];
      const combatRewards = { xp: 0, kamas: 0, drops: [], members: [], mob: activeMob || null };
      if (activeMob && Array.isArray(activeMob.members)) {
        updateGroupRewards(activeMob);
        combatRewards.xp = activeMob.xpGain; combatRewards.kamas = activeMob.kamasGain;
        const rawXsum = enemies.reduce((s, e) => s + getMobMemberDef(e.type, e.level).xp, 0) || 1;
        const rawKsum = enemies.reduce((s, e) => s + getMobMemberDef(e.type, e.level).kamas, 0) || 1;
        let accX = 0, accK = 0;
        enemies.forEach((e, i) => {
          const isLast = i === enemies.length - 1;
          e.xpShare = isLast ? (combatRewards.xp - accX) : Math.round(combatRewards.xp * getMobMemberDef(e.type, e.level).xp / rawXsum);
          e.kamasShare = isLast ? (combatRewards.kamas - accK) : Math.round(combatRewards.kamas * getMobMemberDef(e.type, e.level).kamas / rawKsum);
          accX += e.xpShare; accK += e.kamasShare;
        });
      } else { enemies[0].xpShare = 60; enemies[0].kamasShare = 25; combatRewards.xp = 60; combatRewards.kamas = 25; }
      combatState = {
        grid: arena.grid, map: arena.map, centre: { x: arena.cx, y: arena.cy }, phase: 'PLACEMENT',
        startedAt: Date.now(), rounds: 1, xpBefore: player.xp, xpToNextBefore: player.xpToNext, turn: 'PLAYER', selectedSpell: null, activeMove: null, combatEnded: false, floatingTexts: [], reachableTiles: new Set(), spellRangeTiles: new Set(), zoneHoverTiles: new Set(), activeEnemy: null, turnOrder: [],
        spawnCells: { blue: blueCells, red: redCells },
        playerFighter: {
          name: `${player.name} (${cls.name} Niv.${player.level})`, icon: cls.icon, x: arena.pTile.x, y: arena.pTile.y, renderX: arena.pTile.x, renderY: arena.pTile.y,
          hp: maxHp, maxHp, hoverDisplayHp: maxHp, shield: 0, pa: maxPa, maxPa, pm: maxPm, maxPm, init: getInitiative(),
          tacle: getTacle(), fuite: getFuite(), resTerre: getResElem('Terre'), resFeu: getResElem('Feu'), resEau: getResElem('Eau'), resAir: getResElem('Air'), retrait_pa: getRetraitPA(), res_pa: getResPA(), retrait_pm: getRetraitPM(), res_pm: getResPM(), hitFlash: 0
        },
        enemies,
        enemyQueue: [], rewards: combatRewards
      };
      combatState.turnOrder = buildTurnOrder();
      document.getElementById('combat-banner-text').textContent = 'Formation ' + arena.formationName + ' : clique une case bleue pour placer ton personnage, puis sur Pr\u00eat.';
      showTurnNotice('📍 Phase de placement');
      beginTurnTimer();
      addCombatLog('\u2694\uFE0F Combat ! (Tacle:' + combatState.playerFighter.tacle + ' | Fuite:' + combatState.playerFighter.fuite + ')', '#facc15');
      addCombatLog('📍 Choisis ta case de placement (bleue), puis clique sur Pr\u00eat.', '#38bdf8');
      updateCombatUI();
    }

      
    function aliveEnemies() { return combatState.enemies.filter(e => e.hp > 0); }
    function enemyOccupied(x, y) { return combatState && combatState.enemies.some(e => e.hp > 0 && e.x === x && e.y === y); }
    function getBlockedGrid(grid) { return grid.map((row, y) => row.map((v, x) => (v === 1 || enemyOccupied(x, y)) ? 1 : 0)); }

    function resolveTacleCheck(mover, tackler, destX, destY) {
      const distBefore = Math.abs(mover.x - tackler.x) + Math.abs(mover.y - tackler.y);
      const distAfter = Math.abs(destX - tackler.x) + Math.abs(destY - tackler.y);
      if (distBefore !== 1 || distAfter <= 1) return true;
      const rawP = mover.fuite <= 0 ? (tackler.tacle > 0 ? 0.90 : 0.10) : (tackler.tacle / mover.fuite) * 0.5;
      const prob = Math.min(0.90, Math.max(0.10, rawP)), pct = Math.round(prob * 100);
      if (Math.random() < prob) {
        mover.pm = 0; addCombatFloatingText('🛡️ Taclé !', mover.x, mover.y, '#f87171');
        addCombatLog(`🛡️ ${mover.name} taclé par ${tackler.name} ! (${pct}%)`, '#f87171'); return false;
      } else {
        addCombatFloatingText('🏃 Esquive !', mover.x, mover.y, '#4ade80');
        addCombatLog(`🏃 ${mover.name} fuit le tacle (${pct}%)`, '#4ade80'); return true;
      }
    }

    function applyPointRemoval(caster, target, type, attemptCount) {
      let removed = 0;
      const retrait = (type === 'PA') ? caster.retrait_pa : caster.retrait_pm;
      const esquive = (type === 'PA') ? target.res_pa : target.res_pm;
      const maxPts  = (type === 'PA') ? target.maxPa : target.maxPm;
      for (let i = 0; i < attemptCount; i++) {
        const cur = (type === 'PA') ? target.pa : target.pm; if (cur <= 0) break;
        const rawP = esquive <= 0 ? (retrait > 0 ? 0.90 : 0.10) : (retrait / esquive) * (cur / maxPts) * 0.5;
        const prob = Math.min(0.90, Math.max(0.10, rawP)), pct = Math.round(prob * 100);
        if (Math.random() < prob) {
          if (type === 'PA') target.pa -= 1; else target.pm -= 1;
          removed++; addCombatLog(`  • ${type} #${i+1} retiré (${pct}%) -> Reste ${type==='PA'?target.pa:target.pm}`, type==='PA'?'#fde047':'#4ade80');
        } else addCombatLog(`  • ${type} #${i+1} esquivé (${pct}%)`, '#94a3b8');
      }
      if (removed > 0) addCombatFloatingText(`-${removed} ${type}`, target.x, target.y, type==='PA'?'#fde047':'#4ade80');
      else if (attemptCount > 0) addCombatFloatingText(`Esquive ${type}`, target.x, target.y, '#cbd5e1');
      return removed;
    }

    function pushFighterAway(caster, target, tiles) {
      let moved = 0;
      const dx = target.x - caster.x, dy = target.y - caster.y;
      const dirx = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0;
      const diry = dirx ? 0 : Math.sign(dy);
      if (!dirx && !diry) return 0;
      for (let s = 0; s < tiles; s++) {
        const blocked = getBlockedGrid(combatState.grid);
        const nx = target.x + dirx, ny = target.y + diry;
        if (nx < 0 || ny < 0 || nx >= COMBAT_COLS || ny >= COMBAT_ROWS || blocked[ny][nx] === 1) break;
        if (combatState.playerFighter && nx === combatState.playerFighter.x && ny === combatState.playerFighter.y) break;
        target.x = nx; target.y = ny; target.renderX = nx; target.renderY = ny; moved++;
      }
      if (moved) { addCombatFloatingText('Repoussé', target.x, target.y, '#fbbf24'); addCombatLog(`💨 ${target.name} est repoussé.`, '#fbbf24'); }
      return moved;
    }

    function spellZoneDamageMultiplier(center, x, y) {
      if (!center) return 1;
      const distance = Math.abs(x - center.x) + Math.abs(y - center.y);
      return Math.max(0.5, 1 - distance * 0.1);
    }

    function findCombatAStar(sx, sy, gx, gy, grid, bx, by) {
      if (gx<0||gx>=COMBAT_COLS||gy<0||gy>=COMBAT_ROWS||grid[gy][gx]===1||(gx===bx&&gy===by)) return null;
      if (sx===gx && sy===gy) return [{ x:sx, y:sy }];
      const key=(x,y)=>`${x},${y}`, open=[{x:sx,y:sy}], came={}, g={[key(sx,sy)]:0}, f={[key(sx,sy)]:Math.abs(sx-gx)+Math.abs(sy-gy)}, closed=new Set();
      while (open.length>0) {
        open.sort((a,b)=>(f[key(a.x,a.y)]??1e9)-(f[key(b.x,b.y)]??1e9));
        const cur=open.shift(), ck=key(cur.x,cur.y);
        if (cur.x===gx && cur.y===gy) { const p=[]; let n=cur; while(n){p.unshift({x:n.x,y:n.y});n=came[key(n.x,n.y)];} return p; }
        closed.add(ck);
        for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const nx=cur.x+dx, ny=cur.y+dy; if(nx<0||nx>=COMBAT_COLS||ny<0||ny>=COMBAT_ROWS||grid[ny][nx]===1||(nx===bx&&ny===by)) continue;
          const nk=key(nx,ny); if(closed.has(nk)) continue; const tg=g[ck]+1;
          if(tg<(g[nk]??1e9)){ came[nk]=cur; g[nk]=tg; f[nk]=tg+Math.abs(nx-gx)+Math.abs(ny-gy); if(!open.some(o=>o.x===nx&&o.y===ny)) open.push({x:nx,y:ny}); }
        }
      }
      return null;
    }

    function computeCombatReachable() {
      if (!combatState) return;
      const { grid, playerFighter: pf } = combatState; combatState.reachableTiles.clear();
      if (combatState.phase !== 'FIGHT' || combatState.turn !== 'PLAYER' || pf.pm <= 0) return;
      const blocked = getBlockedGrid(grid);
      for (let y=0;y<COMBAT_ROWS;y++) for (let x=0;x<COMBAT_COLS;x++) {
        if (Math.abs(x-pf.x)+Math.abs(y-pf.y)>pf.pm) continue;
        const p = findCombatAStar(pf.x,pf.y,x,y,blocked,-1,-1);
        if (p && p.length-1>0 && p.length-1<=pf.pm) combatState.reachableTiles.add(`${x},${y}`);
      }
    }

    function getSpellZoneCells(caster, tx, ty, sp) {
      const cells = new Set(), z = sp && sp.zone;
      const add = (x, y) => { if (x >= 0 && x < COMBAT_COLS && y >= 0 && y < COMBAT_ROWS) cells.add(`${x},${y}`); };
      if (!z) { add(tx, ty); return cells; }
      let cx = tx, cy = ty;
      if (z.center === 'self' && caster) { cx = caster.x; cy = caster.y; }
      if (z.type === 'cross') {
        for (let k = -z.size; k <= z.size; k++) { add(cx + k, cy); add(cx, cy + k); }
      } else if (z.type === 'circle') {
        if (z.size === Infinity) { for (let y = 0; y < COMBAT_ROWS; y++) for (let x = 0; x < COMBAT_COLS; x++) add(x, y); }
        else for (let dy = -z.size; dy <= z.size; dy++) for (let dx = -z.size; dx <= z.size; dx++) if (Math.abs(dx) + Math.abs(dy) <= z.size) add(cx + dx, cy + dy);
      } else if (z.type === 'line') {
        const dx = caster ? Math.sign(tx - caster.x) : 0, dy = caster ? Math.sign(ty - caster.y) : 0;
        if (!dx && !dy) add(tx, ty);
        else if (z.size === Infinity) {
          for (let x = tx, y = ty; x >= 0 && x < COMBAT_COLS && y >= 0 && y < COMBAT_ROWS; x += dx, y += dy) add(x, y);
        } else for (let k = 0; k < z.size; k++) add(tx + dx * k, ty + dy * k);
      }
      return cells;
    }

    function computeCombatSpellRange() {
      if (!combatState) return;
      combatState.spellRangeTiles.clear(); if (combatState.zoneHoverTiles) combatState.zoneHoverTiles.clear(); else combatState.zoneHoverTiles = new Set(); const { selectedSpell, playerFighter: pf, grid } = combatState;
      if (!selectedSpell || combatState.phase !== 'FIGHT' || combatState.turn !== 'PLAYER') return;
      const spLvlR = player.spellLevels[selectedSpell.id] || 1, po = spellPoRange(selectedSpell, spLvlR);
      const effMaxR = po[1] + (selectedSpell.mod ? getBonusPortee() + getBuffVal(pf, 'po') : 0);
      for (let y=0;y<COMBAT_ROWS;y++) for (let x=0;x<COMBAT_COLS;x++) {
        if (grid[y][x] === 1) continue; const d = Math.abs(pf.x-x)+Math.abs(pf.y-y);
        if (selectedSpell.lineOnly && x !== pf.x && y !== pf.y) continue;
        if (d >= po[0] && d <= effMaxR) combatState.spellRangeTiles.add(`${x},${y}`);
      }
    }

    function toggleCombatSpell(id) {
      if (!combatState || combatState.phase !== 'FIGHT' || combatState.turn!=='PLAYER' || combatState.activeMove || combatState.combatEnded) return;
      const sp = getCurrentClass().spells.find(s => s.id === id);
      if (!sp || player.level < sp.obtainLevel || combatState.playerFighter.pa < spellCost(sp, player.spellLevels[id] || 1)) return;
      combatState.selectedSpell = (combatState.selectedSpell && combatState.selectedSpell.id === id) ? null : sp;
      computeCombatSpellRange(); updateCombatUI();
    }
    function cancelCombatSpell() { if (!combatState || !combatState.selectedSpell) return; combatState.selectedSpell = null; computeCombatSpellRange(); updateCombatUI(); }

    function getCombatHoveredFighter() {
      if (!combatState || !combatHoverTile) return null;
      const matchesTile = fighter => Math.round(fighter.renderX) === combatHoverTile.x && Math.round(fighter.renderY) === combatHoverTile.y;
      if (matchesTile(combatState.playerFighter)) return combatState.playerFighter;
      return combatState.enemies.find(enemy => enemy.hp > 0 && matchesTile(enemy)) || null;
    }

    function renderCombatTargetPanel() {
      const wrap = document.getElementById('hud-hotbar-wrap');
      const panel = document.getElementById('combat-target-panel');
      if (!wrap || !panel) return;
      const fighter = currentScene === 'COMBAT' ? getCombatHoveredFighter() : null;
      wrap.classList.toggle('target-info', !!fighter);
      if (!fighter) { panel.innerHTML = ''; return; }
      const isPlayer = fighter === combatState.playerFighter;
      const name = isPlayer ? `${player.name} (Niv. ${player.level})` : fighter.name;
      const buffs = fighterBuffs(fighter).map(buff => {
        const label = BUFF_LABELS[buff.key] ? BUFF_LABELS[buff.key](buff.val) : `${buff.key} ${buff.val > 0 ? '+' : ''}${buff.val}`;
        return `${label} (${buff.turns} tour${buff.turns === 1 ? '' : 's'})`;
      });
      const states = buffs.length ? buffs.join(' · ') : 'Aucun bonus ou malus actif';
      const stat = (label, value) => `<span class="combat-target-stat">${label} : ${value}</span>`;
      const elementalResistance = elem => {
        if (isPlayer) return fighter['res' + elem] || 0;
        if (fighter.elemRes && fighter.elemRes.strong === elem) return 25;
        if (fighter.elemRes && fighter.elemRes.weak === elem) return -25;
        return 0;
      };
      panel.innerHTML = `<div class="combat-target-heading">${escapeHtml(name)}</div>`
        + '<div class="combat-target-stats">'
        + stat('PA', `${fighter.pa} / ${fighter.maxPa}`)
        + stat('PM', `${fighter.pm} / ${fighter.maxPm}`)
        + stat('Terre', `${elementalResistance('Terre')}%`)
        + stat('Feu', `${elementalResistance('Feu')}%`)
        + stat('Eau', `${elementalResistance('Eau')}%`)
        + stat('Air', `${elementalResistance('Air')}%`)
        + stat('Retrait PA', fighter.retrait_pa || 0)
        + stat('Rés. PA', fighter.res_pa || 0)
        + stat('Retrait PM', fighter.retrait_pm || 0)
        + stat('Rés. PM', fighter.res_pm || 0)
        + stat('Bouclier', fighter.shield || 0)
        + '</div><div class="combat-target-state">États : ' + escapeHtml(states) + '</div>';
    }

    function updateCombatUI() {
      if (!combatState) return;
      const { playerFighter: pf, turn, phase } = combatState;
      const idle = combatState.combatEnded || (phase === 'FIGHT' && (turn !== 'PLAYER' || !!combatState.activeMove));
      const mainBtn = document.getElementById('btn-end-turn');
      mainBtn.disabled = idle;
      mainBtn.textContent = phase === 'PLACEMENT' ? 'Prêt' : 'Fin de tour';
      document.getElementById('btn-abandon').disabled = combatState.combatEnded || (phase === 'FIGHT' && !!combatState.activeMove);
      const banner = document.getElementById('combat-banner');
      if (banner) banner.style.display = (phase === 'PLACEMENT' && !combatState.combatEnded) ? 'flex' : 'none';
      const hpTxt = document.getElementById('profile-hp-val');
      if (hpTxt) hpTxt.textContent = `${pf.hp} / ${pf.maxHp}`;
      const hpFill = document.getElementById('profile-hp-fill');
      if (hpFill) hpFill.style.width = Math.max(0, Math.min(100, Math.round((pf.hp / pf.maxHp) * 100))) + '%';
      const paV = document.getElementById('profile-pa-val'), pmV = document.getElementById('profile-pm-val');
      if (paV) paV.textContent = pf.pa;
      if (pmV) pmV.textContent = pf.pm;
      renderCombatTimeline();
      renderCombatChallenges();
      renderCombatHudSpellBar();
      renderCombatTargetPanel();
    }

    function renderCombatHudSpellBar() {
      const bar = document.getElementById('hud-spell-bar'); if (!bar) return; bar.innerHTML = '';
      renderHotbarModeTabs();
      if (activeHotbarMode === 'items') { renderConsumableHotbar(); return; }
      if (!combatState) return;
      const pf = combatState.playerFighter;
      normalizeSpellBar(player.spellBar);
      for (let i = 0; i < 12; i++) {
        const spellId = player.spellBar[i], sp = getCurrentClass().spells.find(s => s.id === spellId);
        const slot = document.createElement('div');
        const selected = sp && combatState.selectedSpell && combatState.selectedSpell.id === sp.id;
        slot.className = `hud-spell-slot ${sp ? '' : 'empty'} ${selected ? 'selected' : ''}`;
        if (sp) {
          const locked = player.level < sp.obtainLevel, outPa = pf.pa < spellCost(sp, player.spellLevels[sp.id] || 1);
          const spLvlT = player.spellLevels[sp.id] || 1;
          const range = spellPoRange(sp, spLvlT);
          slot.dataset.spellTip = `${sp.name} (${spellCost(sp, spLvlT)} PA • Portée ${range[0]}-${range[1]})`;
          slot.style.setProperty('--spell-accent', getSpellAccent(sp));
          slot.innerHTML = `<span class="hud-spell-icon">${spellIconHtml(sp)}</span>${(locked || outPa) ? `<span class="hud-spell-req">${locked ? 'Niv.' + sp.obtainLevel : outPa ? 'PA !' : ''}</span>` : ''}`;
          slot.onclick = () => toggleCombatSpell(sp.id);
          slot.ondblclick = () => openSpellDetail(sp.id, 'floating');
        }
        bar.appendChild(slot);
      }
    }

    
    function setupCombatChallenges() {
      const pool = [
        { id: 'noDamage', icon: '🛡\uFE0F', label: 'Ne subir aucun d\u00e9g\u00e2t' },
        { id: 'rondes3', icon: '\u23F3', label: 'Victoire en 3 tours ou moins' },
        { id: 'pv50', icon: '\u2764\uFE0F', label: 'Garder au moins 50% de PV' }
      ];
      combatState.challenges = pool.sort(() => Math.random() - 0.5).slice(0, 1).map(c => ({ id: c.id, icon: c.icon, label: c.label, failed: false }));
      combatState.challenges.forEach(c => addCombatLog('🎯 D\u00e9fi : ' + c.label, '#fbbf24'));
      renderCombatChallenges();
    }
    function markChallengeFailed(id) {
      if (!combatState || !combatState.challenges) return;
      const c = combatState.challenges.find(x => x.id === id);
      if (!c || c.failed) return;
      c.failed = true;
      addCombatLog('🚫 D\u00e9fi \u00e9chou\u00e9 : ' + c.label, '#ef4444');
      renderCombatChallenges();
    }
    function resolveVictoryChallenges() {
      if (!combatState || !combatState.challenges) return;
      const pf = combatState.playerFighter;
      combatState.challenges.forEach(c => {
        if (c.failed) return;
        if (c.id === 'rondes3' && combatState.rounds > 3) { c.failed = true; addCombatLog('🚫 D\u00e9fi \u00e9chou\u00e9 : ' + c.label, '#ef4444'); }
        else if (c.id === 'pv50' && pf.hp < pf.maxHp / 2) { c.failed = true; addCombatLog('🚫 D\u00e9fi \u00e9chou\u00e9 : ' + c.label, '#ef4444'); }
        else if (c.id !== 'noDamage') addCombatLog('🏆 D\u00e9fi r\u00e9ussi : ' + c.label, '#4ade80');
      });
      renderCombatChallenges();
    }
    function renderCombatChallenges() {
      const box = document.getElementById('combat-challenges'); if (!box) return;
      const phaseOk = !!combatState && combatState.phase === 'FIGHT';
      box.style.display = phaseOk ? 'flex' : 'none';
      box.innerHTML = (phaseOk && combatState.challenges ? combatState.challenges : []).map(c =>
        `<span class="challenge-chip ${c.failed ? 'failed' : ''}" title="${c.label}">${c.failed ? '🚫' : c.icon}</span>`).join('');
    }
    function renderCombatTimeline() {
      const box = document.getElementById('combat-timeline'); if (!box) return; box.innerHTML = '';
      if (!combatState) return;
      const order = (combatState.turnOrder && combatState.turnOrder.length) ? combatState.turnOrder : [combatState.playerFighter];
      order.forEach(f => {
        if (!f || f.hp <= 0) return;
        const isAlly = f === combatState.playerFighter;
        const isActive = combatState.phase === 'FIGHT' && ((combatState.turn === 'PLAYER' && isAlly) || (combatState.turn === 'ENEMY' && f === combatState.activeEnemy));
        const div = document.createElement('div');
        div.className = `timeline-entry ${isAlly ? 'ally' : 'enemy'} ${isActive ? 'active' : ''}`;
        const pct = Math.max(0, Math.min(100, Math.round((f.hp / f.maxHp) * 100)));
        div.title = `${f.name} — Initiative ${f.init}`;
        div.innerHTML = `<span class="tl-portrait">${isAlly ? '👤' : (MOB_TYPES[f.type] ? MOB_TYPES[f.type].icon : '❓')}</span><span class="tl-info"><strong>${isAlly ? player.name : f.name}</strong><span class="tl-hp"><span style="width:${pct}%"></span><b>${f.hp}/${f.maxHp}</b></span></span>`;
        box.appendChild(div);
      });
    }
    function buildTurnOrder() {
      const foes = combatState.enemies.filter(e => e.hp > 0).sort((a, b) => b.init - a.init);
      const allies = [combatState.playerFighter].sort((a, b) => b.init - a.init);
      const foesFirst = foes.length > 0 && foes[0].init > allies[0].init;
      const order = [];
      let ia = 0, fi = 0;
      while (ia < allies.length || fi < foes.length) {
        if (foesFirst) { if (fi < foes.length) order.push(foes[fi++]); if (ia < allies.length) order.push(allies[ia++]); }
        else { if (ia < allies.length) order.push(allies[ia++]); if (fi < foes.length) order.push(foes[fi++]); }
      }
      return order;
    }
    function validatePlacement() {
      if (!combatState || combatState.phase !== 'PLACEMENT' || combatState.combatEnded) return;
      combatState.phase = 'FIGHT';
      combatState.turnOrder = buildTurnOrder();
      setupCombatChallenges();
      addCombatLog('📋 Ordre d\u2019initiative : ' + combatState.turnOrder.map(f => f.name.split(' (')[0]).join(' \u2192 '), '#94a3b8');
      addCombatLog('\u2694\uFE0F Le combat commence !', '#facc15');
      if (combatState.turnOrder[0] !== combatState.playerFighter) {
        combatState.turn = 'ENEMY'; combatState.timerEnd = null; updateCombatUI(); setTimeout(runEnemyCombatTurn, 600);
      } else {
        combatState.turn = 'PLAYER'; showTurnNotice(player.name); beginTurnTimer(); computeCombatReachable(); updateCombatUI();
      }
    }
    function handleCombatTileClick(tile) {
      if (!combatState || combatState.activeMove || combatState.combatEnded || !tile) return;
      const { grid, playerFighter: pf, selectedSpell } = combatState;
      if (combatState.phase === 'PLACEMENT') {
        if (combatState.turn !== 'PLAYER') return;
        const cell = combatState.spawnCells.blue.find(c => c.x === tile.x && c.y === tile.y);
        if (!cell || (cell.x === pf.x && cell.y === pf.y)) return;
        pf.x = cell.x; pf.y = cell.y; pf.renderX = cell.x; pf.renderY = cell.y;
        addCombatLog('📍 Placement sur la case (' + cell.x + ', ' + cell.y + ')', '#38bdf8');
        updateCombatUI();
        return;
      }
      if (combatState.turn !== 'PLAYER') return;
      if (selectedSpell) {
        if (!combatState.spellRangeTiles.has(`${tile.x},${tile.y}`)) return;
        const targetEnemy = aliveEnemies().find(e => e.x === tile.x && e.y === tile.y) || null;
        const isSelf = (tile.x===pf.x && tile.y===pf.y);
        const kind = selectedSpell.kind, spLvl = player.spellLevels[selectedSpell.id] || 1, spCost = spellCost(selectedSpell, spLvl);
        const zoneCells = selectedSpell.zone ? getSpellZoneCells(pf, tile.x, tile.y, selectedSpell) : null;
        if (!zoneCells && (kind === 'damage' || kind === 'debuff') && !targetEnemy) return;
        if (kind === 'buff' && !isSelf) return;
        if (!zoneCells && (kind === 'heal' || kind === 'shield') && !isSelf) return;
        if (kind === 'teleport') {
          if (!isSelf && (combatState.grid[tile.y][tile.x] === 1 || enemyOccupied(tile.x, tile.y))) return;
          pf.pa -= spCost;
          pf.x = tile.x; pf.y = tile.y; pf.renderX = tile.x; pf.renderY = tile.y;
          addCombatFloatingText('Bond !', pf.x, pf.y, '#38bdf8'); addCombatLog(`🌀 ${selectedSpell.name} : téléportation.`, '#38bdf8');
          combatState.selectedSpell = null; computeCombatSpellRange(); computeCombatReachable(); updateCombatUI();
          return;
        }
        if (kind === 'summon' || kind === 'utilitaire') { showToast(kind === 'summon' ? 'Invocations bientôt disponibles !' : 'Aucun envoûtement à dissiper.'); combatState.selectedSpell = null; updateCombatUI(); return; }
        pf.pa -= spCost;
        const zoneFighters = zoneCells ? [pf].concat(combatState.enemies).filter(f => f.hp > 0 && zoneCells.has(`${f.x},${f.y}`)) : null;
        if (kind === 'buff') {
          const b = selectedSpell.buff, bVal = Array.isArray(b.vals) ? b.vals[spellRankIdx(spLvl)] : b.vals, bTurns = Array.isArray(b.turns) ? b.turns[spellRankIdx(spLvl)] : b.turns;
          if (b.type === 'vitalite') { pf.maxHp += bVal; pf.hp += bVal; }
          applyFighterBuff(pf, b.type, bVal, bTurns);
          addCombatFloatingText('✨ ' + selectedSpell.name, pf.x, pf.y, '#facc15');
          addCombatLog(`✨ ${selectedSpell.name} : ${spellBuffText(selectedSpell, spLvl)}`, '#facc15');
        } else if (kind === 'heal') {
          if (zoneFighters) {
            zoneFighters.forEach(f => { const val = computeSpellEffectValue(selectedSpell, spLvl); f.hp = Math.min(f.maxHp, f.hp + val); addCombatFloatingText(`+${val} PV`, f.x, f.y, '#4ade80'); });
            addCombatLog(`💚 ${selectedSpell.name} : zone soignée (${zoneFighters.length} combattant${zoneFighters.length > 1 ? 's' : ''})`, '#4ade80');
          } else {
            const val = computeSpellEffectValue(selectedSpell, spLvl);
            pf.hp = Math.min(pf.maxHp, pf.hp + val); addCombatFloatingText(`+${val} PV`, pf.x, pf.y, '#4ade80'); addCombatLog(`💚 ${pf.name} : +${val} PV`, '#4ade80');
          }
        } else if (kind === 'shield') {
          const val = computeSpellEffectValue(selectedSpell, spLvl);
          pf.shield += val; addCombatFloatingText(`+${val} 🛡️`, pf.x, pf.y, '#7dd3fc'); addCombatLog(`🛡️ ${pf.name} : +${val} Bouclier`, '#7dd3fc');
        } else if (kind === 'debuff') {
          const rp = Array.isArray(selectedSpell.retrait_pa) ? selectedSpell.retrait_pa[spellRankIdx(spLvl)] : selectedSpell.retrait_pa;
          const rm = Array.isArray(selectedSpell.retrait_pm) ? selectedSpell.retrait_pm[spellRankIdx(spLvl)] : selectedSpell.retrait_pm;
          const targets = zoneFighters ? zoneFighters.filter(f => f !== pf) : [targetEnemy];
          if (!targets.length) addCombatLog(`⚔️ ${selectedSpell.name} : aucun ennemi dans la zone`, '#f87171');
          targets.forEach(te => { addCombatLog(`⚔️ ${selectedSpell.name} sur ${te.name}`, '#f87171'); if (rp > 0) applyPointRemoval(pf, te, 'PA', rp); if (rm > 0) applyPointRemoval(pf, te, 'PM', rm); });
        } else {
          const dmgTargets = zoneFighters || [targetEnemy];
          const zoneCenter = selectedSpell.zone ? (selectedSpell.zone.center === 'self' ? pf : tile) : null;
          let selfPctDone = false; const killed = [];
          dmgTargets.forEach(te => {
            const rawVal = computeSpellEffectValue(selectedSpell, spLvl);
            const eResPct = te.elemRes && selectedSpell.elem ? (selectedSpell.elem === te.elemRes.strong ? 25 : (selectedSpell.elem === te.elemRes.weak ? -25 : 0)) : 0;
            const zoneFalloff = spellZoneDamageMultiplier(zoneCenter, te.x, te.y);
            const val = Math.max(1, Math.round(rawVal * zoneFalloff * (1 - eResPct / 100)));
            const damageDealt = Math.min(te.hp, val);
            te.hp = Math.max(0, te.hp - val); te.hitFlash = 1.0; addCombatFloatingText(`-${val} PV`, te.x, te.y, '#f87171'); addCombatLog(`⚔️ ${selectedSpell.name} : -${val} PV sur ${te.name}`, '#f87171');
            if (selectedSpell.steal && te !== pf) { const healed = Math.min(pf.maxHp - pf.hp, Math.floor(damageDealt / 2)); if (healed > 0) { pf.hp += healed; addCombatFloatingText(`+${healed} PV`, pf.x, pf.y, '#4ade80'); addCombatLog(`🩸 Vol de vie : +${healed} PV`, '#4ade80'); } }
            if (selectedSpell.selfPct && !selfPctDone) { selfPctDone = true; const sd = Math.max(1, Math.round(pf.maxHp * selectedSpell.selfPct / 100)); pf.hp = Math.max(1, pf.hp - sd); addCombatFloatingText(`-${sd} PV`, pf.x, pf.y, '#fb923c'); addCombatLog(`💢 Contrecoup : -${sd} PV`, '#fb923c'); }
            const rp = Array.isArray(selectedSpell.retrait_pa) ? selectedSpell.retrait_pa[spellRankIdx(spLvl)] : selectedSpell.retrait_pa;
            const rm = Array.isArray(selectedSpell.retrait_pm) ? selectedSpell.retrait_pm[spellRankIdx(spLvl)] : selectedSpell.retrait_pm;
            if (rp > 0 && te !== pf && te.hp > 0) applyPointRemoval(pf, te, 'PA', rp);
            if (rm > 0 && te !== pf && te.hp > 0) applyPointRemoval(pf, te, 'PM', rm);
            if (selectedSpell.push && te !== pf && te.hp > 0) {
              const want = Array.isArray(selectedSpell.push) ? selectedSpell.push[spellRankIdx(spLvl)] : selectedSpell.push;
              const pushOrigin = selectedSpell.pushFromCenter ? tile : pf;
              const inPushArea = !selectedSpell.pushFromCenter || Math.abs(te.x - tile.x) + Math.abs(te.y - tile.y) === 1;
              if (inPushArea) {
                const moved = pushFighterAway(pushOrigin, te, want);
                if (moved < want) {
                  const pd = (want - moved) * 2;
                  te.hp = Math.max(0, te.hp - pd); te.hitFlash = 1.0;
                  addCombatFloatingText(`-${pd} PV (poussée)`, te.x, te.y, '#fb923c');
                  addCombatLog(`💥 ${te.name} est bloqué par un obstacle : -${pd} PV de poussée`, '#fb923c');
                }
              }
            }
            if (te !== pf && te.hp <= 0) killed.push(te);
          });
          for (const te of killed) { onEnemyDefeated(te); if (combatState.combatEnded) break; }
          if (killed.length) return;
        }
        combatState.selectedSpell = null; computeCombatSpellRange(); computeCombatReachable(); updateCombatUI();
        return;
      }
      if (tile.x===pf.x && tile.y===pf.y) return;
      const path = findCombatAStar(pf.x,pf.y,tile.x,tile.y,getBlockedGrid(grid),-1,-1);
      if (!path || path.length-1 > pf.pm) return;
      for (const e of combatState.enemies) { if (e.hp > 0 && !resolveTacleCheck(pf, e, path[1].x, path[1].y)) { computeCombatReachable(); updateCombatUI(); return; } }
      startCombatMove(pf, path, () => { computeCombatReachable(); updateCombatUI(); });
    }

    function startCombatMove(fighter, path, onComplete) { if (path.length > 1) { fighter.pm = Math.max(0, fighter.pm - 1); updateCombatUI(); } combatState.activeMove = { fighter, path, stepIndex: 1, progress: 0, onComplete }; }

    function onEnemyDefeated(ef) {
      ef.hp = 0;
      addCombatFloatingText('💀 Éliminé !', ef.x, ef.y, '#f87171');
      addCombatLog(`💀 ${ef.name} est éliminé !`, '#f87171');
      const dropped = [];
      if (activeMob) rollMobDrop(ef.type).concat(rollQuestDrops(ef.type)).forEach(d => { if (addItemToBag(d)) { dropped.push(d); if (combatState.rewards) combatState.rewards.drops.push(d); addCombatLog('🎁 Butin : ' + d.name + (d.qty > 1 ? ' x' + d.qty : ''), '#a3e635'); } });
      if (combatState.rewards) combatState.rewards.members.push({ name: MOB_TYPES[ef.type] ? MOB_TYPES[ef.type].name : ef.name, type: ef.type, level: ef.level, drops: dropped });
      combatState.selectedSpell = null; computeCombatSpellRange(); updateCombatUI();
      if (aliveEnemies().length > 0) return;
      combatState.combatEnded = true;
      const rw = combatState.rewards || { xp: 0, kamas: 0, drops: [], members: [], mob: null };
      player.kamas += rw.kamas; grantExperience(rw.xp); resolveVictoryChallenges();
      if (!rw.drops.length) addCombatLog('🔒 Aucun butin récupéré', '#94a3b8');
      if (rw.mob) { rw.mob.alive = false; rw.mob.target = null; rw.mob.moving = false; rw.mob.respawnAt = performance.now() + MOB_RESPAWN_MS; activeMob = null; }
      addCombatLog('🏆 Victoire ! (+' + rw.xp + ' XP, +' + rw.kamas + ' Kamas)', '#facc15');
      setChatChannel('system');
      setTimeout(() => showCombatRecapPanel(rw, rw.drops), 800);
    }
    function endPlayerTurn() {
      if (!combatState || combatState.phase !== 'FIGHT' || combatState.turn!=='PLAYER' || combatState.activeMove || combatState.combatEnded) return;
      const { playerFighter: pf } = combatState;
      combatState.selectedSpell = null; combatState.spellRangeTiles.clear(); combatState.reachableTiles.clear();
      combatState.rounds += 1; combatState.turn = 'ENEMY'; updateCombatUI(); setTimeout(runEnemyCombatTurn, 400);
    }

    function runEnemyCombatTurn() {
      if (!combatState || combatState.combatEnded) return;
      combatState.enemyQueue = combatState.enemies.filter(e => e.hp > 0).sort((a, b) => b.init - a.init);
      if (combatState.enemyQueue.length) showTurnNotice(combatState.enemyQueue[0].name);
      nextEnemyCombatAction();
    }

    function nextEnemyCombatAction() {
      if (!combatState || combatState.combatEnded) return;
      const e = (combatState.enemyQueue || []).shift();
      combatState.activeEnemy = e || null;
      if (!e || e.hp <= 0) { endEnemyTurnAndReset(); return; }
      combatState.turn = 'ENEMY'; updateCombatUI();
      const { grid, playerFighter: pf } = combatState;
      const adj = [[pf.x+1,pf.y],[pf.x-1,pf.y],[pf.x,pf.y+1],[pf.x,pf.y-1]];
      let bestPath = null; const alreadyAdj = Math.abs(e.x-pf.x)+Math.abs(e.y-pf.y)===1;
      if (!alreadyAdj && e.pm > 0) for (const [ax,ay] of adj) { if (enemyOccupied(ax, ay)) continue; const p = findCombatAStar(e.x,e.y,ax,ay,getBlockedGrid(grid),-1,-1); if (p && (!bestPath || p.length < bestPath.length)) bestPath = p; }
      if (bestPath && bestPath.length > 1 && e.pm > 0) {
        const trunc = bestPath.slice(0, e.pm + 1);
        if (!resolveTacleCheck(e, pf, trunc[1].x, trunc[1].y)) { enemyAttack(e); return; }
        startCombatMove(e, trunc, () => enemyAttack(e));
      } else enemyAttack(e);
    }

    function enemyAttack(e) {
      if (!combatState || combatState.combatEnded) return;
      const { playerFighter: pf } = combatState;
      if (Math.abs(e.x-pf.x)+Math.abs(e.y-pf.y) === 1 && e.pa >= 3) {
        e.pa -= 3; let dmg = e.dmg || 10;
        const atkElem = e.elemRes ? e.elemRes.strong : null;
        if (atkElem) { const pRes = pf[atkElem === 'Terre' ? 'resTerre' : atkElem === 'Feu' ? 'resFeu' : atkElem === 'Eau' ? 'resEau' : 'resAir'] || 0; dmg = Math.max(1, Math.round(dmg * (1 - pRes / 100))); }
        if (pf.shield > 0) { const ab = Math.min(pf.shield, dmg); pf.shield -= ab; dmg -= ab; addCombatLog(`🛡️ Bouclier absorbe ${ab} dégâts !`, '#7dd3fc'); }
        pf.hp = Math.max(0, pf.hp - dmg); pf.hitFlash = 1.0; if (dmg > 0) markChallengeFailed('noDamage');
        const ref = getBuffVal(pf, 'renvoi');
        if (ref > 0 && dmg > 0) { e.hp = Math.max(0, e.hp - ref); addCombatLog(`🌵 Mot d'Epine renvoie ${ref} dommages sur ${e.name} !`, '#a3e635'); addCombatFloatingText(`-${ref} PV`, e.x, e.y, '#a3e635'); if (e.hp <= 0) { onEnemyDefeated(e); setTimeout(nextEnemyCombatAction, 400); return; } }
        if (dmg > 0) addCombatFloatingText(`-${dmg} PV`, pf.x, pf.y, '#f87171'); addCombatLog(`🐑 ${e.name} attaque : -${dmg} PV`, '#f87171');
        if (pf.hp > 0) { if (Math.random() < 0.5) applyPointRemoval(e, pf, 'PA', 1); else applyPointRemoval(e, pf, 'PM', 1); }
        updateCombatUI();
        if (pf.hp <= 0) { combatState.combatEnded = true; addCombatLog('💀 Vous êtes vaincu !', '#ef4444'); setChatChannel('system'); setTimeout(showCombatDefeatPanel, 800); return; }
      }
      setTimeout(nextEnemyCombatAction, 400);
    }

    function endEnemyTurnAndReset() {
      if (!combatState || combatState.combatEnded) return;
      combatState.enemyQueue = []; combatState.activeEnemy = null;
      combatState.enemies.forEach(e => { if (e.hp > 0) { tickFighterBuffs(e); e.pa = e.maxPa + getBuffVal(e, 'pa'); e.pm = e.maxPm; } });
      const pf = combatState.playerFighter;
      tickFighterBuffs(pf); pf.pa = pf.maxPa + getBuffVal(pf, 'pa'); pf.pm = Math.max(0, pf.maxPm + getBuffVal(pf, 'pm'));
      combatState.turn = 'PLAYER'; showTurnNotice(player.name); beginTurnTimer(); computeCombatReachable(); updateCombatUI();
    }

    function addCombatFloatingText(text, tx, ty, color) { if (!combatState) return; const p = combatTileToWorld(tx, ty); combatState.floatingTexts.push({ text, x: p.x, y: p.y - 46, color, alpha: 1 }); }
    const COMBAT_OFF_Y = ((COMBAT_COLS + COMBAT_ROWS - 2) / 2) * (ISO_H / 2);
    function combatTileToWorld(gx, gy) { return { x: (gx - gy)*(ISO_W/2), y: (gx + gy)*(ISO_H/2) - COMBAT_OFF_Y }; }
    function combatScreenToTile(sx, sy) { const wx=(sx-combatCanvas.width/2)/combatCam.zoom+combatCam.x, wy=(sy-combatCanvas.height/2)/combatCam.zoom+combatCam.y+COMBAT_OFF_Y, gx=Math.round((wx/(ISO_W/2)+wy/(ISO_H/2))/2), gy=Math.round((wy/(ISO_H/2)-wx/(ISO_W/2))/2); return (gx>=0&&gx<COMBAT_COLS&&gy>=0&&gy<COMBAT_ROWS)?{x:gx||0,y:gy||0}:null; }

    combatCanvas.addEventListener('contextmenu', e => { e.preventDefault(); });
    combatCanvas.addEventListener('wheel', e => { if (currentScene==='COMBAT') { e.preventDefault(); if (anyDockPanelOpen() || isHudDockBlockingPoint(e.clientX,e.clientY)) return; combatCam.zoom = Math.max(OW_ZOOM_MIN, Math.min(OW_ZOOM_MAX, combatCam.zoom*(e.deltaY<0?1.1:0.9))); } }, { passive: false });
    combatCanvas.addEventListener('mousedown', e => {
      if (anyDockPanelOpen() || isHudDockBlockingPoint(e.clientX,e.clientY)) return;
      if (e.button === 2) {
        isDraggingCombatCam = true; combatHasDragged = false; combatDragButton = 2;
        combatDragStart = { x: e.clientX, y: e.clientY }; combatCamStart = { x: combatCam.x, y: combatCam.y };
      } else if (e.button === 0) {
        combatLeftDown = true; combatLeftDragged = false; combatDragStart = { x: e.clientX, y: e.clientY };
      }
    });
    window.addEventListener('mousemove', e => {
      if (currentScene !== 'COMBAT') return;
      if (combatLeftDown && (e.buttons & 1) && Math.hypot(e.clientX-combatDragStart.x,e.clientY-combatDragStart.y)>5) combatLeftDragged = true;
      if (anyDockPanelOpen() || isHudDockBlockingPoint(e.clientX,e.clientY)) {
        combatHoverTile = null; combatHoverPlayer = false;
        if (combatState && combatState.zoneHoverTiles) combatState.zoneHoverTiles.clear();
        combatCanvas.style.cursor = 'default';
        renderCombatTargetPanel();
        return;
      }
      if (isDraggingCombatCam && combatDragButton === 2) {
        if (Math.hypot(e.clientX-combatDragStart.x,e.clientY-combatDragStart.y)>5) combatHasDragged = true;
        if (combatHasDragged) { combatCam.x=combatCamStart.x-(e.clientX-combatDragStart.x)/combatCam.zoom; combatCam.y=combatCamStart.y-(e.clientY-combatDragStart.y)/combatCam.zoom; }
      }
      if (e.target !== combatCanvas) {
        combatHoverTile = null; combatHoverPlayer = false;
        if (combatState && combatState.zoneHoverTiles) combatState.zoneHoverTiles.clear();
        renderCombatTargetPanel();
        return;
      }
      const rect = combatCanvas.getBoundingClientRect(); combatHoverTile = combatScreenToTile((e.clientX - rect.left) * (combatCanvas.width / rect.width), (e.clientY - rect.top) * (combatCanvas.height / rect.height));
      combatHoverPlayer = !!combatState && getCombatHoveredFighter() === combatState.playerFighter;
      renderCombatTargetPanel();
      if (combatState && combatState.selectedSpell && combatHoverTile) {
        const inR = combatState.spellRangeTiles.has(`${combatHoverTile.x},${combatHoverTile.y}`);
        combatState.zoneHoverTiles = inR ? getSpellZoneCells(combatState.playerFighter, combatHoverTile.x, combatHoverTile.y, combatState.selectedSpell) : new Set();
        combatCanvas.style.cursor = inR ? 'crosshair' : 'not-allowed';
      } else { if (combatState && combatState.zoneHoverTiles) combatState.zoneHoverTiles.clear(); combatCanvas.style.cursor = 'pointer'; }
    });
    window.addEventListener('mouseup', e => {
      if (currentScene === 'COMBAT' && combatLeftDown && !combatLeftDragged && e.button === 0 && e.target === combatCanvas
        && !anyDockPanelOpen() && !isHudDockBlockingPoint(e.clientX,e.clientY)) {
        const rect = combatCanvas.getBoundingClientRect(); handleCombatTileClick(combatScreenToTile((e.clientX - rect.left) * (combatCanvas.width / rect.width), (e.clientY - rect.top) * (combatCanvas.height / rect.height)));
      }
      if (currentScene === 'COMBAT' && isDraggingCombatCam && !combatHasDragged && e.button === 2 && e.target === combatCanvas) cancelCombatSpell();
      if (e.button === 0) { combatLeftDown = false; combatLeftDragged = false; }
      if (e.button === 2) { isDraggingCombatCam = false; combatHasDragged = false; combatDragButton = null; }
    });

    function drawCombatProp(c, wx, wy, cell) {
      const prop = cell ? cell.prop : '';
      if (prop === 'tree_oak' || prop === 'tree_pine' || prop === 'dead_tree') {
        c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(wx, wy + 5, 18, 7, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = prop === 'dead_tree' ? '#57534e' : '#6b4f2a'; c.fillRect(wx - 4, wy - 12, 8, 18);
        if (prop === 'dead_tree') { c.strokeStyle = '#57534e'; c.lineWidth = 3; c.beginPath(); c.moveTo(wx, wy - 8); c.lineTo(wx - 12, wy - 22); c.moveTo(wx, wy - 12); c.lineTo(wx + 12, wy - 26); c.stroke(); }
        else { c.fillStyle = prop === 'tree_pine' ? '#2d6a4f' : '#40916c'; c.beginPath(); c.arc(wx, wy - 24, 19, 0, Math.PI * 2); c.fill(); c.fillStyle = 'rgba(255,255,255,0.08)'; c.beginPath(); c.arc(wx - 6, wy - 30, 8, 0, Math.PI * 2); c.fill(); }
      } else if (prop === 'rock' || prop === 'rock_dark' || prop === 'rock_mossy' || prop === 'water_rock') {
        const cols2 = { rock: ['#94a3b8', '#475569'], rock_dark: ['#64748b', '#334155'], rock_mossy: ['#8fa383', '#3f5138'], water_rock: ['#7d8fa3', '#3c4a5c'] };
        drawBoulder(c, wx, wy, cols2[prop][0], cols2[prop][1]);
      } else if (prop === 'tombstone' || prop === 'crypt_monument') {
        c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(wx, wy + 4, 12, 5, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#6b7280'; c.fillRect(wx - 8, wy - 18, 16, 20); c.beginPath(); c.arc(wx, wy - 18, 9, Math.PI, 0); c.fill(); c.fillStyle = '#4b5563'; c.fillRect(wx - 5, wy - 14, 10, 3);
      } else drawBoulder(c, wx, wy, '#64748b', '#334155');
    }
    function drawCombatHoverTooltip(fighter) {
      if (!fighter) return;
      const isPlayer = fighter === combatState.playerFighter;
      const title = isPlayer ? `${player.name} (Niv. ${player.level})` : fighter.name;
      if (typeof fighter.hoverDisplayHp !== 'number') fighter.hoverDisplayHp = fighter.hp;
      fighter.hoverDisplayHp += (fighter.hp - fighter.hoverDisplayHp) * 0.16;
      if (Math.abs(fighter.hp - fighter.hoverDisplayHp) < 0.1) fighter.hoverDisplayHp = fighter.hp;
      const pos = combatTileToWorld(fighter.renderX, fighter.renderY);
      const screenX = combatCanvas.width / 2 + (pos.x - combatCam.x) * combatCam.zoom;
      const screenY = combatCanvas.height / 2 + (pos.y - combatCam.y) * combatCam.zoom;
      cCtx.save();
      cCtx.font = 'bold 12px Segoe UI';
      const width = Math.min(290, Math.max(178, cCtx.measureText(title).width + 24)), height = 58;
      const left = Math.max(6, Math.min(combatCanvas.width - width - 6, screenX - width / 2));
      const above = screenY - height - 19;
      const top = above >= 6 ? above : Math.min(combatCanvas.height - height - 6, screenY + 18);
      cCtx.fillStyle = 'rgba(0,0,0,.78)';
      cCtx.beginPath(); cCtx.roundRect(left, top, width, height, 7); cCtx.fill();
      cCtx.font = 'bold 12px Segoe UI'; cCtx.textAlign = 'center'; cCtx.fillStyle = '#fff';
      cCtx.fillText(title, left + width / 2, top + 17, width - 14);
      const hpLabel = `${fighter.hp} / ${fighter.maxHp} PV`;
      cCtx.font = 'bold 10px Segoe UI'; cCtx.fillStyle = '#fecaca';
      cCtx.fillText(hpLabel, left + width / 2, top + 32);
      const barX = left + 10, barY = top + 39, barW = width - 20;
      cCtx.fillStyle = 'rgba(255,255,255,.2)'; cCtx.beginPath(); cCtx.roundRect(barX, barY, barW, 9, 5); cCtx.fill();
      cCtx.fillStyle = '#ef4444'; cCtx.beginPath(); cCtx.roundRect(barX, barY, barW * Math.max(0, Math.min(1, fighter.hoverDisplayHp / fighter.maxHp)), 9, 5); cCtx.fill();
      cCtx.restore();
    }
    function drawCombatScene() {
      if (!combatState) return;
      const { grid, playerFighter: pf, enemies, reachableTiles, spellRangeTiles, selectedSpell, activeMove } = combatState;
      const hoveredFighter = getCombatHoveredFighter();
      combatHoverPlayer = hoveredFighter === pf;
      if (pf.hitFlash > 0) pf.hitFlash = Math.max(0, pf.hitFlash - 0.08); for (const enx of enemies) if (enx.hitFlash > 0) enx.hitFlash = Math.max(0, enx.hitFlash - 0.08);
      for (let i = combatState.floatingTexts.length-1; i >= 0; i--) { combatState.floatingTexts[i].y -= 0.9; combatState.floatingTexts[i].alpha -= 0.016; if (combatState.floatingTexts[i].alpha <= 0) combatState.floatingTexts.splice(i, 1); }
      if (activeMove) {
        const from = activeMove.path[activeMove.stepIndex - 1], to = activeMove.path[activeMove.stepIndex]; activeMove.progress += 0.14;
        if (activeMove.progress >= 1) {
          activeMove.fighter.x = to.x; activeMove.fighter.y = to.y; activeMove.fighter.renderX = to.x; activeMove.fighter.renderY = to.y;
          activeMove.stepIndex += 1; activeMove.progress = 0;
          if (activeMove.stepIndex >= activeMove.path.length) { const cb = activeMove.onComplete; combatState.activeMove = null; if (cb) cb(); }
          else { activeMove.fighter.pm = Math.max(0, activeMove.fighter.pm - 1); updateCombatUI(); }
        } else { activeMove.fighter.renderX = from.x + (to.x - from.x)*activeMove.progress; activeMove.fighter.renderY = from.y + (to.y - from.y)*activeMove.progress; }
      }
      const grad = cCtx.createRadialGradient(combatCanvas.width/2,combatCanvas.height/2,100,combatCanvas.width/2,combatCanvas.height/2,combatCanvas.width*0.7);
      grad.addColorStop(0,'#222834'); grad.addColorStop(1,'#0f1218');
      cCtx.fillStyle = grad; cCtx.fillRect(0,0,combatCanvas.width,combatCanvas.height);
      cCtx.save(); cCtx.translate(combatCanvas.width/2,combatCanvas.height/2); cCtx.scale(combatCam.zoom,combatCam.zoom); cCtx.translate(-combatCam.x,-combatCam.y);
      const drawables = [];
      const blueCells = combatState.phase === 'PLACEMENT' ? new Set(combatState.spawnCells.blue.map(c => c.x + ',' + c.y)) : null;
      const redCellsSet = combatState.phase === 'PLACEMENT' ? new Set(combatState.spawnCells.red.map(c => c.x + ',' + c.y)) : null;
      for (let y=0; y<COMBAT_ROWS; y++) for (let x=0; x<COMBAT_COLS; x++) {
        const cell = combatState.map ? combatState.map[y][x] : null;
        const {x:wx,y:wy} = combatTileToWorld(x,y), isObs = grid[y][x] === 1;
        cCtx.beginPath(); cCtx.moveTo(wx,wy-ISO_H/2); cCtx.lineTo(wx+ISO_W/2,wy); cCtx.lineTo(wx,wy+ISO_H/2); cCtx.lineTo(wx-ISO_W/2,wy); cCtx.closePath();
        cCtx.fillStyle = cell && BIOME_INFO[cell.biome] ? BIOME_INFO[cell.biome].color : ((x+y)%2===0 ? '#6b9080' : '#52796f'); cCtx.fill();
        if (!isObs) { cCtx.fillStyle = (x+y)%2===0 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.05)'; cCtx.fill(); cCtx.strokeStyle = 'rgba(15,23,42,0.25)'; cCtx.lineWidth = 1; cCtx.stroke(); }
        if (isObs) drawables.push({ depth: x+y, y, draw: () => drawCombatProp(cCtx, wx, wy, cell) });
        if (blueCells && blueCells.has(`${x},${y}`)) { cCtx.fillStyle = 'rgba(59,130,246,0.45)'; cCtx.fill(); cCtx.strokeStyle = '#93c5fd'; cCtx.lineWidth = 2; cCtx.stroke(); }
        else if (redCellsSet && redCellsSet.has(`${x},${y}`)) { cCtx.fillStyle = 'rgba(239,68,68,0.40)'; cCtx.fill(); cCtx.strokeStyle = '#fca5a5'; cCtx.lineWidth = 2; cCtx.stroke(); }
        else if (selectedSpell && combatState.zoneHoverTiles && combatState.zoneHoverTiles.has(`${x},${y}`)) {
          cCtx.fillStyle = 'rgba(249,115,22,0.55)'; cCtx.fill(); cCtx.strokeStyle = '#f97316'; cCtx.lineWidth = 2; cCtx.stroke();
        } else if (selectedSpell && spellRangeTiles.has(`${x},${y}`)) {
          const isT = (selectedSpell.kind==='damage'&&enemies.some(en=>en.hp>0&&en.x===x&&en.y===y))||((selectedSpell.kind==='heal'||selectedSpell.kind==='shield')&&pf.x===x&&pf.y===y);
          cCtx.fillStyle = isT ? 'rgba(239,68,68,0.5)' : 'rgba(147,197,253,0.35)'; cCtx.fill();
        } else if (!selectedSpell && combatState.phase === 'FIGHT' && combatHoverPlayer && reachableTiles.has(`${x},${y}`)) { cCtx.fillStyle = 'rgba(34,197,94,0.25)'; cCtx.fill(); }
        if (combatState.phase === 'FIGHT' && pf.x===x&&pf.y===y&&!selectedSpell) { cCtx.strokeStyle='#3b82f6'; cCtx.lineWidth=2; cCtx.stroke(); }
        if (combatState.phase === 'FIGHT' && !selectedSpell && enemies.some(en=>en.hp>0&&en.x===x&&en.y===y)) { cCtx.strokeStyle='#ef4444'; cCtx.lineWidth=2; cCtx.stroke(); }
      }
      const pP = combatTileToWorld(pf.renderX, pf.renderY);
      drawables.push({ depth: pf.renderX+pf.renderY+0.05, y: pf.renderY, draw: () => { cCtx.fillStyle = 'rgba(59,130,246,0.85)'; cCtx.beginPath(); cCtx.ellipse(pP.x, pP.y + 4, 14, 6, 0, 0, Math.PI*2); cCtx.fill(); drawGenericPlayer(cCtx, pP.x, pP.y, 1, false, player.tunicColor, player.capeColor); } });
      for (const en of enemies) {
        if (en.hp <= 0) continue;
        const eP = combatTileToWorld(en.renderX, en.renderY);
        drawables.push({ depth: en.renderX+en.renderY+0.05, y: en.renderY, draw: () => { cCtx.fillStyle='rgba(239,68,68,0.85)'; cCtx.beginPath(); cCtx.ellipse(eP.x,eP.y+4,14,6,0,0,Math.PI*2); cCtx.fill(); cCtx.fillStyle=en.hitFlash>0.3?'#fca5a5':'#f8fafc'; cCtx.beginPath(); cCtx.arc(eP.x,eP.y-13,14,0,Math.PI*2); cCtx.fill(); cCtx.font='bold 15px Segoe UI'; cCtx.textAlign='center'; cCtx.fillStyle='#1c1917'; cCtx.fillText(MOB_TYPES[en.type] ? MOB_TYPES[en.type].icon : '❓', eP.x, eP.y-6); } });
      }
      drawables.sort((a,b) => a.depth-b.depth || a.y-b.y); drawables.forEach(d => d.draw());
      for (const ft of combatState.floatingTexts) { cCtx.save(); cCtx.globalAlpha=Math.max(0,ft.alpha); cCtx.font='bold 16px Segoe UI'; cCtx.textAlign='center'; cCtx.fillStyle='#0f172a'; cCtx.fillText(ft.text,ft.x+1,ft.y+1); cCtx.fillStyle=ft.color; cCtx.fillText(ft.text,ft.x,ft.y); cCtx.restore(); }
      cCtx.restore();
      drawCombatHoverTooltip(hoveredFighter);
    }

    function mainLoop() {
      animTime += 0.04;
      if (currentScene === 'CHAR_CREATE') drawCreatePreview();
      else if (currentScene === 'OVERWORLD') { drawOverworldScene(); updateMobHoverTip(); }
      else if (currentScene === 'INTERIOR') { drawInteriorScene(); drawMinimap(); }
      else if (currentScene === 'COMBAT') { tickCombatTimer(); drawCombatScene(); }
      if (currentScene === 'OVERWORLD' || currentScene === 'INTERIOR') tickHpRegen();
      requestAnimationFrame(mainLoop);
    }

    fitStage();
    initIncarnamMap();
    spawnOverworldMobs();
    spawnOverworldPnjs();
    resizeOverworldCanvas();
    resizeInteriorCanvas();
    refreshMainMenu();
    setScreenVisibility('MAIN_MENU');
    mainLoop();
  