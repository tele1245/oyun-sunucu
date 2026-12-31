const http=require("http"),fs=require("fs"),crypto=require("crypto");
const PORT=process.env.PORT||3000, DOSYA=__dirname+"/veriler.json";
const ADMIN="MertTech"; // admin paneli sadece bu hesapta

const KATALOG={
 tornavida:{ad:"Daha İyi Tornavida",aciklama:"Vidalar kendiliğinden açılıyor sanki.",fiyat:50,tiklama:1,saniye:0},
 stajyer:{ad:"Stajyer",aciklama:"Çay da yapıyor, ekran da söküyor.",fiyat:200,tiklama:0,saniye:1},
 acmaSeti:{ad:"Telefonu Açma Seti",aciklama:"Arka kapak açma aparatı. Batarya Değiştir işini açar.",fiyat:800,tiklama:3,saniye:0},
 ekranDegistirme:{ad:"Ekran Değiştirme",aciklama:"Kırık ekranı beklemez, hemen değiştir.",fiyat:3000,tiklama:6,saniye:0},
 bilgisayar:{ad:"Bilgisayar (PC)",aciklama:"Tezgâha PC kur. ROM At ve Resetle işlerini açar.",fiyat:10000,tiklama:3,saniye:8},
 lehim:{ad:"Lehim İstasyonu",aciklama:"Anakartlar artık korkutmuyor.",fiyat:25000,tiklama:16,saniye:12},
 sarjSoketi:{ad:"Şarj Soketi Değiştirme",aciklama:"Şarj olmuyor diyenler korksun.",fiyat:80000,tiklama:28,saniye:40},
 yedekBatarya:{ad:"Yedek Batarya Stoğu",aciklama:"Şişmiş bataryalar korksun.",fiyat:200000,tiklama:0,saniye:110},
 romServisi:{ad:"ROM Atma Servisi",aciklama:"Bilgisayardan ROM atmak artık rutin iş.",fiyat:600000,tiklama:55,saniye:0},
 ikinciTezgah:{ad:"İkinci Tezgah",aciklama:"Aynı anda iki telefon, iki kat iş.",fiyat:1500000,tiklama:90,saniye:260},
 hardReset:{ad:"Hard Reset / Format",aciklama:"Yazılım çökmüş telefonlara ustalık.",fiyat:4000000,tiklama:0,saniye:700},
 anakart:{ad:"Anakart Tamiri",aciklama:"Çip değişimi, kısa devre onarımı.",fiyat:12000000,tiklama:260,saniye:0},
 reklam:{ad:"Reklam Ver",aciklama:"Mahallede herkes dükkânı duydu.",fiyat:40000000,tiklama:0,saniye:2200},
 buyukTezgah:{ad:"Büyük Ekran Tezgâhı",aciklama:"Tablet ve TV'ler için kocaman tezgâh.",fiyat:150000000,tiklama:0,saniye:7000},
 sube:{ad:"Şube Aç",aciklama:"Artık tek dükkan yetmiyor.",fiyat:600000000,tiklama:0,saniye:20000},
 servisMinibusu:{ad:"Servis Minibüsü",aciklama:"Evden al, tamir et, eve bırak.",fiyat:3000000000,tiklama:1800,saniye:0},
 yedekParcaDeposu:{ad:"Yedek Parça Deposu",aciklama:"Ekran, batarya, anakart... dağ gibi stok.",fiyat:15000000000,tiklama:0,saniye:80000},
 teknolojiMagazasi:{ad:"Teknoloji Mağazası Zinciri",aciklama:"Her şehirde bir noktan var.",fiyat:80000000000,tiklama:0,saniye:240000},
 yedekParcaFabrikasi:{ad:"Yedek Parça Fabrikası",aciklama:"Ekranı, bataryayı artık kendin üretiyorsun.",fiyat:500000000000,tiklama:0,saniye:400000},
 mertphone:{ad:"MertPhone Markası",aciklama:"Kendi telefon markanı çıkar.",fiyat:3000000000000,tiklama:50000,saniye:1000000},
 holding:{ad:"Teknoloji Holdingi / MertTech Tower",aciklama:"Şehrin en yüksek kulesi senin.",fiyat:20000000000000,tiklama:0,saniye:5000000},
 uzay:{ad:"Uzay İstasyonu Servisi",aciklama:"Astronotların telefonu mu bozuldu?",fiyat:100000000000000,tiklama:0,saniye:20000000}
};
const ISLER=[
 {id:"telefon",ad:"Telefon Tamiri",tik:10,odul:100},
 {id:"rom",ad:"ROM At",tik:15,odul:300},
 {id:"reset",ad:"Resetle / Format At",tik:12,odul:250},
 {id:"batarya",ad:"Batarya Değiştir",tik:14,odul:350},
 {id:"ekran",ad:"Ekran Değiştir",tik:14,odul:400},
 {id:"tablet",ad:"Tablet Tamiri",tik:18,odul:600},
 {id:"pc",ad:"PC Tamiri",tik:22,odul:1000},
 {id:"tv",ad:"TV Tamiri",tik:25,odul:1500}
];

