# Ma séance

Un petit site perso pour organiser et suivre ses séances de sport, écrit en HTML, CSS et JavaScript, sans aucune dépendance.

## Fonctionnalités

- **Accueil** : la séance du jour, la semaine en cours (prévu, fait, manqué, repos), les chiffres du mois et l'historique des séances validées.
- **Planning** : les 7 jours de la semaine, avec pour chaque jour des exercices (séries, répétitions, charge, temps de repos). On peut partir de modèles (Push, Pull, Legs, Full body, Cardio, Mobilité, HIIT 15 min), remplir toute la semaine avec un programme type, copier un jour vers un autre ou marquer un jour de repos.
- **Séance** : on lance la séance du jour, on coche chaque série et un minuteur de repos démarre automatiquement (avec un bip à la fin). On valide la séance à la fin pour l'enregistrer dans l'historique.

## Lancer le site

Pas d'installation : ouvre `index.html` dans ton navigateur.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `index.html` | La structure des pages (accueil, planning, séance) |
| `style.css` | Le design : couleurs, mise en page, version mobile |
| `app.js` | Le fonctionnement : planning, séance en cours, historique, sauvegarde |

## Où sont gardées les données

- Si tu ouvres le fichier en local ou via un hébergement classique, les données sont gardées dans le navigateur (`localStorage`). Elles restent sur cet appareil et dans ce navigateur.
- Sur Claude (artifact), les données sont aussi enregistrées sur ton compte, ce qui permet de les retrouver sur tous tes appareils.
