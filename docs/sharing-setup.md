# Setting up sharing between the two phones

Do this after the app is published and installed.

## Once, on GitHub (you)

1. Create a new repository named `family-money-data`. Choose **Private**. Leave it empty.
2. Open Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token.
   - Expiration: the longest offered. Note the date; you will need a new token then.
   - Repository access: **Only select repositories** → `family-money-data`.
   - Permissions → Repository → **Contents: Read and write**. Nothing else.
3. Copy the token. Keep it private: do not put it in a chat or a file in this project.

## First phone

1. Open the app in **Safari** (not inside Telegram), tap Share → **Add to Home Screen**, and open it from the icon.
2. Do the setup (names, accounts, balances).
3. Settings → Sharing: enter `yourname/family-money-data`, the token, and a passphrase of at least 8 characters. Tap Connect.

## Second phone

1. Install the same way.
2. On the first screen tap **Join it** (do not set up accounts again, or you get duplicates).
3. Enter the same three values, then choose who you are.

## Without internet

Settings → Backup file → Make backup file → Share → AirDrop. On the other phone: Settings → Backup file → Open a backup file. Both sides keep their entries; the newest edit of each wins.
