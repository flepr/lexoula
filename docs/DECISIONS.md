# Λεξούλα — journal des décisions

Décisions prises par Fabien (Φοίβος), datées. On ajoute en bas de la rubrique concernée ; une décision
remplacée reste visible, barrée ou suivie de « remplacée le … ».

## Produit et périmètre
- 22/10/2026 — Appli multi-élèves pour les cours de Στέφανος Βασιλείου (Chypre) : groupe B2 du lundi
  (pilote, jusqu'au 14/12/2026), C1 du mardi et cours individuels ensuite. Version web installable ;
  applis natives éventuellement plus tard.
- 22/10/2026 — Nom **Λεξούλα (Lexoula)**, validé par Στέφανος ; domaine `lexoula.gr` (Gandi), appli sur
  `app.lexoula.gr`, `lexoula.gr` redirige vers l'appli.
- 22/10/2026 — Fabien met l'appli gracieusement à disposition de Στέφανος. Frais d'IA payés par Fabien
  pendant le test (plafond mensuel), possiblement par Στέφανος ensuite.
- 22/10/2026 — Στέφανος fournit les mots en liste de texte simple (pas de PDF Quizlet).
- 22/10/2026 — 8 langues maternelles (interface et traductions) : en, fr, de, es, it, ru, pl, tr.
  Interface en anglais tant que l'élève n'a pas choisi sa langue ; aucune langue présélectionnée.
- 22/10/2026 — Traductions de l'IA publiées sans relecture (Στέφανος ne lit que l'anglais parmi les 8).
- 22/10/2026 — Progression visible du professeur par défaut ; chaque élève peut couper le partage.
- 22/10/2026 — Salutation d'accueil en grec, sans prénom (vocatif non déductible de façon fiable).
- 23/10/2026 — Un professeur peut renommer ses élèves et les déplacer entre **ses** classes ;
  l'administrateur peut tout faire.
- 24/10/2026 — L'administrateur supprime lui-même les comptes dans l'appli (avertissement explicite et case
  « je comprends que c'est définitif ») ; les classes du compte supprimé lui sont transférées. Le rôle
  (élève, professeur, administrateur) se choisit dans la fiche « Modifier », avec le nom et les classes.
- 23/10/2026 — L'option « sans exercices d'écriture » ne vaut que jusqu'à la fin de la journée.
- 24/10/2026 — Λεξούλα vient **en plus** de Quizlet pendant le test (pas en remplacement). Στέφανος
  communique par Instagram (informel) et par e-mail (liens Zoom, Quizlet du lendemain, ressources,
  annonces) : il pourra annoncer dans ses e-mails que les nouveaux mots sont dans Λεξούλα, avec le lien.
- 24/10/2026 — Installation sur l'écran d'accueil suggérée, jamais imposée : étape en fin d'onboarding,
  puis carte sur l'écran Aujourd'hui à J+1, J+3, J+7, J+14 et J+21, puis plus rien ; instructions
  toujours disponibles dans les réglages. Instructions iPhone / Android / ordinateur (QR code), ouvertes
  sur l'appareil détecté.

- 24/10/2026 — Fabien passe entièrement sur Λεξούλα : l'appli personnelle « Λεξιλόγιο Φοίβου » et ses
  tâches planifiées (rappel quotidien, textes du jeudi et du dimanche) sont supprimées, après import de sa
  progression.

- 25/10/2026 — Vitrine publique sur `lexoula.gr` (et `www`) : présente l'appli, rappelle les crédits et sert
  de vitrine des compétences de Fabien ; gros bouton vers `app.lexoula.gr`. Dans les 8 langues de l'appli,
  même identité visuelle que l'appli, section « Coulisses » (architecture, outils, lien GitHub),
  démo animée non interactive des principaux cas d'usage. Remplace la redirection `lexoula.gr` → appli.
- 25/10/2026 — Appli réservée aux élèves invités : un compte sans classe (ni professeur ni admin) ne voit que
  l'écran du code de classe et ne peut plus ajouter de mots personnels (donc aucun appel à l'IA).
  Les élèves d'une classe gardent la possibilité d'ajouter leurs propres mots.
