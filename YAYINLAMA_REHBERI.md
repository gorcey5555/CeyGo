# CeyGo'yu Google'da Yayınlama ve Güvenlik Rehberi

Bu proje derleme (build) adımı gerektirmeyen, güvenlik protokolleri tanımlanmış, SEO uyumlu ve hızlı çalışan **CeyGo** elektrikli araç şarj istasyonları ve rota uygulamasıdır.

---

## 1. Google Firebase Hosting ile Ücretsiz Yayınlama (HTTPS / SSL Dahil)

1. [console.firebase.google.com](https://console.firebase.google.com/) adresine Google hesabınızla giriş yapın ve **Proje ekle** diyerek bir proje oluşturun (ör. `ceygo-tr`).
2. Bilgisayarınızda Node.js kuruluysa terminalde Firebase CLI'yi kurun:
   ```powershell
   npm install -g firebase-tools
   ```
3. Google hesabınızla giriş yapın:
   ```powershell
   firebase login
   ```
4. Proje klasöründe (`c:\Users\gorce\Desktop\ant`) `.firebaserc.example` dosyasını `.firebaserc` olarak kopyalayıp içine kendi Firebase proje kimliğinizi yazın (veya `firebase use --add` çalıştırın).
5. Yayınlamadan önce `.well-known/security.txt` dosyasındaki `guvenlik@ceygo.web.app` e-postasını kendi gerçek iletişim e-postanızla güncelleyin.
6. Siteyi yayınlayın:
   ```powershell
   firebase deploy --only hosting
   ```

---

## 2. Özel Alan Adınızı Bağlama (Tek Komut)

Firebase Console → **Hosting** → **Add custom domain** bölümünden alan adınızı (ör. `ceygo.com`) bağladıktan sonra tek komutla tüm dosyaları güncelleyin:

```powershell
.\alan-adi-ayarla.ps1 -Domain "https://ceygo.com"
```

Bu komut `index.html`, `gizlilik.html`, `robots.txt`, `sitemap.xml`, `js/config.js` ve `.well-known/security.txt` dosyalarındaki adresleri otomatik günceller. Ardından tekrar `firebase deploy --only hosting` çalıştırın.

---

## 3. Google Arama'da (Search Console) İndeksleme

1. [search.google.com/search-console](https://search.google.com/search-console) adresine gidin.
2. **Mülk ekle** → **URL ön eki** seçip sitenizin tam adresini girin.
3. Sahiplik doğrulaması için verilen `<meta name="google-site-verification" content="..." />` etiketini `index.html` dosyasının `<head>` bölümüne yapıştırıp tekrar `firebase deploy` çalıştırın.
4. Search Console'da **Doğrula** butonuna tıklayın.
5. Sol menüden **Site Haritaları (Sitemaps)** bölümüne `sitemap.xml` yazıp gönderin (ana sayfa ve `gizlilik.html` dahildir).
6. **URL Denetimi** ile ana sayfanızı taratıp **Dizine eklenmesini iste** deyin.

---

## 4. Aktif Güvenlik Protokolleri

Yayın sırasında `firebase.json` aşağıdaki HTTP güvenlik başlıklarını otomatik uygular:
- **HTTPS / HSTS (`Strict-Transport-Security`)**: 1 yıl boyunca `includeSubDomains; preload`.
- **Content-Security-Policy (CSP)**: Yalnızca izin verilen kaynaklardan script, stil, font ve API bağlantısı; `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`, `form-action 'self'`, `upgrade-insecure-requests`.
- **Clickjacking Koruması**: `X-Frame-Options: DENY`.
- **MIME Sniffing Koruması**: `X-Content-Type-Options: nosniff`.
- **Referrer Koruması**: `Referrer-Policy: strict-origin-when-cross-origin`.
- **İzin Kısıtlama (`Permissions-Policy`)**: Yalnızca `geolocation=(self)` açık; kamera, mikrofon, ödeme ve USB kapalı.
- **COOP**: `same-origin-allow-popups`.
- **İstemci Tarafı Güvenlik**: Tüm dinamik verilerde HTML kaçış (`escapeHtml`), dış bağlantılarda `sanitizeUrl` (`http:`/`https:` doğrulaması), telefon numaralarında `sanitizePhone`, tüm dış sekmelerde `rel="noopener noreferrer"`, girdi uzunluk sınırlandırması.
- **RFC 9116 & Gizlilik**: `.well-known/security.txt` ve `gizlilik.html` (KVKK / Gizlilik Politikası) hazır.

---

## 5. Yayın Öncesi Son Kontrol Listesi

- [ ] `.well-known/security.txt` içindeki e-posta adresini kendi adresinizle değiştirin.
- [ ] Firebase projenizi `.firebaserc` dosyasına yazın.
- [ ] Özel alan adınız varsa `.\alan-adi-ayarla.ps1 -Domain "https://..."` çalıştırın.
- [ ] Google Analytics isterseniz `js/config.js` içindeki `googleAnalyticsId` alanına `G-...` kodunuzu yazın.
- [ ] İsteğe bağlı OpenChargeMap anahtarı eklemek isterseniz `js/config.js` içindeki `openChargeMapApiKey` alanına veya tarayıcıdaki **Ayarlar** penceresine girin.
- [ ] `firebase deploy --only hosting` çalıştırıp canlı adresi Search Console'a gönderin.

---

## 6. Bilgisayarda Açma

- Doğrudan `index.html` dosyasına çift tıklayarak açabilirsiniz.
- Veya `baslat.bat` dosyasına çift tıklayarak `http://localhost:8000` adresinde çalıştırabilirsiniz.
