// Made by tools/usage-fixture/make.ts from this mod's own function; its test checks the function still makes it.
export const INPUT = {
 "budget": null,
 "brakeAt": 85,
 "isWeeklyBrake": true,
 "isEnabled": true,
 "nowMs": 1796644800000
}
export const MADE = {
 "tr": {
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
 "en": {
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
 }
}