- 08/12/2026 — **Accès libre** (assouplit la décision du 25/10) : des proches de Fabien qui apprennent le grec sans
  suivre de cours peuvent utiliser Λεξούλα sans classe ; ils y saisissent eux-mêmes les mots à réviser. Accès toujours
  sur invitation, pour garder la main sur les coûts d'IA : un seul « code d'accès libre » (lien `?join=CODE`, QR),
  visible et renouvelable par l'admin seul (onglet Τάξεις), et une case « Accès libre » dans la fiche d'un compte.
  Renouveler le code n'enlève pas l'accès aux comptes déjà ouverts. Même garde-fou que les autres élèves :
  300 nouveaux mots par semaine. L'élève choisit son niveau de grec (A1 à C2, B1 par défaut), qui fixe le palier et
  le niveau des phrases d'exemple de ses mots tant qu'il n'est dans aucune classe. Pas de textes en accès libre (ils
  sont écrits pour une classe) ; un code de classe peut toujours être ajouté ensuite. Version 2.1.0 (accord de Fabien).
- 26/10/2026 — Vitrine aussi en grec (9 langues : celles de l'appli + grec). La démo de la version grecque
  montre l'appli en anglais, puisque l'appli n'a pas d'interface grecque. Mention « développée avec Claude »
  conservée dans les coulisses. Pas de papier réglé en fond (les lignes ne tombaient pas sous le texte).
- 26/10/2026 — Publication de la vitrine sur `lexoula.gr` remise à l'activation du domaine (29/10/2026) ;
  d'ici là, l'aperçu `flepr.github.io/lexoula/site/` suffit.
- 26/10/2026 — Notifications : trois types, aussi importants l'un que l'autre — rappel de révision,
  **nouveaux mots du cours** (dès que les mots versés par le professeur sont prêts) et **nouveaux textes**.
  Chantier lancé à l'activation du domaine (29/10/2026), pour que les abonnements soient pris directement
  sur `app.lexoula.gr` (un abonnement est lié à l'adresse du site). Restent à trancher : heure du rappel,
  moment de la demande d'autorisation, espacement si les rappels sont ignorés, e-mail en secours
  (sur iPhone, les notifications web exigent que l'appli soit installée sur l'écran d'accueil).

- 07/11/2026 — Lien ouvert dans le navigateur d'une appli (Instagram surtout, où Στέφανος communique) : écran qui
  invite à ouvrir Λεξούλα dans Safari ou Chrome, comme dans MuscleMap, avec « Continuer ici quand même ». Cet écran
  parle la langue du téléphone quand l'élève n'a pas encore choisi la sienne.
- 07/11/2026 — **Interface en grec** (cadrée le 07/11, en ligne le 09/11) : réglage « Langue de l'interface » à
  **deux choix**, Ελληνικά ou langue maternelle (pas de mode Auto). Valeur par défaut fixée à la fin de l'onboarding,
  sans question : grec si la langue principale du téléphone est le grec, sinon la langue maternelle ; modifiable
  ensuite dans les réglages. La langue maternelle reste un réglage à part et fixe toujours les traductions (sens des
  mots, exemples, textes) et les notes des mots (étymologie, faux amis), qui ne passent pas en grec. Ce réglage garde
  le nom « Langue maternelle », sauf pour un compte **professeur**, où il s'appelle « Langue des traductions » (un
  invité pas encore nommé professeur voit « Langue maternelle » : accepté). Les consignes qui citent les menus du
  téléphone (installation, clavier, menu d'Instagram) restent dans la langue maternelle. Avant l'onboarding : grec si
  le téléphone est en grec, sinon la première de ses langues parmi les 8, sinon l'anglais ; même règle pour la page
  publique d'un texte partagé (traductions alors en anglais si le téléphone est en grec). Grec courant, comme une
  appli grecque standard ; tutoiement pour tous, professeurs compris. Traduction par Claude, relue par Fabien avant
  la mise en ligne. Réglage gardé dans `profiles.settings` (aucune migration).
- 09/11/2026 — **Pastille de langue** sur les premiers écrans (connexion, écran Instagram, écran du code de classe,
  onboarding, page publique d'un texte), comme dans MuscleMap : globe + code de la langue, menu dessiné par l'appli
  (les 8 langues, chacune dans sa langue, puis « Ελληνικά — interface en grec, traductions dans ta langue »).
  Langue de départ : celle du téléphone. À l'onboarding, pastille et grille « langue maternelle » sont liées, sauf
  Ελληνικά qui ne change que l'interface ; l'interface reste en grec à la fin si la pastille l'indique.
- 09/11/2026 — Traduction grecque de l'interface faite par Claude, sans relecture (Fabien fait confiance). Les
  consignes qui citent les menus du téléphone suivent la **langue du téléphone** quand l'appli la connaît (grec
  compris), sinon la langue maternelle : c'est la langue réelle des menus.
- 10/11/2026 — Exception : l'écran « Ouvre Λεξούλα dans Safari / Chrome » (navigateurs intégrés) est **entièrement**
  dans la langue choisie avec la pastille, étapes comprises, même si le menu d'Instagram reste dans la langue du
  téléphone (Fabien trouvait le mélange de langues trop étrange). Les autres consignes (installation, clavier grec)
  gardent `tDevice()`.
- 09/11/2026 — **Choisir les leçons à réviser** : trois choix sur l'accueil, « Toutes les leçons » (par défaut),
  « Dernière leçon » et, plus discret, « Choisir les leçons… » (fiche avec une case par leçon, une partie par
  classe et « Mes listes » pour les listes personnelles). Le choix ne vaut que pour la journée ; la sélection reste
  en mémoire pour la fois suivante. Les leçons arrivées après la dernière sélection sont cochées et marquées
  « nouveau ». Valider la fiche ramène à l'accueil (09/11 au soir, demande de Fabien : avant, elle lançait
  directement la session) ; la session se lance ensuite avec « Commencer la session ».
- 11/11/2026 — L'aide « Ajouter le clavier grec » suit entièrement la **langue de l'interface**, chemins des menus du
  téléphone compris (comme l'écran Instagram depuis le 10/11) : voir du français au milieu d'une interface grecque
  déroutait. Accents sur iPhone : la voyelle **d'abord**, puis la touche ΄ (vérifié par Fabien sur son iPhone) ;
  sur Android : appui long sur la voyelle.

## Pédagogie (préférences de Fabien, à suivre pour les exercices)
- Surtout des QCM ; quelques exercices d'écriture, mais pas trop.
- Pas de cartes retournables : grec et traduction visibles côte à côte, pour parcourir vite.
- Les accents font partie de l'orthographe.
- Exercices aussi sur les formes (aspect, temps, accords).
- Phrases à trous : leurres de même forme grammaticale que la réponse (même genre, nombre, cas ;
  même temps, personne, voix), même casse, faux par le sens. Règles détaillées dans le document
  « systeme-revision.md » du projet Claude.
- Textes : alterner courts et longs, thèmes variés (court après chaque liste et le jeudi, long le dimanche).
- 24/10/2026 — Textes adaptés au niveau de la classe, de A1 (phrases très courtes, présent, vocabulaire
  courant) à C2 (prose de niveau natif) : longueur, nombre de mots du vivier, grammaire et style par niveau.
- 25/10/2026 — Dans les exercices, la consigne est l'information principale : elle s'affiche en titre.
  Exercices de formes : étiquette de la forme, précision (personne, nombre), pronom ou article devant le champ.
- 25/10/2026 — iPhone en mode silencieux : rappel discret (au plus une fois par jour, « Ne plus afficher »)
  invitant à désactiver le mode silencieux ou à mettre des écouteurs.
- 01/11/2026 — Ce rappel ne concerne que la voix de l'appareil : jamais quand un enregistrement audio est lu
  (les fichiers passent outre le mode silencieux).
- 01/11/2026 — Réviser le dernier cours seul, de deux façons. 1) Bouton « Réviser ces mots » sur la carte
  « Dernier cours » : session ponctuelle sur les mots de ce cours, symétrique de celle des mots à renforcer.
  2) Interrupteur sous « Commencer la session » : « Toutes les leçons » à gauche (par défaut), « Dernière leçon »
  à droite ; le choix vaut pour la journée et repart à gauche le lendemain, sans que l'interface le signale.
  En mode « Dernière leçon », une mention indique le cours pris en compte (date, nombre de mots).
  Ces sessions comptent pour la série de jours comme la session du jour.
- 01/11/2026 — Textes : deux boutons en haut, « Tout écouter » (icône lecture / arrêt, défilement automatique
  et paragraphe en cours surligné) et « Tout traduire » (sans icône) ; les boutons de chaque paragraphe restent.
- 01/11/2026 — Deux paliers de phrases d'exemple : **débutant** (classes A1, A2 : 4 à 8 mots, présent ou tournure
  très courante, vocabulaire de tous les jours) et **avancé** (B1 à C2 : 8 à 16 mots). Un mot reçoit la phrase du
  palier de la première classe qui l'importe, écrite au niveau de cette classe ; importé ensuite par une classe de
  l'autre palier, il reçoit aussi une phrase de ce palier. Une classe du même palier (B2 puis C1) ne fait rien
  régénérer. Tout ce qui dépend de la phrase est dédoublé : traductions, phrase à trous et leurres, exercice de forme,
  audio ; la traduction du mot, la note et les formes restent communes. Un élève qui est dans au moins une classe
  avancée voit les phrases avancées, sinon les phrases débutantes ; sans classe (professeur, admin) : avancées. Si la
  phrase de son palier manque encore, il voit l'autre. Mots personnels : palier et niveau de l'élève. Une classe qui
  change de palier fait générer les phrases manquantes. Le niveau d'une classe est obligatoire (B1 par défaut).
