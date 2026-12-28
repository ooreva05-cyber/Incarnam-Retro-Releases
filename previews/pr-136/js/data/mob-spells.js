// Sorts des monstres Aifus (phase M2) : valeurs relevees sur les fiches Xixou.io
// (https://xixou.io/sorts/<id>-<slug>/, Dofus Retro 1.49/1.50), regle de rang :
// quand la fiche expose plusieurs rangs, on retient le rang 6 (ou le dernier
// rang publie). Elements arbitres (decision utilisateur) : Pince -> Eau,
// Empoisonnement -> Feu, Effleurement -> Air, Mordillement -> Eau, Picore -> Air.
//
// Forme d'une entree :
//  - id/name : identifiant machine (normalisation du nom Retro) et nom affiche ;
//  - xixou   : identifiant Ankama du sort sur la fiche Xixou ;
//  - kind    : damage | debuff | buff | shield | dot (pilotage moteur M1/M3) ;
//  - elem    : element (aucun sort offensif Neutre, regle Aifus) ;
//  - cost/poVals/lineOfSight : cout PA, portee [min,max] au rang retenu, ligne de vue ;
//  - vals    : jet de base [min,max] du rang retenu (dmg/heal/shield) ;
//  - retrait_pa/retrait_pm : retraits de points (Volonte, jets individuels, moteur) ;
//  - buff/buffSoi : buff de la cible / de soi (type, valeurs, duree en tours) ;
//  - poisonPa : poison paralysant (PV perdus par PA depense, duree) ;
//  - etatEnracine : Enracine (bloque uniquement les teleportations, PM utilisables) ;
//  - push : poussee en cases (degre Terre, moteur M3) ;
//  - dot : dommages sur la duree (instances independantes, meme logique joueur) ;
//  - cooldown/castPerTurn/castPerTarget : limites de lancer (module A1 spell-limits).
//
// Arbitrages valides (phase M) : Enracine = teleportations seulement ; Fureur
// +14-23 dommages 1 tour ; Retour de flamme = renvoi 10 % permanent ; Poison
// Paralysant = 1 PV par PA depense (rang 6 : 2 via cumul d'instances) ;
// Carapace = bouclier 14 sans duree, plafond 50 % PV max ; Coup du Chafer
// +30 force permanent ; Embrochement = Terre + poussee 5 cases.

    const AifusMobSpellsData = {
  SPELLS: {
  beco_du_tofu:       { id: 'beco_du_tofu', name: 'Béco du Tofu', xixou: 1999, kind: 'damage', elem: 'Air', cost: 4, poVals: [[0, 2]], lineOfSight: true, vals: [[5, 9]], critVals: [[15, 15]], desc: 'Coup de bec d\u2019Air (table de conversion validee : jet 5-9).' },
  picore:             { id: 'picore', name: 'Picore', xixou: 626, kind: 'damage', elem: 'Air', cost: 2, poVals: [[1, 1]], lineOfSight: false, vals: [[1, 5]], critVals: [[11, 15]], desc: 'Petit coup de bec (element arbitre : Air).' },
  morsure_du_bouftou: { id: 'morsure_du_bouftou', name: 'Morsure du Bouftou', xixou: 202, kind: 'damage', elem: 'Terre', cost: 4, poVals: [[1, 1]], lineOfSight: true, castPerTurn: 3, vals: [[12, 17]], critVals: [[29, 29]], etatEnracine: { turns: 3 }, desc: 'Morsure de Terre qui enracine la cible 3 tours (t\u00e9l\u00e9portations bloqu\u00e9es, PM utilisables).' },
  bavouille:          { id: 'bavouille', name: 'Bavouille', xixou: 249, kind: 'debuff', cost: 3, poVals: [[1, 3]], mod: true, lineOfSight: true, retrait_pa: 2, desc: 'Retire 1 \u00e0 2 PA \u00e0 la cible (1 tour).' },
  crachouille:        { id: 'crachouille', name: 'Crachouille', xixou: 250, kind: 'debuff', cost: 3, poVals: [[1, 3]], mod: true, lineOfSight: true, retrait_pm: 2, desc: 'Retire 1 \u00e0 2 PM \u00e0 la cible (1 tour).' },
  mordillement:       { id: 'mordillement', name: 'Mordillement', xixou: 259, kind: 'damage', elem: 'Eau', cost: 3, poVals: [[1, 1]], lineOfSight: false, vals: [[1, 10]], desc: 'Petites morsures : d\u00e9g\u00e2ts d\u2019Eau.' },
  fureur_du_bouftou:  { id: 'fureur_du_bouftou', name: 'Fureur du Bouftou', xixou: 253, kind: 'buff', cost: 3, poVals: [[1, 5]], lineOfSight: true, cooldown: 3, buff: { type: 'dommages', vals: [14, 23], turns: 1 }, desc: 'Le chef de guerre s\u2019enrage : +14 \u00e0 23 de dommages pendant 1 tour.' },
  retour_de_flamme:   { id: 'retour_de_flamme', name: 'Retour de flamme', xixou: 215, kind: 'buff', cost: 4, poVals: [[0, 0]], lineOfSight: false, cooldown: 63, buff: { type: 'renvoi', vals: [10, 10], turns: 999 }, desc: 'Renvoie 10 % des dommages subis \u00e0 l\u2019attaquant (permanent ; adaptation Aifus de la fiche Retro).' },
  larvement:          { id: 'larvement', name: 'Larvement', xixou: 212, kind: 'damage', elem: 'Eau', cost: 3, poVals: [[1, 9]], lineOfSight: true, vals: [[1, 2]], critVals: [[1, 3]], retrait_pa: 1, critRetrait_pa: 2, desc: 'Jet visqueux d\u2019Eau qui retire 1 PA (1 tour).' },
  frappe:             { id: 'frappe', name: 'Frappe', xixou: 213, kind: 'damage', elem: 'Terre', cost: 3, poVals: [[1, 1]], lineOfSight: true, vals: [[7, 9]], critVals: [[16, 16]], desc: 'Coup physique de Terre.' },
  coup_du_chafer:     { id: 'coup_du_chafer', name: 'Coup du Chafer', xixou: 268, kind: 'damage', elem: 'Terre', cost: 3, poVals: [[1, 1]], lineOfSight: true, vals: [[16, 27]], critVals: [[55, 55]], critBuffSoi: { type: 'force', val: 40, turns: 999 }, buffSoi: { type: 'force', val: 30, turns: 999 }, desc: 'Coup de Terre violent ; le Chafer gagne +30 en Force (permanent).' },
  effleurement:       { id: 'effleurement', name: 'Effleurement', xixou: 220, kind: 'damage', elem: 'Air', cost: 4, poVals: [[1, 1]], lineOfSight: true, vals: [[3, 10]], retrait_pa: 1, retrait_pm: 1, desc: 'Attelle d\u2019Air qui retire 1 PA et 1 PM \u00e0 la cible.' },
  empoisonnement:     { id: 'empoisonnement', name: 'Empoisonnement', xixou: 219, kind: 'dot', elem: 'Feu', cost: 4, poVals: [[1, 3]], lineOfSight: true, cooldown: 3, dot: { min: 7, max: 7, turns: 3 }, desc: 'Poison de Feu : 7 PV par tour pendant 3 tours (instance cumulable).' },
  poison_paralysant:  { id: 'poison_paralysant', name: 'Poison Paralysant', xixou: 200, kind: 'debuff', cost: 3, poVals: [[1, 8]], mod: true, lineOfSight: true, cooldown: 2, castPerTurn: 1, castPerTarget: 1, poisonPa: { hpPerPa: 1, turns: 2 }, critPoisonPa: { hpPerPa: 2, turns: 4 }, desc: 'Poison : chaque PA utilis\u00e9 par la cible lui fait perdre 1 PV (2 tours).' },
  ronce:              { id: 'ronce', name: 'Ronce', xixou: 183, kind: 'damage', elem: 'Terre', cost: 3, poVals: [[1, 8]], mod: true, lineOfSight: true, castPerTarget: 2, vals: [[11, 18]], critVals: [[22, 22]], desc: 'Fouet de Terre \u00e0 longue port\u00e9e.' },
  herbe_folle:        { id: 'herbe_folle', name: 'Herbe Folle', xixou: 185, kind: 'damage', elem: 'Feu', cost: 3, poVals: [[0, 8]], mod: true, lineOfSight: true, castPerTurn: 1, zone: { type: 'circle', size: 2 }, vals: [[11, 20]], critVals: [[25, 25]], critRetrait_pm: [3, 5], retrait_pm: 4, desc: 'Herbes enflamm\u00e9es en zone (cercle 2) : d\u00e9g\u00e2ts de Feu et retrait de PM.' },
  piqure:             { id: 'piqure', name: 'Piqure', xixou: 325, kind: 'damage', elem: 'Feu', cost: 3, poVals: [[1, 1]], lineOfSight: true, vals: [[1, 10]], critVals: [[4, 4]], desc: 'Piq\u00fbre de Feu du moustique.' },
  embrochement:       { id: 'embrochement', name: 'Embrochement', xixou: 204, kind: 'damage', elem: 'Terre', cost: 4, poVals: [[1, 1]], lineOfSight: true, vals: [[5, 10]], critVals: [[11, 11]], push: 5, desc: 'Charge de Terre : d\u00e9g\u00e2ts et repousse la cible de 5 cases.' },
  pince:              { id: 'pince', name: 'Pince', xixou: 221, kind: 'damage', elem: 'Eau', cost: 3, poVals: [[1, 1]], lineOfSight: true, vals: [[2, 30]], critVals: [[5, 33]], desc: 'Pince puissante : d\u00e9g\u00e2ts d\u2019Eau.' },
  carapace:           { id: 'carapace', name: 'Carapace', xixou: 216, kind: 'shield', cost: 3, poVals: [[0, 0]], lineOfSight: false, cooldown: 3, castPerTurn: 1, castPerTarget: 1, vals: [[14, 14]], desc: 'Durcit la carapace : bouclier de 14 (sans dur\u00e9e, plafonn\u00e9 \u00e0 50 % des PV max).' }
  },
  // Chance de coup critique de base par espece (en %, decision utilisateur :
  // un % de crit affiche, different selon l'espece et le niveau ; equilibrage
  // Aifus). Formule moteur : crit = base + 0,5 x (niveau - 1), plafonne a 60 %.
  // Valeurs re-derivees lors de la restauration M2 (equilibrage Aifus, plage 3-8).
  CRIT_BASE: {
  tofu: 4, piou_rouge: 4, piou_bleu: 4, piou_vert: 4, piou_rose: 4, piou_jaune: 4,
  bouftou: 5, boufton_blanc: 3, boufton_noir: 3, chef_guerre_bouftou: 8,
  larve: 3, larve_bleue: 3, larve_orange: 4, arakne: 5, chafer: 6,
  rose_demoniaque: 6, tournesol: 5, pissenlit: 5, champ_champ: 5, moskito: 7,
  sanglier: 6, crabe: 6
  }
};

