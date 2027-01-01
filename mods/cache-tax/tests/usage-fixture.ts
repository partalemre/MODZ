// Made by tools/usage-fixture/make.ts from this mod's own function; its test checks the function still makes it.
export const INPUT = {
 "state": {
  "lastRequestAt": 1796644680000,
  "lastModel": "claude-fable-5-2",
  "ctx": 363098
 },
 "nowMs": 1796644800000
}
export const MADE = {
 "tr": {
  "id": "cache",
  "title": "Ucuz devam süresi",
  "at": 0,
  "lines": [
   "Fable 5.2",
   "hazır mı · evet, 58 dk kaldı",
   "hafıza · 363.098 token",
   "bedel · baştan okumak $5,81 (hazırken bir tur $0,07)",
   "/keepwarm · kapalı (/keepwarm ile 6 sa aç)",
   "değer mi · 80 tazeleme, sohbeti bir kez baştan okumakla aynı tutar; 50 dk arayla tazelersen yaklaşık 2 gün 18 sa uzak kalabilirsin, ama /keepwarm bir seferde en çok 12 tazeleme yapar",
   "koruma · yalnızca uyar (/cache-tax guard refuse ile bir kez beklet)",
   "bu sohbet · sohbet 0 kez baştan okundu, $0,00",
   "$ tutarları liste fiyatıyla tahmindir; abonelikte asıl ölçü kullanım hakkından alınan paydır."
  ],
  "tone": "neutral",
  "rows": [
   {
    "id": "cache",
    "name": "Ucuz devam süresi",
    "hint": "Claude her yanıttan sonra sohbeti bir saat hazır tutar; bu süre içinde yazdığın mesaj ucuza gelir. Ara uzarsa sohbeti baştan okur ve o mesaj daha pahalı olur.",
    "value": "58 dk daha",
    "note": "Ara verirsen baştan okumak $5,81",
    "tone": "neutral",
    "details": [
     "model · Fable 5.2",
     "hazır mı · evet, 58 dk kaldı",
     "hafıza · 363,1k token",
     "bedel · baştan okumak $5,81 (hazırken bir tur $0,07)",
     "uzun süre hazır tutma (/keepwarm) · kapalı",
     "değer mi · 80 tazeleme, sohbeti bir kez baştan okumakla aynı tutar; 50 dk arayla tazelersen yaklaşık 2 gün 18 sa uzak kalabilirsin, ama uzun süre hazır tutma bir seferde en çok 12 tazeleme yapar",
     "koruma · yalnızca uyarır",
     "baştan okundu · 0 kez, $0,00",
     "$ tutarları liste fiyatıyla tahmindir; abonelikte asıl ölçü kullanım hakkından alınan paydır."
    ],
    "commands": [
     {
      "text": "/keepwarm",
      "says": "Sohbeti küçük tazelemelerle 6 saat hazır tut"
     },
     {
      "text": "/cache-tax guard refuse",
      "says": "Pahalı mesajı göndermeden önce bir kez beklet"
     }
    ]
   }
  ]
 },
 "en": {
  "id": "cache",
  "title": "Cheap to continue",
  "at": 0,
  "lines": [
   "Fable 5.2",
   "kept ready · yes, 58m left",
   "chat memory 363,098 tokens",
   "cost · full re-read $5.81 (a turn while ready $0.07)",
   "keepwarm · off (/keepwarm turns it on for 6h)",
   "worth it · up to 80 refreshes cost the same as one full re-read; at one every 50m, that covers ≈2d 18h away, though one keepwarm window stops after 12",
   "guard · warn only (/cache-tax guard refuse holds once)",
   "this chat · 0 full re-reads paid, $0.00",
   "$ are estimates at list prices; on a subscription the share of your usage allowance is what counts."
  ],
  "tone": "neutral",
  "rows": [
   {
    "id": "cache",
    "name": "Cheap to continue",
    "hint": "Claude keeps the chat ready for an hour after each answer, so a message sent within it costs little. After a longer break it reads the whole chat again, and that message costs more.",
    "value": "for 58m more",
    "note": "After a break, reading it all again costs $5.81",
    "tone": "neutral",
    "details": [
     "model · Fable 5.2",
     "kept ready · yes, 58m left",
     "chat memory · 363.1k tokens",
     "cost · full re-read $5.81 (a turn while ready $0.07)",
     "keep ready for longer (/keepwarm) · off",
     "worth it · up to 80 refreshes cost the same as one full re-read; at one every 50m, that covers ≈2d 18h away, though one stretch of keeping it ready for longer stops after 12",
     "guard · only warns",
     "read again in full · 0 times, $0.00",
     "$ are estimates at list prices; on a subscription the share of your usage allowance is what counts."
    ],
    "commands": [
     {
      "text": "/keepwarm",
      "says": "Keep the chat ready for 6 hours with small refreshes"
     },
     {
      "text": "/cache-tax guard refuse",
      "says": "Hold a costly message once before it goes"
     }
    ]
   }
  ]
 }
}
