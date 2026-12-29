# Renew the portal's email password

Changing the Google password of limpopowt@gmail.com cancels every Gmail app password. The portal and the
college website then cannot send email (reminders, reset links, the 07:00 summary).

1. Open https://myaccount.google.com/apppasswords, type the name `LWEC portal`, click **Create**, and copy the 16 letters.
   Do not send them in a chat or email.
2. Open https://shell.cloud.google.com/?project=lwec-field-logbook and paste this line:

   ```bash
   cd /tmp && rm -rf /tmp/wss && git clone -q --depth 1 --filter=blob:none --sparse https://github.com/LWEC123/wildlife-sighting-system.git /tmp/wss && cd /tmp/wss && git sparse-checkout set functions tools && bash tools/renew-email-password.sh
   ```
3. Paste the 16 letters when it asks. It checks them with Gmail before it changes anything.
4. College website: WP Admin › GoSMTP › Settings: paste the same 16 letters, **Save**, then **Test Mail**.
