# Hiç solmayan bahçe

İçinde gezilebilen, gerçek çiçek fotoğraflarından yapılmış üç boyutlu bir bahçe. Gündüz renkli, gece ışıl ışıl.

## Çalıştırma

Dosyaya çift tıklamak yetmez, küçük bir sunucu gerekir:

```
python3 -m http.server 8000
```

Sonra tarayıcıda `http://localhost:8000` adresini aç.

## Yazıları değiştirme

Giriş yazısı, gökyüzüne yazılan sözler ve çiçek notları `sablon.html` dosyasının sonundaki `window.BAHCE` bölümünde. Değiştirdikten sonra `python3 yap.py` komutu `index.html` dosyasını yeniden üretir. `index.html` dosyasını elle düzenleme.

## Dosyalar

- `js/bahce.js`: gezinti, etkileşimler, buket, ateş böcekleri
- `js/dunya.js`: arazi, patika, çiçeklerin yerleşimi
- `js/golge.js`: GLSL gölgelendiriciler
- `img/`: çiçeklerin gündüz, gece ve maske dokuları
- `araclar/`: dokuları hazırlayan Python betikleri. İndirilen arşiv dosyaları ve ISNet modeli depoda yok.

## Kaynaklar

Çiçek fotoğrafları Open Images arşivinden, CC BY 2.0 lisanslı; arka planları kesildi, renkleri ve gece halleri düzenlendi. Sahipleri `kaynaklar.json` dosyasında ve sayfadaki "?" menüsünde. three.js (MIT) ile Great Vibes ve Cormorant Garamond yazı tiplerinin lisansları kendi klasörlerinde.
