// Made-up prompts for the trigger test (tests/trigger.test.ts): corrections aimed at Claude, and ordinary work.

export const CORRECTIONS = [
  'no, use pnpm', 'no - use pnpm', 'nope, the tests live in spec/', 'wrong, that file is generated',
  'actually npm, not pnpm', "don't add comments to every line", 'do not touch the migrations folder',
  'never commit to main', 'stop running the whole suite, just the failing test', 'always answer in English',
  'from now on run lint before you commit', 'I prefer tabs over spaces', 'use vitest instead of jest',
  'I told you to keep the old API', 'you keep forgetting the changelog', 'remember to bump the lockfile',
  "you shouldn't mock the database", 'next time ask before deleting files', 'never print secrets',
  'hayır, pnpm kullan', 'hayır, bu repoda hep pnpm kullan, npm değil', 'yanlış, o dosya otomatik üretiliyor',
  'bundan sonra testlerde gerçek DB kullan', 'İngilizce yazma, Türkçe cevap ver lütfen', 'asla main dalına push etme',
  'her zaman önce testi yaz', 'yorum satırı ekleme', 'migrations klasörüne dokunmayın', 'npm yerine pnpm kullan',
  'kaç kere söyledim, console.log bırakma', 'tabları tercih ederim', 'hep böyle yapıyorsun, testleri unutuyorsun',
  'нет, используй pnpm', 'никогда не пиши в main', 'всегда отвечай по-русски',
  // Everyday ways to say "from now on" the old list never heard (2027-01).
  'bundan böyle Türkçe yaz', 'bundan sonraki işlerde de böyle yap', 'bir dahaki sefere testleri de çalıştır',
  'sonraki sefer önce planı göster', 'artık commit mesajlarını kısa tut', 'kısa yaz artık', 'her seferinde önce bana sor',
  'her defasında ekran görüntüsü koy', 'sürekli böyle çalış', 'mutlaka testleri çalıştır lütfen', 'ileride de böyle devam et',
  'bunu kural yap', 'bunu hatırla', 'bunu aklında tut', 'bunu kalıcı yap', 'her işten sonra bana özet ver',
  'her PR’da iki resim koy', 'bir daha sormadan dosya silme', 'yorum satırı eklemesin', 'varsayılan olarak İngilizce yaz',
  'from here on use tabs', 'every time you finish, run the tests', 'remember this: we use pnpm', 'keep doing it this way',
  'make it a rule', 'впредь пиши коротко', 'запомни: мы используем pnpm', 'больше не делай так',
] as const

export const ORDINARY = [
  'fix the login bug', 'use the staging database for this test run', 'why is this not compiling?', 'add a dark mode toggle',
  'should we split this file?', 'is there no index on that table?', 'the build fails with exit code 1', 'can you use a map here',
  'write tests for the parser', 'what does this regex do', 'refactor the auth middleware', 'it does not load on Safari',
  'make the button bigger', 'run the migrations', 'explain this stack trace', 'deploy to preview',
  'there is no README yet, write one', 'how should I name this hook?', 'rename userId to accountId everywhere',
  'check the CI logs', 'use this screenshot as reference', 'the page is not responsive on mobile', 'add pagination to the list',
  'bunu düzelt', 'şu dosyaya bak', 'lütfen testleri çalıştır', 'hepsini tek tek kontrol et', 'login sayfası açılmıyor',
  'bu fonksiyonu kullanarak bir örnek yaz', 'neden derlenmiyor?', 'bir README yaz lütfen', 'veritabanı bağlantısını kur',
  'şu hatayı açıkla', 'buton rengini değiştir', 'mobilde menü kayıyor', 'yeni bir endpoint ekle', 'hepsi geçti mi?',
  'проверь логи', 'почему не работает сборка?', 'добавь тесты', 'what is wrong with this query?', 'no idea why it crashes, look at it',
  // The same words in a report or a question, and orders for this one task.
  'artık açılmıyor', 'uygulama artık yavaş mı?', 'her seferinde çöküyor', 'neden her seferinde çöküyor?', 'sürekli hata veriyor',
  'artık düzeldi', 'bir daha dene', 'her dosyayı kontrol et', 'sonraki adıma geç', 'hatırlatma ekranını aç', 'kalıcı olarak sil',
  'it crashes every time', 'it no longer loads', 'what is enabled by default?', 'больше не открывается',
] as const