function fiyat(id,adet){return Math.round(KATALOG[id].fiyat*Math.pow(1.15,adet));}
function passAktif(o){return o.passTur==="sinirsiz"||(o.passBitis&&o.passBitis>Date.now());}
function carpan(o){
 let c=1+(o.yildiz||0)*0.1;
 if(passAktif(o)&&(o.passTur==="passplus"||o.passTur==="sinirsiz"))c*=2;
 return c;
}
function tiklamaDegeri(o){let d=10;for(const id in o.yukseltmeler)if(KATALOG[id])d+=KATALOG[id].tiklama*o.yukseltmeler[id];return Math.round(d*carpan(o));}
function saniyeDegeri(o){let d=0;for(const id in o.yukseltmeler)if(KATALOG[id])d+=KATALOG[id].saniye*o.yukseltmeler[id];return Math.round(d*carpan(o));}
function pasif(o){const s=Date.now(),g=Math.min((s-(o.sonGorulme||s))/1000,8*3600);o.para+=Math.floor(g*saniyeDegeri(o));o.sonGorulme=s;}
function oku(){try{return JSON.parse(fs.readFileSync(DOSYA,"utf8"));}catch{return{oyuncular:{}};}}
function kaydet(v){fs.writeFileSync(DOSYA,JSON.stringify(v,null,2));}
function karistir(s,t){return crypto.scryptSync(s,t,64).toString("hex");}
function kodUret(v){let k;do{k="MT-"+crypto.randomBytes(3).toString("hex").toUpperCase();}while(Object.values(v.oyuncular).some(o=>o.takimKodu===k));return k;}
function bilgi(o,v){
 const takimUyeleri=v?Object.values(v.oyuncular).filter(x=>x.takim===o.takim).map(x=>x.ad):[o.ad];
 return{ad:o.ad,para:o.para,yildiz:o.yildiz,tiklama:o.tiklama,acilisSayisi:o.acilisSayisi,
 kupa:o.kupa,yukseltmeler:o.yukseltmeler,isSayisi:o.isSayisi||0,toplamKazanc:o.toplamKazanc||0,
 passPlus:o.passTur==="sinirsiz",passTur:passAktif(o)?o.passTur:null,passBitis:o.passBitis||null,
 takimKodu:o.takimKodu,takim:o.takim,takimUyeleri,admin:o.ad===ADMIN,
 tiklamaDegeri:tiklamaDegeri(o),saniyeDegeri:saniyeDegeri(o)};
}

const oturumlar={};
let bekleyen=null;const maclar={},oyuncununMaci={};
function macDurumu(m,ad){const r=m.oyuncular.find(o=>o!==ad),k=Math.max(0,Math.ceil((m.bitis-Date.now())/1000));
 return{rakip:r,kalanSaniye:k,seninSkorun:m.skorlar[ad],rakipSkoru:m.skorlar[r],bittiMi:k===0};}
