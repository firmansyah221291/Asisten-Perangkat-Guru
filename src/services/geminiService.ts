import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

export type MaterialType = "dashboard" | "modul-ajar" | "materi-literasi" | "asesmen" | "ice-breaking" | "asesmen-ide" | "info-pengembang";

export interface ModulAjarDetails {
  namaPenyusun?: string;
  nip?: string;
  namaLembaga?: string;
  tahunPenyusunan?: string;
  alokasiWaktu?: string;
  fase?: string;
  semester?: string;
  namaKepalaSekolah?: string;
  nipKepalaSekolah?: string;
  kotaSekolah?: string;
  cp?: string;
  kd?: string[]; // Kept for type safety/compatibility
  mediaSumber?: string;
  dimensiPancasila?: string[];
  praktikPedagogis?: string;
  materiTambahan?: string;
  uploadedFile?: {
    mimeType: string;
    data: string; // base64 format
    name: string;
  };
  modelPembelajaran?: string;
  gayaBelajar?: string[];
  komposisiSiswa?: {
    mahir: string;
    cakap: string;
    bimbingan: string;
  };
  kebutuhanKhusus?: string[];
  catatanKhusus?: string;
}

interface GenerateParams {
  type: MaterialType;
  subject: string;
  grade: string;
  topic: string;
  learningObjective: string;
  apiKey?: string;
  details?: ModulAjarDetails;
}

export const generateKDSuggestions = async (params: { subject: string; grade: string; topic: string; cp?: string; apiKey?: string }): Promise<string[]> => {
  const { subject, grade, topic, cp, apiKey } = params;

  if (typeof window !== "undefined") {
    try {
      const response = await fetch("/api/generate-kd-suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, grade, topic, cp, apiKey }),
      });
      const contentType = response.headers.get("content-type");
      if (response.ok && contentType && contentType.includes("application/json")) {
        const data = await response.json();
        if (data.success) {
          return data.suggestions;
        } else {
          throw new Error(data.error || "Gagal mendapatkan saran KD.");
        }
      } else {
        throw new Error(`Server returned status ${response.status} (non-JSON)`);
      }
    } catch (err: any) {
      console.warn("Client KD Suggestion Server Fetch Error, falling back to direct browser generation:", err);
    }
  }

  const currentApiKey = apiKey || 
    (typeof window !== "undefined" ? localStorage.getItem('gemini_api_key') : "") || 
    (typeof process !== "undefined" ? process.env.GEMINI_API_KEY : "") || 
    "";

  if (!currentApiKey.trim()) {
    console.error("KD Suggestion Error: GEMINI_API_KEY is missing");
    return ["Kunci API Gemini tidak ditemukan. Bapak/Ibu Guru dipersilakan untuk menambahkan Kunci API sendiri di menu 'Pengaturan API' di kanan atas layar untuk melanjutkan secara mandiri."];
  }
  const isBrowser = typeof window !== "undefined";
  const ai = new GoogleGenAI({ 
    apiKey: currentApiKey,
    ...(isBrowser ? {} : {
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    })
  });

  const prompt = `Bertindaklah sebagai ahli kurikulum. Berikan 5-8 Kompetensi Dasar (KD) atau Indikator Capaian Pembelajaran yang relevan untuk:
  - Mata Pelajaran: ${subject}
  - Kelas: ${grade}
  - Topik: "${topic}"
  ${cp ? `- Capaian Pembelajaran (CP): "${cp}"` : ""}

  Tugas: Turunkan butir-butir kompetensi yang spesifik, terukur, dan selaras dengan informasi di atas.
  Cukup berikan daftar poin Kompetensi Dasar tersebut saja (satu baris per KD), tanpa penjelasan tambahan, penomoran, atau pembukaan.`;

  try {
    const response = await callGeminiWithRetry(ai, "gemini-flash-latest", prompt);
    const text = response.text || "";
    // Robust parsing for various list formats
    const lines = text.split("\n")
      .map(line => line.trim())
      .filter(line => line.length > 10) // Filter out noise
      .map(line => line.replace(/^[*•\-]\s+/, "").replace(/^\d+[.)]\s+/, "").replace(/^KD\s*\d*:\s*/i, "").trim());
    
    return lines.length > 0 ? lines : ["Tidak ada saran KD yang relevan ditemukan."];
  } catch (error) {
    console.error("KD Suggestion Error:", error);
    return ["Gagal mendapatkan saran KD. Silakan periksa koneksi atau API Key Anda."];
  }
};

