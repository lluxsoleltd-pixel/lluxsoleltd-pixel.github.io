/* LLUX media uploader: ຮູບ/ວີດິໂອ ອັບຈາກມືຖືຕົງໄປ Google Drive ແບບແບ່ງເປັນສ່ວນ (resumable) */
(function (global) {
  const CHUNK = 8 * 1024 * 1024; // ຕ້ອງເປັນຜົນຄູນ 256 KB
  const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
  const MAX_VIDEO_SECONDS = 180;
  let API = "";

  function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
  async function post(body) {
    const r = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) });
    return r.json();
  }

  // ກວດຄວາມຍາວວີດິໂອຝັ່ງມືຖື
  function videoDuration(file) {
    return new Promise((resolve, reject) => {
      const v = document.createElement("video");
      v.preload = "metadata";
      v.onloadedmetadata = () => { const d = v.duration; URL.revokeObjectURL(v.src); resolve(d); };
      v.onerror = () => { URL.revokeObjectURL(v.src); reject(new Error("video")); };
      v.src = URL.createObjectURL(file);
    });
  }

  // ຫຍໍ້ຮູບໃຫ້ບໍ່ໃຫຍ່ເກີນ (ປະຢັດເນັດ/ພື້ນທີ່)
  function shrinkPhoto(file, max) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob((b) => (b ? resolve(b) : reject(new Error("blob"))), "image/jpeg", 0.85);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("img")); };
      img.src = url;
    });
  }

  // ອັບໂຫຼດ 1 ໄຟລ໌ ຄືນ {fileId, playUrl, imgUrl}
  async function upload(file, kind, onProgress) {
    let blob = file;
    if (kind === "photo") blob = await shrinkPhoto(file, 1600);
    else {
      if (file.size > MAX_VIDEO_BYTES) throw new Error("size");
      const dur = await videoDuration(file);
      if (!(dur > 0) || dur > MAX_VIDEO_SECONDS) throw new Error("duration");
    }
    const mime = kind === "photo" ? "image/jpeg" : (file.type || "video/mp4");
    const sess = await post({ type: "mediasession", kind: kind, size: blob.size, mime: mime });
    if (!sess || !sess.ok) throw new Error(sess && sess.reason || "session");

    const total = blob.size;
    let start = 0, fails = 0, last = null;
    while (start < total) {
      const end = Math.min(start + CHUNK, total);
      try {
        const r = await fetch(sess.uploadUrl, {
          method: "PUT",
          headers: { "Content-Range": "bytes " + start + "-" + (end - 1) + "/" + total },
          body: blob.slice(start, end)
        });
        if (r.status === 200 || r.status === 201) { last = await r.json(); start = total; break; }
        if (r.status !== 308) throw new Error("status " + r.status);
        const range = r.headers.get("Range"); // "bytes=0-N"
        start = range ? parseInt(range.split("-")[1], 10) + 1 : start + (end - start);
        fails = 0;
      } catch (e) {
        if (++fails > 4) throw new Error("network");
        await sleep(1500 * fails);
        // ຖາມເຊີບເວີວ່າໄດ້ຮັບເທົ່າໃດແລ້ວ
        try {
          const q = await fetch(sess.uploadUrl, { method: "PUT", headers: { "Content-Range": "bytes */" + total } });
          if (q.status === 200 || q.status === 201) { last = await q.json(); start = total; break; }
          const range = q.headers.get("Range");
          start = range ? parseInt(range.split("-")[1], 10) + 1 : 0;
        } catch (e2) { /* ລອງໃໝ່ຮອບຕໍ່ໄປ */ }
      }
      if (onProgress) onProgress(Math.min(1, start / total));
    }
    if (!last || !last.id) throw new Error("incomplete");
    const done = await post({ type: "mediadone", fileId: last.id });
    if (!done || !done.ok) throw new Error("done");
    if (onProgress) onProgress(1);
    return { fileId: done.fileId, playUrl: done.playUrl, imgUrl: done.imgUrl };
  }

  global.LluxMedia = {
    init: function (apiUrl) { API = apiUrl; },
    upload: upload,
    MAX_VIDEO_BYTES: MAX_VIDEO_BYTES,
    MAX_VIDEO_SECONDS: MAX_VIDEO_SECONDS
  };
})(window);
