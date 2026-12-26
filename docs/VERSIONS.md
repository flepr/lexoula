# Λεξούλα — historique des versions

Numéro affiché dans Réglages › À propos, lu dans `package.json`. Même logique que MuscleMap :
**majeure** (x.0.0), **mineure** (1.x.0 : nouvelle fonction visible), **correctif** (1.8.x : correction).
Claude incrémente seul le correctif ; il demande l'accord de Fabien avant une mineure ou une majeure.
Une version = une livraison (une session de travail), pas un commit.

Les versions jusqu'à 1.8.1 ont été reconstituées le 11/11/2026 à partir de l'historique du dépôt
(1.0.0 = première version servie sur `app.lexoula.gr`, annoncée à la classe le 29/10/2026).
Avant : versions de test 0.x sur `flepr.github.io/lexoula/` (en ligne depuis le 23/10/2026).

| Version | Date | Contenu |
|---|---|---|
| 2.1.6 | 26/12/2026 | Textes vérifiés avant publication : contrôle technique, relecture phrase par phrase par un modèle plus puissant, nouvelle relecture du texte corrigé, une réécriture si besoin ; un texte encore fautif est retenu et signalé à l'admin (carte « Textes à examiner » dans Τάξεις, notification) |
| 2.1.5 | 25/12/2026 | Relecture de tous les textes : 32 paragraphes corrigés dans 20 textes (mots écrits deux fois, accords, temps, tournures) ; voix : un paragraphe refusé par le filtre de Google est lu par le modèle de secours |
| 2.1.4 | 15/12/2026 | Image d'aperçu des liens (WhatsApp, Instagram, iMessage) refaite avec l'accueil actuel : série de jours (flamme, carte « 12 jours d'affilée ») au lieu des petits carrés ; même mise à jour dans la démo de la vitrine |
| 2.1.3 | 14/12/2026 | Textes personnels : un élève qui ajoute ses propres mots (case « Écrire des textes avec ces mots », cochée par défaut) reçoit un texte court rien que pour lui (un par jour au plus) puis un long le dimanche suivant, avec notification ; case retirée de l'import d'une classe (une leçon donne toujours ses textes). Correctif, choix de Fabien |
| 2.1.2 | 14/12/2026 | Import de mots dans une classe : case « Écrire des textes avec ces mots » (cochée par défaut) ; texte court dès que les mots sont prêts puis texte long le dimanche suivant, centrés sur ces mots ; décochée, aucun texte. Correctif, choix de Fabien |
| 2.1.1 | 14/12/2026 | Textes automatiques : le texte court du jeudi et le texte long du dimanche ne sont plus écrits sans nouvelle leçon depuis le dernier texte du même type (un court et un long par leçon) ; libellés mis à jour |
| 2.1.0 | 08/12/2026 | Accès libre : des proches inscrits avec un code (ou un lien) d'accès libre révisent leurs propres mots sans rejoindre de classe ; niveau de grec choisi par l'élève ; carte d'administration (lien, QR, code, « Nouveau code ») et case « Accès libre » dans la fiche d'un compte |
| 2.0.3 | 06/12/2026 | Relecture des textes de l'interface dans les 9 langues : accords, tournures, termes harmonisés (≈ 55 corrections) |
| 2.0.2 | 06/12/2026 | Λέξεις : « Ajouter mes propres mots » remonté en tête de l'onglet (il était sous la liste) |
| 2.0.1 | 03/12/2026 | Πρόοδος : la carte « Ανά θέμα » est repliée par défaut (chevron › / ⌄) |
| **2.0.0** | 02/12/2026 | Notifications : rappel quotidien à l'heure choisie (17 h par défaut), adapté à la session du jour, espacé puis arrêté après 14 jours sans activité ; nouveaux mots du cours et nouveaux textes. Proposées après la première session complète, carte sur l'accueil, réglages dans Πρόοδος. Version majeure, choix de Fabien |
| 1.9.0 | 01/12/2026 | Série de jours : flamme dans l'en-tête, carte « jours d'affilée » avec la session du jour (barre 0/15), fiche « Ma série », célébration en fin de session ; les petits carrés des 14 derniers jours disparaissent |
| 1.8.3 | 17/11/2026 | Worker IA : une forme conjuguée ou fléchie saisie par le professeur est ramenée à sa forme de dictionnaire ; doublons du dictionnaire partagé fusionnés |
| 1.8.2 | 13/11/2026 | Admin : la pause générale des textes automatiques passe tout en bas de l'onglet Τάξεις, sous la liste des comptes |
| 1.8.1 | 11/11/2026 | Numéro de version dans À propos ; aide « clavier grec » dans la langue de l'interface, accents corrigés sur iPhone |
| **1.8.0** | 11/11/2026 | Pause des textes automatiques, par classe et générale (admin) |
| 1.7.2 | 10/11/2026 | Écran Instagram entièrement dans la langue choisie |
| 1.7.1 | 09/11/2026 | « Valider » des leçons ramène à l'accueil |
| **1.7.0** | 09/11/2026 | Choix des leçons à réviser |
| **1.6.0** | 09/11/2026 | Interface en grec et pastille de langue |
| **1.5.0** | 07/11/2026 | Écran « Ouvre Λεξούλα dans Safari / Chrome » depuis Instagram et les autres navigateurs intégrés |
| 1.4.3 | 05/11/2026 | Plus de QCM avec deux bonnes réponses (leurres de même sens écartés) |
| 1.4.2 | 03/11/2026 | Soulignés visibles dans le paragraphe en cours de lecture |
| 1.4.1 | 03/11/2026 | Correctifs iPhone du partage et du podcast, partage en deux temps, `id` du manifeste |
| **1.4.0** | 03/11/2026 | Partage d'un texte par lien (page publique), écoute « podcast » |
| 1.3.2 | 01/11/2026 | Les onglets ramènent à leur début ; mots des seules classes dont on est membre |
| 1.3.1 | 01/11/2026 | Une seule bonne réponse dans les phrases à trous (relecture des leurres) ; cases à cocher des réglages |
| **1.3.0** | 01/11/2026 | Phrases d'exemple à deux niveaux (débutant A1-A2, avancé B1-C2) |
| 1.2.1 | 01/11/2026 | Rappel « mode silencieux » ; enchaînement de la voix sur iPhone ; ordre de génération de l'audio |
| **1.2.0** | 01/11/2026 | « Réviser ces mots » et interrupteur « Dernière leçon » ; « Tout écouter » dans les textes |
| 1.1.1 | 30/10/2026 | Audio : respect des quotas Google (par minute, par jour) |
| **1.1.0** | 30/10/2026 | Audio Gemini pour les mots, les exemples et les textes (voix de l'appareil en secours) |
| 1.0.2 | 29/10/2026 | Sens du mot dans l'exercice « Mets le mot à la bonne forme » |
| 1.0.1 | 29/10/2026 | Meilleure voix grecque de l'appareil, choisie à chaque lecture |
| **1.0.0** | 29/10/2026 | Appli sur `app.lexoula.gr` (ancienne adresse redirigée) ; traductions sans grec |
