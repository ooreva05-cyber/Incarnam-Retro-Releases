// Données des monstres d'Aifus : familles, espèces et références Dofus Retro.
// Ce fichier est chargé avant js/game.js et ne contient aucune logique de jeu.
//
// Organisation (B1 — familles de monstres) :
//  - `mobsData.families` : les familles officielles, chacune avec ses espèces.
//    Les champs de gameplay de chaque espèce (name, icon, level, hp, pa, pm, dmg,
//    xp, kamasMin/kamasMax, init, tacle, fuite, biomes, rare, aggro) sont identiques
//    à ceux de l'ancien littéral MOB_TYPES de js/game.js : aucun changement d'équilibrage.
//  - kamasMin/kamasMax (R2 — refonte des kamas) : fourchette de kamas de
//    l'espèce au niveau 1, données de conception Aifus (Xixou n'expose pas les
//    kamas). Règle uniforme : ± 25 % autour de l'ancienne valeur fixe
//    (kamasMin = arrondi(valeur x 0,75), kamasMax = arrondi(valeur x 1,25)).
//    La progression par niveau et le multiplicateur de groupe sont appliqués
//    côté moteur (js/game.js).
//  - `retroRef` : données de référence Dofus Retro relevées sur l'encyclopédie
//    Xixou (https://xixou.io/encyclopedie/monstres/, Dofus Retro 1.49/1.50).
//    Elles décrivent la SOURCE (palier 1 du monstre, premier palier jouable
//    exclu) et serviront de base à la mise à l'échelle par niveau (B2).
//    Elles ne sont PAS utilisées par le moteur en l'état.
//  - `AifusMobs.MOB_TYPES` : dictionnaire plat dérivé (une entrée par espèce,
//    clé inchangée + champ `family`), consommé tel quel par js/game.js. Tous les
//    systèmes existants (MOB_DROPS, MOB_GROUP_CONFIG, quêtes, affichages)
//    continuent donc de fonctionner sans modification.
//
// B2a (progression par palier + données Xixou) : les 22 espèces possèdent des
// retroRef complètes. Règles B2a validées :
//  - retroRef = palier 1 de la fiche (données brutes Ankama, souvent "non utilisées
//    en jeu") ; hp = PV de base au niveau retroRef.refLevel, ancre de la courbe de
//    PV par niveau effectif (calcul côté moteur : computeMobHp dans js/game.js).
//  - hp5 (optionnel) = PV du palier 5 quand la fiche expose la fourchette
//    " PV : X à Y " (7 espèces) ; sert à caler la courbe de PV.
//  - res : uniquement Terre/Feu/Eau/Air. AUCUNE résistance Neutre (règle Aifus),
//    y compris pour les fiches qui en affichent une (composante non conservée).
//  - Volonté monstre = la plus haute des esquives PA/PM (Esq PA / Esq PM) de la fiche Xixou (décision validée).
//  - PA/PM/Init/XP : fixes, aucune progression visible dans les sources.
//  - `notes` documente explicitement les données non récupérables (progression de
//    résistances inconnue, méta PV absente) : jamais de donnée inventée.
//  - Le Piou Turquoise est remplacé par le Piou Vert (décision utilisateur) ;
//    migration des sauvegardes gérée côté moteur (js/game.js).
// Sources : xixou.io (fiches palier 1, FAQ) ; dofusretrotools.com (fiches
// /bestiaire/<idAnkama>-<slug>, rendues côté serveur) ; retroverse.xixou.io.

    const mobsData = {
      families: [
        {
          id: 'tofus', name: 'Tofus', icon: '🐦', race: 'Tofus',
          desc: 'Oiseaux gonflés et bagarreurs, premiers adversaires des aventuriers d\'Incarnam.',
          species: {
            tofu: { name: 'Petit Tofu', icon: '🐦', level: 1, hp: 30, pa: 4, pm: 8, dmg: 6, xp: 35, kamasMin: 9, kamasMax: 15, init: 90, tacle: 0, fuite: 25, biomes: ['champs'],
              retroRef: { levelMin: 2, levelMax: 6, paliers: 5, refLevel: 2, hp: 8, pa: 4, pm: 8, init: 100, xp: 101, res: { Terre: 0, Feu: 0, Eau: 0, Air: 0 }, esqPa: 0, esqPm: 0, hp5: null, notes: 'Meta PV absente sur la fiche Xixou (paliers 1 a 5).', sorts: ['Béco du Tofu'], source: 'https://xixou.io/encyclopedie/monstres/tofu/' } }
          }
        },
        {
          id: 'pious', name: 'Pious', icon: '🐦', race: null,
          desc: 'Poulettes explosives aux plumes colorées, une teinte par élément.',
          species: {
            piou_rouge:     { name: 'Piou Rouge',     icon: '🐦', level: 1, hp: 20, pa: 2, pm: 3, dmg: 4, xp: 25, kamasMin: 6, kamasMax: 10, init: 100, tacle: 0, fuite: 35, biomes: ['champs', 'prairie', 'lac'], retroRef: { levelMin: 1, levelMax: 5, paliers: 5, refLevel: 1, hp: 10, pa: 2, pm: 3, init: 0, xp: 50, res: { Terre: -5, Feu: 50, Eau: -5, Air: -5 }, esqPa: 1, esqPm: 1, sorts: ['Picore'], hp5: null, notes: 'FAQ Xixou : faible N/T/E/A -5 a -1 (+1 %/palier) ; composante Neutre (-5) non conservee (regle Aifus). Meta PV absente.', source: 'https://xixou.io/encyclopedie/monstres/piou-rouge/' } },
            piou_bleu:      { name: 'Piou Bleu',      icon: '🐦', level: 1, hp: 20, pa: 2, pm: 3, dmg: 4, xp: 25, kamasMin: 6, kamasMax: 10, init: 100, tacle: 0, fuite: 35, biomes: ['champs', 'prairie', 'lac'], retroRef: { levelMin: 1, levelMax: 5, paliers: 5, refLevel: 1, hp: 10, pa: 2, pm: 3, init: 0, xp: 50, res: { Terre: 0, Feu: 0, Eau: 25, Air: 0 }, esqPa: 0, esqPm: 0, sorts: ['Picore'], hp5: null, notes: 'Progression des resistances inconnue (aucune resistance negative sur la fiche). Meta PV absente.', source: 'https://xixou.io/encyclopedie/monstres/piou-bleu/' } },
            piou_vert: { name: 'Piou Vert', icon: '🐦', level: 1, hp: 20, pa: 2, pm: 3, dmg: 4, xp: 25, kamasMin: 6, kamasMax: 10, init: 100, tacle: 0, fuite: 35, biomes: ['champs', 'prairie', 'lac'],
              retroRef: { levelMin: 1, levelMax: 5, paliers: 5, refLevel: 1, hp: 10, pa: 2, pm: 3, init: 0, xp: 50, res: { Terre: 25, Feu: 0, Eau: 0, Air: 0 }, esqPa: 0, esqPm: 0, sorts: ['Picore'], hp5: null, notes: 'Fiche palier 1 (grade en jeu) via dofusretrotools.com (id Ankama 490) ; plage de niveaux 1 a 5 selon retroverse.xixou.io. Composante Neutre (+25) non conservee (regle Aifus). Meta PV absente. Remplace le Piou Turquoise (decision utilisateur).', source: 'https://dofusretrotools.com/bestiaire/490-piou-vert' } },
            piou_rose:      { name: 'Piou Rose',      icon: '🐦', level: 1, hp: 20, pa: 2, pm: 4, dmg: 4, xp: 25, kamasMin: 6, kamasMax: 10, init: 100, tacle: 0, fuite: 35, biomes: ['champs', 'prairie', 'lac'], retroRef: { levelMin: 2, levelMax: 6, paliers: 5, refLevel: 2, hp: 10, pa: 2, pm: 4, init: 0, xp: 75, res: { Terre: 0, Feu: 25, Eau: 0, Air: 25 }, esqPa: 0, esqPm: 0, sorts: ['Picore'], hp5: null, notes: 'Progression des resistances inconnue (aucune resistance negative sur la fiche). Meta PV absente.', source: 'https://xixou.io/encyclopedie/monstres/piou-rose/' } },
            piou_jaune:     { name: 'Piou Jaune',     icon: '🐦', level: 1, hp: 20, pa: 2, pm: 3, dmg: 4, xp: 25, kamasMin: 6, kamasMax: 10, init: 100, tacle: 0, fuite: 35, biomes: ['champs', 'prairie', 'lac'], retroRef: { levelMin: 1, levelMax: 5, paliers: 5, refLevel: 1, hp: 10, pa: 2, pm: 3, init: 0, xp: 50, res: { Terre: 0, Feu: 0, Eau: 25, Air: 25 }, esqPa: 0, esqPm: 0, sorts: ['Picore'], hp5: null, notes: 'Progression des resistances inconnue (aucune resistance negative sur la fiche). Meta PV absente.', source: 'https://xixou.io/encyclopedie/monstres/piou-jaune/' } }
          }
        },
        {
          id: 'bouftous', name: 'Bouftous', icon: '🐑', race: 'Bouftous',
          desc: 'Moutons laineux des plaines d\'Amakna, du jeune boufton au chef de guerre.',
          species: {
            bouftou:  { name: 'Petit Bouftou', icon: '🐑', level: 2, hp: 52, pa: 5, pm: 3, dmg: 9, xp: 78, kamasMin: 23, kamasMax: 38, init: 45, tacle: 12, fuite: 10, biomes: ['prairie'],
              retroRef: { levelMin: 3, levelMax: 15, paliers: 5, refLevel: 3, hp: 60, pa: 5, pm: 3, init: 35, xp: 303, res: { Terre: 0, Feu: 0, Eau: 0, Air: 0 }, esqPa: 15, esqPm: 20, hp5: null, notes: 'Meta PV absente sur la fiche Xixou (paliers 1 a 5).', sorts: ['Morsure du Bouftou'], source: 'https://xixou.io/encyclopedie/monstres/bouftou/' } },
            boufton_blanc: { name: 'Jeune Boufton Blanc', icon: '🐑', level: 3, hp: 46, pa: 5, pm: 4, dmg: 8, xp: 70, kamasMin: 20, kamasMax: 33, init: 45, tacle: 8, fuite: 12, biomes: ['prairie'], retroRef: { levelMin: 1, levelMax: 3, paliers: 5, refLevel: 1, hp: 15, pa: 5, pm: 4, init: 15, xp: 100, res: { Terre: 1, Feu: -5, Eau: -5, Air: 1 }, esqPa: 5, esqPm: 5, sorts: ['Bavouille', 'Mordillement'], hp5: 27, notes: 'FAQ Xixou : faible F/E -5 a -1 (+1 %/palier). Meta PV 15 a 27 (paliers 1 a 5) : hp5 = 27.', source: 'https://xixou.io/encyclopedie/monstres/boufton-blanc/' } },
            boufton_noir:  { name: 'Jeune Boufton Noir',  icon: '🐑', level: 3, hp: 50, pa: 5, pm: 3, dmg: 9, xp: 75, kamasMin: 21, kamasMax: 35, init: 48, tacle: 8, fuite: 12, biomes: ['prairie'], retroRef: { levelMin: 1, levelMax: 3, paliers: 5, refLevel: 1, hp: 15, pa: 5, pm: 3, init: 15, xp: 100, res: { Terre: -10, Feu: -8, Eau: -8, Air: 2 }, esqPa: 4, esqPm: 10, sorts: ['Crachouille', 'Mordillement'], hp5: 27, notes: 'FAQ Xixou : P1 T -10 ; P2-P5 F/E -9, -10, -11, -12. Meta PV 15 a 27 (paliers 1 a 5) : hp5 = 27.', source: 'https://xixou.io/encyclopedie/monstres/boufton-noir/' } },
            chef_guerre_bouftou: { name: 'Jeune Chef De Guerre Bouftou', icon: '🐏', level: 6, hp: 95, pa: 6, pm: 4, dmg: 14, xp: 220, kamasMin: 68, kamasMax: 113, init: 60, tacle: 25, fuite: 5, rare: true, aggro: true, biomes: ['prairie'], retroRef: { levelMin: 15, levelMax: 23, paliers: 5, refLevel: 15, hp: 150, pa: 6, pm: 4, init: 125, xp: 1815, res: { Terre: 2, Feu: -10, Eau: -10, Air: 2 }, esqPa: 32, esqPm: 32, sorts: ['Fureur du Bouftou', 'Morsure du Bouftou'], hp5: null, notes: 'FAQ Xixou : faible F/E -10 a -2 (+2 %/palier). Meta PV absente.', source: 'https://xixou.io/encyclopedie/monstres/chef-de-guerre-bouftou/' } }
          }
        },
        {
          id: 'larves', name: 'Larves', icon: '🐛', race: 'Monstres des Champs',
          desc: 'Larves visqueuses de trois couleurs, faibles au Feu.',
          species: {
            larve:        { name: 'Larve Immature Verte',  icon: '🐛', level: 2, hp: 42, pa: 5, pm: 3, dmg: 8, xp: 60, kamasMin: 17, kamasMax: 28, init: 40, tacle: 15, fuite: 0, biomes: ['foret'],
              retroRef: { levelMin: 6, levelMax: 10, paliers: 5, refLevel: 6, hp: 20, pa: 5, pm: 3, init: 50, xp: 600, res: { Terre: 5, Feu: -10, Eau: 6, Air: 10 }, esqPa: 5, esqPm: 4, hp5: null, notes: 'Meta PV absente sur la fiche Xixou (paliers 1 a 5).', sorts: ['Retour de flamme', 'Frappe', 'Larvement'], source: 'https://xixou.io/encyclopedie/monstres/larve-verte/' } },
            larve_bleue:  { name: 'Larve Immature Bleue',  icon: '🐛', level: 3, hp: 42, pa: 4, pm: 2, dmg: 8, xp: 65, kamasMin: 18, kamasMax: 30, init: 40, tacle: 15, fuite: 0, biomes: ['foret'], retroRef: { levelMin: 2, levelMax: 6, paliers: 5, refLevel: 2, hp: 10, pa: 4, pm: 2, init: 10, xp: 200, res: { Terre: 5, Feu: 5, Eau: -9, Air: -9 }, esqPa: 5, esqPm: 3, sorts: ['Frappe', 'Larvement'], hp5: null, notes: 'FAQ Xixou : faible E/A -9 a -5 (+1 %/palier) ; composante Neutre (+1) non conservee. Meta PV absente.', source: 'https://xixou.io/encyclopedie/monstres/larve-bleue/' } },
            larve_orange: { name: 'Larve Immature Orange', icon: '🐛', level: 4, hp: 48, pa: 5, pm: 3, dmg: 9, xp: 72, kamasMin: 21, kamasMax: 35, init: 40, tacle: 15, fuite: 0, biomes: ['foret'], retroRef: { levelMin: 8, levelMax: 12, paliers: 5, refLevel: 8, hp: 40, pa: 5, pm: 3, init: 90, xp: 800, res: { Terre: -9, Feu: -9, Eau: 10, Air: 1 }, esqPa: 10, esqPm: 10, sorts: ['Carapace', 'Retour de flamme', 'Larvement', 'Frappe'], hp5: null, notes: 'FAQ Xixou : faible T/F -9 a -5 (+1 %/palier) ; composante Neutre (+5) non conservee. Meta PV absente.', source: 'https://xixou.io/encyclopedie/monstres/larve-orange/' } }
          }
        },
        {
          id: 'araknes', name: 'Araknes', icon: '🕷️', race: 'Arakne',
          desc: 'Araignées tisseuses des forêts, agiles mais fragiles.',
          species: {
            arakne: { name: 'Arakne Immature', icon: '🕷️', level: 3, hp: 36, pa: 4, pm: 6, dmg: 7, xp: 48, kamasMin: 14, kamasMax: 23, init: 60, tacle: 8, fuite: 18, biomes: ['foret'],
              retroRef: { levelMin: 1, levelMax: 3, paliers: 5, refLevel: 1, hp: 10, pa: 4, pm: 6, init: 0, xp: 55, res: { Terre: 1, Feu: 1, Eau: -5, Air: 2 }, esqPa: 2, esqPm: 2, hp5: null, notes: 'Meta PV absente sur la fiche Xixou (paliers 1 a 5).', sorts: ['Frappe'], source: 'https://xixou.io/encyclopedie/monstres/arakne/' } }
          }
        },
        {
          id: 'chafers', name: 'Chafers', icon: '💀', race: 'Chafers',
          desc: 'Squelettes aguerris des cimetières, vulnérables au Terre.',
          species: {
            chafer: { name: 'Chafer', icon: '💀', level: 8, hp: 88, pa: 5, pm: 4, dmg: 11, xp: 130, kamasMin: 36, kamasMax: 60, init: 50, tacle: 22, fuite: 8, aggro: true, biomes: ['cimetiere'],
              retroRef: { levelMin: 32, levelMax: 40, paliers: 5, refLevel: 32, hp: 200, pa: 5, pm: 4, init: 110, xp: 4800, res: { Terre: -10, Feu: 10, Eau: 0, Air: 5 }, esqPa: 5, esqPm: 5, hp5: null, notes: 'Meta PV absente sur la fiche Xixou (paliers 1 a 5).', sorts: ['Coup du Chafer'], source: 'https://xixou.io/encyclopedie/monstres/chafer/' } }
          }
        },
        {
          id: 'plantes', name: 'Plantes sauvages', icon: '🌹', race: null,
          desc: 'Fleurs et végétaux animés des champs : roses, tournesols et pissenlits.',
          species: {
            rose_demoniaque: { name: 'Rose Démoniaque Fragile', icon: '🌹', level: 2, hp: 34, pa: 4, pm: 3, dmg: 7, xp: 45, kamasMin: 12, kamasMax: 20, init: 55, tacle: 0, fuite: 15, biomes: ['champs'], retroRef: { levelMin: 4, levelMax: 8, paliers: 5, refLevel: 4, hp: 20, pa: 4, pm: 3, init: 10, xp: 401, res: { Terre: 0, Feu: 0, Eau: 0, Air: 0 }, esqPa: 4, esqPm: 4, sorts: ['Effleurement', 'Empoisonnement'], hp5: 60, notes: 'FAQ Xixou : resistances identiques dans les 5 elements (0 %), aucune progression. Meta PV 20 a 60 (paliers 1 a 5) : hp5 = 60.', source: 'https://xixou.io/encyclopedie/monstres/rose-demoniaque/' } },
            tournesol: { name: 'Petit Tournesol Sauvage', icon: '🌻', level: 3, hp: 40, pa: 6, pm: 4, dmg: 8, xp: 55, kamasMin: 15, kamasMax: 25, init: 35, tacle: 5, fuite: 0, biomes: ['champs'], retroRef: { levelMin: 8, levelMax: 15, paliers: 5, refLevel: 8, hp: 80, pa: 6, pm: 4, init: 25, xp: 841, res: { Terre: 2, Feu: -10, Eau: 3, Air: -15 }, esqPa: 2, esqPm: 2, sorts: ['Poison Paralysant', 'Ronce'], hp5: 140, notes: 'FAQ Xixou : faible Air -15 a -3 (+3 %/palier). Meta PV 80 a 140 (paliers 1 a 5) : hp5 = 140.', source: 'https://xixou.io/encyclopedie/monstres/tournesol-sauvage/' } },
            pissenlit: { name: 'Pissenlit Diabolique Apeuré', icon: '🌼', level: 3, hp: 32, pa: 6, pm: 4, dmg: 6, xp: 50, kamasMin: 14, kamasMax: 23, init: 70, tacle: 0, fuite: 30, biomes: ['champs'], retroRef: { levelMin: 2, levelMax: 9, paliers: 5, refLevel: 2, hp: 25, pa: 6, pm: 4, init: 20, xp: 198, res: { Terre: 5, Feu: -25, Eau: -10, Air: 2 }, esqPa: 5, esqPm: 5, sorts: ['Effleurement', 'Herbe Folle'], hp5: 55, notes: 'FAQ Xixou : faible N/F -25 a -5 (+5 %/palier) ; composante Neutre (-25) non conservee. Meta PV 25 a 55 (paliers 1 a 5) : hp5 = 55.', source: 'https://xixou.io/encyclopedie/monstres/pissenlit-diabolique/' } }
          }
        },
        {
          id: 'champignons', name: 'Champignons', icon: '🍄', race: null,
          desc: 'Champ Champs fongiques, rarement seuls et volontiers agressifs.',
          species: {
            champ_champ: { name: 'Champ Champ Vulnérable', icon: '🍄', level: 5, hp: 60, pa: 6, pm: 3, dmg: 10, xp: 110, kamasMin: 34, kamasMax: 56, init: 30, tacle: 10, fuite: 0, biomes: ['champs'], retroRef: { levelMin: 3, levelMax: 7, paliers: 5, refLevel: 3, hp: 30, pa: 6, pm: 3, init: 10, xp: 120, res: { Terre: 0, Feu: 0, Eau: 0, Air: 0 }, esqPa: 1, esqPm: 1, sorts: ['Poison Paralysant', 'Empoisonnement', 'Frappe'], hp5: 60, notes: 'FAQ Xixou : resistances identiques (0 %), pas de progression. Meta PV 30 a 60 (paliers 1 a 5) : hp5 = 60.', source: 'https://xixou.io/encyclopedie/monstres/champ-champ/' } }
          }
        },
        {
          id: 'moskitos', name: 'Moskitos', icon: '🦰', race: null,
          desc: 'Moustiques géants des sous-bois, vifs mais peu résistants.',
          species: {
            moskito: { name: 'Moskito Fragile', icon: '🦰', level: 3, hp: 30, pa: 4, pm: 7, dmg: 6, xp: 50, kamasMin: 11, kamasMax: 19, init: 75, tacle: 0, fuite: 20, biomes: ['foret'], retroRef: { levelMin: 1, levelMax: 2, paliers: 5, refLevel: 1, hp: 10, pa: 4, pm: 7, init: 0, xp: 85, res: { Terre: 10, Feu: 0, Eau: 0, Air: -10 }, esqPa: 0, esqPm: 5, sorts: ['Piqure'], hp5: null, notes: 'FAQ Xixou : point faible Air -10 % sans progression par palier affichee (inconnue) ; composante Neutre (+10) non conservee. Meta PV absente.', source: 'https://xixou.io/encyclopedie/monstres/moskito/' } }
          }
        },
        {
          id: 'sangliers', name: 'Sangliers', icon: '🐗', race: null,
          desc: 'Sangliers jeunes mais robustes, qui chargent sans reculer.',
          species: {
            sanglier: { name: 'Jeune Sanglier', icon: '🐗', level: 5, hp: 55, pa: 5, pm: 4, dmg: 11, xp: 85, kamasMin: 24, kamasMax: 40, init: 40, tacle: 18, fuite: 0, biomes: ['foret'], retroRef: { levelMin: 10, levelMax: 18, paliers: 5, refLevel: 10, hp: 120, pa: 5, pm: 4, init: 190, xp: 1201, res: { Terre: 5, Feu: 0, Eau: -5, Air: 5 }, esqPa: 25, esqPm: 25, sorts: ['Embrochement'], hp5: 200, notes: 'FAQ Xixou : point faible Eau -5 % sans progression par palier affichee (inconnue). Meta PV 120 a 200 (paliers 1 a 5) : hp5 = 200.', source: 'https://xixou.io/encyclopedie/monstres/sanglier/' } }
          }
        },
        {
          id: 'crabes', name: 'Crabes', icon: '🦀', race: null,
          desc: 'Crustacés cuirassés des rives du lac, difficiles à déloger.',
          species: {
            crabe: { name: 'Crabe Imprudent', icon: '🦀', level: 4, hp: 58, pa: 5, pm: 4, dmg: 10, xp: 90, kamasMin: 26, kamasMax: 43, init: 35, tacle: 20, fuite: 0, biomes: ['lac'], retroRef: { levelMin: 2, levelMax: 6, paliers: 5, refLevel: 2, hp: 30, pa: 5, pm: 4, init: 62, xp: 202, res: { Terre: 0, Feu: 0, Eau: 0, Air: 0 }, esqPa: 10, esqPm: 2, sorts: ['Pince'], hp5: null, notes: 'FAQ Xixou : resistances identiques (0 %), aucun element a privilegier. Meta PV absente.', source: 'https://xixou.io/encyclopedie/monstres/crabe/' } }
          }
        }
      ]
    };

    // Dérivation du dictionnaire plat MOB_TYPES (compatibilité totale avec
    // l'ancien littéral de js/game.js) + index des familles.
    const AifusMobs = (function () {
      const MOB_FAMILIES = {};
      const MOB_TYPES = {};
      mobsData.families.forEach(f => {
        if (MOB_FAMILIES[f.id]) throw new Error('Famille monstre dupliquée : ' + f.id);
        MOB_FAMILIES[f.id] = f;
        Object.keys(f.species).forEach(key => {
          if (MOB_TYPES[key]) throw new Error('Espèce monstre dupliquée : ' + key);
          MOB_TYPES[key] = Object.assign({ family: f.id }, f.species[key]);
        });
      });
      return {
        MOB_FAMILIES,
        MOB_TYPES,
        getFamilyOf(type) { return MOB_TYPES[type] ? MOB_FAMILIES[MOB_TYPES[type].family] : null; }
      };
    })();
