# Bahan Belajar Modul 5 - Device Access

Panduan belajar ini merangkum materi **Modul 5 - Device Access versi 3.1** dari konsep sampai tugas pekan demo. Tujuannya bukan sekadar menghafal nama library, tetapi memahami aliran data, permission, state, dan cara mencari penyebab error.

- Sumber utama: [Modul 5 Mobile.pdf](<./Modul 5 Mobile.pdf>)
- Dokumentasi Expo SDK 58 yang sesuai dengan versi proyek ini: [Location](https://docs.expo.dev/versions/v58.0.0/sdk/location/), [Document Picker](https://docs.expo.dev/versions/v58.0.0/sdk/document-picker/), [Camera](https://docs.expo.dev/versions/v58.0.0/sdk/camera/)
- Bagian modul: konsep pp. 3-5; persiapan pp. 6-7; Location pp. 7-24; Document Picker pp. 24-35; Camera pp. 35-45; tugas demo pp. 46-48.

> **Catatan versi:** Modul mengarahkan pembaca ke dokumentasi `latest`, tetapi API dapat berubah antarversi Expo. Contoh dan istilah di sini diselaraskan dengan Expo SDK 58 yang dipakai proyek OnTimeHealth. Untuk proyek lain, gunakan dokumentasi yang cocok dengan versi SDK proyek tersebut.

## 1. Inti Modul dalam Satu Gambaran

**Native Device Access** adalah penggunaan fitur perangkat melalui API/library yang menjadi jembatan antara kode JavaScript/TypeScript dan sistem operasi. Modul mempraktikkan tiga akses:

| Fitur | Library Expo | Hasil yang dipelajari |
|---|---|---|
| Lokasi/GPS | `expo-location` | Meminta izin, mengambil posisi saat ini, menyimpan dan menampilkan koordinat |
| Pemilih dokumen | `expo-document-picker` | Membuka UI pemilih file, membedakan hasil batal dan berhasil, membaca metadata asset |
| Kamera | `expo-camera` | Mengelola izin, menampilkan preview kamera, dan mengganti kamera depan/belakang |

Pola umum ketiganya:

1. Tentukan kebutuhan fitur dan data yang ingin dipakai.
2. Baca dokumentasi untuk menemukan API, tipe hasil, opsi, dan kebutuhan izin.
3. Hubungkan tindakan pengguna ke fungsi melalui event seperti `onPress`.
4. Tangani hasil fungsi sesuai tipenya: izin ditolak, pilihan dibatalkan, atau data tersedia.
5. Simpan data yang diperlukan ke state.
6. Render UI berdasarkan state.
7. Jalankan aplikasi, amati hasil, dan debug berdasarkan bukti.

**Hal terpenting:** izin yang sudah diberikan tidak otomatis menjamin fitur terlihat atau berfungsi. Permission, pemanggilan API, data state, dan layout UI adalah bagian logika yang berbeda dan perlu diperiksa satu per satu.

## 2. Tujuan dan Target Pembelajaran

Setelah mempelajari modul, mahasiswa diharapkan mampu:

- Menjelaskan cara aplikasi mobile berinteraksi dengan fitur native perangkat.
- Meminta dan memeriksa permission secara tepat.
- Mengambil lokasi perangkat dan menampilkan koordinatnya.
- Menggunakan Document Picker dan memahami bentuk hasilnya.
- Mengakses kamera dengan permission dan menampilkan preview.
- Menggunakan dokumentasi library untuk merencanakan implementasi, memahami tipe, dan melakukan debugging.
- Menerapkan materi ke aplikasi bertema kelompok, menjelaskan logikanya, menjawab pertanyaan, dan mengubah kode secara langsung.

## 3. Konsep Dasar Native Device Access

### 3.1 Apa yang terjadi ketika aplikasi memakai fitur perangkat?

Kode React Native berjalan sebagai JavaScript/TypeScript, tetapi lokasi, kamera, dan penyimpanan file dikelola oleh sistem operasi. Library Expo menyediakan API dan komponen yang menghubungkan kode aplikasi dengan kemampuan native Android/iOS (dan, untuk API tertentu, web).

Contoh alur lokasi:

`tindakan pengguna -> permintaan izin -> keputusan OS -> pemanggilan API lokasi -> object hasil -> state -> tampilan`

Contoh alur kamera:

`status izin -> UI izin atau CameraView -> layout memberi ruang preview -> pengguna melihat kamera`

Contoh alur Document Picker:

`tindakan pengguna -> UI pemilih milik sistem -> hasil dibatalkan atau asset dipilih -> state -> metadata dirender`

### 3.2 Permission adalah keputusan pengguna

Permission adalah izin dari sistem operasi/pengguna untuk mengakses kemampuan tertentu. Aplikasi harus siap menghadapi status yang tidak diberikan. Jangan menganggap permintaan izin pasti disetujui; periksa status dan tentukan UI atau perilaku untuk masing-masing hasil.

Location dan Camera memerlukan permission untuk akses perangkat. Document Picker berbeda: aplikasi meminta OS menampilkan UI pemilih dokumen, lalu menerima hasil pilihan; pada alur yang dijelaskan modul, pengguna tidak diminta memberikan permission lokasi/penyimpanan umum terlebih dahulu.

### 3.3 Bedakan akses, data, dan tampilan

- **Akses:** apakah sistem mengizinkan operasi (permission).
- **Data:** apakah API sudah menghasilkan nilai dan state sudah diperbarui.
- **Tampilan:** apakah komponen dirender dengan layout/ukuran yang terlihat.

Contoh penting dari modul: Camera permission sudah granted dan `CameraView` sudah dirender, tetapi preview masih kosong karena komponen tidak memiliki ukuran. Jadi, jangan langsung menyimpulkan setiap layar kosong adalah masalah permission.

## 4. Persiapan Proyek dan Cara Membaca Dokumentasi

Modul menyiapkan project Expo dengan route/halaman seperti `_layout.tsx`, `index.tsx`, `camera.tsx`, `location.tsx`, dan `document.tsx`. Package dipasang melalui Expo supaya versi dependency sesuai SDK:

```sh
npx expo install expo-camera expo-location expo-document-picker
```

Sesudah instalasi, pastikan package tercatat di `package.json`. Modul menyarankan struktur/section kode yang jelas, misalnya import, state dan function, conditional rendering, main render, serta stylesheet. Penomoran section hanyalah cara mengorganisir dan menjelaskan kode, bukan aturan wajib.

Saat membaca dokumentasi library, cari jawaban atas pertanyaan berikut:

1. Apa fungsi yang/component yang memulai akses?
2. Apakah hasilnya synchronous atau asynchronous?
3. Apa return value dan tipe datanya?
4. Apa kondisi alternatifnya: permission ditolak, user membatalkan, atau state masih loading?
5. Dari properti mana data yang diperlukan berasal?
6. Apakah API mendukung platform dan perangkat yang sedang dipakai?
7. Bagaimana hasilnya disimpan serta dirender?

Jangan berhenti pada “contoh kode berhasil di-copy”. Pahami data masuk, data keluar, dan cabang logikanya.

## 5. Materi A: Location/GPS Access

### 5.1 Data lokasi

`expo-location` menyediakan akses ke informasi lokasi. Untuk satu kali mengambil posisi sekarang, alur dasar menggunakan:

- `requestForegroundPermissionsAsync()` untuk meminta izin saat aplikasi sedang digunakan.
- `getCurrentPositionAsync()` untuk meminta posisi terkini.
- `LocationObject` sebagai tipe object hasil posisi.
- `LocationObject.coords` untuk koordinat dan informasi akurasi.

Di dalam `coords`, data yang menjadi fokus modul:

- `latitude`: posisi lintang.
- `longitude`: posisi bujur.
- `accuracy`: perkiraan akurasi posisi, umumnya dinyatakan dalam meter; angka lebih kecil berarti perkiraan lebih presisi.

Posisi GPS bukan alamat. Latitude dan longitude adalah koordinat geografis, sedangkan accuracy memberi perkiraan ketidakpastian hasil.

### 5.2 Alur fungsi lokasi langkah demi langkah

1. Halaman membuat state lokasi dengan nilai awal `null`, karena belum ada hasil.
2. Tombol “Get Location” menghubungkan `onPress` ke fungsi `getLocation`.
3. Fungsi `getLocation` meminta foreground permission.
4. Fungsi membaca `status` dari response permission.
5. Jika status bukan `granted`, aplikasi tidak mengambil lokasi dan menampilkan informasi penolakan.
6. Jika status `granted`, aplikasi memanggil `getCurrentPositionAsync({})`.
7. Promise ditunggu dengan `await`; hasilnya disimpan menggunakan `setLocation`.
8. State berubah, komponen dirender ulang, lalu latitude, longitude, dan accuracy ditampilkan.
9. Selama state masih `null`, informasi lokasi tidak dirender.

Contoh ringkas alur (bukan keseluruhan halaman):

```tsx
const [location, setLocation] =
  useState<Location.LocationObject | null>(null);

async function getLocation() {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== "granted") {
    Alert.alert("Izin lokasi tidak diberikan");
    return;
  }

  const currentLocation = await Location.getCurrentPositionAsync({});
  setLocation(currentLocation);
}
```

Pola rendernya adalah **render bersyarat**: tampilkan informasi koordinat hanya jika `location` memiliki nilai. Ini sekaligus mencegah membaca `location.coords` saat `location` masih `null`.

### 5.3 Asynchronous, Promise, dan `await` di alur lokasi

Permintaan permission dan posisi adalah operasi asynchronous. Waktu penyelesaiannya bergantung pada OS, GPS, sensor, dan kondisi perangkat.

- Fungsi asynchronous mengembalikan Promise.
- `await` menunggu Promise selesai sebelum kode berikutnya memakai hasilnya.
- Karena ada `await` di dalam `getLocation`, fungsi tersebut juga harus diberi `async`.
- Hasil permission dan hasil lokasi adalah dua object berbeda; status izin tidak berisi koordinat.

Skema:

`await requestForegroundPermissionsAsync() -> periksa status -> await getCurrentPositionAsync() -> setLocation(result)`

### 5.4 Permission ditolak dan lokasi awal `null`

Dua cabang yang wajib dipahami:

- **Ditolak:** jangan memanggil pengambilan posisi seolah-olah izin tersedia; berikan respons UI yang sesuai.
- **Belum ada hasil:** saat halaman pertama dibuka, state `location` adalah `null`, jadi UI koordinat belum tampil.

Modul juga mengingatkan bahwa pengaturan perangkat yang sudah pernah memberi izin dapat menyebabkan dialog tidak muncul lagi. Karena itu, ketiadaan dialog bukan bukti otomatis bahwa permintaan izin tidak dijalankan.

### 5.5 Debugging Location

Jika hasil lokasi tidak tampil, periksa urutan ini:

1. Apakah tombol memanggil fungsi yang benar?
2. Apakah permission diminta dan statusnya diperiksa?
3. Apakah `getCurrentPositionAsync` sudah dipanggil hanya setelah izin diberikan?
4. Apakah hasil API disimpan ke state?
5. Apakah komponen menangani state `null`?
6. Apakah emulator/simulator memiliki lokasi yang aktif? Modul memberi petunjuk untuk mengaktifkan lokasi pada Android Emulator atau memilih lokasi pada iOS Simulator.
7. Apakah ada error saat Promise ditolak? Dalam aplikasi yang lebih tangguh, tangani error API dan berikan status error yang terlihat, bukan hanya membiarkan UI diam.

### 5.6 Codelab 1: hal yang perlu dikuasai

Lengkapi pengambilan data posisi, simpan ke state, lalu tampilkan data lokasi pada komponen yang sudah dibuat. Pastikan memahami:

- Cara memperoleh permission dan membedakan `granted` dengan status lain.
- Fungsi apa yang mengambil posisi.
- Bentuk `LocationObject` dan letak `coords`.
- Mengapa state awalnya nullable dan bagaimana render bersyarat mengatasinya.

Uji alur izin diberikan, izin ditolak, dan halaman baru dibuka sebelum lokasi diambil.

## 6. Materi B: Document Picker Access

### 6.1 Apa yang dilakukan Document Picker?

`DocumentPicker.getDocumentAsync()` menampilkan UI sistem untuk memilih dokumen dari sumber yang tersedia di perangkat. Aplikasi tidak perlu membuat browser file sendiri; OS menangani pemilihan dan mengembalikan result.

Modul menelusuri informasi yang diperlukan melalui `DocumentPickerAsset`:

- `name`: nama file.
- `size`: ukuran dalam bytes (dapat opsional/tidak tersedia).
- `mimeType`: jenis media file (dapat opsional/tidak tersedia).
- `uri`: alamat/identifier lokal untuk mengakses asset.

`uri` bukan isi file. Untuk membaca atau mengunggah isi file, aplikasi harus menggunakan API file/network terkait. Jika memakai Expo FileSystem dan perlu membaca file segera setelah memilih, opsi `copyToCacheDirectory` memengaruhi ketersediaan salinan di cache.

### 6.2 `DocumentPickerResult` adalah union type

Hasil picker memiliki dua bentuk utama:

| Hasil | `canceled` | `assets` | Makna |
|---|---:|---|---|
| `DocumentPickerCanceledResult` | `true` | `null` | Pengguna membatalkan pemilihan |
| `DocumentPickerSuccessResult` | `false` | `DocumentPickerAsset[]` | File berhasil dipilih |

Karena keduanya adalah kemungkinan dari satu return type `DocumentPickerResult`, kode perlu memeriksa `canceled` sebelum membaca `assets`.

```tsx
const result = await DocumentPicker.getDocumentAsync({
  type: ["application/pdf", "image/*"],
  multiple: false,
});

if (result.canceled) {
  return; // jangan mengubah pilihan yang sudah tersimpan
}

const asset = result.assets[0];
setDocument(asset);
```

### 6.3 Mengapa `assets[0]`?

`assets` berupa array karena API mendukung pemilihan beberapa file ketika `multiple` diaktifkan. Jika konfigurasi `multiple: false`, alur aplikasi hanya mengharapkan satu file, sehingga file pertama (`assets[0]`) digunakan.

Jangan membaca `assets[0]` pada cabang cancel: ketika dibatalkan, `assets` bernilai `null`. Pengecekan `result.canceled` juga membantu TypeScript mempersempit tipe hasil (type narrowing) ke success result.

### 6.4 Cancel bukan error

Membatalkan dialog adalah tindakan normal pengguna, bukan crash atau kegagalan program. Cabang cancel sebaiknya selesai tanpa mengubah state yang ada. Jika pengguna sudah memilih file lalu membuka picker lagi dan menekan Cancel, pilihan sebelumnya dapat tetap dipertahankan.

Bedakan tiga hal:

- **Cancel:** user sengaja menutup/membatalkan picker; proses berhenti normal.
- **Success:** asset tersedia pada `result.assets`.
- **Error:** pemanggilan API gagal; tangani sebagai error dan tampilkan umpan balik.

### 6.5 Opsi penting

- `multiple`: mengizinkan pemilihan banyak file; default dokumentasi SDK 58 adalah `false`.
- `type`: filter jenis file menggunakan MIME type seperti `application/pdf` atau wildcard `image/*`.
- `copyToCacheDirectory`: menentukan apakah file disalin ke cache aplikasi; default SDK 58 adalah `true`. Pertimbangkan kebutuhan baca langsung dan biaya penyalinan file besar.

Pada web, picker perlu dipicu oleh interaksi pengguna. Perilaku event cancel juga memiliki perbedaan platform.

### 6.6 Codelab 2: hal yang perlu dikuasai

Implementasikan tombol yang membuka picker, simpan asset sukses ke state, dan tampilkan metadata. Pahami:

- Apa fungsi `getDocumentAsync`.
- Mengapa result dapat berupa success atau canceled.
- Mengapa `if (!result.canceled)`/`if (result.canceled) return` mendahului akses asset.
- Dari mana `name`, `size`, `mimeType`, dan `uri` berasal.
- Mengapa asset pertama dipakai ketika hanya satu file diperbolehkan.
- Apa yang seharusnya terjadi ketika user menekan Cancel.

Uji file berhasil dipilih dan pemilihan dibatalkan. Pastikan cancel tidak membuat aplikasi crash atau menghapus state secara tidak semestinya.

## 7. Materi C: Camera Access

### 7.1 Permission hook dan conditional rendering

`useCameraPermissions()` memberikan status permission dan fungsi untuk memintanya. Bentuk pemakaian dasarnya:

```tsx
const [permission, requestPermission] = useCameraPermissions();
```

Logika UI memiliki tiga kondisi:

1. `permission` masih `null`: status masih dimuat; render UI loading/placeholder.
2. `permission.granted` belum true: tampilkan penjelasan dan tombol yang memanggil `requestPermission`.
3. Permission diberikan: tampilkan `CameraView`.

Pola ini disebut conditional rendering. Cabang yang pertama kali cocok ditampilkan; jangan merender UI kamera sebelum izin tersedia.

### 7.2 `CameraView` dan ruang layout

`CameraView` adalah komponen preview kamera. Preview menampilkan kamera yang dipilih, tetapi komponen perlu memperoleh ruang dari layout induknya.

Modul menemukan bug kamera kosong: permission granted dan `CameraView` berhasil dirender, tetapi ukuran View/preview tidak diatur. Perbaikannya adalah memberi ruang layout, misalnya `flex: 1` pada container dan preview:

```tsx
<View style={{ flex: 1 }}>
  <CameraView style={{ flex: 1 }} facing={facing} />
</View>
```

Inilah pelajaran debugging utama modul: periksa apakah komponen dirender dan apakah ukuran layout-nya ada; jangan langsung mengubah permission logic jika tanda-tandanya mengarah ke layout.

### 7.3 Mengganti kamera depan dan belakang

State menyimpan nilai `facing` kamera. Nilai `'back'` memilih kamera belakang dan `'front'` memilih kamera depan. Tombol mengubah state, sedangkan `CameraView` membaca state itu melalui prop `facing`.

Alurnya:

`tekan tombol -> toggle state facing -> render ulang -> CameraView menerima facing baru`

Untuk codelab, pastikan:

- State benar-benar berubah ketika tombol ditekan.
- Prop `facing` menggunakan state, bukan nilai tetap.
- Permission flow tetap sama setelah tombol ditambahkan.
- Pergantian bisa dilakukan berulang kali.

Dokumentasi SDK 58 juga menyatakan hanya satu preview Camera yang dapat aktif pada satu waktu. Pada aplikasi multi-screen, preview sebaiknya tidak terus aktif di screen yang tidak sedang digunakan.

### 7.4 Codelab 3 dan debugging kamera

Codelab meminta penambahan tombol pergantian kamera depan/belakang. Ketika mengaudit implementasi, tanyakan:

1. Apakah state diperlukan dan berubah saat button ditekan?
2. Apakah `CameraView` menerima nilai state itu?
3. Apakah permission logic sebelumnya masih berfungsi?
4. Apakah preview memiliki ukuran?
5. Apakah ada lebih dari satu camera preview aktif?

Camera native pada Android/iOS perlu perangkat yang mendukung kamera; dokumentasi SDK 58 juga menyediakan dukungan web dengan batasan browser. Uji pada platform target, bukan hanya mengandalkan tampilan editor.

## 8. Cara Belajar dan Menggunakan AI (Vibe Coding)

Modul tidak menyarankan meminta AI langsung membuat seluruh fitur tanpa pemahaman. Alur kerja yang diajarkan:

1. **Pahami target.** Tulis perilaku yang diharapkan dalam urutan tindakan dan hasil.
2. **Baca dokumentasi.** Cari API dan tipe return yang relevan.
3. **Siapkan PSD.** Modul menyebut “PSD”, tetapi tidak menjabarkan kepanjangannya. Perlakukan ini sebagai ringkasan spesifikasi/tugas yang diberikan kepada AI; jangan mengarang kepanjangannya jika ditanya. Pastikan asisten praktikum memberi definisi jika mereka memakai istilah ini secara khusus.
4. **Batasi perubahan.** Berikan file dan bagian kosong yang relevan. Jangan meminta AI merombak seluruh halaman jika tugas hanya mengisi satu function.
5. **Audit hasil.** Cocokkan pemanggilan API, tipe, permission, state, cancel, dan kondisi render dengan dokumentasi.
6. **Jalankan dan debug.** Uji beberapa cabang, lalu cari penyebab berdasarkan bukti yang terlihat.

Contoh spesifikasi singkat untuk fitur lokasi:

- Ketika tombol ditekan, aplikasi meminta foreground location permission.
- Jika ditolak, aplikasi menampilkan status dan tidak mencoba mengambil lokasi.
- Jika diizinkan, aplikasi mengambil current position dan menyimpannya ke state.
- Koordinat hanya ditampilkan setelah state berisi hasil.

Contoh pertanyaan audit AI:

- Apakah API yang dipanggil benar-benar ada pada versi SDK proyek?
- Apakah function asynchronous dan apakah hasilnya ditunggu?
- Apa bentuk return value untuk setiap cabang?
- Apakah ada nilai `null` yang perlu dijaga?
- Apakah tombol mengubah state yang benar-benar dipakai komponen?
- Apakah AI mengubah bagian yang tidak diminta?
- Apakah hasil dapat dijelaskan tanpa mengatakan “AI yang membuatnya”?

Tidak ada satu workflow coding yang paling benar untuk semua pekerjaan. Prinsip yang ditekankan modul adalah memahami masalah, menyesuaikan proses, memeriksa dokumentasi, dan bertanggung jawab atas hasil akhir.

## 9. Tugas Pekan Demo dan Rubrik

### 9.1 Ketentuan tugas

- Kelompok terdiri dari tiga anggota dan memilih tema yang unik di kelas.
- Project yang sama dikembangkan berkelanjutan dari Modul 1 sampai Modul 6.
- Gunakan GitHub agar kontribusi tiap anggota terlihat dan pembagian kerja dapat ditinjau.
- Terapkan materi modul ke aplikasi yang berjalan dan sesuai tema; implementasi harus masuk akal, bukan sekadar memasang package.
- Build tidak wajib. Modul menyebut Expo Go dapat dijalankan dengan `npx expo start --go`.
- Pada pekan demo, setiap mahasiswa secara individu menunjukkan hasil, menjawab pertanyaan, dan melakukan modifikasi kode langsung sesuai permintaan asisten.

### 9.2 Rubrik penilaian

| Komponen | Bobot |
|---|---:|
| Codelab 1-3 | 40% |
| Tugas pekan demo | 60% |
| Minimal satu library Expo Device Access yang dibahas: Location, Camera, atau Document Picker | 10% |
| Satu library Expo Device Access lain di luar tiga library tersebut | 10% |
| PDF 5-10 halaman yang mendokumentasikan alur logika kode | 10% |
| Menjawab pertanyaan | 15% |
| Menyelesaikan modifikasi kode langsung | 15% |
| **Total** | **100%** |

Rubrik mengharuskan dua library yang berbeda kategorinya: satu dari tiga library yang diajarkan, lalu satu lagi di luar tiga itu. Modul tidak memberikan daftar lengkap library yang dapat dipilih. Untuk fitur kedua, pastikan library yang digunakan memang diterima sebagai **Expo Device Access** oleh asisten praktikum; jangan menyimpulkan hanya dari fakta bahwa package tersebut berasal dari Expo.

### 9.3 Menghubungkan materi dengan OnTimeHealth

- Pemilihan resep PDF/foto pada form obat merupakan penerapan Document Picker: user memilih file, aplikasi menerima asset, lalu menampilkan metadata yang diperlukan.
- Alur pengingat obat memakai `expo-notifications`, integrasi OS di luar tiga library utama modul. Ini merupakan kandidat library kedua untuk rubrik, tetapi PDF rubrik tidak memberi daftar library yang diterima; konfirmasikan klasifikasinya kepada asisten praktikum.
- Jika ditanya tentang picker, jelaskan bahwa memilih dokumen tidak otomatis berarti file diunggah atau disimpan ke database; itu bergantung pada implementasi aplikasi.
- Siapkan penjelasan state, cancel, izin, penyimpanan, dan perubahan kode yang dapat dilakukan langsung.

### 9.4 Peta Kode Rubrik pada Project OnTimeHealth

Berikut lokasi implementasi yang benar-benar ada di project. Link menuju file dan baris awal simbol terkait; jika editor tidak membuka posisi baris, cari nama function yang disebutkan.

| Bagian rubrik | Kode project | Apa yang dilakukan |
|---|---|---|
| Salah satu library dari tiga contoh modul | [`handlePickPrescription`](./src/app/add-medication.tsx#L62), state `prescription` di [add-medication.tsx](./src/app/add-medication.tsx#L58), serta tombol picker di [add-medication.tsx](./src/app/add-medication.tsx#L343) | Menggunakan `expo-document-picker` untuk memilih satu PDF/gambar resep dan menampilkan metadata file. |
| Library Expo kedua di luar tiga contoh utama | [`scheduleMedicationReminders`](./src/lib/medication-reminders.ts#L57) dan pemanggilnya di [add-medication.tsx](./src/app/add-medication.tsx#L132) | Menggunakan `expo-notifications` untuk permission notifikasi dan pengingat lokal harian. Pastikan kepada asisten apakah library ini diterima untuk sub-kriteria “Expo Device Access lainnya”. |
| Dokumen alur logika 5-10 halaman | [Dokumentasi_Alur_Logika_Demo_Modul_5_OnTimeHealth.pdf](./Dokumentasi_Alur_Logika_Demo_Modul_5_OnTimeHealth.pdf) | PDF implementasi berjumlah 7 halaman dan memaparkan alur picker, penyimpanan, serta notifikasi. |
| Menjelaskan kode dan menjawab pertanyaan | Bagian alur di bawah serta file-file pada tabel | Pelajari hubungan antarfunction, bukan hanya nama library atau baris kodenya. |
| Memodifikasi kode langsung saat demo | Titik perubahan yang masuk akal: [handlePickPrescription](./src/app/add-medication.tsx#L62), [handleNext](./src/app/add-medication.tsx#L84), [scheduleMedicationReminders](./src/lib/medication-reminders.ts#L57) | Pahami input, cabang hasil, dan dampak perubahan sebelum mengubah kode. |

**Batas implementasi saat ini:** project menggunakan `expo-document-picker` dari tiga library inti modul. Tidak ditemukan pemakaian `expo-location` atau `expo-camera` di source project. Jangan mengklaim fitur GPS/kamera sudah dibuat. Codelab 1-3 bernilai 40% dalam rubrik; kesesuaian implementasi project tidak otomatis membuktikan penilaian codelab individu tersebut.

### 9.5 Alur Implementasi di Project

#### A. User membuka form dan memilih resep

1. Tombol tambah di halaman jadwal membuka route form melalui [schedule.tsx](./src/app/schedule.tsx#L220).
2. Form menyimpan pilihan lampiran sebagai `DocumentPickerAsset | null` di [add-medication.tsx](./src/app/add-medication.tsx#L58).
3. Tombol “Pilih PDF atau foto resep” memanggil [handlePickPrescription](./src/app/add-medication.tsx#L62). Opsi membatasi jenis file ke PDF/gambar dan `multiple: false`.
4. Jika `result.canceled` bernilai true, state tidak diubah. Jika berhasil, asset pertama disimpan.
5. UI pratinjau di [add-medication.tsx](./src/app/add-medication.tsx#L343) menampilkan nama, MIME type, ukuran, dan URI. Tombol silang mengosongkan state.
6. File hanya dipratinjau di perangkat; helper text pada form menyatakan file tidak diunggah atau disimpan ke akun. Jadi yang dibawa ke database bukan file resepnya.

#### B. Form membentuk data obat

1. Frekuensi dan waktu dosis dikelola di [add-medication.tsx](./src/app/add-medication.tsx#L27) dan diperbarui oleh `handleFrequencyChange` di [add-medication.tsx](./src/app/add-medication.tsx#L78).
2. [handleNext](./src/app/add-medication.tsx#L84) memeriksa nama obat, format waktu 24 jam yang valid dan tidak duplikat, serta stok bilangan bulat nol atau lebih.
3. Pada langkah terakhir, waktu diurutkan dan objek `Medicine` dibentuk di [add-medication.tsx](./src/app/add-medication.tsx#L110). `reminderTimes` menyimpan semua jam, sedangkan `time` menyimpan waktu utama untuk kompatibilitas kode lama.
4. Frekuensi PRN tidak memiliki waktu pengingat berulang. Fallback `time` tidak membuat PRN terjadwal karena helper memeriksa `frequency`.
5. Bentuk data yang dipakai antarbagian aplikasi didefinisikan oleh interface [Medicine](./src/types/medicine.ts#L6).

#### C. Data disimpan sebelum pengingat dibuat

1. Form memanggil `addMedicine(newMed)` dari context di [add-medication.tsx](./src/app/add-medication.tsx#L129).
2. [addMedicine](./src/context/AppContext.tsx#L183) menyimpan record ke Supabase jika ada user login, termasuk `reminder_times`; setelah insert, row server dipetakan kembali menjadi `Medicine` dan dikembalikan ke form.
3. [mapMedicineRow](./src/context/AppContext.tsx#L48) mengubah kolom database `reminder_times` menjadi properti `reminderTimes`.
4. Kolom array waktu dosis dibuat oleh migration [20261127130000_add_medicine_reminder_times.sql](./supabase/migrations/20261127130000_add_medicine_reminder_times.sql).
5. Jika insert gagal, error ditampilkan sebagai gagal menyimpan. Jika insert sukses tetapi penjadwalan notifikasi gagal, UI tetap menjelaskan bahwa jadwal obat tersimpan namun pengingat gagal.

#### D. Pengingat lokal dijadwalkan

1. Setelah `addMedicine` mengembalikan objek tersimpan (termasuk ID final), form meneruskannya ke [scheduleMedicationReminders](./src/lib/medication-reminders.ts#L57).
2. Fungsi mengembalikan hasil `as-needed` untuk PRN/tanpa waktu, dan `unsupported` pada web.
3. Waktu divalidasi sebagai format 24 jam. Android menyiapkan notification channel.
4. [ensureNotificationPermission](./src/lib/medication-reminders.ts#L33) membaca status izin dan meminta izin jika belum diberikan. Status iOS yang diakui diatur oleh [hasNotificationPermission](./src/lib/medication-reminders.ts#L20).
5. Setelah izin tersedia, trigger lama untuk obat yang sama dibatalkan. Untuk setiap waktu, [scheduleNotificationAsync](./src/lib/medication-reminders.ts#L90) membuat notifikasi harian dengan payload `medicineId`.
6. Jika pembuatan salah satu trigger gagal, trigger yang sudah sempat dibuat dibatalkan lalu error diteruskan ke form.
7. Pesan hasil (terjadwal, izin ditolak, tidak didukung, atau PRN) ditampilkan di [add-medication.tsx](./src/app/add-medication.tsx#L142).
8. Handler pada [\_layout.tsx](./src/app/_layout.tsx#L8) mengatur agar banner dan daftar notifikasi dapat ditampilkan saat aplikasi sedang aktif.

#### E. Obat dihapus dan pengingat dibatalkan

1. Pada halaman jadwal, [handleConfirmDelete](./src/app/schedule.tsx#L146) menghapus record melalui `deleteMedicine`.
2. [deleteMedicine](./src/context/AppContext.tsx#L215) menghapus data di Supabase (bila user login) lalu memperbarui state daftar obat.
3. Sesudah data obat berhasil dihapus, halaman memanggil [cancelMedicationReminders](./src/app/schedule.tsx#L152).
4. Fungsi [cancelMedicationReminders](./src/lib/medication-reminders.ts#L43) mencari notifikasi terjadwal dengan payload `medicineId` yang sama, lalu membatalkan identifier yang cocok.
5. Jika pembatalan notifikasi gagal, UI membedakannya dari kegagalan hapus: obat sudah terhapus, tetapi pengingat masih perlu dibatalkan.

#### F. Kompatibilitas daftar waktu

[getMedicineReminderTimes](./src/utils/medicineLogic.ts#L3) mengembalikan `reminderTimes` jika tersedia, memakai `time` untuk record lama, dan mengembalikan array kosong untuk PRN. Dengan begitu, layar dan scheduler dapat membaca jadwal baru maupun data lama melalui satu helper.

## 10. Pertanyaan Latihan dan Jawaban Model

Pertanyaan berikut merupakan latihan berdasarkan materi modul, bukan daftar pertanyaan pasti dari asisten.

### Konsep dan cara kerja

**1. Apa yang dimaksud Native Device Access?**  
Kemampuan aplikasi mobile menggunakan fitur bawaan perangkat melalui API/library yang menjembatani kode React Native dengan sistem operasi, seperti lokasi, dokumen, dan kamera.

**2. Mengapa aplikasi menggunakan library Expo?**  
Library Expo menyediakan API/komponen yang memudahkan aplikasi memakai kemampuan native tanpa menulis seluruh integrasi native sendiri.

**3. Apa urutan umum mengakses fitur yang membutuhkan izin?**  
Tindakan pengguna, permintaan permission, pemeriksaan hasil permission, pemanggilan API, penyimpanan hasil ke state, lalu render UI berdasarkan state.

**4. Apakah permission granted berarti fitur pasti terlihat?**  
Tidak. Permission hanya mengizinkan akses. API tetap harus dipanggil, hasil harus disimpan, dan UI harus memiliki layout yang benar.

**5. Bagaimana cara mengetahui API dan tipe hasil yang benar?**  
Baca dokumentasi versi Expo SDK proyek; cari API, parameter, return type, status izin, struktur data, serta contoh dan batasan platform.

### Location/GPS

**6. Apa fungsi `requestForegroundPermissionsAsync()`?**  
Meminta izin lokasi saat aplikasi sedang digunakan.

**7. Apa yang dikembalikan pemanggilan async tersebut?**  
Sebuah Promise yang selesai dengan permission response; aplikasi memeriksa properti `status`.

**8. Mengapa `getLocation` harus `async`?**  
Karena fungsi tersebut memakai `await` untuk menunggu Promise permission dan Promise pengambilan posisi.

**9. Apa fungsi `getCurrentPositionAsync()`?**  
Meminta satu kali posisi perangkat saat ini dan menghasilkan Promise yang berisi `LocationObject`.

**10. Di mana latitude dan longitude berada?**  
Di dalam properti `coords` pada `LocationObject`.

**11. Apa arti `accuracy`?**  
Perkiraan akurasi/ketidakpastian lokasi, umumnya dalam meter; bukan jarak pengguna ke suatu tempat.

**12. Mengapa state location dimulai dari `null`?**  
Karena saat halaman baru dibuka belum ada hasil lokasi. Nilai ini juga menandai bahwa data belum tersedia.

**13. Mengapa perlu conditional rendering pada location?**  
Supaya UI hanya membaca `location.coords` setelah location memiliki nilai dan tidak mengakses properti dari `null`.

**14. Apa yang dilakukan aplikasi jika permission ditolak?**  
Tidak melanjutkan permintaan posisi dan memberi respons yang sesuai kepada pengguna.

### Document Picker

**15. Apakah `getDocumentAsync()` langsung memberikan isi file?**  
Fungsi itu membuka UI pemilih dan mengembalikan result. Asset memberi metadata dan URI; pembacaan isi file adalah operasi terpisah.

**16. Apa perbedaan success dan canceled result?**  
Canceled memiliki `canceled: true` dan `assets: null`; success memiliki `canceled: false` dan `assets` berisi asset yang dipilih.

**17. Mengapa result perlu diperiksa sebelum `assets[0]` dipakai?**  
Karena pada cancel, `assets` tidak berisi asset. Pemeriksaan juga membuat TypeScript mengenali cabang success.

**18. Mengapa `assets` berupa array?**  
API mendukung pemilihan banyak file. Jika `multiple: false`, aplikasi menggunakan asset pertama.

**19. Apa yang sebaiknya terjadi ketika user menekan Cancel?**  
Proses selesai tanpa crash dan tanpa mengubah pilihan/state yang sudah ada secara tidak semestinya.

**20. Apa beda `name`, `size`, `mimeType`, dan `uri`?**  
Nama file, ukuran file dalam bytes, tipe media, dan URI lokal yang menunjuk asset.

**21. Apakah memilih file berarti file otomatis masuk ke database?**  
Tidak. Picker hanya mengembalikan asset. Upload atau penyimpanan persisten harus dibuat secara terpisah.

### Camera

**22. Apa yang dikembalikan `useCameraPermissions()`?**  
Status permission dan function untuk meminta izin; status bisa belum siap sehingga perlu menangani nilai `null`.

**23. Mengapa camera screen punya beberapa cabang render?**  
Untuk menampilkan loading saat status belum tersedia, tombol izin saat belum granted, dan `CameraView` setelah izin diberikan.

**24. Apa yang ditunjukkan bug kamera kosong pada modul?**  
Bahwa permission dan keberadaan komponen bukan satu-satunya faktor; preview juga harus memiliki ruang layout, misalnya melalui `flex: 1`.

**25. Bagaimana tombol mengganti kamera depan/belakang?**  
Tombol mengubah state `facing`; `CameraView` menerima state tersebut melalui prop `facing`, sehingga preview dirender ulang dengan kamera lain.

**26. Mengapa mengubah state saja belum cukup?**  
Komponen kamera harus membaca state tersebut. Jika `CameraView` memakai nilai tetap, perubahan state tidak akan mengubah kamera aktif.

### Dokumentasi, AI, dan demo

**27. Mengapa tidak cukup meminta AI membuat seluruh fitur?**  
Karena pengembang tetap harus memahami API, tipe, permission, cabang hasil, state, dan tanggung jawab atas perubahan serta debugging.

**28. Apa itu PSD menurut Modul 5?**  
Modul memakai istilah “PSD” sebagai langkah sebelum meminta AI membantu, tetapi tidak menuliskan kepanjangannya. Jawaban yang aman adalah menjelaskan fungsinya sebagai persiapan spesifikasi tugas dan meminta definisi jika pengajar memiliki kepanjangan khusus.

**29. Apa yang harus diaudit dari kode buatan AI?**  
Keberadaan API pada versi SDK, penggunaan `await`, pengecekan permission, penanganan cancel/null, penyimpanan state, hubungan state dan UI, serta perubahan di luar scope.

**30. Apa tuntutan pekan demo selain menunjukkan aplikasi?**  
Setiap mahasiswa harus bisa menjawab pertanyaan dan melakukan perubahan kode langsung secara individu.

**31. Apakah codelab dan demo hanya menilai aplikasi dapat dibuka?**  
Tidak. Rubrik juga memberi bobot untuk library yang tepat, dokumentasi alur logika, pemahaman saat menjawab, dan kemampuan memodifikasi kode.

## 11. Glosarium Istilah Penting

| Istilah | Arti sederhana |
|---|---|
| **Native** | Fitur atau komponen yang disediakan sistem operasi/perangkat, bukan sekadar elemen UI JavaScript. |
| **Native Device Access** | Akses aplikasi ke kemampuan perangkat seperti GPS, kamera, atau file melalui API/library. |
| **API** | Antarmuka fungsi, komponen, opsi, dan tipe yang disediakan library untuk dipakai aplikasi. |
| **Library/package** | Kumpulan kode yang dapat dipasang dan digunakan kembali dalam project. |
| **Expo SDK** | Kumpulan library dan tooling Expo; versinya menentukan API yang kompatibel. |
| **Permission** | Izin yang diberikan atau ditolak pengguna/OS untuk operasi tertentu. |
| **Foreground permission** | Izin untuk mengakses lokasi saat aplikasi sedang digunakan. |
| **GPS** | Sistem satelit untuk memperkirakan posisi perangkat; lokasi juga dapat ditentukan dengan sumber lain. |
| **Latitude** | Koordinat lintang yang menunjukkan posisi utara/selatan. |
| **Longitude** | Koordinat bujur yang menunjukkan posisi timur/barat. |
| **Accuracy** | Perkiraan ketidakpastian hasil lokasi, umumnya dalam meter. |
| **Promise** | Objek yang mewakili hasil operasi yang akan selesai di kemudian waktu. |
| **Asynchronous (`async`)** | Operasi yang penyelesaiannya tidak langsung tersedia pada baris pemanggilan. |
| **`await`** | Menunggu Promise selesai sebelum melanjutkan alur dalam fungsi `async`. |
| **Return value** | Nilai yang diberikan fungsi setelah menyelesaikan operasinya. |
| **Type** | Deskripsi bentuk nilai yang diperbolehkan, misalnya string, object, atau union. |
| **Object** | Kumpulan properti bernama, misalnya `coords.latitude`. |
| **Destructuring** | Cara mengambil properti object langsung ke variabel, misalnya `{ status }`. |
| **State** | Data yang dikelola komponen; perubahan state memicu render ulang. |
| **Hook** | Fungsi React untuk menggunakan kemampuan seperti state atau permission di dalam komponen. |
| **`useState`** | Hook untuk membuat state dan function pembaru state. |
| **Nullable** | Nilai yang mungkin berisi data atau `null` (belum/tidak tersedia). |
| **Conditional rendering** | Menampilkan komponen hanya jika kondisi tertentu terpenuhi. |
| **Component** | Bagian UI React yang dapat dirender dan disusun bersama komponen lain. |
| **Render** | Proses React membentuk tampilan berdasarkan props dan state saat ini. |
| **Event handler** | Function yang berjalan karena peristiwa, seperti tombol ditekan (`onPress`). |
| **Union type** | Tipe yang dapat berupa salah satu dari beberapa bentuk; `DocumentPickerResult` dapat canceled atau success. |
| **Type narrowing** | Mempersempit kemungkinan tipe setelah pemeriksaan kondisi, misalnya mengecek `canceled`. |
| **Asset** | Representasi file terpilih beserta metadata/URI-nya. |
| **MIME type** | Label jenis konten file, misalnya `application/pdf` atau `image/jpeg`. |
| **URI** | Identifier/alamat untuk merujuk ke sumber atau file; bukan isi file itu sendiri. |
| **Bytes** | Satuan dasar ukuran file; `size` pada asset dinyatakan dalam bytes. |
| **Array** | Daftar nilai berurutan; `assets` berupa array karena dapat mendukung beberapa pilihan. |
| **Cache directory** | Penyimpanan sementara yang dipakai aplikasi; berbeda dari penyimpanan permanen/database. |
| **Camera preview** | Tampilan langsung gambar yang sedang ditangkap kamera pada layar. |
| **`CameraView`** | Komponen Expo Camera untuk merender preview kamera. |
| **`facing`** | Pilihan kamera yang digunakan, umumnya `front` atau `back`. |
| **`granted`** | Status yang menandakan permission diberikan. |
| **Layout** | Aturan ukuran dan posisi komponen di layar. |
| **`flex: 1`** | Aturan layout React Native yang membuat komponen mengisi ruang tersedia pada konteks flex. |
| **Debugging** | Proses mencari akar penyebab masalah dengan memeriksa alur, state, hasil, dan tampilan. |
| **Vibe Coding** | Pendekatan mengembangkan kode dengan bantuan AI; tetap perlu memahami, mengaudit, dan menguji hasil. |
| **PSD** | Istilah yang digunakan modul untuk tahap persiapan sebelum meminta AI membantu; kepanjangannya tidak didefinisikan di PDF. |
| **Expo Go** | Aplikasi untuk menjalankan project Expo yang memakai native module yang tersedia di Expo Go. |

## 12. Ringkasan Hafalan Cepat

- **Location:** permission -> status -> current position -> `LocationObject` -> state -> tampilkan `coords`.
- **Document Picker:** buka picker -> cek `canceled` -> gunakan `assets[0]` saat success -> tampilkan metadata; cancel bukan error.
- **Camera:** tunggu permission -> minta izin jika belum granted -> render `CameraView` -> pastikan layout punya ukuran -> ubah `facing` lewat state.
- **Async:** Promise membutuhkan alur menunggu; gunakan `await` di fungsi `async`.
- **Debugging:** pisahkan masalah permission, pemanggilan API, state/data, dan layout.
- **AI:** baca docs, siapkan spesifikasi, batasi perubahan, audit tipe dan cabang, jalankan dan uji.
- **Demo:** pahami fitur, dokumentasikan alur logika 5-10 halaman, jawab pertanyaan, dan siap mengubah kode langsung.

## 13. Checklist Penguasaan

Sebelum demo, pastikan bisa menjelaskan tanpa membaca jawaban:

- [ ] Apa hubungan React Native, Expo library, dan API native.
- [ ] Mengapa permission harus diperiksa sebelum mengakses lokasi/kamera.
- [ ] Apa perbedaan `LocationPermissionResponse` dan `LocationObject`.
- [ ] Bagaimana `async`, Promise, dan `await` membentuk alur lokasi.
- [ ] Mengapa state lokasi awal `null` dan bagaimana mencegah akses properti yang belum ada.
- [ ] Mengapa `DocumentPickerResult` harus dibedakan menjadi canceled dan success.
- [ ] Apa isi `DocumentPickerAsset` dan kapan file perlu disalin ke cache.
- [ ] Mengapa kamera bisa blank meski permission granted.
- [ ] Bagaimana state `facing` mengubah prop `CameraView`.
- [ ] Bagaimana menemukan akar error melalui dokumentasi, tipe, state, dan layout.
- [ ] Apa bobot dan syarat utama tugas pekan demo.
- [ ] Bagian mana dari project tema sendiri yang menerapkan materi dan bagaimana data mengalir di dalamnya.

