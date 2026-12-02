# Deployment

The app is a static site (no backend). One `dist/` build is published two ways.

## 1. GitHub Pages (students at home)
1. Create a GitHub repository and push this folder to `main`.
2. Settings → Pages → Source: **GitHub Actions**.
3. `.github/workflows/deploy.yml` builds and publishes on every push. The URL is
   `https://<user>.github.io/<repo>/` (the build uses relative paths, so a sub-path works).

## 2. Faculty server (Ubuntu on Dell PowerEdge T430, classroom LAN)
A static site needs almost nothing: nginx and a few MB of disk.

```bash
sudo apt install nginx rsync
sudo mkdir -p /var/www/cuagri-bitblocks && sudo chown $USER /var/www/cuagri-bitblocks
sudo cp deploy/nginx-cuagri-bitblocks.conf /etc/nginx/sites-available/cuagri-bitblocks
# edit server_name and certificate paths in that file, then:
sudo ln -s /etc/nginx/sites-available/cuagri-bitblocks /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```
Publish a new version from a machine with Node 20+:
```bash
./deploy/deploy-server.sh user@server /var/www/cuagri-bitblocks
```
Or download the `dist` artifact from the GitHub Actions run and `rsync` it.

### HTTPS is required for offline/installable mode
Service workers only run on HTTPS (or localhost). On plain `http://192.168.x.x` the app still works but
without offline cache and the "Install app" button. Ask IT for:
- a faculty host name (e.g. `bitblocks.<faculty-domain>`) pointing to the server, and
- a certificate: Let's Encrypt **DNS-01** works even if the server is not reachable from the internet,
  or use the university's internal CA if student devices already trust it.

### What the LAN does and does not give you
- Serving the app from the LAN works with no internet.
- **Exporting to a real micro:bit still needs internet**: makecode.microbit.org and the extension from
  GitHub. For fully offline labs use the MakeCode for micro:bit Windows app with the extension added once
  while online.
- SmartIoT (smartiot.space) is simulated in the app; real uploads need the internet and a 2.4 GHz WiFi.
