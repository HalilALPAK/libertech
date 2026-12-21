/* FİRMA Diş Deposu — katalog, sepet, puan ve yorumlar.
   Veriler tarayıcıda (localStorage) tutulur; sunucu bağlandığında Depo nesnesi değiştirilecek. */
(function () {
  "use strict";

  const { kategoriler, urunler } = window.KATALOG;
  const katHarita = Object.fromEntries(kategoriler.map(k => [k.id, k]));
  const urunHarita = Object.fromEntries(urunler.map(u => [u.id, u]));
  // Siparişlerin WhatsApp ile iletileceği numara (ülke kodu ile, yalnızca rakam)
  const WHATSAPP_NO = "905467639463";
  const KARGO_UCRETI = 150, UCRETSIZ_KARGO_SINIRI = 2500;
  const ANAHTAR = { sepet: "firma_sepet", yorum: "firma_yorumlar", siparis: "firma_siparisler" };
  const $ = (s, el = document) => el.querySelector(s);
  // Görseli olmayan ürünler için sade, tek renk yer tutucu
  const YER_TUTUCU = `<div class="yer-tutucu"><svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M24 11c-3-2.5-7.5-3.2-10.5-1.4C9.6 12 9.2 17 10.5 21.5c1.2 4.2 2 8.4 2.6 12.6.4 3 1.4 5.9 3.6 5.9 2.5 0 2.9-4.2 3.4-7 .4-2.3 1.7-3.5 3.9-3.5s3.5 1.2 3.9 3.5c.5 2.8.9 7 3.4 7 2.2 0 3.2-2.9 3.6-5.9.6-4.2 1.4-8.4 2.6-12.6 1.3-4.5.9-9.5-3-11.9C31.5 7.8 27 8.5 24 11z"/></svg><span>Görsel hazırlanıyor</span></div>`;
  window.__yerTutucu = YER_TUTUCU;
  const SEPET_KUCUK = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.3"/><circle cx="18" cy="20" r="1.3"/><path d="M2 3h3l2.6 12.2a1.6 1.6 0 0 0 1.6 1.3h8.7a1.6 1.6 0 0 0 1.6-1.2L21.5 7H6"/></svg>`;
  const SEPET_IKON =`<svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.3"/><circle cx="18" cy="20" r="1.3"/><path d="M2 3h3l2.6 12.2a1.6 1.6 0 0 0 1.6 1.3h8.7a1.6 1.6 0 0 0 1.6-1.2L21.5 7H6"/></svg>`;
  const WP_IKON = `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4c-1-1.6-1.5-3.4-1.5-5.2C2.2 6.6 6.6 2.2 12 2.2c2.6 0 5.1 1 6.9 2.9 1.8 1.8 2.9 4.3 2.9 6.9 0 5.4-4.4 9.8-9.8 9.8zm8.4-18.2C18.2 1.3 15.2 0 12 0 5.4 0 .1 5.3.1 11.9c0 2.1.6 4.1 1.6 5.9L0 24l6.3-1.7c1.7.9 3.7 1.4 5.7 1.4 6.6 0 11.9-5.3 11.9-11.9 0-3.2-1.2-6.2-3.5-8.4z"/></svg>`;

  // ---------- Depolama ----------
  const Depo = {
    oku(k, v) { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch { return v; } },
    yaz(k, v) { localStorage.setItem(k, JSON.stringify(v)); },
  };

  let sepet = Depo.oku(ANAHTAR.sepet, {});          // { urunId: adet }
  let yorumlar = Depo.oku(ANAHTAR.yorum, {});       // { urunId: [{id, ad, puan, metin, tarih}] }
  for (const id of Object.keys(sepet)) if (!urunHarita[id]) delete sepet[id];

  const durum = { kat: "", ara: "", sirala: "onerilen" };

  // ---------- Yardımcılar ----------
  const tl = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 2 });
  const para = n => tl.format(n);
  const kacis = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const normal = s => s.toLocaleLowerCase("tr-TR").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i");

  function puanBilgi(id) {
    const l = yorumlar[id] || [];
    const ort = l.length ? l.reduce((a, y) => a + y.puan, 0) / l.length : 0;
    return { ort, sayi: l.length };
  }
  function yildizHTML(ort, sayi, kucuk) {
    const yuzde = Math.max(0, Math.min(100, (ort / 5) * 100));
    const metin = sayi ? `${ort.toFixed(1).replace(".", ",")} (${sayi})` : (kucuk ? "Henüz puan yok" : "Henüz değerlendirme yok");
    return `<span class="yildizlar" title="${sayi ? ort.toFixed(1) + " / 5" : "Puan yok"}">
      <span class="yildiz-dizi" aria-hidden="true">★★★★★<span class="dolu" style="width:${yuzde}%">★★★★★</span></span><span class="${sayi ? "" : "puan-yok"}">${metin}</span></span>`;
  }
  function gorselHTML(u, alt) {
    return u.gorsel
      ? `<img src="${u.gorsel}" alt="${kacis(alt ?? u.ad)}" loading="lazy" onerror="this.outerHTML=window.__yerTutucu">`
      : YER_TUTUCU;
  }
  function adetHTML(id, adet) {
    return `<div class="adet" data-id="${id}">
      <button type="button" data-islem="azalt" aria-label="Azalt">−</button>
      <input type="number" min="0" max="999" value="${adet}" data-islem="adet" aria-label="Adet">
      <button type="button" data-islem="artir" aria-label="Artır">+</button></div>`;
  }
  let bildirimZaman;
  function bildir(m) {
    const b = $("#bildirim"); b.textContent = m; b.classList.add("goster");
    clearTimeout(bildirimZaman); bildirimZaman = setTimeout(() => b.classList.remove("goster"), 2200);
  }

  // ---------- Sepet ----------
  function sepetKaydet() { Depo.yaz(ANAHTAR.sepet, sepet); }
  function sepetAyarla(id, adet, sessiz) {
    adet = Math.max(0, Math.min(999, Math.floor(Number(adet) || 0)));
    const once = sepet[id] || 0;
    if (adet === 0) delete sepet[id]; else sepet[id] = adet;
    sepetKaydet();
    if (!sessiz) {
      if (adet === 0 && once > 0) bildir("Ürün sepetten kaldırıldı");
      else if (adet > once && once === 0) bildir("Sepete eklendi: " + urunHarita[id].ad);
    }
    guncelleHerYer(id);
  }
  function sepetEkle(id, n = 1) { sepetAyarla(id, (sepet[id] || 0) + n); }
  function sepetToplam() {
    let adet = 0, tutar = 0;
    for (const [id, n] of Object.entries(sepet)) { adet += n; tutar += urunHarita[id].fiyat * n; }
    return { adet, tutar };
  }
  function rozetGuncelle() {
    const r = $("#sepetAdet"); const yeni = String(sepetToplam().adet);
    if (r.textContent !== yeni) { r.textContent = yeni; r.classList.remove("zipla"); void r.offsetWidth; r.classList.add("zipla"); }
  }

  // ---------- Kategori listesi ----------
  function kategorileriCiz() {
    const say = id => id ? urunler.filter(u => u.kat === id).length : urunler.length;
    const ogeler = [{ id: "", ad: "Tüm Ürünler" }, ...kategoriler];
    $("#kategoriler").innerHTML = ogeler.map(k =>
      `<li><button data-kat="${k.id}" class="${durum.kat === k.id ? "aktif" : ""}">${kacis(k.ad)}<span class="sayi">${say(k.id)}</span></button></li>`).join("");
    $("#kategoriSerit").innerHTML = ogeler.map(k =>
      `<button data-kat="${k.id}" class="${durum.kat === k.id ? "aktif" : ""}">${kacis(k.ad)}</button>`).join("");
  }

  // ---------- Ürün ızgarası ----------
  function filtrele() {
    const q = normal(durum.ara.trim());
    let l = urunler.filter(u => (!durum.kat || u.kat === durum.kat) &&
      (!q || normal(u.ad + " " + u.aciklama + " " + katHarita[u.kat].ad).includes(q)));
    const p = u => puanBilgi(u.id);
    const s = {
      "fiyat-artan": (a, b) => a.fiyat - b.fiyat,
      "fiyat-azalan": (a, b) => b.fiyat - a.fiyat,
      "puan": (a, b) => p(b).ort - p(a).ort || p(b).sayi - p(a).sayi,
      "yorum": (a, b) => p(b).sayi - p(a).sayi,
      "ad": (a, b) => a.ad.localeCompare(b.ad, "tr"),
    }[durum.sirala];
    if (s) l = [...l].sort(s);
    return l;
  }
  function kartAlt(u) {
    const n = sepet[u.id] || 0;
    return `<div class="fiyat">${para(u.fiyat)}<small>/ ${kacis(u.birim)}</small></div>` +
      (n ? adetHTML(u.id, n) : `<button class="btn btn-ana" data-islem="ekle" data-id="${u.id}">Sepete Ekle</button>`);
  }
  function urunleriCiz() {
    const l = filtrele();
    $("#baslik").textContent = durum.kat ? katHarita[durum.kat].ad : (durum.ara ? "Arama sonuçları" : "Tüm Ürünler");
    $("#sonucSayi").textContent = `${l.length} ürün`;
    $("#urunler").innerHTML = l.length ? l.map(u => {
      const pb = puanBilgi(u.id);
      return `<article class="kart" data-kart="${u.id}">
        <button class="kart-gorsel" data-detay="${u.id}" aria-label="${kacis(u.ad)} detayını aç">${gorselHTML(u)}</button>
        <div class="kart-govde">
          <span class="kart-kat">${kacis(katHarita[u.kat].ad)}</span>
          <button class="kart-ad" data-detay="${u.id}">${kacis(u.ad)}</button>
          <span data-puan="${u.id}">${yildizHTML(pb.ort, pb.sayi, true)}</span>
          <div class="kart-alt" data-kartalt="${u.id}">${kartAlt(u)}</div>
        </div></article>`;
    }).join("") : `<div class="bos">Aramanıza uygun ürün bulunamadı.</div>`;
  }

  // Sadece değişen yerleri güncelle (odak kaybolmasın diye tüm ızgarayı yeniden çizmiyoruz)
  function guncelleHerYer(id) {
    rozetGuncelle();
    const u = urunHarita[id];
    const alt = document.querySelector(`[data-kartalt="${id}"]`);
    if (alt) {
      const inp = alt.querySelector(".adet input");
      if (inp && sepet[id]) inp.value = sepet[id];   // adet kutusu zaten var: sadece değeri güncelle
      else alt.innerHTML = kartAlt(u);
    }
    const pb = puanBilgi(id);
    document.querySelectorAll(`[data-puan="${id}"]`).forEach(el => el.innerHTML = yildizHTML(pb.ort, pb.sayi, true));
    if (!$("#detayPerde").hidden && acikDetay === id) detaySatinGuncelle();
    if (!$("#sepetPerde").hidden && sepetGorunum === "liste") sepetCiz();
  }

  // ---------- Ürün detayı + yorumlar ----------
  let acikDetay = null, secilenPuan = 0;
  function detayAc(id) {
    acikDetay = id; secilenPuan = 0;
    detayCiz();
    $("#detayPerde").hidden = false;
    document.body.style.overflow = "hidden";
    history.replaceState(null, "", "#urun=" + id);
  }
  function detaySatinGuncelle() {
    const n = sepet[acikDetay] || 0;
    $("#detaySatin").innerHTML = n
      ? `${adetHTML(acikDetay, n)}<button class="btn btn-ikincil" data-islem="sepete-git">${SEPET_KUCUK} Sepete git (${n})</button>`
      : `<button class="btn btn-ana" data-islem="ekle" data-id="${acikDetay}">Sepete Ekle</button>`;
  }
  function detayCiz() {
    const u = urunHarita[acikDetay];
    const k = u.kaynak;
    $("#detayIcerik").innerHTML = `
      <div class="detay">
        <div>
          <div class="detay-gorsel">${gorselHTML(u)}</div>
          ${k ? `<div class="kaynak">Temsili görsel: <a href="${kacis(k.sayfa)}" target="_blank" rel="noopener">${kacis(k.baslik)}</a>${k.yazar ? " — " + kacis(k.yazar) : ""}${k.lisans ? " · " + kacis(k.lisans) : ""} (Wikimedia Commons)</div>` : ""}
        </div>
        <div>
          <span class="etiket">${kacis(katHarita[u.kat].ad)}</span>
          <h2 id="detayAd">${kacis(u.ad)}</h2>
          <span data-puan="${u.id}">${yildizHTML(puanBilgi(u.id).ort, puanBilgi(u.id).sayi)}</span>
          <div class="fiyat">${para(u.fiyat)} <small>/ ${kacis(u.birim)} · KDV dahil</small></div>
          <p class="aciklama">${kacis(u.aciklama)}</p>
          <div class="detay-satin" id="detaySatin"></div>
        </div>
      </div>
      <section class="yorumlar" id="yorumBolumu"></section>`;
    detaySatinGuncelle();
    yorumlariCiz();
  }
  function yorumlariCiz() {
    const id = acikDetay;
    const l = (yorumlar[id] || []).slice().sort((a, b) => b.tarih - a.tarih);
    const pb = puanBilgi(id);
    const dag = [5, 4, 3, 2, 1].map(p => ({ p, n: l.filter(y => y.puan === p).length }));
    const tarih = t => new Date(t).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
    $("#yorumBolumu").innerHTML = `
      <h3>Değerlendirmeler</h3>
      ${l.length ? `<div class="yorum-ozet">
          <div class="ort"><b>${pb.ort.toFixed(1).replace(".", ",")}</b>${yildizHTML(pb.ort, 0, true).replace("Henüz puan yok", "")}<div class="soluk kucuk">${pb.sayi} değerlendirme</div></div>
          <div class="dagilim">${dag.map(d => `<div class="dagilim-satir"><span>${d.p} ★</span><div class="cubuk"><span style="width:${(d.n / l.length) * 100}%"></span></div><span>${d.n}</span></div>`).join("")}</div>
        </div>` : `<p class="soluk">Bu ürün için henüz değerlendirme yapılmamış. İlk yorumu siz yazın.</p>`}
      <div class="yorum-listesi">${l.map(y => `
        <div class="yorum">
          <div class="yorum-ust"><b>${kacis(y.ad)}</b>${yildizHTML(y.puan, 0, true).replace("Henüz puan yok", "")}<span class="soluk kucuk">${tarih(y.tarih)}</span>
            ${y.benim ? `<button class="sil" data-islem="yorum-sil" data-yid="${y.id}">Sil</button>` : ""}</div>
          ${y.metin ? `<p>${kacis(y.metin)}</p>` : ""}
        </div>`).join("")}</div>
      <form class="yorum-form" id="yorumForm" novalidate>
        <h4>Ürünü değerlendirin</h4>
        <div class="puan-sec" role="radiogroup" aria-label="Puan">${[1, 2, 3, 4, 5].map(p =>
          `<button type="button" role="radio" aria-checked="${p === secilenPuan}" aria-label="${p} yıldız" data-puan-sec="${p}" class="${p <= secilenPuan ? "secili" : ""}">★</button>`).join("")}</div>
        <input name="ad" maxlength="60" placeholder="Adınız / Klinik adı" required>
        <textarea name="metin" maxlength="1000" placeholder="Ürünle ilgili deneyiminizi paylaşın (isteğe bağlı)"></textarea>
        <div class="hata" id="yorumHata"></div>
        <button class="btn btn-ana" type="submit">Yorumu Gönder</button>
      </form>`;
  }
  function puanSecGoster(p) {
    document.querySelectorAll("[data-puan-sec]").forEach(b => {
      const v = Number(b.dataset.puanSec);
      b.classList.toggle("secili", v <= p); b.setAttribute("aria-checked", String(v === secilenPuan));
    });
  }
  function yorumGonder(form) {
    const ad = form.ad.value.trim(), metin = form.metin.value.trim();
    const hata = $("#yorumHata");
    if (!secilenPuan) { hata.textContent = "Lütfen 1–5 arası bir puan seçin."; return; }
    if (ad.length < 2) { hata.textContent = "Lütfen adınızı yazın."; form.ad.focus(); return; }
    const l = yorumlar[acikDetay] || (yorumlar[acikDetay] = []);
    l.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ad, puan: secilenPuan, metin, tarih: Date.now(), benim: true });
    Depo.yaz(ANAHTAR.yorum, yorumlar);
    secilenPuan = 0;
    bildir("Değerlendirmeniz için teşekkürler!");
    yorumlariCiz(); guncelleHerYer(acikDetay);
  }
  function yorumSil(yid) {
    if (!confirm("Bu yorumu silmek istiyor musunuz?")) return;
    yorumlar[acikDetay] = (yorumlar[acikDetay] || []).filter(y => y.id !== yid);
    Depo.yaz(ANAHTAR.yorum, yorumlar);
    yorumlariCiz(); guncelleHerYer(acikDetay);
  }

  // ---------- Sepet çekmecesi ----------
  let sepetGorunum = "liste";
  function sepetAc() { sepetGorunum = "liste"; sepetCiz(); $("#sepetPerde").hidden = false; document.body.style.overflow = "hidden"; }
  function sepetCiz() {
    const kalemler = Object.entries(sepet);
    const { adet, tutar } = sepetToplam();
    const govde = $("#sepetIcerik"), alt = $("#sepetAlt");
    if (sepetGorunum === "basari") return;
    if (!kalemler.length) {
      govde.innerHTML = `<div class="sepet-bos">${SEPET_IKON}<p>Sepetiniz boş.</p></div>`;
      alt.innerHTML = `<button class="btn btn-cizgi btn-genis" data-kapat>Alışverişe devam et</button>`;
      return;
    }
    govde.innerHTML = kalemler.map(([id, n]) => {
      const u = urunHarita[id];
      return `<div class="sepet-kalem">
        ${gorselHTML(u, "")}
        <div>
          <div class="ad">${kacis(u.ad)}</div>
          <div class="soluk kucuk">${para(u.fiyat)} / ${kacis(u.birim)}</div>
          <div class="satir">${adetHTML(id, n)}<b>${para(u.fiyat * n)}</b></div>
          <button class="kaldir" data-islem="kaldir" data-id="${id}"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>Kaldır</button>
        </div></div>`;
    }).join("");
    const kdv = tutar - tutar / 1.2;
    alt.innerHTML = `
      <div class="toplam-satir"><span>Ürünler (${adet} adet)</span><span>${para(tutar)}</span></div>
      <div class="toplam-satir soluk kucuk"><span>İçerdiği KDV (%20)</span><span>${para(kdv)}</span></div>
      <div class="toplam-satir"><span>Kargo</span><span>${tutar >= UCRETSIZ_KARGO_SINIRI ? "Ücretsiz" : para(KARGO_UCRETI)}</span></div>
      <div class="toplam-satir buyuk"><span>Toplam</span><span>${para(tutar + (tutar >= UCRETSIZ_KARGO_SINIRI ? 0 : KARGO_UCRETI))}</span></div>
      ${tutar < UCRETSIZ_KARGO_SINIRI ? `<div class="soluk kucuk">${para(UCRETSIZ_KARGO_SINIRI - tutar)} daha ekleyin, kargo ücretsiz olsun.</div>` : ""}
      <button class="btn btn-wp btn-genis" data-islem="odeme">${WP_IKON}<span class="btn-iki"><b>Sepeti Onayla</b><small>WhatsApp ile sipariş ver</small></span></button>
      <button class="btn btn-sil" data-islem="sepeti-bosalt">Sepeti boşalt</button>`;
  }
  // Sepet onaylanınca: ara form yok, doğrudan WhatsApp hazır mesajla açılır
  function siparisGonder() {
    if (!Object.keys(sepet).length) return;
    const { tutar } = sepetToplam();
    const kargo = tutar >= UCRETSIZ_KARGO_SINIRI ? 0 : KARGO_UCRETI;
    const no = "FRM-" + Date.now().toString().slice(-8);
    const kalemler = { ...sepet };
    const siparisler = Depo.oku(ANAHTAR.siparis, []);
    siparisler.push({ no, tarih: new Date().toISOString(), kalemler, tutar, kargo });
    Depo.yaz(ANAHTAR.siparis, siparisler);
    const wpUrl = "https://wa.me/" + WHATSAPP_NO + "?text=" + encodeURIComponent(whatsappMesaji(no, kalemler, tutar, kargo));
    const pencere = window.open(wpUrl, "_blank");
    if (pencere) pencere.opener = null;
    sepet = {}; sepetKaydet();
    sepetGorunum = "basari";
    $("#sepetIcerik").innerHTML = `<div class="basari"><span class="basari-isaret"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><h3>Sipariş mesajınız hazır</h3><p>Sipariş no: <b>${no}</b></p>
      <p class="soluk">WhatsApp ${pencere ? "yeni sekmede açıldı" : "açılamadı"}. Siparişin bize ulaşması için açılan sohbette mesajı <b>gönder</b>meniz gerekir.</p>
      <a class="btn btn-wp btn-genis" href="${kacis(wpUrl)}" target="_blank" rel="noopener">${WP_IKON} WhatsApp'ı ${pencere ? "tekrar " : ""}aç</a></div>`;
    $("#sepetAlt").innerHTML = `<button class="btn btn-cizgi btn-genis" data-kapat>Alışverişe devam et</button>`;
    rozetGuncelle(); urunleriCiz();
  }

  // WhatsApp şablon mesajı: sepetteki ürünler ve adetleri
  function whatsappMesaji(no, kalemler, tutar, kargo) {
    const satirlar = Object.entries(kalemler).map(([id, n], i) => {
      const u = urunHarita[id];
      const miktar = u.birim === "adet" ? `${n} adet` : `${n} × ${u.birim}`;
      return `${i + 1}) ${u.ad}\n    Adet: ${miktar} — ${para(u.fiyat * n)}`;
    });
    return [
      "Merhaba, FİRMA web sitesinden aşağıdaki ürünleri sipariş etmek istiyorum:",
      "",
      ...satirlar,
      "",
      `*Toplam (KDV dahil, kargo ${kargo ? para(kargo) : "ücretsiz"}): ${para(tutar + kargo)}*`,
      `Sipariş No: ${no}`,
    ].join("\n");
  }

  // ---------- Kapatma ----------
  function kapat(perde) {
    perde.hidden = true;
    if ($("#detayPerde").hidden && $("#sepetPerde").hidden) document.body.style.overflow = "";
    if (perde.id === "detayPerde") { acikDetay = null; history.replaceState(null, "", location.pathname + location.search); }
  }

  // ---------- Olaylar ----------
  document.addEventListener("click", e => {
    const t = e.target.closest("button, a, .perde");
    if (!t) return;
    if (t.classList.contains("perde")) { if (e.target === t) kapat(t); return; }
    if (t.hasAttribute("data-kapat")) { kapat(t.closest(".perde")); return; }
    if (t.dataset.kat !== undefined) {
      e.preventDefault();
      durum.kat = t.dataset.kat;
      if (t.classList.contains("logo")) { durum.ara = ""; $("#arama").value = ""; }
      kategorileriCiz(); urunleriCiz();
      // Seçili kategori şeritte görünür olsun (telefon/tablet)
      const serit = $("#kategoriSerit"), aktif = serit.querySelector(".aktif");
      if (aktif && serit.offsetParent) serit.scrollTo({ left: aktif.offsetLeft - serit.clientWidth / 2 + aktif.offsetWidth / 2, behavior: "smooth" });
      // Sayfayı en tepeye değil, ürün listesinin başına getir
      const hedef = t.classList.contains("logo") ? 0
        : $(".icerik").getBoundingClientRect().top + window.scrollY - $(".ust").offsetHeight - 12;
      if (window.scrollY > hedef) window.scrollTo({ top: hedef, behavior: "smooth" });
      return;
    }
    if (t.dataset.detay) { detayAc(t.dataset.detay); return; }
    if (t.dataset.puanSec) { secilenPuan = Number(t.dataset.puanSec); puanSecGoster(secilenPuan); $("#yorumHata").textContent = ""; return; }
    const islem = t.dataset.islem;
    if (!islem) return;
    const kutu = t.closest(".adet");
    const id = t.dataset.id || (kutu && kutu.dataset.id);
    switch (islem) {
      case "ekle": sepetEkle(id); break;
      case "artir": sepetAyarla(id, (sepet[id] || 0) + 1, true); break;
      case "azalt": sepetAyarla(id, (sepet[id] || 0) - 1); break;
      case "kaldir": sepetAyarla(id, 0); break;
      case "sepete-git": kapat($("#detayPerde")); sepetAc(); break;
      case "odeme": siparisGonder(); break;
      case "sepete-don": sepetGorunum = "liste"; sepetCiz(); break;
      case "sepeti-bosalt":
        if (confirm("Sepetteki tüm ürünler kaldırılsın mı?")) { sepet = {}; sepetKaydet(); rozetGuncelle(); urunleriCiz(); sepetCiz(); }
        break;
      case "yorum-sil": yorumSil(t.dataset.yid); break;
    }
  });
  document.addEventListener("change", e => {
    if (e.target.dataset.islem === "adet") {
      const id = e.target.closest(".adet").dataset.id;
      sepetAyarla(id, e.target.value);
    }
  });
  document.addEventListener("mouseover", e => { const b = e.target.closest("[data-puan-sec]"); if (b) puanSecGoster(Number(b.dataset.puanSec)); });
  document.addEventListener("mouseout", e => { if (e.target.closest(".puan-sec")) puanSecGoster(secilenPuan); });
  document.addEventListener("submit", e => {
    e.preventDefault();
    if (e.target.id === "yorumForm") yorumGonder(e.target);
  });
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (!$("#detayPerde").hidden) kapat($("#detayPerde"));
    else if (!$("#sepetPerde").hidden) kapat($("#sepetPerde"));
  });
  $("#sepetAc").addEventListener("click", sepetAc);
  let araZaman;
  $("#arama").addEventListener("input", e => {
    clearTimeout(araZaman);
    araZaman = setTimeout(() => { durum.ara = e.target.value; urunleriCiz(); }, 150);
  });
  $("#sirala").addEventListener("change", e => { durum.sirala = e.target.value; urunleriCiz(); });
  // Başka sekmede sepet/yorum değişirse senkronla
  window.addEventListener("storage", e => {
    if (e.key === ANAHTAR.sepet) sepet = Depo.oku(ANAHTAR.sepet, {});
    else if (e.key === ANAHTAR.yorum) yorumlar = Depo.oku(ANAHTAR.yorum, {});
    else return;
    rozetGuncelle(); urunleriCiz();
    if (acikDetay) detayCiz();
    if (!$("#sepetPerde").hidden) sepetCiz();
  });

  // ---------- Başlat ----------
  $("#ozetUrun").textContent = `${urunler.length} ürün`;
  $("#ozetKat").textContent = `${kategoriler.length} kategoride`;
  kategorileriCiz(); urunleriCiz(); rozetGuncelle();
  const m = location.hash.match(/^#urun=([\w-]+)/);
  if (m && urunHarita[m[1]]) detayAc(m[1]);
})();
