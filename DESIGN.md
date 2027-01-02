# MODZ tasarım dili v4 — "Tidemark, canlı"

Bütün modlar tek bir ürün gibi görünür. Ana yüzey Claude masaüstü uygulamasının **Code sekmesi** (`desktop`);
terminal (`terminal`) aynı bilgiyi metinle verir. Kaynaklar: [design/RESEARCH.md](design/RESEARCH.md) (internet
araştırması, Tidemark önerisi) ve [design/video/](design/video/) (videodaki 9 modun kare kare ölçümü).
Hedef: Claude uygulamasının kendi parçası gibi duran, iyi bir insan tasarımcının elinden çıkmış canlı ama düzenli bir panel.
v4 (2026-12-06) v3'ün "renk yalnız durum, efekt yok" kuralını sahibin isteğiyle tersine çevirdi: her iş türü kendi
rengini resminde taşır, süren iş kendi işini oynar. Sözlerin rengi ise tek bir sistemdir: uygulamanın kendi mürekkebi.
Aşağıdaki A–G kuralları (§0.1–§0.4) her şeyden önce gelir.

## 0. Canlı kurallar (v4)
1. **Sözler uygulamanın mürekkebiyle yazılır (kural A, kesin).** `Text` ve `Button` hiçbir zaman hex nötr almaz.
   Üç düzey: **güçlü** = varsayılan mürekkep + `bold`, **normal** = varsayılan mürekkep (`color` yok), **sessiz** =
   `dimColor`. Vurgu yalnız tema anahtarıyla: `claude` (canlı iş, marka), `success`, `warning`, `error`, `suggestion`
   (bilgi), `permission` (mor), `merged` (pembe); değişiklik önizlemesi `diffAdded`/`diffRemoved` (+ `…Dimmed`, `…Word`).
   Bir satırda en çok: bir güçlü parça, bir normal parça, sessiz meta, en çok bir vurgu. Meta = sessiz etiket + normal
   değer ("model Opus 5.5 · süre 15:01"), asla iki ayrı gri. Durum sözü yalnız kendi rengini alır: canlı `claude`,
   bekliyor/sessiz `warning`, hata `error`, bitti `success` yalnız tikin kendisinde. `Box` kenarı da tema anahtarıdır
   (`subtle`, rolde rolün anahtarı); kart dolgusu yok. `bin/modz check` eski gri hex'i ya da `color={p.hi}` gibi
   paletten gri veren `.tsx` satırını görürse düşer.
2. **Svg nötrleri alfa mürekkeptir (kural B, kesin).** Svg temayı okuyamaz; nötrleri beyaz (koyu) ya da siyah (açık)
   üstüne alfadır, arkasındaki zeminin tonunu alır (§2). Opak sheet/card dolgusu yok; alfa bir şeyi örtemez, maske
   (tik halesi) çizilmez. Söz mümkünse Svg'nin içinde değil, küçük resmin yanında `Text`'tir.
3. **Her iş türünün rengi resmindedir (kural C).** İkon ve resim türünün rengini hep taşır (biten adım da tam renkte);
   yalnız henüz başlamamış adım sessizdir. Yanındaki sözler nötr kalır (kural A); gökkuşağı yazı yok. Piksel ikon iki ton
   kullanabilir (fg + fg'nin %45 alfası). Renkli ikon *kutusu* yine yok: renk çizimin kendisindedir.
4. **Her hareket ne olduğunu söyler (kural D).** Süren iş kendi işini oynar (≤2 sn döngü, küçük, satırda tek canlı şey):
   okuma = ışık sayfada aşağı tarar, düzenleme = kalem bir satır yazar, komut = imleç yanıp söner, arama = mercek
   süpürür, test = tikler tek tek belirir, bekleme = Amber yavaş nefes. Değişim bir kez oynar: yeni satır/adım 4 px
   yükselerek girer (200 ms), biten adım tikini çizer (320 ms), değişen sayı bir kez zıplar. Değişmeyen çizim yeniden
   oynamaz. Üzerine gelme 120 ms'de cevap verir. Biten ve boştaki şey durur; dekor döngüsü, yazı üstünde parlak süpürme,
   paralaks yok. Ayrıntı §5.
5. **Her basış gerçek sözlü bir düğmedir.** Boş etiketli kaplama yoktur: uygulama 18.35363.2'den beri Hangul dolgu
   harfini (U+3164) genişliksiz çiziyor; boş etiketli düğme satırın solunda 28 px'lik bir kutuya küçülüyor ve tıklama
   yalnız oraya düşüyordu (2026-12-05 ölçümü, basış kaydında hiçbir hub satırı basışı yok). Bu yüzden: satırın adı
   (ya da yaptığı iş: "Geri al", "İzle") bir `Button`'dır; resim kardeş `Svg`, değişen söz kardeş `Text`. Liste
   satırının sözleri `Text`'tir, tek işi ilk satırın sonundaki gerçek düğmedir ve satırın kendi adı (başlık, zaman)
   düğmenin hemen yanında durur: on satırda aynı "Geri al" yazsa da her biri neye döndüğünü söyler (`kit/press.tsx`
   `ActionRow`). Satırdaki resim yalnız soldaki küçük işarettir (nokta, ikon); ok (chevron) ya da üzerine gelince
   yıkanan satır resmi çizilmez: basılmayan bir resim basılır gibi görünmez. Satıra özgü kalıcı bir ad varsa (proje,
   plan adı) düğmenin sözü o ad olabilir. `bin/modz
   check` kaynakta U+3164 görürse düşer; her dokunulan modun testi masaüstünde boş etiketli düğme olmadığını denetler.
5b. **Düğme etiketi her çizimde aynıdır.** Açık/kapalı sözü, sayı, süre düğmenin içine girmez; durum yanındaki
   `Text`'te durur (`▸`/`▾`, "12"). Uyuyan motoru uyandıran basış, yalnız aynı anahtar ve aynı etiketli düğmede
   yeniden oynatılır.
6. **Düğme hiyerarşisi** (şimdiki uygulama, sahibi onaylayacak; 2026-12-05). Panelde en fazla bir `primary`
   (önerilen yol). Gerçek alternatifler ve bir satırın tek eylemi `secondary`'dir (gri hap): boş etiketli kaplamalar
   kalktığından beri (§0.5) masaüstünde basılacak yeri kutusuyla gösteren düğme budur; kit'in basılabilir satırı
   (`kit/press.tsx` `ActionRow`) ve düğme sırası (`kit/ui-buttons.ts`, belirtilmezse `secondary`) bunu kullanır.
   Satırın adının kendisi basıldığında (proje adı, sohbet başlığı, dosya adı: §0.5) o ad `plain` bir düğmedir; bir
   fiil (Geri al, Kaydet, Sil, Durdur) ise satırın eylemidir ve `secondary`'dir. Düşük ağırlıklı işler (Düzenle,
   Yenile, Kopyala, Daha fazla, Şimdi değil, Kapat, "‹ modz") `plain dimColor`. Bir seçenek listesinde
   seçenekler `plain`'dir: seçili olan tam güçte + ✓, ötekiler `dimColor` (seçili olanı `primary`, ötekileri
   `secondary` yapmak bu kuralın dışında kalır). Satır içi her eylem için düğme yığılmaz: bir satırda tek düğme.
6b. **Düğmenin kutusu çizimle örtüşür.** Masaüstü düğmenin hover'ı uygulamanın kendi yuvarlak kutusudur, ~28 px
   yüksek ve etiket kadar geniş; biz yalnızca nereye oturduğunu seçeriz. Kurallar: (1) hangi düğmenin `primary`,
   `secondary` ya da `plain` olduğu §0.6'dadır (gri hap panelde yalnız gerçek alternatif ve satırın tek eylemi
   içindir); (2) düğmenin *kutusu* sütun
   kenarına oturur, metni değil: negatif kenar boşluğu (`marginLeft={-1}`) yok; sağdaki düğmeler (Daralt, Gizle,
   Göster) aynı sağ kenarda, `justifyContent="space-between"` ile; (3) bir satırı açan basış tek kontrol boyundadır
   (28 px) ve çizimi tam satır genişliğindedir: yan yana çizimler arasında hücre sayılan `columnGap` yok, boşluk
   çizimin içinde (`inset`), yoksa satır panelden taşar ve sağdaki `›` kesilir; (4) geri dönüş her panelde aynı
   `HomeButton` ("‹ modz", küçük harf; hub sayfalarında yanında sayfanın adı yarı kalın `Text` olarak durur, yerli bir panel başlığı gibi; dar panelde ad alta sarar); (5) kapatma `role="dismiss"` ile uygulamanın kendi kapatma düğmesi;
   (6) ızgara yerine tek sütun: seçenek listeleri alt alta, kısayol çipleri aynı hizada.
7. **Tek seviye yüzey.** İç içe kart yok. Liste satırları kutuya değil boşluğa yaslanır; kart yalnızca bir şeyi öne
   çıkarmak için (hub başı, karar kartı): dolgusuz, 1px kenar (`subtle` ya da rolün anahtarı), rx 10.
8. **Tipografi.** Başlık 16/600 · satır başlığı 13/560 güçlü · gövde 12 normal · meta 12 sessiz (kural A). Mono yalnızca
   veri, kod ve ölçüde. Terminalde `● ETİKET` yerine kalın, cümle düzeninde, `dimColor` etiket.
