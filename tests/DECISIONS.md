# Tests & règles métier — décisions (27/12/2026)

Lancer : `npm test` (Vitest). Tests dans `tests/lib/*.test.ts`, fuseau forcé en UTC (serveur simulé).
Ne jamais dépendre de l'horloge réelle : passer des instants explicites.

## Règles vérifiées par les tests
- Tarifs : 690 DH (1 repas/jour) / 1 290 DH (2 repas/jour) par semaine.
- Depuis le 02/11/2026 : prix = round((jours1 × 690 + jours2 × 1 290) / 5).
- Livraison offerte à partir de 10 repas dans la semaine (jours1 + 2 × jours2 ≥ 10).
- Zones : retrait 0, 10, 15 ou 20 DH par jour livré ; « Autre quartier » = sur devis.
- Collations : 65 DH avec un repas le même jour, 75 DH seule.
- Un jour reste modifiable jusqu'à la veille 22 h (heure du Maroc) ; la semaine suivante s'ouvre le vendredi à 15 h.
- Fermeture annuelle du 24/12/2026 au 03/01/2027 incluse ; reprise le lundi 04/01/2027.
- Remise ramenée entre 0 et 100 %.
- Fuseau : selon tzdata de Node 22, le Maroc est à UTC+0 depuis le 20/09/2026. Les heures limites exactes sont testées en juin 2026.

## Décisions du gérant (27/12/2026), appliquées
1. Boîte en plus au prix d'un repas de la formule : 138 DH (1 repas/jour), 129 DH (midi + soir).
2. Offre perso : la remise porte sur le total (offre + suppléments + collations), pas sur la livraison. Les anciennes semaines au forfait (avant le 02/11/2026, sans offre) restent inchangées.
3. Quartier inconnu : toujours « sur devis », même à 10 repas (src/lib/ma-semaine.ts).
4. `periodeDuMois` lève une erreur si le mois n'est pas au format AAAA-MM (fini la boucle infinie).

Note : la page Paiements recalcule les montants automatiques (non modifiés à la main) de la semaine affichée. Ouvrir une semaine concernée met donc à jour ses montants avec ces règles.
