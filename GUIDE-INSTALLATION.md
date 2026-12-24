# PS PRINTING — Vrai site avec données

## Ce qui est stocké dans Google Sheets
- `Visits` : date/heure, page, source, UTM, appareil, navigateur, système, langue, écran, fuseau horaire
- `Leads` : clics sur Commander WhatsApp, produit, taille, prix
- `Likes` : likes par produit
- `Comments` : commentaires en attente / approuvés / refusés
- `Sales` : ventes confirmées à remplir après paiement/commande confirmée

Google Analytics 4 donne en plus : nombre de visiteurs, heures, plateforme/source (Instagram, TikTok, Google...), appareil et ville approximative.

## 1. Google Sheets + Apps Script
1. Créez un Google Sheet privé nommé `PS Printing - Données`.
2. Menu **Extensions > Apps Script**.
3. Collez le contenu de `google-apps-script.gs`.
4. Dans `setup()`, remplacez `CHANGEZ-CETTE-CLE-ADMIN` par une clé longue et secrète.
5. Exécutez `setup()` et autorisez.
6. **Déployer > Nouveau déploiement > Application Web**.
7. Exécuter en tant que : **Moi**. Accès : **Tout le monde**.
8. Copiez l'URL qui finit par `/exec`.
9. Dans `index.html`, remplissez `CONFIG.apiUrl` avec cette URL.

Important : ne partagez jamais la clé admin et ne la mettez pas dans GitHub. Elle se tape uniquement dans `admin.html`.

## 2. Google Analytics 4
1. Créez une propriété GA4 pour `ps-printing.github.io`.
2. Copiez l'ID de mesure `G-XXXXXXXXXX`.
3. Dans `index.html`, remplissez `CONFIG.ga4Id`.
4. Le site demande le consentement avant de charger GA4.

Pour savoir si les visiteurs viennent d'Instagram/TikTok/WhatsApp, utilisez des liens avec UTM, par exemple :
`https://ps-printing.github.io/?utm_source=instagram&utm_medium=social&utm_campaign=nouvelle-collection`

## 3. GitHub Pages
Envoyez dans le dépôt GitHub :
- `index.html`
- `admin.html`
- dossier `images/`

Ne publiez pas la clé admin. Le fichier `google-apps-script.gs` peut rester dans le dépôt comme sauvegarde du code, il ne contient pas la vraie clé si vous la changez seulement dans Apps Script.

## 4. Admin
Ouvrez `https://ps-printing.github.io/admin.html`, collez l'URL Apps Script et tapez votre clé admin.
Vous verrez visites, visites du jour, clics commande, likes, commentaires à modérer, ventes confirmées, heures, appareils et sources.

## Vérité importante sur les ventes
Un clic WhatsApp n'est pas une vente. Le site l'enregistre comme `Lead`.
Quand une commande est réellement payée/confirmée, ajoutez-la dans l'onglet `Sales` du Google Sheet avec le statut `confirmée` ou `payée`. L'admin calculera le total.
Pour automatiser les vraies ventes, il faudra ajouter un paiement en ligne (Stripe/PayPal) plus tard.
