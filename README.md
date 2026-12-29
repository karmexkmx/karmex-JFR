# KARMEX, site web

Site statique en français, arabe, anglais et allemand. Aucun serveur, aucune base de données : les demandes de prix s'ouvrent dans WhatsApp ou l'e-mail.

- `content/*.json` : tous les textes, un fichier par langue
- `src/` : style, script et logo
- `build.py` : régénère le site avec `python3 build.py`
- `docs/` : le site publié. Ne pas modifier à la main.

## Mise en ligne (GitHub Pages)

Settings > Pages > Deploy from a branch > `main`, dossier `/docs`.

Polices : Barlow Semi Condensed, Inter et Cairo (SIL Open Font License).
