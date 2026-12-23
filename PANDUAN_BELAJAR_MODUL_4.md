# Panduan Belajar Modul 4: Database dan Autentikasi

Panduan ini merangkum materi PDF Modul 4, menghubungkannya dengan implementasi
OnTimeHealth, dan memberi alur persiapan untuk demo serta tanya jawab.

## 1. Gambaran besar

Modul 4 mengajarkan bagaimana aplikasi mobile menyimpan sesi dengan aman,
mengenali pengguna, melindungi layar, dan membaca atau menulis data ke database
cloud.

Alur sederhananya:

```text
Form login/daftar
  -> Supabase Auth memeriksa identitas
  -> sesi/JWT disimpan melalui storage adapter
  -> AuthContext menyediakan user ke seluruh aplikasi
  -> Expo Router mengarahkan user ke layar yang sesuai
  -> query Supabase mengirim permintaan beserta sesi user
  -> PostgreSQL + RLS memutuskan baris mana yang boleh diakses
```

Ingat perbedaan penting ini: route guard mengatur navigasi di aplikasi, sedangkan
RLS melindungi data di database. Route guard saja bukan keamanan database.

## 2. Materi yang harus dikuasai

### A. Penyimpanan lokal dan keamanan

| Teknologi | Cocok untuk | Catatan |
|---|---|---|
| AsyncStorage | Preferensi sederhana, misalnya tema atau draf | Tidak terenkripsi; jangan simpan password atau token |
| Expo SecureStore | Token dan data kecil yang sensitif | Menggunakan Keychain di iOS dan Keystore di Android |
| Expo SQLite | Cache lokal terstruktur dan data offline | Database lokal; bukan pengganti database cloud |

Prinsipnya: simpan data sesuai sensitivitas dan bentuk datanya. Jangan menyimpan
password secara manual setelah login. Biarkan Supabase Auth mengelola sesi.

#### Contoh 1: AsyncStorage untuk preferensi tema

AsyncStorage menyimpan string. Karena tema bukan data rahasia, ia cocok menjadi
contoh penyimpanan sederhana:

```ts
import AsyncStorage from "@react-native-async-storage/async-storage";

const THEME_KEY = "theme";

export async function saveTheme(theme: "light" | "dark") {
  await AsyncStorage.setItem(THEME_KEY, theme);
}

export async function loadTheme(): Promise<"light" | "dark" | null> {
  const savedTheme = await AsyncStorage.getItem(THEME_KEY);
  if (savedTheme === "light" || savedTheme === "dark") return savedTheme;
  return null;
}

export async function clearTheme() {
  await AsyncStorage.removeItem(THEME_KEY);
}
```

Ingat tiga operasi: `setItem` menyimpan, `getItem` membaca (hasilnya bisa `null`
kalau belum ada), dan `removeItem` menghapus. Kalau menyimpan object, ubah ke
string dengan `JSON.stringify()` lalu parse kembali dengan `JSON.parse()`.
AsyncStorage tidak terenkripsi, jadi jangan menyimpan password atau token di sini.

#### Contoh 2: SecureStore untuk nilai sensitif berukuran kecil

SecureStore menyediakan operasi async yang serupa, tetapi ditujukan untuk nilai
rahasia di perangkat:

```ts
import * as SecureStore from "expo-secure-store";

const DEMO_TOKEN_KEY = "demo-token";

export async function saveDemoToken(token: string) {
  await SecureStore.setItemAsync(DEMO_TOKEN_KEY, token);
}

export async function loadDemoToken(): Promise<string | null> {
  return SecureStore.getItemAsync(DEMO_TOKEN_KEY);
}

export async function clearDemoToken() {
  await SecureStore.deleteItemAsync(DEMO_TOKEN_KEY);
}
```

Nama method-nya memakai akhiran `Async` dan mengembalikan Promise. Contoh ini
hanya untuk memahami operasi simpan/baca/hapus; **jangan simpan password**.
Dalam OnTimeHealth, Supabase menggunakan storage adapter yang sudah terhubung ke
SecureStore untuk sesi. Jadi, jangan membuat salinan sesi/token sendiri.

Untuk menjalankan contoh AsyncStorage di proyek, dependensinya perlu dipasang
dengan `npx expo install @react-native-async-storage/async-storage`. Paket itu
belum digunakan oleh OnTimeHealth. SecureStore sudah menjadi dependensi proyek.

