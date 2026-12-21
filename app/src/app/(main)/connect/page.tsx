'use client';
import { useState, useSyncExternalStore } from 'react';
import { Glyph } from '@/ui/Glyph';

/**
 * Connect Echo to Claude or ChatGPT. The connector is only for building: Build in Claude / ChatGPT
 * sends your Echo code, and the connector turns it into a build brief. It cannot post, pay or send.
 * Steps checked Dec 2026: support.claude.com/en/articles/11175166 and developers.openai.com (developer mode).
 */
const noop = () => () => {};

export default function Connect() {
  const url = useSyncExternalStore(noop, () => window.location.origin + '/api/mcp', () => '/api/mcp');
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* the URL is on screen to copy by hand */ }
  };
  return (
    <main className="cn">
      <h1 className="cn-h"><Glyph e="🔗" size={28} /> Connect Tornship</h1>
      <p className="cn-p">Use it to build. Claude or ChatGPT reads your Tornship plan and builds the page, form and sheet. It can&apos;t post, pay or message anyone.</p>
      <div className="cn-url">
        <code>{url}</code>
        <button type="button" className="cn-copy" onClick={copy} aria-live="polite">{copied ? 'Copied' : 'Copy'}</button>
      </div>
      <section className="cn-card" aria-labelledby="cn-claude">
        <h2 id="cn-claude">Claude</h2>
        <ol>
          <li>Open <a href="https://claude.ai/customize/connectors" target="_blank" rel="noopener noreferrer">Connectors</a></li>
          <li>Add, then Add custom connector</li>
          <li>Paste the link, pick No sign-in, Add</li>
        </ol>
      </section>
      <section className="cn-card" aria-labelledby="cn-gpt">
        <h2 id="cn-gpt">ChatGPT</h2>
        <ol>
          <li>Open <a href="https://chatgpt.com/plugins" target="_blank" rel="noopener noreferrer">Plugins</a> on the web</li>
          <li>Plus, then Add custom MCP server</li>
          <li>Name it Tornship, paste the link, No authentication, then install it</li>
        </ol>
      </section>
      <p className="cn-p cn-small">Then in Solve, tap Build in Claude or Build in ChatGPT.</p>
    </main>
  );
}
