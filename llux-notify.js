// ແຈ້ງເຕືອນ OneSignal ສຳລັບໜ້າຜູ້ໃຫ້ບໍລິການ (ແທັກຊີ່, ລົດ, ຫ້ອງ, ທີ່ດິນ)
// ໃຊ້: LluxNotify.login(role, name) ຫຼັງເຂົ້າສູ່ລະບົບສຳເລັດ
// ຕິດ tag role = taxi|car|room|land ແລະ name = ຊື່ຜູ້ໃຫ້ບໍລິການ ເພື່ອໃຫ້ Code.gs ສົ່ງຫາຖືກຄົນ
(function () {
  var APP_ID = "ab31f26a-4291-45f3-838c-1ae71dfa2fb0";
  var cur = null, OS = null, banner = null;
  window.OneSignalDeferred = window.OneSignalDeferred || [];

  function tagIt() {
    if (OS && cur) OS.User.addTags({ role: cur.role, name: cur.name });
  }
  function paint() {
    if (!banner) return;
    var granted = !!(OS && OS.Notifications && OS.Notifications.permission);
    banner.style.display = (cur && !granted) ? "flex" : "none";
  }
  function buildBanner() {
    banner = document.createElement("div");
    banner.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:60;display:none;align-items:center;gap:10px;" +
      "background:#fff;color:#1d2330;border-radius:14px;padding:12px 14px;box-shadow:0 6px 24px rgba(0,0,0,.25);" +
      "font-family:system-ui,-apple-system,'Noto Sans Lao',sans-serif;font-size:14px;line-height:1.5";
    banner.innerHTML = '<span style="flex:1">ເປີດການແຈ້ງເຕືອນເພື່ອຮັບງານໃໝ່ທັນທີ ເຖິງແມ່ນປິດແອັບ</span>' +
      '<button type="button" style="border:0;border-radius:10px;padding:10px 12px;background:#1f8a4c;color:#fff;font-weight:700;cursor:pointer">ເປີດ</button>';
    document.body.appendChild(banner);
    banner.querySelector("button").onclick = async function () {
      try { await OS.Notifications.requestPermission(); } catch (e) {}
      tagIt();
      paint();
    };
    paint();
  }

  window.LluxNotify = {
    login: function (role, name) {
      cur = { role: role, name: name };
      window.OneSignalDeferred.push(function () { tagIt(); paint(); });
    }
  };

  window.OneSignalDeferred.push(async function (os) {
    OS = os;
    try { await os.init({ appId: APP_ID, allowLocalhostAsSecureOrigin: true }); } catch (e) {}
    tagIt();
    if (document.body) buildBanner();
    else document.addEventListener("DOMContentLoaded", buildBanner);
  });
})();