**Di OnTimeHealth:** [src/lib/supabase.ts](src/lib/supabase.ts) membuat satu
Supabase client dan adapter penyimpanan. Di iOS/Android adapter memakai
SecureStore. Di web adapter memakai `localStorage`, yang tidak memiliki
perlindungan hardware seperti Keychain/Keystore.

### B. Supabase client dan database cloud

Supabase menyediakan PostgreSQL, Auth, dan API yang dapat dipanggil dari SDK.
Client dibuat sekali sebagai singleton supaya konfigurasi dan sesi dipakai
konsisten.

- URL dan publishable/anon key dibaca dari environment, bukan ditulis di source.
- Prefix `EXPO_PUBLIC_` berarti nilainya dapat masuk ke bundle aplikasi; key ini
  bukan password rahasia.
- Jangan pernah memasukkan `service_role` key ke aplikasi mobile.
- Publishable/anon key aman digunakan di client hanya jika RLS dan kebijakan
  tabel dikonfigurasi dengan benar.

**Di OnTimeHealth:** konfigurasi ada di [src/lib/supabase.ts](src/lib/supabase.ts).
Environment variable yang dibutuhkan adalah `EXPO_PUBLIC_SUPABASE_URL` dan
`EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

### C. Autentikasi: daftar, masuk, dan keluar

- **Daftar (`signUp`)**: membuat identitas baru. Konfirmasi email dapat membuat
  sesi belum langsung aktif, sesuai pengaturan project Supabase.
- **Masuk (`signInWithPassword`)**: memeriksa email dan password lalu memperoleh
  sesi.
- **Keluar (`signOut`)**: mengakhiri sesi dan membuat aplikasi kembali ke layar
  autentikasi.
- **Access token/JWT** membuktikan identitas pada request. **Refresh token**
  memungkinkan sesi diperbarui tanpa pengguna mengetik password setiap kali.
- Email sebaiknya di-`trim()`, menggunakan keyboard email, dan tidak auto
  capitalize. Tampilkan loading dan cegah submit berulang; tangani error tanpa
  membuat aplikasi crash.

**Di OnTimeHealth:**

- Tampilan dan pilihan peran: [src/app/login.tsx](src/app/login.tsx).
- Operasi Supabase Auth dan sesi global: [src/context/AuthContext.tsx](src/context/AuthContext.tsx).
- Daftar mengirim metadata `role`; saat ini role adalah `patient` atau
  `caregiver`.

Jangan menyebut pilihan role sebagai bukti bahwa caregiver sudah terhubung ke
akun pasien. Relasi akun memerlukan data caregiver-link yang benar; pilihan pada
form login sendiri hanya menentukan mode UI.

### D. AuthContext dan pemulihan sesi

Tanpa Context, setiap layar harus memeriksa sesi sendiri. AuthContext menyediakan
state autentikasi secara terpusat, misalnya `user`, `session`, dan `isLoading`.

1. Saat aplikasi mulai, `getSession()` memulihkan sesi yang tersimpan.
2. `onAuthStateChange()` memberi tahu aplikasi saat sesi berubah, termasuk login
   dan logout.
3. Subscription dibersihkan saat provider dilepas.
4. Selama pemeriksaan sesi, aplikasi menunggu agar tidak menampilkan layar yang
   salah sesaat.

**Di OnTimeHealth:** implementasinya ada di
[src/context/AuthContext.tsx](src/context/AuthContext.tsx). `useAuth()` memberi
akses ke state dan fungsi autentikasi.

### E. Route guard dengan Expo Router

Root layout memeriksa sesi dan segmen rute:

- Belum login dan membuka layar privat -> arahkan ke `/login`.
- Sudah login dan membuka `/login` -> arahkan ke beranda.
- Status autentikasi masih loading -> tunggu sebelum mengalihkan.

**Di OnTimeHealth:** [src/app/_layout.tsx](src/app/_layout.tsx) memasang
`AuthProvider`, membaca `useSegments()`, lalu menggunakan `router.replace()`.

Route guard meningkatkan UX dan mencegah navigasi biasa ke layar privat, tetapi
tidak menggantikan RLS. Request database tetap harus ditolak di server jika
pengguna tidak berhak.

### F. CRUD dan relasi data

CRUD berarti:

- **Create**: membuat baris, misalnya `insert()`.
- **Read**: membaca baris, misalnya `select()`.
- **Update**: mengubah baris, misalnya `update().eq(...)`.
- **Delete**: menghapus baris, misalnya `delete().eq(...)`.

Dalam query, kaitkan data dengan user yang sedang login. Tangani hasil dan error
secara eksplisit; jangan menampilkan sukses sebelum operasi selesai. Loading,
empty state, dan error state juga bagian dari implementasi.

**Di OnTimeHealth:** [src/context/AppContext.tsx](src/context/AppContext.tsx)
membaca `medicines`, menambah obat, memperbarui status/stok, dan mencatat perubahan
ke `adherence_history`. UI saat ini tidak menyediakan penghapusan obat. Modul
memakai contoh tabel `missions`, sedangkan proyek ini menerapkan konsep serupa
pada tabel `medicines`. Perubahan status menunggu hasil operasi database sebelum
UI menyatakan berhasil; alur ini bukan optimistic UI. Proyek juga belum
berlangganan Supabase Realtime untuk menerima perubahan dari perangkat lain.

### G. Row Level Security (RLS)

RLS adalah kebijakan yang dievaluasi database untuk setiap baris. Contoh
kebijakan sederhana:

```sql
create policy "read own medicines"
on public.medicines for select
using (user_id = auth.uid());

