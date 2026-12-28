
    let currentScene = 'MAIN_MENU';
    let saveNoticeShown = false, activeBagFilter = 'all', pendingActionConfirmation = null;
    const reportedSaveIssues = new Set();
    const saveStorage = AifusSaveStorage.createSaveStorage({
      getStorage: () => window.localStorage,
      classIds: Object.keys(classesData),
      onIssue: ({ type, error }) => {
        if (reportedSaveIssues.has(type)) return;
        reportedSaveIssues.add(type);
        if (error) console.error(`Save storage ${type}:`, error);
        else console.warn(`Save storage ${type}.`);
        if (type === 'primary-invalid') return;
        if (saveNoticeShown) return;
        saveNoticeShown = true;
        showToast(type === 'backup-recovered'
          ? 'Sauvegarde récupérée depuis la copie de secours.'
          : 'La sauvegarde locale rencontre un problème. Vérifiez votre espace de stockage.');
      }
    });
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
    const ELEMENT_ICONS = { Terre: '🪨', Feu: '🔥', Eau: '💧', Air: '🌀' };
    const DOFUS_ICON_DEFS = {
      volonte:      { bg: '#0ea5e9', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" fill="#fff"/></svg>' },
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
      { id: 'bottes_cuir',  name: 'Bottes du Voyageur',    icon: '🥾', cat: 'equip', slotType: 'bottes',   qty: 1, stats: { pm: 1, volonte: 10 }, desc: '+1 PM, +10 Volonté' },
      { id: 'beta_test',    name: 'Bêta test',              icon: '🧪', cat: 'equip', slotType: 'familier', qty: 1, lvl: 1, betaItem: true, stats: { pa: 6, pm: 6, fuite: 200 }, desc: '+6 PA, +6 PM, +200 Fuite — objet de test' },
      { id: 'chacha',       name: 'Familier Chacha',       icon: '🐱', cat: 'equip', slotType: 'familier', qty: 1, stats: { volonte: 20 }, desc: '+20 Volonté' },
      { id: 'dofus_pourpre',name: 'Dofus Pourpre (Éclat)', icon: '🥚', cat: 'equip', slotType: 'dofus',    qty: 1, stats: { puissance: 15, bouclier: 5 }, desc: '+15 Puissance, +5 Bouclier' },
      { id: 'pain_inc',     name: "Pain d'Incarnam",       icon: '🥖', cat: 'consumable', lvl: 3, hpRestore: 7, qty: 3, desc: 'Restaure 7 PV (hors combat).' },
      { id: 'laine_bouf',   name: 'Laine de Bouftou',      icon: '🧶', cat: 'resource',   qty: 2, desc: 'Ressource récoltée sur Incarnam.' }
    ];

    function createFreshStats() { return { vitalite: 0, force: 0, intelligence: 0, chance: 0, agilite: 0 }; }
    // B2a : migration des objets Piou Turquoise vers Piou Vert (sauvegardes
    // anterieures ; id des pieces et reference de panoplie). Les autres
    // proprietes des objets sont conservees a l'identique.
    function migrateLegacyPiouItems(items) {
      if (!Array.isArray(items)) return items;
      const idMap = { coiffe_piou_turquoise: 'coiffe_piou_vert', amu_piou_turquoise: 'amu_piou_vert' };
      items.forEach(it => {
        if (!it || typeof it !== 'object') return;
        if (idMap[it.id]) it.id = idMap[it.id];
        if (it.set === 'piou_turquoise') it.set = 'piou_vert';
      });
      return items;
    }
    function createFreshEquipBonus() { return { vitalite:0,force:0,intelligence:0,chance:0,agilite:0,puissance:0,dommages:0,soins:0,bouclier:0,bouclierPct:0,pa:0,pm:0,retrait_pa:0,res_pa:0,retrait_pm:0,res_pm:0,volonte:0,tacle:0,fuite:0,dressage:0,coupsCritiques:0,initiative:0,portee:0,invocations:0,resTerre:0,resFeu:0,resEau:0,resAir:0 }; }
    function createEmptyEquipment() { return { coiffe:null,cape:null,collier:null,anneau1:null,anneau2:null,ceinture:null,bottes:null,familier:null,dofus1:null,dofus2:null,dofus3:null,dofus4:null,dofus5:null,dofus6:null }; }

    // Données monstres externalisées dans js/data/mobs.js (familles + références Retro).
    const MOB_TYPES = AifusMobs.MOB_TYPES;
    const MOB_FAMILIES = AifusMobs.MOB_FAMILIES;
    // Regle §9 de la spec bestiaire : taux de reference des viandes fixe a 7 %
    // AVANT multiplicateurs (x3 solo, bonus de groupe via dropLineChance).
    // Le taux Xixou (20-50 %) ne doit PAS etre multiplie par 3.
    const MEAT_DROP_RATE = 0.07;
    // L3 - tables de butin Retro authentiques (Dofus Retro 1.29/1.50 ; sources
    // Xixou.io / Solomonk.fr / dofusretrotools.com). Regles validees :
    //  - chance = taux de base Retro AVANT multiplicateurs : dropLineChance
    //    applique x3 solo (+20 % par joueur) et plafonne a 100 %.
    //  - Viandes : taux de reference fixe MEAT_DROP_RATE (7 %), JAMAIS issu du
    //    taux Xixou (20-50 %) multiplie.
    //  - Limites de quantite Xixou conservees : xN -> maxQty = N ; xInfini ->
    //    1 par tirage (divergence par-combat documentee dans la PR).
    //  - Categories conservees : ressources liees a la creature, viandes, cles
    //    de donjon, equipements de panoplies. Les lignes hors categories
    //    (Eau du Crabe, Trefle a 5 feuilles, Graine de Sesame, Parchemins,
    //    Poudre de Perlinpainpain, Gland, Noisette, Engrais, cartes...) ne sont
    //    PAS integrees. Lignes curees validees par l'utilisateur conservees :
    //    Petale Diabolique, Piece d'Or Fongique, Spore Molle, Pain d'Incarnam.
    const MOB_DROPS = {
      bouftou: [
        { id: 'dent_bouf', name: 'Dent de Bouftou', icon: '🦷', chance: 1, minQty: 1, maxQty: 1, desc: 'Dent du bouftou, ressource de base.' },
        { id: 'laine_bouf', name: 'Laine de Bouftou', icon: '🧶', chance: 0.6, minQty: 1, maxQty: 1, desc: 'Ressource récoltée sur Incarnam.' },
        { id: 'cuir_bouf', name: 'Cuir du Bouftou', icon: '🧥', chance: 0.4, minQty: 1, maxQty: 1, desc: 'Cuir souple du bouftou.' },
        { id: 'corne_bouf', name: 'Corne du Bouftou', icon: '🌀', chance: 0.2, minQty: 1, maxQty: 2, desc: 'Corne courbée du bouftou.' },
        { id: 'bave_bouf', name: 'Bave de Bouftou', icon: '💧', chance: 0.2, minQty: 1, maxQty: 1, desc: 'Bave écumeuse du bouftou.' },
        { id: 'sabot_bouf', name: 'Sabot du Bouftou', icon: '🐾', chance: 0.01, minQty: 1, maxQty: 4, desc: 'Sabot du bouftou.' },
        { id: 'oeil_bouf', name: 'Oeil de Bouftou', icon: '👁️', chance: 0.01, minQty: 1, maxQty: 2, desc: 'Oeil globuleux du bouftou.' },
        { id: 'sang_bouf', name: 'Sang de Bouftou', icon: '🩸', chance: 0.01, minQty: 1, maxQty: 1, desc: 'Sang du bouftou.' },
        { id: 'estomac_bouf', name: 'Estomac de Bouftou', icon: '🫘', chance: 0.0005, minQty: 1, maxQty: 1, desc: 'Estomac rare du bouftou.' },
        { id: 'cervelle_bouf', name: 'Cervelle de Bouftou', icon: '🧠', chance: 0.02, minQty: 1, maxQty: 1, desc: 'Cervelle du bouftou.' },
        { id: 'clef_donjon_bouftous', name: "Clef du Donjon des Bouftous", icon: '🗝️', chance: 0.005, minQty: 1, maxQty: 1, desc: 'Ouvre le Donjon des Bouftous.' },
        { id: 'cuisse_bouf', name: 'Cuisse de Bouftou **', icon: '\ud83c\udf56', meat: true, chance: MEAT_DROP_RATE, minQty: 1, maxQty: 4, desc: 'Viande crue de bouftou, \u00e0 cuisiner.' },
        { id: 'pain_inc', name: "Pain d'Incarnam", icon: '🥖', cat: 'consumable', lvl: 3, hpRestore: 7, specialDrop: true, chance: 0.2, minQty: 1, maxQty: 1, desc: 'Restaure 7 PV (hors combat).' },
        { id: 'amu_bouf_drop', name: 'Amulette du Bouftou', icon: '📿', cat: 'equip', slotType: 'collier', set: 'bouftou', chance: 0.005, minQty: 1, maxQty: 1, stats: { intelligence: 4, soins: 1 }, desc: '+4 Intelligence, +1 Soin — Panoplie Bouftou' },
        { id: 'bottes_bouf', name: 'Boufbottes', icon: '🥾', cat: 'equip', slotType: 'bottes', set: 'bouftou', chance: 0.005, minQty: 1, maxQty: 1, stats: { force: 3, intelligence: 2 }, desc: '+3 Force, +2 Intelligence — Panoplie Bouftou' },
        { id: 'marteau_bouf', name: 'Marteau du Bouftou', icon: '🔨', cat: 'equip', slotType: 'arme', set: 'bouftou', chance: 0.005, minQty: 1, maxQty: 1, stats: { dommages: 2 }, desc: '+2 Dommages — Panoplie Bouftou' },
      ],
      chef_guerre_bouftou: [
        { id: 'laine_chef', name: 'Laine du Chef de Guerre Bouftou', icon: '🧶', chance: 0.05, minQty: 1, maxQty: 1, desc: 'Laine épaisse du chef de guerre.' },
        { id: 'cuir_chef', name: 'Cuir du Chef de Guerre Bouftou', icon: '🧥', chance: 0.05, minQty: 1, maxQty: 1, desc: 'Cuir renforcé du chef de guerre.' },
        { id: 'langue_chef', name: 'Langue du Chef de Guerre Bouftou', icon: '👅', chance: 0.05, minQty: 1, maxQty: 1, desc: 'Langue du chef de guerre bouftou.' },
        { id: 'dent_chef', name: 'Dent du Chef de Guerre Bouftou', icon: '🦷', chance: 0.03, minQty: 1, maxQty: 1, desc: 'Dent du chef de guerre bouftou.' },
        { id: 'corne_bouf', name: 'Corne du Bouftou', icon: '🌀', chance: 0.01, minQty: 1, maxQty: 2, desc: 'Corne courbée du bouftou.' },
        { id: 'queue_chef', name: 'Queue du Chef de Guerre Bouftou', icon: '🧵', chance: 0.006, minQty: 1, maxQty: 1, desc: 'Trophée du chef de guerre bouftou.' },
        { id: 'sabot_bouf', name: 'Sabot du Bouftou', icon: '🐾', chance: 0.01, minQty: 1, maxQty: 4, desc: 'Sabot du bouftou.' },
        { id: 'cervelle_chef', name: 'Cervelle du Chef de Guerre Bouftou', icon: '🧠', chance: 0.005, minQty: 1, maxQty: 1, desc: 'Cervelle du chef de guerre bouftou.' },
        { id: 'estomac_chef', name: 'Estomac du Chef de Guerre Bouftou', icon: '🫘', chance: 0.001, minQty: 1, maxQty: 1, desc: 'Estomac rare du chef de guerre bouftou.' },
        { id: 'clef_donjon_bouftous', name: "Clef du Donjon des Bouftous", icon: '🗝️', chance: 0.005, minQty: 1, maxQty: 1, desc: 'Ouvre le Donjon des Bouftous.' },
        { id: 'clef_donjon_incarnam', name: "Clef du Donjon d'Incarnam", icon: '🗝️', chance: 0.01, minQty: 1, maxQty: 1, desc: "Ouvre le Donjon d'Incarnam." },
        { id: 'cuisse_bouf_chef', name: 'Cuisse de Bouftou ***', icon: '\ud83c\udf56', meat: true, chance: MEAT_DROP_RATE, minQty: 1, maxQty: 4, desc: 'Viande crue du chef de guerre bouftou, \u00e0 cuisiner.' },
        { id: 'pain_inc', name: "Pain d'Incarnam", icon: '🥖', cat: 'consumable', lvl: 3, hpRestore: 7, specialDrop: true, chance: 0.2, minQty: 1, maxQty: 1, desc: 'Restaure 7 PV (hors combat).' },
        { id: 'coiffe_bouf', name: 'Coiffe du Bouftou', icon: '🎩', cat: 'equip', slotType: 'coiffe', set: 'bouftou', chance: 0.005, minQty: 1, maxQty: 1, stats: { force: 4, intelligence: 3 }, desc: '+4 Force, +3 Intelligence — Panoplie Bouftou' },
        { id: 'cape_bouf', name: 'Cape Bouffante', icon: '🧣', cat: 'equip', slotType: 'cape', set: 'bouftou', chance: 0.005, minQty: 1, maxQty: 1, stats: { force: 4, intelligence: 3 }, desc: '+4 Force, +3 Intelligence — Panoplie Bouftou' },
      ],
      boufton_blanc: [
        { id: 'laine_boufton', name: 'Laine Blanche', icon: '🧶', chance: 0.6, minQty: 1, maxQty: 1, desc: 'Laine claire récoltée sur Incarnam.' },
        { id: 'cuir_blanc', name: 'Cuir Blanc', icon: '🧥', chance: 0.4, minQty: 1, maxQty: 1, desc: 'Cuir clair du boufton blanc.' },
        { id: 'bave_bouf', name: 'Bave de Bouftou', icon: '💧', chance: 0.25, minQty: 1, maxQty: 1, ofCreature: true, desc: 'Bave écumeuse du bouftou.' },
        { id: 'oeil_boufton', name: 'Oeil de Boufton', icon: '👁️', chance: 0.01, minQty: 1, maxQty: 2, desc: 'Oeil globuleux du boufton.' },
        { id: 'clef_donjon_bouftous', name: "Clef du Donjon des Bouftous", icon: '🗝️', chance: 0.005, minQty: 1, maxQty: 1, desc: 'Ouvre le Donjon des Bouftous.' },
        { id: 'cuisse_boufton_blanc', name: 'Cuisse de Boufton', icon: '\ud83c\udf56', meat: true, chance: MEAT_DROP_RATE, minQty: 1, maxQty: 4, desc: 'Viande crue de boufton blanc, \u00e0 cuisiner.' },
        { id: 'pain_inc', name: "Pain d'Incarnam", icon: '🥖', cat: 'consumable', lvl: 3, hpRestore: 7, specialDrop: true, chance: 0.2, minQty: 1, maxQty: 1, desc: 'Restaure 7 PV (hors combat).' },
      ],
      boufton_noir: [
        { id: 'laine_noire', name: 'Laine Noire', icon: '⚫️', chance: 0.7, minQty: 1, maxQty: 1, desc: 'Laine sombre récoltée sur Incarnam.' },
        { id: 'cuir_noir', name: 'Cuir Noir', icon: '🧥', chance: 0.6, minQty: 1, maxQty: 1, desc: 'Cuir noir du boufton noir.' },
        { id: 'bave_bouf', name: 'Bave de Bouftou', icon: '💧', chance: 0.25, minQty: 1, maxQty: 1, ofCreature: true, desc: 'Bave écumeuse du bouftou.' },
        { id: 'oeil_boufton', name: 'Oeil de Boufton', icon: '👁️', chance: 0.01, minQty: 1, maxQty: 2, desc: 'Oeil globuleux du boufton.' },
        { id: 'ceint_bouf', name: 'Ceinture du Bouftou', icon: '🎗️', cat: 'equip', slotType: 'ceinture', set: 'bouftou', chance: 0.005, minQty: 1, maxQty: 1, stats: { force: 3, intelligence: 2 }, desc: '+3 Force, +2 Intelligence — Panoplie Bouftou' },
        { id: 'clef_donjon_bouftous', name: "Clef du Donjon des Bouftous", icon: '🗝️', chance: 0.005, minQty: 1, maxQty: 1, desc: 'Ouvre le Donjon des Bouftous.' },
        { id: 'cuisse_boufton_noir', name: 'Cuisse de Boufton', icon: '\ud83c\udf56', meat: true, chance: MEAT_DROP_RATE, minQty: 1, maxQty: 4, desc: 'Viande crue de boufton noir, \u00e0 cuisiner.' },
        { id: 'pain_inc', name: "Pain d'Incarnam", icon: '🥖', cat: 'consumable', lvl: 3, hpRestore: 7, specialDrop: true, chance: 0.2, minQty: 1, maxQty: 1, desc: 'Restaure 7 PV (hors combat).' },
      ],
      arakne: [
        { id: 'patte_arakne', name: "Patte d'Arakne", icon: '🕷️', chance: 0.5, minQty: 1, maxQty: 6, desc: "Patte velue de l'arakne immature." },
        { id: 'patte_arakne_magique', name: "Patte d'Arakne Magique", icon: '✨', chance: 0.01, minQty: 1, maxQty: 1, desc: "Patte magique, très rare." },
        { id: 'clef_donjon_incarnam', name: "Clef du Donjon d'Incarnam", icon: '🗝️', chance: 0.01, minQty: 1, maxQty: 1, desc: "Ouvre le Donjon d'Incarnam." },
        { id: 'araknoton', name: 'Araknoton', icon: '💍', cat: 'equip', slotType: 'anneau', set: 'arakne', chance: 0.005, minQty: 1, maxQty: 1, stats: { agilite: 3 }, desc: '+3 Agilité — Panoplie Arakne' },
        { id: 'araknoture', name: 'Araknoture', icon: '🎗️', cat: 'equip', slotType: 'ceinture', set: 'arakne', chance: 0.005, minQty: 1, maxQty: 1, stats: { agilite: 3, initiative: 15 }, desc: '+3 Agilité, +15 Initiative — Panoplie Arakne' },
        { id: 'araknacoiffe', name: "L'Araknacoiffe", icon: '🎩', cat: 'equip', slotType: 'coiffe', set: 'arakne', chance: 0.005, minQty: 1, maxQty: 1, stats: { agilite: 3, vitalite: 5 }, desc: '+3 Agilité, +5 Vitalité — Panoplie Arakne' },
        { id: 'amu_aventurier', name: "Amulette de l'Aventurier", icon: '📿', cat: 'equip', slotType: 'collier', set: 'aventurier', chance: 0.005, minQty: 1, maxQty: 1, stats: { vitalite: 5 }, desc: "+5 Vitalité — Panoplie de l'Aventurier" },
      ],
      larve: [
        { id: 'peau_larve_verte', name: 'Peau de Larve Verte', icon: '🐛', chance: 0.05, minQty: 1, maxQty: 1, desc: 'Peau visqueuse de la larve verte.' },
        { id: 'peau_larve_verte_magique', name: 'Peau de Larve Verte Magique', icon: '✨', chance: 0.0005, minQty: 1, maxQty: 1, desc: 'Peau magique, extrêmement rare.' },
        { id: 'fil_soie', name: 'Fil de Soie', icon: '🕸️', chance: 0.001, minQty: 1, maxQty: 1, ofCreature: true, desc: 'Fil de soie sécrété par la larve.' },
        { id: 'oeuf_larve_doree', name: 'Oeuf de Larve Dorée', icon: '🥚', chance: 0.01, minQty: 1, maxQty: 1, desc: 'Oeuf doré de larve, très recherché.' },
        { id: 'clef_des_champs', name: "Clef des Champs", icon: '🗝️', chance: 0.005, minQty: 1, maxQty: 1, desc: 'Ouvre le Donjon des Champs.' },
        { id: 'chair_larve_2', name: 'Chair de Larve **', icon: '\ud83c\udf56', meat: true, chance: MEAT_DROP_RATE, minQty: 1, maxQty: 1, desc: 'Viande crue de larve verte, \u00e0 cuisiner.' },
        { id: 'cervelle_larve_verte', name: 'Cervelle de larve', icon: '\ud83c\udf56', meat: true, chance: MEAT_DROP_RATE, minQty: 1, maxQty: 1, desc: 'Viande comestible de larve verte.' },
        { id: 'coiffe_lar', name: 'Coiffe Larvesque', icon: '🎩', cat: 'equip', slotType: 'coiffe', set: 'larvesque', chance: 0.07, minQty: 1, maxQty: 1, stats: { puissance: 3, soins: 1 }, desc: '+3 Puissance, +1 Soin — Panoplie Larvesque' },
        { id: 'cape_lar', name: 'Cape Larvesque', icon: '🧣', cat: 'equip', slotType: 'cape', set: 'larvesque', chance: 0.06, minQty: 1, maxQty: 1, stats: { puissance: 3, bouclier: 3 }, desc: '+3 Puissance, +3 Bouclier — Panoplie Larvesque' },
        { id: 'anneau_lar', name: 'Anneau Larvesque', icon: '💍', cat: 'equip', slotType: 'anneau', set: 'larvesque', chance: 0.06, minQty: 1, maxQty: 1, stats: { soins: 2, bouclier: 2 }, desc: '+2 Soins, +2 Bouclier — Panoplie Larvesque' },
      ],
      larve_bleue: [
        { id: 'peau_larve_bleue', name: 'Peau de Larve Bleue', icon: '🐛', chance: 0.2, minQty: 1, maxQty: 1, desc: 'Peau visqueuse de la larve bleue.' },
        { id: 'oeil_larve_bleue', name: 'Oeil de Larve Bleue', icon: '👁️', chance: 1, minQty: 1, maxQty: 2, desc: 'Oeil de larve bleue.' },
        { id: 'grappe_oeufs_larve', name: "Grappe d'Oeufs de larve", icon: '🍅', chance: 1, minQty: 1, maxQty: 1, desc: "Grappe d'oeufs de larve." },
        { id: 'oeuf_larve_doree', name: 'Oeuf de Larve Dorée', icon: '🥚', chance: 0.01, minQty: 1, maxQty: 1, desc: 'Oeuf doré de larve, très recherché.' },
        { id: 'fil_soie', name: 'Fil de Soie', icon: '🕸️', chance: 0.001, minQty: 1, maxQty: 1, ofCreature: true, desc: 'Fil de soie sécrété par la larve.' },
        { id: 'clef_des_champs', name: "Clef des Champs", icon: '🗝️', chance: 0.005, minQty: 1, maxQty: 1, desc: 'Ouvre le Donjon des Champs.' },
        { id: 'clef_donjon_incarnam', name: "Clef du Donjon d'Incarnam", icon: '🗝️', chance: 0.01, minQty: 1, maxQty: 1, desc: "Ouvre le Donjon d'Incarnam." },
        { id: 'chapeau_aventurier', name: "Chapeau de l'Aventurier", icon: '🎩', cat: 'equip', slotType: 'coiffe', set: 'aventurier', chance: 0.005, minQty: 1, maxQty: 1, stats: { vitalite: 5 }, desc: "+5 Vitalité — Panoplie de l'Aventurier" },
        { id: 'chair_larve', name: 'Chair de Larve', icon: '\ud83c\udf56', meat: true, chance: MEAT_DROP_RATE, minQty: 1, maxQty: 1, desc: 'Viande crue de larve bleue, \u00e0 cuisiner.' },
        { id: 'cervelle_larve_bleue', name: 'Cervelle de larve', icon: '\ud83c\udf56', meat: true, chance: MEAT_DROP_RATE, minQty: 1, maxQty: 1, desc: 'Viande comestible de larve bleue.' },
        { id: 'coiffe_lar', name: 'Coiffe Larvesque', icon: '🎩', cat: 'equip', slotType: 'coiffe', set: 'larvesque', chance: 0.07, minQty: 1, maxQty: 1, stats: { puissance: 3, soins: 1 }, desc: '+3 Puissance, +1 Soin — Panoplie Larvesque' },
        { id: 'cape_lar', name: 'Cape Larvesque', icon: '🧣', cat: 'equip', slotType: 'cape', set: 'larvesque', chance: 0.06, minQty: 1, maxQty: 1, stats: { puissance: 3, bouclier: 3 }, desc: '+3 Puissance, +3 Bouclier — Panoplie Larvesque' },
        { id: 'anneau_lar', name: 'Anneau Larvesque', icon: '💍', cat: 'equip', slotType: 'anneau', set: 'larvesque', chance: 0.06, minQty: 1, maxQty: 1, stats: { soins: 2, bouclier: 2 }, desc: '+2 Soins, +2 Bouclier — Panoplie Larvesque' },
      ],
      larve_orange: [
        { id: 'peau_larve_orange', name: 'Peau de Larve Orange', icon: '🐛', chance: 0.35, minQty: 1, maxQty: 1, desc: 'Peau visqueuse de la larve orange.' },
        { id: 'fil_soie', name: 'Fil de Soie', icon: '🕸️', chance: 0.001, minQty: 1, maxQty: 1, ofCreature: true, desc: 'Fil de soie sécrété par la larve.' },
        { id: 'oeuf_larve_doree', name: 'Oeuf de Larve Dorée', icon: '🥚', chance: 0.01, minQty: 1, maxQty: 1, desc: 'Oeuf doré de larve, très recherché.' },
        { id: 'clef_des_champs', name: "Clef des Champs", icon: '🗝️', chance: 0.005, minQty: 1, maxQty: 1, desc: 'Ouvre le Donjon des Champs.' },
        { id: 'clef_donjon_incarnam', name: "Clef du Donjon d'Incarnam", icon: '🗝️', chance: 0.01, minQty: 1, maxQty: 1, desc: "Ouvre le Donjon d'Incarnam." },
        { id: 'chair_larve_3', name: 'Chair de Larve ***', icon: '\ud83c\udf56', meat: true, chance: MEAT_DROP_RATE, minQty: 1, maxQty: 1, desc: 'Viande crue de larve orange, \u00e0 cuisiner.' },
        { id: 'cervelle_larve_orange', name: 'Cervelle de larve', icon: '\ud83c\udf56', meat: true, chance: MEAT_DROP_RATE, minQty: 1, maxQty: 1, desc: 'Viande comestible de larve orange.' },
        { id: 'coiffe_lar', name: 'Coiffe Larvesque', icon: '🎩', cat: 'equip', slotType: 'coiffe', set: 'larvesque', chance: 0.07, minQty: 1, maxQty: 1, stats: { puissance: 3, soins: 1 }, desc: '+3 Puissance, +1 Soin — Panoplie Larvesque' },
        { id: 'cape_lar', name: 'Cape Larvesque', icon: '🧣', cat: 'equip', slotType: 'cape', set: 'larvesque', chance: 0.06, minQty: 1, maxQty: 1, stats: { puissance: 3, bouclier: 3 }, desc: '+3 Puissance, +3 Bouclier — Panoplie Larvesque' },
        { id: 'anneau_lar', name: 'Anneau Larvesque', icon: '💍', cat: 'equip', slotType: 'anneau', set: 'larvesque', chance: 0.06, minQty: 1, maxQty: 1, stats: { soins: 2, bouclier: 2 }, desc: '+2 Soins, +2 Bouclier — Panoplie Larvesque' },
      ],
      tofu: [
        { id: 'plumes_tofu', name: 'Plumes de Tofu', icon: '🪶', chance: 0.1, minQty: 1, maxQty: 1, desc: 'Plumes moelleuses du tofu.' },
        { id: 'bec_tofu', name: 'Bec du Tofu', icon: '🪶', chance: 0.1, minQty: 1, maxQty: 1, desc: 'Bec jaune du tofu.' },
        { id: 'oeuf_tofu', name: 'Oeuf de Tofu', icon: '🥚', chance: 0.15, minQty: 1, maxQty: 1, desc: 'Oeuf pondu par le tofu.' },
        { id: 'clef_donjon_incarnam', name: "Clef du Donjon d'Incarnam", icon: '🗝️', chance: 0.01, minQty: 1, maxQty: 1, desc: "Ouvre le Donjon d'Incarnam." },
        { id: 'bottes_aventurier', name: "Bottes de l'Aventurier", icon: '🥾', cat: 'equip', slotType: 'bottes', set: 'aventurier', chance: 0.005, minQty: 1, maxQty: 1, stats: { vitalite: 5 }, desc: "+5 Vitalité — Panoplie de l'Aventurier" },
        { id: 'coiffe_tofu', name: 'Coiffe du Tofu', icon: '🎩', cat: 'equip', slotType: 'coiffe', set: 'tofu', chance: 0.07, minQty: 1, maxQty: 1, stats: { agilite: 4 }, desc: '+4 Agilité — Panoplie Tofu' },
        { id: 'amu_tofu', name: 'Collier du Tofu', icon: '🔗', cat: 'equip', slotType: 'collier', set: 'tofu', chance: 0.06, minQty: 1, maxQty: 1, stats: { agilite: 3, initiative: 20 }, desc: '+3 Agilité, +20 Initiative — Panoplie Tofu' },
        { id: 'bottes_tofu', name: 'Bottes du Tofu', icon: '🥾', cat: 'equip', slotType: 'bottes', set: 'tofu', chance: 0.06, minQty: 1, maxQty: 1, stats: { agilite: 4 }, desc: '+4 Agilité — Panoplie Tofu' },
        { id: 'viande_oiseau', name: "Viande d'Oiseau", icon: '\ud83c\udf56', meat: true, chance: MEAT_DROP_RATE, minQty: 1, maxQty: 1, desc: 'Viande crue de tofu, \u00e0 cuisiner.' },
        { id: 'pain_inc', name: "Pain d'Incarnam", icon: '🥖', cat: 'consumable', lvl: 3, hpRestore: 7, specialDrop: true, chance: 0.2, minQty: 1, maxQty: 1, desc: 'Restaure 7 PV (hors combat).' },
      ],
      sanglier: [
        { id: 'carre_porc', name: 'Carré de Porc', icon: '\ud83c\udf56', meat: true, chance: MEAT_DROP_RATE, minQty: 1, maxQty: 1, desc: 'Viande crue de sanglier, \u00e0 cuisiner.' },
        { id: 'groin_sanglier', name: 'Groin du Sanglier', icon: '🐽', chance: 0.4, minQty: 1, maxQty: 1, desc: 'Groin du sanglier.' },
        { id: 'def_sanglier', name: 'Défense du Sanglier', icon: '🦷', chance: 0.2, minQty: 1, maxQty: 2, desc: 'Défense acérée du sanglier.' },
        { id: 'poils_sanglier', name: 'Poils du Sanglier', icon: '🧶', chance: 0.5, minQty: 1, maxQty: 1, desc: 'Poils rudes du sanglier.' },
        { id: 'cuir_sanglier', name: 'Cuir de Sanglier', icon: '🧥', chance: 0.5, minQty: 1, maxQty: 1, desc: 'Cuir épais du sanglier.' },
        { id: 'etoffe_sanglier', name: 'Etoffe du Sanglier', icon: '🧵', chance: 0.01, minQty: 1, maxQty: 1, desc: 'Etoffe rare tissée des poils du sanglier.' },
        { id: 'sanglature', name: 'Sanglature', icon: '🎗️', cat: 'equip', slotType: 'ceinture', set: 'sanglier', chance: 0.005, minQty: 1, maxQty: 1, stats: { vitalite: 6, coupsCritiques: 1 }, desc: '+6 Vitalité, +1% Coups Critiques — Panoplie du Sanglier' },
        { id: 'pieds_sanglier', name: 'Pieds du Sanglier', icon: '🥾', cat: 'equip', slotType: 'bottes', set: 'sanglier', chance: 0.005, minQty: 1, maxQty: 1, stats: { vitalite: 6 }, desc: '+6 Vitalité — Panoplie du Sanglier' },
        { id: 'anneau_sanglier', name: 'Anneau du Sanglier', icon: '💍', cat: 'equip', slotType: 'anneau', set: 'sanglier', chance: 0.005, minQty: 1, maxQty: 1, stats: { vitalite: 5 }, desc: '+5 Vitalité — Panoplie du Sanglier' },
      ],
      moskito: [
        { id: 'aile_moskito', name: 'Ailes de Moskito', icon: '🦟', chance: 0.55, minQty: 1, maxQty: 4, desc: 'Ailes fragiles de moustique géant.' },
        { id: 'sourcil_moskito', name: 'Sourcil de Moskito', icon: '🦟', chance: 0.45, minQty: 1, maxQty: 2, desc: 'Sourcil du moskito.' },
        { id: 'clef_des_champs', name: "Clef des Champs", icon: '🗝️', chance: 0.005, minQty: 1, maxQty: 1, desc: 'Ouvre le Donjon des Champs.' },
        { id: 'chair_insecte', name: "Chair d'Insecte", icon: '\ud83c\udf56', meat: true, chance: MEAT_DROP_RATE, minQty: 1, maxQty: 1, desc: 'Viande crue de moskito, \u00e0 cuisiner.' },
        { id: 'amu_moskito', name: 'Amulette du Moskito', icon: '📿', cat: 'equip', slotType: 'collier', set: 'moskito', chance: 0.005, minQty: 1, maxQty: 1, stats: { chance: 3 }, desc: '+3 Chance — Panoplie Moskito' },
        { id: 'moskitogalurette', name: 'Moskitogalurette', icon: '🎩', cat: 'equip', slotType: 'coiffe', set: 'moskito', chance: 0.005, minQty: 1, maxQty: 1, stats: { intelligence: 3 }, desc: '+3 Intelligence — Panoplie Moskito' },
        { id: 'moskabuto', name: 'Moskabuto', icon: '🎩', cat: 'equip', slotType: 'coiffe', set: 'moskito', chance: 0.005, minQty: 1, maxQty: 1, stats: { chance: 3 }, desc: '+3 Chance — Panoplie Moskito' },
        { id: 'mos_kitano', name: 'Mos Kitano', icon: '💍', cat: 'equip', slotType: 'anneau', set: 'moskito', chance: 0.005, minQty: 1, maxQty: 1, stats: { chance: 3, soins: 1 }, desc: '+3 Chance, +1 Soin — Panoplie Moskito' },
        { id: 'sac_moskito', name: 'Sac du Petit Moskito', icon: '🎒', cat: 'equip', slotType: 'cape', set: 'moskito', chance: 0.005, minQty: 1, maxQty: 1, stats: { chance: 2, initiative: 10 }, desc: '+2 Chance, +10 Initiative — Panoplie Moskito' },
        { id: 'ceinture_aventurier', name: "Ceinture de l'Aventurier", icon: '🎗️', cat: 'equip', slotType: 'ceinture', set: 'aventurier', chance: 0.005, minQty: 1, maxQty: 1, stats: { vitalite: 5 }, desc: "+5 Vitalité — Panoplie de l'Aventurier" },
      ],
      champ_champ: [
        { id: 'piece_champ', name: 'Pièce d’Or Fongique', icon: '🪙', chance: 0.4, minQty: 1, maxQty: 2, ofCreature: true, desc: 'Pièce brillante poussant sur le champignon.' },
        { id: 'spore_champ', name: 'Spore Molle', icon: '🍄', chance: 0.55, minQty: 1, maxQty: 3, ofCreature: true, desc: 'Spore visqueuse de Champ Champ.' },
        { id: 'epine_champ', name: 'Epine du Champ Champ', icon: '🌵', chance: 0.5, minQty: 1, maxQty: 1, desc: 'Epine piquante du champ champ.' },
        { id: 'champignon', name: 'Champignon', icon: '🍄', chance: 0.5, minQty: 1, maxQty: 1, desc: 'Champignon du champ champ.' },
        { id: 'sporme_champ', name: 'Sporme du Champ Champ', icon: '🍄', chance: 0.005, minQty: 1, maxQty: 1, desc: 'Sporme rare du champ champ.' },
        { id: 'champcoiffe', name: 'Champcoiffe', icon: '🎩', cat: 'equip', slotType: 'coiffe', set: 'champ_champ', chance: 0.005, minQty: 1, maxQty: 1, stats: { vitalite: 5 }, desc: '+5 Vitalité — Panoplie Champ Champ' },
        { id: 'cape_champ', name: 'Cape du Champ Champ', icon: '🧣', cat: 'equip', slotType: 'cape', set: 'champ_champ', chance: 0.005, minQty: 1, maxQty: 1, stats: { vitalite: 5 }, desc: '+5 Vitalité — Panoplie Champ Champ' },
        { id: 'alliance_champ', name: 'Alliance du Champ Champ', icon: '💍', cat: 'equip', slotType: 'anneau', set: 'champ_champ', chance: 0.005, minQty: 1, maxQty: 1, stats: { force: 3 }, desc: '+3 Force — Panoplie Champ Champ' },
        { id: 'anneau_champ', name: 'Anneau du Champ Champ', icon: '💍', cat: 'equip', slotType: 'anneau', set: 'champ_champ', chance: 0.005, minQty: 1, maxQty: 1, stats: { force: 3 }, desc: '+3 Force — Panoplie Champ Champ' },
        { id: 'cape_aventurier', name: "Cape de l'Aventurier", icon: '🧣', cat: 'equip', slotType: 'cape', set: 'aventurier', chance: 0.005, minQty: 1, maxQty: 1, stats: { vitalite: 5 }, desc: "+5 Vitalité — Panoplie de l'Aventurier" },
        { id: 'clef_donjon_incarnam', name: "Clef du Donjon d'Incarnam", icon: '🗝️', chance: 0.01, minQty: 1, maxQty: 1, desc: "Ouvre le Donjon d'Incarnam." },
      ],
      rose_demoniaque: [
        { id: 'petale_rose', name: 'Pétale Diabolique', icon: '🌹', chance: 0.1, minQty: 1, maxQty: 1, ofCreature: true, desc: 'Pétale maléfique de rose démoniaque.' },
        { id: 'rose_coupee', name: 'Rose Démoniaque Coupée', icon: '🌹', chance: 1, minQty: 1, maxQty: 1, desc: 'Rose démoniaque coupée à la tige.' },
        { id: 'petale_fane', name: 'Pétale Fané de Rose Démoniaque', icon: '🥀', chance: 1, minQty: 1, maxQty: 1, desc: 'Pétale fané de rose démoniaque.' },
        { id: 'bave_rose', name: 'Bave de Rose Démoniaque', icon: '💧', chance: 0.04, minQty: 1, maxQty: 1, desc: 'Bave sucrée de rose démoniaque.' },
        { id: 'clef_des_champs', name: "Clef des Champs", icon: '🗝️', chance: 0.005, minQty: 1, maxQty: 1, desc: 'Ouvre le Donjon des Champs.' },
        { id: 'clef_donjon_incarnam', name: "Clef du Donjon d'Incarnam", icon: '🗝️', chance: 0.01, minQty: 1, maxQty: 1, desc: "Ouvre le Donjon d'Incarnam." },
        { id: 'vegacape', name: 'Vegacape', icon: '🧣', cat: 'equip', slotType: 'cape', set: 'vegetative', chance: 0.0005, minQty: 1, maxQty: 1, stats: { agilite: 3 }, desc: '+3 Agilité — Panoplie Végétative' },
        { id: 'vegamu', name: 'Vegamu', icon: '📿', cat: 'equip', slotType: 'collier', set: 'vegetative', chance: 0.003, minQty: 1, maxQty: 1, stats: { agilite: 3, vitalite: 8 }, desc: '+3 Agilité, +8 Vitalité — Panoplie Végétative' },
      ],
      tournesol: [
        { id: 'graine_tournesol', name: 'Graine de Tournesol Sauvage', icon: '🌻', chance: 0.18, minQty: 1, maxQty: 1, desc: 'Graines sauvages récoltées sur Incarnam.' },
        { id: 'petale_tournesol', name: 'Pétale de Tournesol Sauvage', icon: '🌼', chance: 0.18, minQty: 1, maxQty: 1, desc: 'Pétale jaune du tournesol sauvage.' },
        { id: 'feuille_tournesol', name: 'Feuille de Tournesol Sauvage', icon: '🍃', chance: 0.09, minQty: 1, maxQty: 2, desc: 'Feuille du tournesol sauvage.' },
        { id: 'clef_des_champs', name: "Clef des Champs", icon: '🗝️', chance: 0.005, minQty: 1, maxQty: 1, desc: 'Ouvre le Donjon des Champs.' },
        { id: 'vegacoiffe', name: 'Végacoiffe', icon: '🎩', cat: 'equip', slotType: 'coiffe', set: 'vegetative', chance: 0.001, minQty: 1, maxQty: 1, stats: { agilite: 3 }, desc: '+3 Agilité — Panoplie Végétative' },
      ],
      pissenlit: [
        { id: 'fleur_pissenlit', name: 'Fleur de Pissenlit Diabolique', icon: '🌼', chance: 0.3, minQty: 1, maxQty: 1, desc: 'Fleur du pissenlit diabolique.' },
        { id: 'langue_pissenlit', name: 'Langue du Pissenlit Diabolique', icon: '👅', chance: 0.3, minQty: 1, maxQty: 1, desc: 'Langue du pissenlit diabolique.' },
        { id: 'tige_pissenlit', name: 'Tige de Pissenlit Diabolique', icon: '🌿', chance: 0.3, minQty: 1, maxQty: 1, desc: 'Tige du pissenlit diabolique.' },
        { id: 'clef_des_champs', name: "Clef des Champs", icon: '🗝️', chance: 0.005, minQty: 1, maxQty: 1, desc: 'Ouvre le Donjon des Champs.' },
        { id: 'vegacoiffe', name: 'Végacoiffe', icon: '🎩', cat: 'equip', slotType: 'coiffe', set: 'vegetative', chance: 0.005, minQty: 1, maxQty: 1, stats: { agilite: 3 }, desc: '+3 Agilité — Panoplie Végétative' },
        { id: 'vegacape', name: 'Vegacape', icon: '🧣', cat: 'equip', slotType: 'cape', set: 'vegetative', chance: 0.005, minQty: 1, maxQty: 1, stats: { agilite: 3 }, desc: '+3 Agilité — Panoplie Végétative' },
        { id: 'vegamu', name: 'Vegamu', icon: '📿', cat: 'equip', slotType: 'collier', set: 'vegetative', chance: 0.005, minQty: 1, maxQty: 1, stats: { agilite: 3, vitalite: 8 }, desc: '+3 Agilité, +8 Vitalité — Panoplie Végétative' },
      ],
      chafer: [
        { id: 'os_chafer', name: 'Os de Chafer', icon: '🦴', chance: 0.3, minQty: 1, maxQty: 1, desc: 'Os du chafer prépubère.' },
        { id: 'crane_chafer', name: 'Crâne de Chafer', icon: '💀', chance: 0.05, minQty: 1, maxQty: 1, desc: 'Crâne du chafer prépubère.' },
        { id: 'colonne_chafer', name: 'Colonne Vertébrale', icon: '🦴', chance: 0.04, minQty: 1, maxQty: 1, ofCreature: true, desc: 'Colonne vertébrale du chafer prépubère.' },
        { id: 'coiffe_chaf', name: 'Coiffe du Chafer', icon: '🎩', cat: 'equip', slotType: 'coiffe', set: 'chafer', chance: 0.07, minQty: 1, maxQty: 1, stats: { force: 6, coupsCritiques: 4 }, desc: '+6 Force, +4% Coups Critiques — Panoplie Chafer' },
        { id: 'cape_chaf', name: 'Cape du Chafer', icon: '🧣', cat: 'equip', slotType: 'cape', set: 'chafer', chance: 0.06, minQty: 1, maxQty: 1, stats: { force: 6, coupsCritiques: 4 }, desc: '+6 Force, +4% Coups Critiques — Panoplie Chafer' },
        { id: 'clef_donjon_incarnam', name: "Clef du Donjon d'Incarnam", icon: '🗝️', chance: 0.01, minQty: 1, maxQty: 1, desc: "Ouvre le Donjon d'Incarnam." },
      ],
      crabe: [
        { id: 'pince_crabe', name: 'Pince du Crabe', icon: '🦀', chance: 0.36, minQty: 1, maxQty: 2, desc: 'Pince robuste du crabe imprudent.' },
        { id: 'oeil_crabe', name: 'Oeil de Crabe', icon: '👁️', chance: 0.07, minQty: 1, maxQty: 2, desc: 'Oeil stalké du crabe imprudent.' },
        { id: 'langue_crabe', name: 'Langue de Crabe', icon: '👅', chance: 0.03, minQty: 1, maxQty: 1, desc: 'Langue du crabe imprudent.' },
        { id: 'carapace_crabe', name: 'Carapace vide de Crabe', icon: '🐚', chance: 0.001, minQty: 1, maxQty: 1, desc: 'Carapace vide, très rare.' },
        { id: 'clef_donjon_incarnam', name: "Clef du Donjon d'Incarnam", icon: '🗝️', chance: 0.01, minQty: 1, maxQty: 1, desc: "Ouvre le Donjon d'Incarnam." },
      ],
      piou_rouge: [
        { id: 'plume_piou_rouge', name: 'Plume de Piou Rouge', icon: '🪶', chance: 0.25, minQty: 1, maxQty: 1, desc: 'Plume rouge de piou.' },
        { id: 'coiffe_piou_rouge', name: 'Chapeau du Piou Rouge', icon: '🎩', cat: 'equip', slotType: 'coiffe', set: 'piou_rouge', chance: 0.05, minQty: 1, maxQty: 1, stats: { intelligence: 4 }, desc: '+4 Intelligence — Panoplie du Piou Rouge' },
        { id: 'cape_piou_rouge', name: 'Cape du Piou Rouge', icon: '🧣', cat: 'equip', slotType: 'cape', set: 'piou_rouge', chance: 0.05, minQty: 1, maxQty: 1, stats: { intelligence: 3, vitalite: 5 }, desc: '+3 Intelligence — Panoplie du Piou Rouge' },
        { id: 'amu_piou_rouge', name: 'Amulette du Piou Rouge', icon: '📿', cat: 'equip', slotType: 'collier', set: 'piou_rouge', chance: 0.05, minQty: 1, maxQty: 1, stats: { intelligence: 4 }, desc: '+4 Intelligence — Panoplie du Piou Rouge' },
        { id: 'anneau_piou_rouge', name: 'Anneau du Piou Rouge', icon: '💍', cat: 'equip', slotType: 'anneau', set: 'piou_rouge', chance: 0.05, minQty: 1, maxQty: 1, stats: { intelligence: 3, vitalite: 4 }, desc: '+3 Intelligence — Panoplie du Piou Rouge' },
        { id: 'ceint_piou_rouge', name: 'Ceinture du Piou Rouge', icon: '🎗️', cat: 'equip', slotType: 'ceinture', set: 'piou_rouge', chance: 0.05, minQty: 1, maxQty: 1, stats: { intelligence: 3, vitalite: 4 }, desc: '+3 Intelligence — Panoplie du Piou Rouge' },
        { id: 'sandales_piou_rouge', name: 'Sandales du Piou Rouge', icon: '🥾', cat: 'equip', slotType: 'bottes', set: 'piou_rouge', chance: 0.05, minQty: 1, maxQty: 1, stats: { intelligence: 4 }, desc: '+4 Intelligence — Panoplie du Piou Rouge' },
        { id: 'anneau_aventurier', name: "Anneau de l'Aventurier", icon: '💍', cat: 'equip', slotType: 'anneau', set: 'aventurier', chance: 0.01, minQty: 1, maxQty: 1, stats: { vitalite: 4 }, desc: "+4 Vitalité — Panoplie de l'Aventurier" },
      ],
      piou_bleu: [
        { id: 'plume_piou_bleu', name: 'Plume de Piou Bleu', icon: '🪶', chance: 0.25, minQty: 1, maxQty: 1, desc: 'Plume bleu de piou.' },
        { id: 'coiffe_piou_bleu', name: 'Chapeau du Piou Bleu', icon: '🎩', cat: 'equip', slotType: 'coiffe', set: 'piou_bleu', chance: 0.05, minQty: 1, maxQty: 1, stats: { chance: 4 }, desc: '+4 Chance — Panoplie du Piou Bleu' },
        { id: 'cape_piou_bleu', name: 'Cape du Piou Bleu', icon: '🧣', cat: 'equip', slotType: 'cape', set: 'piou_bleu', chance: 0.05, minQty: 1, maxQty: 1, stats: { chance: 3, vitalite: 5 }, desc: '+3 Chance — Panoplie du Piou Bleu' },
        { id: 'amu_piou_bleu', name: 'Amulette du Piou Bleu', icon: '📿', cat: 'equip', slotType: 'collier', set: 'piou_bleu', chance: 0.05, minQty: 1, maxQty: 1, stats: { chance: 4 }, desc: '+4 Chance — Panoplie du Piou Bleu' },
        { id: 'anneau_piou_bleu', name: 'Anneau du Piou Bleu', icon: '💍', cat: 'equip', slotType: 'anneau', set: 'piou_bleu', chance: 0.05, minQty: 1, maxQty: 1, stats: { chance: 3, vitalite: 4 }, desc: '+3 Chance — Panoplie du Piou Bleu' },
        { id: 'ceint_piou_bleu', name: 'Ceinture du Piou Bleu', icon: '🎗️', cat: 'equip', slotType: 'ceinture', set: 'piou_bleu', chance: 0.05, minQty: 1, maxQty: 1, stats: { chance: 3, vitalite: 4 }, desc: '+3 Chance — Panoplie du Piou Bleu' },
        { id: 'sandales_piou_bleu', name: 'Sandales du Piou Bleu', icon: '🥾', cat: 'equip', slotType: 'bottes', set: 'piou_bleu', chance: 0.05, minQty: 1, maxQty: 1, stats: { chance: 4 }, desc: '+4 Chance — Panoplie du Piou Bleu' },
        { id: 'anneau_aventurier', name: "Anneau de l'Aventurier", icon: '💍', cat: 'equip', slotType: 'anneau', set: 'aventurier', chance: 0.01, minQty: 1, maxQty: 1, stats: { vitalite: 4 }, desc: "+4 Vitalité — Panoplie de l'Aventurier" },
      ],
      piou_vert: [
        { id: 'plume_piou_vert', name: 'Plume de Piou Vert', icon: '🪶', chance: 0.25, minQty: 1, maxQty: 1, desc: 'Plume vert de piou.' },
        { id: 'coiffe_piou_vert', name: 'Chapeau du Piou Vert', icon: '🎩', cat: 'equip', slotType: 'coiffe', set: 'piou_vert', chance: 0.05, minQty: 1, maxQty: 1, stats: { agilite: 4 }, desc: '+4 Agilite — Panoplie du Piou Vert' },
        { id: 'cape_piou_vert', name: 'Cape du Piou Vert', icon: '🧣', cat: 'equip', slotType: 'cape', set: 'piou_vert', chance: 0.05, minQty: 1, maxQty: 1, stats: { agilite: 3, vitalite: 5 }, desc: '+3 Agilite — Panoplie du Piou Vert' },
        { id: 'amu_piou_vert', name: 'Amulette du Piou Vert', icon: '📿', cat: 'equip', slotType: 'collier', set: 'piou_vert', chance: 0.05, minQty: 1, maxQty: 1, stats: { agilite: 4 }, desc: '+4 Agilite — Panoplie du Piou Vert' },
        { id: 'anneau_piou_vert', name: 'Anneau du Piou Vert', icon: '💍', cat: 'equip', slotType: 'anneau', set: 'piou_vert', chance: 0.05, minQty: 1, maxQty: 1, stats: { agilite: 3, vitalite: 4 }, desc: '+3 Agilite — Panoplie du Piou Vert' },
        { id: 'ceint_piou_vert', name: 'Ceinture du Piou Vert', icon: '🎗️', cat: 'equip', slotType: 'ceinture', set: 'piou_vert', chance: 0.05, minQty: 1, maxQty: 1, stats: { agilite: 3, vitalite: 4 }, desc: '+3 Agilite — Panoplie du Piou Vert' },
        { id: 'sandales_piou_vert', name: 'Sandales du Piou Vert', icon: '🥾', cat: 'equip', slotType: 'bottes', set: 'piou_vert', chance: 0.05, minQty: 1, maxQty: 1, stats: { agilite: 4 }, desc: '+4 Agilite — Panoplie du Piou Vert' },
        { id: 'anneau_aventurier', name: "Anneau de l'Aventurier", icon: '💍', cat: 'equip', slotType: 'anneau', set: 'aventurier', chance: 0.01, minQty: 1, maxQty: 1, stats: { vitalite: 4 }, desc: "+4 Vitalité — Panoplie de l'Aventurier" },
      ],
      piou_jaune: [
        { id: 'plume_piou_jaune', name: 'Plume de Piou Jaune', icon: '🪶', chance: 0.25, minQty: 1, maxQty: 1, desc: 'Plume jaune de piou.' },
        { id: 'coiffe_piou_jaune', name: 'Chapeau du Piou Jaune', icon: '🎩', cat: 'equip', slotType: 'coiffe', set: 'piou_jaune', chance: 0.05, minQty: 1, maxQty: 1, stats: { force: 4 }, desc: '+4 Force — Panoplie du Piou Jaune' },
        { id: 'cape_piou_jaune', name: 'Cape du Piou Jaune', icon: '🧣', cat: 'equip', slotType: 'cape', set: 'piou_jaune', chance: 0.05, minQty: 1, maxQty: 1, stats: { force: 3, vitalite: 5 }, desc: '+3 Force — Panoplie du Piou Jaune' },
        { id: 'amu_piou_jaune', name: 'Amulette du Piou Jaune', icon: '📿', cat: 'equip', slotType: 'collier', set: 'piou_jaune', chance: 0.05, minQty: 1, maxQty: 1, stats: { force: 4 }, desc: '+4 Force — Panoplie du Piou Jaune' },
        { id: 'anneau_piou_jaune', name: 'Anneau du Piou Jaune', icon: '💍', cat: 'equip', slotType: 'anneau', set: 'piou_jaune', chance: 0.05, minQty: 1, maxQty: 1, stats: { force: 3, vitalite: 4 }, desc: '+3 Force — Panoplie du Piou Jaune' },
        { id: 'ceint_piou_jaune', name: 'Ceinture du Piou Jaune', icon: '🎗️', cat: 'equip', slotType: 'ceinture', set: 'piou_jaune', chance: 0.05, minQty: 1, maxQty: 1, stats: { force: 3, vitalite: 4 }, desc: '+3 Force — Panoplie du Piou Jaune' },
        { id: 'sandales_piou_jaune', name: 'Sandales du Piou Jaune', icon: '🥾', cat: 'equip', slotType: 'bottes', set: 'piou_jaune', chance: 0.05, minQty: 1, maxQty: 1, stats: { force: 4 }, desc: '+4 Force — Panoplie du Piou Jaune' },
        { id: 'anneau_aventurier', name: "Anneau de l'Aventurier", icon: '💍', cat: 'equip', slotType: 'anneau', set: 'aventurier', chance: 0.01, minQty: 1, maxQty: 1, stats: { vitalite: 4 }, desc: "+4 Vitalité — Panoplie de l'Aventurier" },
      ],
      piou_rose: [
        { id: 'plume_piou_rose', name: 'Plume de Piou Rose', icon: '🪶', chance: 0.25, minQty: 1, maxQty: 1, desc: 'Plume rose de piou.' },
        { id: 'coiffe_piou_rose', name: 'Chapeau du Piou Rose', icon: '🎩', cat: 'equip', slotType: 'coiffe', set: 'piou_rose', chance: 0.05, minQty: 1, maxQty: 1, stats: { soins: 2, vitalite: 5 }, desc: ' — Panoplie du Piou Rose' },
        { id: 'cape_piou_rose', name: 'Cape du Piou Rose', icon: '🧣', cat: 'equip', slotType: 'cape', set: 'piou_rose', chance: 0.05, minQty: 1, maxQty: 1, stats: { puissance: 3, vitalite: 5 }, desc: ' — Panoplie du Piou Rose' },
        { id: 'amu_piou_rose', name: 'Amulette du Piou Rose', icon: '📿', cat: 'equip', slotType: 'collier', set: 'piou_rose', chance: 0.05, minQty: 1, maxQty: 1, stats: { soins: 2, vitalite: 5 }, desc: ' — Panoplie du Piou Rose' },
        { id: 'anneau_piou_rose', name: 'Anneau du Piou Rose', icon: '💍', cat: 'equip', slotType: 'anneau', set: 'piou_rose', chance: 0.05, minQty: 1, maxQty: 1, stats: { puissance: 2, vitalite: 3 }, desc: ' — Panoplie du Piou Rose' },
        { id: 'ceint_piou_rose', name: 'Ceinture du Piou Rose', icon: '🎗️', cat: 'equip', slotType: 'ceinture', set: 'piou_rose', chance: 0.05, minQty: 1, maxQty: 1, stats: { vitalite: 8 }, desc: ' — Panoplie du Piou Rose' },
        { id: 'sandales_piou_rose', name: 'Sandales du Piou Rose', icon: '🥾', cat: 'equip', slotType: 'bottes', set: 'piou_rose', chance: 0.05, minQty: 1, maxQty: 1, stats: { soins: 1, vitalite: 5 }, desc: ' — Panoplie du Piou Rose' },
        { id: 'anneau_aventurier', name: "Anneau de l'Aventurier", icon: '💍', cat: 'equip', slotType: 'anneau', set: 'aventurier', chance: 0.01, minQty: 1, maxQty: 1, stats: { vitalite: 4 }, desc: "+4 Vitalité — Panoplie de l'Aventurier" },
      ],
    };

    const player = {
      name: 'Aventurier', classId: 'iop', tunicColor: '#dc2626', capeColor: '#7f1d1d',
      level: 1, xp: 0, xpToNext: 100, kamas: 0, statPoints: 0, spellPoints: 0,
      stats: createFreshStats(), equipBonus: createFreshEquipBonus(), equipment: createEmptyEquipment(),
      hp: null,
      spellLevels: {}, spellBar: [], itemBar: Array(12).fill(null), inventory: JSON.parse(JSON.stringify(DEFAULT_INVENTORY)), quests: {}, bestiaire: {}
    };
    let activeHotbarMode = 'items';

    const draftChar = { classId: 'iop', paletteIdx: 0 };
    function getCurrentClass() { return classesData[player.classId]; }
    function getTotalStat(k) { if (k === 'dressage') return player.equipBonus.dressage || 0; return (player.stats[k] || 0) + (player.equipBonus[k] || 0); }
    function formatStatSplit(k) { const base = player.stats[k] || 0, bonus = player.equipBonus[k] || 0; return bonus > 0 ? `${base} (+${bonus})` : `${base}`; }
    // Affichage synchronise (etape 4) : en combat, le panneau affiche les valeurs effectives
    // utilisees par le moteur, avec le delta des effets temporaires encore actifs.
    function combatEffectiveFighter() {
      const pf = combatState && combatState.playerFighter;
      return (pf && !combatState.combatEnded) ? pf : null;
    }
    function formatCaracDisplay(k) {
      const pf = combatEffectiveFighter();
      if (!pf) return formatStatSplit(k);
      const base = (player.stats[k] || 0) + (player.equipBonus[k] || 0);
      const d = fighterRawStat(pf, k) - base;
      if (!d) return formatStatSplit(k);
      return `${formatStatSplit(k)} <span style="color:${d > 0 ? '#4ade80' : '#f87171'}">(${d > 0 ? '+' : ''}${d})</span>`;
    }
    function formatPuissanceDisplay() {
      const base = getTotalStat('puissance');
      const pf = combatEffectiveFighter();
      if (!pf) return `${base}`;
      const d = fighterPowerRaw(pf) - base;
      if (!d) return `${base}`;
      return `${base} <span style="color:${d > 0 ? '#4ade80' : '#f87171'}">(${d > 0 ? '+' : ''}${d})</span>`;
    }
    function getVolonteDisplay() {
      const base = BASE_VOLONTE + (player.equipBonus.volonte || 0);
      const pf = combatEffectiveFighter();
      if (!pf) return `${base}`;
      const d = fighterVolonte(pf) - base;
      if (!d) return `${base}`;
      return `${base} <span style="color:${d > 0 ? '#4ade80' : '#f87171'}">(${d > 0 ? '+' : ''}${d})</span>`;
    }
    function getTotalPA() { return getCurrentClass().pa + (player.equipBonus.pa || 0); }
    function getTotalPM() { return getCurrentClass().pm + (player.equipBonus.pm || 0); }

    // --- Passifs de classes (Iop, Cra, Eniripsa) ---
    // Courbe exacte Etendue de Cra (distance 1..10+ cases -> bonus % degats finaux).
    const CRA_DISTANCE_BONUS = [0, 0, 3, 6, 10, 14, 19, 25, 32, 41, 50];
    function manhattanGridDist(a, b) { return (a && b) ? Math.abs(a.x - b.x) + Math.abs(a.y - b.y) : 0; }
    function craDistanceDamagePct(caster, target) {
      if (!caster || !target || caster === target || caster.classId !== 'cra') return 0;
      const d = Math.max(1, Math.min(10, manhattanGridDist(caster, target)));
      return CRA_DISTANCE_BONUS[d] || 0;
    }
    function applyCraDistanceBonus(amount, caster, target) {
      const pct = craDistanceDamagePct(caster, target);
      if (!pct || amount <= 0) return amount;
      return Math.round(amount * (1 + pct / 100));
    }
    function clearBuffsBySource(f, source) {
      const arr = fighterBuffs(f);
      for (let i = arr.length - 1; i >= 0; i--) if (arr[i].source === source) arr.splice(i, 1);
    }
    function initCombatClassPassives(pf) {
      if (!pf) return;
      pf.classId = getCurrentClass().id;
      pf.bravoure = pf.classId === 'iop' ? 200 : 0;
      pf.iopMode = null;
      pf.restaurationPct = 0;
      pf.mainEniripsaHolder = false;
      pf.mainEniripsaStacks = 0;
      pf.eniHpBonus = 0;
      if (pf.classId === 'eniripsa') {
        const bonusHp = Math.round(pf.maxHp * 0.20);
        pf.eniHpBonus = bonusHp;
        pf.maxHp += bonusHp;
        pf.hp += bonusHp;
        // Allie ayant la plus haute carac offensive (ordre deterministe Force > Intel > Chance > Agi si egalite).
        pf.mainEniripsaHolder = true;
        addCombatLog('✨ Mains d’Eniripsa : +' + bonusHp + ' PV max (+20 %)', '#f9a8d4');
      }
    }
    function applyIopTurnStartPassive(pf) {
      if (!pf || pf.classId !== 'iop') return;
      clearBuffsBySource(pf, 'passive_coeur_iop');
      const ratio = pf.maxHp > 0 ? pf.hp / pf.maxHp : 0;
      if (ratio > 0.5) {
        pf.iopMode = 'offensive';
        addFighterBuffInstance(pf, 'pa', 1, 2, 'passive_coeur_iop');
        addFighterBuffInstance(pf, 'puissance', 50, 2, 'passive_coeur_iop');
        addFighterBuffInstance(pf, 'volonte', 50, 2, 'passive_coeur_iop');
        addCombatLog('⚔️ Cœur de Iop (offensif) : +1 PA, +50 Puissance, +50 Volonté', '#fca5a5');
      } else {
        pf.iopMode = 'defensive';
        addFighterBuffInstance(pf, 'pm', 1, 2, 'passive_coeur_iop');
        addFighterBuffInstance(pf, 'fuite', 100, 2, 'passive_coeur_iop');
        for (const el of ['Terre', 'Feu', 'Eau', 'Air']) addFighterBuffInstance(pf, 'res' + el, 25, 2, 'passive_coeur_iop');
        addCombatLog('🛡️ Cœur de Iop (défensif) : +1 PM, +100 Fuite, +25 % résistances', '#93c5fd');
      }
    }
    function applyIopOnKillPassive(pf) {
      if (!pf || pf.classId !== 'iop' || pf.hp <= 0) return;
      const missing = Math.max(0, pf.maxHp - pf.hp);
      const heal = Math.round(missing * 0.20);
      if (heal > 0) {
        pf.hp = Math.min(pf.maxHp, pf.hp + heal);
        addCombatFloatingText('+' + heal + ' PV', pf.x, pf.y, '#4ade80');
        addCombatLog('❤️ Cœur de Iop : +' + heal + ' PV (20 % PV manquants)', '#4ade80');
      }
      pf.bravoure = Math.min(500, (pf.bravoure || 0) + 150);
    }
    function applyCraEndTurnPassive(pf, enemies) {
      if (!pf || pf.classId !== 'cra' || pf.hp <= 0) return;
      const alive = (enemies || []).filter(e => e && e.hp > 0);
      if (!alive.length) return;
      const farEnough = alive.every(e => manhattanGridDist(pf, e) >= 3);
      clearBuffsBySource(pf, 'passive_cra_dexterite');
      if (farEnough) {
        addFighterBuffInstance(pf, 'pm', 1, 2, 'passive_cra_dexterite');
        addFighterBuffInstance(pf, 'po', 1, 2, 'passive_cra_dexterite');
        addFighterBuffInstance(pf, 'fuite', 75, 2, 'passive_cra_dexterite');
        addCombatFloatingText('Dextérité !', pf.x, pf.y, '#4ade80');
        addCombatLog('🏹 Dextérité : +1 PM, +1 PO, +75 Fuite (prochain tour)', '#4ade80');
      }
    }
    function updateEniripsaRestauration(pf, paCost, actuallyHealed) {
      if (!pf || pf.classId !== 'eniripsa') return;
      const n = Math.max(0, Math.round(paCost || 0));
      if (!n) return;
      const delta = actuallyHealed ? n * 2 : -n * 2;
      pf.restaurationPct = Math.max(0, Math.min(50, (pf.restaurationPct || 0) + delta));
    }
    function applyEniripsaBigHitPassive(defender, hpLost, attacker) {
      if (!defender || !defender.mainEniripsaHolder || !attacker || attacker === defender || defender.hp <= 0) return;
      if ((defender.mainEniripsaStacks || 0) >= 30) return;
      defender.mainEniripsaStacks = (defender.mainEniripsaStacks || 0) + 1;
      addFighterBuffInstance(defender, 'puissance', 5, 999, 'passive_main_eniripsa');
      for (const el of ['Terre', 'Feu', 'Eau', 'Air']) addFighterBuffInstance(defender, 'res' + el, 1, 999, 'passive_main_eniripsa');
      addCombatLog('✨ Main d’Eniripsa (' + defender.mainEniripsaStacks + '/30) : +5 Puissance, +1 % résistances', '#f9a8d4');
    }
    function renderCombatPassiveIndicator() {
      const orb = document.getElementById('combat-passive-indicator');
      const valEl = document.getElementById('combat-passive-val');
      if (!orb || !valEl) return;
      if (!combatState || combatState.phase !== 'FIGHT' || combatState.combatEnded) { orb.style.display = 'none'; return; }
      const pf = combatState.playerFighter;
      const clsId = pf.classId || getCurrentClass().id;
      orb.className = 'combat-passive-orb cls-' + clsId + (clsId === 'iop' && pf.iopMode === 'defensive' ? ' defensive' : '');
      orb.style.display = 'flex';
      let label = '', title = '', tip = '';
      if (clsId === 'iop') {
        label = String(pf.bravoure || 0);
        title = 'Iop — Cœur de Iop & Bravoure';
        const modeTxt = pf.iopMode === 'defensive' ? 'Défensif (+1 PM, +100 Fuite, +25 % rés.)' : 'Offensif (+1 PA, +50 Puissance, +50 Volonté)';
        tip = 'Mode actuel : ' + modeTxt + '. Kill : +20 % PV manquants. Bravoure : ' + (pf.bravoure || 0) + '/500 (paliers de consommation à définir).';
      } else if (clsId === 'cra') {
        const hovered = getCombatHoveredFighter();
        const pct = (hovered && hovered !== pf) ? craDistanceDamagePct(pf, hovered) : 0;
        label = '+' + pct + '%';
        title = 'Crâ — Étendue de Crâ';
        tip = (hovered && hovered !== pf)
          ? 'Cible à ' + manhattanGridDist(pf, hovered) + ' case(s) : +' + pct + ' % dégâts finaux.'
          : 'Survolez un ennemi pour voir le bonus de distance (0 % à +50 %). Fin de tour à ≥ 3 cases : Dextérité (+1 PM, +1 PO, +75 Fuite).';
      } else if (clsId === 'eniripsa') {
        const rest = pf.restaurationPct || 0;
        label = rest + '%';
        title = 'Eniripsa — Mains d’Eniripsa';
        tip = 'Restauration : +' + rest + ' % soins (max 50 %, +2 % par PA de sort de soin). +20 % PV max actifs. Main d’Eniripsa : ' + (pf.mainEniripsaStacks || 0) + '/30 cumuls (+5 Puissance chacun).';
      }
      valEl.textContent = label;
      orb.setAttribute('data-stat-name', title);
      orb.setAttribute('data-stat-tip', tip);
    }
    function getPlayerMaxHp() { return getCurrentClass().baseHp + (player.level - 1) * 5 + getTotalStat('vitalite'); }
    // Volonte (etape 5) : base joueur a 0, non augmentable avec les points de
    // caracteristiques ; seuls l'equipement et les effets temporaires l'augmentent.
    // Les monstres conservent leur Volonte totale issue des references Retro.
    const BASE_VOLONTE = 0;
    function getTacle() { return player.equipBonus.tacle || 0; }
    function getFuite() { return player.equipBonus.fuite || 0; }
    function getBonusPortee() { return player.equipBonus.portee || 0; }
    function getInvocationLimit() { return 1 + (player.equipBonus.invocations || 0); }
    // Coups critiques (etape 6) : multiplicateur commun au moteur et a l'affichage.
    const CRIT_MULTIPLIER = 1.3;
    // Chance de coup critique : base 5 % + equipement + effets temporaires (buff/malus 'crit'),
    // plafond 100 %, plancher 0 % (le plafond artificiel de 75 % est supprime).
    // Etape 8a : chance de coup critique generique par combattant (utilisee par les jets de sorts
    // et par les declenchements d'instances DoT/HoT, dont la source peut etre un ennemi).
    // Le bonus d'equipement s'applique au combattant du joueur (hors combat inclus) ;
    // les ennemis n'y ont jamais acces (base 5 % + leurs effets temporaires uniquement).
    function fighterCritChance(f) { const isPlayerFighter = !combatState || f === combatState.playerFighter; const equip = isPlayerFighter ? (player.equipBonus.coupsCritiques || 0) : 0; return Math.max(0, Math.min(100, 5 + equip + (f ? getBuffVal(f, 'crit') : 0))); }
    function getSpellCritChance() { return fighterCritChance(combatEffectiveFighter()); }
    function spellRankIdx(lvl) { return Math.max(0, Math.min(5, (lvl || 1) - 1)); }
    function spellNetRange(sp, lvl) { if (Array.isArray(sp.vals)) { const v = sp.vals[spellRankIdx(lvl)]; return [v[0], v[1]]; } const v = sp.baseVal + (lvl - 1) * 4; return [v, v + 2]; }
    // Etape 7 : dégâts croissants à la relance. Le bonus (sp.relanceBonus, par rang)
    // augmente les dommages de base du sort (les deux bornes du jet) lorsqu'il est
    // lancé exactement au tour où il redevient disponible après son cooldown complet
    // (éligibilité déterminée par AifusSpellLimits.relanceBonusReady sur le castState
    // du lanceur). Source de calcul commune : le moteur et la fiche utilisent ces
    // mêmes fonctions, l'affichage ne peut donc pas diverger des valeurs réelles.
    function spellRelanceBonus(sp, lvl) { if (!sp || !Array.isArray(sp.relanceBonus)) return 0; return sp.relanceBonus[spellRankIdx(lvl)] || 0; }
    function spellHasRelanceBonus(sp) { return !!(sp && Array.isArray(sp.relanceBonus) && sp.relanceBonus.some(v => v > 0)); }
    function spellCost(sp, lvl) { return Array.isArray(sp.cost) ? sp.cost[spellRankIdx(lvl)] : sp.cost; }
    function spellPoRange(sp, lvl) { return Array.isArray(sp.poVals) ? sp.poVals[spellRankIdx(lvl)] : [sp.minR, sp.maxR]; }
    // Gain d'XP : +3 % par niveau du personnage, des le niveau 1 (niveau 1 = +3 %).
    // Source de calcul commune : moteur (voie combat), affichage du panneau et
    // estimations d'inspection utilisent tous cette fonction.
    function getLevelXpBonusPercent(level) { return (level || player.level) * 3; }
    function getXpForLevel(lvl) { return Math.round(100 * Math.pow(lvl, 1.45)); }

    const PANOPLIES = {
      bouftou: { name: 'Panoplie Bouftou', pieces: ['coiffe_bouf', 'cape_bouf', 'bottes_bouf', 'ceint_bouf', 'amu_bouf_drop', 'marteau_bouf'], bonus2: { force: 5, intelligence: 5 }, bonus3: { force: 10, intelligence: 10, vitalite: 20 }, bonus4: { force: 18, intelligence: 18, vitalite: 40 } },
      arakne: { name: 'Panoplie Arakne', pieces: ['araknoton', 'araknoture', 'araknacoiffe'], bonus2: { agilite: 8 }, bonus3: { agilite: 15, initiative: 40 } },
      tofu: { name: 'Panoplie Tofu', pieces: ['coiffe_tofu', 'amu_tofu', 'bottes_tofu'], bonus2: { agilite: 6 }, bonus3: { agilite: 14, initiative: 50 } },
      larvesque: { name: 'Panoplie Larvesque', pieces: ['coiffe_lar', 'cape_lar', 'anneau_lar'], bonus2: { puissance: 8, soins: 2 }, bonus3: { puissance: 15, soins: 5, bouclier: 8 } },
      chafer: { name: 'Panoplie Chafer', pieces: ['coiffe_chaf', 'cape_chaf'], bonus2: { coupsCritiques: 10, vitalite: -20 } },
      aventurier: { name: "Panoplie de l'Aventurier", pieces: ['amu_aventurier', 'chapeau_aventurier', 'cape_aventurier', 'ceinture_aventurier', 'anneau_aventurier', 'bottes_aventurier'], bonus2: { vitalite: 10 }, bonus3: { vitalite: 20, chance: 10 } },
      vegetative: { name: 'Panoplie Végétative', pieces: ['vegacoiffe', 'vegacape', 'vegamu'], bonus2: { agilite: 8 }, bonus3: { agilite: 15, vitalite: 30 } },
      moskito: { name: 'Panoplie Moskito', pieces: ['amu_moskito', 'moskitogalurette', 'moskabuto', 'mos_kitano', 'sac_moskito'], bonus2: { chance: 10 }, bonus3: { chance: 20, vitalite: 15 } },
      sanglier: { name: 'Panoplie du Sanglier', pieces: ['sanglature', 'pieds_sanglier', 'anneau_sanglier'], bonus2: { vitalite: 10, coupsCritiques: 2 }, bonus3: { vitalite: 20, coupsCritiques: 4 } },
      champ_champ: { name: 'Panoplie Champ Champ', pieces: ['champcoiffe', 'cape_champ', 'alliance_champ', 'anneau_champ'], bonus2: { vitalite: 10 }, bonus3: { vitalite: 20, force: 10 } },
      piou_rouge: { name: 'Panoplie du Piou Rouge', pieces: ['coiffe_piou_rouge', 'cape_piou_rouge', 'amu_piou_rouge', 'anneau_piou_rouge', 'ceint_piou_rouge', 'sandales_piou_rouge'], bonus2: { intelligence: 10 }, bonus3: { intelligence: 20, vitalite: 15 } },
      piou_bleu: { name: 'Panoplie du Piou Bleu', pieces: ['coiffe_piou_bleu', 'cape_piou_bleu', 'amu_piou_bleu', 'anneau_piou_bleu', 'ceint_piou_bleu', 'sandales_piou_bleu'], bonus2: { chance: 10 }, bonus3: { chance: 20, vitalite: 15 } },
      piou_vert: { name: 'Panoplie du Piou Vert', pieces: ['coiffe_piou_vert', 'cape_piou_vert', 'amu_piou_vert', 'anneau_piou_vert', 'ceint_piou_vert', 'sandales_piou_vert'], bonus2: { agilite: 10 }, bonus3: { agilite: 20, vitalite: 15 } },
      piou_rose: { name: 'Panoplie du Piou Rose', pieces: ['coiffe_piou_rose', 'cape_piou_rose', 'amu_piou_rose', 'anneau_piou_rose', 'ceint_piou_rose', 'sandales_piou_rose'], bonus2: { soins: 3, puissance: 8, vitalite: 25 }, bonus3: { soins: 6, puissance: 15, vitalite: 40 } },
      piou_jaune: { name: 'Panoplie du Piou Jaune', pieces: ['coiffe_piou_jaune', 'cape_piou_jaune', 'amu_piou_jaune', 'anneau_piou_jaune', 'ceint_piou_jaune', 'sandales_piou_jaune'], bonus2: { force: 10 }, bonus3: { force: 20, vitalite: 15 } },
    };

    const PANO_STAT_LABELS = { vitalite: 'Vitalit\u00e9', force: 'Force', intelligence: 'Intelligence', chance: 'Chance', agilite: 'Agilit\u00e9', puissance: 'Puissance', dommages: 'Dommages', soins: 'Soins', bouclier: 'Bouclier', bouclierPct: 'Valeur bouclier', pa: 'PA', pm: 'PM', retrait_pa: 'Retrait PA', res_pa: 'R\u00e9sistance PA', retrait_pm: 'Retrait PM', res_pm: 'R\u00e9sistance PM', dressage: 'Dressage', volonte: 'Volont\u00e9', coupsCritiques: 'Coups Critiques', initiative: 'Initiative', tacle: 'Tacle', fuite: 'Fuite', portee: 'Port\u00e9e', invocations: 'Invocations', resTerre: 'R\u00e9sistance Terre', resFeu: 'R\u00e9sistance Feu', resEau: 'R\u00e9sistance Eau', resAir: 'R\u00e9sistance Air' };
    const PANO_STAT_ICONS = {
      vitalite: 'vitalite', force: 'force', intelligence: 'intelligence', chance: 'chance', agilite: 'agilite',
      puissance: 'puissance', dommages: 'dommages', soins: 'soins', bouclier: 'bouclier', bouclierPct: 'bouclier',
      pa: 'pa', pm: 'pm', retrait_pa: 'retrait_pa', res_pa: 'res_pa', retrait_pm: 'retrait_pm', res_pm: 'res_pm', volonte: 'volonte', dressage: 'invocations',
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
    function getPodsMax() { return 225 + 25 * player.level; } // 250 pods au niveau 1, +25/niveau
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
        if (inBag && item.meat) html += '<button class="inv-detail-btn" onclick="cookMeatItemById(\'' + item.id + '\')">\ud83c\udf72 Cuisiner</button>';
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
      if (!item || item.cat === 'quest' || item.betaItem) return 0;
      if (item.cat === 'equip') return 10 + 5 * (item.lvl || 1);
      if (item.cat === 'consumable') return 2;
      return 1;
    }
    function destroyItemStack(id) {
      const idx = player.inventory.findIndex(i => i.id === id);
      if (idx < 0) return;
      const it = player.inventory[idx];
      if (it.cat === 'quest') { showToast('Objet de quête : impossible à détruire.'); return; }
      if (it.betaItem) { showToast('Objet de test : impossible à détruire.'); return; }
      const n = it.qty || 1;
      showActionConfirmation('Question', `Veux-tu vraiment détruire ${n} × ${it.name} ?`, () => destroyItemStackConfirmed(id));
    }
    function destroyItemStackConfirmed(id) {
      const idx = player.inventory.findIndex(i => i.id === id);
      if (idx < 0) return;
      const it = player.inventory[idx];
      if (it.cat === 'quest') { showToast('Objet de quête : impossible à détruire.'); return; }
      if (it.betaItem) { showToast('Objet de test : impossible à détruire.'); return; }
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
    // C1 : ingredients de cuisine vendus par le tavernier (necessaires pour cuire).

    const MARCHAND_STOCK = [

      { id: 'sel', name: 'Sel', icon: '\ud83e\uddc2', price: 2, desc: 'Ingr\u00e9dient de cuisson, vendu par le tavernier.' },

      { id: 'poivre', name: 'Poivre', icon: '\ud83c\udf36\ufe0f', price: 2, desc: 'Ingr\u00e9dient de cuisson, vendu par le tavernier.' },

      { id: 'fines_herbes', name: 'Fines herbes', icon: '\ud83c\udf3f', price: 3, desc: 'Ingr\u00e9dient de cuisson, vendu par le tavernier.' }

    ];

    function buyMarchandItem(id) {

      const st = MARCHAND_STOCK.find(s => s.id === id); if (!st) return;

      if (player.kamas < st.price) { showToast('Pas assez de kamas !'); return; }

      if (!addItemToBag({ id: st.id, name: st.name, icon: st.icon, cat: 'resource', qty: 1, desc: st.desc })) return;

      player.kamas -= st.price;

      showToast(st.icon + ' ' + st.name + ' achet\u00e9 (-' + st.price + ' kamas).');

      updateHudAll(); renderMarchandPanel(); renderInventairePanel(); refreshOpenPanels(); saveGameState();

    }

    function marchandSectionTitle(txt) { const el = document.createElement('div'); el.className = 'marchand-section-title'; el.textContent = txt; return el; }

    function renderMarchandPanel() {

      const box = document.getElementById('marchand-list'); if (!box) return;

      document.getElementById('marchand-kamas').textContent = player.kamas;

      box.innerHTML = '';

      // C1 : ingredients de cuisine vendus par le tavernier.

      box.appendChild(marchandSectionTitle('Ingr\u00e9dients de cuisine'));

      MARCHAND_STOCK.forEach(st => {

        const row = document.createElement('div'); row.className = 'marchand-row';

        row.innerHTML = '<span class="inv-slot-icon">' + st.icon + '</span><span style="flex:1;font-weight:800;color:#2c2216;">' + escapeHtml(st.name) + '</span><span style="font-weight:900;color:#78350f;">' + st.price + ' K</span><button class="add-stat-btn" onclick="buyMarchandItem(\'' + st.id + '\')">Acheter 1</button>';

        box.appendChild(row);

      });

      const sellable = player.inventory.filter(i => sellPriceItem(i) > 0);

      if (sellable.length) {

        box.appendChild(marchandSectionTitle('Vendre au marchand'));

        sellable.forEach(item => {

          const row = document.createElement('div'); row.className = 'marchand-row';

          const price = sellPriceItem(item);

          row.innerHTML = '<span class="inv-slot-icon">' + item.icon + '</span><span style="flex:1;font-weight:800;color:#2c2216;">' + escapeHtml(item.name) + (item.qty > 1 ? ' \u00d7' + item.qty : '') + '</span><span style="font-weight:900;color:#78350f;">' + price + ' K</span><button class="add-stat-btn" onclick="sellItem(\'' + item.id + '\')">Vendre 1</button>';

          box.appendChild(row);

        });

      }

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

    // Boucle commune de versement d'XP et de montee de niveau (5 pts carac. et
    // 1 pt sort par niveau). Les deux voies ci-dessous l'utilisent.
    function applyExperienceGain(gained, chatMessage) {
      if (player.level >= MAX_LEVEL) { showToast('Niveau maximum (200) atteint !'); return; }
      const maxHpBefore = getPlayerMaxHp();
      player.xp += gained; let lvls = 0;
      while (player.xp >= player.xpToNext && player.level < MAX_LEVEL) {
        player.xp -= player.xpToNext; player.level += 1; player.statPoints += 5; player.spellPoints += 1;
        player.xpToNext = getXpForLevel(player.level); lvls++; unlockEligibleSpells();
      }
      if (player.level >= MAX_LEVEL) player.xp = 0;
      addChatMessage(chatMessage, '#0369a1');
      if (lvls > 0) { addChatMessage(`🎉 Niveau ${player.level} atteint ! (+${lvls * 5} pts carac., +${lvls} pt sort)`, '#b45309'); showToast(`🎉 Niveau ${player.level} !`); }
      compensateHpChange(maxHpBefore);
      updateHudAll(); refreshOpenPanels(); saveGameState();
    }
    // Voie combat : le bonus de niveau (<< Gain d'XP >>, +3 % par niveau) s'applique.
    function grantExperience(baseXp) {
      const bonus = getLevelXpBonusPercent();
      const gained = Math.max(0, Math.round(baseXp * (1 + bonus / 100)));
      applyExperienceGain(gained, `✨ +${gained} XP (Gain d'XP : +${bonus}%).`);
    }
    // Voie plate (quetes) : l'XP de quete n'est jamais affectee par le bonus de
    // niveau ni par les coefficients de combat (decision validee).
    function grantFlatExperience(baseXp) {
      const gained = Math.max(0, Math.round(baseXp));
      applyExperienceGain(gained, `✨ +${gained} XP.`);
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
    function statPointCost(key) { return Math.floor(Math.max(0, player.stats[key] || 0) / 50) + 1; }
    function addStatPoint(key, requested = 1) {
      // Seules les cinq caracteristiques principales peuvent recevoir des points de niveau.
      if (!['vitalite', 'force', 'intelligence', 'chance', 'agilite'].includes(key)) return;
      if (player.statPoints <= 0 || currentScene === 'COMBAT') return;
      const maxHpBefore = getPlayerMaxHp();
      const pointsToAdd = Math.max(1, Math.min(10, Math.floor(requested) || 1));
      let added = 0, spent = 0;
      while (added < pointsToAdd) {
        const cost = Math.floor(Math.max(0, (player.stats[key] || 0) + added) / 50) + 1; // paliers de 50 (F2)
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
    // Profils de recompense des quetes (R3) : chaque quete a un niveau (selon la
    // difficulte de la tache) et un profil. Formules validees :
    //   xp    = round(25 x niveau x facteurXp)
    //   kamas = round(15 x niveau x facteurKamas)
    // L'XP de quete passe par la voie plate (jamais le bonus de niveau ni les
    // coefficients de combat).
    const QUEST_PROFILES = {
      recolte:      { label: 'Récolte',        xpFactor: 1,   kamasFactor: 0.5 },
      trajet:       { label: 'Trajet / PNJ',   xpFactor: 0.5, kamasFactor: 1 },
      combat:       { label: 'Combat',         xpFactor: 1,   kamasFactor: 1 },
      combat_rare:  { label: 'Combat rare',    xpFactor: 2,   kamasFactor: 1 },
      donjon:       { label: 'Donjon',         xpFactor: 4,   kamasFactor: 3 }
    };
    // Source de calcul unique : affichages (panneau des quetes, menu PNJ) et
    // versement reel (turnInQuest) utilisent exactement cette fonction.
    function questRewards(q) {
      const level = Math.max(1, Math.round(q.level || 1));
      const p = QUEST_PROFILES[q.profile] || QUEST_PROFILES.combat;
      return { xp: Math.round(25 * level * p.xpFactor), kamas: Math.round(15 * level * p.kamasFactor) };
    }
    const QUESTS = {
      eau_du_bain: {
        id: 'eau_du_bain', name: 'Eau du bain', giver: 'Tenva Lakruche',
        desc: 'Tenva Lakruche a besoin d’eau pour ses nymphes. Rapporte-lui 4 Eau prélevées sur les Crabes du Lac.',
        objective: { item: 'quest_eau', itemName: 'Eau', qty: 4, label: 'Ramener à Tenva Lakruche' },
        dropMob: 'crabe', dropChance: 0.5,
        level: 3, profile: 'recolte' // 75 XP / 23 kamas via questRewards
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
      const rw = questRewards(q);
      player.quests[qid] = 'done'; player.kamas += rw.kamas;
      addChatMessage('📜 Quête terminée : ' + q.name + ' (+' + rw.xp + ' XP, +' + rw.kamas + ' kamas).', '#15803d');
      showToast('Quête terminée : ' + q.name + ' !');
      grantFlatExperience(rw.xp);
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
    // --- B3 : bestiaire dedie ---
    // Compteurs par espece : { vus: combats engages, tus: monstres elimines }.
    function bestiaireRecord(type) {
      if (!player.bestiaire) player.bestiaire = {};
      if (!player.bestiaire[type]) player.bestiaire[type] = { vus: 0, tus: 0 };
      return player.bestiaire[type];
    }
    function markBestiaireVus(types) {
      (Array.isArray(types) ? types : []).forEach(t => { if (MOB_TYPES[t]) bestiaireRecord(t).vus++; });
    }
    function markBestiaireTues(type) {
      if (!MOB_TYPES[type]) return;
      const r = bestiaireRecord(type);
      r.tus++;
      if (r.vus < 1) r.vus = 1;
    }
    // Zones de chasse dans l'ordre du monde, avec les especes de chaque zone
    // (espece rare incluse). Les especes hors configuration apparaissent a la fin.
    function bestiaireZones() {
      const names = { prairie: 'Prairie', champs: 'Plaines des champs', foret: 'For\u00eat', lac: 'Le Lac', cimetiere: 'Le Cimeti\u00e8re' };
      const zones = [];
      const seen = new Set();
      Object.entries(MOB_GROUP_CONFIG).forEach(([key, cfg]) => {
        const species = [];
        cfg.species.forEach(t => { if (MOB_TYPES[t] && !seen.has(t)) { species.push(t); seen.add(t); } });
        if (cfg.rare && MOB_TYPES[cfg.rare] && !seen.has(cfg.rare)) { species.push(cfg.rare); seen.add(cfg.rare); }
        zones.push({ key, name: names[key] || key, zlMin: cfg.zlMin, zlMax: cfg.zlMax, species });
      });
      const autres = Object.keys(MOB_TYPES).filter(t => !seen.has(t));
      if (autres.length) zones.push({ key: 'autres', name: 'Autres terres', zlMin: null, zlMax: null, species: autres });
      return zones;
    }
    let bestiaireSelection = null;
    function openBestiairePanel() {
      const p = document.getElementById('panel-bestiaire'); if (!p) return;
      const wasOpen = p.classList.contains('open'); closeAllHudModals();
      if (wasOpen) return;
      if (!bestiaireSelection || !MOB_TYPES[bestiaireSelection]) bestiaireSelection = 'bouftou';
      p.classList.add('open'); renderBestiairePanel(); anchorDockPanel(p, document.getElementById('btn-menu-bestiaire'));
    }
    function closeBestiairePanel() { const p = document.getElementById('panel-bestiaire'); if (p) p.classList.remove('open'); }
    function selectBestiaire(type) {
      if (!MOB_TYPES[type]) return;
      bestiaireSelection = type;
      renderBestiairePanel();
    }
    function bestiaireDetailHtml(t) {
      const d = MOB_TYPES[t], rec = player.bestiaire && player.bestiaire[t] ? player.bestiaire[t] : { vus: 0, tus: 0 };
      const known = rec.vus > 0;
      if (!known) {
        return '<div class="best-unknown"><div class="best-unknown-icon">\u2753</div>'
          + '<div class="quest-desc">Esp\u00e8ce non rencontr\u00e9e. Engage un combat contre elle pour remplir sa fiche.</div></div>';
      }
      const er = getMobElemRes(t);
      const fam = d.family && MOB_FAMILIES[d.family] ? MOB_FAMILIES[d.family].name : null;
      const zone = bestiaireZones().find(z => z.species.includes(t));
      const niveaux = zone && zone.zlMin != null ? 'Niv. ' + zone.zlMin + ' \u00e0 ' + zone.zlMax + (d.rare ? ' (+5 \u00e0 +10 pour les rares)' : '') : 'Niveau ' + d.level;
      const sorts = (typeof AifusMobSpells !== 'undefined' && AifusMobSpells) ? AifusMobSpells.speciesSpells(t) : [];
      const crit = (typeof AifusMobSpells !== 'undefined' && AifusMobSpells) ? AifusMobSpells.critBase(t) : null;
      const sortsHtml = sorts.length
        ? sorts.map(sp => '<div class="mi-drop"><span>' + escapeHtml(sp.name) + '</span><b>' + sp.cost + ' PA</b></div>').join('')
          + (crit != null ? '<div class="mi-res">Critique de base : ' + crit + ' % (+0,5 %/niveau, max 60 %)</div>' : '')
        : '<div class="mi-drop">Aucun sort r\u00e9pertori\u00e9</div>';
      const drops = (MOB_DROPS[t] || []).map(dr => {
        const qty = dr.minQty !== dr.maxQty ? ' (x' + dr.minQty + '-' + dr.maxQty + ')' : '';
        return '<div class="mi-drop"><span>' + dr.icon + ' ' + escapeHtml(dr.name) + '</span><b>' + Math.round(dr.chance * 100) + '%' + qty + '</b></div>';
      }).join('');
      return '<div class="best-detail-title">' + d.icon + ' ' + escapeHtml(d.name)
        + (d.rare ? ' <span class="best-badge rare">Rare</span>' : '')
        + (d.aggro ? ' <span class="best-badge aggro">Agressif</span>' : '') + '</div>'
        + (fam ? '<div class="mi-family">Famille : ' + escapeHtml(fam) + '</div>' : '')
        + '<div class="mi-res">' + escapeHtml(zone ? zone.name : 'Terres inconnues') + ' \u00b7 ' + niveaux + '</div>'
        + '<div class="best-stats">'
        + '<span>\u2764\ufe0f PV de base : <b>' + d.hp + '</b></span>'
        + '<span>\u2694\ufe0f D\u00e9g\u00e2ts : <b>' + d.dmg + '</b></span>'
        + '<span>\ud83d\udc51 PA : <b>' + d.pa + '</b></span>'
        + '<span>\ud83d\udc41 PM : <b>' + d.pm + '</b></span>'
        + '<span>\u26a1 Initiative : <b>' + (d.init || 40) + '</b></span>'
        + '<span>\ud83e\udd3a Tacle : <b>' + (d.tacle || 0) + ' %</b></span>'
        + '<span>\ud83c\udffc Fuite : <b>' + (d.fuite || 0) + ' %</b></span>'
        + '</div>'
        + (er ? '<div class="mi-res">R\u00e9sistance ' + escapeHtml(er.strong) + ' : +25 % \u00b7 Faiblesse ' + escapeHtml(er.weak) + ' : -25 %</div>' : '')
        + '<div class="best-section">Sorts</div>' + sortsHtml
        + '<div class="best-section">Butin</div>' + (drops || '<div class="mi-drop">Aucun butin r\u00e9pertori\u00e9</div>')
        + '<div class="best-section">R\u00e9compenses de base</div>'
        + '<div class="best-stats"><span>\u2b50 XP : <b>' + d.xp + '</b></span><span>\ud83d\udcb0 Kamas : <b>' + d.kamasMin + ' \u00e0 ' + d.kamasMax + '</b></span></div>'
        + '<div class="best-counters">\ud83d\udc80 \u00c9limin\u00e9e : <b>' + rec.tus + '</b></div>';
    }
    function renderBestiairePanel() {
      const main = document.getElementById('bestiaire-main'), list = document.getElementById('bestiaire-list');
      if (!main || !list) return;
      if (bestiaireSelection && MOB_TYPES[bestiaireSelection]) main.innerHTML = bestiaireDetailHtml(bestiaireSelection);
      let rows = '', total = 0, decouvertes = 0;
      bestiaireZones().forEach(z => {
        rows += '<div class="best-zone-title">' + escapeHtml(z.name) + (z.zlMin != null ? ' <em>(Niv. ' + z.zlMin + '-' + z.zlMax + ')</em>' : '') + '</div>';
        z.species.forEach(t => {
          const d = MOB_TYPES[t], rec = player.bestiaire && player.bestiaire[t] ? player.bestiaire[t] : { vus: 0, tus: 0 };
          total++;
          if (rec.vus > 0) decouvertes++;
          const sel = t === bestiaireSelection ? ' selected' : '';
          if (rec.vus > 0) {
            rows += '<div class="best-row' + sel + '" onclick="selectBestiaire(\'' + t + '\')"><span class="best-row-name">' + d.icon + ' ' + escapeHtml(d.name)
              + (d.rare ? ' \u2b50' : '') + '</span><span class="best-row-state done">\u2714 ' + rec.tus + '</span></div>';
          } else {
            rows += '<div class="best-row unknown' + sel + '" onclick="selectBestiaire(\'' + t + '\')"><span class="best-row-name">\u2753 ??????</span><span class="best-row-state">\u25cb</span></div>';
          }
        });
      });
      list.innerHTML = '<div class="best-progress">D\u00e9couvertes : <b>' + decouvertes + '/' + total + '</b></div>' + rows;
    }
    function renderQuestsPanel() {
      const main = document.getElementById('quest-main'), list = document.getElementById('quest-list');
      if (!main || !list) return;
      const activeQ = Object.values(QUESTS).find(q => questState(q.id) === 'active');
      if (activeQ) {
        const have = countQuestItem(activeQ.objective.item), need = activeQ.objective.qty, complete = have >= need;
        main.innerHTML = '<div class="quest-step-title">Étape : ' + escapeHtml(activeQ.name) + ' <span class="quest-level">(Niveau ' + (activeQ.level || 1) + ')</span></div>'
          + '<div class="quest-desc">' + escapeHtml(activeQ.desc) + '</div>'
          + '<div class="quest-objective">' + escapeHtml(activeQ.objective.label) + ' : x' + need + ' ' + escapeHtml(activeQ.objective.itemName) + ' <strong>(' + Math.min(have, need) + '/' + need + ')</strong></div>'
          + '<div class="quest-rewards">Récompenses : ' + questRewards(activeQ).xp + ' XP • ' + questRewards(activeQ).kamas + ' kamas</div>'
          + (complete ? '<div class="quest-rewards" style="margin-top:7px;color:#15803d;">✔ Objectif atteint ! Retourne voir ' + escapeHtml(activeQ.giver) + ' pour terminer la quête.</div>' : '');
      } else {
        main.innerHTML = '<div class="quest-empty">Aucune quête en cours.</div>'
          + '<div class="quest-desc" style="margin-top:6px;">Explore la carte et clique sur un PNJ (nom en doré au-dessus de sa tête) pour lancer une quête.</div>';
      }
      let rows = '';
      Object.values(QUESTS).forEach(q => {
        const st = questState(q.id);
        const lbl = st === 'done' ? '<span class="quest-state-done">✔ Terminée</span>' : st === 'active' ? '<span class="quest-state-active">● En cours</span>' : '<span class="quest-state-off">○ Non lancée</span>';
        rows += '<div class="quest-row"><span>' + escapeHtml(q.name) + ' <span class="quest-level">(Niv. ' + (q.level || 1) + ')</span></span>' + lbl + '</div>';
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
            + '<button class="mcm-btn" onclick="acceptQuest(\'' + q.id + '\'); closePnjContextMenu();">📜 Accepter la quête : ' + escapeHtml(q.name) + ' (Niveau ' + (q.level || 1) + ')</button>';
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
        equipment: player.equipment, spellLevels: player.spellLevels, spellBar: player.spellBar, itemBar: player.itemBar, inventory: player.inventory, quests: player.quests || {}, bestiaire: player.bestiaire || {},
        wx: owPlayer.wx, wy: owPlayer.wy, zaaps: zaaps_decouverts
      };
      const saved = saveStorage.save(data);
      if (saved) {
        saveNoticeShown = false;
        reportedSaveIssues.clear();
      }
      return saved;
    }

    function loadSavedGameData() {
      return saveStorage.load();
    }

    function manualSaveGame() {
      if (!saveGameState()) return;
      closeAllHudModals();
      addChatMessage('💾 Partie sauvegardée !', '#15803d');
      showToast('💾 Sauvegarde effectuée !');
    }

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
      player.equipment = save.equipment ? { ...createEmptyEquipment(), ...save.equipment } : createEmptyEquipment(); migrateLegacyPiouItems(Object.values(player.equipment)); recomputeEquipBonuses();
      player.hp = typeof save.hp === 'number' ? Math.max(1, Math.min(getPlayerMaxHp(), save.hp)) : getPlayerMaxHp();
      player.spellLevels = save.spellLevels || {}; unlockEligibleSpells(); normalizeSpellBar(save.spellBar);
      // B3 : progression du bestiaire (rencontres et victoires par espece).
      player.bestiaire = (save.bestiaire && typeof save.bestiaire === 'object' && !Array.isArray(save.bestiaire)) ? save.bestiaire : {};
      player.inventory = Array.isArray(save.inventory) ? save.inventory : JSON.parse(JSON.stringify(DEFAULT_INVENTORY));
      migrateLegacyPiouItems(player.inventory);
      let betaTestAdded = false;
      const alreadyHasBetaTest = player.inventory.some(item => item && item.id === 'beta_test') || Object.values(player.equipment).some(item => item && item.id === 'beta_test');
      if (!alreadyHasBetaTest && player.inventory.length < INVENTORY_SLOT_COUNT) {
        const betaTestItem = DEFAULT_INVENTORY.find(item => item.id === 'beta_test');
        if (betaTestItem) { player.inventory.push(JSON.parse(JSON.stringify(betaTestItem))); betaTestAdded = true; }
      }
      normalizeItemBar(save.itemBar);
      player.quests = save.quests ? { ...save.quests } : {};
      zaaps_decouverts = save.zaaps ? { ...save.zaaps } : {}; minimapBaseImage = null; bigMapBaseImage = null;
      if (typeof save.wx === 'number' && typeof save.wy === 'number' && isWorldPosWalkable(save.wx, save.wy, OW_COLS, OW_ROWS, worldMap)) { owPlayer.wx = save.wx; owPlayer.wy = save.wy; }
      else spawnPlayerAtClassStatue(player.classId);
      owPlayer.waypoints = []; owPlayer.pendingZaap = null; owPlayer.pendingPortal = null; owPlayer.pendingMob = null;
      if (betaTestAdded) saveGameState();
      launchOverworldFromMenu(false);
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
    function closeAllHudModals() { document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open')); pendingActionConfirmation = null; ['spell-panel', 'panel-quetes', 'panel-bestiaire', 'panel-inventaire', 'panel-personnage', 'big-minimap-modal'].forEach(id => { const p = document.getElementById(id); if (p) p.classList.remove('open'); }); owHoverMob = null; owHoverTile = null; owHoverPlayer = false; intHoverPlayer = false; combatHoverTile = null; combatHoverPlayer = false; if (combatState && combatState.zoneHoverTiles) combatState.zoneHoverTiles.clear(); renderCombatTargetPanel(); closeSpellDetail(); closeCombatEntitySheet(); closePnjContextMenu(); bigMapHi = null; bigMapHiBiome = null; const bz = document.getElementById('big-map-zone-name'); if (bz) bz.textContent = ''; }
    function openHudModal(id) {
      if (id === 'panel-sorts') { openSpellPanel(); return; }
      if (id === 'panel-quetes') { openQuestsPanel(); return; }
      if (id === 'panel-bestiaire') { openBestiairePanel(); return; }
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
      dressage: 'Caractéristique des invocations : chaque point ajoute +1 dégât dans chaque élément et +1 % de PV maximum à vos invocations.',
      xp: 'Augmente l\u2019expérience gagnée à la fin des combats.',
      puissance: 'Augmente les 4 maîtrises élémentaires (+1 % de dégâts par point). Indépendante des caractéristiques élémentaires : un malus de Puissance n’affecte que la Puissance.',
      dommages: 'Ajoute des dégâts fixes supplémentaires à toutes vos attaques.',
      soins: 'Augmente l\u2019efficacité de vos sorts de soin.',
      bouclier: 'Augmente les boucliers que vous octroient vos sorts.',
      cc: 'Chance qu\u2019un sort inflige un coup critique (dégâts × 1,3, plafond 100 %).',
      retrait_pa: 'Chance de retirer des Points d\u2019Action à l\u2019adversaire.',
      res_pa: 'Résiste aux tentatives adverses de retrait de vos Points d\u2019Action.',
      retrait_pm: 'Chance de retirer des Points de Mouvement à l\u2019adversaire.',
      res_pm: 'Résiste aux tentatives adverses de retrait de vos Points de Mouvement.',
      volonte: 'Caractéristique unique des retraits de PA et de PM. À Volonté égale : 30 % de réussite par point tenté, +1 % par 3 points d’écart en votre faveur (plafond 90 %, plancher 10 %).',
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
        row.innerHTML = `<div class="carac-name" ${statTipAttrs(r.k, r.n)}><strong>${getIconSVG(r.i)} ${r.n}</strong><span>${r.d}</span></div><div class="carac-controls"><span class="carac-val">${formatCaracDisplay(r.k)}</span>${btn}</div>`;
        list.appendChild(row);
      });
      document.getElementById('carac-derived-grid').innerHTML = `
        <div class="stat-box" ${statTipAttrs('cc', 'Coups critiques')}><span>${getIconSVG('critique')} Coups critiques</span><strong>${getSpellCritChance()} % (base 5 %)</strong></div>
        <div class="stat-box" ${statTipAttrs('xp', "Gain d'XP")}><span>${getIconSVG('xp')} Gain d'XP</span><strong>+${getLevelXpBonusPercent()}%</strong></div>
        <div class="stat-box" ${statTipAttrs('puissance', 'Puissance')}><span>${getIconSVG('puissance')} Puissance</span><strong>${formatPuissanceDisplay()}</strong></div>
        <div class="stat-box" ${statTipAttrs('dommages', 'Bonus Dommages')}><span>${getIconSVG('dommages')} Bonus Dommages</span><strong>+${getTotalStat('dommages')}</strong></div>
        <div class="stat-box" ${statTipAttrs('soins', 'Bonus Soins')}><span>${getIconSVG('soins')} Bonus Soins</span><strong>+${getTotalStat('soins')}</strong></div>
        <div class="stat-box" ${statTipAttrs('bouclier', 'Bonus Bouclier')}><span>${getIconSVG('bouclier')} Bonus Bouclier</span><strong>+${getTotalStat('bouclier')} (+${getTotalStat('bouclierPct')}%)</strong></div>
        <div class="stat-box" ${statTipAttrs('volonte', 'Volonté')}><span>${getIconSVG('volonte')} Volonté</span><strong>${getVolonteDisplay()}</strong></div>
        <div class="stat-box" ${statTipAttrs('dressage', 'Dressage')}><span>${getIconSVG('invocations')} Dressage (équipement)</span><strong>${getTotalStat('dressage')}</strong></div>
        <div class="stat-box" ${statTipAttrs('tacle', 'Tacle')}><span>${getIconSVG('tacle')} Tacle</span><strong>${getTacle()}</strong></div>
        <div class="stat-box" ${statTipAttrs('fuite', 'Fuite')}><span>${getIconSVG('fuite')} Fuite</span><strong>${getFuite()}</strong></div>
        <div class="stat-box" ${statTipAttrs('resTerre', 'Résistance Terre')}><span>${getIconSVG('force', true)} Résistance Terre</span><strong>${getResElem('Terre')} %</strong></div>
        <div class="stat-box" ${statTipAttrs('resFeu', 'Résistance Feu')}><span>${getIconSVG('intelligence', true)} Résistance Feu</span><strong>${getResElem('Feu')} %</strong></div>
        <div class="stat-box" ${statTipAttrs('resEau', 'Résistance Eau')}><span>${getIconSVG('chance', true)} Résistance Eau</span><strong>${getResElem('Eau')} %</strong></div>
        <div class="stat-box" ${statTipAttrs('resAir', 'Résistance Air')}><span>${getIconSVG('agilite', true)} Résistance Air</span><strong>${getResElem('Air')} %</strong></div>`;
    }

    function renderPersonnagePanel() {
      const cls = getCurrentClass();
      document.getElementById('p-char-title').textContent = 'Tes caract\u00e9ristiques';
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
          if (item.meat) {
            slot.title += ' \u2014 Double-cliquer pour cuisiner';
            slot.ondblclick = () => cookMeatItem(idx);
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

    // --- C1 : cuisine des viandes crues ---
    // Chaque viande crue (drop meat, taux de reference 7 %) peut etre cuisinee
    // hors combat en un plat consommable. La valeur du plat depend de la zone ou
    // l'on cuisine : Prairie 8, Plaines des champs 12, Foret 16, Le Lac 20,
    // Le Cimetiere 24 PV (zone inconnue : valeur par defaut Prairie).
    const COOK_HP_BY_ZONE = { prairie: 8, champs: 12, foret: 16, lac: 20, cimetiere: 24 };
    const COOK_DEFAULT_HP = 8;
// C1 (controle) : chaque cuisson consomme 1 Sel + 1 Poivre + 1 Fines herbes,

// achetes au tavernier (MARCHAND_STOCK). Un echec (four absent, ingredient

// manquant, sac plein) ne consomme rien.

const COOK_INGREDIENTS = [{ id: 'sel', name: 'Sel' }, { id: 'poivre', name: 'Poivre' }, { id: 'fines_herbes', name: 'Fines herbes' }];

    function currentCookZoneKey() {
      if (COOK_HP_BY_ZONE[lastBiomeId]) return lastBiomeId;
      const t = worldToTile(owPlayer.wx, owPlayer.wy, OW_COLS, OW_ROWS);
      const tile = t ? mapZoneResolve(t.x, t.y) : null;
      return tile && COOK_HP_BY_ZONE[tile.biome] ? tile.biome : null;
    }
    function cookDishName(raw) { return raw.name + (raw.id === 'carre_porc' ? ' cuisin\u00e9' : ' cuisin\u00e9e'); }
// C1 (controle) : la cuisson se fait uniquement aupres du four de la taverne

// (la cheminee de l'auberge), jamais depuis la carte ou un donjon.

function nearTavernOven() {

  if (currentScene !== 'INTERIOR' || !instanceState || !instanceState.activeInstance) return false;

  const def = instanceState.activeInstance, ip = instanceState.player;

  for (let y = 0; y < def.rows; y++) for (let x = 0; x < def.cols; x++) {

    const cell = instanceState.grid[y] && instanceState.grid[y][x];

    if (cell && (cell.prop === 'fireplace' || cell.prop === 'four')) {

      const p = intTileToWorld(x, y);

      if (Math.hypot(ip.wx - p.x, ip.wy - p.y) <= 60) return true;

    }

  }

  return false;

}

function bagCount(id) { const it = player.inventory.find(i => i.id === id); return it ? (it.qty || 1) : 0; }

function removeOneFromBag(id) {

  const idx = player.inventory.findIndex(i => i.id === id); if (idx < 0) return;

  const it = player.inventory[idx]; it.qty = (it.qty || 1) - 1;

  if (it.qty <= 0) player.inventory.splice(idx, 1);

}

    function cookMeatItemById(id) { const idx = player.inventory.findIndex(i => i.id === id); if (idx >= 0) cookMeatItem(idx); }
    function cookMeatItem(bagIdx) {

      const item = player.inventory[bagIdx];

      if (!item || !item.meat) { showToast('Cet objet ne se cuisine pas.'); return; }

      if (currentScene === 'COMBAT') { showToast('Impossible de cuisiner en combat !'); return; }

      // C1 (controle) : la cuisson exige d'etre aupres du four de la taverne

      // et de consommer les ingredients du marchand. Un echec ne consomme rien.

      if (!nearTavernOven()) { showToast('\ud83d\udd25 Il faut \u00eatre aupr\u00e8s du four de la taverne pour cuisiner.'); return; }

      const missing = COOK_INGREDIENTS.filter(ing => bagCount(ing.id) < 1);

      if (missing.length) { showToast('Il manque pour cuisiner : ' + missing.map(m => m.name).join(', ') + ' (vendus par le tavernier).'); return; }

      const zone = currentCookZoneKey();

      const hp = COOK_HP_BY_ZONE[zone] || COOK_DEFAULT_HP;

      const dish = { id: 'cuit_' + item.id, name: cookDishName(item), icon: '\ud83c\udf72', cat: 'consumable', hpRestore: hp, qty: 1, desc: 'Plat chaud cuisin\u00e9 au four de la taverne : restaure ' + hp + ' PV (hors combat).' };

      const existing = player.inventory.find(i => i.id === dish.id);

      if (!existing && player.inventory.length >= INVENTORY_SLOT_COUNT) { showToast('Sac plein !'); return; }

      item.qty = (item.qty || 1) - 1; if (item.qty <= 0) player.inventory.splice(bagIdx, 1);

      COOK_INGREDIENTS.forEach(ing => removeOneFromBag(ing.id));

      if (existing) existing.qty = (existing.qty || 1) + 1; else player.inventory.push(dish);

      addChatMessage('\ud83c\udf72 ' + dish.name + ' : +' + hp + ' PV.', '#a16207');

      showToast('Plat pr\u00eat : +' + hp + ' PV (' + dish.name + ')');

      updateHudAll(); renderInventairePanel(); refreshOpenPanels(); saveGameState();

    }


    function fighterBuffs(f) { return f.buffs || (f.buffs = []); }
    function getBuffVal(f, key) { return fighterBuffs(f).filter(b => b.key === key).reduce((s, b) => s + b.val, 0); }
    // Deux effets positifs de meme cle se rafraichissent (valeur max, duree max) :
    // relancer un boost ne le cumule pas. Les malus (valeur negative) se cumulent
    // toujours en instances independantes, meme issus du meme sort (decision validee) :
    // leur equilibrage passe par les limites de lancers (castPerTurn/castPerTarget).
    // Buffs et malus restent independants entre eux : un buff qui expire ne supprime
    // jamais un malus, les valeurs effectives sont recalculees depuis les effets actifs.
    function applyFighterBuff(f, key, val, turns) { const arr = fighterBuffs(f); if (val < 0) { arr.push({ key, val, turns }); return; } const ex = arr.find(b => b.key === key && b.val >= 0); if (ex) { ex.val = Math.max(ex.val, val); ex.turns = Math.max(ex.turns, turns); } else arr.push({ key, val, turns }); }
    function tickFighterBuffs(f) { const arr = fighterBuffs(f); for (let i = arr.length - 1; i >= 0; i--) { arr[i].turns -= 1; if (arr[i].turns <= 0) { if (arr[i].key === 'vitalite') { f.maxHp = Math.max(1, f.maxHp - arr[i].val); f.hp = Math.min(f.hp, f.maxHp); } arr.splice(i, 1); } } }
    // --- Socle des effets temporaires (instances independantes) ---
    function fighterDotHots(f) { return f.dotHots || (f.dotHots = []); }
    // Ajoute une instance de buff independante (pas de fusion par max) : chaque lancer cree sa propre entree.
    function addFighterBuffInstance(f, key, val, turns, source) { fighterBuffs(f).push({ key, val, turns, source: source || null }); }
    // --- Caracteristiques effectives (etape 4 + clarification 2026-12-10) ---
    // 1 point de Puissance = +1 % de degats pour chacune des 4 maitrises elementaires.
    // Puissance et caracteristiques elementaires sont INDEPENDANTES : un malus de
    // Puissance n'affecte jamais Force, Intelligence, Chance ou Agilite.
    // Les valeurs brutes peuvent descendre sous zero (conservees pour qu'un bonus
    // ulterieur les fasse remonter) ; les calculs effectifs appliquent un plancher a 0.
    const ELEM_STAT_KEYS = { Terre: 'force', Feu: 'intelligence', Eau: 'chance', Air: 'agilite' };
    function fighterBaseStat(f, k) { return f === (combatState && combatState.playerFighter) ? getTotalStat(k) : (f[k] || 0); }
    function fighterPowerRaw(f) { return fighterBaseStat(f, 'puissance') + getBuffVal(f, 'puissance'); }
    function fighterRawStat(f, k) { return fighterBaseStat(f, k) + getBuffVal(f, k); }
    function fighterEffectivePuissance(f) { return Math.max(0, fighterPowerRaw(f)); }
    function fighterEffectiveStat(f, k) { return Math.max(0, fighterRawStat(f, k)); }
    // Maitrise elementaire effective : caracteristique effective + Puissance effective.
    function fighterMastery(f, elem) { const k = ELEM_STAT_KEYS[elem]; return k ? fighterEffectiveStat(f, k) + fighterEffectivePuissance(f) : 0; }
    // Soins : meilleure des 4 caracteristiques effectives, sans la Puissance.
    function fighterHealMastery(f) { return Math.max(fighterEffectiveStat(f, 'force'), fighterEffectiveStat(f, 'intelligence'), fighterEffectiveStat(f, 'chance'), fighterEffectiveStat(f, 'agilite')); }
    // --- Volonte et retraits PA/PM (etape 5) ---
    // Probabilite validee par point tente : P = clamp(round(30 + (Va - Vc) / 3), 10, 90).
    // Le calcul decimal est conserve en interne ; seul le pourcentage final est arrondi.
    // B2b : la Volonte d'un monstre est son TOTAL (esquive PA/PM de la fiche Retro,
    // portee par volonteTotal) et non BASE_VOLONTE + bonus comme pour le joueur.
    function fighterVolonte(f) {
      const isPlayer = f === (combatState && combatState.playerFighter);
      const base = isPlayer ? BASE_VOLONTE + (player.equipBonus.volonte || 0)
        : (f.volonteTotal !== undefined ? f.volonteTotal : (f.volonte || 0));
      return base + getBuffVal(f, 'volonte');
    }
    function retraitChancePct(caster, target) { return Math.max(10, Math.min(90, Math.round(30 + (fighterVolonte(caster) - fighterVolonte(target)) / 3))); }
    // Applique une instance DoT/HoT independante : { kind: 'dot'|'hot', source, elem, min, max, turns }.
    // Une instance appliquee au tour T se declenche aux debuts de tour T+1, T+2, ... T+turns.
    function applyFighterDotHot(f, inst) { const min = Math.max(0, Math.round(inst.min)), max = Math.max(min, Math.round(inst.max)); fighterDotHots(f).push({ kind: inst.kind, source: inst.source || null, elem: inst.elem || null, min, max, turns: Math.max(1, Math.round(inst.turns)) }); }
    // Etape 8a : creation d'une instance DoT/HoT a partir d'un sort.
    // Bornes par declenchement = jet de base du rang (spellNetRange), etendu par le bonus de relance si
    // actif au lancer (etape 7). Maitrise et dommages fixes ne s'appliquent pas aux instances : leur jet
    // est propre a chaque declenchement, comme la reference Retro "Dommages : X a Y (N tours)".
    // Une instance appliquee au tour T se declenche aux debuts de tour T+1, ..., T+turns de la cible ;
    // les instances sont independantes et cumulables, meme pour le meme sort.
    function spellDotHotTurns(sp, kind, lvl) { const arr = kind === 'hot' ? sp.healTurns : sp.damageTurns; return Array.isArray(arr) ? arr[spellRankIdx(lvl)] : arr; }
    function applySpellDotHot(fighter, sp, lvl, opts) {
      const o = opts || {};
      const r = spellNetRange(sp, lvl), rel = o.relance ? spellRelanceBonus(sp, lvl) : 0;
      applyFighterDotHot(fighter, { kind: o.kind, source: o.source || null, elem: o.kind === 'dot' ? (sp.elem || null) : null, min: r[0] + rel, max: r[1] + rel, turns: spellDotHotTurns(sp, o.kind, lvl) });
    }
    // Resistance elementaire effective d'un combattant (joueur : resTerre/resFeu/resEau/resAir ; ennemi : elemRes strong/weak).
    // Etape 8b : reduction generique des resistances elementaires — instances cumulables (cle 'res'+elem),
    // sans plancher (peut descendre tres bas sous zero), appliquee aux joueurs comme aux ennemis.
    function fighterElementalResPct(f, elem) { if (!elem) return 0; const debuff = getBuffVal(f, 'res' + elem); if (f.elemRes) { if (f.elemRes.strong === elem) return 25 + debuff; if (f.elemRes.weak === elem) return -25 + debuff; return debuff; } return (f['res' + elem] || 0) + debuff; }
    function triggerFighterDotHots(f) {
      const arr = fighterDotHots(f);
      for (const inst of arr) {
        // Etape 8a : le coup critique est jete a chaque declenchement (x1,3, chance de la source),
        // comme pour les degats directs et les soins ; les boucliers ne sont jamais concernes.
        const crit = inst.source && Math.random() * 100 < fighterCritChance(inst.source);
        let amount = inst.min + Math.floor(Math.random() * (inst.max - inst.min + 1));
        if (crit) amount = Math.round(amount * CRIT_MULTIPLIER);
        if (inst.kind === 'hot') {
          // HoT : regles de soin (pas de resistances), plafonne aux PV max.
          const healed = Math.max(0, Math.min(amount, f.maxHp - f.hp));
          f.hp += healed;
          if (healed > 0) { if (crit) addCombatFloatingText('Soin critique !', f.x, f.y, '#facc15'); addCombatFloatingText('+' + healed + ' PV', f.x, f.y, '#4ade80'); addCombatLog('💚 ' + f.name + ' recupere ' + healed + ' PV' + (crit ? ' (soin critique)' : ''), '#4ade80'); }
        } else {
          // DoT : reduit par les resistances effectives au moment du declenchement, ignore le bouclier (vrais PV),
          // ne declenche jamais de renvoi, pas de poussee/vol/retrait. Le critique s'applique avant les
          // resistances, comme dans le pipeline commun des degats.
          const resPct = fighterElementalResPct(f, inst.elem);
          const dmg = Math.max(1, Math.round(amount * (1 - resPct / 100)));
          f.hp = Math.max(0, f.hp - dmg); f.hitFlash = 1.0;
          if (crit) addCombatFloatingText('Coup critique !', f.x, f.y, '#facc15');
          addCombatFloatingText('-' + dmg + ' PV', f.x, f.y, '#f87171');
          addCombatLog('💀 ' + f.name + ' subit ' + dmg + ' PV de degats continus' + (resPct ? ' (resistance ' + resPct + ' %)' : '') + (crit ? ' (critique)' : ''), '#f87171');
        }
      }
      // Decrements des durees apres declenchement : une instance duree N se declenche exactement N fois.
      for (let i = arr.length - 1; i >= 0; i--) { arr[i].turns -= 1; if (arr[i].turns <= 0) arr.splice(i, 1); }
    }
    // Debut de tour unifie d'un combattant : compteurs de lancers (A1) + effets temporaires.
    // Ordre : declenchement des instances DoT/HoT, puis expiration des instances, puis buffs classiques.
    function beginFighterTurn(f) {
      if (f.castState) AifusSpellLimits.beginCasterTurn(f.castState);
      triggerFighterDotHots(f);
      tickFighterBuffs(f);
      // Plafond dynamique : si les PV max ont baisse (expiration de vitalite), le bouclier est reduit.
      clampFighterShield(f);
    }
    // --- Pipeline commun des degats (etape 3) ---
    // Bouclier : reserve de PV supplementaire sans duree, plafonnee a la moitie des PV max.
    function maxFighterShield(f) { return Math.floor(f.maxHp / 2); }
    function clampFighterShield(f) { const cap = maxFighterShield(f); if ((f.shield || 0) > cap) f.shield = cap; if (f.shield < 0) f.shield = 0; }
    // Cumul additif dans la limite du plafond : l'excedent est perdu (pas de renouvellement ni de reserve).
    function applyFighterShield(f, val) { clampFighterShield(f); f.shield = Math.min(maxFighterShield(f), (f.shield || 0) + Math.max(0, Math.round(val))); }
    // Pipeline d'un montant de degats entrants deja calcule par l'appelant (jet, maitrise, fixes, CC, falloff de zone).
    // Ordre valide : resistances effectives (plafond 50 %, immunite 100 %) -> renvoi % (apres resistances,
    // avant bouclier du defenseur) -> bouclier -> PV. Le renvoi ignore bouclier et resistances de l'attaquant,
    // touche ses vrais PV, n'est jamais re-declenche, plafonne aux degats apres resistances et ne peut pas tuer.
    // Options : { elem, ignoreResistances, allowRenvoi (defaut true) }.
    function resolveIncomingDamage(attacker, defender, amount, opts) {
      const o = opts || {};
      const result = { initial: Math.round(amount), afterResistances: 0, renvoi: 0, shieldAbsorbed: 0, hpLost: 0, killed: false };
      if (result.initial <= 0) { result.killed = defender.hp <= 0; return result; }
      if (o.ignoreResistances) {
        result.afterResistances = result.initial;
      } else {
        const raw = fighterElementalResPct(defender, o.elem);
        if (raw >= 100) {
          result.afterResistances = 0; // immunité complète
        } else {
          result.afterResistances = Math.max(1, Math.round(result.initial * (1 - Math.min(50, raw) / 100)));
        }
      }
      if (result.afterResistances <= 0) { result.killed = defender.hp <= 0; return result; }
      if (o.allowRenvoi !== false && attacker && attacker !== defender && attacker.hp > 0) {
        const refPct = getBuffVal(defender, 'renvoi');
        if (refPct > 0) {
          result.renvoi = Math.min(result.afterResistances, Math.max(0, Math.round(result.afterResistances * refPct / 100)));
          if (result.renvoi > 0) attacker.hp = Math.max(1, attacker.hp - result.renvoi); // jamais mortel (min 1 PV)
        }
      }
      result.shieldAbsorbed = Math.min(defender.shield || 0, result.afterResistances);
      if (result.shieldAbsorbed > 0) defender.shield -= result.shieldAbsorbed;
      const toHp = result.afterResistances - result.shieldAbsorbed;
      result.hpLost = Math.min(defender.hp, toHp);
      if (result.hpLost > 0) defender.hp -= result.hpLost;
      result.killed = defender.hp <= 0;
      if (result.hpLost > 0 && !result.killed && typeof applyEniripsaBigHitPassive === 'function') applyEniripsaBigHitPassive(defender, result.hpLost, attacker);
      return result;
    }
    // Combattant vivant occupant une case (joueur ou ennemi), éventuellement exclu.
    function fighterAt(x, y, exclude) {
      const pf = combatState.playerFighter;
      if (pf && pf !== exclude && pf.hp > 0 && pf.x === x && pf.y === y) return pf;
      return combatState.enemies.find(e => e !== exclude && e.hp > 0 && e.x === x && e.y === y) || null;
    }
    // Résolution des poussées : de la cible la plus éloignée de l'origine vers la plus proche.
    // Collision contre un obstacle : (référence du sort) × 25 % × cases restantes au contact ; ignore
    // entièrement les résistances, aucun renvoi ni vol de vie, mais passe par le bouclier.
    // Entrechoquement : 50 % des dégâts de collision théoriques de la cible précédente (avant bouclier),
    // fixes, ignorent les résistances, passent par le bouclier, ni renvoi ni vol de vie.
    function resolveFighterPushes(origin, requests) {
      const sorted = requests.slice().sort((a, b) => (Math.abs(b.fighter.x - origin.x) + Math.abs(b.fighter.y - origin.y)) - (Math.abs(a.fighter.x - origin.x) + Math.abs(a.fighter.y - origin.y)));
      const theoretical = new Map();
      let anyKilled = false;
      for (const req of sorted) {
        const te = req.fighter;
        const dx = te.x - origin.x, dy = te.y - origin.y;
        const dirx = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0;
        const diry = dirx ? 0 : Math.sign(dy);
        if (!dirx && !diry) continue;
        let moved = 0, blocker = null;
        for (let s = 0; s < req.want; s++) {
          const nx = te.x + dirx, ny = te.y + diry;
          if (nx < 0 || ny < 0 || nx >= COMBAT_COLS || ny >= COMBAT_ROWS || combatState.grid[ny][nx] === 1) { blocker = 'wall'; break; }
          const occ = fighterAt(nx, ny, te);
          if (occ) { blocker = occ; break; }
          te.x = nx; te.y = ny; te.renderX = nx; te.renderY = ny; moved++;
        }
        if (moved) { addCombatFloatingText('Repoussé', te.x, te.y, '#fbbf24'); addCombatLog('💨 ' + te.name + ' est repoussé.', '#fbbf24'); }
        if (blocker === 'wall') {
          const col = Math.round((req.reference || 0) * 0.25 * (req.want - moved));
          if (col > 0) {
            theoretical.set(te, col);
            const r = resolveIncomingDamage(null, te, col, { allowRenvoi: false, ignoreResistances: true });
            te.hitFlash = 1.0;
            addCombatFloatingText('-' + r.afterResistances + ' PV (poussée)', te.x, te.y, '#fb923c');
            addCombatLog('💥 ' + te.name + ' est bloqué par un obstacle : -' + r.afterResistances + ' PV de poussée', '#fb923c');
          }
        } else if (blocker && (theoretical.get(blocker) || 0) > 0) {
          const amt = Math.round(theoretical.get(blocker) / 2);
          if (amt > 0) {
            theoretical.set(te, amt);
            const r = resolveIncomingDamage(null, te, amt, { allowRenvoi: false, ignoreResistances: true });
            te.hitFlash = 1.0;
            addCombatFloatingText('-' + r.afterResistances + ' PV (entrechoquement)', te.x, te.y, '#fb923c');
            addCombatLog('💥 ' + te.name + ' percute ' + blocker.name + ' : -' + r.afterResistances + ' PV', '#fb923c');
          }
        }
        if (te.hp <= 0) anyKilled = true;
      }
      return anyKilled;
    }
    function computeSpellEffectValue(sp, lvl, opts) {
      const r = spellNetRange(sp, lvl);
      // M1 : le lanceur peut etre un monstre (opts.caster) ; par defaut le joueur.
      const caster = opts && opts.caster ? opts.caster : (combatState ? combatState.playerFighter : null);
      const isPlayerCaster = caster === (combatState ? combatState.playerFighter : null);
      // Etape 7 : bonus de relance = augmentation des dommages de base du sort
      // (etend les deux bornes du jet) ; applique avant maitrise et dommages fixes,
      // il traverse naturellement le critique (x1,3) et les degats de collision.
      const relBonus = opts && opts.relance ? spellRelanceBonus(sp, lvl) : 0;
      const base = r[0] + relBonus + Math.floor(Math.random() * (r[1] - r[0] + 1));
      if (sp.kind === 'shield') return isPlayerCaster ? Math.round((base + getTotalStat('bouclier')) * (1 + getTotalStat('bouclierPct') / 100)) : base;
      // Etape 4 : maitrise elementaire effective (degats) ou meilleure caracteristique
      // effective sans Puissance (soins), joueurs uniquement. Monstres : jet brut de la
      // fiche Xixou (aucune maitrise ni dommages fixes), buffs de dommages inclus (Fureur).
      const pct = caster && isPlayerCaster ? (sp.kind === 'heal' ? fighterHealMastery(caster) : fighterMastery(caster, sp.elem)) : 0;
      const flat = (sp.kind === 'heal' ? (isPlayerCaster ? getTotalStat('soins') : 0) : (isPlayerCaster ? getTotalStat('dommages') : 0)) + (caster ? getBuffVal(caster, 'dommages') : 0);
      let modifiedDamage = Math.round(base * (1 + pct / 100)) + flat;
      // Etape 6 : coup critique (CRIT_MULTIPLIER = 1.3), applique apres maitrise+fixes
      // et avant les degats finaux ; seuls les boucliers ne critiquent jamais.
      if (opts && opts.crit && sp.kind !== 'shield') modifiedDamage = Math.round(modifiedDamage * CRIT_MULTIPLIER);
      // Mutilation : +x % de degats finaux, joueurs uniquement.
      const finalDamagePct = caster && isPlayerCaster && (sp.kind === 'damage' || sp.kind === 'debuff') ? getBuffVal(caster, 'finalDamage') : 0;
      return Math.round(modifiedDamage * (1 + finalDamagePct / 100));
    }
    const BUFF_LABELS = { dommages: v => '+' + v + ' de dommages', puissance: v => '+' + v + ' Puissance', finalDamage: v => '+' + v + ' % de dégâts finaux', vitalite: v => '+' + v + ' en vitalité', po: v => '+' + v + ' à la portée', crit: v => (v > 0 ? '+' + v : String(v)) + ' aux coups critiques', pa: v => '+' + v + ' PA', pm: v => (v > 0 ? '+' + v : String(v)) + ' PM', renvoi: v => 'Renvoie ' + v + ' % des dommages subis', enracine: v => 'Enraciné (téléportations bloquées)', poison_pa: v => 'Poison : -' + v + ' PV par PA utilisé' };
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
        if (sp.kind === 'heal' && sp.healTurns) {
          // Etape 8a : soin sur la duree affiche comme la reference Retro (PDV rendus, N tours).
          const ht = spellDotHotTurns(sp, 'hot', lvl);
          lines.push({ icon: 'vitality', text: `PDV rendus : ${r[0]} à ${r[1]} (${ht} tour${ht > 1 ? 's' : ''}, au début du tour)` });
        } else {
        const dotTurns = sp.damageTurns ? spellDotHotTurns(sp, 'dot', lvl) : 0;
        const damageDuration = dotTurns ? ` (${dotTurns} tour${dotTurns > 1 ? 's' : ''}, au début du tour de la cible)` : '';
        const dotWord = sp.dotOnly ? 'Poison' : kindWord;
        lines.push({ icon: sp.kind === 'damage' ? 'element' : sp.kind === 'heal' ? 'vitality' : 'shield', text: `${sp.steal ? 'Vole' : dotWord + ' :'} ${r[0]} à ${r[1]} (${sp.elem.toLowerCase()})${damageDuration}` });
        }
        const pv = sp.push ? (Array.isArray(sp.push) ? sp.push[spellRankIdx(lvl)] : sp.push) : 0;
        if (pv) lines.push({ icon: 'push', text: `Fait reculer de ${pv} case${pv > 1 ? 's' : ''}` });
        if (sp.selfPct) lines.push({ icon: 'vitality', text: `Contrecoup : ${sp.selfPct} % des PV du lanceur` });
        const cm = Array.isArray(sp.critMalus) ? sp.critMalus[spellRankIdx(lvl)] : sp.critMalus;
        if (cm) { const cmt = Array.isArray(sp.critMalusTurns) ? sp.critMalusTurns[spellRankIdx(lvl)] : sp.critMalusTurns; lines.push({ icon: 'boost', text: `R\u00e9duit la chance de coup critique de la cible de ${-cm} (${cmt} tour${cmt > 1 ? 's' : ''})` }); }
        if (spellHasRelanceBonus(sp)) lines.push({ icon: 'boost', text: `Bonus de relance : +${spellRelanceBonus(sp, lvl)} dommages de base si relancé exactement au tour où le sort redevient disponible` });
      }
      if (sp.kind === 'buff') {
        const buffIcons = { po: 'range', dommages: 'boost', puissance: 'boost', finalDamage: 'boost', pa: 'pa', vitalite: 'vitality', crit: 'boost', renvoi: 'shield' };
        lines.push({ icon: buffIcons[sp.buff.type] || 'boost', text: spellBuffText(sp, lvl) });
        if (sp.selfPct) lines.push({ icon: 'vitality', text: `Contrecoup : ${sp.selfPct} % des PV du lanceur` });
      }
      if (sp.kind === 'teleport') lines.push({ icon: 'teleport', text: `Téléporte à une distance de ${spellNetRange(sp, lvl)[0]} cases maximum.` });
      const rp = Array.isArray(sp.retrait_pa) ? sp.retrait_pa[spellRankIdx(lvl)] : sp.retrait_pa;
      const rm = Array.isArray(sp.retrait_pm) ? sp.retrait_pm[spellRankIdx(lvl)] : sp.retrait_pm;
      if (rp > 0) lines.push({ icon: 'pa', text: sp.steal_pa ? `Vole ${rp} PA à la cible (1 tour)` : `PA perdus à la cible : ${rp} (1 tour)` });
      if (rm > 0) lines.push({ icon: 'pm', text: sp.steal_pm ? `Vole ${rm} PM à la cible (1 tour)` : `PM perdus à la cible : ${rm} (1 tour)` });
      // Etape 8b : retrait et vol de portee.
      const spo = Array.isArray(sp.steal_po) ? sp.steal_po[spellRankIdx(lvl)] : sp.steal_po;
      const rpo = Array.isArray(sp.retrait_po) ? sp.retrait_po[spellRankIdx(lvl)] : sp.retrait_po;
      if (spo > 0) lines.push({ icon: 'range', text: `Vole ${spo} PO à la cible (1 tour)` });
      else if (rpo > 0) lines.push({ icon: 'range', text: `Retire ${rpo} PO à la cible (1 tour)` });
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
        mk('Chance de coup critique de base : 5 %'),
        mk('CC actuels : ' + getSpellCritChance() + ' % (plafond 100 %)'),
        mk('Nb. de lancers par tour : ' + (sp.castPerTurn === null ? '-' : sp.castPerTurn)),
        mk('Nb. de lancers par tour par cible : ' + (sp.castPerTarget === null ? '-' : sp.castPerTarget)),
        mk('Nb. de tours entre deux lancers : ' + (sp.cooldown === null ? '-' : sp.cooldown)),
        ...(spellHasRelanceBonus(sp) ? [mk('Bonus à la relance : +' + spellRelanceBonus(sp, viewLvl) + ' dommages de base (si relancé exactement au tour de disponibilité)')] : [])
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

    function spellNetCritRange(sp, lvl) { const r = spellNetRange(sp, lvl); return [Math.round(r[0] * CRIT_MULTIPLIER), Math.round(r[1] * CRIT_MULTIPLIER)]; }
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
      if (now - hpRegenAcc >= 2000) { hpRegenAcc = now; player.hp = Math.min(max, player.hp + 1); updateProfileHpBar(); }
    }

    const CLASS_PASSIVE_TIPS = {
      iop: 'Iop — Cœur de Iop : au début de chaque tour, si PV > 50% : +1 PA, +50 Puissance, +50 Volonté (offensif). Si PV ≤ 50% : +1 PM, +100 Fuite, +25% résistances (défensif). Sur kill : +20% PV manquants soignés. Bravoure : jauge 200→500.',
      cra: 'Crâ — Étendue de Crâ : bonus de dégâts finaux selon la distance de la cible (1-10+ cases). Fin de tour si tous les ennemis à ≥ 3 cases : Dextérité (+1 PM, +1 PO, +75 Fuite).',
      eniripsa: 'Eniripsa — Mains d’Eniripsa : +20% PV max. Restauration : +2% soins par PA de sort de soin (max 50%). Main d’Eniripsa : à chaque coup subi, +5 Puissance et +1% résistances (30 cumuls max).'
    };
    function updateHudAll() {
      const cls = getCurrentClass();
      const clsIcon = document.getElementById('profile-class-icon');
      if (clsIcon) {
        clsIcon.innerHTML = CLASS_ICON_SVG[cls.id] || CLASS_ICON_SVG.iop;
        clsIcon.setAttribute('data-stat-name', cls.name + ' — Passif de classe');
        clsIcon.setAttribute('data-stat-tip', CLASS_PASSIVE_TIPS[cls.id] || '');
      }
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
      el.textContent = cfg ? '(Niveaux ' + cfg.zlMin + ' \u00e0 ' + cfg.zlMax + '+)' : '';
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
    // B2a (niveaux de zone) : zlMin/zlMax = plage de niveaux effectifs Aifus
    // attribuee INDIVIDUELLEMENT a chaque monstre du groupe par tirage aleatoire
    // uniforme entre les deux bornes (Prairie 1-4, Plaines des champs 5-6,
    // Foret 7-9, Lac 10-11, Cimetiere 12-13). Les especes rares gagnent en plus
    // +5 a +10 niveaux au spawn (decision validee). `min`/`max` restent la TAILLE
    // du groupe ; `conseille` conserve son role pour le calcul des etoiles
    // (groupStars) ; l'ancien `levelSpread` est supprime.
    const MOB_GROUP_CONFIG = {
      prairie:   { min: 1, max: 8, conseille: 1, zlMin: 1, zlMax: 4, species: ['bouftou', 'bouftou', 'boufton_blanc', 'boufton_noir', 'piou_rouge', 'piou_bleu', 'piou_rose'], rare: 'chef_guerre_bouftou' },
      champs:    { min: 1, max: 8, conseille: 3, zlMin: 5, zlMax: 6, species: ['tofu', 'tofu', 'rose_demoniaque', 'tournesol', 'pissenlit', 'champ_champ', 'piou_jaune', 'piou_vert'], rare: null },
      foret:     { min: 1, max: 8, conseille: 4, zlMin: 7, zlMax: 9, species: ['arakne', 'arakne', 'moskito', 'sanglier', 'larve', 'larve_bleue', 'larve_orange'], rare: null },
      lac:       { min: 1, max: 8, conseille: 6, zlMin: 10, zlMax: 11, species: ['crabe', 'crabe', 'piou_rouge', 'piou_bleu', 'piou_vert', 'piou_rose', 'piou_jaune'], rare: null },
      cimetiere: { min: 1, max: 5, conseille: 8, zlMin: 12, zlMax: 13, species: ['chafer'], rare: null }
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
        // B2a : niveau effectif individuel tire uniformement dans la plage de la
        // zone [zlMin ; zlMax] ; les rares gagnent +5 a +10 niveaux supplementaires.
        const lvl = Math.max(1, cfg.zlMin + Math.floor(Math.random() * (cfg.zlMax - cfg.zlMin + 1)) + (T.rare ? 5 + Math.floor(Math.random() * 6) : 0));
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
        if (t && t.walkable && !t.prop && MOB_GROUP_CONFIG[t.biome]) {
          placeMobAt(m, x, y);
          // D4 (persistance) : apres une victoire, le nouveau groupe qui repop
          // re-tire ses etoiles (nouvelle generation de seed) : un emplacement
          // a fortes etoiles ne peut pas etre exploite en boucle. Les etoiles
          // restent stables tant que le groupe vit.
          m.starGen = (m.starGen || 0) + 1;
          m.stars = null; m.starBonusPct = 0;
          m.seedA = m.seedA + m.starGen * 3.717; m.seedB = m.seedB + m.starGen * 1.313;
          assignGroupMembers(m, t.biome); return;
        }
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
    // B2a (progression des PV) : les PV des monstres suivent une courbe Aifus par
    // niveau effectif, ancoree sur les PV de base des fiches Retro (retroRef.hp au
    // niveau retroRef.refLevel). Exposant par defaut 0,87 = moyenne des 6 exposants
    // documentes (metas PV palier 1 -> palier 5) ; quand la meta hp5 est connue,
    // l'exposant est cale exactement : e = ln(hp5/hp) / ln(levelMax/refLevel).
    // Les dmg/xp conservent la progression lineaire existante (mul = 1 + 0,15 x (niv-1)).
    const MOB_HP_EXPONENT = 0.87;
    function computeMobHp(type, level) {
      const T = MOB_TYPES[type], ref = T && T.retroRef;
      if (!ref || !ref.hp || !ref.refLevel) return Math.round((T ? T.hp : 10) * (1 + 0.15 * ((level || 1) - 1)));
      const lvl = Math.max(1, level || ref.refLevel);
      let e = MOB_HP_EXPONENT;
      if (ref.hp5 && ref.levelMax && ref.levelMax > ref.refLevel && ref.hp5 > ref.hp) {
        e = Math.log(ref.hp5 / ref.hp) / Math.log(ref.levelMax / ref.refLevel);
      }
      return Math.max(1, Math.round(ref.hp * Math.pow(lvl / ref.refLevel, e)));
    }
    // B2b (caracteristiques cachees des monstres) : les 4 caracteristiques
    // elementaires d'un monstre sont EGALES et evoluent avec son niveau effectif.
    // Elles sont calculees par Aifus (aucune donnee offensive visible sur les
    // fiches Retro) a partir du profil offensif de l'espece (T.dmg) et de la
    // progression lineaire Aifus (+15 % par niveau, identique a dmg/xp) :
    //   base = 10 + T.dmg ; stat(niveau) = arrondi(base x (1 + 0,15 x (niveau - 1))).
    // La Puissance d'un monstre est toujours 0 (decision validee). Ces valeurs
    // alimentent le moteur (maitrises effectives, vols/malus de caracteristiques,
    // sorts de monstres en B5) mais restent masquees dans les interfaces (regle B2b).
    function mobElemStatBase(type) { const T = MOB_TYPES[type]; return 10 + (T ? T.dmg : 0); }
    function mobElemStat(type, level) { return Math.max(0, Math.round(mobElemStatBase(type) * (1 + 0.15 * ((level || 1) - 1)))); }
    function getMobMemberDef(type, level) {
      const T = MOB_TYPES[type], mul = 1 + 0.15 * (level - 1);
      // B2b : caracteristiques elementaires cachees (egales entre elles), Puissance 0
      // et Volonte totale = esquive PA/PM de la fiche Retro (esqPa = esqPm dans les donnees).
      const es = mobElemStat(type, level);
      // kamasMin/kamasMax : fourchette brute de l'espece, SANS le facteur mul —
      // la progression des kamas est geree uniquement par kamasLevelProgression
      // (+3 % par niveau, regle R2 validee : influence legere du niveau).
    // Volonte : la plus haute des esquives PA/PM de la fiche Retro (decision validee).
      return { name: `${T.name} Niv.${level}`, type, level, hp: computeMobHp(type, level), pa: T.pa, pm: T.pm, dmg: Math.round(T.dmg * mul), tacle: T.tacle, fuite: T.fuite, init: T.init || 40, xp: Math.round(T.xp * mul), kamasMin: T.kamasMin || 0, kamasMax: T.kamasMax || 0, elemRes: getMobElemRes(type), elemStats: { force: es, intelligence: es, chance: es, agilite: es }, puissance: 0, volonte: T.retroRef ? Math.max(T.retroRef.esqPa || 0, T.retroRef.esqPm || 0) : 0 };
    }
    // --- Refonte des kamas (R2) : fourchette par espece, progression legere par
    // niveau et multiplicateur de groupe de joueurs (meme principe que les drops).
    // Kamas = somme par monstre [rand(kamasMin ; kamasMax) x (1 + 0,03 x (niveau - 1))]
    //         x multiplicateur de groupe = 3 x (1 + 0,20 x (nbJoueurs - 1)), 1 a 6 joueurs.
    // L'ancien bonus de 10 % par monstre supplementaire est supprime (decision
    // definitive) : le nombre de monstres influence deja le total via leur tirage propre.
    // La rarete reste portee par la fourchette propre de chaque espece.
    function kamasLevelProgression(level) { return 1 + 0.03 * ((level || 1) - 1); }
    function kamasGroupMultiplier(playerCount) { const n = Math.max(1, Math.min(6, playerCount || 1)); return 3 * (1 + 0.20 * (n - 1)); }
    // Tirage reel (utilise par le versement de fin de combat via combatRewards).
    // rand injectable pour les tests ; arrondi a l'entier le plus proche.
    function rollGroupKamas(members, playerCount, rand = Math.random) {
      return Math.round(members.reduce((s, m) => {
        const d = getMobMemberDef(m.type, m.level);
        const span = Math.max(0, d.kamasMax - d.kamasMin);
        const drawn = d.kamasMin + (span > 0 ? Math.floor(rand() * (span + 1)) : 0);
        return s + drawn * kamasLevelProgression(m.level);
      }, 0) * kamasGroupMultiplier(playerCount));
    }
    // Fourchette estimee (affichage d'inspection) : memes progression et
    // multiplicateur que le tirage reel, bornes min/max de la somme.
    function estimateGroupKamasBounds(members, playerCount) {
      const mult = kamasGroupMultiplier(playerCount);
      const min = Math.round(members.reduce((s, m) => s + getMobMemberDef(m.type, m.level).kamasMin * kamasLevelProgression(m.level), 0) * mult);
      const max = Math.round(members.reduce((s, m) => s + getMobMemberDef(m.type, m.level).kamasMax * kamasLevelProgression(m.level), 0) * mult);
      return { min, max };
    }
    // --- Refonte des recompenses (R1) : XP de combat style DOFUS Retro ---
    // XP combat = round( somme XP base x C_ecart x C_dominant x C_significativite
    //                    x (1 + niveau x 0,03) ).
    // L'ancien bonus de 10 % par monstre supplementaire est supprime pour l'XP.
    // C_ecart : rendement maximal quand le niveau total des monstres vaut 90 a 110 %
    // du niveau du personnage ; au-dela, decroissance lineaire (-1 % par point
    // d'ecart au-dela des 10 premiers), plancher 0,10.
    function computeLevelGapCoefficient(totalMobLevel, playerLevel) {
      if (!playerLevel || playerLevel <= 0) return 1;
      const r = totalMobLevel / playerLevel;
      if (r >= 0.9 && r <= 1.1) return 1;
      const ecartPts = (r < 0.9 ? (0.9 - r) : (r - 1.1)) * 100;
      return Math.max(0.10, 1 - 0.01 * ecartPts);
    }
    // C_significativite (transposition solo du mecanisme Retro des "joueurs
    // significatifs") : le niveau du monstre le plus puissant compte ; le
    // personnage doit valoir au moins un tiers de ce niveau pour un rendement plein.
    function computeSignificanceCoefficient(playerLevel, members) {
      const maxMob = Math.max(1, ...members.map(m => m.level || 1));
      return playerLevel >= maxMob / 3 ? 1 : 0.5;
    }
    // C_dominant : le niveau du monstre le plus puissant module reellement le
    // rendement. A niveau total egal, un groupe contenant un monstre proche du
    // niveau du personnage rapporte davantage que des petits monstres nombreux :
    //   C_dominant = 0,75 + 0,25 x min(1 ; maxNiveauMonstre / niveauPersonnage)
    // - rendement plein seulement si le groupe contient un monstre d'un niveau
    //   au moins egal a celui du personnage ;
    // - plancher 0,75 pour un groupe homogene de petits monstres (jamais de
    //   double penalite excessive avec C_ecart) ;
    // - ratio plafonne a 1 : un monstre sur-nivele ne donne aucun bonus
    //   supplementaire (la difficulte excessive reste penalisée par C_ecart
    //   et C_significativite), donc aucune strategie abusive possible.
    function computeDominantMonsterCoefficient(playerLevel, members) {
      const maxMob = Math.max(1, ...members.map(m => m.level || 1));
      if (!playerLevel || playerLevel <= 0) return 1;
      return 0.75 + 0.25 * Math.min(1, maxMob / playerLevel);
    }
    // Source de calcul unique : les estimations d'inspection (updateGroupRewards)
    // et le versement reel de fin de combat utilisent exactement cette fonction.
    function computeCombatXp(members, playerLevel) {
      if (!Array.isArray(members) || !members.length) return 0;
      const baseXp = members.reduce((s, m) => s + getMobMemberDef(m.type, m.level).xp, 0);
      const totalLevel = members.reduce((s, m) => s + m.level, 0);
      const gap = computeLevelGapCoefficient(totalLevel, playerLevel);
      const dominant = computeDominantMonsterCoefficient(playerLevel, members);
      const signif = computeSignificanceCoefficient(playerLevel, members);
      const levelBonus = 1 + getLevelXpBonusPercent(playerLevel) / 100;
      return Math.round(baseXp * gap * dominant * signif * levelBonus);
    }
    // D4 : systeme d'etoiles des groupes. Chaque groupe tire 0 a 10 etoiles de
    // facon aleatoire a son apparition, avec une courbe de rarete exponentielle
    // (0-2 etoiles courants, 10 etoiles exceptionnels). Un monstre rare dans le
    // groupe ajoute +2 etoiles. Bonus : +20 % d'XP et +20 % de butin par etoile
    // (0 etoile = aucun bonus). Les kamas ne sont JAMAIS concernes (arbitrage).
    const GROUP_STAR_BONUS_PCT = 20;
    const MOB_STAR_DECAY = 0.55;
    function rollGroupStars(rand) {
      const r = (rand || Math.random)();
      let total = 0; const w = [];
      for (let n = 0; n <= 10; n++) { const x = Math.exp(-MOB_STAR_DECAY * n); w.push(x); total += x; }
      let acc = 0;
      for (let n = 0; n <= 10; n++) { acc += w[n] / total; if (r < acc) return n; }
      return 10;
    }
    // D4 (persistance) : les etoiles sont derivees de la seed du groupe (sa position
    // dans le monde est stable) : le meme groupe garde les memes etoiles d'une session
    // a l'autre, tant qu'il n'a pas ete vaincu.
    function groupStarSeedRand(g) {
      return tileHash((g.seedA || 0) * 12.9898 + 4.1414, (g.seedB || 0) * 78.233 + 2.7183);
    }
    function computeGroupStars(g) {
      let s = rollGroupStars(() => groupStarSeedRand(g));
      if (g.members.some(m => MOB_TYPES[m.type] && MOB_TYPES[m.type].rare)) s = Math.min(10, s + 2);
      return s;
    }
    function groupStarMultiplier(g) {
      return 1 + GROUP_STAR_BONUS_PCT * groupStars(g) / 100;
    }
    function updateGroupRewards(g) {
      g.totalLevel = g.members.reduce((s, m) => s + m.level, 0);
      g.xpGain = computeCombatXp(g.members, player.level);
      // Kamas : fourchette estimee pour l'affichage + tirage reel (solo = 1 joueur ;
      // le futur multijoueur passera le nombre de joueurs reels).
      const bounds = estimateGroupKamasBounds(g.members, 1);
      g.kamasMin = bounds.min; g.kamasMax = bounds.max;
      g.kamasGain = rollGroupKamas(g.members, 1);
      // Etoiles (D4) : tirees a l'apparition du groupe (premier updateGroupRewards),
      // jamais re-tirees ensuite. XP x(1 + 20 % x etoiles) ; kamas sans bonus etoiles.
      if (g.stars == null) g.stars = computeGroupStars(g);
      const stars = g.stars;
      g.starBonusPct = GROUP_STAR_BONUS_PCT * stars;
      g.xpGain = Math.round(g.xpGain * (1 + GROUP_STAR_BONUS_PCT * stars / 100));
    }
    function groupIsAggressive(g) { return g.totalLevel >= player.level && g.members.some(m => { const d = MOB_TYPES[m.type]; return d && d.aggro; }); }
    function groupSpeciesLabel(g) { const c = {}; g.members.forEach(m => { c[m.type] = (c[m.type] || 0) + 1; }); return Object.entries(c).map(([t, n]) => `${n}x ${MOB_TYPES[t].name}`).join(' · '); }
    function groupLevelLabel(g) { return `${g.totalLevel} (${g.members.map(m => m.level).join(', ')})`; }
    // --- L1 : moteur de butin ---
    // Regles validees (spec bestiaire, sections 7 a 10) :
    //  - La Prospection est supprimee : toutes les lignes autorisees d'une table
    //    de butin sont accessibles sans condition de Prospection.
    //  - Multiplicateur de butin de base x3 applique aux taux de base
    //    (compensation de la disparition de la Prospection) ; taux final
    //    plafonne a 100 %.
    //  - Bonus de groupe : x3 solo, +20 % par joueur supplementaire (x6 a 6),
    //    formule commune aux recompenses (kamasGroupMultiplier, source unique).
    //  - Jets INDIVIDUELS : chaque joueur possede sa propre ligne de butin et
    //    ses propres jets (le futur multijoueur passera le nombre de joueurs
    //    reels et bouclera par joueur ; le tirage reste personnel).
    //  - Limites de quantite conservees par ligne (minQty/maxQty) : un seul
    //    tirage par ligne, par joueur et par monstre ; les monstres d'un groupe
    //    tirent independamment les uns des autres.
    //  - Filtrage (regle simplifiee validee) : ressources portant le nom de la
    //    creature, viandes, cles de donjon, equipements. Tout le reste est exclu
    //    (ex. la ligne "Eau" du Crabe sur Xixou).
    function lootGroupMultiplier(playerCount) { return kamasGroupMultiplier(playerCount); }
    function normalizeLootName(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    function isAllowedLootLine(type, drop) {
      if (!drop || !drop.name) return false;
      if (drop.cat === 'equip') return true; // equipements curates (pieces de panoplie ; les tables Retro porteront leur set)
      if (drop.meat) return true; // viandes : noms Retro authentiques (Carré de Porc, Cuisse de Bouftou...) sans le mot "viande" ; taux de reference MEAT_DROP_RATE (§9)
      if (drop.ofCreature || drop.specialDrop) return true; // exceptions curees a la main : ofCreature = ressource directement liee a la creature sans portage du nom (Petale Diabolique, Spore Molle...) ; specialDrop = drop particulier valide par l'utilisateur (Pain d'Incarnam sur les creatures d'Incarnam)
      const name = normalizeLootName(drop.name);
      if (/viande/.test(name)) return true; // toutes les viandes consommables
      if (/(^|[^a-z])clef?($|[^a-z])/.test(name)) return true; // cles de donjon
      const sp = MOB_TYPES[type];
      if (!sp || !sp.name) return false;
      const spName = normalizeLootName(sp.name);
      if (name.includes(spName)) return true;
      // Noms composes (ex. "Plume de Piou" pour le Piou Rouge) : un mot
      // significatif (3+ lettres) du nom de l'espece suffit.
      return spName.split(/\s+/).some(w => w.length >= 3 && name.includes(w));
    }
    function dropLineChance(baseChance, playerCount, starMult) {
      return Math.min(1, (baseChance || 0) * lootGroupMultiplier(playerCount) * (starMult || 1));
    }
    function rollMobDrop(type, playerCount, rand, opts) {
      const rnd = rand || Math.random, players = Math.max(1, Math.min(6, playerCount || 1));
      const starMult = opts && opts.starMult ? opts.starMult : 1; // D4 : bonus de butin des etoiles
      const out = [];
      (MOB_DROPS[type] || []).forEach(d => {
        if (!isAllowedLootLine(type, d)) return; // filtrage L1 (defensif)
        if (rnd() >= dropLineChance(d.chance, players, starMult)) return;
        const qty = d.minQty === d.maxQty ? d.minQty : d.minQty + Math.floor(rnd() * (d.maxQty - d.minQty + 1));
        const item = { id: d.id, name: d.name, icon: d.icon, cat: d.cat || 'resource', qty, desc: d.desc };
        if (d.meat) item.meat = true; // C1 : le flag meat suit l'item jusqu'a l'inventaire (cuisine)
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
      if (g.stars != null) return g.stars;
      return computeGroupStars(g);
    }
    // D4 : rendu des 5 emplacements d'etoiles. 1-5 : or (comme avant).
    // 6-9 : les etoiles au-dela de 5 deviennent rouges. 10 : melange or/rouge.
    function mobStarsHtml(n) {
      const filled = Math.min(n, 5);
      const red = Math.max(0, Math.min(5, n - 5));
      let html = '';
      for (let i = 0; i < 5; i++) {
        if (n >= 10) html += '<span class="mht-star mht-star-mix">\u2605</span>';
        else if (i < red) html += '<span class="mht-star mht-star-red">\u2605</span>';
        else if (i < filled) html += '<span class="mht-star">\u2605</span>';
        else html += '<span class="mht-star-off">\u2605</span>';
      }
      return html;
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
      starsHtml = mobStarsHtml(stars);
      // 4b (retour test) : au-dessus des etoiles, uniquement le niveau du groupe ;
      // en dessous, les noms un par un avec (Niv. X), l'espece rare en violet ;
      // pas de PV. Pas de badge ecrit : la couleur du nom signale la rarete.
      tip.innerHTML = '<div>Niveau ' + m.totalLevel + '</div>'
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
        + '<button class="mcm-btn" onclick="confirmUseZaap(contextZaap);">Utiliser</button>'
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
      let html = '<div class="mi-summary"><span>⭐ XP totale estimée : <b>' + m.xpGain + '</b></span><span>💰 Kamas estimés : <b>' + m.kamasMin + ' à ' + m.kamasMax + '</b></span>'
        + (m.stars > 0 ? '<span>\u2b50 Groupe ' + m.stars + ' \u00e9toile(s) : +' + m.starBonusPct + ' % XP et butin</span>' : '') + '</div>';
      html += '<div class="mi-species-list">';
      Object.entries(bySpecies).forEach(([t, info]) => {
        const drops = (MOB_DROPS[t] || []).map(d => {
          const qty = d.minQty !== d.maxQty ? ' (x' + d.minQty + '-' + d.maxQty + ')' : '';
          return '<div class="mi-drop"><span>' + d.icon + ' ' + d.name + '</span><b>' + Math.round(d.chance * 100) + '%' + qty + '</b></div>';
        }).join('');
        const er = MOB_TYPES[t] ? getMobElemRes(t) : null;
        const sortsTxt = (typeof AifusMobSpells !== 'undefined' && AifusMobSpells) ? AifusMobSpells.speciesSpells(t).map(sp => sp.name + ' (' + sp.cost + ' PA)').join(' · ') : '';
        html += '<div class="mi-species"><div class="mi-species-title">' + (MOB_TYPES[t] ? MOB_TYPES[t].icon + ' ' + MOB_TYPES[t].name : t) + ' ×' + info.count + ' <em>(Niv. ' + info.levels.join(', ') + ')</em></div>'
        + (MOB_TYPES[t] && MOB_TYPES[t].family && MOB_FAMILIES[MOB_TYPES[t].family] ? '<div class="mi-family">Famille : ' + MOB_FAMILIES[MOB_TYPES[t].family].name + '</div>' : '') + (er ? '<div class="mi-res">Résistance ' + er.strong + ' : +25 % · Faiblesse ' + er.weak + ' : -25 %</div>' : '') + (sortsTxt ? '<div class="mi-res">Sorts : ' + sortsTxt + '</div>' : '') + (drops || '<div class="mi-drop">Aucun butin répertorié</div>') + '</div>';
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
    // Etape 4 (C2) : encart du combattant actif, haut-gauche (illustration + nom + niveau).
    function turnCardSubtitle(fighter) {
      if (!fighter || fighter === (combatState ? combatState.playerFighter : null)) return 'À toi de jouer !';
      if (combatState && Array.isArray(combatState.enemies) && combatState.enemies.includes(fighter)) return 'À l’adversaire de jouer !';
      return 'À l’allié de jouer !';
    }
    function showTurnCard(fighter, subtitle) {
      const box = document.getElementById('combat-turn-notice');
      if (!box) return;
      const portrait = document.getElementById('combat-turn-portrait');
      const nameEl = document.getElementById('combat-turn-name');
      const lvlEl = document.getElementById('combat-turn-level');
      const subEl = document.getElementById('combat-turn-sub');
      if (!portrait || !nameEl || !lvlEl || !subEl) return;
      const isPlayer = !fighter || fighter === (combatState ? combatState.playerFighter : null);
      if (isPlayer) {
        portrait.innerHTML = CLASS_ICON_SVG[getCurrentClass().id] || CLASS_ICON_SVG.iop;
        nameEl.textContent = player.name;
        lvlEl.textContent = 'Niv. ' + player.level;
        subEl.textContent = subtitle || turnCardSubtitle(fighter);
      } else {
        const def = MOB_TYPES[fighter.type];
        portrait.textContent = def ? def.icon : '\u2753';
        // Le nom des monstres se termine par " Niv.X " : on retire ce suffixe, le niveau est deja affiche en dessous.
        nameEl.textContent = fighter.name.replace(/\s*Niv\.\s*\d+\s*$/, '');
        lvlEl.textContent = 'Niv. ' + fighter.level;
        subEl.textContent = subtitle || turnCardSubtitle(fighter);
      }
      box.style.display = 'flex';
    }
    function hideTurnCard() {
      const box = document.getElementById('combat-turn-notice');
      if (box) box.style.display = 'none';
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
      piou_vert: { base: 'piou', c1: '#16a34a', c2: '#86efac' }, // B2a : Piou Vert remplace le Piou Turquoise (teinte verte ; visuels en pause, ajustement minimal d'identite)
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

    function resizeOverworldCanvas() { const dpr = window.devicePixelRatio || 1; owCanvas._dpr = dpr; const cw = owCanvas.clientWidth || 1280, ch = owCanvas.clientHeight || 720; owCanvas.width = Math.round(cw * dpr); owCanvas.height = Math.round(ch * dpr); }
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

    document.addEventListener('mousedown', e => { if (e.target === owCanvas || e.target === intCanvas || e.target === combatCanvas) return; const cm = document.getElementById('mob-context-menu'); if (cm && cm.style.display === 'block' && !cm.contains(e.target)) closeMobContextMenu(); const pm2 = document.getElementById('pnj-context-menu'); if (pm2 && pm2.style.display === 'block' && !pm2.contains(e.target)) closePnjContextMenu(); const zm = document.getElementById('zaap-context-menu'); if (zm && zm.style.display === 'block' && !zm.contains(e.target)) closeZaapContextMenu(); const ces = document.getElementById('combat-entity-sheet'); if (ces && ces.classList.contains('open') && !ces.contains(e.target)) closeCombatEntitySheet(); });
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
      // Clic gauche sur un monstre : ni combat ni menu ; deplacement normal uniquement.
      // Le combat demarre exclusivement via le menu contextuel du clic droit (Attaquer).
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
      // Clic droit sur un monstre : menu contextuel (Attaquer / Examiner),
      // le combat ne demarre qu'apres un clic explicite sur " Attaquer ".
      if (mobHere) { closeMobContextMenu(); closePnjContextMenu(); openMobContextMenu(mobHere, e.clientX, e.clientY); }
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
      if (owHoverTile) { const cell = worldMap[owHoverTile.y][owHoverTile.x]; owCanvas.style.cursor = pnjNearPoint(wx, wy, 30) ? 'pointer' : (owHoverMob ? 'pointer' : ((cell.walkable || cell.zaapObj) ? 'pointer' : 'default')); }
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
      const w = owCanvas.clientWidth || 1280, h = owCanvas.clientHeight || 720, grad = owCtx.createLinearGradient(0,0,0,h);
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
        else if (biome && BIOME_INFO[biome]) { const cfg = MOB_GROUP_CONFIG[biome]; txt = BIOME_INFO[biome].label + (cfg ? ' \u2014 Niveaux ' + cfg.zlMin + ' \u00e0 ' + cfg.zlMax + '+' : ''); ico = getZoneIconSVG(biome); }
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
      updateOverworldPlayer(); updateOverworldMobs(); if (currentScene !== 'OVERWORLD') return;
      // Rendu HiDPI : dessin en coordonnees CSS, agrandi par le devicePixelRatio (pop-ups nets).
      const dpr = owCanvas._dpr || 1;
      owCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawDaySkyWithClouds();
      const cw = owCanvas.clientWidth || 1280, ch = owCanvas.clientHeight || 720;
      const corners = [{sx:0,sy:0},{sx:cw,sy:0},{sx:0,sy:ch},{sx:cw,sy:ch}];
      let minGx=OW_COLS, maxGx=0, minGy=OW_ROWS, maxGy=0;
      for (const c of corners) { const wx=(c.sx-cw/2)/owCamera.zoom+owCamera.x, wy=(c.sy-ch/2)/owCamera.zoom+owCamera.y, gx=(wx/(OW_TILE_W/2)+wy/(OW_TILE_H/2))/2, gy=(wy/(OW_TILE_H/2)-wx/(OW_TILE_W/2))/2; minGx=Math.min(minGx,gx);maxGx=Math.max(maxGx,gx);minGy=Math.min(minGy,gy);maxGy=Math.max(maxGy,gy); }
      const startX=Math.max(0,Math.floor(minGx)-5), endX=Math.min(OW_COLS-1,Math.ceil(maxGx)+6), startY=Math.max(0,Math.floor(minGy)-5), endY=Math.min(OW_ROWS-1,Math.ceil(maxGy)+6);
      owCtx.save(); owCtx.translate(cw/2,ch/2); owCtx.scale(owCamera.zoom,owCamera.zoom); owCtx.translate(-owCamera.x,-owCamera.y);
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
      hideTurnCard();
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
      hideTurnCard();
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
      closeCombatEntitySheet();
      renderCombatTargetPanel();
      const ro = document.getElementById('combat-recap-overlay'); if (ro) ro.classList.remove('open');
      setScreenVisibility(returnSceneFromCombat); resizeOverworldCanvas(); resizeInteriorCanvas(); updateHudAll();
    }
    function resizeCombatCanvas() { if (currentScene !== 'COMBAT') return; const dpr = window.devicePixelRatio || 1; combatCanvas._dpr = dpr; combatCanvas.width = Math.round(combatCanvas.clientWidth * dpr); combatCanvas.height = Math.round(combatCanvas.clientHeight * dpr); }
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
      // B3 : les especes engagees en combat sont marquees comme rencontrees.
      markBestiaireVus(members.map(mb => mb.type));
      const redCells = collectSpawnCells(arena.grid, arena.mTile, arena.formation.offsets, 8, null);
      const redShuffled = (redCells.length ? redCells : (arena.mTile ? [arena.mTile] : [])).slice().sort(() => Math.random() - 0.5);
      if (!redShuffled.length) redShuffled.push({ x: 0, y: 0 });
      const redKeys = new Set(redCells.map(c => c.x + ',' + c.y));
      // Correctif retour test 4a : une case de spawn par monstre, jamais de
      // doublon (le modulo reattribuait la meme case quand il manquait de cases).
      const usedSpawn = new Set();
      const enemies = members.map((mb, i) => {
        const d = getMobMemberDef(mb.type, mb.level);
        let es = redShuffled.find(c => !usedSpawn.has(c.x + ',' + c.y));
        if (!es) {
          const extra = collectSpawnCells(arena.grid, arena.mTile, arena.formation.offsets, members.length + redCells.length, usedSpawn);
          es = extra.find(c => !usedSpawn.has(c.x + ',' + c.y)) || es;
        }
        if (es) usedSpawn.add(es.x + ',' + es.y);
        return { name: d.name, type: mb.type, level: d.level, x: es.x, y: es.y, renderX: es.x, renderY: es.y,
          hp: d.hp, maxHp: d.hp, hoverDisplayHp: d.hp, shield: 0, pa: d.pa, maxPa: d.pa, pm: d.pm, maxPm: d.pm, dmg: d.dmg, init: d.init,
          force: d.elemStats.force, intelligence: d.elemStats.intelligence, chance: d.elemStats.chance, agilite: d.elemStats.agilite, puissance: d.puissance,
          tacle: d.tacle, fuite: d.fuite, elemRes: d.elemRes, volonte: 0, volonteTotal: d.volonte, hitFlash: 0, xpShare: 0, kamasShare: 0,
          castState: AifusSpellLimits.createCastState() };
      });
      const blueCells = collectSpawnCells(arena.grid, arena.pTile, arena.formation.offsets, 8, redKeys);
      if (blueCells.length) arena.pTile = blueCells[0];
      const combatRewards = { xp: 0, kamas: 0, drops: [], members: [], mob: activeMob || null };
      if (activeMob && Array.isArray(activeMob.members)) {
        updateGroupRewards(activeMob);
        combatRewards.xp = activeMob.xpGain; combatRewards.kamas = activeMob.kamasGain;
        const rawXsum = enemies.reduce((s, e) => s + getMobMemberDef(e.type, e.level).xp, 0) || 1;
        const mobKamasMid = e => { const d = getMobMemberDef(e.type, e.level); return (d.kamasMin + d.kamasMax) / 2; };
        const rawKsum = enemies.reduce((s, e) => s + mobKamasMid(e), 0) || 1;
        let accX = 0, accK = 0;
        enemies.forEach((e, i) => {
          const isLast = i === enemies.length - 1;
          e.xpShare = isLast ? (combatRewards.xp - accX) : Math.round(combatRewards.xp * getMobMemberDef(e.type, e.level).xp / rawXsum);
          e.kamasShare = isLast ? (combatRewards.kamas - accK) : Math.round(combatRewards.kamas * mobKamasMid(e) / rawKsum);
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
          tacle: getTacle(), fuite: getFuite(), resTerre: getResElem('Terre'), resFeu: getResElem('Feu'), resEau: getResElem('Eau'), resAir: getResElem('Air'), volonte: player.equipBonus.volonte || 0, hitFlash: 0,
          castState: AifusSpellLimits.createCastState()
        },
        enemies,
        enemyQueue: [], rewards: combatRewards
      };
      combatState.turnOrder = buildTurnOrder();
      document.getElementById('combat-banner-text').textContent = 'Formation ' + arena.formationName + ' : clique une case bleue pour placer ton personnage, puis sur Pr\u00eat.';
      showTurnCard(null, 'Phase de placement');
      beginTurnTimer();
      addCombatLog('\u2694\uFE0F Combat ! (Tacle:' + combatState.playerFighter.tacle + ' | Fuite:' + combatState.playerFighter.fuite + ')', '#facc15');
      addCombatLog('📍 Choisis ta case de placement (bleue), puis clique sur Pr\u00eat.', '#38bdf8');
      updateCombatUI();
    }

      
    function aliveEnemies() { return combatState.enemies.filter(e => e.hp > 0); }
    function enemyOccupied(x, y) { return combatState && combatState.enemies.some(e => e.hp > 0 && e.x === x && e.y === y); }
    function getBlockedGrid(grid) { return grid.map((row, y) => row.map((v, x) => (v === 1 || enemyOccupied(x, y)) ? 1 : 0)); }

    // B5 : chance d'esquive d'un tacle, en pourcentage (plafond 90 %, plancher 10 %).
    // Regle symetrique : monstres et joueurs utilisent exactement la meme formule
    // (tacle du bloqueur / fuite du mover, x 0,5).
    function tacleChancePct(mover, tackler, fuiteBonus) {
      const effectiveFuite = (mover.fuite || 0) + (fuiteBonus || 0);
      const rawP = effectiveFuite <= 0 ? (tackler.tacle > 0 ? 0.90 : 0.10) : (tackler.tacle / effectiveFuite) * 0.5;
      return Math.round(Math.min(0.90, Math.max(0.10, rawP)) * 100);
    }
    function resolveTacleCheck(mover, tackler, destX, destY) {
      const distBefore = Math.abs(mover.x - tackler.x) + Math.abs(mover.y - tackler.y);
      const distAfter = Math.abs(destX - tackler.x) + Math.abs(destY - tackler.y);
      if (distBefore !== 1 || distAfter <= 1) return true;
      const pct = tacleChancePct(mover, tackler, typeof getBuffVal === 'function' ? getBuffVal(mover, 'fuite') : 0), prob = pct / 100;
      // B5 : previsu des chances d'esquive affichee au joueur avant le jet
      if (combatState && mover === combatState.playerFighter) {
        addCombatFloatingText('\ud83c\udfc3 ' + pct + ' % esquive', mover.x, mover.y, '#93c5fd');
        addCombatLog(`\ud83c\udfc3 Chance d'esquiver le tacle de ${tackler.name} : ${pct} %`, '#93c5fd');
      }
      if (Math.random() < prob) {
        mover.pm = 0; addCombatFloatingText('🛡️ Taclé !', mover.x, mover.y, '#f87171');
        addCombatLog(`🛡️ ${mover.name} taclé par ${tackler.name} ! (${pct}%)`, '#f87171'); return false;
      } else {
        addCombatFloatingText('🏃 Esquive !', mover.x, mover.y, '#4ade80');
        addCombatLog(`🏃 ${mover.name} fuit le tacle (${pct}%)`, '#4ade80'); return true;
      }
    }

    // Retraits PA/PM (etape 5) : un jet independant par point tente, probabilite unique
    // basee sur la Volonte de l'attaquant face a celle de la cible. Le joueur ne voit
    // pas le detail des jets : total retire (texte flottant) et nombre de retraits
    // resistes (canal de combat).
    // Etape 8b : vol de PA/PM — option { steal: true } : les points reellement retires sont ajoutes
    // au lanceur (transfert immediat ; chaque combattant recupere sa reserve a son propre tour suivant).
    function applyPointRemoval(caster, target, type, attemptCount, opts) {
      let removed = 0, resisted = 0;
      const pct = retraitChancePct(caster, target);
      for (let i = 0; i < attemptCount; i++) {
        const cur = (type === 'PA') ? target.pa : target.pm;
        if (cur <= 0) break;
        if (Math.random() * 100 < pct) { if (type === 'PA') target.pa -= 1; else target.pm -= 1; removed++; }
        else resisted++;
      }
      if (removed > 0) addCombatFloatingText(`-${removed} ${type}`, target.x, target.y, type === 'PA' ? '#fde047' : '#4ade80');
      else if (attemptCount > 0) addCombatFloatingText(`Esquive ${type}`, target.x, target.y, '#cbd5e1');
      if (removed > 0) addCombatLog(`🚫 ${target.name} perd ${removed} ${type} (retrait)`, type === 'PA' ? '#fde047' : '#4ade80');
      if (resisted > 0) addCombatLog(`La cible a résisté à ${resisted} retrait${resisted > 1 ? 's' : ''} ${type}.`, '#94a3b8');
      if (removed > 0 && opts && opts.steal) {
        if (type === 'PA') caster.pa += removed; else caster.pm += removed;
        addCombatFloatingText(`+${removed} ${type}`, caster.x, caster.y, '#a3e635');
        addCombatLog(`🧠 ${caster.name} vole ${removed} ${type} à ${target.name} !`, '#a3e635');
      }
      return { removed, resisted, pct };
    }

    function spellZoneDamageMultiplier(center, x, y) {
      if (!center) return 1;
      const distance = Math.abs(x - center.x) + Math.abs(y - center.y);
      return Math.max(0.5, 1 - distance * 0.1);
    }

    function findCombatAStar(sx, sy, gx, gy, grid, bx, by) {
      if (gx<0||gx>=COMBAT_COLS||gy<0||gy>=COMBAT_ROWS||grid[gy][gx]===1||(gx===bx&&gy===by)) return null;
      if (sx===gx && sy===gy) return [{ x:sx, y:sy }];
      // Preference "exterieur" (style Dofus Retro) : leger surcout par voisin bloque
      // (obstacle ou unite), volontairement tres inferieur a l'unite de distance pour ne
      // changer QUE le chemin choisi parmi les trajets de meme longueur : destinations
      // et cout en PM identiques, trajets contournant les groupes privilegies.
      const nearBlocked=(x,y)=>{let c=0;for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const ax2=x+dx,ay2=y+dy;if(ax2<0||ax2>=COMBAT_COLS||ay2<0||ay2>=COMBAT_ROWS||grid[ay2][ax2]===1)c++;}return c;};
      const key=(x,y)=>`${x},${y}`, open=[{x:sx,y:sy}], came={}, g={[key(sx,sy)]:0}, f={[key(sx,sy)]:Math.abs(sx-gx)+Math.abs(sy-gy)}, closed=new Set();
      while (open.length>0) {
        open.sort((a,b)=>(f[key(a.x,a.y)]??1e9)-(f[key(b.x,b.y)]??1e9));
        const cur=open.shift(), ck=key(cur.x,cur.y);
        if (cur.x===gx && cur.y===gy) { const p=[]; let n=cur; while(n){p.unshift({x:n.x,y:n.y});n=came[key(n.x,n.y)];} return p; }
        closed.add(ck);
        for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const nx=cur.x+dx, ny=cur.y+dy; if(nx<0||nx>=COMBAT_COLS||ny<0||ny>=COMBAT_ROWS||grid[ny][nx]===1||(nx===bx&&ny===by)) continue;
          const nk=key(nx,ny); if(closed.has(nk)) continue; const tg=g[ck]+1+0.005*nearBlocked(nx,ny);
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
      const pf = combatState.playerFighter;
      const sp = getCurrentClass().spells.find(s => s.id === id);
      if (!sp || player.level < sp.obtainLevel || pf.pa < spellCost(sp, player.spellLevels[id] || 1)) return;
      // Limites de lancer (A1) : lancers/tour, lancers/cible connus, relance.
      const castCheck = pf.castState ? AifusSpellLimits.evaluateCast(pf.castState, sp, { targets: [] }) : { allowed: true };
      if (!castCheck.allowed) { showToast(castCheck.reason); return; }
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
      // Le panneau beige en bas a gauche n'est plus affiche au survol du terrain.
      // Il reste disponible uniquement via la timeline (showCombatTargetPanelFor).
      showCombatTargetPanelFor(null);
    }

    // Etape 4 (C3) : panneau d'informations partage (survol terrain + survol timeline).
    function showCombatTargetPanelFor(fighter) {
      const wrap = document.getElementById('hud-hotbar-wrap');
      const panel = document.getElementById('combat-target-panel');
      if (!wrap || !panel) return;
      // Le panneau n'apparait qu'une fois le combat lance (jamais pendant le placement).
      if (!combatState || combatState.phase !== 'FIGHT' || combatState.combatEnded) fighter = null;
      wrap.classList.toggle('target-info', !!fighter);
      panel.innerHTML = fighter ? combatTargetPanelHtml(fighter) : '';
    }

    // Etape 4b (C1) : grand panneau de survol beige/sable (survol terrain + timeline).
    function combatTargetPanelHtml(fighter) {
      const isPlayer = fighter === combatState.playerFighter;
      // Le nom des monstres se termine par " Niv.X " : on retire ce suffixe, le niveau est affiche a part.
      const rawName = isPlayer ? player.name : fighter.name;
      const name = rawName.replace(/\s*Niv\.\s*\d+\s*$/, '');
      const level = isPlayer ? player.level : fighter.level;
      const portrait = isPlayer ? (CLASS_ICON_SVG[getCurrentClass().id] || CLASS_ICON_SVG.iop) : (MOB_TYPES[fighter.type] ? MOB_TYPES[fighter.type].icon : '\u2753');
      // Icones individuelles des effets : bleu = bonus, rouge = malus, infobulle au survol
      // (nom, valeur et duree restante) via le tooltip partage data-stat-tip.
      const BUFF_ICONS = { dommages: 'dommages', finalDamage: 'dommages', puissance: 'puissance', vitalite: 'vitalite', po: 'portee', crit: 'critique', pa: 'pa', pm: 'pm', renvoi: 'bouclier', enracine: 'bouclier', poison_pa: 'soins' };
      const BUFF_NAMES = { dommages: 'Dommages', finalDamage: 'D\u00e9g\u00e2ts finaux', puissance: 'Puissance', vitalite: 'Vitalit\u00e9', po: 'Port\u00e9e', crit: 'Coups critiques', pa: 'PA', pm: 'PM', renvoi: 'Renvoi', enracine: 'Enracin\u00e9', poison_pa: 'Poison' };
      const NEGATIVE_BUFFS = new Set(['enracine', 'poison_pa']);
      const effects = fighterBuffs(fighter).map(buff => {
        const label = BUFF_LABELS[buff.key] ? BUFF_LABELS[buff.key](buff.val) : `${buff.key} ${buff.val > 0 ? '+' : ''}${buff.val}`;
        const negative = NEGATIVE_BUFFS.has(buff.key) || buff.val < 0;
        const name = BUFF_NAMES[buff.key] || buff.key;
        return { icon: BUFF_ICONS[buff.key] || 'bouclier', negative, name,
          tip: label + ' \u2014 ' + buff.turns + ' tour' + (buff.turns === 1 ? '' : 's') + ' restant' + (buff.turns === 1 ? '' : 's') };
      }).concat(fighterDotHots(fighter).map(inst => ({
        icon: inst.kind === 'hot' ? 'soins' : 'dommages', negative: inst.kind !== 'hot',
        name: inst.kind === 'hot' ? 'Soins sur la dur\u00e9e' : 'Dommages sur la dur\u00e9e',
        tip: (inst.kind === 'hot' ? 'PDV rendus' : 'Dommages') + ' : ' + inst.min + ' \u00e0 ' + inst.max + ' \u2014 ' + inst.turns + ' tour' + (inst.turns === 1 ? '' : 's') + ' restant' + (inst.turns === 1 ? '' : 's')
      })));
      const fxHtml = effects.map(e => '<span class="ctp-fx ' + (e.negative ? 'neg' : 'pos') + '" data-stat-name="' + escapeHtml(e.name) + '" data-stat-tip="' + escapeHtml(e.tip) + '">' + getIconSVG(e.icon) + '</span>').join('');
      // Le message des etats reste affiche ; les badges d'effets apparaissent juste en dessous.
      const states = '<div class="ctp-state">\u00c9tats : ' + (effects.length ? effects.length + ' effet' + (effects.length === 1 ? '' : 's') + ' actif' + (effects.length === 1 ? '' : 's') : 'Aucun bonus ou malus actif') + '</div>'
        + (effects.length ? '<div class="ctp-fx-row">' + fxHtml + '</div>' : '');
      // Pictogrammes des caracteristiques (meme banque que le menu des caracteristiques) ;
      // pas encore d'icone dediee pour la Volonte (chantier icones a venir).
      const STAT_ICONS = { PA: 'pa', PM: 'pm', Initiative: 'initiative', Critique: 'critique', Bouclier: 'bouclier', Tacle: 'tacle', Fuite: 'fuite', Volont\u00e9: 'volonte', Terre: 'force', Feu: 'intelligence', Eau: 'chance', Air: 'agilite' };
      const CTP_TIPS = { PA: STAT_TIPS.pa, PM: STAT_TIPS.pm, Volonté: STAT_TIPS.volonte, Initiative: STAT_TIPS.initiative, Critique: STAT_TIPS.cc, Bouclier: STAT_TIPS.bouclier, Tacle: STAT_TIPS.tacle, Fuite: STAT_TIPS.fuite, Terre: STAT_TIPS.resTerre, Feu: STAT_TIPS.resFeu, Eau: STAT_TIPS.resEau, Air: STAT_TIPS.resAir };
      const stat = (label, value) => `<span class="ctp-stat" data-stat-name="${escapeHtml(label)}" data-stat-tip="${escapeHtml(CTP_TIPS[label] || '')}">${STAT_ICONS[label] ? getIconSVG(STAT_ICONS[label]) : ''}${label} : ${value}</span>`;
      const elementalResistance = elem => fighterElementalResPct(fighter, elem);
      // Pas de jauge de vie dans le panneau : celle du bandeau suffit (retour vague 6).
      return `<div class="ctp-head"><span class="ctp-portrait">${portrait}</span><span class="ctp-id"><strong>${escapeHtml(name)}</strong><em>Niv. ${level}</em></span></div>`
        + '<div class="ctp-stats">'
        + stat('PA', `${fighter.pa} / ${fighter.maxPa}`)
        + stat('PM', `${fighter.pm} / ${fighter.maxPm}`)
        + stat('Volont\u00e9', fighterVolonte(fighter))
        + stat('Initiative', fighter.init)
        + (!isPlayer ? stat('Critique', mobCritChance(fighter) + '%') : '')
        + stat('Bouclier', fighter.shield || 0)
        + stat('Tacle', fighter.tacle || 0)
        + stat('Fuite', fighter.fuite || 0)
        + '</div>'
        + '<div class="ctp-res">'
        + stat('Terre', elementalResistance('Terre') + '%')
        + stat('Feu', elementalResistance('Feu') + '%')
        + stat('Eau', elementalResistance('Eau') + '%')
        + stat('Air', elementalResistance('Air') + '%')
        + '</div>' + states;
    }
    // --- Etape 4c (C4) : fiche combattant/monstre au clic droit ---
    function closeCombatEntitySheet() {
      const sheet = document.getElementById('combat-entity-sheet');
      if (sheet) { sheet.classList.remove('open'); sheet.innerHTML = ''; }
    }
    function openCombatEntitySheet(fighter, clientX, clientY) {
      const sheet = document.getElementById('combat-entity-sheet');
      if (!sheet || !combatState || !fighter || fighter.hp <= 0) return;
      const isPlayer = fighter === combatState.playerFighter;
      const rawName = isPlayer ? player.name : fighter.name;
      const name = rawName.replace(/\s*Niv\.\s*\d+\s*$/, '');
      const level = isPlayer ? player.level : fighter.level;
      const portrait = isPlayer ? (CLASS_ICON_SVG[getCurrentClass().id] || CLASS_ICON_SVG.iop) : (MOB_TYPES[fighter.type] ? MOB_TYPES[fighter.type].icon : '❓');
      const hpPct = Math.max(0, Math.min(100, Math.round((fighter.hp / Math.max(1, fighter.maxHp)) * 100)));
      const shieldPct = Math.max(0, Math.min(100 - hpPct, Math.round(((fighter.shield || 0) / Math.max(1, fighter.maxHp)) * 100)));
      const elemRes = elem => fighterElementalResPct(fighter, elem);
      const row = (ico, lbl, val, tipKey) => `<span class="ces-stat" data-stat-name="${escapeHtml(lbl)}" data-stat-tip="${escapeHtml(STAT_TIPS[tipKey] || '')}">${getIconSVG(ico)}${lbl} : ${val}</span>`;
      const BUFF_ICONS = { dommages: 'dommages', finalDamage: 'dommages', puissance: 'puissance', vitalite: 'vitalite', po: 'portee', crit: 'critique', pa: 'pa', pm: 'pm', renvoi: 'bouclier', enracine: 'bouclier', poison_pa: 'soins', volonte: 'volonte', fuite: 'fuite', resTerre: 'force', resFeu: 'intelligence', resEau: 'chance', resAir: 'agilite' };
      const BUFF_NAMES = { dommages: 'Dommages', finalDamage: 'Dégâts finaux', puissance: 'Puissance', vitalite: 'Vitalité', po: 'Portée', crit: 'Coups critiques', pa: 'PA', pm: 'PM', renvoi: 'Renvoi', enracine: 'Enraciné', poison_pa: 'Poison', volonte: 'Volonté', fuite: 'Fuite', resTerre: 'Rés. Terre', resFeu: 'Rés. Feu', resEau: 'Rés. Eau', resAir: 'Rés. Air' };
      const effects = fighterBuffs(fighter).map(b => {
        const isPassive = b.source && String(b.source).startsWith('passive_');
        const turnsTxt = isPassive ? '∞' : (b.turns + 't');
        const name = BUFF_NAMES[b.key] || b.key;
        const valTxt = (b.val > 0 ? '+' : '') + b.val;
        return `<span class="ces-fx ${b.val < 0 ? 'neg' : 'pos'}" data-stat-name="${escapeHtml(name)}" data-stat-tip="${escapeHtml(name + ' : ' + valTxt + ' — ' + (isPassive ? 'passif de classe (durée infinie)' : turnsTxt + ' restant'))}">${getIconSVG(BUFF_ICONS[b.key] || 'bouclier')}<span class="ces-fx-turns">${turnsTxt}</span></span>`;
      }).concat(
        fighterDotHots(fighter).map(d => `<span class="ces-fx ${d.kind === 'hot' ? 'pos' : 'neg'}" data-stat-name="${d.kind === 'hot' ? 'Soin durée' : 'Poison durée'}" data-stat-tip="${d.kind === 'hot' ? 'Soins' : 'Dommages'} : ${d.min}-${d.max} — ${d.turns}t restant">${getIconSVG(d.kind === 'hot' ? 'soins' : 'dommages')}<span class="ces-fx-turns">${d.turns}t</span></span>`)
      );
      const fxHtml = effects.length ? '<div class="ces-sec-title">Effets actifs</div><div class="ces-fx-row">' + effects.join('') + '</div>' : '';
      let spellsHtml = '';
      if (!isPlayer && typeof getMobSpellList === 'function') {
        const ms = getMobSpellList(fighter);
        if (ms.length) {
          spellsHtml = '<div class="ces-sec-title">Sorts</div><div class="ces-spells">'
            + ms.map(sp => {
              const po = (sp.poVals && sp.poVals[0]) ? (sp.poVals[0][0] + '-' + sp.poVals[0][1]) : '0';
              return `<div class="ces-spell-row"><span>${escapeHtml(sp.name || sp.id)}</span><span class="ces-spell-meta">${sp.cost} PA • PO ${po}</span></div>`;
            }).join('') + '</div>';
        }
      }
      // Résistances : plus haute en bleu, plus basse en rouge, les autres en blanc.
      const resVals = { Terre: elemRes('Terre'), Feu: elemRes('Feu'), Eau: elemRes('Eau'), Air: elemRes('Air') };
      const resEntries = Object.entries(resVals);
      const maxRes = Math.max(...resEntries.map(([, v]) => v));
      const minRes = Math.min(...resEntries.map(([, v]) => v));
      const resRow = (ico, lbl, tipKey) => {
        const v = resVals[lbl];
        const cls = v === maxRes && maxRes !== minRes ? 'res-high' : (v === minRes && maxRes !== minRes ? 'res-low' : '');
        return `<span class="ces-stat ces-res-el ${cls}" data-stat-name="${escapeHtml(lbl)}" data-stat-tip="${escapeHtml(STAT_TIPS[tipKey] || '')}">${getIconSVG(ico)}${lbl} : ${v}%</span>`;
      };
      sheet.innerHTML = `<div class="ces-head"><span class="ces-portrait">${portrait}</span><div class="ces-title"><strong>${escapeHtml(name)}</strong><em>Niv. ${level}</em></div><button type="button" class="ces-close" aria-label="Fermer" onclick="closeCombatEntitySheet()">×</button></div>`
        + `<div class="ces-hp-wrap"><span class="ces-hp-fill" style="width:${hpPct}%"></span><span class="ces-shield-fill" style="left:${hpPct}%;width:${shieldPct}%"></span><div class="ces-hp-txt">${fighter.hp} / ${fighter.maxHp} PV${(fighter.shield || 0) > 0 ? ' (+' + fighter.shield + ' Bouclier)' : ''}</div></div>`
        + '<div class="ces-grid">'
        + row('pa', 'PA', fighter.pa + ' / ' + fighter.maxPa, 'pa')
        + row('pm', 'PM', fighter.pm + ' / ' + fighter.maxPm, 'pm')
        + row('volonte', 'Volonté', fighterVolonte(fighter), 'volonte')
        + row('initiative', 'Initiative', fighter.init || 0, 'initiative')
        + row('bouclier', 'Bouclier', fighter.shield || 0, 'bouclier')
        + (!isPlayer ? row('critique', 'Critique', mobCritChance(fighter) + '%', 'cc') : row('critique', 'Critique', getSpellCritChance() + '%', 'cc'))
        + row('tacle', 'Tacle', fighter.tacle || 0, 'tacle')
        + row('fuite', 'Fuite', (fighter.fuite || 0) + getBuffVal(fighter, 'fuite'), 'fuite')
        + '</div><div class="ces-res">'
        + resRow('force', 'Terre', 'resTerre')
        + resRow('intelligence', 'Feu', 'resFeu')
        + resRow('chance', 'Eau', 'resEau')
        + resRow('agilite', 'Air', 'resAir')
        + '</div>'
        + fxHtml
        + spellsHtml;
      sheet.classList.add('open');
      const sx = Math.max(10, Math.min((window.innerWidth || 1280) - 330, (clientX || 120) + 12));
      const sy = Math.max(10, Math.min((window.innerHeight || 720) - 380, (clientY || 120) - 10));
      sheet.style.left = sx + 'px';
      sheet.style.top = sy + 'px';
    }

    function updateCombatUI() {
      if (!combatState) return;
      if (combatState.combatEnded) hideTurnCard();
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
      const hpPct = Math.max(0, Math.min(100, Math.round((pf.hp / pf.maxHp) * 100)));
      const hpFill = document.getElementById('profile-hp-fill');
      if (hpFill) hpFill.style.width = hpPct + '%';
      const shieldFill = document.getElementById('profile-shield-fill');
      if (shieldFill) { const spct = Math.max(0, Math.min(100 - hpPct, Math.round(((pf.shield || 0) / pf.maxHp) * 100))); shieldFill.style.left = hpPct + '%'; shieldFill.style.width = spct + '%'; }
      const paV = document.getElementById('profile-pa-val'), pmV = document.getElementById('profile-pm-val');
      if (paV) paV.textContent = pf.pa;
      if (pmV) pmV.textContent = pf.pm;
      renderCombatTimeline();
      renderCombatChallenges();
      renderCombatHudSpellBar();
      renderCombatTargetPanel();
      if (typeof renderCombatPassiveIndicator === 'function') renderCombatPassiveIndicator();
      // Rafraichissement temps reel du panneau des caracteristiques (valeurs effectives, etape 4).
      refreshOpenPanels();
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
          // Limites de lancer (A1) : indicateurs discrets CD N (relance) et ×N (lancers du tour).
          const castEval = pf.castState ? AifusSpellLimits.evaluateCast(pf.castState, sp, { targets: [] }) : null;
          const onCd = !!castEval && castEval.cooldownRemaining > 0;
          const turnLimitReached = !!castEval && !castEval.allowed && castEval.code === 'CAST_PER_TURN';
          // Etape 7 : bonus de relance pret ce tour (indicateur discret + info-bulle).
          const relanceArmed = !locked && !onCd && !turnLimitReached && !outPa && pf.castState && spellHasRelanceBonus(sp)
            ? AifusSpellLimits.relanceBonusReady(pf.castState, sp) : false;
          let reqBadge = '', reqClass = '';
          if (locked) reqBadge = 'Niv.' + sp.obtainLevel;
          else if (relanceArmed) { reqBadge = '⚡'; reqClass = 'relance'; }
          let tip = `${sp.name} (${spellCost(sp, spLvlT)} PA • Portée ${range[0]}-${range[1]})`;
          if (onCd) tip += ` • Relance : ${castEval.cooldownRemaining} tour${castEval.cooldownRemaining > 1 ? 's' : ''}`;
          else if (turnLimitReached) tip += ` • ${sp.castPerTurn} lancer${sp.castPerTurn > 1 ? 's' : ''}/tour atteint`;
          else if (outPa) tip += ` • PA insuffisants`;
          else if (relanceArmed) tip += ` • Bonus de relance prêt : +${spellRelanceBonus(sp, spLvlT)} dommages de base ce tour`;
          slot.dataset.spellTip = tip;
          slot.style.setProperty('--spell-accent', getSpellAccent(sp));
          slot.classList.toggle('spell-unavailable', onCd || turnLimitReached || outPa || locked);
          slot.innerHTML = `<span class="hud-spell-icon">${spellIconHtml(sp)}</span>${reqBadge ? `<span class="hud-spell-req ${reqClass}">${reqBadge}</span>` : ''}`;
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
    // Curseur de tour persistant : il coulisse d'une entree a l'autre (transition CSS).
    let tlCursor = null;
    function renderCombatTimeline() {
      const box = document.getElementById('combat-timeline'); if (!box) return;
      if (!combatState || combatState.combatEnded) { box.innerHTML = ''; tlCursor = null; return; }
      let list = document.getElementById('combat-timeline-list');
      if (!list) {
        box.innerHTML = '';
        list = document.createElement('div');
        list.id = 'combat-timeline-list';
        box.appendChild(list);
        tlCursor = document.createElement('div');
        tlCursor.className = 'tl-cursor';
        tlCursor.style.display = 'none';
        box.appendChild(tlCursor);
      }
      list.innerHTML = '';
      const header = document.createElement('div');
      header.className = 'timeline-header';
      header.textContent = 'Tour ' + (combatState.rounds || 1);
      list.appendChild(header);
      const order = (combatState.turnOrder && combatState.turnOrder.length) ? combatState.turnOrder : [combatState.playerFighter];
      order.forEach(f => {
        if (!f || f.hp <= 0) return;
        const isAlly = f === combatState.playerFighter;
        const isActive = combatState.phase === 'FIGHT' && ((combatState.turn === 'PLAYER' && isAlly) || (combatState.turn === 'ENEMY' && f === combatState.activeEnemy));
        const div = document.createElement('div');
        div.className = `timeline-entry ${isAlly ? 'ally' : 'enemy'} ${isActive ? 'active' : ''}`;
        const pct = Math.max(0, Math.min(100, Math.round((f.hp / f.maxHp) * 100)));
        const shieldPct = f.maxHp ? Math.max(0, Math.min(100 - pct, Math.round(((f.shield || 0) / f.maxHp) * 100))) : 0;
        div.title = (isAlly ? player.name : f.name) + ' — Niv. ' + (isAlly ? player.level : f.level);
        div.innerHTML = `<span class="tl-portrait">${isAlly ? (CLASS_ICON_SVG[getCurrentClass().id] || CLASS_ICON_SVG.iop) : (MOB_TYPES[f.type] ? MOB_TYPES[f.type].icon : '❓')}</span><span class="tl-vbar"><span class="tl-vbar-hp" style="height:${pct}%"></span><span class="tl-vbar-shield" style="height:${shieldPct}%"></span></span>`;
        div.onmouseenter = () => showCombatTargetPanelFor(f);
        div.onmouseleave = () => renderCombatTargetPanel();
        div.oncontextmenu = ev => { ev.preventDefault(); openCombatEntitySheet(f, ev.clientX, ev.clientY); };
        list.appendChild(div);
      });
      // Pas d'entree active (transition entre deux tours) : le curseur reste sur
      // sa derniere position pour coulisser sans jamais disparaitre.
      const active = list.querySelector('.timeline-entry.active');
      if (active && tlCursor) {
        tlCursor.style.top = active.offsetTop + 'px';
        tlCursor.style.left = active.offsetLeft + 'px';
        tlCursor.style.width = active.offsetWidth + 'px';
        tlCursor.style.height = active.offsetHeight + 'px';
        tlCursor.style.display = 'block';
      }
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
      initCombatClassPassives(combatState.playerFighter);
      combatState.turnOrder = buildTurnOrder();
      setupCombatChallenges();
      addCombatLog('📋 Ordre d\u2019initiative : ' + combatState.turnOrder.map(f => f.name.split(' (')[0]).join(' \u2192 '), '#94a3b8');
      addCombatLog('\u2694\uFE0F Le combat commence !', '#facc15');
      if (combatState.turnOrder[0] !== combatState.playerFighter) {
        combatState.turn = 'ENEMY'; combatState.timerEnd = null; updateCombatUI(); setTimeout(runEnemyCombatTurn, 600);
      } else {
        combatState.turn = 'PLAYER'; beginFighterTurn(combatState.playerFighter); applyIopTurnStartPassive(combatState.playerFighter); combatState.playerFighter.pa = combatState.playerFighter.maxPa + getBuffVal(combatState.playerFighter, 'pa'); combatState.playerFighter.pm = Math.max(0, combatState.playerFighter.maxPm + getBuffVal(combatState.playerFighter, 'pm')); showTurnCard(combatState.playerFighter); beginTurnTimer(); computeCombatReachable(); updateCombatUI();
      }
    }
    function handleCombatTileClick(tile) {
      if (!combatState || combatState.activeMove || combatState.combatEnded || !tile) return;
      const { grid, playerFighter: pf, selectedSpell } = combatState;
      if (combatState.phase === 'PLACEMENT') {
        if (combatState.turn !== 'PLAYER') return;
        const cell = combatState.spawnCells.blue.find(c => c.x === tile.x && c.y === tile.y);
        if (!cell || (cell.x === pf.x && cell.y === pf.y)) return;
        if (enemyOccupied(cell.x, cell.y)) { showToast('Un monstre occupe cette case !'); return; }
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
        if (!zoneCells && (kind === 'damage' || kind === 'debuff' || kind === 'push') && !targetEnemy) return;
        if (kind === 'buff' && !isSelf) return;
        if (!zoneCells && (kind === 'heal' || kind === 'shield') && !isSelf) return;
        if (kind === 'teleport') {
          if (!isSelf && (combatState.grid[tile.y][tile.x] === 1 || enemyOccupied(tile.x, tile.y))) return;
          const tpCheck = pf.castState ? AifusSpellLimits.evaluateCast(pf.castState, selectedSpell, { targets: [pf] }) : { allowed: true };
          if (!tpCheck.allowed) { showToast(tpCheck.reason); return; }
          // M3 : Enracine bloque les teleportations (les PM restent utilisables).
          if (getBuffVal(pf, 'enracine') > 0) { showToast('Enraciné : téléportation impossible !'); return; }
          // M3 : poison paralysant (PV perdus par PA depense, jamais de mort silencieuse).
          spendFighterPA(pf, spCost); if (pf.hp <= 0) { defeatPlayerInCombat(); return; }
          AifusSpellLimits.registerCast(pf.castState, selectedSpell, [pf]);
          pf.x = tile.x; pf.y = tile.y; pf.renderX = tile.x; pf.renderY = tile.y;
          addCombatFloatingText('Bond !', pf.x, pf.y, '#38bdf8'); addCombatLog(`🌀 ${selectedSpell.name} : téléportation.`, '#38bdf8');
          combatState.selectedSpell = null; computeCombatSpellRange(); computeCombatReachable(); updateCombatUI();
          return;
        }
        if (kind === 'summon' || kind === 'utilitaire') { showToast(kind === 'summon' ? 'Invocations bientôt disponibles !' : 'Aucun envoûtement à dissiper.'); combatState.selectedSpell = null; updateCombatUI(); return; }
        // Limites de lancer (A1) : cibles réellement visées par ce lancer.
        // Règle Aifus : un sort de zone n'a jamais de limite par cible (castTargets vide).
        const castTargets = selectedSpell.zone ? [] : (kind === 'damage' || kind === 'debuff' || kind === 'push') ? [targetEnemy] : [pf];
        const castCheck = pf.castState ? AifusSpellLimits.evaluateCast(pf.castState, selectedSpell, { targets: castTargets }) : { allowed: true };
        if (!castCheck.allowed) { showToast(castCheck.reason); return; }
        // Etape 7 : éligibilité au bonus de relance, évaluée AVANT l'enregistrement du
        // lancer (relanceBonusReady fige sa décision pour tout le tour du lanceur).
        const relanceArmed = pf.castState && spellHasRelanceBonus(selectedSpell)
          ? AifusSpellLimits.relanceBonusReady(pf.castState, selectedSpell) : false;
        // M3 : poison paralysant (PV perdus par PA depense, jamais de mort silencieuse).
        spendFighterPA(pf, spCost); if (pf.hp <= 0) { defeatPlayerInCombat(); return; }
        AifusSpellLimits.registerCast(pf.castState, selectedSpell, castTargets);
        const zoneFighters = zoneCells ? [pf].concat(combatState.enemies).filter(f => f.hp > 0 && zoneCells.has(`${f.x},${f.y}`)) : null;
        if (kind === 'buff') {
          const b = selectedSpell.buff, bVal = Array.isArray(b.vals) ? b.vals[spellRankIdx(spLvl)] : b.vals, bTurns = Array.isArray(b.turns) ? b.turns[spellRankIdx(spLvl)] : b.turns;
          if (b.type === 'vitalite') { pf.maxHp += bVal; pf.hp += bVal; }
          // Mutilation : chaque lancer ajoute une instance indépendante de +5 % dégâts finaux.
          if (b.type === 'finalDamage') addFighterBuffInstance(pf, b.type, bVal, bTurns, selectedSpell.id);
          else applyFighterBuff(pf, b.type, bVal, bTurns);
          if (selectedSpell.selfPct) {
            const selfDamage = Math.max(1, Math.round(pf.maxHp * selectedSpell.selfPct / 100));
            const actualSelfDamage = Math.min(selfDamage, Math.max(0, pf.hp - 1));
            pf.hp -= actualSelfDamage;
            if (actualSelfDamage > 0) { addCombatFloatingText(`-${actualSelfDamage} PV`, pf.x, pf.y, '#fb923c'); addCombatLog(`💢 ${selectedSpell.name} : -${actualSelfDamage} PV`, '#fb923c'); }
          }
          addCombatFloatingText('✨ ' + selectedSpell.name, pf.x, pf.y, '#facc15');
          addCombatLog(`✨ ${selectedSpell.name} : ${spellBuffText(selectedSpell, spLvl)}`, '#facc15');
          updateEniripsaRestauration(pf, spCost, false);
        } else if (kind === 'heal') {
          // Etape 8a : soin sur la duree (Mot de Regeneration) — instance HoT independante et
          // cumulable, declenchee au debut des tours de la cible ; le critique est jete a chaque
          // declenchement, pas au lancer.
          if (selectedSpell.healTurns) {
            applySpellDotHot(pf, selectedSpell, spLvl, { kind: 'hot', source: pf, relance: relanceArmed });
            const t = spellDotHotTurns(selectedSpell, 'hot', spLvl);
            addCombatFloatingText('✨ ' + selectedSpell.name, pf.x, pf.y, '#4ade80');
            addCombatLog('💚 ' + selectedSpell.name + ' : PDV rendus : ' + spellNetRange(selectedSpell, spLvl)[0] + ' à ' + spellNetRange(selectedSpell, spLvl)[1] + ' (' + t + ' tour' + (t > 1 ? 's' : '') + ')', '#4ade80');
          } else {
          // Etape 6 : les soins directs peuvent critiquer (decision validee) — un seul jet par lancer,
          // la zone soignee en beneficie entierement.
          const healCrit = Math.random() * 100 < getSpellCritChance();
          if (healCrit) addCombatLog('🎯 ' + selectedSpell.name + ' : soin critique !', '#4ade80');
          const restMult = pf.classId === 'eniripsa' ? (1 + (pf.restaurationPct || 0) / 100) : 1;
          let totalHealed = 0;
          if (zoneFighters) {
            zoneFighters.forEach(f => { const val = Math.round(computeSpellEffectValue(selectedSpell, spLvl, { crit: healCrit, relance: relanceArmed }) * restMult); const healed = Math.max(0, Math.min(f.maxHp - f.hp, val)); f.hp += healed; totalHealed += healed; addCombatFloatingText(`+${val} PV`, f.x, f.y, '#4ade80'); });
            addCombatLog(`💚 ${selectedSpell.name} : zone soignée (${zoneFighters.length} combattant${zoneFighters.length > 1 ? 's' : ''})`, '#4ade80');
          } else {
            const val = Math.round(computeSpellEffectValue(selectedSpell, spLvl, { crit: healCrit, relance: relanceArmed }) * restMult);
            const healed = Math.max(0, Math.min(pf.maxHp - pf.hp, val)); pf.hp += healed; totalHealed += healed; addCombatFloatingText(`+${val} PV`, pf.x, pf.y, '#4ade80'); if (healCrit) addCombatFloatingText('Soin critique !', pf.x, pf.y, '#facc15'); addCombatLog(`💚 ${pf.name} : +${val} PV`, '#4ade80');
          }
          updateEniripsaRestauration(pf, spCost, totalHealed > 0);
          }
        } else if (kind === 'shield') {
          const val = computeSpellEffectValue(selectedSpell, spLvl);
          applyFighterShield(pf, val); addCombatFloatingText(`+${val} 🛡️`, pf.x, pf.y, '#7dd3fc'); addCombatLog(`🛡️ ${pf.name} : +${val} Bouclier`, '#7dd3fc');
          updateEniripsaRestauration(pf, spCost, false);
        } else if (kind === 'debuff') {
          const rp = Array.isArray(selectedSpell.retrait_pa) ? selectedSpell.retrait_pa[spellRankIdx(spLvl)] : selectedSpell.retrait_pa;
          const rm = Array.isArray(selectedSpell.retrait_pm) ? selectedSpell.retrait_pm[spellRankIdx(spLvl)] : selectedSpell.retrait_pm;
          const targets = zoneFighters ? zoneFighters.filter(f => f !== pf) : [targetEnemy];
          if (!targets.length) addCombatLog(`⚔️ ${selectedSpell.name} : aucun ennemi dans la zone`, '#f87171');
          targets.forEach(te => { addCombatLog(`⚔️ ${selectedSpell.name} sur ${te.name}`, '#f87171'); if (rp > 0) applyPointRemoval(pf, te, 'PA', rp, { steal: !!selectedSpell.steal_pa }); if (rm > 0) applyPointRemoval(pf, te, 'PM', rm, { steal: !!selectedSpell.steal_pm }); });
        } else {
          const dmgTargets = zoneFighters || [targetEnemy];
          const zoneCenter = selectedSpell.zone ? (selectedSpell.zone.center === 'self' ? pf : tile) : null;
          const dealsDamage = kind === 'damage';
          const pushOrigin = selectedSpell.pushFromCenter ? tile : pf;
          // Etape 6 : un seul jet de coup critique par lancer (la zone entiere en beneficie) ;
          // les degats de collision de poussee heritent du critique via la reference commune.
          const directDamage = dealsDamage && !selectedSpell.dotOnly;
          const isCrit = directDamage && Math.random() * 100 < getSpellCritChance();
          if (isCrit) addCombatLog('\ud83c\udfaf ' + selectedSpell.name + ' : coup critique !', '#facc15');
          // Etape 7 : bonus de relance actif ce lancer (log + flot ; la référence
          // étendue traverse falloff de zone, collision et vol de vie comme le critique).
          const relBonusVal = relanceArmed ? spellRelanceBonus(selectedSpell, spLvl) : 0;
          if (relBonusVal > 0) {
            addCombatLog('⚡ ' + selectedSpell.name + ' : relance ! Dommages de base augmentés de ' + relBonusVal, '#fbbf24');
            addCombatFloatingText('⚡ Relance', pf.x, pf.y, '#fbbf24');
          }
          updateEniripsaRestauration(pf, spCost, false);
          let selfPctDone = false; const killed = []; const pushRequests = [];
          dmgTargets.forEach(te => {
            if (!te) return;
            let reference = 0;
            if (directDamage) {
              // Pipeline commun : jet/maîtrise/fixes (computeSpellEffectValue) -> falloff de zone ->
              // résistances -> renvoi % -> bouclier -> PV.
              reference = computeSpellEffectValue(selectedSpell, spLvl, { crit: isCrit, relance: relanceArmed });
              reference = applyCraDistanceBonus(reference, pf, te);
              const zoneFalloff = spellZoneDamageMultiplier(zoneCenter, te.x, te.y);
              const r = resolveIncomingDamage(pf, te, Math.round(reference * zoneFalloff), { elem: selectedSpell.elem });
              if (isCrit) addCombatFloatingText('Coup critique !', te.x, te.y, '#facc15');
              te.hitFlash = 1.0;
              addCombatFloatingText(`-${r.afterResistances} PV`, te.x, te.y, '#f87171');
              addCombatLog(`⚔️ ${selectedSpell.name} : -${r.afterResistances} PV sur ${te.name}${r.shieldAbsorbed > 0 ? ' (bouclier absorbe ' + r.shieldAbsorbed + ')' : ''}`, '#f87171');
              if (r.renvoi > 0 && te !== pf) { addCombatFloatingText(`-${r.renvoi} PV (renvoi)`, pf.x, pf.y, '#a3e635'); addCombatLog(`🌵 ${te.name} renvoie ${r.renvoi} dommages sur ${pf.name} !`, '#a3e635'); }
              // Vol de vie : uniquement sur les dégâts ayant réellement retiré des PV (jamais la part bouclier).
              if (selectedSpell.steal && te !== pf && r.hpLost > 0) { const healed = Math.min(pf.maxHp - pf.hp, Math.round(r.hpLost / 2)); if (healed > 0) { pf.hp += healed; addCombatFloatingText(`+${healed} PV`, pf.x, pf.y, '#4ade80'); addCombatLog(`🥹 Vol de vie : +${healed} PV`, '#4ade80'); } }
              // Etape 6 : malus de chance de coup critique sur la cible (Epee Destructrice) ;
              // applique comme tout malus, donc cumulable en instances independantes.
              const critMalus = Array.isArray(selectedSpell.critMalus) ? selectedSpell.critMalus[spellRankIdx(spLvl)] : (selectedSpell.critMalus || 0);
              if (critMalus < 0 && te !== pf && te.hp > 0) {
                const critMalusTurns = Array.isArray(selectedSpell.critMalusTurns) ? selectedSpell.critMalusTurns[spellRankIdx(spLvl)] : (selectedSpell.critMalusTurns || 1);
                // +1 tick interne : le malus traverse le premier tiquement de la cible (debut de son tour),
                // sinon un malus de 1 tour expire avant d'etre jamais actif (correction etape 8b).
                applyFighterBuff(te, 'crit', critMalus, critMalusTurns + 1);
                addCombatLog('💥 ' + te.name + ' perd ' + (-critMalus) + ' % de chance de coup critique (' + critMalusTurns + ' tour' + (critMalusTurns > 1 ? 's' : '') + ')', '#fbbf24');
              }
              if (selectedSpell.selfPct && !selfPctDone) { selfPctDone = true; const sd = Math.max(1, Math.round(pf.maxHp * selectedSpell.selfPct / 100)); pf.hp = Math.max(1, pf.hp - sd); addCombatFloatingText(`-${sd} PV`, pf.x, pf.y, '#fb923c'); addCombatLog(`💥 Contrecoup : -${sd} PV`, '#fb923c'); }
            }
            const rp = Array.isArray(selectedSpell.retrait_pa) ? selectedSpell.retrait_pa[spellRankIdx(spLvl)] : selectedSpell.retrait_pa;
            const rm = Array.isArray(selectedSpell.retrait_pm) ? selectedSpell.retrait_pm[spellRankIdx(spLvl)] : selectedSpell.retrait_pm;
            // Etape 8a : poison — une instance DoT independante par cible touchee (cumulable,
            // meme lance plusieurs fois par le meme sort), declenchee au debut des tours de la cible.
            // Sort dotOnly : le poison REMPLACE le coup direct (Flèche Empoisonnée, comme la référence Retro).
            if (selectedSpell.damageTurns && te !== pf && te.hp > 0) {
              applySpellDotHot(te, selectedSpell, spLvl, { kind: 'dot', source: pf, relance: relanceArmed });
              const dt = spellDotHotTurns(selectedSpell, 'dot', spLvl);
              addCombatLog('☠️ ' + te.name + ' est empoisonné : ' + spellNetRange(selectedSpell, spLvl)[0] + ' à ' + spellNetRange(selectedSpell, spLvl)[1] + ' PV (' + dt + ' tour' + (dt > 1 ? 's' : '') + ')', '#f87171');
            }
            if (rp > 0 && te !== pf && te.hp > 0) applyPointRemoval(pf, te, 'PA', rp, { steal: !!selectedSpell.steal_pa });
            if (rm > 0 && te !== pf && te.hp > 0) applyPointRemoval(pf, te, 'PM', rm, { steal: !!selectedSpell.steal_pm });
            // Etape 8b : retrait et vol de PO. Malus 'po' sur la cible (instance cumulable) ; dans le cas
            // d'un vol, la meme quantite est ajoutee au lanceur. Duree interne : un effet traverse le
            // premier tiquement du porteur (debut de son tour) pour couvrir exactement un tour effectif.
            const spo = Array.isArray(selectedSpell.steal_po) ? selectedSpell.steal_po[spellRankIdx(spLvl)] : selectedSpell.steal_po;
            const rpo = Array.isArray(selectedSpell.retrait_po) ? selectedSpell.retrait_po[spellRankIdx(spLvl)] : selectedSpell.retrait_po;
            const poVal = spo > 0 ? spo : (rpo > 0 ? rpo : 0);
            if (poVal > 0 && te !== pf && te.hp > 0) {
              applyFighterBuff(te, 'po', -poVal, 2);
              if (spo > 0) applyFighterBuff(pf, 'po', poVal, 2);
              if (spo > 0) addCombatLog(`🧠 ${pf.name} vole ${poVal} PO à ${te.name} (1 tour) !`, '#a3e635');
              else addCombatLog(`🚫 ${te.name} perd ${poVal} PO (1 tour)`, '#94a3b8');
            }
            if (selectedSpell.push && te !== pf && te.hp > 0) {
              const want = Array.isArray(selectedSpell.push) ? selectedSpell.push[spellRankIdx(spLvl)] : selectedSpell.push;
              const inPushArea = !selectedSpell.pushFromCenter || Math.abs(te.x - tile.x) + Math.abs(te.y - tile.y) === 1;
              if (inPushArea) pushRequests.push({ fighter: te, want, reference });
            }
            if (te !== pf && te.hp <= 0) killed.push(te);
          });
          // Poussées : résolution collective, de la plus éloignée vers la plus proche
          // (dégâts de collision 25 %/case restante + entrechoquement entre cibles).
          if (pushRequests.length && resolveFighterPushes(pushOrigin, pushRequests)) {
            pushRequests.forEach(req => { if (req.fighter !== pf && req.fighter.hp <= 0 && !killed.includes(req.fighter)) killed.push(req.fighter); });
          }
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
      // B3 : l'espece eliminee est comptee dans le bestiaire.
      markBestiaireTues(ef.type);
      if (combatState && combatState.playerFighter) applyIopOnKillPassive(combatState.playerFighter);
      addCombatFloatingText('💀 Éliminé !', ef.x, ef.y, '#f87171');
      addCombatLog(`💀 ${ef.name} est éliminé !`, '#f87171');
      const dropped = [];
      if (activeMob) rollMobDrop(ef.type, 1, null, { starMult: groupStarMultiplier(activeMob) }).concat(rollQuestDrops(ef.type)) // L1 : solo (le futur multijoueur bouclera par joueur).forEach(d => { if (addItemToBag(d)) { dropped.push(d); if (combatState.rewards) combatState.rewards.drops.push(d); addCombatLog('🎁 Butin : ' + d.name + (d.qty > 1 ? ' x' + d.qty : ''), '#a3e635'); } });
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
      // Le numero de tour avance quand la sequence revient au PREMIER combattant
      // de la timeline (turnOrder[0]), pas quand le joueur termine son tour.
      if (combatState.turnOrder[0] !== pf) combatState.rounds += 1;
      // Fin du tour joueur : remontee de l'affichage PA et PM (sans droit de deplacement,
      // la reserve reelle etant recalculee au debut du prochain tour).
      applyCraEndTurnPassive(pf, combatState.enemies);
      pf.pa = pf.maxPa + getBuffVal(pf, 'pa');
      pf.pm = Math.max(0, pf.maxPm + getBuffVal(pf, 'pm'));
      combatState.turn = 'ENEMY'; updateCombatUI(); setTimeout(runEnemyCombatTurn, 400);
    }

    function runEnemyCombatTurn() {
      if (!combatState || combatState.combatEnded) return;
      combatState.enemyQueue = combatState.enemies.filter(e => e.hp > 0).sort((a, b) => b.init - a.init);
      if (combatState.enemyQueue.length) showTurnCard(combatState.enemyQueue[0]);
      nextEnemyCombatAction();
    }

    function nextEnemyCombatAction() {
      if (!combatState || combatState.combatEnded) return;
      // Fin du tour de l'ennemi precedent : remontee de l'affichage PA et PM
      // (la reserve reelle est recalculee au debut de son prochain tour).
      const prev = combatState.activeEnemy;
      if (prev && prev.hp > 0) { prev.pa = prev.maxPa + getBuffVal(prev, 'pa'); prev.pm = Math.max(0, prev.maxPm + getBuffVal(prev, 'pm')); }
      const e = (combatState.enemyQueue || []).shift();
      combatState.activeEnemy = e || null;
      if (!e || e.hp <= 0) { endEnemyTurnAndReset(); return; }
      combatState.turn = 'ENEMY'; updateCombatUI();
      // Debut du tour de cet ennemi : compteurs de lancers (A1) + effets temporaires (DoT/HoT, buffs),
      // puis restauration PA/PM avec les valeurs de buffs fraiches.
      beginFighterTurn(e);
      if (e.hp <= 0) { onEnemyDefeated(e); if (combatState.combatEnded) return; setTimeout(nextEnemyCombatAction, 400); return; }
      e.pa = e.maxPa + getBuffVal(e, 'pa'); e.pm = Math.max(0, e.maxPm + getBuffVal(e, 'pm'));
      // M1 : tour du monstre pilote par ses sorts Retro (IA de sorts).
      // L'attaque generique de melee est supprimee (arbitrage M valide).
      e.mobMovedThisTurn = false;
      setTimeout(() => mobTakeTurnStep(e), 200);
    }

    // --- M1 : sorts des monstres (IA) ---
    // Rang unique des jets de sorts de monstres : les valeurs retenues sont celles
    // du rang 6 de la fiche Xixou quand elle expose 6 rangs (regle M validee).
    const MOB_SPELL_RANK = 1;

    function getMobSpellList(e) {
      return (typeof AifusMobSpells !== 'undefined' && AifusMobSpells && e && e.type) ? AifusMobSpells.speciesSpells(e.type) : [];
    }

    // Chance de coup critique du monstre : base espece (3-8 %) + 0,5 %/niveau,
    // plafonnee a 60 % (equilibrage Aifus) ; un seul jet par lancer. Les degats du
    // critique viennent de la fiche (critVals), sinon fallback x1,3.
    function mobCritChance(e) {
      if (!e || !e.type) return 0;
      const base = (typeof AifusMobSpells !== 'undefined' && AifusMobSpells) ? AifusMobSpells.critBase(e.type) : 5;
      return Math.max(0, Math.min(60, Math.round(base + (e.level - 1) * 0.5)));
    }

    // Portee : distance de Manhattan dans [poMin, poMax] + ligne de vue simple
    // (aucune cellule bloquee entre le monstre et la cible).
    function mobSpellInRange(e, sp, target) {
      if (!sp || !sp.poVals || !sp.poVals.length) return false;
      // Sorts auto-centres (buff/bouclier, PO 0 sur la fiche) : pas de portee a
      // verifier, sinon l'IA ne pourrait jamais les choisir (distance > 0).
      if (sp.kind === 'buff' || sp.kind === 'shield') return true;
      const dist = Math.abs(e.x - target.x) + Math.abs(e.y - target.y);
      const poMin = sp.poVals[0][0], poMax = sp.poVals[0][1];
      if (dist < poMin || dist > poMax) return false;
      if (!sp.lineOfSight) return true;
      const grid = combatState ? combatState.grid : null;
      if (!grid) return true;
      const dx = Math.sign(target.x - e.x), dy = Math.sign(target.y - e.y);
      let x = e.x + dx, y = e.y + dy;
      while (x !== target.x || y !== target.y) {
        if (!grid[y] || grid[y][x] === 1) return false;
        x += dx; y += dy;
      }
      return true;
    }

    // IA de choix du sort : cout PA, limites A1 (lancers/tour, lancers/cible, cooldown),
    // pas de relance d'un buff deja actif, portee ; score par kind (degats > DoT > debuff
    // > bouclier > buff) + bruit aleatoire de +/- 5 pour varier les lancers.
    function chooseMobSpell(e, target) {
      const spells = getMobSpellList(e);
      if (!spells.length || !target || target.hp <= 0) return null;
      let best = null, bestScore = -Infinity;
      spells.forEach(sp => {
        if (e.pa < sp.cost) return;
        if (e.castState) {
          const check = AifusSpellLimits.evaluateCast(e.castState, sp, { targets: sp.zone ? [] : [target] });
          if (!check || !check.allowed) return;
        }
        // Pas de relance d'un buff deja actif (valeur courante >= valeur du sort).
        if (sp.kind === 'buff' && sp.buff && getBuffVal(e, sp.buff.type) >= (sp.buff.vals ? sp.buff.vals[0] : sp.buff.val)) return;
        // Bouclier au plafond : inutile de relancer.
        if (sp.kind === 'shield' && (e.shield || 0) >= maxFighterShield(e)) return;
        if (!mobSpellInRange(e, sp, target)) return;
        const avg = sp.vals ? (sp.vals[0][0] + sp.vals[0][1]) / 2 : (sp.dot ? (sp.dot.min + sp.dot.max) / 2 : 0);
        let score = 0;
        if (sp.kind === 'damage') score = 40 + avg;
        else if (sp.kind === 'dot') score = 30 + avg;
        else if (sp.kind === 'debuff') score = 20;
        else if (sp.kind === 'shield') score = 15;
        else if (sp.kind === 'buff') score = 10;
        score += Math.random() * 10 - 5;
        if (score > bestScore) { bestScore = score; best = sp; }
      });
      return best;
    }

    // Jet brut de la fiche Xixou : valeurs normales du sort. En coup critique, les
    // valeurs de la fiche (critVals) si elles existent, sinon fallback x1,3 (meme
    // regle que le joueur). Aucune maitrise ni dommages fixes joueur ; seul le buff
    // de dommages (Fureur) s'ajoute.
    function mobSpellReference(sp, isCrit, e) {
      const flat = getBuffVal(e, 'dommages');
      const r = (isCrit && sp.critVals) ? sp.critVals[0] : sp.vals[0];
      const jet = r[0] + Math.floor(Math.random() * (r[1] - r[0] + 1));
      if (isCrit && !sp.critVals) return Math.round((jet + flat) * CRIT_MULTIPLIER);
      return jet + flat;
    }

    // Nombre de points retires en critique : les variations de fiche peuvent etre
    // un intervalle (ex. Herbe Folle : 3 a 5 PM au critique) ou une valeur fixe.
    function mobCritRetraitCount(v) {
      return Array.isArray(v) ? v[0] + Math.floor(Math.random() * (v[1] - v[0] + 1)) : v;
    }

    // Lancer effectif d'un sort de monstre sur le joueur. Renvoie true si le combat
    // est termine (defaite du joueur).
    function castMobSpell(e, sp) {
      if (!combatState || combatState.combatEnded) return true;
      const pf = combatState.playerFighter;
      if (!pf || pf.hp <= 0 || e.pa < sp.cost) return false;
      e.pa -= sp.cost;
      // Limites de lancer (A1) : lancers/tour, lancers/cible, relance. Un sort de zone
      // n'a jamais de limite par cible (castTargets vide, regle A1).
      if (e.castState) AifusSpellLimits.registerCast(e.castState, sp, sp.zone ? [] : [pf]);
      // Un seul jet de coup critique par lancer, des que la competence a un effet
      // critique possible (degats, poison, retraits). Valeurs fiche (critVals)
      // quand la fiche en expose, sinon fallback x1,3 (meme regle que le joueur).
      const critPossible = sp.kind === 'damage' || sp.poisonPa || sp.retrait_pa || sp.retrait_pm;
      const isCrit = critPossible && Math.random() * 100 < mobCritChance(e);
      // Bonus personnel au lancer (Coup du Chafer : +30 force permanent, +40 en critique).
      const soi = (isCrit && sp.critBuffSoi) ? sp.critBuffSoi : sp.buffSoi;
      if (soi && e.hp > 0) {
        applyFighterBuff(e, soi.type, soi.val, soi.turns);
        addCombatLog('💪 ' + e.name + ' gagne +' + soi.val + ' ' + soi.type + ' (' + (soi.turns > 900 ? 'permanent' : soi.turns + ' tours') + ')', '#facc15');
        addCombatFloatingText('✨ ' + sp.name, e.x, e.y, '#facc15');
      }
      if (sp.kind === 'buff') {
        const b = sp.buff;
        const val = b.vals ? b.vals[0] + Math.floor(Math.random() * (b.vals[1] - b.vals[0] + 1)) : b.val;
        applyFighterBuff(e, b.type, val, b.turns);
        const duree = b.turns > 900 ? 'permanent' : b.turns + ' tour' + (b.turns > 1 ? 's' : '');
        addCombatFloatingText('✨ ' + sp.name, e.x, e.y, '#facc15');
        addCombatLog('✨ ' + e.name + ' : ' + sp.name + ' (' + (BUFF_LABELS[b.type] ? BUFF_LABELS[b.type](val) : '+' + val + ' ' + b.type) + ', ' + duree + ')', '#facc15');
        updateCombatUI();
        return false;
      }
      if (sp.kind === 'shield') {
        // Bouclier : aucune duree, plafonne a 50 % des PV max (maxFighterShield, moteur).
        const val = computeSpellEffectValue(sp, MOB_SPELL_RANK, { caster: e });
        applyFighterShield(e, val);
        addCombatFloatingText('+' + val + ' 🛡️', e.x, e.y, '#7dd3fc');
        addCombatLog('🛡️ ' + e.name + ' : ' + sp.name + ' (+' + val + ' Bouclier)', '#7dd3fc');
        updateCombatUI();
        return false;
      }
      if (sp.kind === 'dot') {
        // DoT de monstre : meme logique que les personnages (instance independante,
        // declenchement au debut du tour de la cible, resistances oui, bouclier non).
        applyFighterDotHot(pf, { kind: 'dot', source: sp.id, elem: sp.elem, min: sp.dot.min, max: sp.dot.max, turns: sp.dot.turns });
        addCombatFloatingText('☠️ ' + sp.name, pf.x, pf.y, '#f97316');
        addCombatLog('☠️ ' + e.name + ' : ' + sp.name + ' (dommages ' + sp.dot.min + ' à ' + sp.dot.max + ' pendant ' + sp.dot.turns + ' tour' + (sp.dot.turns > 1 ? 's' : '') + ')', '#f97316');
        updateCombatUI();
        return false;
      }
      // Kinds damage et debuff : cible = le joueur (dans la zone pour un sort de zone).
      const inZone = !sp.zone || getSpellZoneCells(e, pf.x, pf.y, sp).has(pf.x + ',' + pf.y);
      if (!inZone) { updateCombatUI(); return false; }
      const reference = sp.kind === 'damage' ? mobSpellReference(sp, isCrit, e) : 0;
      if (isCrit) addCombatFloatingText('Coup critique !', pf.x, pf.y, '#facc15');
      if (sp.kind === 'damage') {
        // Pipeline commun (sens monstre -> joueur) : resistances -> renvoi % -> bouclier -> PV.
        const r = resolveIncomingDamage(e, pf, reference, { elem: sp.elem });
        pf.hitFlash = 1.0;
        addCombatFloatingText('-' + r.afterResistances + ' PV', pf.x, pf.y, '#f87171');
        addCombatLog('⚔️ ' + sp.name + ' : -' + r.afterResistances + ' PV' + (r.shieldAbsorbed > 0 ? ' (bouclier absorbe ' + r.shieldAbsorbed + ')' : ''), '#f87171');
        // Renvoi du defenseur (Mot d'Epine) : calcule apres resistances, jamais mortel.
        if (r.renvoi > 0) { addCombatFloatingText('-' + r.renvoi + ' PV (renvoi)', e.x, e.y, '#a3e635'); addCombatLog('🌵 ' + pf.name + ' renvoie ' + r.renvoi + ' dommages sur ' + e.name + ' !', '#a3e635'); }
        if (r.afterResistances > 0) markChallengeFailed('noDamage');
      }
      // Retraits PA/PM (Volonte) : jets individuels, total retire + resistes affiches.
      if (sp.retrait_pa && pf.hp > 0) applyPointRemoval(e, pf, 'PA', (isCrit && sp.critRetrait_pa) ? mobCritRetraitCount(sp.critRetrait_pa) : sp.retrait_pa);
      if (sp.retrait_pm && pf.hp > 0) applyPointRemoval(e, pf, 'PM', (isCrit && sp.critRetrait_pm) ? mobCritRetraitCount(sp.critRetrait_pm) : sp.retrait_pm);
      // Poison paralysant (M3) : chaque PA depense par la cible empoisonnee lui fait perdre
      // des PV (instance independante cumulable ; rang 6 = cumul de 2 instances).
      if (sp.poisonPa && pf.hp > 0) {
        const pp = (isCrit && sp.critPoisonPa) ? sp.critPoisonPa : sp.poisonPa;
        addFighterBuffInstance(pf, 'poison_pa', pp.hpPerPa, pp.turns, sp.id);
        addCombatLog('☠️ ' + pf.name + ' est empoisonné : chaque PA dépensé lui coûtera ' + pp.hpPerPa + ' PV (' + pp.turns + ' tours)', '#f97316');
      }
      // Enracine (M3) : bloque uniquement les sorts de deplacement/teleportation (Bond...) ;
      // les PM restent utilisables, y compris pour se deplacer.
      if (sp.etatEnracine && pf.hp > 0) {
        applyFighterBuff(pf, 'enracine', 1, sp.etatEnracine.turns);
        addCombatLog('🌱 ' + pf.name + ' est enraciné (téléportations bloquées, ' + sp.etatEnracine.turns + ' tours)', '#a3e635');
      }
      // Embrochement : poussee (la reference du sort alimente les degats de collision).
      if (sp.push && pf.hp > 0) resolveFighterPushes(e, [{ fighter: pf, want: sp.push, reference }]);
      if (pf.hp <= 0) { defeatPlayerInCombat(); return true; }
      updateCombatUI();
      return false;
    }

    // Poison paralysant (M3) : chaque PA depense par un combattant empoisonne lui fait
    // perdre des PV (vrais PV, hors bouclier). Les instances se cumulent entre elles.
    function spendFighterPA(f, amount) {
      const n = Math.max(0, Math.round(amount));
      if (n > 0) f.pa = Math.max(0, f.pa - n); // depense reelle de PA (correctif retour test 4a)
      if (n > 0 && f.classId === 'iop') f.bravoure = Math.min(500, (f.bravoure || 0) + n * 10);
      const hpPerPa = getBuffVal(f, 'poison_pa');
      if (n <= 0 || hpPerPa <= 0) return 0;
      const dmg = hpPerPa * n;
      f.hp = Math.max(0, f.hp - dmg);
      addCombatFloatingText('-' + dmg + ' PV (poison)', f.x, f.y, '#f97316');
      addCombatLog('☠️ ' + f.name + ' subit ' + dmg + ' PV de poison (' + n + ' PA dépensés)', '#f97316');
      return dmg;
    }

    // Defaite du joueur : fin de combat immediate (chemin commun joueur/ennemis).
    function defeatPlayerInCombat() {
      if (!combatState || combatState.combatEnded) return;
      combatState.combatEnded = true;
      addCombatLog('💀 Vous êtes vaincu !', '#ef4444');
      setChatChannel('system');
      updateCombatUI();
      setTimeout(showCombatDefeatPanel, 800);
    }

    // Tour d'un monstre (M1) : priorite aux lancers de sorts depuis la position actuelle ;
    // sinon deplacement vers le joueur (A*, tacle) puis nouvelle tentative ; sinon fin de tour.
    function mobTakeTurnStep(e) {
      if (!combatState || combatState.combatEnded || e.hp <= 0) return;
      const pf = combatState.playerFighter;
      if (!pf || pf.hp <= 0) return;
      const sp = chooseMobSpell(e, pf);
      if (sp) {
        const ended = castMobSpell(e, sp);
        if (ended || combatState.combatEnded) return;
        setTimeout(() => mobTakeTurnStep(e), 420);
        return;
      }
      const adjacentNow = Math.abs(e.x - pf.x) + Math.abs(e.y - pf.y) === 1;
      // Arbitrage : les monstres restent au corps a corps, ils ne depensent
      // pas leurs PM s'ils sont deja au contact du joueur.
      if (e.pm > 0 && !e.mobMovedThisTurn && !adjacentNow) {
        const grid = combatState.grid;
        const adj = [[pf.x+1,pf.y],[pf.x-1,pf.y],[pf.x,pf.y+1],[pf.x,pf.y-1]];
        // Correctif retour test 4a : la case du joueur est infranchissable.
        const blocked = getBlockedGrid(grid); blocked[pf.y][pf.x] = 1;
        let bestPath = null;
        for (const [ax, ay] of adj) {
          if (enemyOccupied(ax, ay)) continue;
          const p = findCombatAStar(e.x, e.y, ax, ay, blocked);
          if (p && p.length > 1 && (!bestPath || p.length < bestPath.length)) bestPath = p;
        }
        if (bestPath && bestPath.length > 1) {
          const trunc = bestPath.slice(0, e.pm + 1);
          e.mobMovedThisTurn = true;
          if (!resolveTacleCheck(e, pf, trunc[1].x, trunc[1].y)) { setTimeout(() => nextEnemyCombatAction(), 200); return; }
          startCombatMove(e, trunc, () => setTimeout(() => mobTakeTurnStep(e), 200));
          return;
        }
      }
      setTimeout(() => nextEnemyCombatAction(), 200);
    }

    function endEnemyTurnAndReset() {
      if (!combatState || combatState.combatEnded) return;
      combatState.enemyQueue = []; combatState.activeEnemy = null;
      // Chaque combattant tique desormais au debut de son propre tour :
      // les ennemis dans nextEnemyCombatAction, le joueur ici (debut de son tour).
      const pf = combatState.playerFighter;
      beginFighterTurn(pf);
      if (pf.hp <= 0) { combatState.combatEnded = true; addCombatLog('💀 Vous êtes vaincu !', '#ef4444'); setChatChannel('system'); setTimeout(showCombatDefeatPanel, 800); return; }
      applyIopTurnStartPassive(pf);
      // Retour au premier combattant de la timeline : nouveau tour.
      if (combatState.turnOrder[0] === pf) combatState.rounds += 1;
      pf.pa = pf.maxPa + getBuffVal(pf, 'pa'); pf.pm = Math.max(0, pf.maxPm + getBuffVal(pf, 'pm'));
      combatState.turn = 'PLAYER'; showTurnCard(combatState.playerFighter); beginTurnTimer(); computeCombatReachable(); updateCombatUI();
    }

    // Etape 4c (C6) : textes flottants de combat style Dofus Retro (decalage anti-chevauchement,
    // pop initial, contour sombre net).
    function addCombatFloatingText(text, tx, ty, color) {
      if (!combatState) return;
      const p = combatTileToWorld(tx, ty);
      const key = tx + ',' + ty;
      const nearby = combatState.floatingTexts.filter(ft => ft.tileKey === key && (ft.age || 0) < 60).length;
      const isCrit = /critique/i.test(String(text));
      combatState.floatingTexts.push({
        text, tileKey: key, x: p.x + (nearby % 2 === 1 ? 14 : nearby > 0 ? -14 : 0),
        y: p.y - 48 - nearby * 18, color, alpha: 1, age: 0, isCrit
      });
    }
    const COMBAT_OFF_Y = ((COMBAT_COLS + COMBAT_ROWS - 2) / 2) * (ISO_H / 2);
    function combatTileToWorld(gx, gy) { return { x: (gx - gy)*(ISO_W/2), y: (gx + gy)*(ISO_H/2) - COMBAT_OFF_Y }; }
    function combatScreenToTile(sx, sy) { const wx=(sx-combatCanvas.clientWidth/2)/combatCam.zoom+combatCam.x, wy=(sy-combatCanvas.clientHeight/2)/combatCam.zoom+combatCam.y+COMBAT_OFF_Y, gx=Math.round((wx/(ISO_W/2)+wy/(ISO_H/2))/2), gy=Math.round((wy/(ISO_H/2)-wx/(ISO_W/2))/2); return (gx>=0&&gx<COMBAT_COLS&&gy>=0&&gy<COMBAT_ROWS)?{x:gx||0,y:gy||0}:null; }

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
        // Survol de la timeline : le panneau est deja affiche par l'entree survolee
        // (meme contenu que le survol direct sur le terrain), on ne l'ecrase pas.
        if (!(e.target && e.target.closest && e.target.closest('#combat-timeline'))) renderCombatTargetPanel();
        return;
      }
      const rect = combatCanvas.getBoundingClientRect(); combatHoverTile = combatScreenToTile((e.clientX - rect.left) * (combatCanvas.clientWidth / rect.width), (e.clientY - rect.top) * (combatCanvas.clientHeight / rect.height));
      combatHoverPlayer = !!combatState && getCombatHoveredFighter() === combatState.playerFighter;
      renderCombatTargetPanel();
      if (typeof renderCombatPassiveIndicator === 'function') renderCombatPassiveIndicator();
      if (combatState && combatState.selectedSpell && combatHoverTile) {
        const inR = combatState.spellRangeTiles.has(`${combatHoverTile.x},${combatHoverTile.y}`);
        combatState.zoneHoverTiles = inR ? getSpellZoneCells(combatState.playerFighter, combatHoverTile.x, combatHoverTile.y, combatState.selectedSpell) : new Set();
        combatCanvas.style.cursor = inR ? 'crosshair' : 'not-allowed';
      } else { if (combatState && combatState.zoneHoverTiles) combatState.zoneHoverTiles.clear(); combatCanvas.style.cursor = 'pointer'; }
    });
    window.addEventListener('mouseup', e => {
      if (currentScene === 'COMBAT' && combatLeftDown && !combatLeftDragged && e.button === 0 && e.target === combatCanvas
        && !anyDockPanelOpen() && !isHudDockBlockingPoint(e.clientX,e.clientY)) {
        const rect = combatCanvas.getBoundingClientRect(); handleCombatTileClick(combatScreenToTile((e.clientX - rect.left) * (combatCanvas.clientWidth / rect.width), (e.clientY - rect.top) * (combatCanvas.clientHeight / rect.height)));
      }
      if (currentScene === 'COMBAT' && isDraggingCombatCam && !combatHasDragged && e.button === 2 && e.target === combatCanvas) {
        if (combatState && combatState.selectedSpell) cancelCombatSpell();
        else if (combatState) {
          const rect = combatCanvas.getBoundingClientRect();
          const tile = combatScreenToTile((e.clientX - rect.left) * (combatCanvas.clientWidth / rect.width), (e.clientY - rect.top) * (combatCanvas.clientHeight / rect.height));
          const f = tile ? fighterAt(tile.x, tile.y) : null;
          if (f && f.hp > 0) openCombatEntitySheet(f, e.clientX, e.clientY);
          else closeCombatEntitySheet();
        }
      }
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
      // Nom seul pour les monstres (suffixe " Niv.X " retire) ; le joueur garde son niveau.
      const title = isPlayer ? `${player.name} (Niv. ${player.level})` : fighter.name.replace(/\s*Niv\.\s*\d+\s*$/, '');
      if (typeof fighter.hoverDisplayHp !== 'number') fighter.hoverDisplayHp = fighter.hp;
      fighter.hoverDisplayHp += (fighter.hp - fighter.hoverDisplayHp) * 0.16;
      if (Math.abs(fighter.hp - fighter.hoverDisplayHp) < 0.1) fighter.hoverDisplayHp = fighter.hp;
      const pos = combatTileToWorld(fighter.renderX, fighter.renderY);
      const screenX = combatCanvas.clientWidth / 2 + (pos.x - combatCam.x) * combatCam.zoom;
      const screenY = combatCanvas.clientHeight / 2 + (pos.y - combatCam.y) * combatCam.zoom;
      cCtx.save();
      cCtx.font = 'bold 12px Segoe UI';
      const width = Math.min(290, Math.max(178, cCtx.measureText(title).width + 24)), height = 62;
      // Positions arrondies : evite le flou de l'encart sur les coordonnees fractionnaires.
      const left = Math.round(Math.max(6, Math.min(combatCanvas.clientWidth - width - 6, screenX - width / 2)));
      const above = screenY - height - 19;
      const top = Math.round(above >= 6 ? above : Math.min(combatCanvas.clientHeight - height - 6, screenY + 18));
      cCtx.fillStyle = 'rgba(0,0,0,.78)';
      cCtx.beginPath(); cCtx.roundRect(left, top, width, height, 7); cCtx.fill();
      cCtx.font = 'bold 12px Segoe UI'; cCtx.textAlign = 'center'; cCtx.fillStyle = '#fff';
      cCtx.fillText(title, left + width / 2, top + 17, width - 14);
      // Barre elargie : PV actuels et pourcentage affiches DANS la barre (pas de "hp/max").
      const pct = Math.max(0, Math.min(100, Math.round((fighter.hp / fighter.maxHp) * 100)));
      const barX = left + 6, barY = top + 34, barW = width - 12, barH = 18;
      cCtx.fillStyle = 'rgba(255,255,255,.2)'; cCtx.beginPath(); cCtx.roundRect(barX, barY, barW, barH, 6); cCtx.fill();
      const hpFrac = Math.max(0, Math.min(1, fighter.hoverDisplayHp / fighter.maxHp));
      cCtx.fillStyle = '#ef4444'; cCtx.beginPath(); cCtx.roundRect(barX, barY, barW * hpFrac, barH, 6); cCtx.fill();
      const shFrac = Math.min(1 - hpFrac, Math.max(0, (fighter.shield || 0) / fighter.maxHp));
      if (shFrac > 0) { cCtx.fillStyle = 'rgba(148,163,184,.85)'; cCtx.beginPath(); cCtx.roundRect(barX + barW * hpFrac, barY, barW * shFrac, barH, 6); cCtx.fill(); }
      cCtx.font = 'bold 11px Segoe UI'; cCtx.textAlign = 'center';
      const hpLabel = `${fighter.hp} (${pct}%)`;
      cCtx.fillStyle = 'rgba(0,0,0,.55)'; cCtx.fillText(hpLabel, left + width / 2 + 1, barY + 13);
      cCtx.fillStyle = '#fff'; cCtx.fillText(hpLabel, left + width / 2, barY + 12);
      cCtx.restore();
    }
    // Cache de la previsu verte : cases atteignables par l'ennemi survole (recalcule
    // si sa position, ses PM ou l'occupation du terrain changent).
    let enemyReachCache = { key: null, set: null };
    function drawCombatScene() {
      if (!combatState) return;
      const { grid, playerFighter: pf, enemies, reachableTiles, spellRangeTiles, selectedSpell, activeMove } = combatState;
      // Rendu HiDPI : dessin en coordonnees CSS, agrandi par le devicePixelRatio (pop-ups nets).
      const dpr = combatCanvas._dpr || 1;
      cCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const hoveredFighter = getCombatHoveredFighter();
      combatHoverPlayer = hoveredFighter === pf;
      if (pf.hitFlash > 0) pf.hitFlash = Math.max(0, pf.hitFlash - 0.08); for (const enx of enemies) if (enx.hitFlash > 0) enx.hitFlash = Math.max(0, enx.hitFlash - 0.08);
      for (let i = combatState.floatingTexts.length-1; i >= 0; i--) { const ft = combatState.floatingTexts[i]; ft.age = (ft.age || 0) + 1; ft.y -= ft.age < 18 ? 0.8 : 0.4; if (ft.age > 60) ft.alpha -= 0.015; if (ft.alpha <= 0) combatState.floatingTexts.splice(i, 1); }
      if (activeMove) {
        const from = activeMove.path[activeMove.stepIndex - 1], to = activeMove.path[activeMove.stepIndex]; activeMove.progress += 0.14;
        if (activeMove.progress >= 1) {
          activeMove.fighter.x = to.x; activeMove.fighter.y = to.y; activeMove.fighter.renderX = to.x; activeMove.fighter.renderY = to.y;
          activeMove.stepIndex += 1; activeMove.progress = 0;
          if (activeMove.stepIndex >= activeMove.path.length) { const cb = activeMove.onComplete; combatState.activeMove = null; if (cb) cb(); }
          else { activeMove.fighter.pm = Math.max(0, activeMove.fighter.pm - 1); updateCombatUI(); }
        } else { activeMove.fighter.renderX = from.x + (to.x - from.x)*activeMove.progress; activeMove.fighter.renderY = from.y + (to.y - from.y)*activeMove.progress; }
      }
      const grad = cCtx.createRadialGradient(combatCanvas.clientWidth/2,combatCanvas.clientHeight/2,100,combatCanvas.clientWidth/2,combatCanvas.clientHeight/2,combatCanvas.clientWidth*0.7);
      grad.addColorStop(0,'#222834'); grad.addColorStop(1,'#0f1218');
      cCtx.fillStyle = grad; cCtx.fillRect(0,0,combatCanvas.clientWidth,combatCanvas.clientHeight);
      cCtx.save(); cCtx.translate(combatCanvas.clientWidth/2,combatCanvas.clientHeight/2); cCtx.scale(combatCam.zoom,combatCam.zoom); cCtx.translate(-combatCam.x,-combatCam.y);
      const drawables = [];
      const blueCells = combatState.phase === 'PLACEMENT' ? new Set(combatState.spawnCells.blue.map(c => c.x + ',' + c.y)) : null;
      const redCellsSet = combatState.phase === 'PLACEMENT' ? new Set(combatState.spawnCells.red.map(c => c.x + ',' + c.y)) : null;
      // Previsu du pathfinding reel : chemin A* vers la case survolee (PM, obstacles et
      // occupation via getBlockedGrid), affiche en orange, distinct des zones de sorts.
      let hoverPathSet = null;
      if (!selectedSpell && combatState.phase === 'FIGHT' && combatHoverTile && pf.pm > 0) {
        if (reachableTiles.has(`${combatHoverTile.x},${combatHoverTile.y}`)) {
          const hp = findCombatAStar(pf.x, pf.y, combatHoverTile.x, combatHoverTile.y, getBlockedGrid(grid), -1, -1);
          if (hp && hp.length > 1) hoverPathSet = new Set(hp.slice(1).map(c => `${c.x},${c.y}`));
        }
      }
      // Previsu verte (style Dofus Retro) : cases que l'ennemi survole peut atteindre
      // avec ses PM, memes obstacles et unites que le deplacement reel.
      let enemyReachSet = null;
      if (!selectedSpell && combatState.phase === 'FIGHT' && hoveredFighter && hoveredFighter !== pf) {
        const occ = enemies.reduce((s, en) => s + en.x * 31 + en.y * 7, 0) + pf.x * 11 + pf.y * 3;
        const eKey = hoveredFighter.type + '|' + hoveredFighter.level + '|' + hoveredFighter.x + ',' + hoveredFighter.y + '|' + hoveredFighter.pm + '|' + occ;
        if (enemyReachCache.key === eKey) enemyReachSet = enemyReachCache.set;
        else {
          enemyReachSet = new Set();
          if (hoveredFighter.pm > 0) {
            const blockedE = getBlockedGrid(grid);
            for (let ey = 0; ey < COMBAT_ROWS; ey++) for (let ex = 0; ex < COMBAT_COLS; ex++) {
              if (Math.abs(ex - hoveredFighter.x) + Math.abs(ey - hoveredFighter.y) > hoveredFighter.pm) continue;
              const pe = findCombatAStar(hoveredFighter.x, hoveredFighter.y, ex, ey, blockedE, -1, -1);
              if (pe && pe.length - 1 > 0 && pe.length - 1 <= hoveredFighter.pm) enemyReachSet.add(`${ex},${ey}`);
            }
          }
          enemyReachCache.key = eKey; enemyReachCache.set = enemyReachSet;
        }
      }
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
        } else if (enemyReachSet && enemyReachSet.has(`${x},${y}`)) { cCtx.fillStyle = 'rgba(34,197,94,0.30)'; cCtx.fill(); cCtx.strokeStyle = 'rgba(34,197,94,0.8)'; cCtx.lineWidth = 2; cCtx.stroke(); } else if (hoverPathSet && hoverPathSet.has(`${x},${y}`)) { cCtx.fillStyle = 'rgba(251,146,60,0.45)'; cCtx.fill(); cCtx.strokeStyle = '#fb923c'; cCtx.lineWidth = 2; cCtx.stroke(); } else if (!selectedSpell && combatState.phase === 'FIGHT' && combatHoverPlayer && reachableTiles.has(`${x},${y}`)) { cCtx.fillStyle = 'rgba(34,197,94,0.25)'; cCtx.fill(); }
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
      for (const ft of combatState.floatingTexts) {
        cCtx.save();
        const age = ft.age || 0;
        const scale = age < 6 ? 1.28 - (age / 6) * 0.28 : 1;
        cCtx.globalAlpha = Math.max(0, ft.alpha);
        cCtx.translate(ft.x, ft.y);
        cCtx.scale(scale, scale);
        cCtx.font = (ft.isCrit ? '900 18px' : '900 16px') + ' "Trebuchet MS", "Segoe UI", sans-serif';
        cCtx.textAlign = 'center';
        cCtx.lineJoin = 'round';
        cCtx.lineWidth = 4;
        cCtx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
        cCtx.strokeText(ft.text, 0, 0);
        cCtx.fillStyle = ft.color;
        cCtx.fillText(ft.text, 0, 0);
        cCtx.restore();
      }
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
  