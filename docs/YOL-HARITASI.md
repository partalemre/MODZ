# MODZ yol haritası

Hedef: MODZ açık olunca Claude yaşayan bir yer gibi görünsün, ne olduğu bir bakışta anlaşılsın ve hiçbir şey yavaşlamasın. MacBook'ta da Windows dizüstünde de aynı kalitede.

Her iş `gelistirme` dalına ayrı PR olarak girer. Biten işin yanına tarih ve PR yazılır, yeni bulgular uygun yere eklenir.

## Bugünkü durum (1 Ocak 2027, `tools/window` ile ölçüldü)
- Altı karelik hareket şeridinde (3,6 saniye) gece görüntüsü neredeyse hiç değişmiyor: yalnız yengeçlerin adımı ve birkaç kıvılcım.
- Tepeler siyahın üç tonu. Saat değişince gökyüzü renk alıyor, toprak almıyor.
- Üç ayrı çizim üslubu yan yana: bulanık bulutlar, düz köy evleri, pikselli çamlar ve sahne.
- Sahnenin zemini neredeyse siyah; ağaç, göl ve ev küçük ve soluk kalıyor.
- Güneş düz bir daire; ışığı buluta, tepeye ve suya düşmüyor.

## 1. Sahne ve arka plan (önce bu)
1. **Tek üslup.** Gökyüzünden yengeçlere kadar aynı elden çıkmış görünen bir çizim dili. Önce iki ya da üç farklı yön resim olarak hazırlanır, sahibi seçer.
2. **Renk.** Her saatin kendi paleti olsun: tepeler ufkun rengini alsın, uzaktaki açılsın, yakındaki doysun. Şafak, öğle, akşam, gece ve her hava birbirinden ilk bakışta ayrılsın. Açık tema da aynı özenle.
3. **Işık.** Güneş ve ay bulutun kenarını, tepenin sırtını ve suyu aydınlatsın; gece evlerin ve köyün ışığı yansın.
4. **Hareket.** Derinliğe göre farklı hızda akan bulutlar, rüzgârda sallanan ağaç ve ot, kuş sürüsü, akan su, duman, ateş böceği, kayan yıldız, mevsime göre yaprak ve kar. Sakin: yazı okurken dikkat çalmaz.
5. **Anlam.** Sahne işi anlatsın: araştıran, yazan, test eden ajan farklı hareket etsin; adım bitince, test düşünce, izin beklenince ve iş tamamlanınca kendine özgü kısa bir an yaşansın.
6. **Sınırlar.** Yazı her gökyüzünde rahat okunur. Boşta ekran kartı yükü bugünkünü geçmez. `Client` olmadan da güzel durur.

## 2. Hız ve sağlamlık
1. Oturum açılışı, boşta yük ve ajan kalabalığı için ölçüm; her sürümde karşılaştırma. Açılış ve boşta yük ölçülüyor (`tools/load`, 1 Ocak 2027, PR #196), ilk üç ağır yer hafifledi (PR #197). Kalan: ajan kalabalığı; Windows'ta sahnenin boşta çizimi; panel açıkken her dakika yeniden okunan mod listesi.
2. Sahnedeki `Client` güvencesi (gelmezse de düz çizim kalır) öteki modların panellerine de taşınır.
3. MODZ'un bazen kaybolması: nedeni bulunana kadar kayıt ve kendini toparlama.
4. Test paketi kısalsın ve GitHub'da her PR'da, Linux yanında Windows makinesinde de çalışsın.

## 3. Fayda ve kolaylık
1. İlk açılış: kuran kişi bir dakikada ne olduğunu anlasın.
2. Panel tek soruya cevap versin: ne oluyor, benden ne bekleniyor, ne kadar kaldı.
3. Az kullanılan modlar birleşsin ya da sadeleşsin; ayarlar tek sayfada toplansın.
4. "Bundan sonra hep böyle yap" denince kural yakalayan modun neden bazen sormadığı bulunsun.

## 4. Windows eşitliği
1. Her modun yolu, kabuk komutu ve ev klasörü Windows'ta sınansın.
2. 100, 125, 150 ve 175 ölçekte sahne ve paneller resim olarak karşılaştırılsın.
3. Dizüstünde gerçek pencerede görülecekler kısa bir liste olarak tutulsun.

## Sürekli bakım
Haftada bir: düşen ya da oynak testler, motorun yeni sürümü, ölü kod, gerçeğin gerisinde kalan belgeler, kullanıcıların açtığı konular.
