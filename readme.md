# Mindspace

Mindspace is a free, local-first note-taking app for capturing thoughts, connecting related ideas, and revisiting what you’ve written. Your notes stay in this browser; export a backup when you want to move them to another device. There are no subscriptions or paywalls.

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

### Explore notes with Companion

Open **Companion** and select **Choose notes** to search by title or tag and filter by collection. **Local** mode searches notes in your browser. **AI** mode sends your prompt and up to 12 selected notes to Groq for an answer; avoid including sensitive notes when using AI.

## Devices, backups, and recovery

Mindspace saves notes in the browser you’re using. **Before clearing browser data or switching devices, download a backup** from **Settings → Notes and backups**. Choose **Restore from file** to bring it back.

- The first time you open the workspace, choose your name, focus collection, theme, and reading preferences. These settings and your notes are saved on this device. The public landing page is `/`; the workspace is `/app`.
- Core Mindspace works locally without service keys. Optional Companion AI requires a server-only `GROQ_API_KEY`; set it in `.env.local` for development or Vercel **Project Settings → Environment Variables** for production. Never use the `NEXT_PUBLIC_` prefix.
- Source images added to notes are resized and compressed to at most 300 KB before base64 encoding; animated GIF files must already be under 300 KB.
- **Recovery:** Open **Earlier versions** in a note to revisit edits. Deleted notes stay in **Trash** for 30 days unless you permanently delete them sooner.
- **Offline access:** Open Mindspace online first, then install it from **Settings** in a supported browser to keep writing offline. On a phone, look for **Add to Home Screen** in Safari or Chrome.
- **Personalization:** Choose a theme, switch between light and dark modes, customize the sections on **Home**, adjust text size across the workspace, or use a book-style font in the editor.

## Deployment

Mindspace is a Next.js app configured for standalone Node.js deployment. Use Node.js `^24.22.3` or `>=26.13.1`, then run `npm ci` and `npm run build`. The build automatically copies the required `public` and `.next/static` assets into `.next/standalone`. Set `NEXT_PUBLIC_SITE_URL` to the canonical HTTPS origin before building so generated metadata uses your public domain; this value is optional and is not a secret. For local development, put it in `.env.local`; for production, set it in your host’s build environment.

When deploying `.next/standalone` directly, run `node server.js` from that directory. Deploy at the domain root over HTTPS so the service worker and installable-app features work as intended.

The server serves the app but does not store user notes. Notes and settings remain in each browser’s IndexedDB; users must export and restore backups to move their data between devices.