- Rappel quotidien le matin ; usage surtout sur iPhone.
- Notes de vocabulaire : étymologie, familles de mots, faux amis.

## Connexion et comptes
- 22/10/2026 — Connexion par Google, Microsoft ou **code à 6 chiffres** par e-mail (pas de lien magique :
  il échoue dans une appli installée sur l'écran d'accueil de l'iPhone). Apple reportée (compte
  développeur payant, clé à renouveler).
- 24/10/2026 — Connexion par e-mail **masquée** tant que les e-mails ne partent pas (Brevo, après
  l'activation du domaine) ; elle reviendra directement avec le code à 6 chiffres (`EMAIL_MODE` dans
  `src/views/login.js`).
- 24/10/2026 — L'administrateur se connecte avec son compte Microsoft (`fabien@lepe.re`) ; l'ancien compte
  est supprimé, ses classes transférées au nouveau.
- 23/10/2026 — En attendant la vérification de la marque, on garde le bouton Google standard (écran Google
  qui affiche le domaine Supabase). Pas de domaine d'authentification payant chez Supabase.

## Juridique, crédit, code
- 22/10/2026 — Dépôt GitHub public **sans licence** (tous droits réservés).
- 23/10/2026 — Crédit identique partout, Στέφανος en premier, libellés traduits :
  « Lessons by: Στέφανος Βασιλείου (Stefanos Vasileiou) · @learngreekwithstefanos /
  App by: Φοίβος Λεπέρ (Fabien Lepère) · @flepr », pseudos liés à Instagram.