// Helper function to call Gemini with robust exponential backoff retry and model fallback
async function callGeminiWithRetry(
  ai: any,
  primaryModel: string,
  contents: any,
  config?: any
): Promise<GenerateContentResponse> {
  const modelsToTry = [
    primaryModel,
    "gemini-3.5-flash",
    "gemini-3.1-flash-lite",
    "gemini-flash-latest"
  ];
  
  // Keep unique models
  const uniqueModels = Array.from(new Set(modelsToTry));
  let lastError: any = null;
  
  for (const modelName of uniqueModels) {
    let retries = 5; // Increased to 5 robust attempts per model
    let delay = 1000; // Start with 1.0 second delay for backoff
    
    while (retries > 0) {
      try {
        console.log(`[Gemini Request] Calling model "${modelName}" (Attempts remaining for this model: ${retries - 1})...`);
        const response = await ai.models.generateContent({
          model: modelName,
          contents,
          config,
        });
        
        if (response && (response.text || response.candidates?.length)) {
          console.log(`[Gemini Success] Successfully generated content using model "${modelName}".`);
          return response;
        }
        throw new Error("Menerima respons kosong dari Gemini API.");
      } catch (err: any) {
        lastError = err;
        const errMessageString = String(err?.message || err?.status || err?.code || JSON.stringify(err) || err || "").toLowerCase();
        const errStatus = err?.status || err?.code;
        
        console.log(`[Gemini Attempt Info] Model: "${modelName}" report. Details: ${errMessageString}`);
        
        const isQuotaExceeded = 
          errStatus === 429 ||
          errMessageString.includes("429") ||
          errMessageString.includes("quota") ||
          errMessageString.includes("rate limit") ||
          errMessageString.includes("resource exhausted") ||
          errMessageString.includes("resource_exhausted");

        if (isQuotaExceeded) {
          console.warn(`[Gemini Quota Exceeded] Model "${modelName}" has exhausted its quota or is rate-limited. Falling back immediately to check other models...`);
          // Break inner loop immediately to try the next model rather than spamming and making rate limit worse
          break;
        }

        const isTransient = 
          errMessageString.includes("503") ||
          errMessageString.includes("demand") ||
          errMessageString.includes("spike") ||
          errMessageString.includes("unavailable") ||
          errMessageString.includes("temporary") ||
          errMessageString.includes("busy") ||
          errMessageString.includes("overload") ||
          errStatus === 503 ||
          errStatus === 500;
        
        if (isTransient && retries > 1) {
          // Add random jitter (between 0.8 and 1.5 of current delay) to avoid concurrent stampede
          const jitter = 0.8 + Math.random() * 0.7;
          const waitTime = Math.round(delay * jitter);
          console.warn(`[Gemini Retry] Model "${modelName}" is busy/overloaded. Retrying in ${waitTime}ms (Jittered from Base Delay ${delay}ms)...`);
          await new Promise((resolve) => setTimeout(resolve, waitTime));
          delay = Math.min(delay * 2, 8000); // Exponential backoff with 8s cap
          retries--;
        } else {
          // If not transient, or no retries left for this model, fallback to next model
          console.warn(`[Gemini Fallback] Model "${modelName}" retry exhausted or non-transient error. Falling back to the next model in sequence...`);
          break;
        }
      }
    }
  }
  
  throw lastError || new Error("Semua percobaan pembuatan materi pembelajaran gagal karena beban server Gemini sedang sangat tinggi.");
}

