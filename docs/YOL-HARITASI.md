# MODZ yol haritası

Hedef: MODZ açık olunca Claude yaşayan bir yer gibi görünsün, ne olduğu bir bakışta anlaşılsın ve hiçbir şey yavaşlamasın. MacBook'ta da Windows dizüstünde de aynı kalitede.

Her iş `gelistirme` dalına ayrı PR olarak girer. Biten işin yanına tarih ve PR yazılır, yeni bulgular uygun yere eklenir.

## Şimdi sıradakiler (2 Ocak 2027)
Üstteki önce yapılır; ayrıntısı aşağıdaki bölümlerde.
1. **Gerçek pencerede bakmak.** Son iki günün işi yalnız çizilerek ve testlerle görüldü. MacBook'ta ekran görüntüsü ve kasma ölçümü, Windows'ta [GERCEK-PENCERE.md](GERCEK-PENCERE.md) listesi. Orada görülen kusur bu listedeki her şeyin önüne geçer.
2. **Panelin ilk sayfası bir adım daha iş görsün.** Sohbetin hafızası dolmaya yaklaşınca "Şimdi özetle" düğmesi; manzaradaki sohbetin adına basınca o sohbetin açılması.
3. **Windows'ta eksik kalan üç parça.** Adsız sohbetin adını bulmak, Claude dışındaki yardımcıları görmek, eski geri dönüş noktalarını süresi dolunca silmek (kapalı gelir).
4. **Transceiver'ı iki gerçek bilgisayar arasında denemek.** İş bölümü kendi deposunda hazır, yalnız taklit bilgisayarlarla sınandı.
5. **Ölü kod.** Hiçbir pencerede görünmeyen eski tepeler (`strip-land.ts`, `sceneSvg`) ve eski filmin kaynakları (`tools/film`).
6. **Yeni şehirler**, istek geldikçe.

