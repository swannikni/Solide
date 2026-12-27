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

## Points ouverts (à trancher par le gérant)
1. Supplément (boîte en plus) facturé 138 DH même en formule midi + soir (l'ancien calcul donnait 129 DH).
2. Ancien calcul / offre perso : la remise ne s'applique qu'aux collations.
3. Bug `prixDemande` (src/lib/ma-semaine.ts l.97) : quartier inconnu + 10 repas → livraison offerte et total calculé, au lieu de « sur devis ». Visible dans les écrans admin pour les fiches sans quartier (test `it.fails`).
4. `periodeDuMois` (src/lib/paiements.ts) boucle à l'infini si le mois est invalide. Non atteignable aujourd'hui (l'appelant valide le mois) ; correctif préventif conseillé.