create policy "insert own medicines"
on public.medicines for insert
with check (user_id = auth.uid());
```

`auth.uid()` berasal dari identitas pada JWT. Kebijakan `SELECT` menentukan baris
yang boleh dibaca; `INSERT` memeriksa pemilik baris baru; `UPDATE` memeriksa baris
yang boleh diubah. Dengan demikian, user A tidak dapat membaca data user B hanya
dengan mengubah UI atau request client.

**Di OnTimeHealth:** tabel dan kebijakan terdapat di
[supabase/migrations/20261127124500_create_ontimehealth.sql](supabase/migrations/20261127124500_create_ontimehealth.sql).
Migration mengaktifkan RLS pada `profiles`, `medicines`, `caregiver_links`, dan
`adherence_history`.

### H. Notifikasi yang disebut pada kesimpulan PDF

Halaman terakhir PDF juga menyebut notifikasi lokal dan remote push: izin
notifikasi, Android notification channel, penjadwalan/pembatalan, Expo Push
Token, handler saat foreground/background/cold start, dan navigasi berdasarkan
payload.

Bagian ini perlu dipahami sebagai topik modul, tetapi **belum menjadi fitur
notifikasi sungguhan di OnTimeHealth**. UI alarm/snooze saat ini adalah simulasi
dan sudah diberi label. Jangan mendemonstrasikannya seolah-olah push atau alarm
terjadwal benar-benar aktif.

## 3. Urutan lima codelab dalam PDF

1. **Brankas terenkripsi**: simpan, baca, dan hapus token melalui SecureStore;
   buktikan nilainya tetap ada setelah app dibuka ulang.
2. **Cloud bridge**: buat Supabase client singleton dari environment dan
   verifikasi koneksi.
3. **Pendaftaran dan masuk**: implementasikan sign-up/sign-in/sign-out, metadata,
   validasi form, loading, dan error.
4. **AuthContext dan penjaga rute**: pulihkan sesi, ikuti perubahan auth, lalu
   lindungi route berdasarkan status user.
5. **CRUD cloud dan RLS**: baca/buat/perbarui data, sediakan refresh/loading/error,
   lalu buktikan dua akun hanya dapat mengakses data yang diizinkan.

Urutannya penting: secure storage mendukung sesi; sesi memberi identitas; identitas
dibutuhkan route guard dan RLS; setelah akses aman barulah CRUD dapat diuji dengan
benar.

## 4. Fokus penilaian demo

Rubrik di PDF membagi nilai sebagai berikut:

| Bagian | Bobot |
|---|---:|
| Codelab 1-5 | 40% |
| Secure token storage | 5% |
| Supabase Auth: daftar, masuk, keluar, loading | 10% |
| AuthContext dan subscription sesi | 5% |
| Route protection | 5% |
| Menjawab pertanyaan | 15% |
| Tantangan live coding | 20% |
| **Total** | **100%** |

Empat poin implementasi setelah Codelab bernilai 25%; kesiapan menjelaskan
keputusan teknis dan melakukan perubahan langsung menyumbang 35%. Jadi, jangan
hanya menghafal demo berhasil: latihan juga menjelaskan alur, error, keamanan,
dan alasan tiap bagian.

## 5. Peta kode proyek untuk demo

| Konsep | Lokasi |
|---|---|
| Form login dan daftar | [src/app/login.tsx](src/app/login.tsx) |
| Pemulihan dan perubahan sesi | [src/context/AuthContext.tsx](src/context/AuthContext.tsx) |
| Supabase client dan storage adapter | [src/lib/supabase.ts](src/lib/supabase.ts) |
| Provider dan route guard | [src/app/_layout.tsx](src/app/_layout.tsx) |
| Query obat, tambah, ubah status/stok, log riwayat | [src/context/AppContext.tsx](src/context/AppContext.tsx) |
| Skema tabel dan RLS | [supabase/migrations/20261127124500_create_ontimehealth.sql](supabase/migrations/20261127124500_create_ontimehealth.sql) |
| Riwayat yang membaca log akun | [src/app/history.tsx](src/app/history.tsx) |

## 6. Alur demo yang disarankan

Siapkan akun demo dan data contoh sebelum presentasi. Jangan menampilkan nilai
secret atau data kesehatan pribadi.

1. **Jelaskan masalahnya**: state biasa hilang saat aplikasi ditutup; aplikasi
   perlu sesi persisten, akses data akun, dan pembatasan akses.
2. **Tunjukkan login/daftar**: sorot `signIn`/`signUp`, validasi input, loading,
   dan error state. Jangan tampilkan isi file `.env`.
3. **Buktikan route guard**: buka aplikasi tanpa sesi dan tunjukkan pengalihan ke
   login; login lalu tunjukkan beranda.
4. **Buktikan persistensi sesi**: reload aplikasi/web atau buka kembali aplikasi
   dan tunjukkan bahwa sesi dipulihkan.
5. **Tunjukkan data cloud**: tambah satu obat, ubah status, lalu jelaskan
   `medicines` dan `adherence_history`.
6. **Jelaskan RLS**: tunjukkan kebijakan pada migration atau Supabase Dashboard.
   Jika tersedia dua akun demo, buktikan data akun A tidak terlihat di akun B.
7. **Logout**: tunjukkan sesi berakhir dan aplikasi kembali ke login.
8. **Nyatakan batas fitur dengan jujur**: notifikasi, sinkronisasi caregiver,
   ekspor PDF, dan verifikasi BPOM masih simulasi.

Rubrik PDF menyebut tantangan live coding **5 menit**. Latihan 10 menit boleh
dipakai untuk belajar, tetapi siapkan juga perubahan sederhana yang bisa selesai
dalam batas 5 menit. Satu soal siap latihan ada di
[SOAL_LIVE_CODING_5_MENIT.md](SOAL_LIVE_CODING_5_MENIT.md).

## 7. Tahapan mengerjakan live coding 5 menit

Pakai pola yang sama untuk semua soal:

1. **Baca target yang terlihat**: tentukan perilaku apa yang harus berubah, jangan
   langsung mengetik.
2. **Cari lokasi dan alur**: temukan state, handler, lalu fungsi service/context
   yang dipanggil. Cari simbol dengan pencarian VS Code.
3. **Ubah bagian terkecil**: jangan membuat ulang layar atau mengganti struktur
   yang sudah ada.
4. **Uji sukses dan gagal**: lihat bahwa loading berakhir dan error tidak membuat
   aplikasi macet.
5. **Jelaskan hasilnya**: sebutkan file, fungsi, dan alasan perubahan.

### Tantangan 1: Perbaiki form login

1. Buka [src/app/login.tsx](src/app/login.tsx), cari `handleLogin`.
2. Pastikan validasi input dilakukan sebelum request dan state loading aktif
   sebelum request.
3. Buka [src/context/AuthContext.tsx](src/context/AuthContext.tsx), cari
   `signIn`. Trim **email** tepat sebelum dikirim ke Supabase.
4. Pastikan error dilempar/ditampilkan, lalu `finally` selalu menonaktifkan
   loading. Tombol harus memiliki `disabled={isSubmitting}`.
5. Uji email dengan spasi di akhir dan password salah: email yang dikirim bersih,
   error muncul, dan tombol bisa dipakai lagi.

Pola yang perlu diingat:

```ts
const { error } = await supabase.auth.signInWithPassword({
  email: email.trim(),
  password,
});
if (error) throw error;
```

Jangan trim password secara otomatis; karakter spasi dapat menjadi bagian dari
password yang sah. Di proyek ini alur trim email, loading, error, dan disabled
button sudah ada, jadi saat live coding periksa dulu mana bagian yang memang
perlu diperbaiki.

### Tantangan 2: Tambahkan tombol logout

1. Cari tombol keluar di [src/app/profile.tsx](src/app/profile.tsx) dan ikuti
   handler `handleLogout`.
2. Ambil `signOut` dari `useAuth()`; minta konfirmasi jika diperlukan.
3. Panggil `await signOut()` di dalam `try/catch`.
4. Jangan menambahkan redirect manual jika route guard sudah menangani perubahan
   sesi.
5. Pastikan [src/context/AuthContext.tsx](src/context/AuthContext.tsx)
   menjalankan `supabase.auth.signOut()` dan subscription mengubah session menjadi
   `null`.
6. Uji: setelah logout, `src/app/_layout.tsx` mendeteksi tidak ada user dan
   mengarahkan ke `/login`.

### Tantangan 3: Hilangkan dashboard yang berkedip saat startup

1. Buka [src/app/_layout.tsx](src/app/_layout.tsx) dan temukan `isLoading` dari
   `useAuth()`.
2. Pastikan route guard tidak mengalihkan sebelum pemeriksaan sesi selesai.
3. Saat ini layout mengembalikan `null` selama loading; untuk menampilkan
   indikator, import `ActivityIndicator` dan `View` dari `react-native`, lalu
   ganti cabang loading dengan tampilan berikut:

```tsx
if (isLoading) {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <ActivityIndicator size="large" color="#0D9488" />
    </View>
  );
}
```

4. Jangan mengubah logika pengalihan user setelah loading selesai.
5. Uji dua kondisi: cold start tanpa sesi harus menuju login; cold start dengan
   sesi tersimpan harus menuju beranda setelah sesi dipulihkan.

### Tantangan 4: Tambahkan pull-to-refresh

Cara paling cepat untuk latihan di proyek ini adalah halaman edukasi, karena
fetch dan state loading sudah tersedia di
[src/app/explore.tsx](src/app/explore.tsx).

1. Tambahkan `RefreshControl` pada import `react-native`.
2. Pasang pada `ScrollView` melalui prop `refreshControl`.
3. Hubungkan `refreshing` ke `isLoadingArticles`, dan `onRefresh` ke
   `loadArticlesFromApi`.
4. Pastikan fungsi fetch mengaktifkan loading sebelum request dan mematikannya
   dalam `finally`, termasuk saat error.
5. Tarik layar untuk menguji refresh. Uji juga kondisi offline: service artikel
   memakai data fallback lokal, status sumber berubah, dan indikator berhenti.

Contoh pemasangan:

```tsx
<ScrollView
  refreshControl={
    <RefreshControl
      refreshing={isLoadingArticles}
      onRefresh={loadArticlesFromApi}
      tintColor={colors.primary}
    />
  }
