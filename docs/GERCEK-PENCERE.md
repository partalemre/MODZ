# Gerçek pencerede bakılacaklar

Buradaki işler çizim araçlarıyla ve GitHub'daki testlerle sınandı, ama henüz uygulamanın kendi penceresinde görülmedi. Her satır bir bakışlık. Bakılan satır silinir; yanlış bir şey görülürse yerine ne görüldüğü yazılır. `main` dalına çıkmamış iş kurulu kopyada görünmez.

## İki bilgisayarda da
1. **İlk bakılacak:** planın bir adımı bitince yengeçler sonraki adıma akıcı yürüyor. Varınca çift görünmüyor, titremiyor. Windows'ta yürüyüş saniyede beş resimle gösteriliyor. (PR 227)
2. Yengeçlerin bastığı çim, arkadaki parkın çimine kenar izi olmadan karışıyor. Mesaj kutusu birkaç satır büyüyünce de öyle. (PR 198)
3. Saat ya da hava değişince renkler sıçramadan, birkaç saniyede dönüyor. Yağmur ve kıvılcım akıcı. (PR 198, 203)
4. Yengeçlerin başındaki işaretler okunuyor: kitap, büyüteç, kalem. Claude soru sorunca işaret kehribar oluyor. Adım bitince kıvılcım, plan bitince konfeti görünüyor. (PR 207)
5. Beş ya da daha çok yardımcı çalışırken sohbet akıcı kalıyor. Karttaki sözler en geç iki saniyede yenileniyor. (PR 209)
6. Panelin ilk sayfasındaki cümle doğruyu söylüyor: çalışırken "Claude çalışıyor", soru sorunca uyarı renginde. (PR 201)
7. Plan sayfasında yengeç, adım bitince sonraki taşa yürüyor. Resmin kenarları ilk sayfadaki resimle aynı hizada. (PR 209)
8. Gündüz, sol listedeki ve paneldeki soluk yazılar rahat okunuyor. (PR 208)
9. Yeni sohbet açılınca geri dönüş noktaları satırı bir an sonra geliyor. (PR 197)
10. Panelin Ayarlar sayfasında bir basış "Açık"ı "Kapalı" yapıyor, yeni sohbette de öyle kalıyor.
11. On ikiden çok adımlı planda çim boş kalmıyor: taşların arkasında bitkiler ve eşyalar duruyor. (PR 213)
12. Görünüm sayfasında manzara resimleri yan yana sığıyor, basılan manzara hemen arkaya geliyor. (PR 213)
13. Dosyalar sayfasında "Diğer seçenekler" açılıp kapanıyor, içindeki düğmeler çalışıyor. (PR 214)
14. Testler ve Geri dönüş noktaları sayfalarındaki yazı, panelin öteki sayfalarıyla aynı boyda görünüyor.
15. İlk açılış kartındaki “Manzara seç” Görünüm sayfasını açıyor. Modlar sayfasındaki “Kopyala” ile alınan cümle sohbete gönderilince Claude modu kuruyor. (PR 218)
16. Dosya değiştiren bir istekte ilk değişiklik duraksamadan başlıyor. `/checkpoints` o isteği listeliyor, geri alınca dosya eski hâline dönüyor. (PR 219)
17. Arkada bulunduğun şehir, bugünün mevsimi ve dışarıdaki hava var (yağmurda su birikintisi, yerde kar varsa beyaz çim). Vapur, yunuslar ve dalgalar takılmadan hareket ediyor. Yağmurda ve rüzgârda sohbete yazarken gecikme yok. Gece, pencere boştayken bilgisayar ısınmıyor ve fan açılmıyor. (PR 198, 221)
18. Görünüm › Özelleştir › “Yer ve hava”da “Yer”e basılınca yazı kutusu çıkıyor, sayfa zıplamıyor. Londra ya da Ankara yazılınca arkadaki manzara, güneş ve hava birkaç saniyede oraya geçiyor; “Otomatiğe dön” geri getiriyor. Paneldeki küçük resim de aynı yeri gösteriyor.
19. Yengeçlerin yanındaki iş ne olduğunu belli ediyor: değişiklikte kumdan kule, komutta küçük ekran, aramada kazılan çukur, okumada kitap. (PR 227)
20. Gece fenerin ışığı kumda yumuşak, karda şapkaların üstü temiz. Plan bitince yengeçler takılmadan seviniyor. (PR 228)
21. Claude işini bitirince panelde "Sıra sende" ve son isteğin görünüyor. Dosya adına basınca dosya açılıyor, "Geri al" o istekten önceki hâli gösterip geri döndürüyor, "Devam et" mesajı gönderiyor.
22. İlk sayfada kalan hakkın çubukları sayılarla aynı hizada, satırların değeri sağda tek satırda duruyor.
23. Kullanım sayfası da ilk sayfa gibi kalanı söylüyor, iki yerde aynı sayı var. Ayarlar sayfasında açıklama adının hemen altında duruyor.
24. Uzun bir sohbette hafızanın %70'i dolunca çubukların altında "Şimdi özetle" çıkıyor. Basınca "Özetleniyor…" yazıyor, bitince hafıza çubuğu doluyor ve düğme gidiyor.
25. İki sohbet açıkken paneldeki resmin altında ötekinin adına basınca uygulama o sohbete geçiyor. Öteki sohbet soru sorup beklerken en üstte “… sohbetine geç” düğmesi çıkıyor ve aynı yere götürüyor.

## Yalnız MacBook
1. Projeler sayfasındaki sayılar ve "nerede kaldı" sözü eskisi gibi doğru. Uzun, eski bir sohbet `/replay` ile açılıyor. (PR 220)
2. Yıl özetinde (`/wrapped`) "Görseli kopyala" ve "X'te paylaş" eskisi gibi çalışıyor. (PR 222)
3. Bilgisayar başka işle meşgulken de güncelleme alınıyor; bir sınama zamanında bitmediği için geri çevrilmiyor. (PR 225)

## Yalnız Windows
1. İkinci sohbet açılınca yengeçler hemen doğru boyda, işaretler başlarının üstünde. (PR 209)
2. Uzun bir aradan sonra iş başlayınca yengeçler hemen kımıldıyor. (PR 198)
3. Yüzde 125 ve 150 ölçekte panelin yazıları taşmıyor, plan çubuğunun parçaları eşit, yengeçlerin yanındaki iş okunuyor. (PR 200, 201, 208, 227)
4. Yeni sohbet eskisinden çabuk hazır oluyor. (PR 197)
5. Uzun bir sohbetin projesi, Projeler sayfasında adımlarını ve son sözünü gösteriyor. Uzun sohbetler `/replay` listesinde de var. (PR 220)
6. Yıl özetinde (`/wrapped`) "Görseli kopyala" dedikten sonra sohbette Ctrl+V resmin tamamını net yapıştırıyor. "X'te paylaş" tarayıcıyı hazır sözlerle açıyor. Video düğmesi yok. (PR 222)

Panel kaybolur ya da boş kalırsa sohbete `/modz check` yazılır: haftanın düşen çizimlerini ve nedenlerini söyler (PR 209).
