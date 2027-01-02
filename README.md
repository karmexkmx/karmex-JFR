# KARMEX, site web

Site statique en français, arabe, anglais et allemand. Aucun serveur, aucune base de données : les demandes de prix s'ouvrent dans WhatsApp ou l'e-mail.

- `content/*.json` : tous les textes, un fichier par langue
- `src/` : style, script, logo et images des pièces
- `art/render.py` : dessine les pièces (roulement, joint SPI, poulies, filtre) à partir de leurs formes. Ce ne sont pas des photos du stock.
- `build.py` : régénère le site avec `python3 build.py`
- `docs/` : le site publié. Ne pas modifier à la main.

## Quatre versions

- `main` : version classique, dessins animés
- `showroom-3d` : version 3D
- `bnt` : version grossiste, sobre et rapide : fiche KARMEX, marques, familles, commande
- `zero` : « 100 % original » : les zéros sont des pièces, dans 100 % comme dans chaque référence (cette branche)

Elles restent séparées. Pour passer de l'une à l'autre : Settings > Pages, choisir la branche, dossier `/docs`, Save. L'adresse du site ne change pas.

## Mise en ligne (GitHub Pages)

Settings > Pages > Deploy from a branch > la branche choisie, dossier `/docs`.

L'adresse du site contient le nom du projet GitHub. Si le projet change de nom, corriger `BASE` dans `build.py`, puis relancer `python3 build.py` : sinon l'image de partage ne s'affiche plus sur WhatsApp.

Polices : Barlow Semi Condensed, Inter et Cairo (SIL Open Font License).
