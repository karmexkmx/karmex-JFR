# KARMEX, site web

Site statique en français, arabe, anglais et allemand. Aucun serveur, aucune base de données : les demandes de prix s'ouvrent dans WhatsApp ou l'e-mail.

- `content/*.json` : tous les textes, un fichier par langue
- `src/` : style, script et logo
- `src/label.js` : l'étiquette animée de la première page (aucune bibliothèque)
- `build.py` : régénère le site : `python3 build.py`
- `docs/` : le site publié. Ne pas modifier à la main.

## Trois versions

- `main` : version classique, dessins animés
- `showroom-3d` : version 3D
- `etiquette` : une étiquette KMX qui s'assemble toute seule (cette branche)

Elles restent séparées. Pour passer de l'une à l'autre : Settings > Pages, choisir la branche, dossier `/docs`, Save. L'adresse du site ne change pas.

## L'étiquette

Le QR code ouvre la discussion WhatsApp de KARMEX et les codes-barres contiennent la référence affichée. Si le numéro WhatsApp change, `build.py` s'arrête et indique comment refaire le QR code.

## Mise en ligne (GitHub Pages)

Settings > Pages > Deploy from a branch > la branche choisie, dossier `/docs`.

L'adresse du site contient le nom du projet GitHub. Si le projet change de nom, corriger `BASE` dans `build.py`, puis relancer `python3 build.py` : sinon l'image de partage ne s'affiche plus sur WhatsApp.

Polices : Barlow Semi Condensed, Inter et Cairo (SIL Open Font License).
