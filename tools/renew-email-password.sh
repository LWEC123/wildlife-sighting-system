#!/bin/bash
# Gives the portal a new Gmail app password. Run in Google Cloud Shell (see docs/renew-email-password.md):
# it asks for the password (hidden), checks with Gmail that it works, saves it, and updates the portal.
# A wrong password changes nothing.
set -e
cd "$(dirname "$0")/.."
P=lwec-field-logbook
(cd functions && npm ci --silent)
read -rsp "Paste the 16-letter app password, then press Enter (you will not see it): " PW; echo
PW=$(printf %s "$PW" | tr -d '[:space:]')
[ ${#PW} -eq 16 ] || { echo "STOPPED: that is ${#PW} letters, not 16. Nothing was changed."; exit 1; }
if ! (cd functions && PW="$PW" node -e "
require('nodemailer').createTransport({service:'gmail',auth:{user:'limpopowt@gmail.com',pass:process.env.PW}}).verify().then(()=>console.log('Gmail accepts this password.'),e=>{console.error(e.message);process.exit(1)})"); then
  echo "STOPPED: Gmail refused this password. Nothing was changed."; exit 1
fi
printf %s "$PW" | firebase functions:secrets:set GMAIL_APP_PASSWORD --data-file - --force --project $P
unset PW
firebase deploy --only functions --project $P
echo "PORTAL EMAIL DONE."
