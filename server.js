// Telefon Tamir Oyunu - Sunucu (【entity-MongoDB¦canonical_name=MongoDB】 kasali)
const http = require("http");
const crypto = require("crypto");
const { MongoClient } = require("【entity-mongodb¦canonical_name=MongoDB】");

const PORT = process.env.PORT || 3000;
const ADMIN_ADI = "MertTech";

const KATALOG = {
  tornavida:        { ad:"Daha Iyi Tornavida", fiyat:50, tiklama:5, saniye:0, aciklama:"Tikir tikir tamir." },
  stajyer:          { ad:"Stajyer", fiyat:200, tiklama:0, saniye:2, aciklama:"Sen yokken de calisir." },
  acmaSeti:         { ad:"Telefon Acma Seti", fiyat:600, tiklama:15, saniye:0, aciklama:"Kapaklari catlatmadan ac." },
  ekranDegistirme:  { ad:"Ekran Degistirme", fiyat:1500, tiklama:0, saniye:12, aciklama:"Kirik ekranlar sende." },
  bilgisayar:       { ad:"Tamir Bilgisayari", fiyat:4000, tiklama:40, saniye:0, aciklama:"ROM atma, resetleme." },
  lehim:            { ad:"Lehim Istasyonu", fiyat:10000, tiklama:0, saniye:60, aciklama:"Anakart tamiri." },
  sarjSoketi:       { ad:"Sarj Soketi Stogu", fiyat:25000, tiklama:120, saniye:0, aciklama:"Herkesin soketi bozuk." },
  yedekBatarya:     { ad:"Yedek Batarya Stogu", fiyat:60000, tiklama:0, saniye:300, aciklama:"Batarya degisimi sende." },
  romServisi:       { ad:"ROM Atma Servisi", fiyat:150000, tiklama:350, saniye:0, aciklama:"Yazilim isleri." },
  ikinciTezgah:     { ad:"Ikinci Tezgah", fiyat:400000, tiklama:0, saniye:1200, aciklama:"Iki musteri birden." },
  hardReset:        { ad:"Hard Reset Ustaligi", fiyat:1000000, tiklama:1200, saniye:0, aciklama:"Sifreyi unutanlar sende." },
  anakart:          { ad:"Anakart Laboratuvari", fiyat:3000000, tiklama:0, saniye:6000, aciklama:"Mikroskop altinda tamir." },
  reklam:           { ad:"Reklam Panosu", fiyat:8000000, tiklama:4000, saniye:0, aciklama:"Butun mahalle seni taniyor." },
  buyukTezgah:      { ad:"Buyuk Tezgah", fiyat:20000000, tiklama:0, saniye:30000, aciklama:"TV bile sigiyor." },
  sube:             { ad:"Sube Ac", fiyat:60000000, tiklama:15000, saniye:0, aciklama:"Ikinci dukkan." },
  servisMinibusu:   { ad:"Servis Minibusu", fiyat:180000000, tiklama:0, saniye:150000, aciklama:"Evden al, tamir et, gotur." },
  yedekParcaDeposu: { ad:"Yedek Parca Deposu", fiyat:500000000, tiklama:60000, saniye:0, aciklama:"Parca sikintisi yok." },
  teknolojiMagazasi: { ad:"Teknoloji Magazasi", fiyat:1500000000, tiklama:0, saniye:800000, aciklama:"Satis da var artik." },
  yedekParcaFabrikasi:{ ad:"Yedek Parca Fabrikasi", fiyat:5000000000, tiklama:250000, saniye:0, aciklama:"Parcayi kendin uret." },
  mertphone:        { ad:"MertPhone Markasi", fiyat:20000000000, tiklama:1000000, saniye:3000000, aciklama:"Kendi telefon markan!" },
  holding:          { ad:"MertTech Holding", fiyat:100000000000, tiklama:0, saniye:20000000, aciklama:"Sehir senin." },
  uzay:             { ad:"Uzay Istasyonu Servisi", fiyat:1000000000000, tiklama:10000000, saniye:100000000, aciklama:"Yorungede tamir." },
};
const ISLER = [
  { id:"ekran", ad:"📱 Telefon Ekran Degisimi", odul:300, tik:5 },
  { id:"batarya", ad:"🔋 Batarya Degisimi", odul:800, tik:8 },
  { id:"rom", ad:"💻 ROM Atma", odul:2000, tik:10 },
  { id:"reset", ad:"♻️ Hard Reset", odul:5000, tik:12 },
  { id:"tablet", ad:"📱 Tablet Tamiri", odul:12000, tik:15 },
  { id:"pc", ad:"💻 PC Tamiri", odul:30000, tik:18 },
  { id:"tv", ad:"📺 TV Tamiri", odul:80000, tik:22 },
  { id:"anakartIs", ad:"🧠 Anakart Tamiri", odul:200000, tik:28 },
];

