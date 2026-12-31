const http=require("http");
const crypto=require("crypto");
const {MongoClient}=require("mongodb");
const PORT=process.env.PORT||3000;
const ADMIN_ADI="MertTech";
const KATALOG={
tornavida:{ad:"Daha Iyi Tornavida",fiyat:50,tiklama:5,saniye:0,aciklama:"Tikir tikir tamir."},
stajyer:{ad:"Stajyer",fiyat:200,tiklama:0,saniye:2,aciklama:"Sen yokken de calisir."},
acmaSeti:{ad:"Telefon Acma Seti",fiyat:600,tiklama:15,saniye:0,aciklama:"Kapaklari catlatmadan ac."},
ekranDegistirme:{ad:"Ekran Degistirme",fiyat:1500,tiklama:0,saniye:12,aciklama:"Kirik ekranlar sende."},
bilgisayar:{ad:"Tamir Bilgisayari",fiyat:4000,tiklama:40,saniye:0,aciklama:"ROM atma, resetleme."},
lehim:{ad:"Lehim Istasyonu",fiyat:10000,tiklama:0,saniye:60,aciklama:"Anakart tamiri."},
sarjSoketi:{ad:"Sarj Soketi Stogu",fiyat:25000,tiklama:120,saniye:0,aciklama:"Herkesin soketi bozuk."},
yedekBatarya:{ad:"Yedek Batarya Stogu",fiyat:60000,tiklama:0,saniye:300,aciklama:"Batarya degisimi sende."},
romServisi:{ad:"ROM Atma Servisi",fiyat:150000,tiklama:350,saniye:0,aciklama:"Yazilim isleri."},
ikinciTezgah:{ad:"Ikinci Tezgah",fiyat:400000,tiklama:0,saniye:1200,aciklama:"Iki musteri birden."},
hardReset:{ad:"Hard Reset Ustaligi",fiyat:1000000,tiklama:1200,saniye:0,aciklama:"Sifreyi unutanlar sende."},
anakart:{ad:"Anakart Laboratuvari",fiyat:3000000,tiklama:0,saniye:6000,aciklama:"Mikroskop altinda tamir."},
reklam:{ad:"Reklam Panosu",fiyat:8000000,tiklama:4000,saniye:0,aciklama:"Butun mahalle seni taniyor."},
buyukTezgah:{ad:"Buyuk Tezgah",fiyat:20000000,tiklama:0,saniye:30000,aciklama:"TV bile sigiyor."},
sube:{ad:"Sube Ac",fiyat:60000000,tiklama:15000,saniye:0,aciklama:"Ikinci dukkan."},
servisMinibusu:{ad:"Servis Minibusu",fiyat:180000000,tiklama:0,saniye:150000,aciklama:"Evden al, tamir et, gotur."},
yedekParcaDeposu:{ad:"Yedek Parca Deposu",fiyat:500000000,tiklama:60000,saniye:0,aciklama:"Parca sikintisi yok."},
teknolojiMagazasi:{ad:"Teknoloji Magazasi",fiyat:1500000000,tiklama:0,saniye:800000,aciklama:"Satis da var artik."},
yedekParcaFabrikasi:{ad:"Yedek Parca Fabrikasi",fiyat:5000000000,tiklama:250000,saniye:0,aciklama:"Parcayi kendin uret."},
mertphone:{ad:"MertPhone Markasi",fiyat:20000000000,tiklama:1000000,saniye:3000000,aciklama:"Kendi telefon markan!"},
holding:{ad:"MertTech Holding",fiyat:100000000000,tiklama:0,saniye:20000000,aciklama:"Sehir senin."},
uzay:{ad:"Uzay Istasyonu Servisi",fiyat:1000000000000,tiklama:10000000,saniye:100000000,aciklama:"Yorungede tamir."}};
const ISLER=[
{id:"ekran",ad:"📱 Telefon Ekran Degisimi",odul:300,tik:5},
{id:"batarya",ad:"🔋 Batarya Degisimi",odul:800,tik:8},
{id:"rom",ad:"💻 ROM Atma",odul:2000,tik:10},
{id:"reset",ad:"♻️ Hard Reset",odul:5000,tik:12},
{id:"tablet",ad:"📱 Tablet Tamiri",odul:12000,tik:15},
{id:"pc",ad:"💻 PC Tamiri",odul:30000,tik:18},
{id:"tv",ad:"📺 TV Tamiri",odul:80000,tik:22},
{id:"anakartIs",ad:"🧠 Anakart Tamiri",odul:200000,tik:28}];
let koleksiyon=null;
const veriler={oyuncular:{}};
const kaydetZamanlayici={};
function kaydet(o){
if(!koleksiyon||!o)return;
clearTimeout(kaydetZamanlayici[o.ad]);
kaydetZamanlayici[o.ad]=setTimeout(()=>{
const k={...o};delete k._id;
koleksiyon.replaceOne({_id:o.ad},k,{upsert:true}).catch(e=>console.log("Kayit hatasi:",e.message));
},400);}
async function kasayaBaglan(){
if(!process.env.MONGODB_URI){console.log("MONGODB_URI yok");return;}
try{
const istemci=new MongoClient(process.env.MONGODB_URI);
await istemci.connect();
koleksiyon=istemci.db("oyun").collection("oyuncular");
const hepsi=await koleksiyon.find({}).toArray();
for(const o of hepsi){delete o._id;veriler.oyuncular[o.ad]=o;}
console.log("Kasaya baglanildi, oyuncu:",hepsi.length);
}catch(e){console.log("Kasa hatasi:",e.message);}}
function fiyatHesapla(id,adet){return Math.round(KATALOG[id].fiyat*Math.pow(1.5,adet));}
function basarimSayisi(o){
const h=[[o.toplamKazanc,1e9],[o.toplamKazanc,1e10],[o.toplamKazanc,1e11],[o.toplamKazanc,1e12],
[o.tiklama,10000],[o.tiklama,50000],[o.yildiz,200],[o.yildiz,500],
[o.yukseltmeler.mertphone?1:0,1],[o.yukseltmeler.uzay?1:0,1]];
return h.filter(([d,x])=>d>=x).length;}
function passAktif(o){
if(!o.passTur)return null;
if(o.passTur==="sinirsiz")return "sinirsiz";
if(o.passBitis&&Date.now()>o.passBitis){o.passTur=null;o.passBitis=null;kaydet(o);return null;}
return o.passTur;}
function carpan(o){
let c=(1+o.yildiz*0.1)*(1+basarimSayisi(o)*0.02);
const p=passAktif(o);
if(p==="passplus"||p==="sinirsiz")c*=2;
return c;}
function tiklamaDegeri(o){
let d=10;
for(const id in o.yukseltmeler)if(KATALOG[id])d+=KATALOG[id].tiklama*o.yukseltmeler[id];
return Math.floor(d*carpan(o));}
function saniyeDegeri(o){
let d=0;
for(const id in o.yukseltmeler)if(KATALOG[id])d+=KATALOG[id].saniye*o.yukseltmeler[id];
return Math.floor(d*carpan(o));}
function pasifKazancEkle(o){
const simdi=Date.now();
const gecen=Math.min((simdi-(o.sonGorulme||simdi))/1000,8*3600);
const k=Math.floor(gecen*saniyeDegeri(o));
o.para+=k;o.toplamKazanc+=k;o.sonGorulme=simdi;}
function sifreKaristir(s,tuz){return crypto.scryptSync(s,tuz,64).toString("hex");}
function yeniKod(){
let kod;
do{kod="MT-"+crypto.randomBytes(3).toString("hex").toUpperCase();}
while(Object.values(veriler.oyuncular).some(o=>o.takimKodu===kod));
return kod;}
function oyuncuBilgisi(o){
return{ad:o.ad,para:o.para,yildiz:o.yildiz,tiklama:o.tiklama,toplamKazanc:o.toplamKazanc,
acilisSayisi:o.acilisSayisi,kupa:o.kupa,yukseltmeler:o.yukseltmeler,
tiklamaDegeri:tiklamaDegeri(o),saniyeDegeri:saniyeDegeri(o),takimKodu:o.takimKodu,
takimUyeleri:Object.values(veriler.oyuncular).filter(x=>x.takimKodu===o.takimKodu).map(x=>x.ad),
passTur:passAktif(o),admin:o.ad.toLowerCase()===ADMIN_ADI.toLowerCase()};}