9. **Sohbette üzerine gelme hiçbir şeyi açmaz; ayrıntı basışla ya da panelde açılır (kural E, 2026-12-07).**
   Akışta açılan gizli kart (`display="none"` + `hover={{ display: 'flex' }}`) satırı büyütüp altındakileri
   kaydırıyordu; işaretçi sohbette gezerken satırlar art arda açılıp kapanıyordu (sahibi, 2026-12-07). Ayrıntı tek
   yoldan görülür: satırın cümlesinin son sözü olan "ayrıntı" bağlantısına basınca kart satırın altında açılır
   (`plain-open.tsx`, `plain-card.tsx`; aynı anda bir kart, "Açık tut" ile tutulan hariç; bağlantı cümleyle birlikte
   akar, satırı uzatmaz). Panelde yüzen bir denetçi denendi ve kaldırıldı: bir Client'ın içindeki gizli Box'a sohbet
   satırından gelen hover grubu uygulamada yanmıyor, Client içindeki Markdown bağlantıları da ölü (canlı, 2026-12-07). Akışı değiştirmeyen tek hover açılımı: bir panelde `position="absolute"` ile yüzen kart, ve Svg'nin
   kendi çerçevesi içindeki `:hover`. Sahnedeki yengeç kartı tek bir Client'ındır (ana yengecinki): iki kart aynı
   anda var olamaz.
10. **Yengeç çıplak değildir (kural G).** Görülen her yengeç işini söyleyen kostüm giyer; işi yoksa gündelik kostüm.
   32 px'te okunur: başlık + bir gövde parçası + elinde bir alet, 2–3 doygun renk, meslekler ilk bakışta ayrılır.

## 1. İlkeler
1. **Canlı ama düzenli.** Renk resimde, sözler tek mürekkep. Neon, ışıma (glow), gökkuşağı yazı, emoji, renkli ikon kutusu yok (§0).
2. **Dürüst sayı.** Ölçülemeyen değer gösterilmez ("—"); tahmin `~` ile işaretlenir ve dayanağı yoksa çizilmez.
   Bayat veri sessiz + "· 3 dk önce".
3. **Sıfır token varsayılan.** `$.model` yalnızca özelliğin özü gerektiriyorsa (reflect), en ucuz model, olay başına ≤1.
4. **Sakin davranış.** Kendiliğinden açılan tek panel MODZ ana panelidir (§9); başka hiçbir mod paneli kendi açılmaz,
   odak çalmaz, rutin olay için toast atmaz. Komutu kullanıcı adına çalıştırmak (`$.command.run`) yasak: transkripte balon düşer.
5. **İki dil.** Arayüz varsayılan İngilizce, `MODZ_LANG=tr` ile Türkçe (`kit/lang.ts`: `pick`, `upper`). Kısa, cümle düzeni;
   komut adları İngilizce. Büyük harfli etiketler `upper()` ile: Türkçede İ korunur, İngilizcede hiç çıkmaz.
6. **Sade dil.** Okuyan kişi hiç kod yazmamış olabilir; her etiket, ipucu, boş durum, toast ve komut açıklaması bir
   terim bilmeden anlaşılır (§10). Ajanın yaptığı her iş düz bir cümleyle söylenir, model çağrısı olmadan.

## 2. Renk (iki tema)
Svg içinde iki palet `<style>` + `@media (prefers-color-scheme: …)` ile, değerler `kit/tokens.ts`'te (`DARK`, `LIGHT`;
`mods/modz/hooks/theme.ts` ve `mods/savvy-progress/hooks/theme.ts` aynı değerleri taşır). Box/Text bu değerleri
**almaz**: tema anahtarı, `bold`, `dimColor` (§0.1).

Nötrler alfa mürekkeptir (kural B): koyuda `rgba(255,255,255,a)`, açıkta `rgba(0,0,0,a)`.

| Token | Koyu a | Açık a | Kullanım |
|---|---|---|---|
| hi | .92 | .90 | başlık, değer |
| mid | .72 | .68 | gövde, nötr ikon |
| lo | .52 | .56 | meta |
| line | .14 | .14 | ayraç, kenar |
| line.strong | .24 | .22 | bekleyen adım halkası, ray |
| track | .10 | .08 | ölçer izi, rozet zemini |
| card · inset | .05 | .04 | kart içi hafif alan |
| sheet | 0 | 0 | opak zemin yok |
| onRole | `rgba(0,0,0,.84)` | `#FFFFFF` | rol dolgusu üstündeki rakam (tek opak mürekkep) |

Rol renkleri (fg hex; `tint` = fg'nin koyuda %16, açıkta %10 alfası; `line` = %36 / %32), iş türüne göre (kural C):

| Rol | iş | Koyu | Açık | Text anahtarı |
|---|---|---|---|---|
| read · Tide | okuma, bakma | #7FB6E8 | #23629C | `suggestion` |
| edit · Kiln (marka) | düzenleme, yazma | #E58A5F | #9C4423 | `claude` |
| run · Iris | komut çalıştırma | #B19CF3 | #6243C4 | `permission` |
| search · Lagoon | arama, internet | #5CC8C2 | #10696E | `suggestion` |
| ok · Moss | test, bitti | #6FC593 | #1F6C42 | `success` |
| plan · Orchid | ajan, plan | #E07BC0 | #A2317B | `merged` |
| warn · Amber | bekleme, maliyet | #E9B949 | #7F5800 | `warning` |
| danger · Flare | tehlike, hata | #F2727F | #B32336 | `error` |

**Bağlantı renkleri (sahibin isteği, 2026-12-07; kural A ve §1'deki "gökkuşağı yazı yok"un tek istisnası).** Claude'un
yanıtındaki bir bağlantı gittiği yerin rengini alır; aynı tür hep aynı renktir, böylece renk bir şey söyler
(`kit/link-kind.ts`, `linkKind`). Yanıtta renk etkin skin'in rol rengidir (`mods/skins/hooks/link-rows.tsx`, `LINK_ROLE`;
skin zaten açık ya da koyu tonunu taşır): uygulamanın tema anahtarları farklı çıkacağından emin değiliz (`permission` ile
`suggestion` aynı mavi olabilir), farklı çıkmayan renk de bir şey söylemez. Terminaldeki araç adımı tema anahtarını alır
(`LINK_INK`), çünkü orada skin paleti yoktur.

| Tür | nereye gider | skin rolü · terminal anahtarı | Tidemark koyu · açık |
|---|---|---|---|
| file | dosya (şemasız yol, `file:`) | write · `claude` | #E58A5F · #9C4423 |
| docs | belge sayfası (docs.*, developer.*, wiki, `/docs/…`, Wikipedia, MDN, npm, PyPI): dosya gibi okunacak şey, onun rengi | write · `claude` | #E58A5F · #9C4423 |
| change | değişiklik isteği, konu (GitHub/GitLab/Bitbucket/Codeberg) | run · `permission` | #B19CF3 · #6243C4 |
| code | aynı sitelerde başka kod (depo, commit, dal) | read · `suggestion` | #7FB6E8 · #23629C |
| web | öteki web sayfaları, `http://localhost`, `mailto:` | ok · `success` | #6FC593 · #1F6C42 |
| claude | Claude'un içi (claude.ai sohbet, oturum, artifact; `claude:`) | web · `merged` | #E07BC0 · #A2317B |
| media | video ya da sosyal medya (YouTube, Vimeo, Twitch, X, Reddit, Instagram, TikTok) | err · `error` | #F2727F · #B32336 |
| risky | düz `http:`, bilinmeyen şema, bozuk adres | err · `error` | #F2727F · #B32336 |

Tidemark'ta altı ton birbirinden farklıdır ve kendi zemininde (koyu #0E0D12, açık #F4F2EC) en az 4.5:1 okunur (`mods/skins/tests/links.test.ts`
denetler; başka skin'ler ve kendi yapılan skin'ler denetlenmez).
Masaüstü `Link`'i yalnız `https:` (ve `http://localhost`) için bağlantı yapar, gerisini düz yazı çizer; dosya, düz `http:`
ve `mailto:` yalnız `Markdown` içinde açılır, `Markdown` de renk almaz. Bu yüzden böyle bir bağlantı tutan satır markdown
kalır (dosya yolu tam `file://` adrese çevrilir, açılmaya devam eder) ve rengini almaz: masaüstü yanıtında turuncu ve
kırmızı bugün görünmez; terminalde araç adımının adını verdiği dosya turuncudur. Yanıt blok blok çizilir
(`mods/skins/hooks/link-blocks.ts`): renkli bağlantı tutan düz paragraf ve liste satırları skin'in, başlık, alıntı,
tablo, kod ve diğer her şey uygulamanın markdown'ıdır; ayrı bloklarla aynı çizilemeyen yanıt (başvuru bağlantısı,
HTML, girintili kod, liste maddesini sürdüren blok) bütünüyle uygulamanın kalır. Bedeli: renkli satırda değişiklik
isteği bağlantısı uygulamanın durum çipi olmaz, satır içi kodun gölgeli kutusu yoktur. Kapatmak: `/skin links off`.