>
  {/* konten halaman */}
</ScrollView>
```

`refreshing` adalah state terkontrol: indikator hanya tampil selama nilainya
`true`. Jangan lupa mengembalikannya ke `false` saat request selesai.

## 8. Ringkasan 5W1H untuk pertanyaan lisan

- **What**: Modul ini membangun autentikasi, sesi persisten, database cloud, dan
  pembatasan akses per baris.
- **Why**: Agar pengguna tidak perlu login setiap membuka app, data tersimpan di
  cloud, dan data antar-akun tidak tercampur.
- **Who**: Supabase Auth mengenali pengguna; AuthContext membagikan sesi ke
  layar; RLS memutuskan akses setiap user ke baris database.
- **When**: Saat aplikasi mulai, login/daftar/logout, dan setiap kali aplikasi
  membaca atau mengubah data.
- **Where**: Form ada di `login.tsx`; sesi di `AuthContext.tsx`; adapter di
  `src/lib/supabase.ts`; route guard di `_layout.tsx`; data/RLS di AppContext dan
  migration.
- **How**: Supabase Auth menerbitkan sesi/JWT, adapter menyimpan sesi,
  AuthContext memulihkan dan menyebarkan perubahan, query mengirim identitas,
  lalu RLS memeriksa izin di PostgreSQL.

## 9. Pertanyaan latihan dan jawaban inti

**Mengapa password tidak disimpan di SecureStore setelah login?**  
Password hanya diperlukan untuk proses autentikasi. Supabase mengelola sesi dan
token; menyimpan password sendiri menambah risiko jika perangkat atau aplikasi
terekspos.

**Apa perbedaan SecureStore dengan AsyncStorage?**  
SecureStore memakai fasilitas penyimpanan kredensial OS pada iOS/Android dan
dipakai untuk rahasia kecil. AsyncStorage adalah key-value storage tanpa enkripsi
dan lebih cocok untuk preferensi non-sensitif.

**Apa fungsi AuthContext?**  
Menyediakan status user dan fungsi autentikasi di banyak layar tanpa setiap
komponen mengelola sesi secara terpisah.

**Mengapa perlu `getSession()` dan `onAuthStateChange()`?**  
`getSession()` memeriksa sesi saat startup; subscription menjaga state aplikasi
tetap mengikuti login, logout, dan perubahan sesi berikutnya.

**Kalau route guard sudah ada, mengapa perlu RLS?**  
Route guard berada di client dan dapat dilewati. RLS berjalan di database,
sehingga setiap query tetap diperiksa berdasarkan identitas pada JWT.

**Apakah publishable/anon key harus dirahasiakan seperti password?**  
Key client memang dapat diekstrak dari aplikasi. Keamanannya bergantung pada
RLS dan kebijakan akses; `service_role` key tidak boleh masuk ke aplikasi client.

**Bagaimana membuktikan isolasi data?**  
Buat data dengan akun A, logout, login sebagai akun B, lalu pastikan data A tidak
muncul dan query tetap dibatasi oleh RLS. Jangan hanya mengandalkan filter UI.

**Apakah semua fitur demo OnTimeHealth sudah sungguhan?**  
Tidak. Auth, sesi, query obat, dan kebijakan RLS terhubung ke Supabase; beberapa
fitur seperti alarm/notifikasi, sinkronisasi caregiver, PDF, dan cek BPOM masih
simulasi.

## 10. Checklist belajar

- [ ] Bisa menggambar alur login sampai RLS memeriksa query.
- [ ] Bisa membedakan AsyncStorage, SecureStore, dan SQLite.
- [ ] Bisa menjelaskan access token dan refresh token tanpa menyamakan token
  dengan password.
- [ ] Bisa menunjukkan lokasi `signIn`, `signUp`, `signOut`, dan pemulihan sesi.
- [ ] Bisa menjelaskan kegunaan `AuthContext` dan route guard.
- [ ] Bisa menjelaskan `SELECT`, `INSERT`, `UPDATE`, dan `DELETE`.
- [ ] Bisa menjelaskan `auth.uid()` dan kenapa RLS harus aktif.
- [ ] Bisa menunjukkan satu alur tambah obat/status yang tersimpan ke Supabase.
- [ ] Bisa menyebutkan batas simulasi proyek tanpa membuat klaim palsu.
- [ ] Sudah mencoba alur login salah/benar, reload sesi, logout, dan isolasi dua
  akun demo.

## 11. Materi penyimpanan: pemahaman lengkap

### 11.1 AsyncStorage

AsyncStorage adalah penyimpanan key-value lokal yang cocok untuk preferensi
yang tidak rahasia, seperti tema, bahasa, pilihan mode senior, atau data cache.
Data disimpan sebagai string.

```ts
await AsyncStorage.setItem("theme", "dark");
const theme = await AsyncStorage.getItem("theme");
await AsyncStorage.removeItem("theme");
```

Untuk menyimpan object:

```ts
await AsyncStorage.setItem("draft", JSON.stringify({ name: "Paracetamol" }));
const raw = await AsyncStorage.getItem("draft");
const draft = raw ? JSON.parse(raw) : null;
```

AsyncStorage **tidak terenkripsi sebagai brankas kredensial**. Jangan menyimpan
password, access token, refresh token, atau data autentikasi manual di sana.

### 11.2 Expo SecureStore

SecureStore adalah penyimpanan untuk rahasia berukuran kecil. Pada iOS data
dilindungi oleh Keychain, sedangkan Android menggunakan mekanisme keamanan
Keystore/kemampuan perangkat.

Operasi dasarnya:

```ts
await SecureStore.setItemAsync("license-token", "abc");
const token = await SecureStore.getItemAsync("license-token");
await SecureStore.deleteItemAsync("license-token");
```

Praktikkan pola seluruh data: simpan, tutup aplikasi atau reload, muat kembali,
lalu hapus dan pastikan pembacaan berikutnya menghasilkan `null`.

Pada OnTimeHealth, [src/lib/supabase.ts](src/lib/supabase.ts) menghubungkan
SecureStore sebagai storage adapter Supabase. Sesi dan token tidak ditulis oleh
kode aplikasi secara terpisah.

### 11.3 Expo SQLite

SQLite digunakan untuk data terstruktur yang perlu diakses atau dicache secara
lokal dalam jumlah besar. Contohnya cache riwayat atau mode offline.
SQLite bukan pengganti PostgreSQL/Supabase untuk sinkronisasi lintas perangkat.

SQLite, SecureStore, dan AsyncStorage tidak boleh dicampur berdasarkan kebiasaan:

| Penyimpanan | Bentuk data | Contoh penggunaan | Jangan dipakai untuk |
|---|---|---|---|
| AsyncStorage | Key-value string | Tema, bahasa, preferensi | Password dan token |
| SecureStore | Key-value rahasia kecil | Sesi Supabase dan token | Database/cache besar |
| Expo SQLite | Tabel relasional lokal | Riwayat cache/offline | Memisahkan hak akses server |

## 12. Supabase dan PostgreSQL: alur lengkap

Supabase adalah backend yang menyediakan PostgreSQL, REST API, Auth, Realtime,
dan Storage. Klien Supabase dibuat satu kali sebagai singleton:

```ts
export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: Platform.OS === "web",
  },
});
```

Alur request database:

```text
Komponen
  -> supabase.from("medicines")
  -> client melampirkan session/JWT
  -> PostgreSQL memverifikasi identitas
  -> RLS mengevaluasi setiap baris
  -> hasil atau error dikembalikan ke React
