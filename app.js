// Behaviour of the static page: lock screen, counter, gallery filter, lightbox, music.
(function () {
  const $ = (id) => document.getElementById(id);
  const pl = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);

  // muted autoplay: set the property too, some browsers ignore the attribute alone
  document.querySelectorAll('video').forEach((v) => { v.muted = true; v.play().catch(() => {}); });

  // music
  const song = $('song'), btn = $('songBtn'), icon = $('songIcon');
  const setPlaying = (on) => {
    icon.setAttribute('d', on ? 'M7 5h3v14H7zM14 5h3v14h-3z' : 'M8 5v14l11-7z');
    btn.setAttribute('aria-label', on ? 'Pauziraj pesmu' : 'Pusti pesmu');
  };
  const play = () => song.play().then(() => setPlaying(true)).catch(() => {});
  btn.addEventListener('click', () => { if (song.paused) play(); else { song.pause(); setPlaying(false); } });

  // lock screen
  const form = $('lockForm'), input = $('sifra'), msg = $('lockMsg');
  let err = 0;
  input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 6); msg.textContent = ''; });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    // shortcut: the code lives in page JS, so it is a cute gate, not real protection
    if (input.value === '061224') {
      play();
      msg.textContent = 'Volim te.';
      $('envFlap').style.transform = 'rotateX(180deg)';
      $('envFlap').style.zIndex = '0';
      $('envSeal').style.opacity = '0';
      $('envLetter').style.transform = 'translateY(-20%)';
      input.blur();
      setTimeout(() => {
        $('lock').classList.add('out');
        document.body.classList.remove('locked');
        setTimeout(() => $('lock').remove(), 600);
      }, 1900);
    } else {
      err += 1;
      msg.textContent = 'Hm, nije to. Probaj ponovo.';
      form.className = err % 2 ? 'shake' : 'shake2';
    }
  });

  // day counter
  const start = new Date(2024, 11, 6);
  const tick = () => {
    const now = new Date();
    let y = now.getFullYear() - start.getFullYear(), mo = now.getMonth() - start.getMonth(), d = now.getDate() - start.getDate();
    if (d < 0) { mo -= 1; d += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
    if (mo < 0) { y -= 1; mo += 12; }
    const tot = Math.max(0, Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - start) / 86400000));
    $('tot').textContent = tot.toLocaleString('sr-RS');
    $('totw').textContent = pl(tot, 'dan', 'dana', 'dana');
    const units = [
      [y, pl(y, 'GODINA', 'GODINE', 'GODINA')], [mo, pl(mo, 'MESEC', 'MESECA', 'MESECI')], [d, pl(d, 'DAN', 'DANA', 'DANA')],
      [now.getHours(), pl(now.getHours(), 'SAT', 'SATA', 'SATI')], [now.getMinutes(), pl(now.getMinutes(), 'MINUT', 'MINUTA', 'MINUTA')], [now.getSeconds(), pl(now.getSeconds(), 'SEKUND', 'SEKUNDE', 'SEKUNDI')]
    ];
    $('units').innerHTML = units.map(([n, label], i) =>
      UNIT_TPL.replace('{{u.val}}', i > 2 ? String(n).padStart(2, '0') : String(n)).replace('{{u.label}}', label)).join('');
  };
  tick(); setInterval(tick, 1000);

  // gallery filter
  let filter = 'Sve';
  const pills = document.querySelectorAll('[data-filter]'), tiles = document.querySelectorAll('[data-cat]');
  const visible = () => GAL.map((g, i) => ({ ...g, i })).filter((g) => filter === 'Sve' || g.cat === filter);
  pills.forEach((p) => p.addEventListener('click', () => {
    filter = p.dataset.filter;
    pills.forEach((q) => {
      const on = q === p;
      q.setAttribute('aria-pressed', String(on));
      q.style.background = on ? '#C23A62' : '#FFFFFF';
      q.style.color = on ? '#fff' : '#6E5F64';
    });
    tiles.forEach((t) => { t.hidden = !(filter === 'Sve' || t.dataset.cat === filter); });
  }));

  // lightbox
  const lb = $('lb'), img = $('lbImg');
  let pos = -1, last = null;
  const show = () => {
    const list = visible(), g = list[pos];
    img.src = g.src; img.alt = g.cap;
    $('lbCap').textContent = g.cap;
    $('lbN').textContent = (pos + 1) + ' / ' + list.length;
  };
  const open = (i) => {
    last = document.activeElement;
    pos = visible().findIndex((g) => g.i === i);
    show(); lb.hidden = false; document.body.style.overflow = 'hidden'; $('lbClose').focus();
  };
  const close = () => { lb.hidden = true; document.body.style.overflow = ''; if (last) last.focus(); };
  const step = (d) => { const n = visible().length; pos = (pos + d + n) % n; show(); };
  tiles.forEach((t) => t.addEventListener('click', () => open(Number(t.dataset.i))));
  $('lbClose').addEventListener('click', close);
  $('lbPrev').addEventListener('click', () => step(-1));
  $('lbNext').addEventListener('click', () => step(1));
  document.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });
  // swipe on phones
  let x0 = null;
  lb.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
  });
})();
