# Design System
# DFA-NIM

| Informasi | Detail |
|---|---|
| Produk | DFA-NIM |
| Dokumen | Design System |
| Versi | 1.0 |
| Status | Draft |
| Style | Neo-Brutalism |
| Primary Font | Inter |
| Monospace Font | JetBrains Mono |

---

## 1. Design Philosophy

DFA-NIM menggunakan visual Neo-Brutalism dengan karakteristik:

- Bold.
- High contrast.
- Geometric.
- Functional.
- Experimental.
- Minimal decoration.

Desain harus memberikan kesan modern, tegas, dan mudah dikenali tanpa mengurangi keterbacaan informasi akademik.

Prinsip utama:

1. Kontras visual yang kuat.
2. Border tebal dan konsisten.
3. Hard shadow tanpa blur.
4. Warna neon digunakan secara terkontrol.
5. Tipografi jelas dan hierarkis.
6. Komponen sederhana.
7. Tidak menggunakan gradient.
8. Tidak menggunakan light/dark mode.

---

## 2. Color System

### 2.1 Core Colors

| Token | Hex | Penggunaan |
|---|---|---|
| Paper | `#F5F1E8` | Background utama |
| Blue | `#0000FF` | Primary action |
| Magenta | `#FF00FF` | Highlight dan emphasis |
| Green | `#00FF00` | Accepted dan success |
| Cyan | `#00FFFF` | Informasi dan secondary accent |
| Black | `#000000` | Border dan teks utama |
| White | `#FFFFFF` | Teks pada background gelap |

### 2.2 Semantic Colors

| Token | Warna | Penggunaan |
|---|---|---|
| Success | `#00FF00` | Accepted |
| Danger | `#FF00FF` | Rejected dan destructive emphasis |
| Info | `#00FFFF` | Informasi |
| Primary | `#0000FF` | Primary button |
| Surface | `#F5F1E8` | Surface utama |
| Border | `#000000` | Border |
| Text | `#000000` | Teks utama |

Warna status harus selalu disertai teks, ikon, atau label. Jangan hanya mengandalkan warna untuk menyampaikan makna.

### 2.3 Color Usage

Rekomendasi penggunaan:

- Paper sebagai background dominan.
- Black untuk teks dan garis pembatas.
- Blue untuk tombol utama.
- Green untuk Accepted.
- Magenta untuk Rejected dan emphasis.
- Cyan untuk informasi tambahan.

Warna neon tidak boleh digunakan untuk paragraf panjang karena dapat menurunkan keterbacaan.

### 2.4 Contrast Rules

- Teks hitam digunakan pada Paper, Green, Magenta, dan Cyan.
- Teks putih digunakan pada Blue atau Black jika kontrasnya memadai.
- Hindari teks putih pada warna neon terang.
- Selalu periksa kontras teks kecil dan komponen interaktif.

---

## 3. Typography

### 3.1 Primary Font

**Inter**

Digunakan untuk:

- Heading.
- Body text.
- Navigation.
- Button.
- Form label.
- Table.
- General UI.

### 3.2 Monospace Font

**JetBrains Mono**

Digunakan untuk:

- NIM.
- DFA state.
- Transition.
- Trace.
- Technical output.
- Code snippets.

### 3.3 Type Scale

| Token | Size | Weight | Penggunaan |
|---|---:|---|---|
| Display | 48px | 800 | Hero heading |
| H1 | 36px | 800 | Page heading |
| H2 | 28px | 700 | Section heading |
| H3 | 22px | 700 | Card heading |
| H4 | 18px | 700 | Subsection |
| Body Large | 16px | 400 | Intro text |
| Body | 14px | 400 | General content |
| Small | 12px | 500 | Metadata |
| Tiny | 11px | 500 | Supporting label |

Ukuran dapat menyesuaikan breakpoint dan ruang yang tersedia.

### 3.4 Typography Rules