// ---------- Kasa (【entity-MongoDB¦canonical_name=MongoDB】) ----------
let koleksiyon = null;
const veriler = { oyuncular: {} };
const kaydetZamanlayici = {};
function kaydet(oyuncu) {
  if (!koleksiyon || !oyuncu) return;
  clearTimeout(kaydetZamanlayici[oyuncu.ad]);
  kaydetZamanlayici[oyuncu.ad] = setTimeout(() => {
    const kopya = { ...oyuncu }; delete kopya._id;
    koleksiyon.replaceOne({ _id: oyuncu.ad }, kopya, { upsert: true })
      .catch(e => console.log("Kayit hatasi:", e.message));
  }, 400);
}
async function kasayaBaglan() {
  if (!process.env.MONGODB_URI) { console.log("MONGODB_URI yok, kasa bagli degil"); return; }
  try {
    const istemci = new MongoClient(process.env.MONGODB_URI);
    await istemci.connect();
    koleksiyon = istemci.db("oyun").collection("oyuncular");
    const hepsi = await koleksiyon.find({}).toArray();
    for (const o of hepsi) { delete o._id; veriler.oyuncular[o.ad] = o; }
    console.log("Kasaya baglanildi, oyuncu sayisi:", hepsi.length);
  } catch (e) { console.log("Kasa baglanti hatasi:", e.message); }
}

// ---------- Hesaplar ----------
function fiyatHesapla(id, adet) { return Math.round(KATALOG[id].fiyat * Math.pow(1.5, adet)); }
function basarimSayisi(o) {
  const hedefler = [[o.toplamKazanc,1e9],[o.toplamKazanc,1e10],[o.toplamKazanc,1e11],
    [o.toplamKazanc,1e12],[o.tiklama,10000],[o.tiklama,50000],[o.yildiz,200],[o.yildiz,500],
    [o.yukseltmeler.mertphone?1:0,1],[o.yukseltmeler.uzay?1:0,1]];
  return hedefler.filter(([d,h]) => d >= h).length;
}
function passAktif(o) {
  if (!o.passTur) return null;
  if (o.passTur === "sinirsiz") return "sinirsiz";
  if (o.passBitis && Date.now() > o.passBitis) { o.passTur = null; o.passBitis = null; kaydet(o); return null; }
  return o.passTur;
}
function carpan(o) {
  let c = (1 + o.yildiz * 0.1) * (1 + basarimSayisi(o) * 0.02);
  const p = passAktif(o);
  if (p === "passplus" || p === "sinirsiz") c *= 2;
  return c;
}
function tiklamaDegeri(o) {
  let d = 10;
  for (const id in o.yukseltmeler) if (KATALOG[id]) d += KATALOG[id].tiklama * o.yukseltmeler[id];
  return Math.floor(d * carpan(o));
}
function saniyeDegeri(o) {
  let d = 0;
  for (const id in o.yukseltmeler) if (KATALOG[id]) d += KATALOG[id].saniye * o.yukseltmeler[id];
  return Math.floor(d * carpan(o));
}
function pasifKazancEkle(o) {
  const simdi = Date.now();
  const gecen = Math.min((simdi - (o.sonGorulme || simdi)) / 1000, 8 * 3600);
  const kazanc = Math.floor(gecen * saniyeDegeri(o));
  o.para += kazanc; o.toplamKazanc += kazanc; o.sonGorulme = simdi;
}
function sifreKaristir(s, tuz) { return crypto.scryptSync(s, tuz, 64).toString("hex"); }
function yeniKod() {
  let kod;
  do { kod = "MT-" + crypto.randomBytes(3).toString("hex").toUpperCase(); }
  while (Object.values(veriler.oyuncular).some(o => o.takimKodu === kod));
  return kod;
}
function oyuncuBilgisi(o) {
  return { ad:o.ad, para:o.para, yildiz:o.yildiz, tiklama:o.tiklama, toplamKazanc:o.toplamKazanc,
    acilisSayisi:o.acilisSayisi, kupa:o.kupa, yukseltmeler:o.yukseltmeler,
    tiklamaDegeri:tiklamaDegeri(o), saniyeDegeri:saniyeDegeri(o),
    takimKodu:o.takimKodu,
    takimUyeleri:Object.values(veriler.oyuncular).filter(x=>x.takimKodu===o.takimKodu).map(x=>x.ad),
    passTur:passAktif(o), admin:o.ad.toLowerCase()===ADMIN_ADI.toLowerCase() };
}

