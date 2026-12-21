# Bee Shots app: setup (about 30 minutes, all free tiers)

The app is a Progressive Web App (PWA): one website that installs like a real app on Android, iPhone/iPad and Windows.
Accounts, reviews, updates, stories and bookings are stored in Google Firebase (free "Spark" plan, no card needed).

## 1. Create the Firebase project
1. Go to https://console.firebase.google.com and sign in with the Google account that owns Bee Shots.
2. Add project -> name it "beeshots" -> you can turn Google Analytics off -> Create.

## 2. Turn on Google sign-in and the database
1. Build -> Authentication -> Get started -> Sign-in method -> Google -> Enable -> choose a support email -> Save.
2. Build -> Firestore Database -> Create database -> choose the location nearest to you -> start in Production mode.
3. In Firestore open the Rules tab, delete what is there, paste everything from `firestore.rules`, and click Publish.
   (If the owner's Google account is not andrewleedalton@gmail.com, change the email in the `admin()` line AND in config.js.)
4. Stories disappear after 24 hours: Firestore -> TTL (or Indexes -> TTL) -> Create policy -> Collection group `stories`, field `expireAt`.
   Without this the stories are still hidden after 24 hours, but old ones stay in the database.

## 3. Connect the app
1. Firebase Project settings (gear icon) -> Your apps -> Web `</>` -> register app "Bee Shots".
2. Copy apiKey, authDomain, projectId, appId into `config.js` (replace the PASTE_ values).

## 4. Put the app online (GitHub Pages)
1. Create a public GitHub repository, upload the CONTENTS of this folder (not the folder itself), Settings -> Pages -> main / root.
2. Back in Firebase: Authentication -> Settings -> Authorized domains -> Add domain: `yourusername.github.io`
   (and your own domain, such as beeshots.com, once you connect one).
   Google sign-in will not work on a site that is not in this list.

## 5. First test
Open your site, go to Me -> Continue with Google. Your username will look like `BeeAndrew482`.
Signed in as the owner you will see "Post an update" on Home and "All bookings" on Book.

## 6. Welcome emails (optional, free: 200 emails a month)
Firebase cannot send email by itself on the free plan, so we use EmailJS:
1. Make an account at https://www.emailjs.com -> Email Services -> Add service -> connect the Gmail you want emails to come from.
2. Email Templates -> Create:
   - To email: `{{to_email}}`
   - Subject: `Welcome to Bee Shots, {{to_name}}!`
   - Body: `Hi {{to_name}}, thank you for joining the Bee Shots family. Your username is {{username}}. You can now post stories, review our work and book shoots in the app. We unveil beauty through the lens. Call or WhatsApp +256 742 779 983.`
3. Account -> General: copy your Public Key. Copy the Service ID and Template ID.
4. Paste them into `EMAILJS` in config.js. Account -> Security: restrict allowed domains to your site.
The email is sent once, when a person first creates their account.

## 7. Installing the app (for you and your clients)
- Android (Chrome): tap "Install app" at the top of the page, or menu -> Install app.
- iPhone/iPad (Safari): Share -> Add to Home Screen.
- Windows (Edge or Chrome): click the install icon in the address bar.

## Using it
- Owner: Home -> post updates (text and a photo). Book tab -> see every booking, Confirm or mark Done, and type a booking code to check someone in.
- Clients: sign in with Google, then post stories (photos, 24 hours), review the work, and book. After booking they get a QR code and can download it as a PDF; they can reopen it any time under My bookings.
- Reviews and company updates can be read by anyone, even without an account. Stories need sign-in to view.

## Good to know
- Photos for stories and updates are shrunk and stored inside the database (no paid storage needed). Videos are not supported in stories.
- To add portfolio work: put photos in the main folder and list them in `works.json` (cat: corporate, graphics, lifestyle, photoshoots, video).
- Google Play / Apple App Store listings are possible later (PWABuilder.com can wrap this site), but they cost $25 once (Google) and $99 a year (Apple) and need review. Most people simply install from the browser.
- The first time you change files on GitHub, close and reopen the app to receive the update.
