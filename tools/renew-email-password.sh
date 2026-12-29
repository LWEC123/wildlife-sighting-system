#!/bin/bash
# Gives the portal a new Gmail app password. Run in Google Cloud Shell (see docs/renew-email-password.md):
# it asks for the password (hidden), checks with Gmail that it works, saves it, and updates the portal.
# A wrong password changes nothing. With --check it only tests that everything is ready, and changes nothing.
set -eE
trap 'echo "STOPPED at line $LINENO: $BASH_COMMAND"; echo "Send a screenshot of this to the portal administrator."' ERR
cd "$(dirname "$0")/.."
P=lwec-field-logbook
W=$(mktemp -d)                                  # work files go in /tmp: the Cloud Shell home disk is small and often full
export npm_config_cache="$W/npm" npm_config_update_notifier=false

# Cloud Shell does not always pass node and npm on to a script: find them, or fetch our own copy.
node_ok() { command -v npm >/dev/null 2>&1 && [ "$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)" -ge 20 ]; }
set +eE; trap - ERR
if ! node_ok; then
  for d in "$NVM_DIR" /usr/local/nvm "$HOME/.nvm"; do
    if [ -n "$d" ] && [ -s "$d/nvm.sh" ]; then export NVM_DIR="$d"; . "$d/nvm.sh" >/dev/null 2>&1; nvm use 22 >/dev/null 2>&1 || nvm use node >/dev/null 2>&1; break; fi
  done
fi
if ! node_ok; then
  echo "Getting Node (about a minute)..."
  T="$W/node"; mkdir -p "$T"; B=https://nodejs.org/dist/latest-v22.x
  F=$(curl -fsSL $B/SHASUMS256.txt | tee "$T/sums" | awk '{print $2}' | grep 'linux-x64.tar.gz$')
  (cd "$T" && curl -fsSLO "$B/$F" && grep " $F\$" sums | sha256sum -c --quiet && tar xzf "$F") && export PATH="$T/${F%.tar.gz}/bin:$PATH"
  hash -r
fi
node_ok || { echo "STOPPED: could not get Node. Nothing was changed."; exit 1; }
set -eE
trap 'echo "STOPPED at line $LINENO: $BASH_COMMAND"; echo "Send a screenshot of this to the portal administrator."' ERR
FB=firebase; command -v firebase >/dev/null 2>&1 || FB="npx --yes firebase-tools@16"
$FB --version >/dev/null || { echo "STOPPED: the Firebase tool does not start. Nothing was changed."; exit 1; }
echo "Preparing (about a minute)..."
if ! (cd functions && npm ci --no-audit --no-fund) >"$W/npm.log" 2>&1; then
  tail -15 "$W/npm.log"; df -h . | tail -1; echo "STOPPED: the preparing step failed (see above). Nothing was changed."; exit 1
fi
if ! $FB functions:list --project $P >"$W/fb.log" 2>&1; then
  tail -15 "$W/fb.log"; echo "STOPPED: Firebase did not let this Cloud Shell in (see above). Nothing was changed."; exit 1
fi
echo "Ready."
[ "$1" = "--check" ] && { echo "CHECK DONE. Nothing was changed."; exit 0; }
read -rsp "Paste the 16-letter app password, then press Enter (you will not see it): " PW; echo
PW=$(printf %s "$PW" | tr -d '[:space:]')
[ ${#PW} -eq 16 ] || { echo "STOPPED: that is ${#PW} letters, not 16. Nothing was changed."; exit 1; }
if ! (cd functions && PW="$PW" node -e "
require('nodemailer').createTransport({service:'gmail',auth:{user:'limpopowt@gmail.com',pass:process.env.PW}}).verify().then(()=>console.log('Gmail accepts this password.'),e=>{console.error(e.message);process.exit(1)})"); then
  echo "STOPPED: Gmail did not accept this password (reason above). Nothing was changed."; exit 1
fi
printf %s "$PW" | $FB functions:secrets:set GMAIL_APP_PASSWORD --data-file - --force --project $P
unset PW
$FB deploy --only functions --project $P
echo "PORTAL EMAIL DONE."
