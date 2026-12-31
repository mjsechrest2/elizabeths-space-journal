(() => {
  const loaded = new Set();

  function setExpanded(panelId, expanded) {
    document.querySelectorAll(`[data-unfold="${panelId}"]`).forEach((button) => {
      button.setAttribute('aria-expanded', String(expanded));
      if (button.classList.contains('unfold-button')) {
        button.textContent = expanded ? 'Fold ↑' : 'Read here ↓';
      }
    });
  }

  function fixRelativeUrls(root) {
    root.querySelectorAll('[src], [href]').forEach((element) => {
      ['src', 'href'].forEach((attribute) => {
        const value = element.getAttribute(attribute);
        if (value && value.startsWith('../')) {
          element.setAttribute(attribute, value.slice(3));
        }
      });
    });
  }

  async function loadEntry(panel, url) {
    if (loaded.has(panel.id)) return;

    const response = await fetch(url, { credentials: 'same-origin' });
    if (!response.ok) throw new Error(`Could not load ${url}`);

    const html = await response.text();
    const documentCopy = new DOMParser().parseFromString(html, 'text/html');
    const article = documentCopy.querySelector('article.article');
    if (!article) throw new Error('Article body not found');

    article.querySelector('.eyebrow')?.remove();
    article.querySelector('h1')?.remove();
    fixRelativeUrls(article);

    const content = document.createElement('div');
    content.className = 'article unfolded-article';
    content.innerHTML = article.innerHTML;
    panel.replaceChildren(content);
    loaded.add(panel.id);
  }

  document.querySelectorAll('[data-unfold]').forEach((button) => {
    button.addEventListener('click', async () => {
      const panel = document.getElementById(button.dataset.unfold);
      if (!panel) return;

      const opening = panel.hidden;
      if (!opening) {
        panel.hidden = true;
        setExpanded(panel.id, false);
        button.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      panel.hidden = false;
      setExpanded(panel.id, true);

      const loader = document.querySelector(`[data-unfold="${panel.id}"][data-entry-url]`);
      try {
        await loadEntry(panel, loader.dataset.entryUrl);
      } catch (error) {
        panel.innerHTML = `<p class="loading">I could not unfold that here. <a href="${loader.dataset.entryUrl}">Open the full entry instead.</a></p>`;
      }
    });
  });
})();
