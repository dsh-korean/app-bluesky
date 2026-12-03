# Bluesky

Se connecte à Bluesky via un mot de passe d'application pour lire votre fil d'accueil, vos notifications, profils, discussions, recherches et services d'étiquetage, et publier des messages, réponses, citations, images et fils après aperçu. Utilise le protocole AT de Bluesky avec le mot de passe stocké dans le coffre DSH (`BLUESKY_APP_PASSWORD`).

Ceci n'est pas un plugin officiel de Bluesky ou DeepSeek.

## Utilisation

1. Créez un mot de passe d'application dans Bluesky **Paramètres → Confidentialité et sécurité → Mots de passe d'application**.
2. Sur la carte **Bluesky** dans DSH, enregistrez votre identifiant (ex. `alice.bsky.social`), une URL PDS facultative et la langue par défaut des publications, puis enregistrez le mot de passe d'application.
3. Demandez à l'assistant d'exécuter `bsky_status` pour vérifier la connexion.
4. Écrivez en langage naturel ou utilisez `/bluesky` ou `/bsky`.

Exemples :

- « Lis les derniers messages de mon fil Bluesky »
- « Recherche sur Bluesky des discussions sur l'open source »
- « /bluesky post Bonjour depuis DSH »

## Ce que l'IA reconnaît

| Intention | Action | Outil |
|---|---|---|
| État de connexion | Vérifie identifiant, DID, PDS et session | `bsky_status` |
| Profil | Lit votre profil ou un compte précis | `bsky_profile` |
| Fil d'accueil | Lit les publications suivies | `bsky_timeline` |
| Notifications | Lit notifications et compteur non lu | `bsky_notifications` |
| Recherche | Recherche des publications publiques (`auto`, `ko`, `any`) | `bsky_search` |
| Enquête / labelers | Combine recherche et `app.bsky.labeler.getServices` | `bsky_research` |
| Fil de discussion | Lit les réponses d'un URI `at://…` | `bsky_thread` |
| Publier / répondre | Affiche un aperçu avant publication confirmée | `bsky_post` |
| Supprimer | Prévisualise puis supprime un de vos posts | `bsky_delete` |

## Fonctionnalités

| Fonction | Détail | Outils / Commandes |
|---|---|---|
| Authentification | Mot de passe d'application et reprise de session | `bsky_status` |
| Lecture et recherche | Fil, notifications, profils, discussions, recherche, labelers | `bsky_timeline`, `bsky_notifications`, `bsky_profile`, `bsky_thread`, `bsky_search`, `bsky_research` |
| Publication | Jusqu'à 300 graphèmes, réponses, citations, 10 images et fils de 10 posts | `bsky_post` |
| Suppression | Supprime un de vos posts après confirmation | `bsky_delete` |
| Commandes `/` | `/bluesky`, `/bsky` | `/bluesky`, `/bsky` |

Les outils de lecture ne modifient rien ; `bsky_post` et `bsky_delete` écrivent ou suppriment sur votre compte après confirmation.

## Limites

- **Quantité et taille** : Jusqu'à 100 éléments par requête (20 par défaut) pour fil, notifications et recherche ; profondeur de fil 10 et 10 parents ; publication jusqu'à 300 graphèmes / 3 000 octets, 3 balises de langue, 10 auto-étiquettes, 10 images (galerie dès 5, 2 000 000 octets max chacune), fils de 10 posts, 1 suppression par appel.
- **Limites d'appels** : 30 connexions / 5 min et 300 / jour ; écritures 5 000 pts/h et 35 000 pts/jour (3 pts par post) ; 3 000 requêtes HTTP / 5 min par IP. En cas de 429, pas de réessai automatique.
- **Connexion et droits** : Recherche publique, profils publics, fils et labelers sans connexion ; fil d'accueil, notifications, profil personnel, publication et suppression nécessitent identifiant et mot de passe d'application. Sans OAuth ni multi-compte.
- **Actualité des données** : Reflète l'état du serveur Bluesky au moment de la requête.
- **Fonctions absentes** : Pas de j'aime, republication, abonnement, message privé ni vidéo ; les données EXIF des images ne sont pas supprimées automatiquement.
- **État du service** : Dépend de l'API AT Protocol de Bluesky.
- **Coût** : Gratuit ; nécessite uniquement un compte Bluesky.
- **Confidentialité et stockage** : Mot de passe dans le coffre DSH (`BLUESKY_APP_PASSWORD`) ou `~/.dsh/dsh-bluesky/app-password` ; session dans `~/.dsh/dsh-bluesky/session.json` (`0600`) ; journal dans `~/.dsh/dsh-bluesky/audit.ndjson`.
- **Région et langues** : Interface et menu `/` dans les 9 langues de DSH ; modes de recherche `auto`, `ko`, `any`.
- **Réseau** : Nécessite une connexion internet HTTPS.

## Informations de connexion

- Clé de coffre : `BLUESKY_APP_PASSWORD`
- Fichiers locaux : `~/.dsh/dsh-bluesky/app-password`, `session.json`, `audit.ndjson`

## Désactivation et suppression

- Désactiver **Bluesky** dans DSH retire ses 9 outils et commandes `/`.
- Les posts publiés restent sur Bluesky ; les fichiers dans `~/.dsh/dsh-bluesky/` et le mot de passe DSH doivent être supprimés manuellement.