- 23/10/2026 — Politique de confidentialité en anglais et en grec seulement ; renvoi vers l'autorité de
  protection des données du pays de l'élève (exemple : Autorité hellénique), plus de mention de la CNIL ;
  contact `contact@lexoula.gr` (redirection à créer chez Gandi).

- 26/10/2026 — Les noms de classes s'écrivent en grec : l'exemple grisé du formulaire « Nouvelle classe » est en grec, quelle que soit la langue de l'interface.

- 26/10/2026 — Classe de démonstration « Δοκιμαστική τάξη » pour les amis et la famille de Fabien : figée (mots et textes de la classe Β2 au 26/10), aucun nouveau mot ni texte, aucun coût d'IA. La classe Β2 reste celle que Στέφανος alimente.

- 26/10/2026 — Codes de classe : 6 lettres, sans chiffres. Les codes déjà partagés ne sont jamais changés d'office.

## Technique et exploitation
- 22/10/2026 — Le moins de maintenance possible : Fabien ne veut pas maintenir l'appli dans la durée.
- 23/10/2026 — Pile : Vite + JS sans framework sur GitHub Pages ; Supabase (base, connexion, pg_cron,
  fonction worker) ; Brevo pour les e-mails ; API Anthropic (modèle réglable par `ANTHROPIC_MODEL`).
- 23/10/2026 — Clé API du worker protégée par un plafond de dépenses mensuel sur un espace Anthropic dédié.
  Les choix de sécurité des comptes sont consignés dans le projet Claude, pas dans ce dépôt public.
- 24/10/2026 — Suivi du projet : `docs/ETAT.md` (état), ce journal, `CLAUDE.md` (consignes), avec copie
  de l'état dans le projet Claude « Λεξούλα ».
- 25/10/2026 — Vitrine : page statique sans dépendance (`site/`), polices auto-hébergées (aucune requête
  vers Google), source dans ce dépôt, publication sur un dépôt dédié `flepr/lexoula-www` (une seule
  adresse personnalisée par dépôt GitHub Pages) qui ne contient qu'un workflow (`site/www-pages.yml`) : il
  récupère ce dépôt public et construit la vitrine, sans secret ni jeton à renouveler ; relancé à la main après
  une modification de `site/`.