- Heading menggunakan weight tebal.
- Body menggunakan ukuran yang nyaman dibaca.
- NIM dan state menggunakan monospace.
- Hindari terlalu banyak variasi font weight.
- Gunakan line-height yang memadai.
- Jangan menggunakan uppercase pada paragraf panjang.

---

## 4. Spacing System

Gunakan kelipatan dasar 4px.

| Token | Value |
|---|---:|
| space-1 | 4px |
| space-2 | 8px |
| space-3 | 12px |
| space-4 | 16px |
| space-5 | 20px |
| space-6 | 24px |
| space-8 | 32px |
| space-10 | 40px |
| space-12 | 48px |
| space-16 | 64px |

Aturan:

- Jarak antar elemen terkait menggunakan spacing kecil.
- Jarak antar section menggunakan spacing besar.
- Padding card konsisten.
- Hindari layout terlalu padat.

---

## 5. Border and Shadow

### 5.1 Border

| Token | Value |
|---|---|
| Border Thin | 1px solid black |
| Border Default | 2px solid black |
| Border Strong | 3px solid black |
| Border Emphasis | 4px solid black |

Border default adalah 2px.

Gunakan 3–4px untuk elemen yang perlu lebih menonjol.

### 5.2 Shadow

Neo-brutalism menggunakan hard offset shadow.

| Token | Value |
|---|---|
| Shadow Small | 3px 3px 0 #000000 |
| Shadow Default | 5px 5px 0 #000000 |
| Shadow Large | 7px 7px 0 #000000 |

Tidak menggunakan blur shadow.

### 5.3 Interaction

Saat button ditekan:

- Offset shadow dapat dikurangi.
- Elemen dapat bergeser mendekati posisi shadow.
- Feedback harus terasa langsung.
- Hindari animasi berlebihan.

---

## 6. Radius System

Neo-brutalism DFA-NIM mengutamakan sudut tegas.

| Token | Value |
|---|---|
| Radius None | 0px |
| Radius Small | 2px |
| Radius Medium | 4px |
| Radius Large | 6px |

Gunakan radius kecil secara konsisten. Hindari card berbentuk pill atau terlalu membulat.

---

## 7. Layout System

### 7.1 Application Layout

Desktop:

- Sidebar sekitar 260px.
- Header sekitar 64px.
- Main content menggunakan ruang tersisa.
- Content padding sekitar 24–32px.

Tablet:

- Sidebar dapat menjadi drawer.
- Content padding sekitar 20px.

Mobile:

- Navigasi menjadi drawer atau menu ringkas.
- Content padding sekitar 16px.

### 7.2 Grid

- Dashboard menggunakan responsive grid.
- Summary cards disusun sesuai ruang.
- Form validator memiliki lebar yang nyaman.
- Tabel tidak boleh memaksa seluruh konten keluar dari viewport.

### 7.3 Breakpoints

Gunakan breakpoint Tailwind sebagai acuan:

| Breakpoint | Minimum Width | Target |
|---|---:|---|
| sm | 640px | Mobile landscape |
| md | 768px | Tablet |
| lg | 1024px | Desktop kecil |
| xl | 1280px | Desktop |
| 2xl | 1536px | Desktop besar |

---

## 8. Component Guidelines

### 8.1 Button

Jenis:

- Primary.
- Secondary.
- Destructive.
- Ghost.
- Outline.

Aturan:

- Border hitam.
- Font weight medium atau bold.
- Shadow hard.
- Hover state jelas.
- Disabled state terlihat.
- Focus state dapat dikenali.

Primary button menggunakan background Blue dan teks putih.

### 8.2 Input

Aturan:

- Background Paper atau White.
- Border hitam 2px.
- Label terlihat.
- Focus ring jelas.
- Error message berada dekat input.
- Tidak menghapus input invalid secara otomatis.

Input NIM menggunakan monospace.

### 8.3 Card

Aturan:

