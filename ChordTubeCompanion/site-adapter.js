/* Kept separate so the site-specific DOM contract can be verified without Chrome. */
(function (scope) {
  const keyNames = text => text?.match(/[A-G](?:#{1,2}|b{1,2}|♯{1,2}|♭{1,2})?\s+(?:major|minor)(?![a-z])/g) || [];
  function harmony(document, card) {
    const key = [...(card?.querySelectorAll('span.font-medium') || [])]
      .map(el => keyNames(el.textContent)[0]).find(Boolean) || '';
    const bars = [...document.querySelectorAll('[data-bar]')];
    const activeIndex = bars.findIndex(el => el.classList.contains('border-accent'));
    const active = bars[activeIndex];
    // NEXT previews the following bar's key. Inspect its header, not the active
    // bar's header, so the cue appears one bar before the modulation itself.
    // DOM order also follows bars across section boundaries; seeking is stateless.
    const upcoming = activeIndex >= 0 ? bars[activeIndex + 1] : null;
    const badge = upcoming?.previousElementSibling?.querySelector('.bg-key.font-chord');
    const keys = keyNames(badge?.textContent);
    const modulationKey = badge?.querySelector('svg') && keys.length >= 2 ? keys.at(-1) : '';
    return { key, modulationKey, bar: active?.getAttribute('data-bar') ?? null };
  }
  function read(document, url) {
    if (!/^https:\/\/(www\.)?chordtube\.net\/videos\//.test(url)) {
      return { status: 'wrong-page', chord: '', next: '' };
    }
    // ChordTube's Now Playing card: the large, bold chord, not the chart cells.
    // textContent also joins the separately colored root/quality/bass spans.
    const current = [...document.querySelectorAll('span.font-chord.leading-none.font-bold')]
      .find(el => el.classList.contains('text-4xl') || el.classList.contains('text-5xl'));
    if (!current) return { status: 'waiting', chord: '', next: '' };
    const card = current.parentElement?.parentElement?.parentElement?.parentElement;
    const next = card?.querySelector('span.font-chord.leading-none.font-semibold.text-muted');
    return {
      status: 'connected', chord: current.textContent.trim(), next: next?.textContent.trim() || '',
      ...harmony(document, card),
      title: document.querySelector('h1')?.textContent.trim() || 'ChordTube', url
    };
  }
  scope.ChordTubeAdapter = { read };
})(globalThis);