- 26/10/2026 — Coûts de l'IA : on garde Sonnet 5.5 et les 8 langues (la fiabilité des traductions prime).
  Les tâches passent par l'API batch d'Anthropic (−50 %, prêt en général en moins d'une heure) ; filet de
  sécurité : un lot non terminé au bout de 2 h est annulé, ce qui est déjà traité est gardé et le reste
  (non facturé) repasse en appels directs. Cache des consignes activé automatiquement seulement quand assez
  de requêtes les partagent (2 appels directs qui se suivent, 4 requêtes dans un lot) ; durée de 5 min.
- 26/10/2026 — À l'import de mots, les professeurs et admins voient une estimation discrète du coût en euros
  (mots nouveaux du dictionnaire partagé + texte court pour une classe) et peuvent cocher un traitement plus
  rapide (appels directs, surcoût affiché). Montants affichés uniquement en euros ; taux USD→EUR de la BCE,
  rafraîchi chaque jour par le worker. Les élèves ne voient ni le coût ni l'option.
- 29/10/2026 — Audio généré côté serveur, parce que Safari sur iPhone n'expose aux sites que la voix grecque
  « compact » (robotique). Modèle Google Gemini TTS (`gemini-3.1-flash-tts-preview`, en preview : nom du modèle
  réglable), voix **Achird**, consigne de ton « Read aloud in a warm, welcoming tone. », sans ralentir le débit
  (voix la plus naturelle possible). Périmètre : tous les mots, leurs phrases d'exemple et les textes de lecture.
  Fichiers générés une fois et stockés ; la voix de l'appareil reste en secours si un fichier manque.
  Frais pris en charge par Fabien (quelques dollars sur la période de test).
- 30/10/2026 — Après écoute comparée (A = 3.1 preview, B = 3.8 stable) : **A retenu**, élocution un peu plus lente,
  plus claire et plus enjouée ; B plus naturel mais plus rapide. Si le modèle A n'est plus disponible, passage automatique
  sur B (même voix Achird, même consigne) ; si aucun fichier n'existe ou ne se charge, voix de l'appareil.
- 01/11/2026 — Ordre de génération des enregistrements audio : 1) mots du dernier cours, 2) textes, du plus récent
  au plus ancien, 3) mots des cours précédents ; les phrases d'exemple ensuite.
- 01/11/2026 — Phrases à trous : une seule réponse possible. La phrase doit appeler le mot à elle seule (« Πέντε και
  πέντε κάνουν ___ » plutôt que « Θέλω ___ μήλα », où tous les nombres conviennent) ; on n'affiche pas la traduction
  pendant l'exercice, qui deviendrait un exercice de traduction. Chaque phrase est relue avec chacun de ses leurres
  (tâche `cloze`) ; si un leurre convient aussi, autres leurres, ou nouvelle phrase si le contexte ne suffit pas.
- 01/11/2026 — Barre d'onglets : toucher un onglet ramène toujours à sa vue de départ (liste des textes, liste des
  classes…), même s'il est déjà affiché, et pas seulement en haut de la page en cours. Règle valable pour toute
  sous-page future (à déclarer dans `TAB_ROOTS`, `src/main.js`).
- 01/11/2026 — Mots à réviser d'un professeur ou de l'admin : seulement ceux des classes dont il est membre (plus ses
  listes personnelles), pas ceux de toutes les classes qu'il enseigne ; « Dernier cours » sur l'accueil suit la même
  règle. Sans aucune classe, il garde les mots des classes qu'il enseigne (comme pour les textes).
- 03/11/2026 — Partage des textes par lien : **tout élève** peut partager un texte (bouton « Partager », feuille de
  partage du téléphone). Le lien `app.lexoula.gr/t/?s=<code>` s'ouvre **sans compte** sur une page simple : texte,
  sens des mots soulignés, traductions, écoute. Un élève connecté de la classe est renvoyé directement au texte dans
  l'appli. Le visiteur voit un bouton « Ouvrir dans Λεξούλα » (connexion puis code de classe, l'appli restant réservée
  aux élèves invités). Le professeur et l'admin peuvent **désactiver le partage d'une classe** (activé par défaut) ;
  les liens déjà envoyés cessent alors de fonctionner.
