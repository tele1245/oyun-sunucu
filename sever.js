// Telefon Tamir Oyunu - Sunucu
const http = require("http");
const fs = require("fs");
const crypto = require("crypto");

const PORT = process.env.PORT || 3000;
const VERI_DOSYASI = __dirname + "/veriler.json";

const KATALOG = {
  tornavida: { ad: "Daha Iyi Tornavida", fiyat: 50, tiklama: 5, saniye: 0 },
  stajyer: { ad: "Stajyer", fiyat: 200, tiklama: 0, saniye: 2 },
  tezgah: { ad: "Ikinci Tezgah", fiyat: 1000, tiklama: 20, saniye: 10 },
  sube: { ad: "Sube Ac", fiyat: 10000, tiklama: 0, saniye: 100 },
  mertphone: { ad: "MertPhone Markasi", fiyat: 1000000, tiklama: 5000, saniye: 5000 },
};

function fiyatHesapla(id, adet) {
  return Math.round(KATALOG[id].fiyat * Math.pow(1.5, adet));
}
function tiklamaDegeri(oyuncu) {
  let deger = 10;
  for (const id in oyuncu.yukseltmeler) deger += KATALOG[id].tiklama * oyuncu.yukseltmeler[id];
  return deger;
}
function saniyeDegeri(oyuncu) {
  let deger = 0;
  for (const id in oyuncu.yukseltmeler) deger += KATALOG[id].saniye * oyuncu.yukseltmeler[id];
  return deger;
}
function pasifKazancEkle(oyuncu) {
  const simdi = Date.now();
  const gecenSaniye = Math.min((simdi - (oyuncu.sonGorulme || simdi)) / 1000, 8 * 3600);
  oyuncu.para += Math.floor(gecenSaniye * saniyeDegeri(oyuncu));
  oyuncu.sonGorulme = simdi;
}

function verileriOku() {
  try { return JSON.parse(fs.readFileSync(VERI_DOSYASI, "utf8")); }
  catch { return { oyuncular: {} }; }
}
function verileriKaydet(v) { fs.writeFileSync(VERI_DOSYASI, JSON.stringify(v, null, 2)); }

function sifreKaristir(sifre, tuz) { return crypto.scryptSync(sifre, tuz, 64).toString("hex"); }

const oturumlar = {};
function yeniToken() { return crypto.randomBytes(32).toString("hex"); }

let bekleyenOyuncu = null;
const maclar = {};
const oyuncununMaci = {};

function macDurumu(mac, ad) {
  const rakip = mac.oyuncular.find((o) => o !== ad);
  const kalan = Math.max(0, Math.ceil((mac.bitis - Date.now()) / 1000));
  return {
    macId: mac.id, rakip, kalanSaniye: kalan,
    seninSkorun: mac.skorlar[ad], rakipSkoru: mac.skorlar[rakip],
    bittiMi: kalan === 0,
  };
}
function maciBitir(mac, veriler) {
  if (mac.odulVerildi) return;
  mac.odulVerildi = true;
  const [a, b] = mac.oyuncular;
  const kazanan = mac.skorlar[a] === mac.skorlar[b] ? null : (mac.skorlar[a] > mac.skorlar[b] ? a : b);
  mac.kazanan = kazanan;
  if (kazanan) {
    veriler.oyuncular[kazanan].kupa += 10;
    veriler.oyuncular[kazanan].para += 500;
    const kaybeden = kazanan === a ? b : a;
    veriler.oyuncular[kaybeden].kupa = Math.max(0, veriler.oyuncular[kaybeden].kupa - 3);
  }
  verileriKaydet(veriler);
}

function cevapGonder(res, kod, nesne) {
  res.writeHead(kod, { "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS" });
  res.end(JSON.stringify(nesne));
}
function govdeOku(req) {
  return new Promise((resolve) => {
    let veri = "";
    req.on("data", (p) => (veri += p));
    req.on("end", () => { try { resolve(JSON.parse(veri || "{}")); } catch { resolve({}); } });
  });
}
function oyuncuBilgisi(o) {
  return { ad: o.ad, para: o.para, yildiz: o.yildiz, tiklama: o.tiklama,
    acilisSayisi: o.acilisSayisi, kupa: o.kupa, yukseltmeler: o.yukseltmeler,
    tiklamaDegeri: tiklamaDegeri(o), saniyeDegeri: saniyeDegeri(o) };
}