```

Variable yang diawali `EXPO_PUBLIC_` dibundel ke client aplikasi. Ini cocok
untuk URL dan publishable/anon key. Variable tersebut bukan tempat menyimpan
password atau `service_role` key.

## 13. Siklus autentikasi secara terperinci

### 13.1 Daftar

`signUp()` membuat identitas baru. Supabase dapat meminta konfirmasi email,
sehingga sesi dapat belum tersedia setelah register. Sesuaikan UX dengan
pengaturan dashboard Supabase dan jangan menganggap register selalu otomatis
berarti login.

Pada OnTimeHealth, pilihan `patient` atau `caregiver` dikirim sebagai metadata:

```ts
await supabase.auth.signUp({
  email: email.trim(),
  password,
  options: { data: { role } },
});
```

Trigger database membuat baris profil dari metadata tersebut. Ini bukan bukti
bahwa dua akun sudah terhubung sebagai pasien-pendamping.

### 13.2 Masuk

`signInWithPassword()` memvalidasi email dan password. Email dibersihkan dengan
`.trim()`, sedangkan password tidak boleh di-trim karena spasi dapat menjadi
bagian password yang sah.

```ts
const { error } = await supabase.auth.signInWithPassword({
  email: email.trim(),
  password,
});
if (error) throw error;
```

Sembunyikan password dengan `secureTextEntry`, gunakan keyboard email,
nonaktifkan submit saat loading, dan tampilkan error yang aman ke pengguna.

### 13.3 Sesi dan token

Access token/JWT bersifat sementara dan dikirim pada request untuk membuktikan
identitas. Refresh token bersifat lebih panjang dan digunakan untuk memperoleh
access token baru. Password sendiri tidak perlu disimpan setelah autentikasi
berhasil.

Saat startup:

1. `getSession()` membaca sesi persisten.
2. `isLoading` bernilai `true` selama pemeriksaan.
3. Selesai dibaca, `session` diperbarui dan `isLoading` menjadi `false`.
4. `onAuthStateChange()` mengikuti login, logout, dan refresh berikutnya.

## 14. AuthContext dan route guard

Tanpa AuthContext, setiap layar harus memeriksa sesi sendiri. Context membuat
user dan session tersedia di seluruh aplikasi.

State minimum:

```ts
const [session, setSession] = useState<Session | null>(null);
const [isLoading, setIsLoading] = useState(true);

