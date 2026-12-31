```markdown
# Konten Qur'an — Tipografi Kaligrafi & Mushaf (`README.md`)

Dokumentasi teknis hasil investigasi dan implementasi preview tipografi Qur'an di workspace `D:\GITHUB\konten-quran`, berfokus pada kaligrafi header surah, Bismillah, serta rendering ayat dan tanda nomor ayat (`۝`).

## 1. Struktur Aset Font

| Nama Font CSS | File Sumber | Peran Utama | Catatan Teknis |
| :--- | :--- | :--- | :--- |
| `surah` | `/surahkaligrafi/font-kaligrafi.woff2` | Kaligrafi label surah, nama surah, & Bismillah | 116 glyph PUA (`U+E800`–`U+E873`) |
| `ayat` | `/surahkaligrafi/font-ayat.woff2` | Teks Arab penuh (opsional / pembanding) | Sesuaikan jika ingin memisah font teks utama |
| `fk` (`fk-ornament`) | `/surahkaligrafi/fk.woff2` | Font mushaf utama & nomor ayat (`۝`) | ~813 glyph, OpenType `GSUB` + `GPOS`, tanpa `COLR`/`CPAL`/`SVG` |

## 2. Mapping Icon Font Kaligrafi (`surah`)

Rentang Private Use Area (PUA) pada font kaligrafi terpetakan sebagai berikut:

- **`.icon-0` (`\e800`)**: Kaligrafi kata **سُورَة** ("Surah").
- **`.icon-1` – `.icon-114` (`\e801`–`\e872`)**: Kaligrafi nama surah 1–114 (contoh: `.icon-1` = Al-Fatihah).
- **`.icon-115` (`\e873`)**: Kaligrafi **Bismillah**.

### Gabungan Kaligrafi Rapat (RTL)

Urutan logical margin pada `dir="rtl"` menentukan arah baca kanan-ke-kiri:

```html
<div class="surah-calligraphy" aria-hidden="true">
  <i class="icon-0"></i>
  <i class="icon-1"></i>
</div>

```

```css
.surah-calligraphy {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0;
  direction: rtl;
  letter-spacing: -0.04em;
}

.surah-calligraphy .icon-0:before {
  margin-inline-end: -0.14em;
}

.surah-calligraphy [class^="icon-"]:not(.icon-0):before {
  margin-inline-start: -0.14em;
}

```

## 3. Fakta Teknis `fk.woff2` (Hasil Inspeksi `fontTools`)

Berdasarkan pengecekan lokal di `D:\GITHUB\konten-quran`:

* **Bukan subset 44-glyph color font**: File `fk.woff2` di proyek ini berisi **813 glyph** (termasuk `.notdef`, `space`, tanda baca Arab, angka Arab-Indic `uni0660`–`uni0669`, `uni06DD` / `۝`, ligatur Qur'an seperti `uniFD3E`–`uniFDFF`, serta blok `uniE001`–`uniE041`).
* **Tabel OpenType**: Hanya memiliki **`GPOS`** dan **`GSUB`** (tidak ada `COLR`, `CPAL`, maupun `SVG `).
* **Kompleksitas `GSUB`**: Terdeteksi **252 lookups** dengan fitur `calt`, `ccmp`, `fina`, `init`, `liga`, `medi`, `rlig`, `ss01`–`ss05`, `ss10`, dan `ss12`.
* **Fungsi sebenarnya**: Font mushaf serbaguna dengan dukungan shaping/ornamen—bukan sekadar *icon font* khusus bingkai nomor ayat.

Perintah verifikasi cepat dan juga cek font lainya :

```powershell
python -c "from fontTools.ttLib import TTFont; f=TTFont('fk.woff2'); print(len(f.getGlyphOrder())); print([t for t in f.keys() if t in ('COLR','CPAL','SVG ','GSUB','GPOS')]); gsub=f['GSUB'].table; print('Lookups:', len(gsub.LookupList.Lookup)); print([r.FeatureTag for r in gsub.FeatureList.FeatureRecord])"

```

## 4. Aturan CSS & Shaping yang Direkomendasikan

* Pertahankan teks ayat dan nomor ayat (`۝١`, `۝١٢`, `۝٢٨٦`) dalam konteks `dir="rtl"` dengan fitur OpenType aktif:

```css
.ayat-arab {
  font-family: "fk", "ayat", serif;
  direction: rtl;
  font-feature-settings: "kern" 1, "liga" 1, "calt" 1, "ccmp" 1, "rlig" 1;
}

.ayah-num {
  font-family: "fk", serif;
  color: #b45309;
}

```

* Hindari mematikan ligatur (`font-variant-ligatures: none` atau `"liga" 0`) pada elemen ayat maupun nomor ayat.
* Jika memakai `font-ayat.woff2` terpisah dari `fk.woff2`, pastikan metrik harakat dan *line-height* diuji pada surah pendek, panjang, dan nomor ayat 3 digit.

## 5. Catatan Validasi Sebelum Rilis

* Uji margin negatif kaligrafi (`-0.14em`) pada surah dengan lebar glyph ekstrem (misalnya *Al-Baqarah*, *Ya Sin*, *Ar-Rahman*, *Al-Ikhlas*).
* Pastikan teks nama surah dan nomor ayat tetap dapat diakses (label/teks semantik) bila elemen kaligrafi memakai `aria-hidden="true"`.
* Aktifkan HTTP caching yang tepat karena `fk.woff2` beserta tabel `GSUB`/`GPOS`-nya lebih berat dibanding font subset kecil.

```

```