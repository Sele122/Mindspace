import { useState } from 'react'
import { Download } from 'lucide-react'
export default function Clipper() {
  const [error, fail] = useState(false)
  async function download() {
    try {
      const { zipSync, strToU8 } = await import('fflate')
      const manifest = {
        manifest_version: 3,
        name: 'Mindspace Clipper',
        description: 'Review selected text and links in Mindspace Quick Capture.',
        version: '1.0',
        permissions: ['contextMenus'],
        background: { service_worker: 'clip.js' },
      }
      const worker = `chrome.runtime.onInstalled.addListener(()=>chrome.contextMenus.create({id:'clip',title:'Clip to Mindspace',contexts:['page','link','selection'],documentUrlPatterns:['https://*/*','http://*/*']}));
 chrome.contextMenus.onClicked.addListener((info,tab)=>{if(info.menuItemId!=='clip')return;const text=[info.selectionText,info.linkUrl,info.pageUrl].filter(Boolean).join('\\n');chrome.tabs.create({url:${JSON.stringify(location.origin + '/app')}+'#clip='+encodeURIComponent(text.slice(0,30000))})});`
      const bytes = zipSync({
        'manifest.json': strToU8(JSON.stringify(manifest)),
        'clip.js': strToU8(worker),
      })
      const link = document.createElement('a')
      link.download = 'Mindspace-Clipper.zip'
      link.href = URL.createObjectURL(
        new Blob([new Uint8Array(bytes)], { type: 'application/zip' }),
      )
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 2000)
    } catch {
      fail(true)
    }
  }
  return (
    <section>
      <h2>Save from the web</h2>
      <p>
        Save a page, a link or highlighted text from Chrome. You can review it before adding it to
        your notes.
      </p>
      <button className="field mt-4" onClick={download}>
        <Download />
        Download for Chrome
      </button>
      <details className="mt-3">
        <summary>How to add it to Chrome</summary>
        <ol className="list-decimal pl-5 mt-2 space-y-2">
          <li>Open the downloaded file and extract the folder.</li>
          <li>
            On Chrome’s Extensions page, turn on “Developer mode”. Choose “Load unpacked” and select
            that folder.
          </li>
          <li>Right-click a page, link or selected text and choose “Clip to Mindspace”.</li>
        </ol>
      </details>
      {error && <p>Download failed. Try again online.</p>}
      <p className="mt-3">
        On supported Android devices, share text or links directly to the installed app.
      </p>
    </section>
  )
}