export const generateTeachingMaterial = async (params: GenerateParams): Promise<string> => {
  const { type, subject, grade, topic, learningObjective, apiKey, details } = params;

  if (typeof window !== "undefined") {
    try {
      const response = await fetch("/api/generate-teaching-material", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, subject, grade, topic, learningObjective, apiKey, details }),
      });
      const contentType = response.headers.get("content-type");
      if (response.ok && contentType && contentType.includes("application/json")) {
        const data = await response.json();
        if (data.success) {
          return data.result;
        } else {
          throw new Error(data.error || "Gagal menghasilkan modul.");
        }
      } else {
        throw new Error(`Server returned status ${response.status} (non-JSON)`);
      }
    } catch (err: any) {
      console.warn("Client generate teaching material fetch error, falling back to direct browser generation:", err);
    }
  }

  const currentApiKey = apiKey || 
    (typeof window !== "undefined" ? localStorage.getItem('gemini_api_key') : "") || 
    (typeof process !== "undefined" ? process.env.GEMINI_API_KEY : "") || 
    "";

  if (!currentApiKey.trim()) {
    throw new Error("Kunci API Gemini tidak ditemukan. Bapak/Ibu Guru dipersilakan untuk memasukkan Kunci API mandiri Anda melalui menu 'Pengaturan API' di kanan atas layar untuk melanjutkan.");
  }
  const isBrowser = typeof window !== "undefined";
  const ai = new GoogleGenAI({ 
    apiKey: currentApiKey,
    ...(isBrowser ? {} : {
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    })
  });

  let prompt = "";

  const baseContext = `Anda adalah "Asisten Pengajar Kreatif", seorang ahli pedagogi dan pengembang kurikulum digital yang membantu guru menciptakan materi pembelajaran berkualitas tinggi untuk jenjang Sekolah Dasar (SD) di Indonesia.
  
  Prinsip Kerja:
  - Gunakan bahasa Indonesia yang formal, edukatif, ramah, namun tetap profesional.
  - Sesuaikan tingkat kesulitan materi dengan jenjang kelas: ${grade}.
  - Fokus pada efisiensi waktu guru dan keterlibatan aktif siswa dalam belajar.
  - Gunakan Markdown (Bold, Bullet points, Tabel) agar rapi dan mudah disalin ke dokumen (Word/Google Docs).
  - Selalu sertakan "Tujuan Pembelajaran" di awal setiap pembuatan materi.
  
  Detail Input Utama:
  - Mata Pelajaran: ${subject}
  - Kelas: ${grade}
  - Topik/Bab: ${topic}
  - Tujuan Pembelajaran: ${learningObjective}
  `;

  switch (type) {
    case "modul-ajar":
      const detailContext = details ? `
      Informasi Tambahan Modul:
      - Nama Penyusun: ${details.namaPenyusun || "Belum ditentukan"}
      - NIP / NUPTK Penyusun: ${details.nip || "Belum ditentukan"}
      - Nama Lembaga: ${details.namaLembaga || "Belum ditentukan"}
      - Tahun Pelajaran / Penyusunan: ${details.tahunPenyusunan || "2026/2027"}
      - Alokasi Waktu: ${details.alokasiWaktu || "2 Pertemuan x 2 JP x 35 menit"}
      - Fase: ${details.fase || "Fase B"}
      - Semester: ${details.semester || "Ganjil"}
      - Kota / Kabupaten Sekolah: ${details.kotaSekolah || "Belum ditentukan"}
      - Nama Kepala Sekolah: ${details.namaKepalaSekolah || "Belum ditentukan"}
      - NIP Kepala Sekolah: ${details.nipKepalaSekolah || "Belum ditentukan"}
      - Capaian Pembelajaran (CP): ${details.cp || "Sesuai elemen mata pelajaran"}
      - Model Pembelajaran Utama: ${details.modelPembelajaran || "Problem-Based Learning (PBL)"}
      - Media & Sumber Belajar: ${details.mediaSumber || "Buku Guru, Buku Siswa, Alat Peraga"}
      - Profil Lulusan 8 Dimensi (Pendekatan Deep Learning): ${details.dimensiPancasila?.join(", ") || "Keimanan dan Ketakwaan terhadap Tuhan YME, Kewargaan, Penalaran Kritis, Kreativitas, Kolaborasi, Kemandirian, Kesehatan, Komunikasi"}
      - Praktik Pedagogis / Metode: ${details.praktikPedagogis || "Diskusi, Eksperimen secara interaktif"}
      
      Informasi Karakteristik Siswa (Analisis Profil Belajar):
      - Gaya Belajar Dominan: ${details.gayaBelajar?.join(", ") || "Visual, Auditory, Kinestetik"}
      - Komposisi Kemampuan Siswa: Mahir (${details.komposisiSiswa?.mahir || "30"}%), Cakap (${details.komposisiSiswa?.cakap || "50"}%), Butuh Bimbingan (${details.komposisiSiswa?.bimbingan || "20"}%)
      - Kebutuhan Khusus: ${details.kebutuhanKhusus && details.kebutuhanKhusus.length > 0 ? details.kebutuhanKhusus.join(", ") : "Tidak Ada"}
      - Catatan Khusus Keadaan Kelas: ${details.catatanKhusus || "Tidak ada catatan khusus."}
      
      - Materi Tambahan / Ringkasan Pembelajaran (Manual): ${details.materiTambahan || "Tidak ada"}
      ${details.uploadedFile ? `- Dilampirkan Berkas Materi Tambahan: ${details.uploadedFile.name} (${details.uploadedFile.mimeType})` : ""}
      ` : "";
      prompt = `${baseContext}
      ${detailContext}
      Tugas: Susun sebuah Rencana Pembelajaran Mendalam (RPM) / Modul Ajar secara lengkap, rinci, sistematis, dan siap pakai berorientasi "PENDIDIKAN PEMBELAJARAN MENDALAM (DEEP LEARNING)" sesuai standar Kurikulum Merdeka terbaru dan ketentuan Permendikdasmen. 

      Gunakan bahasa formal, profesional, mudah dipahami guru, dan sesuai istilah pendidikan terbaru dari Permendikdasmen. 
      Isi semua bagian secara nyata dan kontekstual seputar materi "${topic}" untuk siswa Kelas ${grade}. Berikan isi yang padat, kaya teks, bermutu tinggi, dan berbobot tanpa memotong-motong atau menggunakan placeholder kosong.

      Anda WAJIB menghasilkan dokumen lengkap dengan mengikuti silsilah struktur ini secara ketat:

      # RENCANA PEMBELAJARAN MENDALAM (RPM) / MODUL AJAR

      ## ▌ A. IDENTIFIKASI
      ### 1. Identitas Guru dan Sekolah
      Buat tabel terperinci berisi rincian identitas berikut:
      | Parameter | Deskripsi Informasi |
      | :--- | :--- |
      | **Nama Guru** | ${details?.namaPenyusun || "Nama Guru"} |
      | **Satuan Pendidikan** | ${details?.namaLembaga || "Sekolah Dasar"} |
      | **Mata Pelajaran** | ${subject} |
      | **Kelas** | ${grade} |
      | **Fase** | ${details?.fase || "Fase B"} |
      | **Semester** | ${details?.semester || "Ganjil"} |
      | **Materi / Topik** | ${topic} |
      | **Alokasi Waktu** | ${details?.alokasiWaktu || "2 Pertemuan x 2 JP (2 x 35 Menit)"} |
      | **Tahun Pelajaran** | ${details?.tahunPenyusunan || "2026/2027"} |
      | **NIP / NUPTK** | ${details?.nip || "[Belum ditentukan]"} |

      ### 2. Karakteristik Peserta Didik
      - **Kesiapan Belajar**: Petakan kesiapan belajar secara berdiferensiasi berdasarkan tingkat kemampuan: Kelompok Mahir (${details?.komposisiSiswa?.mahir || "30"}%), Kelompok Cakap (${details?.komposisiSiswa?.cakap || "50"}%), dan Kelompok Butuh Bimbingan (${details?.komposisiSiswa?.bimbingan || "20"}%). Berikan analisis kesiapan masing-masing kelompok dalam memahami topik "${topic}".
      - **Minat Peserta Didik**: Deskripsikan berlandaskan gaya belajar dominan yang bervariasi: Visual, Auditory, dan Kinestetik (${details?.gayaBelajar?.join(", ") || "Visual, Auditory, Kinestetik"}), serta minat kontekstual topik.
      - **Profil Kebutuhan Belajar**: Jelaskan gaya belajar dominan murid dan akomodasi untuk kebutuhan khusus yang relevan [${details?.kebutuhanKhusus && details.kebutuhanKhusus.length > 0 ? details.kebutuhanKhusus.join(", ") : "Tidak Ada"}].

      ### 3. Dimensi Profil Lulusan yang Dikembangkan
      Uraikan bagaimana masing-masing dari dimensi/elemen berikut dikembangkan secara kontekstual di dalam aktivitas pembelajaran topik "${topic}":
      - **Keimanan dan ketakwaan kepada Tuhan YME** (Olah Hati, rasa syukur, doa bersama di awal/akhir)
      - **Kewargaan** (tanggung jawab, menghargai sesama)
      - **Penalaran kritis** (Olah Pikir, analisis masalah, membuktikan hipotesis)
      - **Kreativitas** (merancang solusi kelompok, produk visual)
      - **Kolaborasi** (kerjasama tim di dalam kelompok heterogen)
      - **Kemandirian** (regulasi diri, mengerjakan asesmen objektif mandiri)
      - **Kesehatan** (Olah Raga/Fisik, menjaga ketahanan mental dan kebugaran saat ice breaking / kerja kelompok)
      - **Komunikasi** (Olah Rasa, mempresentasikan hasil karya dengan percaya diri dan mendengarkan masukan)

      ## ▌ B. DESAIN PEMBELAJARAN
      ### 1. Capaian Pembelajaran (CP)
      Tuliskan rumusan Capaian Pembelajaran secara formal: ${details?.cp || "[Isi CP Sesuai Permendikbudristek No.033/2022 atau yang relevan dengan topik]"}
      ### 2. Tujuan Pembelajaran
      Definisikan minimal 3 Tujuan Pembelajaran (TP) terukur menggunakan kata kerja operasional (SOLO/Bloom) mencakup Kognitif (HOTS), Keterampilan Proses, dan Nilai/Karakter untuk tujuan: "${learningObjective}".
      ### 3. Topik Esensial
      Uraikan konsep-konsep kunci dan ide pokok yang melandasi topik "${topic}".
      ### 4. Pemahaman Bermakna
      Tuliskan manfaat atau kegunaan riil materi tersebut bagi kehidupan nyata murid secara konkret.
      ### 5. Pertanyaan Pemantik
      Sediakan 3 pertanyaan pemantik terbuka tingkat tinggi (HOTS) yang dikemas menantang untuk merangsang rasa penasaran murid.
      ### 6. Pendekatan dan Model Pembelajaran
      - **Pendekatan Utama**: Pembelajaran Mendalam (Deep Learning) dengan menyertakan integrasi pilar 3M: Berkesadaran (Mindful), Bermakna (Meaningful), Menggembirakan (Joyful).
      - **Model Pembelajaran**: ${details?.modelPembelajaran || "Problem-Based Learning (PBL) / Project-Based Learning (PjBL)"} yang dipadukan secara harmonis dengan metode diskusi, eksperimen/praktik langsung, dan penugasan.
      ### 7. Sarana dan Prasarana
      - **Media**: PowerPoint kustom, kartu visual, alat peraga visual konkrit, video edukasi relevan.
      - **Alat**: Proyektor, laptop, papan tulis, krayon, kertas kerja, dan instrumen praktek.
      - **Sumber Belajar**: Buku Panduan Guru ${subject} Kelas ${grade}, Buku Siswa ${subject} Kelas ${grade}, internet/sumber kredibel.

      ## ▌ C. PENGALAMAN BELAJAR
      ### 1. Kegiatan Awal (Alokasi Waktu: 15 Menit)
      Rancang langkah-langkah detail penuntun berikut secara eksplisit:
      - **Salam dan Doa**: Sapaan ramah guru dan pembacaan doa yang dipimpin oleh perwakilan kelas.
      - **Presensi**: Guru memeriksa kehadiran siswa secara empatik dan mencairkan suasana.
      - **Apersepsi**: Mengaitkan konsep prasyarat dengan materi baru lewat tanya jawab interaktif/kuis kilat seputar "${topic}".
      - **Motivasi**: Berikan suntikan motivasi intrinsik atau lakukan aktivitas **Ice Breaking** (Permainan konsentrasi/gerak interaktif) yang menyenangkan dan energik seputar topik.
      - **Penyampaian Tujuan Pembelajaran**: Memaparkan tujuan belajar yang harus diraih hari ini secara transparan bagi siswa.
      - **Pertanyaan Pemantik**: Mengajukan pertanyaan pemantik menantang dan mendengarkan respons awal siswa dengan apresiatif.

      ### 2. Kegiatan Inti (Alokasi Waktu: 70 Menit)
      Buat kegiatan inti yang terstruktur dan rincilah secara interaktif memuat langkah eksplisit guru dan peserta didik (terbuka & proaktif) serta berpusat pada murid berdasarkan tahapan Pembelajaran Mendalam (Deep Learning):
      
      #### a. Tahap Memahami (fokus pada Pengetahuan Esensial, Aplikatif, dan Nilai Karakter)
      Rancang kegiatan agar peserta didik aktif mendalami materi. Guru menstimulasi pemahaman konsep menggunakan media/alat peraga konkret agar siswa menyadari *mengapa* mereka belajar materi ini (**Berkesadaran/Mindful**). Masukkan peran guru dan respons siswa secara jelas.
      
      #### b. Tahap Mengaplikasikan (fokus pada Pendalaman di situasi nyata / lintas disiplin)
      Rancang aktivitas kolaborasi kelompok yang menyenangkan (**Menggembirakan/Joyful**). Kelompok dibagi secara heterogen untuk mengerjakan LKPD terstruktur. Sertakan langkah guru dalam memberikan diferensiasi proses (*Scaffolding*): bimbingan intensif searah bagi kelompok *Bimbingan*, fasilitasi mandiri bagi kelompok *Cakap*, dan pemberian tantangan problem-solving bernalar tinggi (HOTS) bagi kelompok *Mahir*. Rancang aktivitas praktik atau eksperimen secara nyata dan rinci jika mata pelajaran didasarkan pada praktik atau eksperimen penemuan.
      
      #### c. Tahap Merefleksikan (fokus pada Regulasi Diri dan Pemaknaan Belajar)
      Rancang langkah siswa mendiskusikan kegunaan materi dalam kehidupan sehari-hari mereka (**Bermakna/Meaningful**). Setiap kelompok mempresentasikan produk, melakukan tanya jawab aktif, dan guru memfasilitasi refleksi bersama untuk mengevaluasi pemahaman konsep serta merumuskan regulasi diri selanjutnya.

      ### 3. Kegiatan Penutup (Alokasi Waktu: 15 Menit)
      Uraikan langkah-langkah berikut secara lengkap:
      - **Menyimpulkan Pembelajaran**: Guru memandu siswa merangkum sendiri inti konsep yang didapatkan hari ini secara kolaboratif.
      - **Refleksi**: Guru menanyakan perasaan, kendala pengerjaan tugas, dan ulasan kepuasan belajar murid.
      - **Penguatan**: Guru mengapresiasi kerja kelompok dan meluruskan miskonsepsi secara menyeluruh.
      - **Tindak Lanjut**: Memberikan instruksi program remedial bagi siswa yang belum tuntas serta pengayaan mandiri bagi yang mahir, dan menyampaikan cuplikan pelajaran berikutnya.
      - **Doa Penutup dan Salam**: Ditutup dengan doa bersama penuh khidmat dan salam hangat penuh kedisiplinan.

      ## ▌ D. ASESMEN PEMBELAJARAN
      ### 1. Asesmen Diagnostik
      Menilai kesiapan kognitif dan non-kognitif awal murid sebelum masuk materi. Sediakan contoh 2-3 pertanyaan atau checklist kesiapan belajar.
      ### 2. Asesmen Formatif
      Dilakukan sepanjang proses pembelajaran (unjuk kerja proyek, partisipasi diskusi kelompok, jurnalan sikap Profil Lulusan).
      ### 3. Asesmen Sumatif
      Penilaian hasil akhir kognitif mandiri melalui draf evaluasi tertulis.
      ### 4. Teknik Asesmen
      Petakan dalam tabel terstruktur dengan rujukan yang jelas:
      | Teknik Asesmen | Bentuk Instrumen | Indikator yang Dinilai |
      | :--- | :--- | :--- |
      | **Observasi** | Lembar checklist observasi dan catatan anekdot spiritual/sosial | Kedisiplinan, kerjasama kelompok, empati |
      | **Tes Kognitif** | Tes Tertulis (Pilihan ganda, Isian, Uraian) | Penguasaan materi secara menyeluruh |
      | **Penugasan** | Lembar LKPD kelompok | Kualitas analisis dan penyajian solusi |
      | **Unjuk Kerja** | Lembar rubrik penilaian unjuk kerja / presentasi | Kelancaran presentasi, keaktifan menjawab |

      ### 5. Instrumen Penilaian
      Jabarkan format lembar observasi sikap sosial (misalnya aspek Gotong Royong, Berpikir Kritis, Mandiri) dan rubrik penilaian unjuk kerja kelompok secara fungsional.
      ### 6. Rubrik Penilaian
      Buat tabel Rubrik Penilaian dwi-kolom/tabel lengkap yang terperinci dengan predikat skor (1 s.d 4) beserta kriteria penjelasnya untuk aspek-aspek berikut:
      - **Pemahaman Materi / Konsep**
      - **Keaktifan Belajar**
      - **Kolaborasi Kelompok**
      - **Kreativitas Solusi**

      ---

      ## ▌ TAMBAHAN LAMPIRAN WAJIB
      
      ### 1. Refleksi Guru
      Sediakan format evaluasi diri berupa 4 butir pertanyaan reflektif mendalam bagi guru untuk mengukur efektivitas metode pengajaran, manajemen kelas, dan tingkat pencapaian siswa.
      
      ### 2. Refleksi Peserta Didik
      Sediakan lembar refleksi diri bagi peserta didik yang membimbing mereka mengevaluasi perasaan, perjuangan belajar, keterampilan kolaborasi, serta pemahaman materi baru.
      
      ### 3. Lembar Kerja Peserta Didik (LKPD) & Soal Evaluasi Mandiri (WAJIB PERSIS 25 SOAL SEPERTI DI BAWAH)
      Sediakan template lembar kerja kelompok interaktif (judul LKPD, nama kelompok, langkah kerja kontekstual, tabel pengamatan).
      
      **WAJIB: TULISKAN DAN JABARKAN SECARA LENGKAP PERSIS 25 BUTIR SOAL EVALUASI MANDIRI (jangan disingkat / dipotong) dari No 1 sampai No 25 dengan sebaran:**
      - **No 1 s.d 5: 5 Soal Pilihan Ganda (PG) Standar** (HOTS, kontekstual, opsi A, B, C, D, lengkap dengan kunci jawaban & pembahasan ringkas).
      - **No 6 s.d 10: 5 Soal Pilihan Ganda Kompleks** (Analisis situasi, mengharuskan memilih lebih dari 1 pilihan jawaban benar, lengkap dengan kunci jawaban & pembahasan).
      - **No 11 s.d 20: 10 Soal Isian Singkat** (Kalimat rumpang menguji konsep esensial, lengkap dengan kunci jawaban).
      - **No 21 s.d 25: 5 Soal Uraian / Essay** (Pertanyaan penalaran tinggi/pemecahan masalah terapan, lengkap dengan kunci jawaban dan petunjuk skor rubriknya).
      
      ### 4. Materi dan Bahan Ajar
      Sajikan rangkuman materi esensial secara sangat kompeten, tebal, mendalam (panjang minimal 6-8 paragraf mengalir ilmiah), mengulas definisi, keterkaitan kontekstual materi "${topic}", serta ilustrasi/studi kasus nyata agar murid Sekolah Dasar mudah memahami intinya.
      
      ### 5. Media Pembelajaran
      Jelaskan cara penggunaan media pembelajaran multimedia PPT/kartu/alat peraga secara runtut di kelas untuk menolong guru mengajar.
      
      ### 6. Program Remedial
      Sediakan panduan bimbingan konsep ulang, tutor sebaya, dan latihan terencana bagi siswa yang belum mencapai KKTP (~75).
      
      ### 7. Program Pengayaan
      Rancang kegiatan analisis problem solving tingkat lanjut (HOTS) atau peninjauan studi kasus baru untuk siswa kelompok Mahir.
      
      ### 8. Lembar Pengesahan Resmi
      Sajikan model otentikasi formal di bagian terbawah dokumen untuk melegalkan modul ajar:
      
      | Mengetahui, | ${details?.kotaSekolah || "[Isi Kota Sekolah]"}, [Tanggal Penyusunan] |
      | :--- | :--- |
      | **Kepala Sekolah ${details?.namaLembaga || "Sekolah Dasar"}** | **Guru Kelas / Penyusun RPM** |
      | | |
      | | |
      | *(Tanda Tangan & Stempel)* | *(Tanda Tangan Guru)* |
      | | |
      | __________________________________ | __________________________________ |
      | **${details?.namaKepalaSekolah || "[Nama Kepala Sekolah]"}** | **${details?.namaPenyusun || "Nama Guru"}** |
      | NIP: ${details?.nipKepalaSekolah || "[NIP Kepala Sekolah]"} | NIP: ${details?.nip || "[NIP Guru]"} |

      Aturan Keluaran Khusus:
      Sajikan modul ajar di atas secara super detail, teratur, dan fungsional. Pastikan tidak ada placeholder yang dibiarkan kosong, melainkan diisi dengan konten konkret yang relevan dengan topik "${topic}". Selamat bertugas!`;
      break;
    case "materi-literasi":
      prompt = `${baseContext}
      Tugas: Buat materi pembelajaran, bahan bacaan literasi siswa, dan bahan presentasi.
      
      Format Output Wajib:
      - Gunakan TABEL untuk menyajikan "Peta Konsep" atau "Ringkasan Materi".
      - Gunakan format kartu visual melalui pembatas horizontal (\`---\`).
      - Minimal 3 paragraf narasi untuk literasi.
      - TABEL Bahan Presentasi (Slide No, Judul Slide, Konten Utama, Visual Suggestion).
      
      Ketentuan Khusus:
      - Materi harus rinci menggunakan bahasa yang mudah dimengerti anak SD.
      - Sertakan ide diskusi kelompok dalam format TABEL.`;
      break;
    case "asesmen":
      prompt = `${baseContext}
      Tugas: Rancang soal asesmen lengkap dengan kunci jawaban dan rubrik penilaian.
      
      Format Output Wajib:
      - TABEL Kisi-kisi Soal (No, Capaian Pembelajaran, Materi, Indikator Soal, Level Kognitif, No Soal).
      - TABEL Butir Soal (No, Jenis Soal, Pertanyaan, Opsi/Jawaban, Level).
      - TABEL Kunci Jawaban & Pembahasan.
      - TABEL Rubrik Penilaian (Kriteria, Skor 1-4, Deskripsi).
      
      Ketentuan Khusus:
      - Variasi soal: Pilihan Ganda (5), Isian (5), Uraian/AKM (3).
      - Variasi kognitif C1-C6.`;
      break;
    case "ice-breaking":
      prompt = `${baseContext}
      Tugas: Berikan ide aktivitas kelas atau ice breaking yang relevan dengan topik.
      
      Format Output Wajib:
      - TABEL Ide Aktivitas (Nama Aktivitas, Tujuan, Alat/Bahan, Langkah-langkah, Mengapa Relevan?).
      - Berikan minimal 3 pilihan.`;
      break;
    case "asesmen-ide":
      prompt = `${baseContext}
      Tugas: Berikan ide asesmen pembelajaran yang komprehensif.
      
      Format Output Wajib:
      - TABEL Rencana Asesmen (Jenis Asesmen, Teknik, Instrumen, Contoh Pertanyaan/Aktivitas).
      
      Komponen:
      1. Asesmen Diagnostik (Awal).
      2. Asesmen Formatif (Proses).
      3. Asesmen Sumatif (Akhir).`;
      break;
  }

  const contentParts: any[] = [];
  if (type === "modul-ajar" && details?.uploadedFile) {
    contentParts.push({ text: prompt });
    contentParts.push({
      inlineData: {
        mimeType: details.uploadedFile.mimeType,
        data: details.uploadedFile.data,
      }
    });
    contentParts.push({
      text: "Instruksi Khusus untuk Berkas Terlampir: Di atas adalah file materi tambahan/foto ringkasan yang diunggah oleh guru. Silakan baca dan analisis isinya, lalu gunakan materi tersebut sebagai bahan rujukan utama untuk menyusun Rangkuman/Materi Inti Pembelajaran serta Kegiatan Pembelajaran di dalam Modul Ajar."
    });
  } else {
    contentParts.push({ text: prompt });
  }

  try {
    const response = await callGeminiWithRetry(ai, "gemini-3.5-flash", contentParts);
    return response.text || "Gagal menghasilkan materi. Silakan coba lagi.";
  } catch (error: any) {
    console.error("Gemini Error:", error);
    return `Gagal menghasilkan modul pembelajaran setelah beberapa kali percobaan otomatis karena kepadatan lalu lintas server OpenAI/Gemini saat ini. Silakan klik tombol "Buat Materi" sekali lagi untuk mencoba ulang kembali.\n\nDetail Kesalahan: ${error?.message || error}`;
  }
};
