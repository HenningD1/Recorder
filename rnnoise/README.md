# KI-Rauschunterdrückung (RNNoise)

Der Filter „KI“ im Ton-Recorder nutzt **RNNoise** – ein kleines neuronales Netz zur Rauschunterdrückung
von Jean-Marc Valin (Xiph.Org / Mozilla), hier als WebAssembly-Build aus
[jitsi/rnnoise-wasm](https://github.com/jitsi/rnnoise-wasm) (Version 0.2.1, Datei `dist/rnnoise-sync.js`, unverändert).

| Datei | Herkunft | Lizenz |
|---|---|---|
| `rnnoise-sync.js` | jitsi/rnnoise-wasm (enthält RNNoise 0.2) | Apache 2.0 (`LICENSE-rnnoise-wasm.txt`) und BSD-3-Clause (`COPYING-rnnoise.txt`) |
| `rnnoise-worklet.js` | eigener Code für den Recorder | – |

Die Verarbeitung läuft vollständig lokal im Browser; es wird kein Ton an einen Server geschickt.
