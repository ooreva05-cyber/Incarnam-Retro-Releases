// Registre des lancers de sorts : limites par tour, par cible et temps de relance.
// Module autonome (motif UMD identique à js/save-storage.js) :
//  - chargé par index.html avant js/game.js ;
//  - testable sous Node (tests/game-spell-limits.test.js) ;
//  - conçu pour être réutilisé par les sorts et l'IA des monstres.
//
// Règles validées (cahier des charges Aifus — étape A1) :
//  - Les compteurs sont TOTALEMENT indépendants pour chaque lanceur : chaque
//    combattant possède son propre état (createCastState), son propre compteur
//    de tours et ses propres compteurs de lancers. Le tour d'un combattant ne
//    réinitialise jamais les compteurs d'un autre.
//  - Sémantique de relance validée : un sort lancé au tour T avec un cooldown
//    C redevient disponible au tour T + C. Aucun état persistant au-delà :
//    le temps de relance est l'unique indicateur.
//  - castPerTurn : nombre maximum de lancers du sort pendant un même tour du
//    lanceur ; compteur réinitialisé au début de chaque tour du lanceur.
//  - castPerTarget : nombre maximum de lancers sur une même cible pendant un
//    même tour du lanceur ; un compteur distinct par (sort, cible).
//  - Règle Aifus : un sort de zone n'a JAMAIS de limite castPerTarget. Il
//    reste soumis à castPerTurn et cooldown. Cette règle est appliquée ici de
//    façon défensive, même si les données contenaient un castPerTarget sur un
//    sort de zone.
//  - Un sort qui cible automatiquement son lanceur (auto-buff) compte le
//    lanceur comme cible : c'est l'appelant qui transmet [lanceur].
//  - Une limite à null (ou <= 0) signifie « illimité » pour cette catégorie.
//  - Dégâts croissants à la relance (étape 7) : un sort à cooldown lancé exactement
//    au tour où il redevient disponible voit ses dommages de base augmentés du bonus
//    prévu dans ses données (relanceBonus, par rang). Premier lancer sans bonus, tour
//    de disponibilité manqué = cycle complet à recommencer, aucun cumul du bonus.

