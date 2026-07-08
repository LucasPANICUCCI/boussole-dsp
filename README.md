# Boussole du rapport au conflit — DSP Avocats

Application web autonome (Vite + React). Outil réflexif et pédagogique, pensé comme porte d'entrée publique gratuite vers le cabinet.

## Tester en local

Prérequis : Node.js 20 ou supérieur (https://nodejs.org).

```bash
npm install
npm run dev
```

L'application s'ouvre sur http://localhost:5173. Parcourez le questionnaire complet pour vérifier le rendu de la rose.

## Mettre en ligne (Vercel)

1. Créez un dépôt vide sur https://github.com (par ex. `boussole-dsp`).
2. Depuis ce dossier :
   ```bash
   git init
   git add .
   git commit -m "Boussole v7"
   git branch -M main
   git remote add origin https://github.com/VOTRE-COMPTE/boussole-dsp.git
   git push -u origin main
   ```
3. Sur https://vercel.com : **Add New Project** → importez le dépôt GitHub.
   Vercel détecte Vite automatiquement. Cliquez **Deploy**.
4. En ~2 minutes vous obtenez une URL publique en `.vercel.app`.

## Brancher un sous-domaine

Dans **Settings → Domains** du projet Vercel, ajoutez `boussole.dsp-avocats.fr`.
Vercel affiche un enregistrement DNS (type CNAME) à créer chez votre registrar.
Après propagation (quelques minutes à quelques heures), l'app est en ligne sous
votre marque, HTTPS compris.

## Avant la mise en ligne — à ne pas oublier

- **Le bouton « En discuter avec un avocat DSP »** doit pointer quelque part.
  Voir le commentaire `// CTA:` dans `src/BoussoleConflit.jsx`.
- **Pages légales** : `LEGAL/mentions-legales.md` et `LEGAL/confidentialite.md`
  sont des canevas à compléter et à faire valider. Ils ne sont pas encore
  intégrés à l'application (à lier en pied de page une fois validés).
- **Communication de la profession** : le positionnement de l'outil doit être
  vérifié au regard des règles applicables à votre Ordre.

## Structure

```
index.html                    point d'entrée + méta SEO
src/main.jsx                  montage React
src/BoussoleConflit.jsx       le composant (V7 : rose à pétales, familles de posture, spirale du logo)
src/index.css                 reset minimal
LEGAL/                        canevas de pages légales à compléter
```