// ---------- VS ----------
const oturumlar = {};
let bekleyenOyuncu = null;
const maclar = {}, oyuncununMaci = {};
function macDurumu(mac, ad) {
  const rakip = mac.oyuncular.find(o => o !== ad);
  const kalan = Math.max(0, Math.ceil((mac.bitis - Date.now()) / 1000));
  return { macId:mac.id, rakip, kalanSaniye:kalan, seninSkorun:mac.skorlar[ad],
    rakipSkoru:mac.skorlar[rakip], bittiMi:kalan===0 };
}
function maciBitir(mac) {
  if (mac.odulVerildi) return;
  mac.odulVerildi = true;
  const [a,b] = mac.oyuncular;
  const kazanan = mac.skorlar[a]===mac.skorlar[b] ? null : (mac.skorlar[a]>mac.skorlar[b]?a:b);
  mac.kazanan = kazanan;
  if (kazanan) {
    const k = veriler.oyuncular[kazanan], y = veriler.oyuncular[kazanan===a?b:a];
    k.kupa += 10; k.para += 500; k.toplamKazanc += 500;
    y.kupa = Math.max(0, y.kupa - 3);
    kaydet(k); kaydet(y);
  }
}

// ---------- Sunucu ----------
function cevapGonder(res, kod, nesne) {
  res.writeHead(kod, { "Content-Type":"application/json; charset=utf-8",
    "Access-Control-Allow-Origin":"*", "Access-Control-Allow-Headers":"Content-Type, Authorization",
    "Access-Control-Allow-Methods":"GET, POST, OPTIONS" });
  res.end(JSON.stringify(nesne));
}
function govdeOku(req) {
  return new Promise(resolve => { let v=""; req.on("data",p=>v+=p);
    req.on("end",()=>{ try{resolve(JSON.parse(v||"{}"));}catch{resolve({});} }); });
}