- 03/11/2026 — Écoute d'un texte « comme un podcast » : un seul fichier pour tout le texte, lecture qui continue
  écran verrouillé, commandes standard du téléphone (écran verrouillé, centre de contrôle, écouteurs : lecture,
  pause, ±10 s, barre de progression), vitesse 1× / 0,8× / 1,2×. Dans l'appli comme sur la page publique.
- 03/11/2026 — Partage en deux temps : « Partager » ouvre d'abord une fiche dans l'appli (lien affiché, « Copier le
  lien » qui copie le lien seul), puis le bouton « Partager » de cette fiche ouvre la feuille de partage du téléphone
  (message « Un texte en grec à lire et à écouter : <titre> » + lien). Même fonctionnement sur la page publique.
- 11/11/2026 — Pause des textes automatiques, à deux niveaux. **Par classe** (professeur de la classe et admin) :
  interrupteur « Textes automatiques » en tête de la carte « Textes » de la classe (enregistré aussitôt, retiré des
  réglages repliés) ; il arrête **tous** les textes automatiques de la classe (après chaque leçon, jeudi, dimanche).
  **Général** (admin seulement) : interrupteur « Textes automatiques dans toutes les classes » dans l'onglet Τάξεις,
  tout en bas de l'onglet, sous la liste des comptes (déplacée le 13/11/2026 : réglage rarement utilisé) ; chaque classe garde son propre réglage pour la reprise. Dans les deux cas, les
  boutons « Nouveau texte court / long » restent utilisables.
- 14/12/2026 — Textes automatiques **seulement s'il y a de nouveaux mots** : le texte court du jeudi et le texte long du
  dimanche ne sont écrits que si la classe a reçu une nouvelle liste depuis le dernier texte **du même type** (court ou
  long, quelle que soit son origine). Une nouvelle liste = une leçon saisie dans l'appli ou un import manuel de mots
  (par exemple par Claude via le connecteur) : les deux passent par `submit_list()`, qui crée toujours une liste. En pratique : après chaque leçon, un texte court (dès que les mots sont prêts) puis
  un texte long le dimanche, et plus rien jusqu'à la leçon suivante (avant : un texte chaque jeudi et chaque dimanche,
  même sans nouvelle leçon, comme pour la classe Γ1 après le 03/12). Les textes demandés à la main restent possibles.
- 14/12/2026 — **Textes personnels** (ce que Fabien voulait dès le départ ; remplace la case « Écrire des textes avec ces
  mots » de l'import d'une classe, livrée en 2.1.2 puis retirée : **une leçon donne toujours ses textes**, le court
  dès que les mots sont prêts et le long du dimanche). La case passe dans « Ajouter mes propres mots », cochée par
  défaut : l'élève reçoit un texte court **rien que pour lui** (`texts.owner_id`) dès que ses mots sont prêts, puis un
  texte long le dimanche suivant, à son niveau, centrés sur ses mots et complétés par ceux de ses classes ; ses mots
  difficiles (étoilés, erreurs) orientent le texte. Limite choisie par Fabien : **un texte court personnel par jour**
  (heure de Paris) ; les ajouts suivants du jour vont dans le texte long du dimanche (seulement pour les mots ajoutés
  dans les 7 derniers jours). Pas de texte du jeudi pour les mots personnels. Pause générale de l'admin : s'applique
  aussi. Pas de lien de partage pour un texte personnel. Notification « nouveau texte » comme pour la classe.
  Version 2.1.3 (correctif, choix de Fabien).
- 11/11/2026 — **Numéro de version** affiché dans Réglages › À propos, même logique que MuscleMap : majeure (x.0),
  mineure (0.x), correctif (0.1.x). Seule source : `version` de `package.json` (injectée au build). Claude incrémente
  seul le correctif ; il **demande l'accord de Fabien** avant toute mineure ou majeure (éviter l'inflation des numéros).
  Version de départ : 0.1.1 (0.1.0 depuis le 23/10, jamais incrémentée jusque-là), **remplacée le 11/11/2026** :
  historique reconstitué avec Fabien (`docs/VERSIONS.md`), 1.0.0 = passage sur `app.lexoula.gr` (29/10), version
  actuelle 1.8.1. Une version = une livraison, pas un commit ; à chaque nouvelle version, ajouter une ligne à `VERSIONS.md`.