(function (root, factory) {
  const spellLimits = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = spellLimits;
  if (root) root.AifusSpellLimits = spellLimits;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // Clé stable par combattant (objets vivants pendant tout le combat).
  // WeakMap : aucune fuite mémoire si un combattant est remplacé.
  const fighterKeys = new WeakMap();
  let nextFighterKey = 1;
  function fighterKey(fighter) {
    if (fighter === null || fighter === undefined) return 'null';
    if (typeof fighter === 'string' || typeof fighter === 'number') return String(fighter);
    let key = fighterKeys.get(fighter);
    if (key === undefined) { key = nextFighterKey++; fighterKeys.set(fighter, key); }
    return 'f' + key;
  }

  function isLimited(value) { return typeof value === 'number' && value > 0; }

  // État individuel d'un lanceur (à créer pour chaque combattant au début du combat).
  function createCastState() {
    return {
      turnCount: 0,             // numéro du tour courant de CE lanceur (1 = son premier tour)
      castsThisTurn: {},        // spellId -> nombre de lancers ce tour
      targetCastsThisTurn: {},  // spellId + ':' + cléCible -> nombre de lancers ce tour
      cooldownReadyAt: {},      // spellId -> tour du lanceur à partir duquel le sort redevient disponible
      lastCastTurn: {},         // spellId -> tour du premier lancer du sort lors de son dernier tour d'utilisation (persiste entre les tours)
      relanceArmedTurn: {},     // spellId -> tour d'évaluation de la décision de bonus de relance
      relanceArmed: {}          // spellId -> décision de bonus de relance, figée pour tout le tour du lanceur
    };
  }

  // À appeler AU DÉBUT du tour de ce lanceur (jamais pour un autre combattant).
  function beginCasterTurn(state) {
    if (!state) return;
    state.turnCount += 1;
    state.castsThisTurn = {};
    state.targetCastsThisTurn = {};
  }

  // Nombre de tours restants avant que le sort redevienne disponible (0 = disponible).
  function cooldownRemaining(state, spell) {
    if (!state || !spell || !isLimited(spell.cooldown)) return 0;
    const readyAt = state.cooldownReadyAt[spell.id];
    if (typeof readyAt !== 'number') return 0;
    return Math.max(0, readyAt - state.turnCount);
  }

  // Dégâts croissants à la relance (règle validée) : un sort à cooldown dont le
  // dernier lancer date exactement de `cooldown` tours du lanceur redevient
  // disponible CE tour ; s'il est lancé ce tour précis, ses dommages de base
  // sont augmentés du bonus prévu dans ses données (relanceBonus, côté appelant).
  //  - Premier lancer du combat : jamais de bonus (aucun cycle précédent).
  //  - Tour de disponibilité manqué : bonus perdu, il faut recommencer un cycle
  //    complet (dernier lancer + cooldown) pour une nouvelle occasion.
  //  - Aucun cumul du bonus avec lui-même : montant fixe et identique à chaque
  //    cycle, déterminé par les données du sort.
  //  - La décision est figée pour tout le tour du lanceur (cache par tour) :
  //    tous les lancers du sort effectués pendant le tour de disponibilité en
  //    bénéficient, sans recalcul après chaque lancer (castPerTurn > 1 inclus).
  //  - Le cooldown utilisé est celui du rang courant ; une modification de ce
  //    cooldown entre deux cycles décalerait le tour de disponibilité exact.
  function relanceBonusReady(state, spell) {
    if (!state || !spell || !isLimited(spell.cooldown)) return false;
    const key = spell.id;
    if (state.relanceArmedTurn[key] === state.turnCount) return state.relanceArmed[key] === true;
    const last = state.lastCastTurn[key];
    const armed = typeof last === 'number' && last < state.turnCount
      && state.turnCount - last === spell.cooldown;
    state.relanceArmedTurn[key] = state.turnCount;
    state.relanceArmed[key] = armed;
    return armed;
  }

  // Nombre de lancers déjà effectués ce tour (0 si le sort est illimité par tour).
  function castsUsedThisTurn(state, spell) {
    if (!state || !spell || !isLimited(spell.castPerTurn)) return 0;
    return state.castsThisTurn[spell.id] || 0;
  }

  // Nombre de lancers déjà effectués ce tour sur chaque cible fournie.
  function targetCastsUsedThisTurn(state, spell, targets) {
    if (!state || !spell || !isLimited(spell.castPerTarget)) return [];
    return (targets || []).map(target => ({
      target,
      used: state.targetCastsThisTurn[spell.id + ':' + fighterKey(target)] || 0
    }));
  }

  // Vérifie si un lancer est autorisé. Ne modifie jamais l'état.
  // options.targets : combattants réellement visés par ce lancer ([] = vérification
  // générique, seuls castPerTurn et cooldown sont évalués).
  function evaluateCast(state, spell, options) {
    const targets = options && Array.isArray(options.targets) ? options.targets : [];
    const result = {
      allowed: true, code: 'OK', reason: '',
      castsUsed: 0, castsLeft: null, cooldownRemaining: 0, blockedTargets: []
    };
    if (!state || !spell) {
      result.allowed = false; result.code = 'INVALID';
      result.reason = 'État de lancer indisponible.';
      return result;
    }
    result.cooldownRemaining = cooldownRemaining(state, spell);
    result.castsUsed = castsUsedThisTurn(state, spell);
    result.castsLeft = isLimited(spell.castPerTurn)
      ? Math.max(0, spell.castPerTurn - result.castsUsed)
      : null;
    // Règle Aifus : les sorts de zone n'ont jamais de limite par cible.
    const isZoneSpell = !!spell.zone;
    if (result.cooldownRemaining > 0) {
      result.allowed = false; result.code = 'COOLDOWN';
      const cd = result.cooldownRemaining;
      result.reason = 'Relance : encore ' + cd + ' tour' + (cd > 1 ? 's' : '') + '.';
      return result;
    }
    if (isLimited(spell.castPerTurn) && result.castsUsed >= spell.castPerTurn) {
      result.allowed = false; result.code = 'CAST_PER_TURN';
      result.reason = 'Limite atteinte : ' + spell.castPerTurn + ' lancer'
        + (spell.castPerTurn > 1 ? 's' : '') + ' par tour.';
      return result;
    }
    if (!isZoneSpell && isLimited(spell.castPerTarget) && targets.length) {
      result.blockedTargets = targetCastsUsedThisTurn(state, spell, targets)
        .filter(info => info.used >= spell.castPerTarget)
        .map(info => info.target);
      if (result.blockedTargets.length) {
        result.allowed = false; result.code = 'CAST_PER_TARGET';
        result.reason = 'Limite par cible atteinte : ' + spell.castPerTarget + ' lancer'
          + (spell.castPerTarget > 1 ? 's' : '') + ' par cible et par tour.';
      }
    }
    return result;
  }

  // Enregistre un lancer effectivement effectué (à appeler après la validation
  // complète du lancer et la consommation des PA).
  function registerCast(state, spell, targets) {
    if (!state || !spell) return;
    const targetsArr = Array.isArray(targets) ? targets : [];
    if (state.turnCount < 1) state.turnCount = 1; // un lancer a nécessairement lieu pendant un tour du lanceur
    // Dégâts croissants à la relance : fige la décision du tour AVANT de déplacer la
    // référence du cycle (lastCastTurn), pour que tous les lancers du même tour
    // partagent la même éligibilité (castPerTurn > 1 inclus).
    relanceBonusReady(state, spell);
    state.castsThisTurn[spell.id] = (state.castsThisTurn[spell.id] || 0) + 1;
    // Référence du cycle pour le bonus de relance : seul le premier lancer du sort
    // pendant ce tour déplace la référence (les lancers suivants du même tour ne
    // raccourcissent pas le cycle en cours).
    if (state.lastCastTurn[spell.id] !== state.turnCount) state.lastCastTurn[spell.id] = state.turnCount;
    // Règle Aifus : pas de comptage par cible pour les sorts de zone.
    if (!spell.zone && isLimited(spell.castPerTarget)) {
      targetsArr.forEach(target => {
        const key = spell.id + ':' + fighterKey(target);
        state.targetCastsThisTurn[key] = (state.targetCastsThisTurn[key] || 0) + 1;
      });
    }
    if (isLimited(spell.cooldown)) {
      // Sémantique validée : lancé au tour T, disponible à nouveau à T + cooldown.
      // Math.max : sécurité défensive (un sort ne devrait jamais être relançable
      // avant la fin de sa relance en cours).
      const candidate = state.turnCount + spell.cooldown;
      const readyAt = state.cooldownReadyAt[spell.id];
      state.cooldownReadyAt[spell.id] = typeof readyAt === 'number' ? Math.max(readyAt, candidate) : candidate;
    }
  }

  return {
    createCastState,
    beginCasterTurn,
    evaluateCast,
    registerCast,
    cooldownRemaining,
    castsUsedThisTurn,
    targetCastsUsedThisTurn,
    relanceBonusReady
  };
});
