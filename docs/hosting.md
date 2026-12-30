# Hosting an app with Arcane

[Arcane](https://getarcane.app/docs) is a web page for running Docker containers on your own server, and it can follow a Git repository. With
[Traefik](https://traefik.io/traefik/) in front, each app gets its own name and HTTPS. This guide works for any app in a container. This repository is the example.

The addresses here are placeholders:

| | Yours |
|---|---|
| `arcane.example.com` | Where you open Arcane |
| `starter.example.com` | The app's own address |
| `OWNER/REPO` | The repository on GitHub |
| `starter`, `STARTER_DOMAIN` | The app's name, and the setting with its address |

## How it goes together

```
push to main ──► GitHub tests, builds the image ──► ghcr.io/OWNER/REPO:latest
                                                            │ Arcane gets it
browser ──► starter.example.com ──► Traefik (HTTPS) ──► the container
```

**The server never builds anything.** A small one runs out of memory or time, and takes Arcane down with it. In our case, a build on a server with one processor core stopped Arcane itself for
two minutes. GitHub builds, and the server only gets the finished image.

## What the server needs, once

- Docker and Arcane.
- Traefik in a container of its own, with:
  - an entrypoint `websecure` for HTTPS, and `web` that sends people on to it
  - a certificate resolver called `letsencrypt`
  - the Docker provider, with `exposedByDefault=false`, on an external network called `traefik-public`
- DNS that points at the server. A wildcard, `*.example.com`, saves doing it again for every app.

If your names are different, change them in `compose.yaml`.

## What the repository needs

This one has all of it.

- **`Dockerfile`**: builds in one stage and runs in a small second one. The app has to listen on `0.0.0.0`, not `127.0.0.1`.
- **`.github/workflows/check.yml`**: quick tests on every push. On `main` it then builds, tries and publishes the image. It needs `permissions: packages: write`, and no secret of your own.
- **`.github/workflows/full-test.yml`**: every test, also those with real browsers. Only runs when you start it, under Actions > Full test > Run workflow.
- **`compose.yaml`**: the image and the labels for Traefik.
- **`.env.example`**: which settings there are. Never commit the real `.env`.

The part of `compose.yaml` that matters:

```yaml
services:
  starter:
    image: ghcr.io/OWNER/REPO:latest      # never "build:"
    container_name: starter
    restart: unless-stopped
    labels:
      - traefik.enable=true
      - traefik.docker.network=traefik-public
      - traefik.http.routers.starter.entrypoints=websecure
      - traefik.http.routers.starter.rule=Host(`${STARTER_DOMAIN:?STARTER_DOMAIN must be set}`)
      - traefik.http.routers.starter.tls=true
      - traefik.http.routers.starter.tls.certresolver=letsencrypt
      - traefik.http.services.starter.loadbalancer.server.port=7777
    volumes:
      - starter-data:/data
    networks:
      - traefik-public

networks:
  traefik-public:
    external: true
    name: traefik-public

volumes:
  starter-data:
```

- The name after `routers.` and `services.` has to be another one for each app on the server.
- The port is the one inside the container. Nothing is published with `ports:`, because Traefik gets there over the network.
- WebSockets need nothing extra.
- If your app keeps files, give them a volume. This one keeps the runs that are going on in `/data`, so that an update doesn't end them. Without the volume it works too, but then they are gone with the old container. A volume from Docker (`starter-data`) needs no folder on the server.
- Leave `pull_policy` out. With `pull_policy: always`, Compose gets the image by itself, without the login that Arcane has, and fails with `denied`.

## The first time

1. **Push to `main`**, and wait for the green check on GitHub. The image is then under Packages.
2. **Let Arcane get the image.** Images, Registries, Add Registry: `ghcr.io`, your GitHub name, and a
   [token (classic)](https://github.com/settings/tokens) with only `read:packages`. Once is enough for all of your apps. A public image needs no login.
3. **Add the repository.** Git Repositories, Add Repository: its address, HTTP, your GitHub name, and a token that can read it.
4. **Follow it.** Git Syncs, Add Sync, Pull: branch `main`, path `compose.yaml`. Turn on Auto Sync, Sync Files, and Pull Image After Sync. This makes the project.
5. **Say what its address is.** Open the project, and in `.env` write `STARTER_DOMAIN=starter.example.com`. Save.
6. **Press Up**, and wait until it says Running.

Instead of 3 and 4, you can make a project in Arcane and paste `compose.yaml` in. That is quicker, but later changes to that file have to be pasted in as well.

## Is it up?

```sh
curl -i https://starter.example.com/health      # 200, and "ok"
```

Then open the address in two windows, and see whether both show up in the lobby. That also tries the WebSocket. The first visit can take a few seconds longer, while the certificate is made.

## Updating

Push to `main`, wait for the green check, and press **Redeploy** in Arcane. Runs are saved before the old server stops, and go on in the new one. Everyone's page comes back by itself, and loads itself
again if the messages changed.

### Deploying by itself

Arcane can look for a new image and put it in place without anyone pressing Redeploy. It has to ask, because GitHub can't reach an Arcane that is kept off the open internet.

1. In `compose.yaml`, the app has the label `com.getarcaneapp.arcane.updater=true`. This one has it.
2. In Arcane's settings, under Automations, turn on polling and automatic updates, both every five minutes (`*/5 * * * *`).
3. **Set the mode to include.** Then only apps with the label are updated. The other mode, exclude, updates every container on the server.

Only an image that passed the tests is ever published from `main`, so a red check on GitHub means that nothing changes. At each update, everyone on board is away for some seconds, and then the run goes on.

To go back, put an older image in `compose.yaml`. Each one is also published under the full id of its commit: `ghcr.io/OWNER/REPO:COMMIT`.

## When it doesn't work

| What you see | What it is |
|---|---|
| `STARTER_DOMAIN must be set` | `.env` is missing, or wasn't saved |
| `denied` when getting the image | The registry's login is missing or its token ran out, or there is a `pull_policy` in `compose.yaml` |
| `manifest unknown` | GitHub hasn't published the image yet, or its name is wrong. It has to be in small letters |
| 404 from Traefik | The labels: `traefik.enable`, the network, or the address in `.env` |
| 502 from Traefik | The app isn't running, listens on `127.0.0.1`, or the port in the label is wrong |
| A warning about the certificate | DNS doesn't point at the server yet, or Let's Encrypt can't reach it on port 80 |
| The page loads, but says "Connecting…" | Something in between doesn't let WebSockets through |
| `Canceled: context canceled`, then Arcane is gone for a while | The server tried to build. Use `image:` and not `build:` |
| The old version is still there | Redeploy, and look whether the check on GitHub was green |

## Keep to yourself

- Tokens go into Arcane's own forms, and never into the repository, a chat or a log. Give each only what it needs, and an end date.
- Whoever gets into Arcane can do anything on that server. Keep its page off the open internet, such as behind a VPN, and put only the apps out there.
- Arcane runs on the same Docker that it manages. Don't touch its own container or Traefik's from there while people are using the apps.

## The public copy: a home server behind a Cloudflare Tunnel

`https://wftl.crispydoes.dev` is served from the home server `crisphome`, through a Cloudflare Tunnel. This is apart from the copy behind Traefik, which has its own data.

- **It does not deploy by itself.** A push to `main` changes nothing there until the image is built again on `crisphome`:

  ```sh
  git -C ~/games/src/blood-starter pull
  docker build -t games/blood-starter:latest ~/games/src/blood-starter
  cd ~/arcane/projects/games && docker compose up -d blood-starter
  ```

- It is the service `blood-starter` in the Arcane project `games` (`~/arcane/projects/games/compose.yaml` on `crisphome`), not this repository's `compose.yaml`. Arcane's Redeploy alone does not build a new image.
- No port is published. `cloudflared` reaches it on an internal Docker network, so it cannot reach the internet, the LAN or the server itself. A feature that calls an outside service will not work there.
- The public name is set on the tunnel `crisphome-games` in Cloudflare. Never add a wildcard name, or one that leads to Arcane or the server.
