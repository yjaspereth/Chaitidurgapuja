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
| वीडियो | `src/main.js` में `videos` |
| रंग और अक्षर | `src/style.css` |
| कैमरा, धूप, रात | `src/scene.js` |
| ट्रैक्टर और ट्रॉली | `src/tractor.js` |
| सड़क, गेहूँ, पेड़, गेट | `src/village.js` |
| मैया की सजावट, चेहरा, शेर | `src/murti.js` |
| मूर्ति का आकार | `tools/bake.mjs`, फिर `node tools/bake.mjs` |
| गाँव के लोगों का आकार | `tools/bake-people.mjs`, फिर `node tools/bake-people.mjs` |
| कौन कहाँ खड़ा है, कपड़ों के रंग, ढोल, थाली | `src/people.js` में `CROWD` |
| ढोल की ध्वनि, ताल और गति | `src/dhol.js` में `HAND`, `STICK`, `TEMPO` |
| शहनाई की धुन | `src/shehnai.js` में `TUNE` |

`studio.html` सिर्फ मूर्ति को पास से देखने के लिए है (dev में), और `studio.html?gaon` गाँव के लोगों को। पुराना डिज़ाइन `archive/v1-parikrama/` में है।

2027 की तिथियाँ अनुमान हैं। समिति से पक्की होने पर ही "संभावित" हटाएँ।

## इंटरनेट पर डालना

`main` पर push होते ही `.github/workflows/pages.yml` साइट बनाकर GitHub Pages पर डाल देता है (repo की Settings → Pages में Source: GitHub Actions)।
Free सीमा: साइट 1 GB तक, महीने में लगभग 100 GB data। यह साइट 5 MB से कम है और पहली बार खुलने पर लगभग 3 MB लेती है।
