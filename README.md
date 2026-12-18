# Taqwim — www.kaadou.com

Site islamique (calendrier, horaires de prière, guides, histoires, outils). Hébergement : **Hostinger** (PHP), déploiement depuis **GitHub**.

## Structure
- Pages statiques (HTML) à la racine et dans `guides/`, `histoires/`, `outils/`, etc.
- `api/index.php` : tout le dynamique (connexion admin, publicités, textes modifiables, dons PayTech, formulaire de contact, pays du visiteur, `ads.txt`).
- `.htaccess` : redirection https + www, routes `/api/*` et `/ads.txt`, blocage des fichiers sensibles.
- `taqwim-config.example.php` : **modèle** du fichier de secrets (à copier sur le serveur, jamais dans GitHub).

## Déploiement sur Hostinger (Git)
1. hPanel → **Sites web** → kaadou.com → **Avancé → Git**. Dépôt : l'adresse du dépôt GitHub, branche `main`, dossier d'installation : laisser vide (= `public_html`). Si le dépôt est privé : ajoutez la clé de déploiement (Deploy key) affichée par Hostinger dans GitHub → Settings → Deploy keys.
2. Activez le **déploiement automatique** (webhook) pour que chaque `git push` mette le site à jour.
3. **Secrets** : dans le Gestionnaire de fichiers, créez le dossier `taqwim-private` **à côté** de `public_html` (pas dedans), puis le fichier `taqwim-private/config.php` d'après `taqwim-config.example.php`. Renseignez ADMIN_USER, ADMIN_PASSWORD (8+ caractères), SESSION_SECRET (longue chaîne aléatoire), les clés PayTech et CONTACT_EMAIL.
4. SSL : hPanel → Sécurité → SSL, activez « Forcer HTTPS ». Le domaine doit pointer vers l'hébergement.
5. PayTech : adresses à déclarer — IPN `https://www.kaadou.com/api/paytech/webhook`, succès `https://www.kaadou.com/api/paytech/success`, annulation `https://www.kaadou.com/api/paytech/cancel`.
6. Vérifiez : `https://www.kaadou.com/admin/` (connexion), `https://www.kaadou.com/ads.txt`, `https://www.kaadou.com/api/geo`.

Les données (réglages pub, textes modifiés, dons, messages) sont dans `taqwim-private/data/` : **sauvegardez ce dossier** de temps en temps. Les mises à jour Git ne l'écrasent pas.

## Sécurité
Aucun secret dans ce dépôt. Les clés PayTech, le mot de passe admin et le secret de session se trouvent uniquement dans `taqwim-private/config.php`.