const sunucu = http.createServer(async (req, res) => {
  const yol = req.url;
  if (req.method === "OPTIONS") return cevapGonder(res, 200, {});
  if (req.method === "GET" && yol === "/") return cevapGonder(res, 200, { mesaj: "Telefon Tamir sunucusu calisiyor" });

  if (req.method === "POST" && yol === "/kayit") {
    const { ad, sifre } = await govdeOku(req);
    if (!ad || !sifre || sifre.length < 4)
      return cevapGonder(res, 400, { hata: "Ad ve en az 4 harfli sifre lazim" });
    const veriler = verileriOku();
    if (veriler.oyuncular[ad]) return cevapGonder(res, 400, { hata: "Bu ad alinmis" });
    const tuz = crypto.randomBytes(16).toString("hex");
    veriler.oyuncular[ad] = { ad, tuz, sifreHash: sifreKaristir(sifre, tuz),
      para: 0, yildiz: 0, tiklama: 0, acilisSayisi: 0, kupa: 0,
      yukseltmeler: {}, sonGorulme: Date.now(), kayitTarihi: new Date().toISOString() };
    verileriKaydet(veriler);
    return cevapGonder(res, 200, { mesaj: "Kayit oldun, simdi giris yap" });
  }

  if (req.method === "POST" && yol === "/giris") {
    const { ad, sifre } = await govdeOku(req);
    const veriler = verileriOku();
    const oyuncu = veriler.oyuncular[ad];
    if (!oyuncu || sifreKaristir(sifre || "", oyuncu.tuz) !== oyuncu.sifreHash)
      return cevapGonder(res, 401, { hata: "Ad veya sifre yanlis" });
    oyuncu.acilisSayisi += 1;
    pasifKazancEkle(oyuncu);
    verileriKaydet(veriler);
    const token = yeniToken();
    oturumlar[token] = ad;
    return cevapGonder(res, 200, { token, oyuncu: oyuncuBilgisi(oyuncu) });
  }

  const token = (req.headers.authorization || "").replace("Bearer ", "");
  const oyuncuAdi = oturumlar[token];
  if (!oyuncuAdi) return cevapGonder(res, 401, { hata: "Once giris yap" });
  const veriler = verileriOku();
  const oyuncu = veriler.oyuncular[oyuncuAdi];
  pasifKazancEkle(oyuncu);

  if (req.method === "GET" && yol === "/ben") {
    verileriKaydet(veriler);
    return cevapGonder(res, 200, { oyuncu: oyuncuBilgisi(oyuncu) });
  }

  if (req.method === "POST" && yol === "/tikla") {
    oyuncu.tiklama += 1;
    oyuncu.para += tiklamaDegeri(oyuncu);
    verileriKaydet(veriler);
    return cevapGonder(res, 200, { oyuncu: oyuncuBilgisi(oyuncu) });
  }

  if (req.method === "GET" && yol === "/yukseltmeler") {
    const liste = Object.keys(KATALOG).map((id) => ({
      id, ad: KATALOG[id].ad, adet: oyuncu.yukseltmeler[id] || 0,
      fiyat: fiyatHesapla(id, oyuncu.yukseltmeler[id] || 0),
      tiklama: KATALOG[id].tiklama, saniye: KATALOG[id].saniye,
    }));
    return cevapGonder(res, 200, { liste, para: oyuncu.para });
  }

  if (req.method === "POST" && yol === "/satin-al") {
    const { id } = await govdeOku(req);
    if (!KATALOG[id]) return cevapGonder(res, 400, { hata: "Boyle bir yukseltme yok" });
    const adet = oyuncu.yukseltmeler[id] || 0;
    const fiyat = fiyatHesapla(id, adet);
    if (oyuncu.para < fiyat) return cevapGonder(res, 400, { hata: "Paran yetmiyor", fiyat });
    oyuncu.para -= fiyat;
    oyuncu.yukseltmeler[id] = adet + 1;
    verileriKaydet(veriler);
    return cevapGonder(res, 200, { oyuncu: oyuncuBilgisi(oyuncu) });
  }

  if (req.method === "POST" && yol === "/vs-bul") {
    if (oyuncununMaci[oyuncuAdi] && maclar[oyuncununMaci[oyuncuAdi]] &&
        Date.now() < maclar[oyuncununMaci[oyuncuAdi]].bitis)
      return cevapGonder(res, 200, { durum: "mactasin", mac: macDurumu(maclar[oyuncununMaci[oyuncuAdi]], oyuncuAdi) });
    if (bekleyenOyuncu && bekleyenOyuncu !== oyuncuAdi) {
      const mac = { id: yeniToken().slice(0, 8), oyuncular: [bekleyenOyuncu, oyuncuAdi],
        skorlar: { [bekleyenOyuncu]: 0, [oyuncuAdi]: 0 }, bitis: Date.now() + 15000, odulVerildi: false };
      maclar[mac.id] = mac;
      oyuncununMaci[bekleyenOyuncu] = mac.id;
      oyuncununMaci[oyuncuAdi] = mac.id;
      bekleyenOyuncu = null;
      return cevapGonder(res, 200, { durum: "mac-basladi", mac: macDurumu(mac, oyuncuAdi) });
    }
    bekleyenOyuncu = oyuncuAdi;
    return cevapGonder(res, 200, { durum: "rakip-bekleniyor" });
  }

  if (req.method === "POST" && yol === "/vs-tikla") {
    const mac = maclar[oyuncununMaci[oyuncuAdi]];
    if (!mac) return cevapGonder(res, 400, { hata: "Macta degilsin" });
    if (Date.now() < mac.bitis) mac.skorlar[oyuncuAdi] += 1;
    else maciBitir(mac, veriler);
    return cevapGonder(res, 200, { mac: macDurumu(mac, oyuncuAdi), kazanan: mac.kazanan || null });
  }

  if (req.method === "GET" && yol === "/vs-durum") {
    const mac = maclar[oyuncununMaci[oyuncuAdi]];
    if (!mac) return cevapGonder(res, 200, { durum: bekleyenOyuncu === oyuncuAdi ? "rakip-bekleniyor" : "macta-degilsin" });
    if (Date.now() >= mac.bitis) maciBitir(mac, veriler);
    return cevapGonder(res, 200, { durum: "mactasin", mac: macDurumu(mac, oyuncuAdi), kazanan: mac.kazanan || null });
  }

  return cevapGonder(res, 404, { hata: "Boyle bir yol yok" });
});

sunucu.listen(PORT, () => console.log("Sunucu calisiyor: http://localhost:" + PORT));