- Background Paper atau warna aksen.
- Border hitam.
- Hard shadow.
- Padding konsisten.
- Judul dan nilai memiliki hierarki jelas.

### 8.4 Badge

Digunakan untuk:

- Accepted.
- Rejected.
- Processing.
- Active.
- Inactive.

Badge harus menggunakan label tekstual.

### 8.5 Table

Aturan:

- Header tegas.
- Border jelas.
- Row spacing konsisten.
- Hover state terlihat.
- Data tidak dipadatkan berlebihan.
- Pagination konsisten.

### 8.6 Dialog

Digunakan untuk:

- Konfirmasi penghapusan.
- Konfirmasi penghapusan seluruh riwayat.
- Informasi penting.

Dialog harus memiliki tombol aksi yang jelas dan tidak menggunakan warna sebagai satu-satunya indikator.

### 8.7 Navigation

- Navigasi aktif memiliki penanda jelas.
- Label singkat.
- Ikon bersifat pendukung.
- Sidebar konsisten antar halaman dalam area pengguna yang sama.

---

## 9. DFA Visualization Components

Visualisasi DFA merupakan komponen paling penting dalam identitas produk.

### 9.1 State Node

State node menampilkan:

- Nama state.
- Status state.
- Posisi dalam urutan DFA.

Jenis state:

- Initial state: `q0`.
- Intermediate states: `q1` sampai `q12`.
- Accepting state: `q13`.
- Dead state: `qE`.

### 9.2 State Appearance

| State Type | Visual Treatment |
|---|---|
| Initial | Border tebal dan penanda awal |
| Intermediate | Surface Paper dan border hitam |
| Active | Highlight Blue atau Cyan |
| Accepting | Green dan double-ring/penanda penerimaan |
| Dead | Magenta dengan penanda dead state |

State accepting harus memiliki penanda visual tambahan, misalnya double border.

### 9.3 Transition

- Garis transisi menggunakan warna hitam.
- Transisi aktif mendapatkan highlight.
- Arah panah harus jelas.
- Label karakter ditampilkan dekat garis.
- Hindari garis yang saling bertumpuk jika dapat diatur.

### 9.4 Trace Panel

Menampilkan:

- Position.
- Character.
- Current state.
- Next state.
- Transition result.

Trace juga harus tersedia dalam bentuk daftar atau tabel agar tetap dapat dibaca tanpa diagram.

### 9.5 Animation

- Highlight mengikuti trace dari backend.
- Transisi tidak boleh melompati urutan.
- Automatic mode menyediakan kontrol playback.
- Manual mode menunggu tindakan pengguna.
- Dead state menghentikan simulasi.
- Reduced motion harus didukung.

---

## 10. Iconography

Gunakan ikon dari Lucide.

Aturan:

- Ikon sederhana.
- Konsisten dalam ukuran dan ketebalan.
- Ikon tidak menggantikan label penting.
- Hindari ikon dekoratif berlebihan.
- Ikon status harus memiliki teks pendamping.

---

## 11. Motion and Animation

Motion digunakan untuk membantu pemahaman proses, bukan sekadar dekorasi.

### 11.1 Interaction Motion

- Button press.
- Hover feedback.
- Focus feedback.
- Dialog entrance.
- Navigation transition.

### 11.2 DFA Motion

- Active character highlight.
- Active state highlight.
- Transition movement.
- Accepting state feedback.
- Dead state feedback.

### 11.3 Motion Rules

- Animasi singkat dan terkontrol.
- Tidak menggunakan gerakan berlebihan.
- Pengguna harus dapat memahami perubahan state.
- Mengikuti prefers-reduced-motion.
- Tidak mengubah hasil algoritma.

---

## 12. Accessibility

- Semantic HTML.
- Keyboard navigation.
- Visible focus.
- Accessible labels.
- Sufficient contrast.
- Reduced motion support.
- Status dengan label tekstual.
- Error message yang jelas.
- Diagram DFA disertai alternatif tekstual.

