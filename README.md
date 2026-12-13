# INFINITE

RPG d'aventure HD-2D (vue de dessus inclinée) : Nilo et Téo, cinq régions, cinq fragments, un Conservateur à convaincre.
Tout (graphismes, musique, effets) est généré par le code : **aucune dépendance, aucune compilation, aucun serveur**.

## Publier sur GitHub Pages
1. Extraire le ZIP sur votre appareil.
2. Déposer **les 12 fichiers extraits, tous au même niveau (aucun dossier)** (y compris `.nojekyll`) à la racine d'un dépôt GitHub.
3. Dépôt → *Settings* → *Pages* → *Branch* : `main`, dossier `/ (root)` → *Save*.
4. Ouvrir l'adresse fournie par GitHub (après ~1 minute) et jouer.

## Commandes
Clavier : flèches / WASD (ZQSD) déplacement · E ou Entrée interagir · Maj courir · Espace sauter (ou confirmer dans les menus) · Tab ou Q changer de héros · Échap menu.
Mobile : joystick à gauche ; A interagir, ⤒ sauter, ⇪ courir (bascule), ⇄ changer de héros, ☰ menu.
Combat : Attaque/Compétence/Duo/Défendre/Objet/Fuir. Appuyez (E, Entrée, Espace ou toucher) au bon moment dans la zone dorée ; **parez** les attaques ennemies quand l'anneau touche le cercle.

## Contenu
Prologue au château, clairière-tutoriel, village (boutique, auberge, activités), cinq régions (énigmes, secrets, quêtes, boss), donjon du château en trois salles, Conservateur en trois phases, épilogue et postgame.
Combat : attaque sautée, marteau (après le tutoriel), compétences, duo (jauge de synchronisation), parade/contre ou esquive, objets. Trois difficultés (Options). Niveau max 100.
Activités : pêche, défi de timing (stand de Fiorella), course du village, arène. Trois emplacements de sauvegarde + sauvegarde automatique.

## Fichiers
`index.html`, `styles.css`, `.nojekyll`, `README.md`, (tous au même niveau, sans dossier) `save` (sauvegarde), `audio` (musique Web Audio), `content` (données), `engine` (entrées, sprites), `world` (cartes, rendu), `combat`, `ui`, `main` (histoire).
Sauvegarde automatique au cristal/auberge/fragments (localStorage).