## 1. Sahne ve arka plan
Bitti (1 Ocak 2027, PR #198): gök, deniz, kumsal ve yengeçler tek üslupta bir kıyı oldu; her saat, hava, mevsim ve açık tema kendi renklerinde. İkisi de ancak çizilerek görüldü; gerçek pencerede denenecekler PR'da.

Deniz canlandı (1 Ocak 2027, PR #221): arada bir yunuslar atlıyor, uzakta balina soluk alıyor, dalgalar kumda kırılıyor, değirmen rüzgâra göre dönüyor, bacalar tütüyor. Bütün hareketler artık ortak vuruşta; pencere iş günü saniyede 30 yerine 8, gece boşta 16 yerine 4 kez boyanıyor (başsız Chromium'da ölçüldü, gerçek pencerede değil).

Yengeçler işlerini yaparken görülüyor (1 Ocak 2027, PR #227): değişiklik kumdan kule, komut küçük ekran, arama çukur. Adım bitince sonraki adıma sıçramadan yürüyorlar. Havayı ve saati de hissediyorlar (1 Ocak 2027, PR #228): karda şapkalar beyazlıyor, yağmurda damlıyor, gece fener yanıyor, boşta güneş gözlüğü takılıyor; plan bitince hepsi seviniyor, arada bir kaplumbağa geçiyor. Çizim sayısı değişmedi. Kalan: yürüyüşün gerçek pencerede akıcılığı.

Kıyı artık bulunulan yer (2 Ocak 2027, PR #232): İstanbul'da Boğaz ve tarihî yarımada, önde mevsimine göre değişen bir sahil parkı; kumsal yalnız sıcak ülkelerde. Hava çeyrek saatte bir sorulur, yağışın şiddeti ve yerdeki kar da çizilir. Duran her şey tek parça olduğu için sohbet kayarken yük yarıya indi. Yalnız çizilerek görüldü.

Her yerin kendi manzarası var (2 Ocak 2027, PR #234): dokuz büyük şehir kendi siluetiyle, öteki her yer toprağıyla (deniz, dağ, ova, çöl, kuzey, sıcak kumsal). Yer, Görünüm sayfasında şehir yazarak da seçilir; sahne, güneş, mevsim ve hava oraya geçer. Yalnız çizilerek görüldü. Sonraki şehirler isteğe göre: her biri `backdrop-places.ts` tablosunda bir satır ve bir çizim.

Sırada:
1. **Anlam** (1 Ocak 2027, PR #207). Her yengecin başında o an yaptığını anlatan bir işaret var; kişiden cevap beklenince kehribar soru işareti çıkar, biten adımda kıvılcım, biten planda konfeti oynar. Yalnız çizilerek görüldü. Kalan: gerçek pencerede işaretlerin boyu ve anların akıcılığı.
2. **Kalan eski tepeler.** Paneldeki köy aynı kıyı oldu (1 Ocak 2027, `modz/hooks/village-shore.ts`). Plan sayfasındaki yol da aynı kumsaldan geçiyor (1 Ocak 2027, PR #209, `modz/hooks/pages/plan.tsx`). Kalan tek eski tepe çizimi (`strip-land.ts`, `sceneSvg`) artık hiçbir pencerede görünmüyor: manzara kapalıyken sahne hiç çizilmiyor (1 Ocak 2027'de koddan doğrulandı). Kalan: bu ölü çizimi ve onu sınayan testleri kaldırmak; görünen bir şeyi değiştirmez.
3. **Sınırlar.** Yazı her gökyüzünde rahat okunur. Boşta ekran kartı yükü bugünkünü geçmez. `Client` olmadan da güzel durur.

## 2. Hız ve sağlamlık
1. Oturum açılışı, boşta yük ve ajan kalabalığı için ölçüm; her sürümde karşılaştırma. Açılış ve boşta yük ölçülüyor (`tools/load`, 1 Ocak 2027, PR #196), ilk üç ağır yer hafifledi (PR #197). Ajan kalabalığı da ölçülüyor (`--crowd=8`, 1 Ocak 2027, PR #209): en ağır yer sahnenin her ajan adımında baştan çizilmesiydi; olgular artık çizimin dışında, iki saniyede bir okunuyor. 8 ajan, 3 dakika: MacBook yolunda 362 çizim 92'ye, Windows yolunda 390 çizim 301'e indi (taklit motorda ölçüldü, gerçek pencerede değil). Kalabalıkta kumsalda duranlar (ağaç, kale) çizim sınırına takılıp adımdan adıma kaybolup geliyordu; artık yardımcı gelip gidene kadar aynı kalıyor ve kutular az yer tutuyor (1 Ocak 2027). Uzun planda kumsalın boş kalmasının nedeni sınır değilmiş: on ikiden çok adımda her adımın iki yanı boş bırakılınca bütün kumsal kapanıyordu. Arkada duranlar artık alçak adım taşlarının gerisinde kalıyor; kumsal uzun planda da dolu (1 Ocak 2027, `foot-place.ts` `clearOf`).
   Bir isteğin ilk dosya değişikliği artık geri dönüş noktasını beklemiyor, turun sonu da git'i beklemiyor (1 Ocak 2027, PR #219): her programın 100 ms geç başladığı varsayılan taklit motorda ilk değişiklik 538 ms yerine 1 ms, turun sonu 146 ms yerine 1 ms tutuluyor. `tools/load --work=N` ile ölçülür.
   Kasma: panel, sohbet satırları ve küçük yengeçlerdeki sürekli hareketler saniyede 60 yerine 10-16 resimle yürüyor (2 Ocak 2027, PR #231); nefes alan tek bir nokta bile bütün pencereyi her karede yeniden birleştirtiyordu. Arka planın katmanları için `tools/load/frames.ts`, kural docs/ENGINE-FACTS.md'de.
2. Sahnedeki `Client` güvencesi (gelmezse de düz çizim kalır) öteki modların panellerine de taşınır. Bakıldı (1 Ocak 2027): masaüstündeki panellerin hiçbiri `Client` kullanmıyor, yalnız terminaldeki dosya ağacı ve terminal tarayıcısı kullanıyor.
3. MODZ'un bazen kaybolması: nedeni bulunana kadar kayıt ve kendini toparlama. Panelin çizilemeyen sayfası artık boş kalmaz: ne olduğunu söyler, geri yolu durur, 3, 15 ve 60 saniye sonra kendini yeniden çizer ve nedeni yazar; `/modz check` haftanın düşen çizimlerini sayar (1 Ocak 2027, PR #209, `modz/hooks/faults.tsx`). Kalan: kök neden, bir kayıt gelince.
4. Her PR'da GitHub bütün modları Linux ve Windows makinesinde sınıyor; zaman aşımına düşen testler hızlandı (1 Ocak 2027, PR #195). Meşgul bir Mac aynı testi beş altı kat yavaş koşabildiği için en ağır testler bölündü ya da süreleri uzatıldı (1 Ocak 2027, PR #225); Mac'te yük altında geçtiği henüz görülmedi. Kalan: en uzun süren testler `savvy-progress` ve `modz`'da.

## 3. Fayda ve kolaylık
1. İlk açılış: kuran kişi bir dakikada ne olduğunu anlasın. (1 Ocak 2027: panelde bir kez çıkan tanıtım kartı ve ilk kurulum cümlesi.) Kurulum dokuz komuttan tek satıra indi, Mac'te ve Windows'ta aynı satır (1 Ocak 2027, PR #218, `sets/`); GitHub her PR'da o satırı iki sistemde gerçekten kuruyor. README ve tanıtım sayfası bugünkü paneli ve kıyıyı gösteriyor; resimleri `tools/site/pictures.ts` modların kendi çizimiyle yeniden çiziyor, ayrıntı tabloları `docs/REFERENCE.md`'de (1 Ocak 2027). Tanıtım da yeni manzaraya geçti (2 Ocak 2027): README ve sayfada yerleri ve gerçek havayı anlatan bir bölüm ve dokuz yerin resmi var; 52 saniyelik film de artık modların kendi çizimiyle baştan çiziliyor (`tools/site/film.ts`), ekran kaydı gerekmiyor.
2. Panel tek soruya cevap versin: ne oluyor, benden ne bekleniyor, ne kadar kaldı. (1 Ocak 2027: ana sayfanın başında tek cümle ve plan çubuğu; `tools/panel` ile çizilir. Alt sayfaların ilk hâli de ne yapılacağını söyler.) Kullanım sayfası kısaldı: her sayaç üç satır, öteki modlar birer satır (1 Ocak 2027, PR #208). En üstteki cümle, hız ölçülemediğinde nedenini değil ne kadar hak kaldığını söyler (1 Ocak 2027). İlk sayfa sıranın kimde olduğunu, son isteğin değiştirdiği dosyaları (geri alma düğmesiyle) ve kalan hakkı gösteriyor (2 Ocak 2027, PR #235). Kalan: hafıza dolarken "Şimdi özetle", manzaradan sohbete geçiş.
3. Az kullanılan modlar birleşsin ya da sadeleşsin; ayarlar tek sayfada toplansın. Ayarlar sayfası geldi (1 Ocak 2027, `modz/hooks/settings.ts`): on bir seçenek, düz sözlerle, tek basışla; Claude Code'un kendi ayar dosyasına yazılır. Modlar sayfası da sadeleşti: her mod düz adıyla, seçenek ve kaynak yazıları olmadan, işine göre gruplu (1 Ocak 2027). Modlar birleştirilmeyecek: her biri ayrı kurulup kapatılabiliyor, kurulu olanı birleştirmek kullanıcının kurulumunu bozar; panelde zaten tek yerde duruyorlar.
4. "Bundan sonra hep böyle yap" denince kural yakalayan modun neden bazen sormadığı bulunsun. En büyük neden bulundu (1 Ocak 2027): kelime süzgeci "bundan böyle", "artık", "her seferinde", "bir dahaki sefere" gibi günlük sözleri tanımıyordu; denenen 55 uydurma cümlenin 42'si modele hiç gitmiyordu, şimdi 3'ü gitmiyor. Sorulmayan son mesajların nedeni `/reflect-queue` listesinde yazıyor.

## 4. Windows eşitliği
1. Her modun yolu, kabuk komutu ve ev klasörü Windows'ta sınansın. 4 MiB'i aşan sohbetler Windows'ta sessizce sayılmıyordu; artık Projeler, `/replay` ve `/mine` onları parça parça okuyor (1 Ocak 2027, PR #220). Yıl özetinin görseli Windows'ta da kopyalanıp paylaşılıyor; video yalnız Mac'te yapılabildiği için düğmesi Windows'ta çıkmıyor (1 Ocak 2027, PR #222).
2. 100, 125, 150 ve 175 ölçekte sahne ve paneller resim olarak karşılaştırılsın. Sahne karşılaştırıldı (1 Ocak 2027, PR #209, `tools/window --scale=1.5 --untold`): her ölçekte pikseller eşit. Ekranın ölçeği oturumlar arasında saklanıyor, `Client` gelmese de sahne doğru boyda açılıyor. Paneller de karşılaştırıldı (`tools/panel --scale=1.5`): dört ölçekte yerleşim aynı. Yüzde yüz ölçekte işaret yengecin şapkasına biner, yüzü açık kalır: o ekranda yengeç ya bu boyda ya yarısı kadar çizilebilir, kutunun üstündeki yer sabit (1 Ocak 2027'de yeniden bakıldı, böyle bırakıldı).
3. Gerçek pencerede görülecekler kısa bir liste olarak tutuluyor: [GERCEK-PENCERE.md](GERCEK-PENCERE.md) (1 Ocak 2027).

## Sürekli bakım
Haftada bir: düşen ya da oynak testler, motorun yeni sürümü, ölü kod, gerçeğin gerisinde kalan belgeler, kullanıcıların açtığı konular.

Her hafta bakılacak: uygulamanın Projeler ekranı modlara çizim yeri açtı mı (anthropics/claude-code 120687). 1 Ocak 2027'de kapalıydı. Açılınca ilk iş sahne ve panelin orada da görünmesi.