Dosya rozetleri (yumuşak, tür başına): ts/js Amber, py Tide, md/txt Iris-soluk (#B8AADA · #5A4691), json/csv/yaml Moss,
pdf Flare, img Orchid, sh/git mid. Etkinlik rengi (okuma/düzenleme) satırda rozetin üstüne geçer.

## 3. Tipografi (Svg) ve metin (Text)
Svg font: `-apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, system-ui`; sayılar `ui-monospace, "SF Mono"`, tabular.
- **Display** 24/650 — fiyat, büyük sayı (stat kutusu, "$0.52").
- **Headline** 17/620 — kart başlığı ("Mesajın bekletiliyor"), pane başlığı.
- **Title** 14/600 — satır başlığı, ajan adı.
- **Grup etiketi** (eski adıyla eyebrow) 12/600, cümle düzeni, lo, harf aralığı yok; kartı açmak zorunda değil.
- **Gövde** 13/400 — paneldeki her cümle ve durum sözü; uygulamanın kendi `Text` boyuna yakın, sayfalar arasında yazı küçülmez.
- **Label** 12/500 · **Micro** 10.5/500 (tick, birim).
Svg'de: başlık hi · gövde mid · meta lo. Text ile (kural A): başlık = `bold` · gövde = varsayılan · meta = `dimColor` ·
vurgu = rolün tema anahtarı (zemin yok).
İtalik yalnızca kullanıcıdan alıntıda; üstü çizili yalnızca geri alınan/silinen işte.

## 4. Bileşenler (kit: `hooks/kit/`, her modda aynı kopya)
- **Kart:** Box `borderStyle="round"`, `borderColor="subtle"` (rol kartında rolün anahtarı), dolgu yok,
  `paddingX 2, paddingY 1, gap 1`. Sıra: başlık bloğu (ikon kutusu + eyebrow + headline + meta sağda) →
  gövde → düğme sırası. Kararlı/riskli işlemde (blast-radius, secret-guard) kenar `single` + Flare.line.
- **İkon:** çıplak 16–18px çizgi ikon (stroke 1.5), iş türünün rengiyle (`iconTile({ role })`), türsüzse mid; zemin çizmez.
  İkonlar kit'te özgün çizim: trash, shield, key, eye, pencil, check, x, clock, cube, bookmark, bulb, play,
  pause, folder, file, branch, terminal, bell, sparkle, list, flag, bolt, gauge, rewind, plug, search, globe.
- **Etiket satırı:** Svg h16: (ops. durum noktası) + cümle düzeninde lo etiket + sağda meta ("2 dk önce"); çizgi yok.
- **Stat kutusu:** Svg ~120×58 rx 10, inset zemin: eyebrow, Display değer, birim; ops. ince alan grafiği.
- **Pill:** Svg h20 rx 10, nötr track zemin, kenarsız, 11/600 metin (durum varsa durum rengi, yoksa mid).
- **Ölçer:** iz h4 (kahraman h6) + dolgu + **tempo çentiği** (beklenen yer, 1×10 mid). Renk: tempoda nötr,
  >%10 öndeyse Amber, ≥%95 Flare. %100'ü asla aşmaz ("dolu").
- **Halka (segmentli yay):** 270°, 20 segment, 44px (band) / 72px (pane); ortada değer.
- **Adım noktaları:** 8px noktalar ince çizgiyle bağlı: bitti Moss dolu (bağı Moss), aktif rol halkası + nefes alan
  çekirdek, bekleyen line.strong halka, hata Flare ✕.
- **Numaralı adım dairesi** (replay): 22px daire; şimdiki = rol dolgu + onRole sayı, biten = Moss tint + Moss ✓ (yeni
  tik bir kez çizilir), gelecek = halka. Plan ekranı numara kullanmaz: ince çizgi üstünde ✓, nefes alan nokta, boş halka. Plan sayfasında her adımın işareti ayrı küçük bir Svg'dir; adım sözleri yanında `Text`. Çizgi
  adımdan uzun çizilir, satır kendi boyuna kırpar (`plan-rail.ts`): sözler kaç satıra sarılırsa sarılsın yol kopmaz.
- **Dosya rozeti:** Svg 26×16 rx 4, nötr track zemin + mid 9.5/700 mono ("TS", "PDF"); okuma/düzenleme anında rengi.
- **Basılabilir satır:** `Text` sözler + ilk satırın sonunda `secondary` düğme, solda küçük işaret (`kit/press.tsx` `ActionRow`, §0.5).
- **Boyut çubuğu:** 96×6 rx 3, toplam üzerinden oran (en büyük satır değil).
- **Highlight span:** Text `color` = rolün tema anahtarı, bold değil, zemin yok.
- **Düğme sırası:** en fazla bir `primary` (önerilen yol), sonra `secondary`, en sonda `plain dimColor` ("Şimdi değil").
  Tehlikede güvenli seçenek odakta (`autoFocus`), yıkıcı düğme fiil + nesne ("Dosyaları sil"; sayı etikette değil başlıkta, `kit/press.tsx`) ve harf kısayolu.
- **Maskot:** savvy-progress yengeçleri (asıl moddan) ajan kimliğidir; başka modda maskot yok, tehlike kartında asla.
- **Durumlar:** boş = eyebrow + tek cümle + tek eylem · yükleniyor = 1.4s parıltılı iskelet (azaltılmış harekette sabit) ·
  hata = Flare kart, "HATA" eyebrow, tek satır neden, "Tekrar dene".

## 5. Hareket (kural D)
Kısa 120ms (hover) · durum 200ms · yol 320ms `cubic-bezier(.2,.8,.2,1)` · nefes 1.8s · parıltı 1.4s.
Ortak söz dağarcığı `kit/motion.ts`'tedir (sınıf adı `m-`; kit çizimleri `svgStyle` ile, pane çizimleri `animate` ile
kuralı bir kez alır). Her `@keyframes` dinlenme pozuna döner: hareket azaltılınca (`animation:none`) resim bitmiş hâlidir.
- **Bir kez:** `m-in` giriş (4 px yükselip belirir, 200 ms) · `m-draw` tik çizimi (320 ms; yalnız *yeni* tikler,
  `kit/changes.ts`) · `m-pop` değişen sayı (320 ms) · `m-from` ölçer dolgusu eski genişlikten kayar · `m-flash` değişen
  çizimin üstünde bir kez sönen alfa mürekkep.
- **Canlı döngüler** (`LIVE_LOOP`, yalnız iş sürerken, satırda tek): `m-scan` okuma (ışık aşağı tarar, `--m-scan` boyu) ·
  `m-write` düzenleme (kalem çizgisi kendini yazar, `pathLength=1`) · `m-caret` komut (imleç yanıp söner) · `m-sweep`
  arama (mercek ±14° süpürür) · `m-ticks` test (grubun tikleri tek tek belirir) · `m-breathe` bekleme (Amber nefes) ·
  `m-ring` canlı noktanın yumuşak halkası.
- **Döngü adım adım yürür:** sonsuz döngü `steps(n,end)` ile yazılır, saniyede yaklaşık on resim; gecikmesi de bir adımın
  katıdır. `ease` ya da `linear` bırakılan tek bir nokta bile uygulamaya bütün pencereyi saniyede 60 (120 Hz ekranda 120)
  kez yeniden birleştirtir. `bin/modz loops` bunu denetler. Bir kez oynayan hareketler yumuşak kalır.
- **Üzerine gelme:** `m-wash` satırın alfa yıkaması, `m-tile` resmin 1 px kalkışı (120 ms).
Masaüstünde her panenin Svg'si `isInteractive` ile kendi çerçevesinde çizilir; çerçeve, kaynağı bayt bayt aynı kaldıkça
korunur ve döngüleri kesilmez. Bu yüzden her çizimin kaynağı gösterdiği şeye göre bir kez kurulur (`kit/moving.ts`,
`kit/stable.ts`): panel açıldıktan sonraki ilk çizim kademeli girer (45 ms arayla, yukarıdan aşağı), gösterdiği şey
değişince `m-flash` alır, değişmeyen çizim aynı kaynağı korur. İşleyen saat ("2 dk önce", saniyeler) değişiklik sayılmaz
ve hareketli bir Svg'ye asla girmez (yeni kaynak döngüleri baştan başlatır). Her Svg `:root{color-scheme:light dark}`
söyler, yoksa çerçeve opak beyaz bir sayfaya oturur. Basışın altındaki çizim düz Svg kalır (çerçeve tıklamayı yutar).
Her Svg `<style>` sonu: `@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}`.
Plan sayfasının yolculuk resmi (`plan-steps/hooks/plan-hero.ts`) şeridin diliyle çizilir: biten taşlar yeşil ve
tikli, sürmekte olan taşın halkası yalnız iş canlıyken yayılır, kalan yol kesik ve sönük; yengeç sürmekte olan
adımda, yardımcıları arkasında bacakları işler (bu kendi işini oynayan canlı döngüdür, kural D). Bir değişim bir kez oynar (`hero-cues.ts`): biten taş belirip tikini
çizer, yengeç yeni taşa yürür ve yeşil yol altında uzar, gelen yardımcı zıplayarak gelir; sonraki her değişim bu
ipuçlarını düşürür, panel yeniden açılınca resim yerleşmiş görünür. Adım listesi düz metindir; her adımın küçük
işareti hareketsiz bir resimdir.
Terminal spinner `◐◓◑◒` ≥250ms/kare, yalnızca aktif satırda.

## 6. Prompt üstü bant (AbovePrompt) sözleşmesi
Her hook `next(e)` çağırır ve kendi satırını `theirs` ile birleştirir; asla yutmaz.
`e.props.hasSurvey` doluyken (soru penceresi açık) yalnızca `next(e)` döner.
Sıra (yukarıdan aşağı):
1. **Karar kartları** (yerleşmezse): blast-radius bant yedeği, cache-tax bekletme kartı → `theirs`'in **üstü**.
2. **Bildirimler** (aynı anda tek, yüksekten alçağa): reflect, session-budget, handoff, test-badge (CI dahil),
   plan-steps bitiş kartı, done-ping yedeği → üstü. Her mod kendinden yüksekteki modların `{ key: 'notice' }`
   değerini okur; biri doluyken kendi kartını çizmez. Yeni bildirim modu bu listeye kendi yerinden girer.
