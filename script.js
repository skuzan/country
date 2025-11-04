// ==========================================
// DEĞİŞKENLER
// ==========================================

// searchTimeout: Arama işlemini geciktirmek için kullanılan zamanlayıcı değişkeni
// setTimeout ile oluşturulan zamanlayıcının ID'sini tutar
let searchTimeout = null;

// HTML elementleri
const countryDiv = document.getElementById('countryDiv');
const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearch');
const loadingDiv = document.getElementById('loading');
const errorDiv = document.getElementById('error');
const sayacValue = document.getElementById('sayacValue');
const cardTemplate = document.getElementById('countryCardTemplate');


// ==========================================
// SAYFA YÜKLENDİĞİNDE ÇALIŞ
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    // Event listener'ları kur
    setupEvents();
    // Başlangıç mesajı göster
    showWelcomeMessage();
});


// ==========================================
// BAŞLANGIÇ MESAJI
// ==========================================

const showWelcomeMessage = () => {
    sayacValue.textContent = 'Ülke aramak için yukarıdaki arama kutusunu kullanın';
    countryDiv.innerHTML = `
        <div class="col-12 text-center">
            <div class="country-card">
                <div class="card-content" style="padding: 3rem; margin: 2rem;">
                    <i class="fas fa-globe-americas" style="font-size: 4rem; color: var(--primary); margin-bottom: 1rem;"></i>
                    <h3>Dünya Ülkeleri Rehberine Hoş Geldiniz</h3>
                    <p style="color: var(--text-light); margin-top: 1rem;">
                        Arama kutusuna ülke adı yazarak bilgi edinin.
                    </p>
                    <div style="margin-top: 2rem;">
                        <i class="fas fa-search" style="color: var(--primary); margin-right: 0.5rem;"></i>
                        <span style="color: var(--text-light);">Örnek: "Turkey", "Germany", "Japan"</span>
                    </div>
                </div>
            </div>
        </div>`;
};


// ==========================================
// EVENT LISTENER'LAR
// ==========================================

const setupEvents = () => {
    // Arama kutusu - her tuşta
    searchInput.addEventListener('input', () => {
        // clearTimeout(): Önceki zamanlayıcıyı iptal eder
        // Kullanıcı hızlı yazarken her tuş için API isteği atmayı önler
        // Örnek: "turkey" yazarken t-u-r-k-e-y için 6 istek yerine sadece 1 istek
        clearTimeout(searchTimeout);
        
        // setTimeout(): Belirtilen süre sonra fonksiyonu çalıştırır
        // 300ms (0.3 saniye) bekler, kullanıcı yazmayı bırakınca arama yapar
        // Bu tekniğe "debouncing" denir - performans optimizasyonu sağlar
        searchTimeout = setTimeout(() => {
            const searchText = searchInput.value.trim();
            if (searchText === '') {
                showWelcomeMessage();
            } else if (searchText.length >= 1) {
                searchCountry(searchText);
            }
        }, 300);
    });

    // Temizle butonu
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        showWelcomeMessage();
    });
};


// ==========================================
// API FONKSİYONLARI
// ==========================================

// İsme göre ara
const searchCountry = (name) => {
    showLoading(true);
    
    // encodeURIComponent(): URL'de güvenli olmayan karakterleri kodlar
    // Örnek: "Côte d'Ivoire" -> "C%C3%B4te%20d'Ivoire"
    // Türkçe karakterler, boşluklar ve özel karakterleri URL uyumlu hale getirir
    // %20 = boşluk, %C3%B6 = ö gibi
    fetch('https://restcountries.com/v3.1/name/' + encodeURIComponent(name))
        .then(response => {
            if (response.status === 404) {
                throw new Error('"' + name + '" adlı ülke bulunamadı');
            }
            if (!response.ok) throw new Error('Arama başarısız');
            return response.json();
        })
        .then(data => {
            showCountries(data);
            showLoading(false);
        })
        .catch(error => {
            showError(error.message);
        });
};


// ==========================================
// EKRANA YAZDIRMA
// ==========================================