const user = session?.user ?? null;
```

Subscription harus dibersihkan saat provider dilepas:

```ts
return () => subscription.unsubscribe();
```

Route guard mengecek loading terlebih dahulu, lalu segmen route aktif:

```tsx
if (isLoading) return null;

if (!user && !isPublicRoute) {
  router.replace("/login");
} else if (user && segments[0] === "login") {
  router.replace("/");
}
```

Route guard adalah kontrol navigasi dan UX. Ia **bukan** keamanan database.
Database tetap harus dilindungi RLS.

## 15. CRUD, state UI, dan RLS

### 15.1 CRUD

| Operasi | Method Supabase | Contoh |
|---|---|---|
| Create | `.insert()` | Tambah obat |
| Read | `.select()` | Muat daftar obat |
| Update | `.update(...).eq(...)` | Ubah status/stock |
| Delete | `.delete().eq(...)` | Hapus obat milik sendiri |

Contoh read:

```ts
const { data, error } = await supabase
  .from("medicines")
  .select("*")
  .order("time", { ascending: true });
```

Contoh insert:

```ts
const { data, error } = await supabase
  .from("medicines")
  .insert({ user_id: user.id, name: "Paracetamol", ... })
  .select()
  .single();
```

Jangan mengubah UI menjadi sukses sebelum database mengembalikan hasil.
Tampilkan loading saat request, data kosong saat data tidak ada, dan pesan error
saat request gagal.

### 15.2 RLS

RLS dijalankan PostgreSQL pada setiap baris. `auth.uid()` diambil dari identitas
JWT session yang sedang login.

```sql
alter table public.medicines enable row level security;