3. **İlerleme**: savvy-progress (yalnızca tur sürerken) → üstü.
4. **Durum satırları**: cache-tax durum satırı, hud-pro (en altta, prompt'a bitişik) → `theirs`'in **altı**.
savvy-progress şeridi (masaüstü): iş satırı (başlık üstte, kayar; altında tek kısa durum cümlesi, durum renginde,
"14 yardımcı ajandan 1'i çalışıyor"; sağda "Ajanlar" ve ✕; ölçer ve çıplak yüzde yok) → sahne (Svg çerçeve, 120 px)
→ plan satırı ("Plan" düğmesi + "Adım 2/6: adımın sözleri", kayan `Text`) → olgu satırı (her olgunun adı hiç
değişmeyen `plain dimColor` düğme, değeri yanında kendi genişliğinde tabular `Text`; saniyeyle işleyen çalışma süresi
en sonda, kayınca ardında bir şey kaymasın; en sağda markanın sözü: `modz`, küçük harf, kil renginde kalın `Text`
çocuklu düğme). Sahne şeridin canlı yeridir ve §5'in "dekor döngüsü yok" kuralının tek istisnasıdır: yardımcı
ajanlar (dış işçiler dahil) kostümleriyle çalıştıkları adımın taşı yanında durur, başlayınca çimden bir kez çıkar,
bitince sonucunu gösterip bir kez çekilir; plan ilerleyince ana yengeç yürür;
bitmiş adımın tiki görüldüğü an bir kez kendini çizer; gökyüzü saate göre (şafak, gün, akşam, gece) ışık alır;
yıldız, bulut, kuş, ön çimen ve güneş halesi düşük genlikte, yavaş, dinlenme pozundan başlayan sessiz döngülerdir,
çerçeve yeniden yüklense de sıçramaz. Taşın ya da yengecin üstüne gelince sahnenin içinde okunur bir kart açılır
(12.5 px, `:hover`, işaretçiyi almaz, kenarda yön değiştirir; `<title>` ipucu yok). Svg'de cümle yasağının tek
istisnası bu kartlardır. Kartlardaki süre dakika, maliyet onda bir dolar adımıyla yazılır, "şu an" iş türünün cümlesidir:
kaynak çağrı başına değişmez, çerçeve boşuna yeniden yüklenmez.
Kullanım bilgisi tek yerde: hud-pro. skins'in kullanım bandı varsayılan kapalı (`/skin` ayarından açılır).
cache-tax durum satırı yalnızca anlamlıyken: keepwarm açık, ≤10 dk içinde soğuyacak ya da soğuk.

## 7. Yüzeyler
- **desktop:** Box/Text/Button + Svg (büyük başlık, eyebrow, ikon, ölçer, halka, rozet, maskot). Svg genişliği
  `e.props.bodyColumns`/viewport'tan hesaplanır, taşmaz.
- **terminal:** aynı ağaç, Svg yerine metin: eyebrow → `● ETİKET` rol renginde, ölçer → `━━━━╸┊───`,
  ikon kutusu → tek glyph. Her UI testi iki yüzeyde koşar.
- **arka plan (masaüstü, `/skin sky on` ve `/skin world on`):** kişinin bulunduğu yerin kıyısı, o günün mevsiminde
  ve havasında (`savvy-progress/hooks/backdrop-scene.ts`). **Yer** kişinin yazdığı şehirdir (skins'in Görünüm
  sayfası, `/skin place <şehir>`), yazmadıysa saat diliminin şehri; `MODZ_PLACE` her durumda önce gelir. On beş yer
  vardır ve hepsi tek tablodadır (`backdrop-places.ts`, `VIEWS`): dokuz şehrin kendi silueti (İstanbul, Ankara, İzmir,
  Londra, Paris, Berlin, New York, San Francisco, Tokyo), öteki her yer bulunduğu toprakla: deniz kıyısı, göl ve dağ,
  ova, çöl vahası, kuzey fiyordu, sıcak kumsal. Hangisi olduğunu bilgisayar kendi haritasından bulur (`where.ts`,
  `lands.ts`), kimseye sormaz. Yeni bir yer bu tabloya bir satır ve kendi çizimidir: uzakta siluet, suda duran bir şey,
  dönen tek lamba, geçen tekne. Tanınmasını sağlayan yapılar soldan 40 ile 1500 piksel arasında durur, daha sağdakini
  iki bilgisayar da göstermez. Önde yerin kendi zemini vardır (`backdrop-park.ts`): şehirde korkuluklu sahil parkı,
  kırda çitli çayır, çölde sazlı kum, sıcak ülkede kumsal; ağaçlar da yerine göredir (köknar, kavak, servi, çam,
  palmiye). Kar yağan yerde kumsal olmaz. Mesaj kutusu bu çimin (ya da kumun) üstünde durur; iki
  ayar aynı resmi çizer, `world` yengeçlerin sahnesini de oraya koyar. Üslup tektir: düz tonlu büyük biçimler, tek
  ışık yönü, yerde piksel küçük şeyler; bulanıklık ve siyah siluet yoktur.
  **Mevsim:** kışın ağaçlar çıplak, çim soluk, gök açık ve gridir; baharda erguvan ve lale, yazın gür yaprak, güzün
  turuncu ağaç ve yere düşmüş yaprak. Kar havaya değil yere bakar: yerde kar varsa (Open-Meteo `snow_depth`) güneşte de
  beyazdır, yağıp tutmuyorsa değildir (`isWhite`).
  **Renk:** bütün mürekkepler tek dosyadadır (`shore-ink.ts`) ve göze ulaşacakları hâlleriyle yazılır; her saat bir
  listedir, hava, mevsim ve açık pencere o listeyi renk hesabıyla (`lch.ts`) kaydırır. Uzak ufka karışır, yakın doyar.
  Seçili görünüm (Nord, Gruvbox…) göğü en çok 22° çevirir. `readable()` her mürekkebi altında söz varken 4,5:1, sönük
  sözde 4:1 kalacak kadar geri çeker (skins resmin üstünde sönük sözü gövde yazısına dörtte bir yaklaştırır, `app-look.ts`); cam bu yüzden her görünümde aynıdır (0,5) ve ayrıca kalınlaştırılmaz.
  **Çizim:** biçimler mürekkebini sınıfla söyler (`shore-draw.ts`), yani saat değişince biçim değil renk değişir. Az
  sayıda uzun yol, çok sayıda küçük parça değil: motor 131.072 karakterden uzununu almaz. Ağaç tacı ve çalı, uçları
  yuvarlak çizgilerdir, pencere sırası kesik çizgi; çim ve ön otlar bir kez çizilip yan yana döşenir (`shore-shapes.ts`).
  **Sıra:** önce duran her şey tek parça, sonra suda kıpırdayanlar, sonra yakın kıyı, en son havada kıpırdayanlar.
  Duran bir şey kıpırdayanın önüne konursa pencere boyunda bir katman daha olur ve sohbet takılarak kayar. Pencere
  boyunda kıpırdayan en çok iki şey vardır: yakın bulutlar ve yağan şey. Bütün döngüler tek vuruşta gider (saniyede 8, dinlenirken 4) ve vuruşun
  üstünde başlar: kıpırdayan her şey pencereyi yeniden boyattığı için hareketler aynı anda olur.
  **Gelip geçenler** (`backdrop-alive.ts`): yunuslar elli saniyede bir iki kez sıçrar, açıkta bir balina üç dakikada bir
  soluk verip kuyruğunu gösterir, kış dışında kimi gün bir balon süzülür, 60. enlemin kuzeyinde kimi kış gecesi kutup
  ışığı iner. Şehirlere balina, balon ve kutup ışığı gelmez; göl, nehir ve vahada yunus da yoktur. Görünmedikleri sürede
  hiçbir şey boyatmazlar; fırtınada ve siste gelmezler.
  **Hareket (kural D):** dalga kıyıya doğru uzar ve hızlanır, kabaran dalga sahile yuvarlanıp gelgit en yüksekken kırılır, yel değirmeni rüzgâr
  kadar döner, köyün bacaları tüter, palmiyeler rüzgârla eğilir,
  vapur ya da yelkenli geçer, gece fener döner ve suya ışık düşer. Tur sürerken bulutlar hızlanır ve burnun ardından Kiln
  kıvılcımları yükselir, biten turun ufku Moss, başarısızın Flare ışır. Kaynakta saniyeyle değişen şey yoktur: çizim
  ancak saat dilimi, hava, mevsim ya da durum değişince yeniden kurulur.
  **Hava:** her türün kendi göğü vardır (`backdrop-weather.ts`, `backdrop-cloud.ts`): açık ve bulutlu günde iki tonlu
  öbek bulutlar, kapalı gökte alt kenarı kabarık bir tavan, yağmur, salınarak düşen kar (çiseleme seyrek, sağanak sık),
  yağmurda yolda ve çimde su birikintisi, yerde, dallarda ve damlarda kar örtüsü,
  ufku yutan sis, fırtınada tavanın içinde arada bir çakan ışık; fırtınada tekne yoktur. Saat ya da hava değişince resim
  birden değişmez (`backdrop-change.ts`, kural D'nin "bir kez"i): renkler dokuz saniyede yenisine döner, eski ışık batar
  ya da kayar, eski bulutlar incelirken yenileri süzülür, yağmur ve kar yavaşça başlar, gelen fırtına bir kez çakar
  (oturumun ilk öğrendiği hava çakmaz). Her parça `backwards` ile eski resimden başlar ve yeni sabit resimde dinlenir;
  16 sn sonra çizim geçişsiz yeniden kurulur. Gerçek hava kişinin bir kez verdiği cevaptır (skins'in Görünüm panesi,
  `/skin weather on|off`; `MODZ_WEATHER` her durumda önce gelir).
  Güneş ve ay pencerenin kendi pikselinde, sohbetin her düzende görünen sol üst bandında yürür (`backdrop-light.ts`,
  `lightPlace`); şafakta ve akşam denizin üstünde durur: yan liste ya da sağ panel açılıp kapanınca çizim değişmez, hiçbir şey zıplamaz. Gök yavaşça
  yaşar: yakın bulutlar dakikalarca süren turlarla geçer, uzaktakiler durur, gece
  arada bir kayan yıldız geçer, donuk gökte tavan salınır; hepsi saate göre yerleşir, azaltılmış harekette durur.
- **dünya (masaüstü, `/skin world on`, gökyüzünden önce gelir):** arka planda aynı kıyı; mesaj kutusunun üstünde bant
  yoktur. Şeridin sahnesi (plan adımları, oturumun yengeci, yardımcılar; kartlar süre
  ve maliyetle) çerçevesiz, mesaj kutusunun üst kenarında durur: sohbetin gösterdiği her şeyin, uygulamanın kendi
  görev listesinin de altında. Motorun istem yanı alanından yüzer (`BesidePrompt`), hücrelerle çizilir ve bir
  istemci modülü oynatır (`foot-client.tsx`): mod yeniden çizmeden yengeçler adım atar, kart imlecin altında açılır.
  **Genişliği mesaj kutusununkidir:** kutunun sınırı noktayla, yüzen alan kod yazı tipinin hücresiyle ölçülür, yani aynı
  kutu her sistemde başka sayıda sütundur. Hiçbir şey çizmeyen bir ölçer (`foot-gauge.tsx`) kutunun kenarlarını
  uygulamanın kendisinden okur; okuyana dek sistemin ölçülmüş tahmini geçerlidir (`foot-room.ts`: macOS 122, Windows
  107 sütun). Zeminin iki ucu üç sütunda solar. Kart, motorun verdiği yüksekliğe (`floatRows`) sığdırılır: sığmayan
  satırlar ortadan çıkar, ad ve düğmeler kalır.
  Katmanlar bu sırayla boyanır; büyüyen her şey her yengecin ve işaretin altındadır. **Zemin** (`foot-still.tsx`, kanca çizer, yani `Client`
  gelmezse de durur) parkın çiminin (ya da kumsalın) kendisidir: renkleri arka planın o saatteki yer mürekkebi olduğundan (`foot-ground.ts`)
  yengeçler arkadaki parkın devamında durur, ayrı bir şerit görünmez. Her yengeç saatin ışığını biraz alır ve kuma
  gölge düşürür (`foot-light.tsx`). Kumun üstünde ot, kabuk, denizyıldızı, çakıl ve odun üç sırada durur, yakındaki
  büyük ve açık (`foot-grove.tsx`); aynı piksel resimler arka planın kumunda da yatar (`shore-things.ts`). Duraklar
  (parkta kedi, simit arabası ve kestane mangalı, kumsalda şemsiye, kumdan kale ve kamp ateşi, karda kardan yengeç;
  `foot-place.ts`) ağaç sınırı dolunca ilk bırakılan
  şeydir. Yengeçlerin ve bayrağın durduğu yerde hiçbir şey büyümez, hiçbir şey mesaj kutusunun üstündeki 53 noktayı
  geçmez. **Yaşayanlar** yalnız çizen ayrı bir istemcidir (`foot-life.tsx`): ateş ve dumanı, kalenin çevresinde gezen
  martı, rüzgârda eğilen uzun ot, gündüz martı ve kelebek, gece ateşböceği, yağmur ve kar.
  **Arazi** kancanın kendi kutularıdır (`foot-turf.tsx`): mesaj
  kutusunun kenarındaki kum ve adım işaretleri (biten: koyu yeşil yuvarlakta tik; süren: mor
  nokta; bekleyen: sönük nokta). **Ekip** istemcisi (`foot-client.tsx`): yerine varmış yengeçler ve kart; her yengecin kendi istemci örneği vardır (`only`), böylece hiçbir ağaç büyümez ve
  her biri kendi adımıyla yürür. Yengecin altında gözün görmediği bir kutu durur ve kart işaretçi ayrıldıktan kısa bir
  an sonra kapanır: yengeç işaretçinin altında yükselince bacak arasındaki boşluk kartı kapatıp açmasın diye.
  **İş** (`foot-work.ts`, hareketi `foot-gait.ts`): çalışan yengecin yanında kumda o an yaptığı görünür: arayan kazar ve
  bir şey bulur, yazan kat kat kule örer, komut çalıştıranın küçük ekranında satırlar çıkar, okuyanın kitabının sayfası
  döner, deneyenin şişesi kaynayıp renk değiştirir. Bir tur sekiz vuruştur ve her vuruş tek başına iyi bir resimdir;
  Windows'ta vuruş 0,6 saniyede bir gelir. Hiçbir şey yengecin kendi tepesini geçmez; iş, bayrağa ve adım numaralarına değmeyen
  yanda durur; dört ve daha çok yardımcıda yalnız oturumun yengecinde vardır. **Yürüyüş** (`foot-walk.ts`): adım bitince yengeçler
  yeni yerlerine yürür, gölgeleri ve işaretleri onlarla gider. **Hava ve saat** (`foot-wear.ts`): karda şapkalarında kar
  birikir, yağmurda damla süzülür, gece oturumun yengecinin yanında fener yanar, güzel günde dinlenen güneş gözlüğü takar; plan
  bitince hepsi birden sevinir. Kuru günde arada bir parkı bir kedi, kumsalı bir kaplumbağa boydan boya geçer (`foot-life.tsx`).
  **İşaret** (`foot-sign.tsx`, hangisinin taşınacağını `sign-of.ts` söyler): her yengecin başında o an yaptığını anlatan
  bir piksel resim durur: kitap okuma, büyüteç arama, kalem yazma, terminal oku komut, deney şişesi test, sandık
  kaydetme, küre web, mektup mesaj, yengeç ajan, kum saati bekleme; geçen test yeşil tik, düşen iş kırmızı çarpı,
  dinlenen uyku harfleri. Kâğıt her saatte açık, çevresi koyudur. Kişiden cevap beklenirken işaret kehribar renkli ve
  en büyük olandır; sahne o an durur, kart "senden cevap bekliyor" der (1,2 sn'den kısa süren soru gösterilmez).
  İşaret bayraktaki sayının ve 53 noktanın üstüne çıkmaz. Kıyafet işi, işaret o anı söyler; yengeç de ona göre
  kıpırdar (okuyan başını sallar, arayan yana bakar, yazan adım atar). **Anlar** (`foot-cue.ts`, `foot-life.tsx`):
  biten adımın rozetinden bir kez kıvılcım sıçrar (2,7 sn), bütün plan bitince kuma bir kez konfeti iner (6 sn).
  Kart açıldığı ilk çizimde tamdır, adım adım girmez: zamanlayıcıyla üç karede girerken sahibi onu "saniyede 5 kare"
  açılıyor gördü (2026-12-07); işaretçi aynı yengecin üstünde gezerken hiçbir şey yeniden çizilmez.
  **Tür ve boy** (`species.ts`): her ajan modelinin ailesinin canlısıdır (Fable kıskaçları havada yengeç, Mythos
  sırtı kehribar dikenli, Opus koyu bantlı kuyruklu ıstakoz, Sonnet sarmal kabuklu keşiş, Haiku ak kuyruklu
  karides); kıyafet yine işi söyler ve hepsine uyar, ayırt eden parça arkadadır (`bk`) ve çalışırken sallanır.
  Oturumun yengeci en büyüktür; yardımcının boyu ailesine göre başlar, eforuyla biraz büyür ya da küçülür, hiçbir
  küçük aile bir Fable'ı geçmez. Bilinmeyen modelin ajanı eski yengeçtir. **Gelenler** en üstte ayrı bir istemcidir
  (`foot-arrive.tsx`): yeni yardımcı
  yerine sekiz yoldan biriyle gelir (şemsiyeyle süzülür, düşüp seker, balonla iner, zıplar, yay çizerek uçar, yerde
  kayarak gelir, küçük bir bulutla iner, topraktan çıkar); kişi yukarı kaydırmışsa kenarın altından tırmanır.
  Gövdesi düşerken uzar, her inişte basılır; inişte toz kalkar, balon uçup gider, bulut dağılır. Hareket kareye
  değil saate bağlıdır (geç kalan kare daha uzağa çizer, daha geç değil) ve bu istemcinin bir karesi yalnız gelen
  yengecin kutularıdır: uygulama her karenin ağacını bütün yollar, küçük ağaç akıcı çizilir (ölçüm 2026-12-07: bütün
  sahne tek ağaçken saniyede 20–30 kare ve 70–80 ms takılmalar). Yarı saydam renk (`rgba()`, sekiz haneli hex)
  kutularda çizilir, yazıda çizilmez. Dolu kutu altındaki tıklamayı yutar: bu yüzden sahnenin arkasında tam boy sis
  yoktur, derinliği kumun tonları ve sıraları verir. Yuvarlak, tik ve çiçek birer yazı işaretidir (kutu köşeli, işaret pürüzsüz
  çizilir); yeri ölçülmüş ortasına göre hesaplanır. İstemci imleci yalnız kendi çizdiği yerde duyar; her ağaç en çok
  100000 karakterdir; en çok beş yardımcı çizilir, on ikiden (dört ve fazla yardımcıyla yediden) uzun planın işaretleri düz noktadır. Kural D'nin
  buradaki hâli: iş sürerken otlar rüzgârda eğilir ve bayrak dalgalanır (130 ms'de bir kare); dinlenirken sahne dokuz
  karede bir nefes alır, yani yaşayan bir yer olarak kalır ama dikkat çekmez; hareket azaltılınca ya da pencere
  arkadayken durur, gelen yardımcı o zaman doğrudan yerinde durur.
  Çalışan yardımcıların kartı sohbet satırında ayrıca çizilmez. Sahne, sohbet ne gösterirse göstersin yerinde kalır. Cam 0,5'tir (iki yerde: skins `WORLD_GLASS`, `sky-palette.ts` `GLASS`).

## 8. Kod kuralları
Dosya ≤300 satır, fonksiyon ≤40 satır, ≤3 parametre, sihirli sayı yok, boş catch yok. Davranış testi;
`claude plugin validate` + `claude plugin test` yeşil. Görsel değişiklikte `bin/preview <mod>` ile PNG'ye bak:
`tests/preview.test.tsx` her durum için `console.log('@@TREE@@<etiket>@@' + JSON.stringify(await ui.drawn()))` yazar.
Asıl (upstream) modlarda: kaynak belirt (README "Dayandığı proje"), LICENSE'ı koru, davranışı bozma.

Motorun doğrulayıcısının koyduğu, türlerde yazmayan kurallar (2.1.295–296):
- `$` başka dosyadan içe aktarılan bir fonksiyona geçirilemez. Motor çağrıları kancanın dosyasında kalır; öbür dosyalara
  `$` üstüne kurulmuş düz fonksiyonlar (bir `io` nesnesi) verilir.
- `$.state.get/set` referansının `plugin` ve `key` alanı dize sabiti olmalı (o dosyada ya da o dosyanın bir `const`'unda);
  atom'lar da onları kullanan her dosyada ayrı tanımlanır.
- Bir zamanlayıcıdan, bir basıştan ya da başka bir `state.set` kancasının içinden yapılan yazım, modun kendi `state.set`
  kancalarını tetiklemez: hub kartı gibi türetilen değeri yazan yer kendisi günceller.
- Ortak hakem (`kit/judge.ts`): sınıflandırma gereken yerde tek çağrı, haiku, kısa zaman aşımı; başarısızlıkta kişinin
  akışını bozmayan varsayılan.

## 9. MODZ ana paneli ve mod veri yolu
Sağda **tek** panel vardır: `modz` modunun paneli. Açılışta kapalı gelir (`openOnStart` ile açık); alt bilgideki
"modz paneli" düğmesi ya da `/modz` açar. Her özellik oradan bir tıkla açılır; Plan, Ajanlar, Dosyalar, Testler,
Geri dönüş noktaları ve Kullanım sayfalarını hub kendi panelinde çizer (`pages/`), öteki modlar kendi panelini açar.
Modlar birbirini doğrudan çağırmaz; `$.state` yazımları ve `state.set` kancalarıyla konuşur:

- **Aç isteği:** ana panel `{ plugin: 'modz', key: 'open' }` değerine `{ pane, at }` yazar. Paneli olan mod
  `on('state.set', { plugin: 'modz', key: 'open' }, …)` ile dinler, `next(e)`'den sonra `pane` kendi anahtarıysa
  kendi `$.ui.open`'ını çağırır (komut değil). Kanca `.catch(($, e, next) => next(e))` taşır.
- **Tek panel (sahne):** hub, kataloğu ve her modun paneli sağda **aynı yerde sırayla** görünür; sekme yığılmaz
  (`kit/stage.ts`). Paneli açılan mod, açıldıktan sonra (`isPlaced`) kendi `{ plugin: '<mod>', key: 'shown' }`
  değerine `{ pane, at }` yazar. Hub bunu duyunca kendi panellerini kapatır ve `{ plugin: 'modz', key: 'stage' }`
  değerine o paneli yazar; açık paneli olan diğer her mod `state.set { plugin: 'modz', key: 'stage' }` kancasında
  `isOffStage(e.value, kendiAnahtarı)` ise kendi panelini kapatır. Hub geri gelince (satırı, "‹ modz", `/modz`)
  sahneyi `modz` yazar. Cevap vermeyen bir mod hub'ı yerinde bırakır: boş panel olmaz. Her açılış `focus: true`
  (alt bilgi düğmesi hariç, aşağıda).
- **Satıra basış:** motor, kişinin klavyeyi verdiği panelin üstüne yeni paneli göstermez, `focus: true` istense bile;
  masaüstünde satıra tıklamak hub'a klavyeyi verir. Modun `shown` cevabı da hub'ın kendi yazımının içinde kaldığı için
  hub'a ulaşmaz (re-entry). Bu yüzden hub önce sahneyi `modz` yazar (sekme arkasında kalan panel kapanır), klavye
  kendisindeyse boş bir yedek panel (`modz-hold`) açar, `modz.open` yazar ve kendini kapatır: en son açılan panel öne
  gelir. Öndeki hâlâ yedekse mod cevap vermemiştir ve hub geri açılır.
- **Sabit basış tutamacı:** JSX her çizimde yeni tutamaç verir, host da yeniden çizimde eskileri bırakır; masaüstü
  son boyadığı ağaca tıkladığı için araya giren her çizim tıklamayı düşürürdü. Button, Input ya da Select çizen her
  `ui.render` kancası ağacını `pinned(e, ağaç)` ile döner (`kit/pin.ts`): her öğe yeri ve anahtarı için ilk aldığı
  tutamacı korur, eski ağaç da basılabilir kalır. Değişmeyen değer `$.state`'e yeniden yazılmaz (`kit/same.ts`).
- **Özet kartı:** her mod kendi `{ plugin: '<mod>', key: 'hub' }` değerine `HubCard` yazar; ana panel
  `on('state.set', { key: 'hub' }, …)` ile hepsini toplar. Yalnızca gösterilen metin değişince yazılır.
- **Canlı satırlar (`live`):** kartın isteğe bağlı alanı; modun o an çalışan işini hub'ın kendi yüzüne koyar, panel
  değiştirmeye gerek kalmaz. `lines` en fazla 4 satırdır (`label` ≤200, hub sarar: ajanın görevi, planın şimdiki adımı; `value` ≤16:
  ölçülmüş kısa bir gerçek, "$0,12"), `more` satırlara sığmayanların sayısıdır ("+2 tane daha"). Süre **yazılmaz**:
  mod `since` (başlangıç, ms) verir, geçen süreyi hub çizerken hesaplar. Böylece işleyen saat modda tek bir `$.state`
  yazımına mal olmaz; kart yine yalnızca gösterdiği metin değişince yazılır (ajan başladı/bitti, maliyet kuruş
  değiştirdi, adım değişti). Bugün yazanlar: savvy-progress (çalışan ajanlar: ilk 3 ve `more`), plan-steps (şimdiki
  adım). Bozuk satır atılır, satırsız `live` yok sayılır (`hub.ts: cardOf`).
- **Panelsiz mod (`isBandOnly`):** paneli olmayan, tuttuğunu istem alanındaki kendi kartında ya da sorusunda soran mod (Blast Radius,
  Secret Guard) kartına `isBandOnly: true` koyar. Satırı yalnızca `detail` bir şey söylerken çizilir (`warn` ile "Şu an"a
  çıkar); basış panel istemez, sorunun istem alanında beklediğini söyler. İş bitince mod `detail: ''` yazar ve satır kalkar.
- **Hub'ın görünüşü (masaüstü, `hub-desk.tsx`):** her söz `Text`'tir, sütuna göre sarar; resim yalnızca küçük `modz`
  işareti ve her satırın piksel ikonu (`hub-draw.ts`, renk = durum: kil çalışıyor, amber bekliyor, kırmızı hata). Bir
  satır: ikon, adı taşıyan `plain` bir Button (`open-<pane>`, etiketi satırın başlığı, hiçbir çizimde değişmez;
  satır kutusu `row-<pane>` anahtarlı, üstüne gelince ad kil rengine döner), sağ ucunda aynı satırda modun kısa
  değeri ("42/42 geçti", "3 dosya değişti"). Bölüm başlıkları ve satır açıklamaları (`hint`) yalnız tanıtım kartı
  dururken, düzenlerken ya da sığmayınca çizilir; panele alışan kişi bir satırda ad ve değer okur (2027-01-02). Başlıkta mod sayısı yok; yalnız katalog okunamadıysa ya
  da yeni sürüm varsa bir söz. Bölümler: Çalışma (Plan, Ajanlar, Dosyalar, Son turu izle, Ekip odaları), Güvence,
  Ölçüm ve ayarlar (Kullanım, Sonraki sohbete not, Görünüm, Ayarlar: modların seçeneklerinden insanın değiştirmek
  isteyeceği birkaçı, tek sayfada, tek basışla), en sonda **Bakım** (Modlar, Araç bağlantıları, Kullanılmayan eklentiler, Güncellemeler):
  katlı gelir, başlığı kendi düğmesidir (`fold-upkeep`, etiketi hep "Bakım"; açık/kapalı yanındaki `Text`'te).
- **Tek cümle (`lead.ts`, masaüstü):** hub'ın başında, her satırdan önce okunur: "Claude senden cevap bekliyor", "2 şey
  seni bekliyor", "Claude çalışıyor", "Yardımcı ajanlar çalışıyor", "Plan bitti" ya da "Sakin"; bu sırayla ilk uyan.
  Bekleyen varsa cümle `warning` rengindedir. Boşta "Claude hazır", iş yeni bittiyse "Sıra sende" ve ne zaman bittiği;
  planda adım kaldıysa altında tek ana düğme, **Devam et** (`canCarryOn`). Çalışıp çalışmadığını savvy-progress'in `self` değeri söyler; o mod yoksa
  çalışan satırlar. Kartın isteğe bağlı `progress: { done, total }` alanı (plan-steps yazar) cümlenin altında çubuk ve
  "6 adımdan 2 tanesi bitti, 4 adım kaldı" olur; kalan süre ölçülmediği için söylenmez. Plan satırı o zaman yalnız süren
  adımı yazar.
- **Son isteğin (`recent.ts`, `recent-hooks.ts`, `recent-desk.tsx`):** tur bitince kişinin ne istediği, hangi dosyaların
  değiştiği (basınca açılır) ve iki düğme: "Değişenleri gör" (Dosyalar) ve "Geri al" (o istekten önceki ilk geri dönüş
  noktasını açar). Claude çalışırken çizilmez. Sohbet başına bir kayıt `$.store`'da (`recent`) kalır, en çok 40 sohbet.
- **Kalan hak (`meters`):** kart en çok üç ölçü verebilir; hub bunları pil gibi çizer, çubuk **kalanı** gösterir. Panel
  dar ise (`METER_COLUMNS`) çubuk çizilmez, ad ve sayı kalır.
- **Kartın istediği iş (`ask`):** kart bir düğme verebilir; satırın altında çıkar, Claude çalışırken çizilmez. `text`
  varsa basınca kişinin mesajı olarak gönderilir (test-badge: "Claude düzeltsin"); `act` varsa `modz.act` ile moda geri
  verilir (hud-pro: hafızanın %70'i dolunca "Şimdi özetle"). `note` nedenini tek cümleyle söyler; `isBusy` iş sürerken
  düğmenin yerine sözünü bırakır ("Özetleniyor…"). Dolan hafıza alarm değildir: uzun sohbet o hâlde saatlerce çalışır,
  cümle "1 şey seni bekliyor" demez (2027-01-02).
- **Tanıtım kartı (`lead-desk.tsx`):** panelin ne işe yaradığını üç cümlede söyler; "Anladım" denene dek en üstte durur,
  sonra bir daha çıkmaz (`$.store` `isIntroSeen`).
- **"Şu an" alanı:** cümlenin altında, bölümlerin üstünde (`now.ts`). Sıra: kendi başlığı altında **Seni bekleyenler**:
  `bad`, sonra `warn` kartlar (başarısız test, izin bekleyen komut). `warn` yalnız kişiden bir şey istenince yazılır:
  kaydedilmemiş dosya işin olağan hâlidir, `idle` kalır (2027-01-01). Ardından **Şu an**: planın şimdiki adımı
  (plan-steps'in `live` satırı), çalışan ajanlar, `live` taşıyan öteki kartlar. Kullanım kendi bölümünde kalır. Her biri modun kendi satırıdır, bölümünden yukarı **taşınmış** (aynı anahtarlar), altında
  değeri ve canlı satırları düz yazı olarak ("görev · 12 dk · $0,84"). Taşınan satır bölümünde bir daha çizilmez;
  satırı kalmayan bölümün başlığı da çizilmez; düzenleme
  sırasında alan çizilmez. Süre metni
  bir dakikanın altında 10 sn'lik adımlarla söylenir ve hub yalnızca `since` taşıyan bir kart varken kendi 10 sn'lik
  vuruşuyla yeniden çizilir (`cards.ts`; yazım yok). Hiçbir şey çalışmıyorken vuruş da yoktur.
- **Kullanım sayfası tek bakışta okunur:** önce hüküm cümlesi, sonra her hak üç kısa satır (ad ve yüzde, çubuk, yenilenme).
  Maliyet ve ağırlanan modlar birer satırdır: adı kendi katının düğmesi (etiketi değişmez), sağda durumu. Ne işe
  yaradığı, ayrıntıları ve komutları katın içindedir; uyaran satır nedenini kapalıyken de söyler.
- **Başka panelde ağırlanan mod:** hud-pro çalışırken `{ plugin: 'hud-pro', key: 'host' }` değerine `true` yazar;
  session-budget, cache-tax ve effort-router o zaman bölümlerini Kullanım paneline verir ve hub kartı yazmaz. Hub
  bu değeri çizerken okur ve bu üç modun satırını (bilinen Efor satırı dahil, eski bir kartı kalmış olsa bile)
  çizmez (`hub.ts: withHosted`).
- **Komut ve ayar dizini:** `/modz help` ve terminaldeki katalog, kurulu her modun slash
  komutlarını (`$.command.list()`; motor komutun hangi eklentiden geldiğini söyler, tablo tutulmaz) ve ayarlarının
  yerini (manifest'teki `userConfig` anahtarları, `/plugin` altında) listeler. Kurulu olmayan her mod için katalog
  tam kurulum satırını (`/plugin install <mod>@modz`) seçilebilir metin ve "Kopyala" düğmesiyle verir; çekirdek set
  önce: modz, savvy-progress, plan-steps, filetree, blast-radius, secret-guard, checkpoint, hud-pro (`guide.ts`).
- **Modlar sayfası (masaüstü):** her mod insanın bildiği adıyla (`meta.ts` `title`; paneldeki sayfasının adıyla aynı
  sözler), altında tek satır ne yaptığı, varsa komutu; kod adı sağda soluk. Seçenek adları, sürüm ve kaynak orada
  yazılmaz: seçenekler Ayarlar sayfasında, kaynak README'dedir. Çizim yok, hepsi söz (2027-01-01).

- **Eve dönüş:** hub çalıştıkça `{ plugin: 'modz', key: 'isOn' }` `true`'dur. Hub'ın açtığı her panel bunu çizerken
  okur ve açıksa ağacın başına `HomeButton` (`kit/home.tsx`, "‹ modz") koyar. Basınca mod kendi
  `{ plugin: '<mod>', key: 'home' }` değerine `{ at }` yazar; hub `state.set { key: 'home' }` ile duyar ve kendini
  `focus: true` ile açar, kapanmışsa yeniden, ve sahneyi `modz` yazar: mod paneli kapanır, hub aynı yerde belirir.
- **Alt bilgi düğmesi (masaüstü):** prompt altındaki soluk mod etiketleri (`SessionMode`) `modz` tarafından çizilir:
  motorun `modes` etiketleri aynı sırada ve ` & ` ile kalır, sağlarına `plain` + `dimColor` bir "modz paneli" düğmesi
  (`modz-panel`; etiketi her dilde tek, panelin açık/kapalı olmasıyla değişmez) gelir. Yalnız açar ya da öne getirir:
  hub'ı sahneye `focus` istemeden açar (klavye prompt'ta kalır), asla kapatmaz. Neden: uygulama yan panelini kendi
  düğmesiyle katlayınca motor hub'ı hâlâ `isShown` sayar; aç/kapa düğmesi o durumda görünmeyen paneli kapatıyor, ancak
  ikinci basış açıyordu (2026-12-05 basış kaydı). Kapatmak uygulamanın kendi ✕'idir. Şeridin "modz paneli" düğmesi de
  aynı işi yapar, ama şerit anket sırasında ve hub açık demeden önce çizilmez; alt bilgi düğmesi bu yüzden hep
  çizilir, panele giden ve hiçbir modun durumuna bağlı olmayan tek yol odur. Terminalde alt bilgi
  motorundur; orada `/modz` var. Masaüstü motoru bu yüzeyde Box/Text/Button kabul eder (`bin/modz desk`).
- **Hızlı açılış:** hub'ın çizimi okumalarını yan yana yapar (`Promise.all`); meşgul kanca işçisinde her `await` sıra
  bekler. Katalog (yirmi kadar dosya) 30 dk tutulur; eskimişse çizim eldekini hemen kullanır, yenisini arkada okur.
  Hub öne gelince (`show`) katalog yeniden okunur, değiştiyse vuruş (`beat`) hub'ı yeniden çizer; çizimin içinden
  yazım yapılamadığı için bu iş açılıştadır, çizimde değil.
- **Köy (`/skin world on`, masaüstü):** wordmark'ın altında projenin her sohbeti bir yengeç; üstüne gelince kartı
  başlığını, ne yaptığını ve ne zamandan beri (bekliyorsa önce, amber), planı varsa adımını söyler (`village.ts`).
  Birden çok sohbet varken her yengeç başının üstünde numara taşır ve resmin altında aynı numarayla, aynı renkte bir
  satır kimin sohbeti olduğunu, ne yaptığını, adımını ve çalışan yardımcılarını söyler. Başka sohbetin adı düğmedir:
  uygulamanın kendi bağlantısıyla (`claude://resume`) o sohbeti açar, ad tek satıra kesilir (düğme saran adı ortalar).
  Biri bekliyorsa en üstteki cümlenin altında “… sohbetine geç” düğmesi durur; açılamazsa kısa bir bildirim söyler.
  Bir sohbetin yengeci her
  yerde aynıdır: görünümü tek yerde belirlenir (savvy-progress `home-dress.ts`), her oturum bunu kalp atışıyla
  ötekilere bildirir, köy başka sohbetin yengecine kendi uydurduğu bir renk vermez.
  Yer, sohbetin arkasındaki kıyının küçüğüdür (`village-shore.ts`), aynı yer, mevsim ve havayla: karşı kıyı, tekne, ağaç ve yerdekiler arka
  planın kendi çizimleri, renkler yengeçlerin sahnesininki (`groundSeen`). Yalnız bu alçak banda sığmayanlar (güneş,
  bulut, su, kumun kenarı) burada yeniden çizilir; hiçbiri kımıldamaz. Bir sohbet çalışırken fenerin lambası yanar.
  Plan sayfasının yolu da bu kıyıda yürür (`pages/plan.tsx`): taşlar ön çimde, hedefin bayrağı ağacın solunda,
  yolun altında başka bir şey yatmaz; manzara kapalıyken sayfa kendi sade arazisini çizer.
  Resim kendi çerçevesini doldurur (`width="100%"`, viewBox): sabit genişlik panelden genişken uygulama çerçeveyi
  küçültüyor ve üstüne gelme alanları yengeçlerden kayıyordu (2026-12-07).
- **Kişiye göre düzen:** hub'da "Düzenle" satırları yukarı taşır ya da gizler; gizlenenler "Gizli" bölümünde
  "Göster" ile bekler, "Sıfırla" hepsini geri koyar. Düzen `$.store`'da (`layout`: `{ hidden, order }`) oturumlar
  arasında kalır.
- **Yeni mod:** hub'ın tanımadığı bir mod da satır alır: kartına kendi `title`, `hint`, `icon` (kit ikon adı),
  `section` (`work`, `safety`, `meter`) ve `badge` ("Beta") alanlarını yazar, `modz.open` isteğini dinler, `home`
  değerini yazar. Tanınan modlar için hub'ın kendi sözcükleri geçerlidir; bilinen bir paneli başka mod alamaz.

```ts
type HubTone = 'idle' | 'live' | 'ok' | 'warn' | 'bad'   // lo · Iris · Moss · Amber · Flare
type HubLine = { label: string; since?: number; value?: string }   // ne çalışıyor · ne zamandan beri (ms) · kısa gerçek
type HubMeter = { label: string; left: number; tone: 'idle' | 'warn' | 'bad' }   // kalan yüzde, 0-100
type HubAsk = { label: string; text?: string; act?: string; note?: string; isBusy?: true }   // düğmenin sözü · gönderilecek mesaj ya da moda dönecek iş · nedeni
type HubLive = { lines: HubLine[]; more?: number }
type HubCard = { pane: string; detail: string; tone: HubTone; at: number
                 title?: string; hint?: string; icon?: string; section?: 'work' | 'safety' | 'meter'; badge?: string
                 live?: HubLive; isBandOnly?: true; progress?: { done: number; total: number }
                 meters?: HubMeter[]; ask?: HubAsk }
```

| pane | mod | panel başlığı |
|---|---|---|
| agents | savvy-progress | Ajanlar |
| files | filetree | Dosyalar |
| plan | plan-steps | Plan |
| transceiver | transceiver | Ekip mesajları ("Deneme" rozetiyle) |
| tests | test-badge | Testler |
| checkpoints | checkpoint | Geri dönüş noktaları |
| replay | replay-theater | Son turu izle |
| usage | hud-pro | Kullanım |
| effort | effort-router | Düşünme düzeyi |
| handoff | handoff | Sonraki sohbete not |
| skins | skins | Görünüm |
| modz-mods | modz | Modlar (modz'un ikinci paneli) |
| reflect-ideas | reflect-mod | Fikirler (hub satırı yok; `/mine` açar) |

`detail` tek satır, Türkçe, kısa; sözcükler bütün çizilir ve kayar (§10.5), hub yalnız 200 karakterde keser (hub.ts `DETAIL_MAX`), ölçülmüş gerçek ("2 ajan çalışıyor", "41/42 geçti", "3/9 adım"); bilinmiyorsa
boş dize. Panel başlıkları tabloda yazıldığı gibidir; iki sekme aynı adı taşımaz.

## 10. Sade dil

MODZ'un amacı: ajanın ne yaptığını, hiç kod yazmamış biri de net anlasın. Bu her mod, her panel ve her satır için geçerlidir.

1. **Önce ne işe yaradığı.** Metin, şeyin adını değil kişiye ne yaptığını söyler: "Son test ve lint koşusu" değil
   "Testlerin son sonucu". Kısaltma ve iç ad (hook, pane, MCP, CI, diff) tek başına durmaz.
2. **Terim yalnızca parantezde.** Kişi o terimi başka yerde (sohbette, GitHub'da) göreceği için sade adın ardından bir kez
   parantez içinde verilir: "çalışma dalı (branch)". Düğme ve hap gibi kısa etiketlerde parantez de düşer.
3. **Ortak sözlük.** Aynı şey her modda aynı sözle söylenir:

| terim | Türkçe | English |
|---|---|---|
| commit | kayıt, kaydedilmiş sürüm | saved version |
| branch | çalışma dalı | line of work |
| push / pull | ortak kopyaya gönder / ortak kopyadan al | send to / bring in from the shared copy |
| PR | değişiklik isteği | change request |
| CI, checks | otomatik kontroller | automatic checks |
| lint | yazım kuralları denetimi | style-rule check |
| diff | değişiklikler | changes |
| checkpoint | geri dönüş noktası | restore point |
| context | sohbetin hafızası | the chat's memory |
| token | kelime parçası (sayıyla: "129k token") | word pieces (with a number: "129k tokens") |
| cache | hazır tutulan sohbet | the chat kept ready |
| rate limit, 5h window | kullanım hakkı, 5 saatlik hak | usage allowance, 5-hour allowance |
| effort | düşünme düzeyi | thinking level |
| low / medium / high | az / orta / derin düşünme | light / medium / deep thinking |
| xhigh / max | çok derin / en derin düşünme | very deep / deepest thinking |
| turn | tur (mesajın ve yanıtı) | turn (your message and its answer) |
| prompt | mesajın | your message |
| subagent | yardımcı ajan | helper agent |
| worktree | projenin ayrı çalışma kopyası | separate copy of the project |
| secret, API key | gizli anahtar | secret key |
| .env | gizli ayar dosyası (.env) | secrets file (.env) |
| skin | görünüm | look |
| pane | panel | panel |

   Düşünme düzeyinin adı tek başına durduğu her yerde tam söylenir ("Opus 5.5 · derin düşünme"); başlığı zaten
   "Düşünme düzeyi" olan bir panelin sütununda ya da hub satırında "düşünme" düşer ("derin", "çok derin"). Motorun
   kendi adı (`high`, `xhigh`) ekranda yazılmaz.

4. **Araç çağrıları.** Bir araç çağrısı gösterilen her yerde (satır, kart, geçmiş) `kit/plain.ts` `plainCall(tool, input, lang)`
   cümlesi öne gelir; aracın kendi adı ve hedefi isteyen için arkasında, soluk durur (Ajanlar sayfasının adım listesinde
   bu ince yazı da yoktur: yalnız saat, cümle, sonuç; 2026-12-05). Kural tablosudur: model çağrısı yok.
   Ajan çağrıyla birlikte kendi açıklamasını yazdıysa (`purposeOf(input)`: komutun `description` alanı) o söz öne
   geçer ve tek başına durur: altına ikinci bir kural cümlesi ya da birden çok işi yapan bir komut için numaralı döküm
   yazılmaz (sahibi 2026-11-23: "çok kalabalık"). Açıklama çağrının içinden okunur, token harcamaz.
   **İşin resmi:** her adımın başında işin türünü gösteren çıplak ikon durur (`kindOf`: inceleme, arama, değişiklik,
   komut, kontrol, sürüm kaydı, GitHub, kurulum, silme, internet…); katlanmış bir grubun altında adımları sırayla,
   her biri kendi sözüyle durur; türleri ayrıca toplayan bir çizim yoktur (grubun katlı satırı işi zaten sayar).
   Bir komut satırında silme, dosya değiştirme ya da internetten indirilen betiği çalıştırma varsa cümle ve ikon onu
   söyler, borunun başındaki komutu değil (`find . | xargs rm` "Dosya siliyor"; `kit/plain-special.ts` her özel durumun
   cümlesini ve türünü tek kuraldan verir). Renk yine yalnızca durumdur (§0): süren adım vurgu, başarısız adım Flare.
   Tek tek az şey söyleyen çağrılar (dosya okuma, arama) sayısıyla tek adıma toplanır; iki adım arasındaki bekleme söylenmez.
   **Neden:** ajanın bir adımdan önce yazdığı cümle (`reasonOf(answer)`: `turn.step` yanıtının görünen metni) o adımın
   çağrılarının nedenidir; ajanın kendi sözü olarak adımın cümlesinin yerine geçer (`e.why`). Ajan bunu
   yazsın diye modz isteğe bağlı olarak her turda bir kez kısa bir istek ekler (`sayWhy`, varsayılan kapalı: aynı
   cümle üç yerde tekrarlanıyordu ve her adımda çıktı harcıyordu). İki çıktıyı ayırmak için ekrana basılan satır (`echo ---`) adım sayılmaz.
   **Dosyalar açılır:** ajanın dokunduğu dosyalar, açık kartın "Dosyalar" bölümünde dosyayı açan adlardır
   (`kit/file-ref.tsx`), Markdown bağlantısı olarak: oturumun klasöründeki (ya da karalama klasöründeki) dosyayı
   uygulama kendisi Claude'un dosya bölmesinde açar, mod basışı almaz; dışarıdaki dosyayı mod alır ve sahibin
   seçtiği editörde açar (`MODZ_OPEN_WITH`, yoksa Antigravity IDE, Antigravity, Cursor…; Xcode asla,
   `kit/file-open.ts`, `kit/file-side.ts`). Üstünde beklenince yüzen bir kart ilk satırlarını, resimse küçük halini,
   en altında nerede açılacağını ("Claude'da açılır", "Cursor ile açılır") gösterir (2026-12-07). Aynı dosya
   adımların altında ikinci kez listelenmez.
5. **Kısa kalır, ama kesilmez.** Sade olmak uzun olmak değildir. Okunacak cümle Svg'de değil `Text`'tedir: sütuna
   göre satır kaydırır, seçilip kopyalanır; masaüstünde "…" ile kesilmez. Kısaltma yalnızca terminalde (tek satırlık
   satır) ve Svg'deki küçük etiketlerde (§3) kalır. Biten iş geçmiş zamanla söylenir ("okudu", "read"): `kit/plain-done.ts`
   `doneOf`, her kalıbın fiili için kapalı bir tablo; testi her cümlenin bir geçmiş biçimi olduğunu denetler. Bağlı
   servis (MCP) çağrısı girdisinden ne yaptığını söyler: açtığı sayfa (`url`, `page.goto(…)`) ya da aradığı söz (`query`).
   Aynı şeyi söyleyen iki satır alt alta durmaz: üstteki satırın (uygulamanın kendi satırı, ajan kartı) söylediği
   tekrarlanmaz, art arda aynı çağrılar "×N" ile tek satır olur.
   Satıra sığmayan uzun, boşluksuz söz (dosya yolu, virgülle dizilmiş dosya listesi) sütunu taşırmaz: satırda dosya
   adına kısalır (`finding.ts` `findingOf`), uzun metinde eğik çizgi ve virgülden sonra kırılır (`breakable`). Daralan
   bir sütunun kutusu `minWidth={0}` taşır; yoksa masaüstü onu en uzun sözü kadar geniş tutar ve satırı panelin
   kenarında keser (2026-12-05, Ajanlar sayfası).
6. **Ajan kartı okuma düzeni (2026-12-05).** Satır: ad ve durum; görev başlık; tek satır şimdi/sonuç (raporun ilk
   cümlesi, yollar dosya adıyla, işaretsiz); süre, maliyet, adım soluk etiketli ayrı öğeler. Açık kart başlıklı
   bölümlerdir, aralarında boşluk: Görev (ilk satırlar + "Tamamını göster"), Şimdi/Sonuç (rapor `Markdown`, ilk
   bloklarda katlı), Adımlar (saat · cümle · ✓/✗, en yenisi üstte, beşten sonrası katlı), Dosyalar (bağlantı listesi),
   sonra mesaj kutusu ve durdur, en altta soluk ek bilgiler. Hiçbir bölüm bir başkasını ya da satırı tekrarlamaz.
   Bir satıra sığmayan bilgi (ör. prompt üstü şeridin olgu satırı) harf değil, önem sırasına göre bütün olarak düşer.
   Her sayı bir kez ve etiketiyle söylenir ("1 ajan çalışıyor · 2 bitti", "5 saatlik haktan %56 kaldı").
7. **Komut ve ayar adları değişmez.** `/hud`, `MODZ_LANG`, seçenek anahtarları oldukları gibi kalır; açıklamaları sadeleşir.
