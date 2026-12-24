# चैती दुर्गा पूजा, सरिसब (बेनीपट्टी)

Maiya arrives on a tractor and trolley, moving left to right, with a live countdown underneath.
Scrolling moves the camera and the time of day: side view, Maiya up close, dusk, the lit gate at night.

## चलाने के लिए

    npm install
    npm run dev      # http://localhost:5180
    npm run build    # तैयार साइट dist/ में

## क्या कहाँ बदलें

| क्या | कहाँ |
|---|---|
| पूजा की तिथियाँ और countdown | `src/main.js` में सबसे ऊपर |
| Countdown के नीचे लिखी तारीख और बाकी सब लिखावट | `index.html` |
| पूजा की कथा और उसके वीडियो | `index.html` में `#story` |
| रंग और अक्षर | `src/style.css` |
| कैमरा, धूप, रात | `src/scene.js` |
| ट्रैक्टर और ट्रॉली | `src/tractor.js` |
| ट्रैक्टर चालक: चेहरा, कपड़े, चाल | `src/driver.js` |
| ट्रैक्टर चालक का आकार | `tools/driver.mjs`, फिर `node tools/bake.mjs` |
| सजावट: छतरी, झालर, फूल, चित्रकारी, बल्ब | `src/decor.js` |
| आकाश की आतिशबाज़ी | `src/fireworks.js` |
| आरंभ का पर्दा, घंटी एवं गेंदे की लड़ियाँ | `tools/curtain.html` (चित्र `public/parda/` में) |
| हर उपकरण की क्षमता के अनुसार गुणवत्ता (स्तर 0 से 4) | `src/device.js`; जाँच के लिए पते में `?level=0` जोड़ें |
| सड़क, गेहूँ, पेड़, गेट | `src/village.js` |
| माँ दुर्गा एवं महिषासुर की मूर्ति (असली चित्र से), रथ का पहिया | `src/maa.js` (चित्र `public/maa/` में) |
| मूर्ति के चित्र काटना और उभार देना | `tools/maa/` (विधि `tools/maa/lib.py` के आरंभ में) |
| सिंहासन, कमल, पीछे का मंडल एवं फूलों की दीवार | `src/murti.js` |
| गाँव के लोगों का आकार | `tools/bake-people.mjs`, फिर `node tools/bake-people.mjs` |
| कौन कहाँ खड़ा है, कपड़ों के रंग, ढोल, थाली | `src/people.js` में `CROWD` |
| पृष्ठभूमि का भजन | `public/bhajan.mp3`; दूर और द्वार पर ध्वनि का स्तर `src/song.js` में `SONG` |

`studio.html` सिर्फ मूर्ति को पास से देखने के लिए है (dev में), और `studio.html?gaon` गाँव के लोगों को। पुराना डिज़ाइन `archive/v1-parikrama/` में है।

2027 की तिथियाँ और तिथि के समय दृक् पंचांग से हैं। अनुष्ठानों का क्रम समिति के 2023 के कार्यक्रम से है।

## इंटरनेट पर डालना

`main` पर push होते ही `.github/workflows/pages.yml` साइट बनाकर GitHub Pages पर डाल देता है (repo की Settings → Pages में Source: GitHub Actions)।
Free सीमा: साइट 1 GB तक, महीने में लगभग 100 GB data। यह साइट 5 MB से कम है और पहली बार खुलने पर लगभग 3 MB लेती है।