const showCountries = (countries) => {
    hideError();
    countryDiv.innerHTML = '';
    
    // Ülke yoksa
    if (!countries || countries.length === 0) {
        countryDiv.innerHTML = `
            <div class="col-12 text-center">
                <div class="country-card">
                    <div class="card-content">
                        <i class="fas fa-search" style="font-size: 3rem; color: var(--text-light); margin-bottom: 1rem;"></i>
                        <h3>Ülke Bulunamadı</h3>
                        <p style="color: var(--text-light);">Arama kriterlerinizi değiştirmeyi deneyin.</p>
                    </div>
                </div>
            </div>`;
        updateCounter(0);
        return;
    }

    // Her ülke için kart oluştur
    countries.forEach((country, index) => {
        // setTimeout() burada animasyon efekti için kullanılıyor
        // Her kartı 30ms arayla ekleyerek cascade (basamaklı) animasyon oluşturur
        // index * 30: 0ms, 30ms, 60ms, 90ms... şeklinde artan gecikmeler
        setTimeout(() => {
            createCard(country);
        }, index * 30);
    });
    
    updateCounter(countries.length);
};

// Tek bir ülke kartı oluştur
const createCard = (country) => {
    // Template'i kopyala
    const template = cardTemplate.content.cloneNode(true);
    const card = template.querySelector('.country-card');
    
    // Bayrak
    const flag = template.querySelector('.country-flag');
    flag.src = country.flags.svg || country.flags.png;
    flag.alt = country.name.common + ' bayrağı';
    
    // İsimler
    template.querySelector('.country-name').textContent = country.name.common;
    template.querySelector('.official-name').textContent = country.name.official;
    
    // Başkent
    template.querySelector('.capital').textContent = 
        country.capital ? country.capital[0] : 'Bilinmiyor';
    
    // Bölge
    template.querySelector('.region').textContent = 
        country.region + (country.subregion ? ' - ' + country.subregion : '');
    
    // Nüfus
    // toLocaleString(): Sayıyı yerel formata göre string'e çevirir
    // 'tr-TR' parametresi Türkiye formatını kullanır
    // Örnek: 83000000 -> "83.000.000" (Türkçe'de nokta ayırıcı)
    // 'en-US' ile -> "83,000,000" (İngilizce'de virgül ayırıcı)
    template.querySelector('.population').textContent = 
        country.population.toLocaleString('tr-TR');
    
    // Alan
    template.querySelector('.area').textContent = 
        country.area ? country.area.toLocaleString('tr-TR') + ' km²' : 'Bilinmiyor';
    
    // Dil
    // Object.values(): Bir objenin tüm value (değer) lerini array olarak döner
    // Örnek: {eng: "English", fra: "French"} -> ["English", "French"]
    // Object.keys() -> key'leri döner: ["eng", "fra"]
    // Object.entries() -> [key, value] çiftlerini döner: [["eng", "English"], ["fra", "French"]]
    // slice(0, 2): İlk 2 elemanı alır (çok dil varsa hepsini göstermemek için)
    // join(', '): Array elemanlarını birleştirir -> "English, French"
    const languages = country.languages ? 
        Object.values(country.languages).slice(0, 2).join(', ') : 'Bilinmiyor';
    template.querySelector('.language').textContent = languages;
    
    // Para birimi
    let currency = 'Bilinmiyor';
    if (country.currencies) {
        // Object.values() ile ilk para birimini al
        const curr = Object.values(country.currencies)[0];
        currency = curr.name + ' (' + curr.symbol + ')';
    }
    template.querySelector('.currency').textContent = currency;
    
    // ==========================================
    // YENİ BİLGİLER
    // ==========================================
    
    // Saat Dilimi (Timezone)
    // timezones: Ülkenin saat dilimlerini array olarak tutar
    // Örnek: ["UTC+03:00"] veya ["UTC-05:00", "UTC-06:00"]
    // slice(0, 3): Maksimum 3 saat dilimi göster (büyük ülkeler için)
    const timezones = country.timezones ? 
        country.timezones.slice(0, 3).join(', ') : 'Bilinmiyor';
    template.querySelector('.timezone').textContent = timezones;
    
    // Telefon Kodu (IDD - International Direct Dialing)
    // idd: Uluslararası arama kodu bilgilerini içerir
    // root: Ön ek (örn: "+9"), suffixes: Son ekler (örn: ["0"])
    // Örnek: Türkiye için root="+9", suffixes=["0"] -> "+90"
    let phoneCode = 'Bilinmiyor';
    if (country.idd && country.idd.root) {
        phoneCode = country.idd.root;
        // suffixes varsa ve boş değilse ekle
        if (country.idd.suffixes && country.idd.suffixes.length > 0) {
            phoneCode += country.idd.suffixes[0];
        }
    }
    template.querySelector('.phone').textContent = phoneCode;
    
    // TLD (Top Level Domain) - Ülke alan adı uzantısı
    // tld: Ülkeye ait internet domain uzantıları
    // Örnek: [".tr"] (Türkiye), [".de"] (Almanya), [".jp"] (Japonya)
    // join(', '): Birden fazla TLD varsa virgülle ayır
    const tld = country.tld ? 
        country.tld.join(', ') : 'Bilinmiyor';
    template.querySelector('.tld').textContent = tld;
    
    // Trafik Yönü (Driving Side)
    // car.side: Araçların hangi taraftan gittiğini belirtir
    // "right" = Sağdan (Türkiye, ABD, Almanya)
    // "left" = Soldan (İngiltere, Japonya, Avustralya)
    const driving = country.car && country.car.side ? 
        (country.car.side === 'right' ? 'Sağ' : 'Sol') : 'Bilinmiyor';
    template.querySelector('.driving').textContent = driving;
    
    // Bağımsızlık Durumu
    // independent: Boolean değer, ülkenin bağımsız olup olmadığını gösterir
    // true = Bağımsız ülke, false/undefined = Bağımlı bölge
    // Örnek: Puerto Rico -> false (ABD'ye bağlı)
    const independent = country.independent ? 
        '✓ Evet' : '✗ Hayır (Bağımlı Bölge)';
    template.querySelector('.independent').textContent = independent;
    
    // Komşu Ülkeler (Borders)
    // borders: Sınır komşusu ülkelerin 3 harfli kodlarını içerir
    // Örnek: ["GRC", "BGR", "GEO", "ARM", "IRN", "IRQ", "SYR"]
    // slice(0, 5): Maksimum 5 komşu göster (çok komşusu olan ülkeler için)
    // NOT: Kodları gerçek ülke isimlerine çevirmek için ayrı API çağrısı gerekir
    let borders = 'Denizle çevrili veya komşu yok';
    if (country.borders && country.borders.length > 0) {
        borders = country.borders.slice(0, 5).join(', ');
        if (country.borders.length > 5) {
            borders += ` (+${country.borders.length - 5} diğer)`;
        }
    }
    template.querySelector('.borders').textContent = borders;
    
    // Koordinatlar (Latitude & Longitude)
    // latlng: [latitude, longitude] formatında koordinat array'i
    // Örnek: [39, 35] -> 39° Kuzey, 35° Doğu
    // toFixed(2): 2 ondalık basamağa yuvarla (örn: 39.925 -> 39.93)
    let coordinates = 'Bilinmiyor';
    if (country.latlng && country.latlng.length === 2) {
        const lat = country.latlng[0].toFixed(2);
        const lng = country.latlng[1].toFixed(2);
        // Kuzey/Güney ve Doğu/Batı yönlerini belirle
        const latDir = lat >= 0 ? 'K' : 'G';  // K=Kuzey, G=Güney
        const lngDir = lng >= 0 ? 'D' : 'B';  // D=Doğu, B=Batı
        coordinates = `${Math.abs(lat)}° ${latDir}, ${Math.abs(lng)}° ${lngDir}`;
    }
    template.querySelector('.coordinates').textContent = coordinates;
    
    // Haftanın Başlangıç Günü
    // startOfWeek: Ülkede haftanın hangi gün başladığını gösterir
    // Türkçe karşılıkları için obje kullanıyoruz
    const weekDays = {
        'monday': 'Pazartesi',
        'sunday': 'Pazar',
        'saturday': 'Cumartesi',
        'friday': 'Cuma',
        'thursday': 'Perşembe',
        'wednesday': 'Çarşamba',
        'tuesday': 'Salı'
    };
    const weekStart = country.startOfWeek ? 
        weekDays[country.startOfWeek] || country.startOfWeek : 'Bilinmiyor';
    template.querySelector('.weekstart').textContent = weekStart;
    
    // Animasyon ekle
    card.classList.add('fade-in');
    
    // Ekle
    countryDiv.appendChild(template);
};


// ==========================================
// YARDIMCI FONKSİYONLAR
// ==========================================

const showLoading = (show) => {
    loadingDiv.style.display = show ? 'block' : 'none';
};

const showError = (message) => {
    showLoading(false);
    countryDiv.innerHTML = '';
    errorDiv.innerHTML = `
        <div class="alert alert-danger">
            <i class="fas fa-exclamation-triangle me-2"></i>
            ${message}
        </div>`;
    errorDiv.style.display = 'block';
    updateCounter(0);
};

const hideError = () => {
    errorDiv.style.display = 'none';
};

const updateCounter = (count) => {
    if (count > 0) {
        sayacValue.textContent = 'Arama Sonucu: ' + count + ' Ülke';
    } else {
        sayacValue.textContent = 'Ülke aramak için yukarıdaki arama kutusunu kullanın';
    }
};