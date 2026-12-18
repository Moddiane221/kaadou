<?php
// À copier sur le serveur dans : <dossier du domaine>/taqwim-private/config.php
// (au même niveau que public_html, jamais dans public_html, jamais dans GitHub).
return [
    'ADMIN_USER'         => 'choisissez-un-identifiant',
    'ADMIN_PASSWORD'     => 'un-mot-de-passe-long-et-unique',   // 8 caractères minimum
    'SESSION_SECRET'     => 'une-longue-chaine-aleatoire-de-40-caracteres-ou-plus',
    'PAYTECH_API_KEY'    => '',
    'PAYTECH_API_SECRET' => '',
    'PAYTECH_ENV'        => 'prod',                              // 'test' pour essayer sans vrai paiement
    'CONTACT_EMAIL'      => '',                                  // adresse qui reçoit les messages du formulaire de contact
    'GEO_LOOKUP'         => false,                               // true : détermine le pays par l'IP si l'hébergeur ne le fournit pas
];
