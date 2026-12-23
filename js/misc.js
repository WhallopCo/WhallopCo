// Misc page: builds the card grid from data/misc.json. Nothing else is fetched until a card is used.
const ICONS = {
  triangle: '<polygon points="32,8 6,56 58,56"/><polygon points="19,32 45,32 32,56"/><circle cx="32" cy="43" r="2.5" fill="currentColor"/>',
  chart: '<path d="M6 8v48h52"/><polyline points="12,44 24,32 34,38 46,18 56,22"/>',
  die: '<rect x="12" y="12" width="40" height="40"/><g fill="currentColor"><circle cx="24" cy="24" r="2.5"/><circle cx="40" cy="24" r="2.5"/><circle cx="32" cy="32" r="2.5"/><circle cx="24" cy="40" r="2.5"/><circle cx="40" cy="40" r="2.5"/></g>',
  football: '<g transform="rotate(-35 32 32)"><ellipse cx="32" cy="32" rx="24" ry="14"/><line x1="22" y1="32" x2="42" y2="32"/><line x1="27" y1="28" x2="27" y2="36"/><line x1="32" y1="28" x2="32" y2="36"/><line x1="37" y1="28" x2="37" y2="36"/></g>',
  calculator: '<rect x="14" y="8" width="36" height="48"/><rect x="20" y="14" width="24" height="10"/><g fill="currentColor"><circle cx="23" cy="34" r="2"/><circle cx="32" cy="34" r="2"/><circle cx="41" cy="34" r="2"/><circle cx="23" cy="42" r="2"/><circle cx="32" cy="42" r="2"/><circle cx="41" cy="42" r="2"/><circle cx="23" cy="50" r="2"/><circle cx="32" cy="50" r="2"/><circle cx="41" cy="50" r="2"/></g>',
  book: '<path d="M32 14C26 10 16 10 8 13v38c8-3 18-3 24 1 6-4 16-4 24-1V13c-8-3-18-3-24 1z"/><line x1="32" y1="14" x2="32" y2="52"/>',
  pencil: '<path d="M12 52l4-14 30-30 10 10-30 30z"/><line x1="40" y1="14" x2="50" y2="24"/><line x1="16" y1="38" x2="26" y2="48"/>',
  coin: '<circle cx="32" cy="32" r="22"/><path d="M38 24c-1-3-4-4-6-4-4 0-7 2-7 5s3 4 7 5 7 2 7 5-3 5-7 5c-3 0-6-1-7-4"/><line x1="32" y1="15" x2="32" y2="20"/><line x1="32" y1="44" x2="32" y2="49"/>',
  compass: '<circle cx="32" cy="32" r="22"/><polygon points="40,24 36,36 24,40 28,28"/>',
  trophy: '<path d="M20 10h24v14c0 8-5 14-12 14s-12-6-12-14z"/><path d="M20 14h-8c0 8 3 12 8 12M44 14h8c0 8-3 12-8 12"/><line x1="32" y1="38" x2="32" y2="48"/><line x1="26" y1="48" x2="38" y2="48"/><line x1="22" y1="54" x2="42" y2="54"/>',
  star: '<polygon points="32,8 39,25 57,26 43,38 48,56 32,46 16,56 21,38 7,26 25,25"/>',
  magnifier: '<circle cx="28" cy="28" r="16"/><line x1="40" y1="40" x2="54" y2="54"/>',
  globe: '<circle cx="32" cy="32" r="22"/><ellipse cx="32" cy="32" rx="9" ry="22"/><line x1="10" y1="32" x2="54" y2="32"/>'
};

const grid = document.getElementById('misc-grid');
const status = document.getElementById('misc-status');

// Cards with an "action" instead of an "href" run one of these on click
const ACTIONS = {
  async random(card) {
    card.disabled = true;
    status.textContent = '';
    try {
      const works = (await (await fetch('data/content.json')).json()).filter(w => w.id && w.title && w.category);
      const pick = works[Math.floor(Math.random() * works.length)];
      window.location.href = 'article.html?id=' + encodeURIComponent(pick.id);
    } catch (err) {
      console.error('Random manuscript error:', err);
      card.disabled = false;
      status.textContent = 'The archive could not be reached. Refresh the page and try again.';
    }
  }
};

function renderCard(item) {
  const card = document.createElement(item.action ? 'button' : 'a');
  card.className = 'misc-card';
  if (item.action) {
    card.type = 'button';
    card.addEventListener('click', () => ACTIONS[item.action](card));
  } else {
    card.href = item.href;
  }

  const icon = document.createElement('span');
  icon.className = 'misc-icon';
  icon.innerHTML = `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">${ICONS[item.icon] || ''}</svg>`;

  const label = document.createElement('span');
  label.className = 'metadata';
  label.textContent = item.label;

  const title = document.createElement('h2');
  title.textContent = item.title;

  const desc = document.createElement('p');
  desc.textContent = item.desc;

  const go = document.createElement('span');
  go.className = 'misc-go';
  go.textContent = item.cta || 'Open';

  card.append(icon, label, title, desc, go);
  grid.appendChild(card);
}

(async function loadMisc() {
  try {
    (await (await fetch('data/misc.json')).json()).forEach(renderCard);
  } catch (err) {
    console.error('Misc load error:', err);
    status.textContent = 'The list could not be loaded. Refresh the page to try again.';
  }
})();
