# Mindspace

Mindspace is a free note-taking app for capturing thoughts, connecting related ideas, and revisiting what you’ve written. Use a private guest workspace on this device or sign in to sync. There are no subscriptions or paywalls.

Payload requires Node.js `^24.22.3` or `>=26.13.1`.
Set `PAYLOAD_SECRET` to a unique random value with at least 32 characters; Mindspace refuses to start with a missing or placeholder secret.

## Your first note

1. On **Home**, type a thought into **What’s on your mind?** and press the arrow to save it.
2. Open **Inbox** to find notes you saved without a collection. You can file them later.
3. Open a note to expand it, add tags, or pin it to **Home** for easy access.

## What you can do

### Capture and write

- Use **Quick Capture** to jot down an idea, attach an image, or import text from a PDF.
- Format longer notes with headings, lists, quotes, links, and code blocks. Turn on **Focus mode** to hide the surrounding navigation.
- Dictate a note in supported browsers. Your browser may send audio to a speech service to turn it into text.
- Download the Chrome clipper from **Settings → Save from the web**. Right-click a page, link, or highlighted passage and choose **Clip to Mindspace** to review it before saving.

### Organize and find notes

- Group notes into **Collections** and use tags for topics that span more than one collection.
- Search **All Notes**, filter by collection or tag, and sort by title, date created, or last edit.
- Move several notes at once, or send finished work to **Archive** without deleting it.

### Connect and revisit ideas

Link a reading note to a project it inspired. When you open the project note, **Notes that link here** takes you back to the reading note. The **Knowledge Graph** shows those connections on a map you can pan and zoom.

On **Home**, **Daily rediscovery** brings back an older note. **Your week in Mindspace** highlights recurring tags, questions, and potential next steps from the past seven days. You can save the review as a note.

### Explore notes with AI Companion

Open **AI Companion** and select **Choose notes** to search by title or tag and filter by collection. For example, select your project notes and ask, “Which questions are still open?”

- **With AI off (the default),** the Companion searches your notes on your device. Your question stays in your browser.
- **With AI on,** Mindspace sends your question and excerpts from up to 12 notes to Groq for an answer. This option requires signing in and an internet connection. You can review the notes in use before asking and save an answer as a new note.

## Devices, backups, and recovery

Mindspace saves notes in the browser you’re using. **Before clearing browser data or switching devices, download a backup** from **Settings → Notes and backups**. Choose **Restore from file** to bring it back.

- The first time you open the workspace, create an account, sign in, or continue as a guest with your name. Guest notes stay on this device. The public landing page is `/`; the workspace is `/app`.
- To enable Google sign-in, configure a Google OAuth web client, set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the server environment, and add the exact `NEXT_PUBLIC_SITE_URL/auth/google/callback` URL as an authorized redirect URI. `NEXT_PUBLIC_SITE_URL` must match the public site origin. Never expose the client secret in a `NEXT_PUBLIC_` variable.
- **Optional sync:** Sign in under **Settings → Account and devices** and choose when to start automatic updates. Your account keeps the last ten backups. Signing out leaves a copy in the browser.
- **Recovery:** Open **Earlier versions** in a note to revisit edits. Deleted notes stay in **Trash** for 30 days unless you permanently delete them sooner.
- **Offline access:** Open Mindspace online first, then install it from **Settings** in a supported browser to keep writing offline. On a phone, look for **Add to Home Screen** in Safari or Chrome.
- **Personalization:** Choose a theme, switch between light and dark modes, customize the sections on **Home**, or use larger text and a book-style font in the editor.

