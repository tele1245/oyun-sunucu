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
  sube:             { ad:"Sube Ac", fiyat:60000000, tiklama:15000, saniye:0, ac
