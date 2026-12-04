const panels = new Map(Array.from(document.querySelectorAll('[data-panel]'), panel => [panel.id, panel]));
const nav = document.querySelector('#result-nav');
const menuLinks = Array.from(nav.querySelectorAll('[data-panel-link]'));
const search = document.querySelector('#nav-search');
const toggle = document.querySelector('#nav-toggle');
const sidebar = document.querySelector('.sidebar');
const mobile = matchMedia('(max-width: 760px)');
const branches = Array.from(nav.querySelectorAll('.nav-branch'));
let savedBranches;
let selected;

function expandMenu(expanded) {
  sidebar.dataset.expanded = String(expanded);
  toggle.setAttribute('aria-expanded', String(expanded));
}

function showPanel({ focus = false } = {}) {
  if (location.hash === '#result-content' && selected) return;
  const id = location.hash.slice(1);
  const panel = panels.get(id) ?? panels.get('overview');
  if (selected && selected !== panel) selected.querySelectorAll('video').forEach(video => video.pause());
  for (const [key, section] of panels) section.hidden = key !== panel.id;
  for (const anchor of menuLinks) {
    if (anchor.hash === '#' + panel.id) {
      anchor.setAttribute('aria-current', 'location');
      for (let branch = anchor.closest('.nav-branch'); branch; branch = branch.parentElement.closest('.nav-branch')) {
        branch.open = true;
      }
    } else anchor.removeAttribute('aria-current');
  }
  const template = panel.querySelector('template');
  if (template) template.replaceWith(template.content.cloneNode(true));
  selected = panel;
  if (focus) {
    if (mobile.matches) expandMenu(false);
    panel.querySelector('h2').focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }
}

toggle.hidden = false;
search.closest('.search').hidden = false;
expandMenu(true);
showPanel();
mobile.addEventListener('change', event => expandMenu(!event.matches));
toggle.addEventListener('click', () => expandMenu(toggle.getAttribute('aria-expanded') !== 'true'));
window.addEventListener('hashchange', () => showPanel({ focus: true }));
document.addEventListener('click', event => {
  const anchor = event.target.closest('a[href^="#"]');
  if (anchor && panels.has(anchor.hash.slice(1)) && anchor.hash === location.hash
      && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    showPanel({ focus: true });
  }
});

function filterBranch(branch, query, parentMatches = false) {
  const matchesBranch = parentMatches || branch.querySelector(':scope > summary').textContent.toLocaleLowerCase().includes(query);
  let anyVisible = false;
  for (const item of branch.querySelectorAll(':scope > ul > li')) {
    const child = item.querySelector(':scope > .nav-branch');
    const matches = child ? filterBranch(child, query, matchesBranch)
      : matchesBranch || item.textContent.toLocaleLowerCase().includes(query);
    item.hidden = !matches;
    anyVisible ||= matches;
  }
  if (query) branch.open = anyVisible;
  return anyVisible;
}

search.addEventListener('input', () => {
  const query = search.value.trim().toLocaleLowerCase();
  if (query && !savedBranches) savedBranches = branches.map(branch => branch.open);
  let anyVisible = false;
  for (const root of nav.querySelectorAll('.nav-top > li > .nav-branch')) {
    const matches = filterBranch(root, query);
    root.parentElement.hidden = !matches;
    anyVisible ||= matches;
  }
  if (!query && savedBranches) {
    branches.forEach((branch, index) => { branch.open = savedBranches[index]; });
    savedBranches = undefined;
  }
  nav.querySelector('.no-matches').hidden = !query || anyVisible;
});

for (const button of document.querySelectorAll('.zoom')) {
  button.hidden = false;
  button.addEventListener('click', () => {
    const fullSize = button.closest('[data-panel]').querySelector('.diagram').classList.toggle('actual-size');
    button.setAttribute('aria-pressed', String(fullSize));
    button.textContent = fullSize ? 'Fit to panel' : 'Actual size';
  });
}
