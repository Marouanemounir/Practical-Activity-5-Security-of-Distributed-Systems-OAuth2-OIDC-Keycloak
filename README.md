# Activité Pratique N°5 – Sécurité des systèmes distribués avec OAuth2, OIDC et Keycloak

![Java](https://img.shields.io/badge/Java-21-orange?logo=openjdk)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.0-6DB33F?logo=springboot)
![Spring Cloud](https://img.shields.io/badge/Spring%20Cloud-2025.1%20(OpenFeign)-6DB33F?logo=spring)
![Keycloak](https://img.shields.io/badge/Keycloak-19.0.3-4D4D4D?logo=keycloak)
![Angular](https://img.shields.io/badge/Angular-22-DD0031?logo=angular)
![Postman](https://img.shields.io/badge/Postman-collection-FF6C37?logo=postman)

Module **Systèmes Distribués et DevOps** – ENSET Mohammedia.

- **Realiser par**: Marouane Mounir, II-BDCC
- **Encadrer par**: Mohamed youssfi

Ce dépôt contient la réalisation de l'activité pratique sur la sécurisation d'une architecture distribuée :

- **Partie 1** : mise en place de **Keycloak 19** (realm, clients, rôles, utilisateurs) et test des flux **OAuth2 / OpenID Connect** avec Postman (password, refresh token, client credentials), analyse des JWT et réglage de leur durée de vie.
- **Partie 2** : sécurisation d'une architecture **micro-services Spring Boot + Angular** avec Keycloak : resource servers Spring, extraction des rôles Keycloak, front Angular avec `keycloak-angular`, et propagation du JWT entre micro-services avec **OpenFeign**.

---

## Sommaire

1. [Architecture](#1-architecture)
2. [Structure du dépôt](#2-structure-du-dépôt)
3. [Partie 1 – Keycloak, OAuth2 et OIDC](#3-partie-1--keycloak-oauth2-et-oidc)
4. [Partie 2 – Sécuriser une architecture Spring / Angular](#4-partie-2--sécuriser-une-architecture-spring--angular)
5. [Lancer le projet](#5-lancer-le-projet)
6. [Problèmes rencontrés et solutions](#6-problèmes-rencontrés-et-solutions)
7. [Conclusion](#7-conclusion)

---

## 1. Architecture

```mermaid
flowchart LR
    B([Navigateur]) --> A[ecom-app-angular<br/>:4200]
    A -- "OIDC Authorization Code + PKCE" --> K[(Keycloak 19<br/>:8080<br/>bdcc-realm)]
    A -- "GET /products<br/>Authorization: Bearer JWT" --> I[inventory-service<br/>:8087]
    A -- "GET /orders<br/>Authorization: Bearer JWT" --> O[order-service<br/>:8088]
    O -- "OpenFeign<br/>JWT relayé" --> I
    I -. "JWK Set (clés publiques RSA)" .-> K
    O -. "JWK Set (clés publiques RSA)" .-> K
    P([Postman]) -- "password / refresh_token /<br/>client_credentials" --> K
```

| Composant | Port | Rôle |
|-----------|------|------|
| Keycloak 19.0.3 | `8080` | Serveur d'autorisation OAuth2 / fournisseur d'identité OIDC (`bdcc-realm`) |
| `inventory-service` | `8087` | Resource server : gestion des produits (H2) |
| `order-service` | `8088` | Resource server : gestion des commandes (H2), appelle `inventory-service` via OpenFeign, Swagger UI |
| `ecom-app-angular` | `4200` | Front-end Angular (client public `ecom-client-ang`) |

**Principe** : les micro-services sont **stateless**. Ils ne gèrent ni session ni mot de passe ; ils vérifient seulement la signature RSA du JWT avec la clé publique publiée par Keycloak (`/protocol/openid-connect/certs`), l'émetteur (`iss`) et l'expiration (`exp`), puis lisent les rôles dans le claim `realm_access.roles`.

### Clients et rôles Keycloak

| Client | Type | Flux activés | Usage |
|--------|------|--------------|-------|
| `bdcc-client` | Confidentiel (client secret) | Standard flow, Direct access grants, Service accounts | Tests Postman (password, refresh_token, client_credentials) |
| `ecom-client-ang` | Public | Standard flow (Authorization Code + PKCE) | Application Angular |

| Utilisateur | Mot de passe | Rôles realm |
|-------------|--------------|-------------|
| `user1` | `1234` | `USER` |
| `user2` | `1234` | `USER` |
| `admin` | `1234` | `USER`, `ADMIN` |

> Ce sont des comptes de démonstration d'un Keycloak local. Le client secret visible sur certaines captures a été régénéré depuis.

---

## 2. Structure du dépôt

```
.
├── keycloak/
│   ├── docker-compose.yml          # Keycloak 19 en mode dev + import du realm
│   └── bdcc-realm.json             # export du realm (clients, rôles, utilisateurs)
├── postman/
│   ├── keycloak-oauth2.postman_collection.json
│   └── keycloak-local.postman_environment.json
├── inventory-service/              # Spring Boot – resource server (produits)
├── order-service/                  # Spring Boot – resource server (commandes) + OpenFeign
├── ecom-app-angular/               # Angular 22 + keycloak-angular
└── docs/screenshots/               # captures d'écran (part1, part2)
```

---

## 3. Partie 1 – Keycloak, OAuth2 et OIDC

### 3.1 Télécharger et démarrer Keycloak 19

Keycloak 19 est lancé à partir de l'image officielle `quay.io/keycloak/keycloak:19.0.3` en mode développement (base H2 embarquée) :

```powershell
docker run -d --name keycloak19 -p 8080:8080 -e KEYCLOAK_ADMIN=admin -e KEYCLOAK_ADMIN_PASSWORD=admin quay.io/keycloak/keycloak:19.0.3 start-dev
```

Alternative sans Docker : télécharger l'archive `keycloak-19.0.3.zip` depuis les [releases GitHub de Keycloak](https://github.com/keycloak/keycloak/releases/tag/19.0.3), la décompresser puis lancer `bin\kc.bat start-dev` (`bin/kc.sh start-dev` sous Linux/macOS).

> En production on utiliserait `kc.sh start` avec une vraie base de données, par exemple
> `--db=postgres --db-url=jdbc:postgresql://localhost:5432/keycloak_db --db-username=... --db-password=...`, et HTTPS.

| Page d'accueil Keycloak | Connexion à la console d'administration |
|---|---|
| ![welcome](docs/screenshots/part1/01-keycloak-welcome.png) | ![admin login](docs/screenshots/part1/02-admin-login.png) |

### 3.2 Créer un compte admin

Le compte administrateur est créé au premier démarrage grâce aux variables `KEYCLOAK_ADMIN` / `KEYCLOAK_ADMIN_PASSWORD` (l'équivalent du formulaire « Create an administrative user » de la page d'accueil quand Keycloak est lancé depuis l'archive).

### 3.3 Créer un realm

Un realm est un espace isolé qui regroupe ses propres utilisateurs, rôles, clients et clés de signature. Le realm créé s'appelle **`bdcc-realm`**.

![realm](docs/screenshots/part1/03-realm-bdcc.png)

### 3.4 Créer un client à sécuriser

Le client **`bdcc-client`** est un client OpenID Connect **confidentiel** (*Client authentication = On*), ce qui génère un *client secret*. Trois flux sont activés :

- **Standard flow** : Authorization Code (applications web) ;
- **Direct access grants** : grant `password` (utilisé ici pour les tests Postman) ;
- **Service accounts roles** : grant `client_credentials` (authentification machine à machine).

| Liste des clients | Paramètres du client |
|---|---|
| ![clients](docs/screenshots/part1/04-clients-list.png) | ![client settings](docs/screenshots/part1/05-client-settings.png) |

| Capability config (flux autorisés) | Client secret |
|---|---|
| ![capability](docs/screenshots/part1/06-client-capability-config.png) | ![secret](docs/screenshots/part1/07-client-secret.png) |

### 3.5 Créer des utilisateurs

Trois utilisateurs : `user1`, `user2` et `admin`, avec un mot de passe non temporaire (onglet *Credentials*).

| Utilisateurs | Mot de passe de `user1` |
|---|---|
| ![users](docs/screenshots/part1/08-users-list.png) | ![credentials](docs/screenshots/part1/08b-user1-credentials.png) |

### 3.6 Créer des rôles

Deux *realm roles* : **`USER`** et **`ADMIN`**.

![roles](docs/screenshots/part1/09-realm-roles.png)

### 3.7 Affecter les rôles aux utilisateurs

`user1` et `user2` ont le rôle `USER` ; `admin` a les rôles `USER` et `ADMIN`.

| Rôles de `admin` | Rôles de `user1` |
|---|---|
| ![admin roles](docs/screenshots/part1/10-admin-role-mapping.png) | ![user1 roles](docs/screenshots/part1/11-user1-role-mapping.png) |

### 3.8 Tests avec Postman

La collection [`postman/keycloak-oauth2.postman_collection.json`](postman/keycloak-oauth2.postman_collection.json) et l'environnement [`postman/keycloak-local.postman_environment.json`](postman/keycloak-local.postman_environment.json) s'importent dans Postman (*File > Import*). Il suffit de renseigner la variable `client_secret` (copiée depuis *Clients > bdcc-client > Credentials*).

Toutes les requêtes ciblent l'endpoint de token du realm :

```
POST http://localhost:8080/realms/bdcc-realm/protocol/openid-connect/token
Content-Type: application/x-www-form-urlencoded
```

Chaque requête contient des scripts de test (statut, contenu du token, rôles…) et enregistre `access_token` / `refresh_token` dans les variables de la collection pour les requêtes suivantes. Les captures ci-dessous proviennent du rapport HTML produit en exécutant la même collection avec **Newman**, le runner en ligne de commande de Postman :

```powershell
npx newman run postman/keycloak-oauth2.postman_collection.json -e postman/keycloak-local.postman_environment.json --env-var client_secret=<secret>
```

| # | Requête | Grant / endpoint | Résultat attendu |
|---|---------|------------------|------------------|
| 1 | Password grant (user1) | `grant_type=password` | 200, access token + refresh token |
| 2 | Password grant (admin) | `grant_type=password` | 200, rôles `USER` et `ADMIN` |
| 3 | Refresh token | `grant_type=refresh_token` | 200, nouvel access token, même session |
| 4 | Client credentials | `grant_type=client_credentials` | 200, token du *service account*, pas de refresh token |
| 5 | UserInfo (OIDC) | `GET /userinfo` + Bearer | 200, profil de `user1` |
| 6 | Mauvais mot de passe | `grant_type=password` | 401 `invalid_grant` |
| 7 | Réutiliser un refresh token consommé | `grant_type=refresh_token` | 400 `invalid_grant` (après activation de *Revoke Refresh Token*) |

![newman summary](docs/screenshots/part1/15-newman-summary-default.png)

#### a) Authentification avec le mot de passe

```
grant_type=password&client_id=bdcc-client&client_secret={{client_secret}}&username=user1&password=1234
```

Keycloak renvoie un `access_token`, un `refresh_token`, `expires_in` (300 s par défaut), `refresh_expires_in` (1800 s par défaut), `token_type=Bearer`, `session_state` et `scope`.

![password grant](docs/screenshots/part1/16-postman-password-grant.png)

<details>
<summary>Même requête avec l'utilisateur <code>admin</code></summary>

![password grant admin](docs/screenshots/part1/16b-postman-password-grant-admin.png)
</details>

#### b) Analyse des deux JWT : Access Token et Refresh Token

Un JWT est composé de trois parties encodées en Base64URL : `header.payload.signature`. Il est **encodé, pas chiffré** : n'importe qui peut lire son contenu, mais personne ne peut le modifier sans invalider la signature.

**Access Token** (décodé sur jwt.io) :

![access token](docs/screenshots/part1/12-jwt-access-token.png)

**Refresh Token** :

![refresh token](docs/screenshots/part1/12b-jwt-refresh-token.png)

| | Access Token | Refresh Token |
|---|---|---|
| Algorithme (`alg`) | **RS256** : signé avec la clé privée RSA du realm, vérifiable par n'importe quel service avec la clé publique | **HS256** : signé avec une clé secrète HMAC que seul Keycloak connaît (il est le seul à le vérifier) |
| `typ` | `Bearer` | `Refresh` |
| `aud` | `account` | l'URL du realm (Keycloak lui-même) |
| Durée de vie | courte : 5 min par défaut (`exp - iat = 300`) | plus longue : 30 min (*SSO Session Idle*) |
| Rôles | `realm_access.roles` (`USER`, `ADMIN`…) et `resource_access` | aucun rôle |
| Identité | `sub`, `preferred_username`, `name`, `email`, `email_verified` | seulement `sub` |
| Session | `sid` / `session_state` | même `sid` : il est rattaché à la session SSO |
| Destinataire | envoyé à chaque appel d'API dans `Authorization: Bearer ...` | envoyé uniquement à Keycloak pour obtenir un nouvel access token |

Points importants :

- l'access token est **auto-porteur** : un micro-service peut le valider sans appeler Keycloak, uniquement avec la clé publique (champ `kid` du header) ;
- comme il ne peut pas être révoqué avant son expiration, sa durée de vie doit rester courte ; c'est le refresh token qui permet de prolonger la session et qui peut, lui, être révoqué côté serveur ;
- `iss` doit correspondre exactement à l'`issuer-uri` configuré dans les micro-services.

#### c) Authentification avec le Refresh Token

```
grant_type=refresh_token&client_id=bdcc-client&client_secret={{client_secret}}&refresh_token={{refresh_token}}
```

Un nouveau couple de tokens est obtenu sans renvoyer le mot de passe. Le test vérifie que le nouvel access token est différent du précédent mais appartient à la même session (`sid` identique).

![refresh token](docs/screenshots/part1/17-postman-refresh-token.png)

Les sessions ouvertes par ces requêtes sont visibles dans la console (*Sessions*) :

![sessions](docs/screenshots/part1/19-active-sessions.png)

#### d) Authentification avec Client ID et Client Secret

```
grant_type=client_credentials&client_id=bdcc-client&client_secret={{client_secret}}
```

Il n'y a pas d'utilisateur : c'est l'application qui s'authentifie. Le token représente le *service account* `service-account-bdcc-client` et **aucun refresh token** n'est renvoyé (`refresh_expires_in = 0`) : l'application redemande simplement un token avec ses identifiants. C'est le flux adapté à la communication de service à service hors contexte utilisateur (batch, scheduler, consumer Kafka…).

![client credentials](docs/screenshots/part1/18-postman-client-credentials.png)

<details>
<summary>UserInfo et mauvais mot de passe</summary>

![userinfo](docs/screenshots/part1/18b-postman-userinfo.png)

![wrong password](docs/screenshots/part1/18c-postman-wrong-password.png)
</details>

#### e) Changer les paramètres des tokens

Valeurs par défaut (*Realm settings > Tokens* et *Realm settings > Sessions*) :

| Tokens (défaut : access token 5 min) | Sessions (défaut : SSO Session Idle 30 min) |
|---|---|
| ![tokens default](docs/screenshots/part1/13-token-settings-default.png) | ![sessions default](docs/screenshots/part1/14-sessions-settings-default.png) |

Modifications appliquées :

| Paramètre | Avant | Après | Effet |
|-----------|-------|-------|-------|
| Access Token Lifespan | 5 min | **2 min** | `expires_in = 120` |
| SSO Session Idle | 30 min | **10 min** | `refresh_expires_in = 600` (durée de vie du refresh token) |
| Revoke Refresh Token | Off | **On** (max reuse = 0) | un refresh token ne peut être utilisé qu'une seule fois (rotation) |

| Tokens (après) | Sessions (après) |
|---|---|
| ![tokens tuned](docs/screenshots/part1/20-token-settings-tuned.png) | ![sessions tuned](docs/screenshots/part1/21-sessions-settings-tuned.png) |

Nouvelle exécution de la collection : `expires_in=120s, refresh_expires_in=600s`, et la requête 7 montre qu'un refresh token déjà utilisé est rejeté (`400 invalid_grant`, *Maximum allowed refresh token reuse exceeded*).

| Résumé (19 assertions OK) | Refresh token réutilisé → rejeté |
|---|---|
| ![newman tuned](docs/screenshots/part1/22-newman-summary-tuned.png) | ![revoked](docs/screenshots/part1/23-postman-refresh-token-revoked.png) |

---

## 4. Partie 2 – Sécuriser une architecture Spring / Angular

### 4.1 Client Keycloak pour Angular

Une SPA ne peut pas garder de secret : le client **`ecom-client-ang`** est donc **public** (*Client authentication = Off*) et utilise le flux **Authorization Code avec PKCE** (`S256`).

- Root URL : `http://localhost:4200`
- Valid redirect URIs : `http://localhost:4200/*`
- Valid post logout redirect URIs : `+` (reprend les redirect URIs)
- Web origins : `http://localhost:4200` (CORS sur l'endpoint de token)

![angular client](docs/screenshots/part2/01-keycloak-angular-client.png)

### 4.2 `inventory-service` – Resource Server

Dépendances : `spring-boot-starter-webmvc`, `spring-boot-starter-data-jpa`, `h2`, `lombok`, `spring-boot-starter-security`, `spring-boot-starter-security-oauth2-resource-server`.

Liaison avec Keycloak ([application.properties](inventory-service/src/main/resources/application.properties)) :

```properties
spring.security.oauth2.resourceserver.jwt.issuer-uri=${KEYCLOAK_ISSUER_URI:http://localhost:8080/realms/bdcc-realm}
spring.security.oauth2.resourceserver.jwt.jwk-set-uri=${KEYCLOAK_JWK_SET_URI:http://localhost:8080/realms/bdcc-realm/protocol/openid-connect/certs}
```

Configuration de la sécurité ([SecurityConfig.java](inventory-service/src/main/java/net/mounir/inventoryservice/security/SecurityConfig.java)) :

```java
return http
        .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .csrf(csrf -> csrf.disable())
        .cors(Customizer.withDefaults())
        .headers(h -> h.frameOptions(fo -> fo.disable()))
        .authorizeHttpRequests(ar -> ar
                .requestMatchers("/h2-console/**", "/actuator/health").permitAll()
                .anyRequest().authenticated())
        .oauth2ResourceServer(o2 -> o2.jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthConverter)))
        .build();
```

- **STATELESS + CSRF désactivé** : le JWT voyage dans l'en-tête `Authorization`, pas dans un cookie, donc pas de risque CSRF ;
- **CORS** déclaré par un bean `CorsConfigurationSource` : avec Spring Security, `@CrossOrigin` ne suffit pas car la requête *preflight* `OPTIONS` est traitée par la chaîne de filtres de sécurité.

**Extraction des rôles Keycloak** ([JwtAuthConverter.java](inventory-service/src/main/java/net/mounir/inventoryservice/security/JwtAuthConverter.java)) : par défaut Spring ne lit que le claim `scope` (`SCOPE_profile`, `SCOPE_email`). Le convertisseur ajoute les rôles de `realm_access.roles` comme `SimpleGrantedAuthority` et utilise `preferred_username` comme nom :

```java
@Override
public AbstractAuthenticationToken convert(Jwt jwt) {
    Collection<GrantedAuthority> authorities = Stream.concat(
            jwtGrantedAuthoritiesConverter.convert(jwt).stream(),
            extractResourceRoles(jwt).stream()
    ).toList();
    return new JwtAuthenticationToken(jwt, authorities, jwt.getClaimAsString("preferred_username"));
}
```

Autorisations par rôle sur les endpoints ([ProductRestController.java](inventory-service/src/main/java/net/mounir/inventoryservice/web/ProductRestController.java)) :

| Endpoint | Règle |
|----------|-------|
| `GET /products`, `GET /products/{id}` | `@PreAuthorize("hasAuthority('USER')")` |
| `POST /products`, `DELETE /products/{id}` | `@PreAuthorize("hasAuthority('ADMIN')")` |
| `GET /auth` | renvoie l'objet `Authentication` construit à partir du JWT |

Vérification ([requests.http](inventory-service/requests.http)) :

| Appel | Résultat |
|-------|----------|
| `GET /products` sans token | `401 Unauthorized` |
| `GET /products` avec le token de `user1` | `200 OK` |
| `POST /products` avec le token de `user1` | `403 Forbidden` |
| `POST /products` avec le token de `admin` | `200 OK` |
| `GET /auth` avec le token de `admin` | `name=admin`, authorities `SCOPE_profile, SCOPE_email, ADMIN, USER, ...` |

### 4.3 `ecom-app-angular` – Front-end sécurisé

Bibliothèques : `keycloak-js` et `keycloak-angular`. Le cours utilise l'ancienne API (`KeycloakService` + `APP_INITIALIZER` + `KeycloakAuthGuard`) ; avec Angular 22 et keycloak-angular 22 j'ai utilisé l'API actuelle, qui reprend exactement les mêmes concepts :

| Concept vu en cours | Implémentation ici |
|---------------------|--------------------|
| `APP_INITIALIZER` + `keycloakService.init(...)` | `provideKeycloak({ config, initOptions })` dans [keycloak.config.ts](ecom-app-angular/src/app/security/keycloak.config.ts) |
| `onLoad: 'check-sso'` + `silent-check-sso.html` | identique ([public/silent-check-sso.html](ecom-app-angular/public/silent-check-sso.html)) |
| `KeycloakAuthGuard` avec `route.data['roles']` | `createAuthGuard(...)` dans [auth.guard.ts](ecom-app-angular/src/app/security/auth.guard.ts) |
| `KeycloakBearerInterceptor` | `includeBearerTokenInterceptor`, limité aux URLs `localhost:8087` et `localhost:8088` |
| Menus affichés selon les rôles | navbar ([app.html](ecom-app-angular/src/app/app.html)), bouton de suppression réservé à `ADMIN` |

```ts
provideKeycloak({
  config: { url: 'http://localhost:8080', realm: 'bdcc-realm', clientId: 'ecom-client-ang' },
  initOptions: {
    onLoad: 'check-sso',
    silentCheckSsoRedirectUri: window.location.origin + '/silent-check-sso.html',
    pkceMethod: 'S256',
  },
  ...
});
```

```ts
// auth.guard.ts
if (!authenticated) {
  await keycloak.login({ redirectUri: window.location.origin + state.url });
  return false;
}
const requiredRoles: string[] = route.data['roles'] ?? [];
const hasRole = requiredRoles.every((role) => grantedRoles.realmRoles.includes(role));
```

Parcours :

| Visiteur non connecté | Accès à `/products` → redirection vers Keycloak |
|---|---|
| ![home](docs/screenshots/part2/02-angular-home-anonymous.png) | ![login](docs/screenshots/part2/03-angular-redirect-keycloak-login.png) |

| Connecté avec `user1` (USER) | Connecté avec `admin` (USER + ADMIN) : suppression autorisée |
|---|---|
| ![user1](docs/screenshots/part2/04-angular-products-user1.png) | ![admin](docs/screenshots/part2/05-angular-products-admin.png) |

### 4.4 `order-service` et communication OpenFeign

`order-service` gère des commandes (`Order`, `ProductItem`, `OrderState`) et récupère le détail des produits auprès de `inventory-service` avec un client **OpenFeign** :

```java
@FeignClient(name = "inventory-service", url = "${inventory.service.url}")
public interface InventoryRestClient {
    @GetMapping("/products/{id}")
    Product findProductById(@PathVariable String id);

    @GetMapping("/products")
    List<Product> getAllProducts();
}
```

Il est sécurisé de la même façon (resource server, `JwtAuthConverter`, `@PreAuthorize`) et expose sa documentation **Swagger / OpenAPI** (`/swagger-ui/**` et `/v3/api-docs/**` en `permitAll`, schéma `bearerAuth` pour pouvoir saisir un JWT dans le bouton *Authorize*).

![swagger](docs/screenshots/part2/08-order-service-swagger.png)

#### Le problème : 401 entre micro-services

`GET /orders` fonctionne, mais `GET /orders/{id}` (qui appelle `inventory-service`) échoue :

```
feign.FeignException$Unauthorized: [401] during [GET] to [http://localhost:8087/products/P01]
[InventoryRestClient#findProductById(String)]: []
```

Angular envoie bien le JWT à `order-service`, mais **OpenFeign ne relaie pas l'en-tête `Authorization`** de la requête entrante : `inventory-service` reçoit donc une requête anonyme.

![feign 401](docs/screenshots/part2/09-feign-401-before-interceptor.png)

#### La solution : un `RequestInterceptor` Feign

[FeignInterceptor.java](order-service/src/main/java/net/mounir/orderservice/interceptors/FeignInterceptor.java) récupère le `JwtAuthenticationToken` du `SecurityContextHolder` et ajoute le jeton à chaque requête sortante :

```java
@Component
public class FeignInterceptor implements RequestInterceptor {
    @Override
    public void apply(RequestTemplate requestTemplate) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication instanceof JwtAuthenticationToken jwtAuthenticationToken) {
            String jwtAccessToken = jwtAuthenticationToken.getToken().getTokenValue();
            requestTemplate.header("Authorization", "Bearer " + jwtAccessToken);
        }
    }
}
```

```mermaid
sequenceDiagram
    participant A as Angular
    participant O as order-service
    participant I as inventory-service
    A->>O: GET /orders/{id}<br/>Authorization: Bearer JWT(user1)
    O->>O: JwtAuthenticationToken dans le SecurityContext
    O->>I: GET /products/P01<br/>Authorization: Bearer JWT(user1) (FeignInterceptor)
    I->>I: vérifie signature, iss, exp, rôle USER
    I-->>O: 200 Product
    O-->>A: 200 Order + détails des produits
```

Le service distant voit ainsi l'appel **au nom de l'utilisateur connecté**, avec ses rôles.

![feign 200](docs/screenshots/part2/10-feign-200-after-interceptor.png)

> Pour un appel qui n'est pas déclenché par un utilisateur (au démarrage, dans un batch…), il n'y a pas de JWT à relayer : il faudrait alors obtenir un token avec le flux `client_credentials`. C'est pour cela que le `CommandLineRunner` de `order-service` n'appelle pas `inventory-service` et utilise les identifiants stables des produits (`P01`, `P02`, `P03`).

### 4.5 Pages commandes dans Angular

`Orders` liste les commandes avec leur total ; `OrderDetails` affiche les lignes de commande enrichies avec le nom du produit renvoyé par `inventory-service` : la chaîne Angular → `order-service` → `inventory-service` est sécurisée de bout en bout.

| Liste des commandes | Détail d'une commande |
|---|---|
| ![orders](docs/screenshots/part2/06-angular-orders.png) | ![order details](docs/screenshots/part2/07-angular-order-details.png) |

---

## 5. Lancer le projet

Prérequis : Docker, Java 21, Node.js 20+ (Maven n'est pas nécessaire, les projets embarquent le wrapper `mvnw`).

**1. Keycloak** (le realm `bdcc-realm` est importé automatiquement) :

```powershell
docker compose -f keycloak/docker-compose.yml up -d
```

Console : http://localhost:8080/admin (`admin` / `admin`).

**2. Micro-services** (chacun dans son terminal) :

```powershell
cd inventory-service; .\mvnw spring-boot:run
```

```powershell
cd order-service; .\mvnw spring-boot:run
```

**3. Front-end Angular** :

```powershell
cd ecom-app-angular; npm install; npm start
```

Application : http://localhost:4200 · Swagger : http://localhost:8088/swagger-ui.html · H2 : http://localhost:8087/h2-console

**4. Tests Postman** : importer la collection et l'environnement du dossier `postman/`, puis copier le secret de `bdcc-client` (*Clients > bdcc-client > Credentials*) dans la variable `client_secret`.

---

## 6. Problèmes rencontrés et solutions

| Problème | Cause | Solution |
|----------|-------|----------|
| `401` de `inventory-service` lors d'un appel depuis `order-service` | OpenFeign ne propage pas l'en-tête `Authorization` | `FeignInterceptor` qui relaie le JWT du `SecurityContext` |
| `hasAuthority('ADMIN')` toujours refusé | Spring ne mappe que le claim `scope` | `JwtAuthConverter` qui lit `realm_access.roles` |
| Erreur CORS depuis Angular sur les endpoints protégés | la requête preflight `OPTIONS` est bloquée par Spring Security | bean `CorsConfigurationSource` + `.cors(Customizer.withDefaults())` |
| Logout Angular : *Invalid redirect uri* (400) | Keycloak 19 exige des *Valid post logout redirect URIs* pour `post_logout_redirect_uri` | valeur `+` sur le client `ecom-client-ang` |
| Rotation des refresh tokens | réutilisation possible par défaut | *Revoke Refresh Token = On* : un refresh token volé et déjà utilisé devient inutilisable |
| Spring Boot 4 | starters renommés | `spring-boot-starter-webmvc`, `spring-boot-starter-security-oauth2-resource-server`, `springdoc-openapi` 3.x |

---

## 7. Conclusion

Cette activité montre l'intérêt de déléguer l'authentification à un serveur d'identité comme Keycloak :

- les micro-services restent **stateless** et ne connaissent jamais les mots de passe ; ils se contentent de vérifier la signature RSA du JWT avec la clé publique du realm ;
- les **rôles** sont centralisés dans Keycloak et contrôlés à la fois côté front (affichage) et côté back (`@PreAuthorize`), le back restant la seule vraie barrière ;
- le couple **access token court + refresh token révocable** limite l'impact d'un token volé ;
- dans une architecture distribuée, il faut penser à **propager le contexte de sécurité** entre services (Feign interceptor) ou à utiliser `client_credentials` pour les appels techniques.

### Références

- Vidéos du Pr. Mohamed Youssfi : [Prise en main de Keycloak](https://www.youtube.com/watch?v=GkdfhMiok3c) · [Sécuriser Spring et Angular avec Keycloak](https://www.youtube.com/watch?v=33B_nQgQaSs) · [Communication OpenFeign et propagation du JWT](https://www.youtube.com/watch?v=YQRYMKbfJTA)
- [Documentation Keycloak 19](https://www.keycloak.org/archive/documentation-19.0.html) · [Spring Security – OAuth2 Resource Server JWT](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html) · [keycloak-angular](https://github.com/mauriciovigolo/keycloak-angular)

---

**Auteur** : Marouane Mounir
