// Misc page: builds the card grid from data/misc.json. Nothing else is fetched until a card is used.
const ICONS = {
  triangle: '<polygon points="32,8 6,56 58,56"/><polygon points="19,32 45,32 32,56"/><circle cx="32" cy="43" r="2.5" fill="currentColor"/>',
  chart: '<path d="M6 8v48h52"/><polyline points="12,44 24,32 34,38 46,18 56,22"/>',
  die: '<rect x="12" y="12" width="40" height="40"/><g fill="currentColor"><circle cx="24" cy="24" r="2.5"/><circle cx="40" cy="24" r="2.5"/><circle cx="32" cy="32" r="2.5"/><circle cx="24" cy="40" r="2.5"/><circle cx="40" cy="40" r="2.5"/></g>'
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