function maciBitir(m,v){if(m.odulVerildi)return;m.odulVerildi=true;const[a,b]=m.oyuncular;
 m.kazanan=m.skorlar[a]===m.skorlar[b]?null:(m.skorlar[a]>m.skorlar[b]?a:b);
 if(m.kazanan&&v.oyuncular[m.kazanan]){v.oyuncular[m.kazanan].kupa+=10;v.oyuncular[m.kazanan].para+=500;
  const kay=m.kazanan===a?b:a;if(v.oyuncular[kay])v.oyuncular[kay].kupa=Math.max(0,v.oyuncular[kay].kupa-3);}
 kaydet(v);}

function cevap(res,kod,nesne){res.writeHead(kod,{"Content-Type":"application/json; charset=utf-8",
 "Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"Content-Type, Authorization",
 "Access-Control-Allow-Methods":"GET, POST, OPTIONS"});res.end(JSON.stringify(nesne));}
function govde(req){return new Promise(r=>{let d="";req.on("data",p=>d+=p);
 req.on("end",()=>{try{r(JSON.parse(d||"{}"));}catch{r({});}});});}

http.createServer(async(req,res)=>{
 const yol=req.url;
 if(req.method==="OPTIONS")return cevap(res,200,{});
 if(req.method==="GET"&&yol==="/")return cevap(res,200,{mesaj:"Telefon Tamir sunucusu calisiyor"});

 if(req.method==="POST"&&yol==="/kayit"){
  const{ad,sifre}=await govde(req);
  if(!ad||!sifre||sifre.length<4)return cevap(res,400,{hata:"Ad ve en az 4 harfli şifre lazım"});
  const v=oku();if(v.oyuncular[ad])return cevap(res,400,{hata:"Bu ad alınmış"});
  const tuz=crypto.randomBytes(16).toString("hex"),kod=kodUret(v);
  v.oyuncular[ad]={ad,tuz,sifreHash:karistir(sifre,tuz),para:0,yildiz:0,tiklama:0,
   acilisSayisi:0,kupa:0,yukseltmeler:{},isSayisi:0,toplamKazanc:0,passTur:null,passBitis:null,
   takimKodu:kod,takim:kod,banli:false,sonGorulme:Date.now()};
  kaydet(v);return cevap(res,200,{mesaj:"Kayıt oldun, şimdi giriş yap"});
 }
 if(req.method==="POST"&&yol==="/giris"){
  const{ad,sifre}=await govde(req),v=oku(),o=v.oyuncular[ad];
  if(!o||karistir(sifre||"",o.tuz)!==o.sifreHash)return cevap(res,401,{hata:"Ad veya şifre yanlış"});
  if(o.banli)return cevap(res,403,{hata:"Hesabın banlanmış"});
  if(!o.takimKodu){o.takimKodu=kodUret(v);o.takim=o.takimKodu;}
  o.acilisSayisi+=1;pasif(o);kaydet(v);
  const t=crypto.randomBytes(32).toString("hex");oturumlar[t]=ad;
  return cevap(res,200,{token:t,oyuncu:bilgi(o,v)});
 }

 const ad=oturumlar[(req.headers.authorization||"").replace("Bearer ","")];
 if(!ad)return cevap(res,401,{hata:"Önce giriş yap"});
 const v=oku(),o=v.oyuncular[ad];
 if(!o)return cevap(res,401,{hata:"Hesap bulunamadı"});
 if(o.banli)return cevap(res,403,{hata:"Hesabın banlanmış"});
 pasif(o);

 if(req.method==="GET"&&yol==="/ben"){kaydet(v);return cevap(res,200,{oyuncu:bilgi(o,v)});}
 if(req.method==="POST"&&yol==="/tikla"){o.tiklama+=1;const k=tiklamaDegeri(o);
  o.para+=k;o.toplamKazanc=(o.toplamKazanc||0)+k;kaydet(v);
  return cevap(res,200,{oyuncu:bilgi(o,v)});}
 if(req.method==="GET"&&yol==="/yukseltmeler"){
  return cevap(res,200,{liste:Object.keys(KATALOG).map(id=>({id,ad:KATALOG[id].ad,
   aciklama:KATALOG[id].aciklama,adet:o.yukseltmeler[id]||0,
   fiyat:fiyat(id,o.yukseltmeler[id]||0),tiklama:KATALOG[id].tiklama,saniye:KATALOG[id].saniye}))});}
 if(req.method==="POST"&&yol==="/satin-al"){
  const{id}=await govde(req);if(!KATALOG[id])return cevap(res,400,{hata:"Böyle bir yükseltme yok"});
  const adet=o.yukseltmeler[id]||0,f=fiyat(id,adet);
  if(o.para<f)return cevap(res,400,{hata:"Paran yetmiyor"});
  o.para-=f;o.yukseltmeler[id]=adet+1;kaydet(v);
  return cevap(res,200,{oyuncu:bilgi(o,v)});}
 if(req.method==="GET"&&yol==="/isler")return cevap(res,200,{liste:ISLER});
 if(req.method==="POST"&&yol==="/is-bitir"){
  const{is}=await govde(req),bul=ISLER.find(i=>i.id===is);
  if(!bul)return cevap(res,400,{hata:"Böyle bir iş yok"});
  const odul=Math.round(bul.odul*carpan(o)*(1+saniyeDegeri(o)/10000));
  o.para+=odul;o.toplamKazanc=(o.toplamKazanc||0)+odul;o.isSayisi=(o.isSayisi||0)+1;kaydet(v);
  return cevap(res,200,{odul,oyuncu:bilgi(o,v)});}
 if(req.method==="POST"&&yol==="/pass-plus"){
  if(o.passTur==="sinirsiz")return cevap(res,400,{hata:"Zaten Sınırsız Pass Plus'ın var"});
  if(o.para<500000000)return cevap(res,400,{hata:"Sınırsız Pass Plus 500 Mn TL"});
  o.para-=500000000;o.passTur="sinirsiz";o.passBitis=null;kaydet(v);
  return cevap(res,200,{oyuncu:bilgi(o,v)});}
 if(req.method==="POST"&&yol==="/prestij"){
  if(o.para<1000000)return cevap(res,400,{hata:"Prestij için 1 Mn TL lazım"});
  const yeni=Math.max(1,Math.floor(Math.sqrt(o.para/1000000)));
  o.yildiz+=yeni;o.para=0;o.yukseltmeler={};kaydet(v);
  return cevap(res,200,{yeniYildiz:yeni,oyuncu:bilgi(o,v)});}

 // Takım kodu: kodunu yazan senin takımına girer, arkadaş ekleme yok
 if(req.method==="POST"&&yol==="/takima-katil"){
  const{kod}=await govde(req);
  const sahip=Object.values(v.oyuncular).find(x=>x.takimKodu===(kod||"").trim().toUpperCase());
  if(!sahip)return cevap(res,404,{hata:"Böyle bir takım kodu yok"});
  o.takim=sahip.takimKodu;kaydet(v);
  return cevap(res,200,{oyuncu:bilgi(o,v)});}
 if(req.method==="POST"&&yol==="/takimdan-ayril"){o.takim=o.takimKodu;kaydet(v);
  return cevap(res,200,{oyuncu:bilgi(o,v)});}

 // VS Hızlı Katıl: sunucuda bekleyen başka biriyle eşleşirsin
 if(req.method==="POST"&&(yol==="/vs-hizli"||yol==="/vs-bul")){
  const mevcut=maclar[oyuncununMaci[ad]];
  if(mevcut&&Date.now()<mevcut.bitis)
   return cevap(res,200,{durum:"mactasin",mac:macDurumu(mevcut,ad)});
  if(bekleyen&&bekleyen!==ad&&v.oyuncular[bekleyen]&&!v.oyuncular[bekleyen].banli){
   const m={id:crypto.randomBytes(4).toString("hex"),oyuncular:[bekleyen,ad],
    skorlar:{[bekleyen]:0,[ad]:0},bitis:Date.now()+15000,odulVerildi:false};
   maclar[m.id]=m;oyuncununMaci[bekleyen]=m.id;oyuncununMaci[ad]=m.id;bekleyen=null;
   return cevap(res,200,{durum:"mac-basladi",mac:macDurumu(m,ad)});}
  bekleyen=ad;return cevap(res,200,{durum:"rakip-bekleniyor"});}
 if(req.method==="POST"&&yol==="/vs-tikla"){
  const m=maclar[oyuncununMaci[ad]];if(!m)return cevap(res,400,{hata:"Maçta değilsin"});
  if(Date.now()<m.bitis)m.skorlar[ad]+=1;else maciBitir(m,v);
  return cevap(res,200,{mac:macDurumu(m,ad),kazanan:m.kazanan||null});}
 if(req.method==="GET"&&yol==="/vs-durum"){
  const m=maclar[oyuncununMaci[ad]];
  if(!m)return cevap(res,200,{durum:bekleyen===ad?"rakip-bekleniyor":"macta-degilsin"});
  if(Date.now()>=m.bitis)maciBitir(m,v);
  return cevap(res,200,{durum:"mactasin",mac:macDurumu(m,ad),kazanan:m.kazanan||null});}

 // Admin paneli: sadece MertTech
 if(yol.startsWith("/admin/")){
  if(ad!==ADMIN)return cevap(res,403,{hata:"Admin değilsin"});
  if(req.method==="GET"&&yol==="/admin/oyuncular")
   return cevap(res,200,{liste:Object.values(v.oyuncular).map(x=>({ad:x.ad,para:x.para,
    kupa:x.kupa,yildiz:x.yildiz,banli:!!x.banli,passTur:passAktif(x)?x.passTur:null,
    takimKodu:x.takimKodu}))});
  const g=await govde(req),hedef=v.oyuncular[g.ad];
  if(!hedef)return cevap(res,404,{hata:"Böyle bir oyuncu yok"});
  if(yol==="/admin/para-gonder"){
   const miktar=Number(g.miktar);if(!miktar)return cevap(res,400,{hata:"Miktar yaz"});
   hedef.para=Math.max(0,hedef.para+miktar);}
  else if(yol==="/admin/pass-gonder"){
   if(g.tur==="kaldir"){hedef.passTur=null;hedef.passBitis=null;}
   else if(g.tur==="pass"){hedef.passTur="pass";hedef.passBitis=Date.now()+5*60000;}
   else if(g.tur==="passplus"){hedef.passTur="passplus";hedef.passBitis=Date.now()+15*60000;}
   else if(g.tur==="altin"){hedef.passTur="passplus";hedef.passBitis=Date.now()+30*60000;}
   else if(g.tur==="sinirsiz"){hedef.passTur="sinirsiz";hedef.passBitis=null;}
   else return cevap(res,400,{hata:"Pass türü yanlış"});}
  else if(yol==="/admin/ban"){hedef.banli=!!g.banli;
   if(hedef.banli)for(const t in oturumlar)if(oturumlar[t]===hedef.ad)delete oturumlar[t];}
  else return cevap(res,404,{hata:"Böyle bir admin yolu yok"});
  kaydet(v);return cevap(res,200,{mesaj:"Oldu",oyuncu:bilgi(o,v)});
 }

 return cevap(res,404,{hata:"Böyle bir yol yok"});
}).listen(PORT,()=>console.log("Sunucu calisiyor: "+PORT));
