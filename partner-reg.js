// ແຖບ "ເຂົ້າສູ່ລະບົບ / ລົງທະບຽນໃໝ່" ສຳລັບໜ້າເຈົ້າຂອງ (ໃຊ້ຮ່ວມກັນທຸກປ່ອງ)
// ໃຊ້: <script src="partner-reg.js" data-service="rider" defer></script>
// ຕ້ອງມີປຸ່ມ #btnLogin ຢູ່ໃນກ່ອງເຂົ້າສູ່ລະບົບ
(function () {
  var script = document.currentScript;
  var service = (script && script.getAttribute('data-service')) || '';
  var btn = document.getElementById('btnLogin');
  if (!btn) return;
  var card = btn.closest('.card') || btn.parentElement;

  var style = document.createElement('style');
  style.textContent =
    '.pr-off{display:none !important}' +
    '.pr-tabs{display:flex;gap:8px;margin:0 0 12px}' +
    '.pr-tabs button{flex:1;padding:12px;border-radius:12px;border:2px solid rgba(255,255,255,.35);background:transparent;color:#fff;font-weight:700;font-size:15px;cursor:pointer}' +
    '.pr-tabs button.on{background:#fff;color:#1d2330;border-color:#fff}' +
    '.pr-reg{width:100%;margin-bottom:16px}' +
    '.pr-reg iframe{width:100%;border:0;display:block;min-height:600px;background:transparent}';
  document.head.appendChild(style);

  var tabs = document.createElement('div');
  tabs.className = 'pr-tabs';
  tabs.innerHTML = '<button type="button" data-m="login" class="on">ເຂົ້າສູ່ລະບົບ</button>' +
                   '<button type="button" data-m="reg">ລົງທະບຽນໃໝ່</button>';
  card.parentNode.insertBefore(tabs, card);

  var wrap = document.createElement('div');
  wrap.className = 'pr-reg';
  wrap.style.display = 'none';
  card.parentNode.insertBefore(wrap, card.nextSibling);

  var frame = null;
  var mode = 'login';

  // ໂດຍແອັບ: ຖ້າກ່ອງເຂົ້າສູ່ລະບົບຖືກເຊື່ອງຫຼັງເຂົ້າລະບົບແລ້ວ ແຖບນີ້ກໍເຊື່ອງຕາມ
  function appHidden() {
    if (card.classList.contains('pr-off')) return false;
    return window.getComputedStyle(card).display === 'none';
  }

  function sync() {
    var hidden = appHidden();
    tabs.style.display = hidden ? 'none' : '';
    wrap.style.display = (!hidden && mode === 'reg') ? '' : 'none';
    card.classList.toggle('pr-off', mode === 'reg' && !hidden);
    var bs = tabs.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].getAttribute('data-m') === mode);
  }

  function ensureFrame() {
    if (frame) return;
    frame = document.createElement('iframe');
    frame.src = 'register.html?service=' + encodeURIComponent(service) + '&embed=1';
    frame.setAttribute('title', 'ລົງທະບຽນເຈົ້າຂອງ');
    wrap.appendChild(frame);
  }

  tabs.addEventListener('click', function (ev) {
    var b = ev.target.closest('button[data-m]');
    if (!b) return;
    mode = b.getAttribute('data-m');
    if (mode === 'reg') ensureFrame();
    sync();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // ຄວາມສູງ iframe ຕາມເນື້ອຫາຈາກ register.html
  window.addEventListener('message', function (ev) {
    if (!frame || ev.source !== frame.contentWindow) return;
    var d = ev.data || {};
    if (d.type === 'llux-reg-h' && d.h) frame.style.height = (d.h + 20) + 'px';
  });

  new MutationObserver(sync).observe(card, { attributes: true, attributeFilter: ['class', 'style'] });
  sync();
})();