- 17/11/2026 — **Forme de dictionnaire obligatoire** pour les mots importés : si le professeur saisit une forme
  conjuguée ou fléchie d'un mot simple (aoriste « εγκαταστάθηκα », pluriel, cas oblique, féminin…), le worker affiche
  la forme de dictionnaire (« εγκαθίσταμαι »), traduit celle-ci, garde la forme saisie dans les formes et le note dans
  `corrected`. Restent tels quels : verbes impersonnels (νυχτώνει), expressions figées (κόβει την ανάσα), noms surtout
  au pluriel (τα κάλαντα), adverbes. Si cette forme de dictionnaire existe déjà dans le dictionnaire partagé, la liste
  est rattachée au mot existant et le doublon est supprimé (jamais s'il a déjà une progression).
- 30/11/2026 — **Série de jours (streak)**, sur le modèle de Duolingo, à la place des petits carrés des 14 derniers
  jours (incompris). Un jour compte dès **une seule réponse**, mais l'interface ne le dit jamais : tout ce que voit
  l'élève pousse à faire la **session du jour complète** (« questions par session », 15 par défaut) — barre « Session
  du jour 0 / 15 » sous le chiffre, messages « Fais ta session du jour pour prolonger ta série », « Encore N réponses
  pour finir ta session du jour », « Session du jour terminée. À demain ! », règle de la fiche « Fais ta session chaque
  jour… Si tu passes une journée sans réviser, elle repart de zéro ». La flamme s'allume dès la première réponse,
  sans explication. Couleur orange (nouvelle dans l'appli, réservée à la série). Flamme « vivante » en trois couches
  (piste A) ; à partir de **7 jours**, étincelles autour de la flamme. Pas de flamme violette ni dorée pour les paliers
  suivants, pas de « gel de série ». Célébration (grande flamme, chiffre, 7 derniers jours, record) en fin de session,
  seulement quand cette session termine la session du jour.
- 02/12/2026 — **Notifications, cadrage** (sur le modèle de Duolingo, ton convivial sans excès, dans la langue de
  l'interface). Rappel quotidien à l'heure choisie par l'élève, **17 h par défaut**. Proposé à la **fin de la
  première session complète** (écran d'activation avec choix de l'heure) ; carte sur l'accueil pour les élèves déjà
  inscrits ; toujours modifiable dans les réglages. Rappel **adapté** : session du jour finie → rien ; commencée →
  « Plus que N mots pour finir ta session » ; rien fait → rappel normal. Élève inactif : un rappel par jour pendant
  3 jours, puis J5, J7, J10, J14 (7 rappels) ; le dernier annonce qu'on arrête ; tout repart dès qu'il revient.
  **Nouveaux mots du cours** et **nouveaux textes** : notifications **séparées**, envoyées quand ils sont prêts.
- 02/12/2026 — Notifications livrées en **version majeure 2.0.0** (choix de Fabien). Réglages par défaut annoncés
  à Fabien avant la construction : nouveaux mots et nouveaux textes jamais entre 21 h et 9 h (heure de l'élève, envoi reporté à 9 h) ;
  nouveaux mots toujours annoncés, nouveaux textes seulement si l'élève a été actif dans les 14 derniers jours (le plus
  récent seulement s'il y en a plusieurs). Choix de Claude, à confirmer : l'interrupteur « Rappel quotidien » coupe tout. Aucune action manuelle :
  la paire de clés VAPID est créée par la fonction et gardée dans la base. Sur iPhone, Web Push n'existe que dans
  l'appli installée : ailleurs, la carte d'installation reste la seule invitation ; l'e-mail de secours viendra avec Brevo.
- 26/12/2026 — **Aucun texte n'est publié sans vérification** (demande de Fabien, après des fautes dans les textes). Chaîne intégrée au
  worker plutôt qu'un agent séparé passant après coup : contrôle technique sans IA, relecture phrase par phrase par un modèle plus
  puissant (Claude Opus 5.6 ; l'écriture et la traduction restent sur Sonnet), nouvelle relecture du texte corrigé jusqu'à ce qu'il
  soit propre, une réécriture au plus. Sinon le texte est retenu et signalé à l'admin, qui choisit (revérifier, publier tel quel,
  supprimer). Traduction et voix seulement après validation. Supplément mesuré : ≈ 4 ¢ par texte. Avant de changer le modèle ou les
  consignes, rejouer le banc d'essai (`.github/text-qa.json` sur la branche `text-qa`). Bouton « Signaler une erreur » : plus tard.
