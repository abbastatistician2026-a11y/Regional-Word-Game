// Info pages (About, Privacy, Contact, Delete account): use the same light/dark choice as the game.
(() => {
  let choice = 'system';
  try {
    const s = JSON.parse(localStorage.getItem('rwg:settings') || '{}');
    choice = s.theme || (s.dark === true ? 'dark' : s.dark === false ? 'light' : 'system');
  } catch { /* defaults */ }
  const dark = choice === 'dark' || (choice === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.body.classList.toggle('dark', dark);
})();
