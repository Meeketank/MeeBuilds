# MeeBuilds hub (meebuilds.meeket.in)

One home for every MeeBuilds Application: sign in with Google, see your projects, press Edit and land in the right application already signed in. Admins also get a Short links section (`name.meeket.in` redirects to any web address).

- `src/` Vite + TypeScript, no framework. `npm run dev | build | test`.
- **Hand-off sign-in:** the hub asks `POST https://meeforms.meeket.in/api/meegroup/handoff` (the MeeForms server holds the Firebase service account) for a Firebase custom token and opens the app at `https://app.meeket.in/path#mgtoken=...`. The app's `handoff` module signs in with it and removes it from the address. Only the fixed MeeBuilds Application addresses can receive a token, never a MeeSite user site.
- **Projects:** MeeForms forms come from `POST /api/meegroup/projects`; MeeSite addresses from Firestore `usernames` (own uid). MeeBI, MeeCut, MeePDF, MeeBG, MeeDoc and MeeDwell keep work on the device or in Drive, so they cannot be listed.
- **Admin:** a profile `users/{uid}` with `typeowned = "admin"` (set by hand in the Firebase console). Short links live in `shortlinks/{name}` `{url, uid, createdAt, updatedAt}`; MeeSite's redirect (`HostedSite`) reads them. Rules: `firestore.rules` (publish the whole file).
- **Deploy:** new Vercel project from this repo, domain `meebuilds.meeket.in`. Add the domain to Firebase Authentication > Authorized domains.