// Normalisation des noms de sorts Retro (accents, espaces, apostrophes) vers
// les cles machine de SPELLS. Ex. 'B\u00e9co du Tofu' -> 'beco_du_tofu'.
(function () {
  function normaliseSort(nom) {
    return String(nom)
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }
  const facade = {
    SPELLS: AifusMobSpellsData.SPELLS,
    CRIT_BASE: AifusMobSpellsData.CRIT_BASE,
    // Liste des sorts d'une espece (resolution des noms de retroRef.sorts).
    // Les sorts inconnus sont ignores silencieusement (jamais d'exception).
    speciesSpells: function (type) {
      const mob = (typeof AifusMobs !== 'undefined' && AifusMobs && AifusMobs.MOB_TYPES) ? AifusMobs.MOB_TYPES[type] : null;
      const noms = mob && mob.retroRef && Array.isArray(mob.retroRef.sorts) ? mob.retroRef.sorts : [];
      const out = [];
      noms.forEach(nom => {
        const sp = AifusMobSpellsData.SPELLS[normaliseSort(nom)];
        if (sp && out.indexOf(sp) === -1) out.push(sp);
      });
      return out;
    },
    // Critique de base de l'espece (defaut 5, plage 3-8).
    critBase: function (type) {
      const v = AifusMobSpellsData.CRIT_BASE[type];
      return typeof v === 'number' ? v : 5;
    }
  };
  if (typeof window !== 'undefined') window.AifusMobSpells = facade;
  if (typeof globalThis !== 'undefined') globalThis.AifusMobSpells = facade;
  if (typeof module !== 'undefined' && module.exports) module.exports = facade;
})();