create policy "Users can view owned medicines"
on public.medicines for select
using (user_id = auth.uid());

create policy "Users can insert own medicines"
on public.medicines for insert
with check (user_id = auth.uid());
```

Untuk UPDATE dan DELETE, policy perlu memeriksa:

- baris lama yang boleh dibaca/diubah/dihapus, dengan `using`;
- nilai baris baru yang boleh ditulis, dengan `with check`;
- relasi caregiver jika fitur pendamping memang ingin diizinkan.

OnTimeHealth memperluas policy obat dan riwayat agar caregiver yang tercatat di
`caregiver_links` dapat melihat atau mengubah data pasien. Pilihan role di login
sendiri belum membuat relasi tersebut.

## 16. Notifikasi: konsep PDF dan status proyek

Penyebutan notifikasi di akhir PDF membahas:

- notifikasi lokal untuk pengingat yang dijadwalkan di perangkat;
- remote push untuk pesan yang dikirim server menggunakan Expo Push Service;
- permission dan Android notification channel;
- penjadwalan, pembatalan, dan penanganan foreground;
- listener untuk background dan cold start;
- penggunaan data payload untuk membuka layar tertentu.

Alur remote push ringkas:

```text
Izin granted
  -> dapatkan Expo Push Token
  -> simpan token
  -> server mengirim pesan ke Expo Push Service
  -> perangkat menerima push
  -> listener menangani foreground/background/cold start
  -> payload menentukan navigasi