---

## 13. Responsive Rules

### Desktop

- Sidebar tetap.
- Dashboard menggunakan grid.
- Tabel menampilkan informasi lengkap.
- DFA diagram menggunakan area lebar.

### Tablet

- Sidebar dapat disembunyikan.
- Grid menyesuaikan lebar.
- Diagram dapat menggunakan scrolling horizontal.

### Mobile

- Navigasi ringkas.
- Cards tersusun vertikal.
- Form menggunakan lebar penuh.
- Tabel dapat menggunakan horizontal scrolling.
- DFA visualization harus tetap terbaca melalui scrolling atau alternatif trace list.

---

## 14. Design Tokens Reference

```css
:root {
  /* Core colors */
  --color-paper: #F5F1E8;
  --color-blue: #0000FF;
  --color-magenta: #FF00FF;
  --color-green: #00FF00;
  --color-cyan: #00FFFF;
  --color-black: #000000;
  --color-white: #FFFFFF;

  /* Semantic colors */
  --color-primary: var(--color-blue);
  --color-success: var(--color-green);
  --color-danger: var(--color-magenta);
  --color-info: var(--color-cyan);
  --color-background: var(--color-paper);
  --color-text: var(--color-black);
  --color-border: var(--color-black);

  /* Typography */
  --font-sans: "Inter", sans-serif;
  --font-mono: "JetBrains Mono", monospace;

  /* Borders */
  --border-default: 2px solid var(--color-black);
  --border-strong: 3px solid var(--color-black);

  /* Shadows */
  --shadow-sm: 3px 3px 0 var(--color-black);
  --shadow-md: 5px 5px 0 var(--color-black);
  --shadow-lg: 7px 7px 0 var(--color-black);

  /* Radius */
  --radius-sm: 2px;
  --radius-md: 4px;
  --radius-lg: 6px;
}
```

---

## 15. Implementation Guidelines

- Gunakan CSS variables sebagai sumber token warna.
- Hindari hardcode warna yang berulang.
- Gunakan utility class Tailwind secara konsisten.
- Komponen bersama ditempatkan pada shared components.
- Gunakan shadcn/ui hanya jika memberikan manfaat nyata.
- Custom styling harus tetap mengikuti design system.
- Jangan membuat komponen abstrak yang belum diperlukan.
- Jangan menambahkan dependency hanya untuk kebutuhan styling sederhana.

---

## 16. Design Quality Checklist

### Visual

- [ ] Warna sesuai palette.
- [ ] Border konsisten.
- [ ] Shadow konsisten.
- [ ] Tipografi konsisten.
- [ ] Tidak ada gradient.
- [ ] Tidak ada dark/light mode switch.

### Interaction

- [ ] Button mempunyai feedback.
- [ ] Input mempunyai focus state.
- [ ] Error state jelas.
- [ ] Loading state tersedia.
- [ ] Empty state tersedia.
- [ ] Dialog konfirmasi tersedia.

### DFA

- [ ] Initial state terlihat.
- [ ] Active state terlihat.
- [ ] Accepting state terlihat.
- [ ] Dead state terlihat.
- [ ] Transition terlihat.
- [ ] Trace dapat dibaca.
- [ ] Animasi sesuai urutan backend.

### Responsive and Accessibility

- [ ] Desktop.
- [ ] Tablet.
- [ ] Mobile.
- [ ] Keyboard navigation.
- [ ] Visible focus.
- [ ] Reduced motion.
- [ ] Textual diagram alternative.

---

## 17. Penutup

Design System DFA-NIM menjadi pedoman visual dan interaksi yang digunakan selama implementasi frontend.

Seluruh halaman, komponen, dan visualisasi DFA harus mengikuti pedoman ini agar identitas produk konsisten, mudah dipelihara, dan tetap mendukung tujuan akademik.