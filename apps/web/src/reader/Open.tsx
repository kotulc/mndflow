/** Another system opened: a person's own files, or a site by its address. Nothing opened here is sent anywhere. */
import { useEffect, useRef, useState } from "react";
import { Glyph } from "./marks";

type OpenProps = { wrong: string; onFiles: (files: File[]) => void; onAddress: (address: string) => void; onClose: () => void };

export function Open({ wrong, onFiles, onAddress, onClose }: OpenProps) {
  const box = useRef<HTMLDialogElement>(null);
  const [busy, set_busy] = useState(false);
  useEffect(() => { box.current?.showModal?.(); }, []);
  useEffect(() => { set_busy(false); }, [wrong]);
  const pick = (folder: boolean) => {
    const input = document.createElement("input");
    input.type = "file";
    if (folder) input.setAttribute("webkitdirectory", ""); else { input.accept = ".md,.mdx,.json,.yaml,.yml"; input.multiple = true; }
    input.onchange = () => { if (input.files?.length) onFiles(Array.from(input.files)); };
    input.click();
  };
  return <dialog className="rd rd-open" ref={box} aria-label="Open a system" onClose={onClose} onKeyDown={(e) => e.stopPropagation()} onClick={(e) => { if (e.target === box.current) box.current.close(); }}>
    <div>
      <header><h2>Open a system</h2><button type="button" className="rd-tool" aria-label="Close" onClick={() => box.current?.close()}><Glyph icon="remove" /></button></header>
      <button type="button" onClick={() => pick(true)}><Glyph icon="role_folder" /><span><b>A folder of cards</b><small>Markdown files, one card each</small></span></button>
      <button type="button" onClick={() => pick(false)}><Glyph icon="data_file" /><span><b>A file</b><small>Cards in one .md, or any graph as .json</small></span></button>
      <form onSubmit={(e) => { e.preventDefault(); const at = new FormData(e.currentTarget).get("at"); if (typeof at === "string" && at.trim()) { set_busy(true); onAddress(at.trim()); } }}>
        <label htmlFor="rd-at">A site or a network, by its address</label>
        <span><input id="rd-at" name="at" placeholder="example.org" autoComplete="url" spellCheck={false} /><button type="submit" disabled={busy}>{busy ? "Reading" : "Open"}</button></span>
      </form>
      {wrong && !busy && <p role="alert">{wrong}</p>}
      <p>Your files stay in this browser. <a href="https://mndspace.io/configure/system-cards/" target="_top">How to write a card</a></p>
    </div>
  </dialog>;
}