const sunucu = http.createServer(async (req, res) => {
  const yol = req.url;
  if (req.method === "OPTIONS") return cevapGonder(res, 200, {});
  if (req.method === "GET" && yol === "/")
    return cevapGonder(res, 200, { mesaj:"Telefon Tamir sunucusu calisiyor",
      kasa: koleksiyon ? "bagli" : "bagli degil",
      oyuncuSayisi: Object.keys(veriler.oyuncular).length });

  if (req.method === "POST" && yol === "/kayit") {
    const { ad, sifre } = await govdeOku(req);
    if (!ad || !sifre || sifre.length < 4)
      return cevapGonder(res, 400, { hata:"Ad ve en az 4 harfli sifre lazim" });
    if (veriler.oyuncular[ad]) return cevapGonder(res, 400, { hata:"Bu ad alinmis" });
    const tuz = crypto.randomBytes(16).toString("hex");
    veriler.oyuncular[ad] = { ad, tuz, sifreHash:sifreKaristir(sifre,tuz), para:0, yildiz:0,
      tiklama:0, toplamKazanc:0, acilisSayisi:0, kupa:0, yukseltmeler:{},
      sonGorulme:Date.now(), takimKodu:yeniKod(), passTur:null, passBitis:null, banli:false,
      kayitTarihi:new Date().toISOString() };
    kaydet(veriler.oyuncular[ad]);
    return cevapGonder(res, 200, { mesaj:"Kayit oldun, simdi giris yap" });
  }
  if (req.method === "POST" && yol === "/giris") {
    const { ad, sifre } = await govdeOku(req);
    const o = veriler.oyuncular[ad];
    if (!o || sifreKaristir(sifre||"", o.tuz) !== o.sifreHash)
      return cevapGonder(res, 401, { hata:"Ad veya sifre yanlis" });
    if (o.banli) return cevapGonder(res, 403, { hata:"Hesabin banlanmis" });
    o.acilisSayisi += 1; pasifKazancEkle(o); kaydet(o);
    const token = crypto.randomBytes(32).toString("hex");
    oturumlar[token] = ad;
    return cevapGonder(res, 200, { token, oyuncu:oyuncuBilgisi(o) });
  }

  const token = (req.headers.authorization||"").replace("Bearer ","");
  const oyuncuAdi = oturumlar[token];
  if (!oyuncuAdi) return cevapGonder(res, 401, { hata:"Once giris yap" });
  const oyuncu = veriler.oyuncular[oyuncuAdi];
  if (!oyuncu) return cevapGonder(res, 401, { hata:"Once giris yap" });
  if (oyuncu.banli) return cevapGonder(res, 403, { hata:"Hesabin banlanmis" });
  pasifKazancEkle(oyuncu);
  const adminMi = oyuncuAdi.toLowerCase() === ADMIN_ADI.toLowerCase();

  if (req.method==="GET" && yol==="/ben") { kaydet(oyuncu);
    return cevapGonder(res,200,{oyuncu:oyuncuBilgisi(oyuncu)}); }

  if (req.method==="POST" && yol==="/tikla") {
    oyuncu.tiklama += 1;
    const k = tiklamaDegeri(oyuncu);
    oyuncu.para += k; oyuncu.toplamKazanc += k; kaydet(oyuncu);
    return cevapGonder(res,200,{oyuncu:oyuncuBilgisi(oyuncu)});
  }
  if (req.method==="GET" && yol==="/yukseltmeler") {
    const liste = Object.keys(KATALOG).map(id => ({ id, ad:KATALOG[id].ad,
      aciklama:KATALOG[id].aciklama, adet:oyuncu.yukseltmeler[id]||0,
      fiyat:fiyatHesapla(id, oyuncu.yukseltmeler[id]||0),
      tiklama:KATALOG[id].tiklama, saniye:KATALOG[id].saniye }));
    return cevapGonder(res,200,{liste, para:oyuncu.para});
  }
  if (req.method==="POST" && yol==="/satin-al") {
    const { id } = await govdeOku(req);
    if (!KATALOG[id]) return cevapGonder(res,400,{hata:"Boyle bir yukseltme yok"});
    const adet = oyuncu.yukseltmeler[id]||0, fiyat = fiyatHesapla(id,adet);
    if (oyuncu.para < fiyat) return cevapGonder(res,400,{hata:"Paran yetmiyor", fiyat});
    oyuncu.para -= fiyat; oyuncu.yukseltmeler[id] = adet+1; kaydet(oyuncu);
    return cevapGonder(res,200,{oyuncu:oyuncuBilgisi(oyuncu)});
  }
  if (req.method==="GET" && yol==="/isler")
    return cevapGonder(res,200,{liste:ISLER});
  if (req.method==="POST" && yol==="/is-bitir") {
    const { is } = await govdeOku(req);
    const bulunan = ISLER.find(i=>i.id===is);
    if (!bulunan) return cevapGonder(res,400,{hata:"Boyle bir is yok"});
    const odul = Math.floor(bulunan.odul * carpan(oyuncu));
    oyuncu.para += odul; oyuncu.toplamKazanc += odul; kaydet(oyuncu);
    return cevapGonder(res,200,{odul, oyuncu:oyuncuBilgisi(oyuncu)});
  }
  if (req.method==="POST" && yol==="/pass-plus") {
    if (passAktif(oyuncu)==="sinirsiz") return cevapGonder(res,400,{hata:"Zaten sinirsiz passin var"});
    const fiyat = 500000000;
    if (oyuncu.para < fiyat) return cevapGonder(res,400,{hata:"Paran yetmiyor, 500 Mn TL lazim"});
    oyuncu.para -= fiyat; oyuncu.passTur = "sinirsiz"; oyuncu.passBitis = null; kaydet(oyuncu);
    return cevapGonder(res,200,{oyuncu:oyuncuBilgisi(oyuncu)});
  }
  if (req.method==="POST" && yol==="/prestij") {
    if (oyuncu.para < 1000000) return cevapGonder(res,400,{hata:"Prestij icin 1 Mn TL lazim"});
    const yeni = Math.max(1, Math.floor(Math.sqrt(oyuncu.para/1000000)));
    oyuncu.yildiz += yeni; oyuncu.para = 0; oyuncu.yukseltmeler = {}; kaydet(oyuncu);
    return cevapGonder(res,200,{yeniYildiz:yeni, oyuncu:oyuncuBilgisi(oyuncu)});
  }
  if (req.method==="POST" && yol==="/takima-katil") {
    const { kod } = await govdeOku(req);
    const temiz = (kod||"").trim().toUpperCase();
    const sahip = Object.values(veriler.oyuncular).find(o=>o.takimKodu===temiz);
    if (!sahip) return cevapGonder(res,400,{hata:"Boyle bir takim kodu yok"});
    oyuncu.takimKodu = temiz; kaydet(oyuncu);
    return cevapGonder(res,200,{oyuncu:oyuncuBilgisi(oyuncu)});
  }
  if (req.method==="POST" && yol==="/takimdan-ayril") {
    oyuncu.takimKodu = yeniKod(); kaydet(oyuncu);
    return cevapGonder(res,200,{oyuncu:oyuncuBilgisi(oyuncu)});
  }
  if (req.method==="POST" && (yol==="/vs-hizli" || yol==="/vs-bul")) {
    if (oyuncununMaci[oyuncuAdi] && maclar[oyuncununMaci[oyuncuAdi]] &&
        Date.now() < maclar[oyuncununMaci[oyuncuAdi]].bitis)
      return cevapGonder(res,200,{durum:"mactasin", mac:macDurumu(maclar[oyuncununMaci[oyuncuAdi]],oyuncuAdi)});
    if (bekleyenOyuncu && bekleyenOyuncu!==oyuncuAdi && veriler.oyuncular[bekleyenOyuncu]) {
      const mac = { id:crypto.randomBytes(4).toString("hex"),
        oyuncular:[bekleyenOyuncu,oyuncuAdi],
        skorlar:{[bekleyenOyuncu]:0,[oyuncuAdi]:0}, bitis:Date.now()+15000, odulVerildi:false };
      maclar[mac.id]=mac; oyuncununMaci[bekleyenOyuncu]=mac.id; oyuncununMaci[oyuncuAdi]=mac.id;
      bekleyenOyuncu=null;
      return cevapGonder(res,200,{durum:"mactasin", mac:macDurumu(mac,oyuncuAdi)});
    }
    bekleyenOyuncu = oyuncuAdi;
    return cevapGonder(res,200,{durum:"rakip-bekleniyor"});
  }
  if (req.method==="POST" && yol==="/vs-tikla") {
    const mac = maclar[oyuncununMaci[oyuncuAdi]];
    if (!mac) return cevapGonder(res,400,{hata:"Macta degilsin"});
    if (Date.now() < mac.bitis) mac.skorlar[oyuncuAdi] += 1; else maciBitir(mac);
    return cevapGonder(res,200,{mac:macDurumu(mac,oyuncuAdi), kazanan:mac.kazanan||null});
  }
  if (req.method==="GET" && yol==="/vs-durum") {
    const mac = maclar[oyuncununMaci[oyuncuAdi]];
    if (!mac) return cevapGonder(res,200,{durum:bekleyenOyuncu===oyuncuAdi?"rakip-bekleniyor":"macta-degilsin"});
    if (Date.now() >= mac.bitis) maciBitir(mac);
    return cevapGonder(res,200,{durum:"mactasin", mac:macDurumu(mac,oyuncuAdi), kazanan:mac.kazanan||null});
  }

  // ---------- Admin ----------
  if (yol.startsWith("/admin/")) {
    if (!adminMi) return cevapGonder(res,403,{hata:"Admin degilsin"});
    if (req.method==="GET" && yol==="/admin/oyuncular") {
      const liste = Object.values(veriler.oyuncular).map(o=>({ ad:o.ad, para:o.para,
        kupa:o.kupa, yildiz:o.yildiz, passTur:passAktif(o), takimKodu:o.takimKodu, banli:!!o.banli }));
      return cevapGonder(res,200,{liste});
    }
    const govde = await govdeOku(req);
    const hedef = veriler.oyuncular[govde.ad];
    if (!hedef) return cevapGonder(res,400,{hata:"Boyle bir oyuncu yok"});
    if (yol==="/admin/para-gonder") {
      const miktar = Number(govde.miktar);
      if (!miktar) return cevapGonder(res,400,{hata:"Miktar yaz"});
      hedef.para += miktar; hedef.toplamKazanc += Math.max(0,miktar);
    } else if (yol==="/admin/pass-gonder") {
      if (govde.tur==="kaldir") { hedef.passTur=null; hedef.passBitis=null; }
      else if (govde.tur==="sinirsiz") { hedef.passTur="sinirsiz"; hedef.passBitis=null; }
      else if (govde.tur==="pass") { hedef.passTur="pass"; hedef.passBitis=Date.now()+5*60000; }
      else if (govde.tur==="altin") { hedef.passTur="passplus"; hedef.passBitis=Date.now()+30*60000; }
      else { hedef.passTur="passplus"; hedef.passBitis=Date.now()+15*60000; }
    } else if (yol==="/admin/ban") {
      hedef.banli = !!govde.banli;
    } else return cevapGonder(res,404,{hata:"Boyle bir yol yok"});
    kaydet(hedef);
    return cevapGonder(res,200,{mesaj:"Oldu"});
  }

  return cevapGonder(res,404,{hata:"Boyle bir yol yok"});
});

kasayaBaglan().then(() =>
  sunucu.listen(PORT, () => console.log("Sunucu calisiyor: " + PORT)));
