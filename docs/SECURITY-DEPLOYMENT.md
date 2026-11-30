# Telegram verification: release checklist

This change removes the Telegram bot token from source code and limits direct access to `telegram_sessions`.

## Required before deploying the Edge Functions

1. Treat the bot token previously committed to the public repository as compromised. Revoke it with the bot owner and obtain a fresh token. Do not reuse the exposed token.
2. In the **correct Supabase project for this website**, set these Edge Function secrets:
   - `TELEGRAM_BOT_TOKEN`: the newly rotated bot token.
   - `TELEGRAM_WEBHOOK_SECRET`: a new random value of 32 or more characters using only letters, numbers, underscores, and hyphens.
   - `TELEGRAM_VERIFICATION_SECRET`: a separate, high-entropy random value used to sign 24-hour browser verification tickets.
   - `TELEGRAM_GROUP_ID`: optional; defaults to `@gadrat_990`.
3. Apply the migration `20261201000000_secure_telegram_sessions.sql`. It removes broad `anon` and `authenticated` access policies; the browser continues to use the Edge Function API.
4. Deploy both Edge Functions only after the secrets and migration are ready.
5. Set the Telegram webhook again with the same secret in the `secret_token` parameter. Telegram sends it in the `X-Telegram-Bot-Api-Secret-Token` request header.

Example shape only (replace placeholders locally; never commit real values):

```sh
curl -X POST "https://api.telegram.org/bot<NEW_TOKEN>/setWebhook" \
  --data-urlencode "url=https://<PROJECT_REF>.supabase.co/functions/v1/telegram-webhook" \
  --data-urlencode "secret_token=<TELEGRAM_WEBHOOK_SECRET>" \
  --data-urlencode 'allowed_updates=["message"]'
```

Keep all real secret values in Supabase Function Secrets or a local ignored environment file. Never paste them into GitHub issues, commits, or chat.

## Verification after deployment

- Create a verification session and confirm it expires after ten minutes.
- Confirm that a signed verification ticket is issued only after a session becomes verified.
- Confirm that missing, altered, and expired tickets are rejected by the membership-check action.
- Confirm that a valid member completes verification.
- Confirm that a non-member receives the existing membership message.
- Confirm that an expired or malformed code cannot update a session.
- Confirm that calling the webhook without the Telegram secret header returns HTTP 401.
- Confirm that unauthenticated browser requests to the `telegram_sessions` table are denied.

**Important:** the repository branch can prepare the code and migration, but this does not rotate the exposed token or apply the migration to the live database. Deployment must wait until the correct Supabase project is connected and the release steps above are completed.
