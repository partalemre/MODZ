// The Usage page's preview data as session-budget, cache-tax and hud-pro make it (a test cannot import another mod's
// files): the owner's case on 2026-12-07, a weekly brake at 85 percent, a chat ready for 58 more minutes on Fable 5.2,
// and a 363.1k memory in a 700k window, by category. Made by their own section functions; remake it when their words
// change.
export const USAGE_FIXTURE = {
 "tr": {
  "budget": {
   "id": "budget",
   "title": "Oturum bütçesi",
   "at": 0,
   "lines": [
    "Bütçe yok. /budget 20% yazarsan, bu sohbet 5 saatlik kullanım hakkından 20 puan harcayınca (5 saatlik hak yoksa haftalıktan) sonraki mesajından önce sorar; /budget $5 dolar sayar, abonelikte bu liste fiyatıyla bir tahmindir.",
    "Yardımcı ajan freni açık: haftalık hak %85 dolunca yardımcı ajan başlamadan önce sorar."
   ],
   "tone": "neutral",
   "isEmpty": true,
   "rows": [
    {
     "id": "budget",
     "name": "Bütçe",
     "hint": "Bu sohbete bir harcama sınırı koyar; dolunca sonraki mesajından önce sorar.",
     "value": "yok",
     "commands": [
      {
       "text": "/budget 20%",
       "says": "5 saatlik kullanım hakkından 20 puan ayır (5 saatlik hak yoksa haftalıktan)"
      },
      {
       "text": "/budget $5",
       "says": "5 dolar ayır (abonelikte liste fiyatıyla bir tahmin)"
      }
     ]
    },
    {
     "id": "brake",
     "name": "Yardımcı ajan freni",
     "hint": "Haftalık kullanım hakkı dolmak üzereyken bir yardımcı ajan başlamadan önce sorar.",
     "value": "açık · %85 dolunca sorar",
     "commands": [
      {
       "text": "/budget brake 90",
       "says": "Daha geç, %90 dolunca sorsun"
      },
      {
       "text": "/budget brake off",
       "says": "Freni kapat"
      }
     ]
    }
   ]
  },
  "cache": {
   "id": "cache",
   "title": "Hazır sohbet",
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
     "name": "Hazır sohbet",
     "hint": "Claude her yanıttan sonra sohbeti bir saat hazır tutar; ara uzarsa sohbeti baştan okur ve sonraki mesaj daha pahalı gelir.",
     "value": "hazır · 58 dk daha",
     "note": "Ara verirsen baştan okumak $5,81",
     "tone": "neutral",
     "details": [
      "model · Fable 5.2",
      "hazır mı · evet, 58 dk kaldı",
      "hafıza · 363.098 token",
      "bedel · baştan okumak $5,81 (hazırken bir tur $0,07)",
      "hazır tutma · kapalı",
      "değer mi · 80 tazeleme, sohbeti bir kez baştan okumakla aynı tutar; 50 dk arayla tazelersen yaklaşık 2 gün 18 sa uzak kalabilirsin, ama hazır tutma bir seferde en çok 12 tazeleme yapar",
      "koruma · yalnızca uyarır",
      "bu sohbet · sohbet 0 kez baştan okundu, $0,00",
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
  "view": {
   "segments": [
    {
     "label": "Mesajlar",
     "tokens": 268800,
     "kind": "used"
    },
    {
     "label": "Bağlı araçlar (MCP)",
     "tokens": 34700,
     "kind": "used"
    },
    {
     "label": "Beceriler",
     "tokens": 18200,
     "kind": "used"
    },
    {
     "label": "Yerleşik araçlar",
     "tokens": 16700,
     "kind": "used"
    },
    {
     "label": "Diğer",
     "tokens": 24800,
     "kind": "other"
    },
    {
     "label": "Boş",
     "tokens": 303900,
     "kind": "free"
    },
    {
     "label": "Yedek pay",
     "tokens": 33000,
     "kind": "reserve"
    }
   ],
   "total": 700100,
   "usedTokens": 363200,
   "window": 700000,
   "compactAt": 650000
  }
 },
 "en": {
  "budget": {
   "id": "budget",
   "title": "Session budget",
   "at": 0,
   "lines": [
    "No budget set. With /budget 20%, once this chat has used 20 points of the 5-hour usage allowance (the weekly one where there is no 5-hour one), it asks before your next message goes; /budget $5 counts dollars, an estimate at list prices on a subscription.",
    "Helper-agent brake on: once 85% of the weekly allowance is used, it asks before a helper agent starts."
   ],
   "tone": "neutral",
   "isEmpty": true,
   "rows": [
    {
     "id": "budget",
     "name": "Budget",
     "hint": "A spending cap on this chat: once it is used up, it asks before your next message goes.",
     "value": "none",
     "commands": [
      {
       "text": "/budget 20%",
       "says": "Set aside 20 points of the 5-hour allowance (the weekly one where there is none)"
      },
      {
       "text": "/budget $5",
       "says": "Set aside $5 (on a subscription, an estimate at list prices)"
      }
     ]
    },
    {
     "id": "brake",
     "name": "Helper-agent brake",
     "hint": "Asks before a helper agent starts once the weekly allowance is nearly used up.",
     "value": "on · asks at 85%",
     "commands": [
      {
       "text": "/budget brake 90",
       "says": "Ask later, at 90%"
      },
      {
       "text": "/budget brake off",
       "says": "Turn the brake off"
      }
     ]
    }
   ]
  },
  "cache": {
   "id": "cache",
   "title": "Chat kept ready",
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
     "name": "Chat kept ready",
     "hint": "After each answer Claude keeps the chat ready for an hour; after a longer break it reads it all again, which costs more.",
     "value": "ready · 58m left",
     "note": "After a break, reading it all again costs $5.81",
     "tone": "neutral",
     "details": [
      "model · Fable 5.2",
      "kept ready · yes, 58m left",
      "chat memory · 363,098 tokens",
      "cost · full re-read $5.81 (a turn while ready $0.07)",
      "keep ready · off",
      "worth it · up to 80 refreshes cost the same as one full re-read; at one every 50m, that covers ≈2d 18h away, though one stretch of keeping it ready stops after 12",
      "guard · only warns",
      "this chat · 0 full re-reads paid, $0.00",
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
  },
  "view": {
   "segments": [
    {
     "label": "Messages",
     "tokens": 268800,
     "kind": "used"
    },
    {
     "label": "Connected tools (MCP)",
     "tokens": 34700,
     "kind": "used"
    },
    {
     "label": "Skills",
     "tokens": 18200,
     "kind": "used"
    },
    {
     "label": "Built-in tools",
     "tokens": 16700,
     "kind": "used"
    },
    {
     "label": "Other",
     "tokens": 24800,
     "kind": "other"
    },
    {
     "label": "Free",
     "tokens": 303900,
     "kind": "free"
    },
    {
     "label": "Set aside",
     "tokens": 33000,
     "kind": "reserve"
    }
   ],
   "total": 700100,
   "usedTokens": 363200,
   "window": 700000,
   "compactAt": 650000
  }
 }
} as const
