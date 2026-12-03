import { CourseId } from "./courses";

export interface StarterQuestionItem {
  course: CourseId;
  modul: number;
  number: number;
  title: string;
  fontFamily: "Arial" | "Courier New";
  htmlContent: string;
}

export const STARTER_QUESTIONS: StarterQuestionItem[] = [
  // =========================================================================
  // MATA KULIAH 1: LOGIKA DIGITAL
  // =========================================================================
  // Paket 1: Gerbang Logika & Aljabar Boolean
  {
    course: "logika-digital",
    modul: 1,
    number: 1,
    title: "Soal 1",
    fontFamily: "Arial",
    htmlContent:
      "<p>Rancanglah rangkaian gerbang logika untuk fungsi Boolean berikut:</p><p><font face=\"Courier New\"><b>F(A, B, C) = (A' · B) + (B · C') + (A · C)</b></font></p><p>Buatlah tabel kebenaran lengkap (8 kombinasi input) dan buktikan output pada papan praktikum menggunakan IC TTL seri 74xx.</p>",
  },
  {
    course: "logika-digital",
    modul: 1,
    number: 2,
    title: "Soal 2",
    fontFamily: "Arial",
    htmlContent:
      "<p>Buktikan <b>Hukum De Morgan</b> secara teoritis dan praktik untuk dua variabel input A dan B:</p><ol><li><font face=\"Courier New\">(A + B)' = A' · B'</font></li><li><font face=\"Courier New\">(A · B)' = A' + B'</font></li></ol><p>Implementasikan salah satu sisi hanya menggunakan gerbang <b>NAND (IC 7400)</b>.</p>",
  },
  {
    course: "logika-digital",
    modul: 1,
    number: 3,
    title: "Soal 3",
    fontFamily: "Arial",
    htmlContent:
      "<p>Sebuah gerbang <b>XOR</b> dapat dibentuk sepenuhnya dari gerbang universal <b>NAND</b>. Gambarkan skema rangkaiannya, tuliskan persamaan aljabarnya, dan tunjukkan minimal jumlah gerbang NAND yang dibutuhkan.</p>",
  },
  {
    course: "logika-digital",
    modul: 1,
    number: 4,
    title: "Soal 4",
    fontFamily: "Arial",
    htmlContent:
      "<p>Sederhanakan ekspresi Boolean berikut menggunakan hukum-hukum Aljabar Boolean langkah demi langkah:</p><p><font face=\"Courier New\"><b>Y = A·B·C + A·B'·C + A·B·C' + A'·B·C</b></font></p><p>Tentukan jumlah gerbang sebelum dan sesudah penyederhanaan.</p>",
  },
  {
    course: "logika-digital",
    modul: 1,
    number: 5,
    title: "Soal 5",
    fontFamily: "Arial",
    htmlContent:
      "<p>Sebuah sistem alarm ruang lab memiliki 3 sensor (Pintu = A, Jendela = B, Gerak = C). Alarm menyala (<font face=\"Courier New\">Y = 1</font>) jika minimal <b>2 sensor aktif</b> secara bersamaan. Tuliskan bentuk kanonik <b>Sum of Products (SOP)</b> dan rancang rangkaiannya.</p>",
  },

  // Paket 2: Penyederhanaan Peta Karnaugh (K-Map)
  {
    course: "logika-digital",
    modul: 2,
    number: 1,
    title: "Soal 1",
    fontFamily: "Arial",
    htmlContent:
      "<p>Sederhanakan fungsi minterm 4-variabel berikut menggunakan <b>Peta Karnaugh (K-Map)</b>:</p><p><font face=\"Courier New\"><b>F(A, B, C, D) = Σm(0, 1, 2, 5, 8, 9, 10)</b></font></p><p>Tunjukkan pengelompokan (looping) dan tuliskan hasil akhir dalam bentuk SOP paling sederhana.</p>",
  },
  {
    course: "logika-digital",
    modul: 2,
    number: 2,
    title: "Soal 2",
    fontFamily: "Arial",
    htmlContent:
      "<p>Diberikan fungsi dengan kondisi <i>don't care</i>:</p><p><font face=\"Courier New\"><b>F(W, X, Y, Z) = Σm(1, 3, 7, 11, 15) + d(0, 2, 5)</b></font></p><p>Sederhanakan dengan K-Map dan jelaskan mengapa kondisi <i>don't care</i> tertentu dipilih atau diabaikan.</p>",
  },
  {
    course: "logika-digital",
    modul: 2,
    number: 3,
    title: "Soal 3",
    fontFamily: "Arial",
    htmlContent:
      "<p>Ubah fungsi berikut ke dalam bentuk <b>Product of Sums (POS)</b> paling sederhana menggunakan K-Map:</p><p><font face=\"Courier New\"><b>F(A, B, C, D) = ΠM(0, 2, 4, 6, 8, 10, 14)</b></font></p><p>Gambarkan rangkaian ekivalennya menggunakan gerbang NOR.</p>",
  },
  {
    course: "logika-digital",
    modul: 2,
    number: 4,
    title: "Soal 4",
    fontFamily: "Arial",
    htmlContent:
      "<p>Rancang rangkaian detektor bilangan prima untuk input 4-bit BCD (0 s.d. 9), di mana input 10 s.d. 15 diperlakukan sebagai <i>don't care</i>. Output bernilai 1 untuk angka 2, 3, 5, dan 7. Gunakan K-Map untuk mendapatkan persamaan minimum.</p>",
  },
  {
    course: "logika-digital",
    modul: 2,
    number: 5,
    title: "Soal 5",
    fontFamily: "Arial",
    htmlContent:
      "<p>Identifikasi semua <i>Prime Implicant</i> dan <i>Essential Prime Implicant</i> dari fungsi berikut:</p><p><font face=\"Courier New\"><b>F(A, B, C, D) = Σm(0, 2, 3, 5, 7, 8, 9, 10, 11, 13, 15)</b></font></p>",
  },

  // Paket 3: Rangkaian Kombinasional (Adder & MUX)
  {
    course: "logika-digital",
    modul: 3,
    number: 1,
    title: "Soal 1",
    fontFamily: "Arial",
    htmlContent:
      "<p>Jelaskan perbedaan <b>Half Adder</b> dan <b>Full Adder</b>. Tuliskan persamaan untuk <font face=\"Courier New\">Sum (S)</font> dan <font face=\"Courier New\">Carry Out (Cout)</font> pada Full Adder, lalu simulasikan penjumlahan biner <font face=\"Courier New\">1011 + 0110</font>.</p>",
  },
  {
    course: "logika-digital",
    modul: 3,
    number: 2,
    title: "Soal 2",
    fontFamily: "Arial",
    htmlContent:
      "<p>Implementasikan fungsi Boolean berikut menggunakan satu buah <b>Multiplexer 8-to-1</b>:</p><p><font face=\"Courier New\"><b>F(A, B, C, D) = Σm(0, 1, 3, 4, 8, 9, 15)</b></font></p><p>Gunakan A, B, C sebagai pin selektor (<font face=\"Courier New\">S2, S1, S0</font>) dan tentukan nilai pada setiap kanal input <font face=\"Courier New\">I0..I7</font>.</p>",
  },
  {
    course: "logika-digital",
    modul: 3,
    number: 3,
    title: "Soal 3",
    fontFamily: "Arial",
    htmlContent:
      "<p>Rancanglah sebuah <b>Decoder 3-to-8</b> menggunakan dua buah IC Decoder 2-to-4 yang memiliki pin <font face=\"Courier New\">Enable</font> aktif rendah. Tunjukkan bagaimana pin selektor MSB dihubungkan ke pin Enable.</p>",
  },
  {
    course: "logika-digital",
    modul: 3,
    number: 4,
    title: "Soal 4",
    fontFamily: "Arial",
    htmlContent:
      "<p>Bagaimana cara mengubah rangkaian <b>4-bit Ripple Carry Adder</b> menjadi rangkaian <b>Adder-Subtractor</b> menggunakan gerbang XOR dan sinyal kontrol <font face=\"Courier New\">M</font>? Jelaskan mekanisme komplemen-2 saat <font face=\"Courier New\">M = 1</font>.</p>",
  },
  {
    course: "logika-digital",
    modul: 3,
    number: 5,
    title: "Soal 5",
    fontFamily: "Arial",
    htmlContent:
      "<p>Rancanglah rangkaian <b>Priority Encoder 4-to-2</b> dengan prioritas tertinggi pada input <font face=\"Courier New\">D3</font> dan terendah pada <font face=\"Courier New\">D0</font>, dilengkapi output valid <font face=\"Courier New\">V</font>. Tuliskan tabel kebenaran dan persamaan outputnya.</p>",
  },

  // Paket 4: Flip-Flop, Latch & Register
  {
    course: "logika-digital",
    modul: 4,
    number: 1,
    title: "Soal 1",
    fontFamily: "Arial",
    htmlContent:
      "<p>Bandingkan cara kerja <b>SR Latch</b> dengan <b>JK Flip-Flop</b>. Mengapa kondisi <font face=\"Courier New\">S=1, R=1</font> dilarang pada SR Latch aktif tinggi, dan bagaimana JK Flip-Flop mengatasi kondisi tersebut?</p>",
  },
  {
    course: "logika-digital",
    modul: 4,
    number: 2,
    title: "Soal 2",
    fontFamily: "Arial",
    htmlContent:
      "<p>Gambarkan <b>Timing Diagram</b> untuk output <font face=\"Courier New\">Q</font> dari sebuah <b>D Flip-Flop</b> pemicu tepi naik (<i>positive edge-triggered</i>) jika diberikan deretan pulsa clock dan sinyal data D yang berubah-ubah. Jelaskan konsep <i>setup time</i> dan <i>hold time</i>.</p>",
  },
  {
    course: "logika-digital",
    modul: 4,
    number: 3,
    title: "Soal 3",
    fontFamily: "Arial",
    htmlContent:
      "<p>Rancanglah sebuah <b>4-bit Shift Register</b> tipe SISO (<i>Serial-In Serial-Out</i>) menggunakan D Flip-Flop. Lacak isi register <font face=\"Courier New\">Q3 Q2 Q1 Q0</font> pada setiap siklus clock saat data serial <font face=\"Courier New\">1011</font> dimasukkan (kondisi awal 0000).</p>",
  },
  {
    course: "logika-digital",
    modul: 4,
    number: 4,
    title: "Soal 4",
    fontFamily: "Arial",
    htmlContent:
      "<p>Bagaimana cara membentuk <b>T Flip-Flop</b> dan <b>D Flip-Flop</b> menggunakan sebuah <b>JK Flip-Flop (IC 7476)</b>? Gambarkan rangkaian modifikasinya beserta tabel karakteristik masing-masing.</p>",
  },
  {
    course: "logika-digital",
    modul: 4,
    number: 5,
    title: "Soal 5",
    fontFamily: "Arial",
    htmlContent:
      "<p>Jelaskan fungsi pin asinkron <font face=\"Courier New\">PRESET (PRE')</font> dan <font face=\"Courier New\">CLEAR (CLR')</font> pada IC Flip-Flop. Apa pengaruhnya terhadap output <font face=\"Courier New\">Q</font> tanpa menunggu transisi sinyal clock?</p>",
  },

  // Paket 5: Counter Sinkron & Asinkron
  {
    course: "logika-digital",
    modul: 5,
    number: 1,
    title: "Soal 1",
    fontFamily: "Arial",
    htmlContent:
      "<p>Rancanglah sebuah <b>Counter Asinkron (Ripple Counter) MOD-10 (Decade Counter)</b> dari 0 sampai 9 menggunakan 4 buah JK Flip-Flop. Tunjukkan gerbang logika yang terhubung ke pin <font face=\"Courier New\">CLEAR</font> agar cacahan kembali ke 0000 setelah 1001.</p>",
  },
  {
    course: "logika-digital",
    modul: 5,
    number: 2,
    title: "Soal 2",
    fontFamily: "Arial",
    htmlContent:
      "<p>Rancanglah <b>Counter Sinkron 3-bit</b> dengan urutan cacahan khusus: <font face=\"Courier New\">0 → 2 → 4 → 6 → 1 → 3 → 5 → 0</font> menggunakan JK Flip-Flop. Buat tabel transisi, K-Map untuk tiap input J dan K, serta skema rangkaiannya.</p>",
  },
  {
    course: "logika-digital",
    modul: 5,
    number: 3,
    title: "Soal 3",
    fontFamily: "Arial",
    htmlContent:
      "<p>Sebuah sinyal clock input berfrekuensi <font face=\"Courier New\">64 kHz</font> dimasukkan ke dalam 4-bit binary ripple counter. Hitung frekuensi output pada masing-masing keluaran <font face=\"Courier New\">Q0, Q1, Q2, dan Q3</font>, serta jelaskan pengaruh <i>propagation delay</i> pada counter asinkron.</p>",
  },
  {
    course: "logika-digital",
    modul: 5,
    number: 4,
    title: "Soal 4",
    fontFamily: "Arial",
    htmlContent:
      "<p>Bandingkan cara kerja <b>Ring Counter</b> 4-bit dengan <b>Johnson Counter (Twisted Ring Counter)</b> 4-bit. Tuliskan urutan state masing-masing dan hitung jumlah state unik yang dihasilkan oleh keduanya.</p>",
  },
  {
    course: "logika-digital",
    modul: 5,
    number: 5,
    title: "Soal 5",
    fontFamily: "Arial",
    htmlContent:
      "<p>Rancanglah <b>Up/Down Counter Sinkron 2-bit</b> dengan sinyal kontrol <font face=\"Courier New\">U/D</font> (1 = cacah naik, 0 = cacah turun). Tampilkan diagram state, tabel eksitasi D Flip-Flop, dan persamaan logika inputnya.</p>",
  },

  // =========================================================================
  // MATA KULIAH 2: SISTEM MIKROPROSESOR
  // =========================================================================
  // Paket 1: I/O DEVICE
  {
    course: "sistem-mikroprosesor",
    modul: 1,
    number: 1,
    title: "Soal 1",
    fontFamily: "Arial",
    htmlContent:
      "<p>Buatlah program Assembly untuk menyalakan 8 buah LED pada <b>Port Output (00H)</b> secara bergantian membentuk pola <i>running LED</i> dari bit LSB ke MSB dengan jeda waktu (<i>delay loop</i>) yang terukur.</p><p><font face=\"Courier New\">Contoh pola awal: 00000001B → 00000010B → ... → 10000000B</font></p>",
  },
  {
    course: "sistem-mikroprosesor",
    modul: 1,
    number: 2,
    title: "Soal 2",
    fontFamily: "Arial",
    htmlContent:
      "<p>Tuliskan program untuk membaca status 8 buah saklar (<i>DIP Switch</i>) dari <b>Port Input</b>, lalu tampilkan hasil komplemen (inversi bit) dari input tersebut ke <b>Port Output LED</b> secara terus-menerus.</p>",
  },
  {
    course: "sistem-mikroprosesor",
    modul: 1,
    number: 3,
    title: "Soal 3",
    fontFamily: "Arial",
    htmlContent:
      "<p>Jelaskan perbedaan antara <b>Memory-Mapped I/O</b> dan <b>Isolated (Port-Mapped) I/O</b> pada arsitektur mikroprosesor. Berikan contoh instruksi baca/tulis untuk masing-masing metode.</p>",
  },
  {
    course: "sistem-mikroprosesor",
    modul: 1,
    number: 4,
    title: "Soal 4",
    fontFamily: "Arial",
    htmlContent:
      "<p>Rancang program kontrol LED di mana jika tombol pada <font face=\"Courier New\">Bit-0</font> ditekan, LED menyala berkedip (<i>blinking</i>) pada 4 bit atas (<font face=\"Courier New\">F0H</font>); jika <font face=\"Courier New\">Bit-1</font> ditekan, menyala 4 bit bawah (<font face=\"Courier New\">0FH</font>).</p>",
  },
  {
    course: "sistem-mikroprosesor",
    modul: 1,
    number: 5,
    title: "Soal 5",
    fontFamily: "Arial",
    htmlContent:
      "<p>Jelaskan peran <b>PPI 8255</b> (<i>Programmable Peripheral Interface</i>) beserta mode operasinya (Mode 0, Mode 1, Mode 2). Tentukan nilai <b>Control Word</b> agar Port A sebagai Output, Port B sebagai Input, dan Port C sebagai Output pada Mode 0.</p>",
  },

  // Paket 2: 7 SEGMENT
  {
    course: "sistem-mikroprosesor",
    modul: 2,
    number: 1,
    title: "Soal 1",
    fontFamily: "Arial",
    htmlContent:
      "<p>Buatlah tabel konversi kode heksadesimal untuk menampilkan angka <b>0 sampai 9</b> pada display <b>7-Segment Common Cathode</b> (urutan bit: <font face=\"Courier New\">dp g f e d c b a</font>). Tuliskan program untuk mencacah naik 0 → 9 secara berulang.</p>",
  },
  {
    course: "sistem-mikroprosesor",
    modul: 2,
    number: 2,
    title: "Soal 2",
    fontFamily: "Arial",
    htmlContent:
      "<p>Jelaskan perbedaan konfigurasi <b>Common Anode</b> dan <b>Common Cathode</b> pada 7-Segment. Jika kode angka <b>5</b> pada Common Cathode adalah <font face=\"Courier New\">6DH</font>, berapa kode heksadesimalnya untuk Common Anode?</p>",
  },
  {
    course: "sistem-mikroprosesor",
    modul: 2,
    number: 3,
    title: "Soal 3",
    fontFamily: "Arial",
    htmlContent:
      "<p>Implementasikan teknik <b>Multiplexing 7-Segment</b> untuk menampilkan 2 digit angka berbeda (misal: <font face=\"Courier New\">24</font>) secara bersamaan menggunakan satu port data dan dua pin selektor digit. Jelaskan mengapa frekuensi refresh harus cukup tinggi.</p>",
  },
  {
    course: "sistem-mikroprosesor",
    modul: 2,
    number: 4,
    title: "Soal 4",
    fontFamily: "Arial",
    htmlContent:
      "<p>Buatlah program berbasis <b>Look-Up Table (LUT)</b> untuk menampilkan 4 digit terakhir NPM Anda secara bergantian pada 7-Segment dengan jeda 1 detik antar digit.</p>",
  },
  {
    course: "sistem-mikroprosesor",
    modul: 2,
    number: 5,
    title: "Soal 5",
    fontFamily: "Arial",
    htmlContent:
      "<p>Buatlah program pencacah mundur (<i>down counter</i>) dari huruf heksadesimal <font face=\"Courier New\">F</font> hingga <font face=\"Courier New\">0</font> pada 7-Segment, dan berhenti dengan kondisi berkedip saat mencapai angka 0.</p>",
  },

  // Paket 3: ADDRESSING MODE
  {
    course: "sistem-mikroprosesor",
    modul: 3,
    number: 1,
    title: "Soal 1",
    fontFamily: "Arial",
    htmlContent:
      "<p>Identifikasi jenis <b>Addressing Mode</b> dan jelaskan alur perpindahan datanya untuk setiap instruksi berikut:</p><p><font face=\"Courier New\">MOV AX, 1234H<br/>MOV BX, AX<br/>MOV CX, [2000H]<br/>MOV DX, [BX+SI+04H]</font></p>",
  },
  {
    course: "sistem-mikroprosesor",
    modul: 3,
    number: 2,
    title: "Soal 2",
    fontFamily: "Arial",
    htmlContent:
      "<p>Hitunglah <b>Physical Address (20-bit)</b> jika diketahui register segmen dan offset pada arsitektur 8086 bernilai:</p><p><font face=\"Courier New\">DS = 2400H, BX = 0150H, SI = 002AH</font></p><p>Untuk instruksi <font face=\"Courier New\">MOV AL, [BX+SI+10H]</font>, tunjukkan langkah perhitungannya secara rinci.</p>",
  },
  {
    course: "sistem-mikroprosesor",
    modul: 3,
    number: 3,
    title: "Soal 3",
    fontFamily: "Arial",
    htmlContent:
      "<p>Tuliskan program Assembly menggunakan <b>Register Indirect Addressing Mode</b> untuk menyalin blok data berukuran 8 byte dari alamat awal <font face=\"Courier New\">3000H</font> ke alamat tujuan <font face=\"Courier New\">3100H</font>.</p>",
  },
  {
    course: "sistem-mikroprosesor",
    modul: 3,
    number: 4,
    title: "Soal 4",
    fontFamily: "Arial",
    htmlContent:
      "<p>Gunakan <b>Indexed Addressing Mode</b> untuk menjumlahkan 5 buah bilangan 8-bit yang tersimpan berurutan di memori mulai alamat <font face=\"Courier New\">2500H</font>, kemudian simpan hasil penjumlahannya di alamat <font face=\"Courier New\">2510H</font>.</p>",
  },
  {
    course: "sistem-mikroprosesor",
    modul: 3,
    number: 5,
    title: "Soal 5",
    fontFamily: "Arial",
    htmlContent:
      "<p>Bandingkan kelebihan dan keterbatasan antara <b>Direct Addressing</b>, <b>Immediate Addressing</b>, dan <b>Based-Indexed Addressing</b> dalam pengolahan struktur data array di memori.</p>",
  },

  // Paket 4: JAM & TIMER
  {
    course: "sistem-mikroprosesor",
    modul: 4,
    number: 1,
    title: "Soal 1",
    fontFamily: "Arial",
    htmlContent:
      "<p>Rancanglah algoritma dan struktur register untuk membuat <b>Jam Digital (Format MM:SS)</b> yang mencacah dari <font face=\"Courier New\">00:00</font> hingga <font face=\"Courier New\">59:59</font>. Jelaskan cara menangani reset detik ke 00 saat mencapai 60.</p>",
  },
  {
    course: "sistem-mikroprosesor",
    modul: 4,
    number: 2,
    title: "Soal 2",
    fontFamily: "Arial",
    htmlContent:
      "<p>Hitung jumlah iterasi <i>software delay loop</i> yang diperlukan untuk menghasilkan tunda tepat <b>100 ms</b> pada mikroprosesor dengan frekuensi clock <font face=\"Courier New\">4 MHz</font> jika satu iterasi loop membutuhkan 16 <i>T-states</i>.</p>",
  },
  {
    course: "sistem-mikroprosesor",
    modul: 4,
    number: 3,
    title: "Soal 3",
    fontFamily: "Arial",
    htmlContent:
      "<p>Bagaimana penggunaan instruksi <b>DAA (Decimal Adjust Accumulator)</b> mempermudah perhitungan BCD pada pembuatan jam digital? Berikan contoh hasil penjumlahan <font face=\"Courier New\">29H + 01H</font> sebelum dan sesudah DAA.</p>",
  },
  {
    course: "sistem-mikroprosesor",
    modul: 4,
    number: 4,
    title: "Soal 4",
    fontFamily: "Arial",
    htmlContent:
      "<p>Rancang fitur <b>Stopwatch</b> sederhana dengan 2 tombol kontrol: tombol <b>START/PAUSE</b> dan tombol <b>RESET</b>. Jelaskan bagaimana program mendeteksi penekanan tombol tanpa menghentikan pembaruan tampilan 7-Segment.</p>",
  },
  {
    course: "sistem-mikroprosesor",
    modul: 4,
    number: 5,
    title: "Soal 5",
    fontFamily: "Arial",
    htmlContent:
      "<p>Jelaskan fungsi <b>Hardware Timer/Counter (seperti PIT 8253/8254)</b> dibandingkan <i>software delay loop</i>. Mengapa hardware timer lebih akurat untuk aplikasi jam digital real-time?</p>",
  },

  // Paket 5: INTERUPSI & SERIAL
  {
    course: "sistem-mikroprosesor",
    modul: 5,
    number: 1,
    title: "Soal 1",
    fontFamily: "Arial",
    htmlContent:
      "<p>Jelaskan mekanisme kerja <b>Interrupt Service Routine (ISR)</b> mulai dari munculnya sinyal interupsi, penyimpanan register ke <b>Stack</b>, lompatan melalui <b>Interrupt Vector Table (IVT)</b>, hingga instruksi <font face=\"Courier New\">IRET</font>.</p>",
  },
  {
    course: "sistem-mikroprosesor",
    modul: 5,
    number: 2,
    title: "Soal 2",
    fontFamily: "Arial",
    htmlContent:
      "<p>Bandingkan <b>Maskable Interrupt (INTR)</b> dan <b>Non-Maskable Interrupt (NMI)</b>. Kapan NMI digunakan dalam sistem tertanam, dan instruksi apa yang digunakan untuk mengaktifkan/menonaktifkan flag interupsi?</p>",
  },
  {
    course: "sistem-mikroprosesor",
    modul: 5,
    number: 3,
    title: "Soal 3",
    fontFamily: "Arial",
    htmlContent:
      "<p>Gambarkan format frame data komunikasi serial asinkron <b>UART (8-N-1)</b> untuk pengiriman karakter ASCII <font face=\"Courier New\">'A' (41H)</font>. Hitung waktu pengiriman 1 frame jika baud rate disetel pada <font face=\"Courier New\">9600 bps</font>.</p>",
  },
  {
    course: "sistem-mikroprosesor",
    modul: 5,
    number: 4,
    title: "Soal 4",
    fontFamily: "Arial",
    htmlContent:
      "<p>Bandingkan metode <b>Polling</b>, <b>Interrupt-Driven I/O</b>, dan <b>DMA (Direct Memory Access)</b> dalam hal efisiensi penggunaan CPU saat mentransfer data berukuran besar dari periferal ke memori.</p>",
  },
  {
    course: "sistem-mikroprosesor",
    modul: 5,
    number: 5,
    title: "Soal 5",
    fontFamily: "Arial",
    htmlContent:
      "<p>Jelaskan perbedaan arsitektur bus komunikasi <b>I2C</b> dan <b>SPI</b> (jumlah jalur kabel, mekanisme pengalamatan slave, kecepatan, dan mode dupleks).</p>",
  },
];

export function getStarterQuestionsForPackage(course: CourseId, modul: number): StarterQuestionItem[] {
  return STARTER_QUESTIONS.filter((q) => q.course === course && q.modul === modul);
}
