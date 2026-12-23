# Soal Live Coding Modul 4 - 5 Menit

File ini adalah latihan mandiri yang berdiri sendiri. Soalnya tidak memakai tema,
data, atau fitur OnTimeHealth; konteksnya hanya form autentikasi generik.

## Tantangan: Rapikan submit form login

**Tujuan:** Lengkapi handler login supaya email dibersihkan, proses login
memiliki loading state, dan kegagalan autentikasi tidak membuat aplikasi crash.

Template sudah menyediakan:

- `email` dan `password` dari input form.
- `isLoading` dan `setIsLoading`.
- `signIn(email, password)` yang memanggil layanan autentikasi dan melempar error
  jika login gagal.
- `showError(message)` untuk menampilkan pesan error.
- Tombol login yang memanggil `submitLogin` dan sudah memiliki
  `disabled={isLoading}`.

**Tugas peserta:** Lengkapi `submitLogin` agar memenuhi semua kriteria berikut:

1. Tolak email kosong atau password kosong sebelum memanggil layanan.
2. Kirim email tanpa spasi di awal/akhir menggunakan `.trim()`.
3. Jangan mengubah password.
4. Aktifkan loading selama request berlangsung dan cegah submit saat loading.
5. Tampilkan pesan jika request gagal.
6. Pastikan loading selalu berhenti setelah sukses maupun gagal.

```ts
async function submitLogin() {
  // Lengkapi bagian ini.
}
```

### Urutan langkah saat mengerjakan

1. **Baca variabel yang disediakan**: pastikan paham nilai `email`, `password`,
   `isLoading`, dan fungsi `signIn`/`showError`.
2. **Cegah submit ganda**: jika `isLoading` sudah `true`, langsung hentikan
   handler.
3. **Validasi sebelum request**: tolak email atau password kosong. Jangan
   mengaktifkan loading jika validasi gagal.
4. **Mulai loading**: panggil `setIsLoading(true)` tepat sebelum proses async.
5. **Kirim kredensial**: panggil `signIn(email.trim(), password)`; trim email
   saja, jangan trim password.
6. **Tangani kegagalan**: di `catch`, kirim pesan error ke `showError`.
7. **Pulihkan tombol**: di `finally`, selalu panggil `setIsLoading(false)`.
8. **Periksa tombol dan uji**: pastikan tombol memakai `disabled={isLoading}`,
   lalu cek email dengan spasi dan simulasi password salah.

### Batasan

- Waktu pengerjaan: **5 menit**.
- Jangan menambah package, membuat halaman baru, atau mengubah konfigurasi
  Supabase.
- Fokus hanya pada handler yang diminta.
- Setelah selesai, jelaskan kenapa `finally` penting.

### Pembagian waktu yang disarankan

- 0:00-0:30: pahami permintaan dan variabel yang sudah tersedia.
- 0:30-1:00: tentukan urutan validasi, loading, request, dan error handling.
- 1:00-3:30: tulis handler.
- 3:30-4:30: periksa hasil gagal dan pastikan loading kembali `false`.
- 4:30-5:00: jelaskan perubahan secara singkat.

### Cara menguji

1. Masukkan email dengan spasi di akhir. Pastikan fungsi `signIn` menerima email
   yang sudah di-trim.
2. Coba password salah. Pesan error harus terlihat dan tombol kembali aktif.
3. Coba login berhasil. Loading harus berhenti dan alur sukses dari template
   berjalan.

### Penilaian (10 poin)

| Kriteria | Poin |
|---|---:|
| Validasi input sebelum request | 2 |
| Email di-trim, password tidak diubah | 2 |
| Loading aktif dan submit berulang dicegah | 2 |
| Error ditangani dan ditampilkan | 2 |
| `finally` selalu mengembalikan loading ke false | 2 |

<details>
<summary>Kunci jawaban - buka setelah mencoba</summary>

```ts
async function submitLogin() {
  if (isLoading) return;

  if (!email.trim() || !password) {
    showError("Email dan password wajib diisi.");
    return;
  }

  setIsLoading(true);
  try {
    await signIn(email.trim(), password);
  } catch (error: unknown) {
    showError(
      error instanceof Error ? error.message : "Login gagal. Coba lagi.",
    );
  } finally {
    setIsLoading(false);
  }
}
```

`finally` berjalan baik saat Promise berhasil maupun gagal, sehingga indikator
loading tidak tertinggal aktif. Password sengaja tidak di-trim karena spasi bisa
menjadi bagian dari password yang sah.

</details>
