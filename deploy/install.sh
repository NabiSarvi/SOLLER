#!/bin/sh
# Run as root AFTER unpacking a reviewed release beneath /opt/soller/releases/.
set -eu
PATH=/opt/soller/runtime/current/bin:$PATH
export PATH
[ "$(id -u)" = 0 ] || { echo 'Run as root.' >&2; exit 1; }
[ "$#" = 1 ] || { echo 'Usage: install.sh /opt/soller/releases/RELEASE' >&2; exit 1; }
release=$(realpath "$1")
case "$release" in /opt/soller/releases/*) ;; *) echo 'Release must be inside /opt/soller/releases/' >&2; exit 1;; esac
[ -f "$release/server.mjs" ] && [ -f "$release/dist/index.html" ] || { echo 'Incomplete release' >&2; exit 1; }
node -e 'if(Number(process.versions.node.split(".")[0])<20)process.exit(1)'
[ -s /etc/soller/runtime.env ] || { echo 'Create /etc/soller/runtime.env privately first (see .env.example).' >&2; exit 1; }
id soller >/dev/null 2>&1 || useradd --system --home /opt/soller --shell /usr/sbin/nologin soller
cd "$release"
npm ci --omit=dev --ignore-scripts
chown -R root:soller "$release"
chmod -R g+rX,o-rwx "$release"
install -d -m 755 /opt/soller
if [ -e /opt/soller/current ] && [ ! -L /opt/soller/current ]; then echo 'Refusing to replace non-symlink /opt/soller/current' >&2; exit 1; fi
ln -sfn "$release" /opt/soller/current
install -m 644 "$release/deploy/soller.service" /etc/systemd/system/soller.service
chown root:soller /etc/soller/runtime.env
chmod 640 /etc/soller/runtime.env
systemctl daemon-reload
systemctl enable soller.service
systemctl restart soller.service
systemctl --no-pager --full status soller.service
# Do not enable nginx or request TLS until the actual domain and DNS are verified.
