# Label Desk

**Kargo etiketlerini kağıt israf etmeden normal yazıcıda bas.**

Pazaryerleri ve kargo firmaları etiketi 10 × 15 cm termal yazıcı boyutunda verir. Bunu A4'e olduğu gibi basmak kağıt israfı, elle küçültmek zaman kaybı. Label Desk etiketi kırpar, barkodu netleştirir ve A4 yapışkanlı kağıdın dörtte birine (ya da bir A6 parçaya) yerleştirir. Kağıdın hangi parçalarını kestiğini de hatırlar.

**[Label Desk'i aç](https://mendelista.github.io/label-desk/)** · [English](README.md)

![Kısmen kullanılmış A4 kağıdında üç etiket](docs/screenshot-tr.png)

## Özellikler

- **PDF ya da resim bırak.** Çok sayfalı PDF'te her sayfa ayrı etiket olur.
- **Otomatik kırpma ve netleştirme.** Etiketi sayfada bulur, boşlukları keser, barkod net çıksın diye siyah-beyaza çevirir.
- **Kağıt düzenleri:** A4 4'te 1, A4 2'de 1, A6, US Letter 4'te 1, 10 × 15 cm.
- **Kağıt takibi.** Kestiğin parçalara dokun; sıradaki etiketler kalan yerlere gider, kesik kağıdı tepsiye nasıl koyacağın yazılır.
- **Yazıcı profilleri.** Bazı yazıcılar ön kenarı kesik kağıdı sıkıştırır. Varsayılan profil önce alt yarıyı doldurur ve riskli yerleri atlar; ön tepsi profiline geçebilir ya da kuralı kapatabilirsin.
- **Milimetre ölçülü PDF.** %100 ölçekle basınca etiket ekranda gördüğün boyutta çıkar.
- **Gizlilik.** Her şey tarayıcında çalışır. Etiketler hiçbir yere yüklenmez; sunucu, hesap ya da analitik yok.
- **Çevrimdışı çalışır**, uygulama olarak kurulabilir (PWA).
- **Klasörden al** (masaüstünde Chrome ve Edge): İndirilenler klasörünü bir kez seç, yeni etiket PDF'lerini tek tıkla ekle, istersen bastıktan sonra sil.
- Türkçe ve İngilizce.

## Kullanım

1. Etiketleri ekle: PDF ya da resim bırak veya seç.
2. ↑ ↓ ile sırala, gerekirse ↻ ile döndür.
3. Kağıdı seç. Kısmen kullanılmış kağıtta kestiğin yerlere dokun.
4. PDF'i indir ve **ölçek %100 / Gerçek boyut**, **"Sayfaya sığdır" kapalı** olarak yazdır.
5. **Basıldı, listeden düş**'e bas. Kağıt durumu bir sonraki sefer için güncellenir.

## Yerelde çalıştırma

Derleme adımı ve bağımlılık yok:

```sh
python3 -m http.server 8080
# sonra http://localhost:8080 adresini aç
```

Testler (Node 20+): `npm test`

Ayrıntılar, mimari ve bilinen sınırlar için [İngilizce README](README.md)'ye bak.

## Katkı

Hata bildirimi, yeni kağıt boyutu, yazıcı profili ve çeviri katkıları memnuniyetle karşılanır. [CONTRIBUTING.md](CONTRIBUTING.md)

## Lisans

[MIT](LICENSE). Amazon, Hepsiburada ve diğer adlar sahiplerinin markalarıdır; bu proje onlarla bağlantılı değildir.
