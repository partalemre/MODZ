# Gerçek pencerede bakılacaklar

Buradaki işler çizim araçlarıyla ve GitHub'daki testlerle sınandı, ama henüz uygulamanın kendi penceresinde görülmedi. Her satır bir bakışlık. Bakılan satır silinir; yanlış bir şey görülürse yerine ne görüldüğü yazılır. `main` dalına çıkmamış iş kurulu kopyada görünmez.

## İki bilgisayarda da
1. Yengeçlerin bastığı kum, arkadaki kumsala kenar izi olmadan karışıyor. Mesaj kutusu birkaç satır büyüyünce de öyle. (PR 198)
2. Saat ya da hava değişince renkler sıçramadan, birkaç saniyede dönüyor. Yağmur ve kıvılcım akıcı. (PR 198, 203)
3. Yengeçlerin başındaki işaretler okunuyor: kitap, büyüteç, kalem. Claude soru sorunca işaret kehribar oluyor. Adım bitince kıvılcım, plan bitince konfeti görünüyor. (PR 207)
4. Beş ya da daha çok yardımcı çalışırken sohbet akıcı kalıyor. Karttaki sözler en geç iki saniyede yenileniyor. (PR 209)
5. Panelin ilk sayfasındaki cümle doğruyu söylüyor: çalışırken "Claude çalışıyor", soru sorunca uyarı renginde. (PR 201)
6. Plan sayfasında yengeç, adım bitince sonraki taşa yürüyor. Resmin kenarları ilk sayfadaki resimle aynı hizada. (PR 209)
7. Gündüz, sol listedeki ve paneldeki soluk yazılar rahat okunuyor. (PR 208)
8. Yeni sohbet açılınca geri dönüş noktaları satırı bir an sonra geliyor. (PR 197)
9. Panelin Ayarlar sayfasında bir basış "Açık"ı "Kapalı" yapıyor, yeni sohbette de öyle kalıyor.
10. On ikiden çok adımlı planda kumsal boş kalmıyor: taşların arkasında bitkiler ve eşyalar duruyor. (PR 213)
11. Görünüm sayfasında manzara resimleri yan yana sığıyor, basılan manzara hemen arkaya geliyor. (PR 213)
12. Dosyalar sayfasında "Diğer seçenekler" açılıp kapanıyor, içindeki düğmeler çalışıyor. (PR 214)
13. Testler ve Geri dönüş noktaları sayfalarındaki yazı, panelin öteki sayfalarıyla aynı boyda görünüyor.
14. İlk açılış kartındaki “Manzara seç” Görünüm sayfasını açıyor. Modlar sayfasındaki “Kopyala” ile alınan cümle sohbete gönderilince Claude modu kuruyor. (PR 218)
15. Dosya değiştiren bir istekte ilk değişiklik duraksamadan başlıyor. `/checkpoints` o isteği listeliyor, geri alınca dosya eski hâline dönüyor. (PR 219)
16. Denizde yunuslar ve dalgalar takılmadan hareket ediyor, değirmen dönüyor. Yağmurda ve rüzgârda sohbete yazarken gecikme yok. Gece, pencere boştayken bilgisayar ısınmıyor ve fan açılmıyor. (PR 198, 221)

## Yalnız MacBook
1. Projeler sayfasındaki sayılar ve "nerede kaldı" sözü eskisi gibi doğru. Uzun, eski bir sohbet `/replay` ile açılıyor. (PR 220)
2. Yıl özetinde (`/wrapped`) "Görseli kopyala" ve "X'te paylaş" eskisi gibi çalışıyor. (PR 222)

## Yalnız Windows
1. İkinci sohbet açılınca yengeçler hemen doğru boyda, işaretler başlarının üstünde. (PR 209)
2. Uzun bir aradan sonra iş başlayınca yengeçler hemen kımıldıyor. (PR 198)
3. Yüzde 125 ve 150 ölçekte panelin yazıları taşmıyor, plan çubuğunun parçaları eşit. (PR 200, 201, 208)
4. Yeni sohbet eskisinden çabuk hazır oluyor. (PR 197)
5. Uzun bir sohbetin projesi, Projeler sayfasında adımlarını ve son sözünü gösteriyor. Uzun sohbetler `/replay` listesinde de var. (PR 220)
6. Yıl özetinde (`/wrapped`) "Görseli kopyala" dedikten sonra sohbette Ctrl+V resmin tamamını net yapıştırıyor. "X'te paylaş" tarayıcıyı hazır sözlerle açıyor. Video düğmesi yok. (PR 222)

Panel kaybolur ya da boş kalırsa sohbete `/modz check` yazılır: haftanın düşen çizimlerini ve nedenlerini söyler (PR 209).