```

Belum ada implementasi push/notifikasi terjadwal sungguhan di OnTimeHealth.
Alarm dan snooze pada UI saat ini perlu disebut sebagai simulasi. Jangan
menunjukkannya sebagai bukti bahwa Expo Notifications sudah terhubung.

## 17. Checklist verifikasi demo

Sebelum demo, siapkan:

- satu akun pasien;
- satu akun pendamping;
- satu obat contoh;
- koneksi internet yang stabil;
- email yang tidak menampilkan data pribadi.

Urutan buktinya:

1. cold start tanpa sesi -> dialihkan ke login;
2. login salah -> error muncul, loading berhenti;
3. login benar -> beranda terbuka;
4. refresh/reopen -> sesi dipulihkan;
5. tambah obat -> data tersimpan dan kembali setelah reload;
6. ubah status -> medicine dan `adherence_history` diperbarui;
7. logout -> session menjadi null dan login terbuka;
8. jika dua akun tersedia, ubah akun dan pastikan data tidak bocor;
9. buka migration dan tunjukkan RLS ter-enable beserta policy.

## 18. Strategi live coding 5 menit

Gunakan urutan waktu berikut:

| Waktu | Tindakan |
|---|---|
| 0:00-0:30 | Baca target dan cari state/handler |
| 0:30-1:00 | Tentukan lokasi perubahan paling kecil |
| 1:00-3:30 | Implementasi |
| 3:30-4:30 | Uji jalur sukses dan gagal |
| 4:30-5:00 | Jelaskan file dan alasannya |

Pola umum:

```ts
if (isLoading) return;
if (!email.trim() || !password) return;

setIsLoading(true);
try {
  await signIn(email.trim(), password);
} catch (error) {
  showError(error instanceof Error ? error.message : "Gagal");
} finally {
  setIsLoading(false);
}
```

Poin wajib dijelaskan:

- validasi terjadi sebelum request;
- email dipangkas, password tidak;
- loading mencegah submit ganda;
- `catch` menangani kegagalan;
- `finally` menjamin loading berhenti;
- route guard dan RLS memiliki tanggung jawab berbeda.

## 19. Catatan versi

PDF disusun untuk Expo SDK 54, sedangkan proyek ini memakai Expo SDK 58. Konsep
autentikasi, penyimpanan, dan RLS tetap relevan, tetapi jangan menyalin API atau
instruksi instalasi versi lama secara membabi buta. Untuk perubahan kode Expo,
gunakan dokumentasi SDK yang sesuai dengan versi proyek.
