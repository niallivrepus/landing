// Standalone fan portal. No account, permissions or radio state is inferred from a browser.
const $ = (id) => document.getElementById(id);
const query = new URLSearchParams(location.search);
let es = (query.get('lang') || navigator.language).toLowerCase().startsWith('es');
const t = (en, mx) => (es ? mx : en);
let scene = 'night',
  audio,
  muted = true,
  transition;
const historyStack = [];
const calm = matchMedia('(prefers-reduced-motion:reduce)');
function ping(freq = 180) {
  if (muted || !audio || document.hidden) return;
  const o = audio.createOscillator(),
    g = audio.createGain(),
    now = audio.currentTime;
  o.frequency.setValueAtTime(freq, now);
  o.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 0.19);
  g.gain.setValueAtTime(0.001, now);
  g.gain.exponentialRampToValueAtTime(0.1, now + 0.015);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(now + 0.33);
}
$('sound').onclick = async () => {
  try {
    audio ??= new AudioContext();
    if (muted) await audio.resume();
    muted = !muted;
    $('sound').setAttribute('aria-pressed', String(!muted));
    if (muted) await audio.suspend();
    else ping();
  } catch {
    $('sound').hidden = true;
  }
};
function go(next) {
  if (next !== scene && scene !== 'lost') historyStack.push(scene);
  scene = next;
  ping();
  render();
}
$('back').onclick = () => {
  scene = historyStack.pop() || 'night';
  render();
};
$('lang').onclick = () => {
  es = !es;
  render();
};
function button(id, label, action) {
  $(id).hidden = !label;
  $(id).textContent = label || '';
  $(id).onclick = typeof action === 'string' ? () => go(action) : action || null;
}
function frame(tag, title, story, primary, destination, secondary, other) {
  $('eyebrow').textContent = tag;
  $('title').textContent = title;
  // All story fragments are bundled copy. Meeting details are drawn locally, never injected.
  $('story').innerHTML = story;
  button('next', primary, destination);
  button('alt', secondary, other);
}
function render() {
  clearTimeout(transition);
  document.documentElement.lang = es ? 'es-MX' : 'en';
  document.body.dataset.scene = scene;
  $('status').textContent = '';
  $('lang').textContent = es ? 'EN' : 'ES';
  $('lang').ariaLabel = es ? 'English' : 'Español';
  $('sound').ariaLabel = t('Sound', 'Sonido');
  $('back').ariaLabel = t('Back', 'Volver');
  $('back').hidden = !historyStack.length;
  $('guide').href = 'https://app.jokuh.com/id/zamna/preview/?lang=' + (es ? 'es' : 'en');
  $('credit').textContent = t('INDEPENDENT FAN GUIDE', 'GUÍA INDEPENDIENTE');
  $('share').textContent = t('Invite your crew ↗', 'Invita a tu grupo ↗');
  $('share').hidden = scene === 'lost';
  $('radar').hidden = scene !== 'relay';
  $('plan').hidden = scene !== 'plan';
  $('output').hidden = scene !== 'card';

  const prepare = t('Get Jokuh before you go', 'Instala Jokuh antes de ir');
  const plan = t('Set a meeting point →', 'Elegir punto de encuentro →');
  const setup = t('Set up both phones →', 'Preparar ambos teléfonos →');
  switch (scene) {
    case 'night':
      frame(
        'ZAMNA　 /　 TULUM, MX',
        t('One night in Tulum.', 'Una noche en Tulum.'),
        t(
          '<p>The signal drops. Where are your friends?</p>',
          '<p>Se va la señal. ¿Dónde están tus amigos?</p>',
        ),
        t('Find my crew →', 'Buscar a mi grupo →'),
        'lost',
        prepare,
        'install',
      );
      break;
    case 'lost':
      frame(
        t('01　 /　 SIMULATION', '01　 /　 SIMULACIÓN'),
        t('No signal.', 'Sin señal.'),
        t(
          '<p>You’ve lost sight of your friends.</p>',
          '<p>Perdiste de vista a tus amigos.</p>',
        ),
      );
      transition = setTimeout(() => go('relay'), calm.matches ? 1100 : 2300);
      break;
    case 'relay':
      frame(
        t('MESH DEMO　 /　 NO LIVE SCAN', 'DEMO DE RED　 /　 SIN ESCANEO'),
        t('Text a friend.', 'Escríbele a alguien.'),
        t(
          '<p>Try sending a nearby text without internet.</p>',
          '<p>Prueba un mensaje de proximidad sin internet.</p>',
        ),
        t('“Can you see the lights?” →', '“¿Ves las luces?” →'),
        'reply',
      );
      break;
    case 'reply':
      frame(
        t('DEMO　 /　 MAYA', 'DEMO　 /　 MAYA'),
        t('“I’m right under them!”', '“¡Estoy justo debajo!”'),
        t(
          '<p>In Jokuh, nearby phones can pass a text over Bluetooth. This was a demo. No message left your phone.</p>',
          '<p>Con Jokuh, los teléfonos cercanos pueden pasar mensajes por Bluetooth. Fue una demo. No se envió nada.</p>',
        ),
        setup,
        'install',
        plan,
        'plan',
      );
      break;
    case 'install':
      frame(
        t('02　 /　 BEFORE THE GATES', '02　 /　 ANTES DE ENTRAR'),
        t('Start on Wi-Fi.', 'Empieza con wifi.'),
        t(
          '<p>Each friend needs the app. Install it and sign in before you lose internet. On iPhone, install TestFlight first.</p>',
          '<p>Cada persona necesita la app. Instálenla e inicien sesión antes de perder la señal. En iPhone, instalen TestFlight primero.</p>',
        ) +
          '<div class="row"><a href="https://testflight.apple.com/join/tjudrA2u" target="_blank" rel="noopener">iPhone · TestFlight ↗</a><a href="https://www.jokuh.com/android" target="_blank" rel="noopener">Android ↗</a></div>' +
          t(
            '<p>Connect as friends and open your direct chat on both phones. This browser can’t send Bluetooth messages.</p>',
            '<p>Agréguense como amigos y abran su chat directo en ambos teléfonos. Esta página no envía mensajes por Bluetooth.</p>',
          ) +
          '<a href="' +
          $('guide').href +
          '&village=1" target="_blank" rel="noopener">' +
          t('Fan Village · optional, online ↗', 'Comunidad de fans · opcional, en línea ↗') +
          '</a>',
        t('Try a nearby text →', 'Probar el chat cercano →'),
        'test',
        plan,
        'plan',
      );
      break;
    case 'test':
      frame(
        t('03　 /　 TWO PHONES', '03　 /　 DOS TELÉFONOS'),
        t('Wait for a reply.', 'Espera la respuesta.'),
        t(
          '<ol><li>In Jokuh, check <b>Settings → Offline → Chat without internet</b>. Turn on Bluetooth and allow Bluetooth or Nearby devices.</li><li>Stand together with both chats open. When neither phone has internet, send <b>Moon 7</b>. Ask your friend to reply <b>Sun 7</b>.</li><li>Check both screens. “Sent nearby” alone doesn’t confirm receipt.</li></ol><p>Range varies. Test each pair, especially iPhone with Android. Don’t count on coverage across the venue.</p>',
          '<ol><li>En Jokuh revisen <b>Ajustes → Sin conexión → Chat sin internet</b>. Activen Bluetooth y permitan el acceso a Bluetooth o Dispositivos cercanos.</li><li>Júntense y abran el chat en ambos teléfonos. Cuando ninguno tenga internet, envía <b>Luna 7</b> y pide que te respondan <b>Sol 7</b>.</li><li>Revisen ambas pantallas. El aviso de envío no confirma la recepción.</li></ol><p>El alcance varía. Prueben cada par, sobre todo iPhone con Android. La señal no cubre necesariamente todo el festival.</p>',
        ),
        plan,
        'plan',
        t('No reply?', '¿No llegó?'),
        () => {
          $('status').textContent = t(
            'Move closer, reopen both apps and check permissions. Older Android phones may need location permission. If it still fails, agree on a meeting point in person.',
            'Acérquense, vuelvan a abrir ambas apps y revisen los permisos. Android antiguo puede requerir ubicación. Si falla, acuerden un punto de encuentro en persona.',
          );
        },
      );
      break;
    case 'plan':
      document.querySelector('[for=spot]').textContent = t(
        'A landmark everyone knows',
        'Un lugar que todos reconozcan',
      );
      $('spot').placeholder = t('Choose a spot together', 'Elijan el lugar juntos');
      document.querySelector('[for=when]').textContent = t('Time in Tulum', 'Hora de Tulum');
      frame(
        t('04　 /　 BACKUP PLAN', '04　 /　 PLAN B'),
        t('If we split up…', 'Si nos separamos…'),
        t(
          '<p>Pick a place and time together. This stays on this screen until you save a copy.</p>',
          '<p>Acuerden un lugar y una hora. Los datos se quedan en esta pantalla hasta que guardes una copia.</p>',
        ),
        t('Make my meetup card →', 'Crear mi tarjeta →'),
        () => $('plan').requestSubmit(),
      );
      break;
    case 'card':
      frame(
        t('TULUM　 /　 CREW', 'TULUM　 /　 GRUPO'),
        t('See you there.', 'Ahí nos vemos.'),
        t(
          '<p>Save a copy or take a screenshot for each friend. This works without service.</p>',
          '<p>Guarden una copia o captura en cada teléfono. Se puede consultar sin señal.</p>',
        ),
        t('Save image ↓', 'Guardar imagen ↓'),
        save,
        setup,
        'install',
      );
      drawCard();
      break;
  }
  if (!calm.matches)
    document.querySelector('main').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450 });
  window.scrollTo(0, 0);
  if (scene !== 'night') $('title').focus({ preventScroll: true });
}
$('spot').oninput = () => $('spot').setCustomValidity('');
$('plan').onsubmit = (e) => {
  e.preventDefault();
  if (!$('spot').value.trim()) {
    $('spot').setCustomValidity(t('Choose a landmark.', 'Elige un lugar.'));
    $('spot').reportValidity();
    return;
  }
  go('card');
};
function drawCard() {
  const canvas = $('card'),
    c = canvas.getContext('2d'),
    spot = $('spot').value.trim(),
    time = $('when').value;
  canvas.ariaLabel = spot + ' · ' + time + ' Tulum';
  const grad = c.createRadialGradient(540, 670, 50, 540, 670, 900);
  grad.addColorStop(0, '#185442');
  grad.addColorStop(1, '#010907');
  c.fillStyle = grad;
  c.fillRect(0, 0, 1080, 1440);
  c.strokeStyle = '#d4ff8b33';
  c.lineWidth = 2;
  for (const r of [300, 440, 580, 720]) {
    c.beginPath();
    c.arc(540, 670, r, 0, Math.PI * 2);
    c.stroke();
  }
  c.textAlign = 'center';
  const line = (s, y, size, color = '#fff') => {
    c.fillStyle = color;
    c.font = '500 ' + size + 'px Satoshi, sans-serif';
    c.fillText(s, 540, y, 955);
  };
  line('JOKUH    /    ZAMNA    ·    TULUM', 122, 40, '#d4ff8b');
  line(t('MEET HERE', 'NOS VEMOS AQUÍ'), 410, 36, '#d4ff8b');
  line(time, 655, 204);
  const words = spot.split(/\s+/);
  let row = '',
    y = 798;
  c.font = '500 78px Satoshi, sans-serif';
  for (const word of words) {
    if (row && c.measureText(row + ' ' + word).width > 930) {
      line(row, y, 78);
      row = '';
      y += 90;
    }
    row += (row ? ' ' : '') + word;
  }
  line(row, y, 78);
  line(
    t('Nearby text · Bluetooth on · Jokuh open', 'Chat cercano · Bluetooth activo · Jokuh abierto'),
    1230,
    41,
  );
  line(t('Look for a reply. Range varies.', 'Espera la respuesta. El alcance varía.'), 1305, 37, '#d4ff8b');
}
function save() {
  const a = document.createElement('a');
  a.download = 'Jokuh-Tulum.png';
  a.href = $('card').toDataURL('image/png');
  a.click();
  $('status').textContent = t(
    'If the image didn’t download, take a screenshot.',
    'Si no se descargó, toma una captura.',
  );
}
$('share').onclick = async () => {
  const url = new URL(location.pathname, location.origin);
  if (['localhost', '127.0.0.1'].includes(url.hostname)) {
    $('status').textContent = t(
      'Local preview. Sharing opens after publication.',
      'Vista local. Se podrá compartir después de publicar.',
    );
    return;
  }
  url.searchParams.set('lang', es ? 'es' : 'en');
  try {
    if (navigator.share) return await navigator.share({ title: 'Jokuh · Zamna', url: url.href });
    await navigator.clipboard.writeText(url.href);
    $('status').textContent = t('Link copied.', 'Enlace copiado.');
  } catch (e) {
    if (e.name !== 'AbortError') $('status').textContent = url.href;
  }
};
render();
// Scope stays inside the fan portal. No authentication pages or private data are cached.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./offline.js').catch(() => {});
