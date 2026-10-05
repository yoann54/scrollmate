# ScrollMate — Onglet "Confidentialité" du Chrome Web Store

Réponses à copier-coller dans chaque champ du dashboard.

---

## Objectif unique (Single purpose)

ScrollMate fait défiler automatiquement n'importe quelle page web, verticalement ou horizontalement, à une vitesse réglée par l'utilisateur, pour un nombre de passages défini ou en boucle infinie. Le défilement se met en pause automatiquement dès que l'utilisateur scrolle manuellement, touche la molette ou appuie sur une touche de défilement. C'est l'unique fonction de l'extension.

---

## Justification de l'autorisation `scripting`

L'autorisation `scripting` est utilisée uniquement pour injecter le script de défilement (`content.js`) dans l'onglet actif au moment où l'utilisateur clique sur "Démarrer" dans le popup. Sans cette injection, l'extension ne peut pas contrôler le défilement de la page. Aucun autre code n'est injecté, et l'injection n'a lieu que sur demande explicite de l'utilisateur.

---

## Justification de l'autorisation `activeTab`

L'autorisation `activeTab` permet à l'extension d'accéder à l'onglet courant uniquement lorsque l'utilisateur clique explicitement sur l'icône ScrollMate. Elle est indispensable pour identifier l'onglet cible et y appliquer le défilement automatique. L'extension n'accède à aucun autre onglet, ne lit pas l'URL ni le contenu de la page, et ne fonctionne jamais en arrière-plan.

---

## Justification de l'autorisation `storage`

L'autorisation `storage` sert exclusivement à mémoriser localement les derniers réglages de l'utilisateur (direction, vitesse, nombre de passages, mode infini activé ou non) afin que le popup les retrouve à la prochaine ouverture. Les données sont stockées uniquement sur l'appareil de l'utilisateur via `chrome.storage.local` et ne sont jamais transmises à un serveur ni à un tiers.

---

## Utilisez-vous du code distant ?

**Non**, je n'utilise pas de code distant.

Tout le code JavaScript de l'extension est inclus dans le package soumis. Aucun script externe, CDN, eval distant ni WebAssembly téléchargé à l'exécution n'est utilisé.

---

## Utilisations des données (Data usage)

Si le dashboard propose la section "Certification d'utilisation des données", cocher uniquement :

- **Je ne collecte ni n'utilise les données utilisateur de l'utilisateur final.**

Puis cocher les trois engagements :

- ✅ Je ne vends pas les données utilisateur à des tiers.
- ✅ Je n'utilise ni ne transfère les données utilisateur à des fins sans rapport avec l'objectif unique de mon élément.
- ✅ Je n'utilise ni ne transfère les données utilisateur pour évaluer la solvabilité ou à des fins de prêt.

URL de la politique de confidentialité :
`https://github.com/<ton-user>/<ton-repo>/blob/main/PRIVACY.md`
