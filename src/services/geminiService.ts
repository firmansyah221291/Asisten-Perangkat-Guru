import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

export type MaterialType = "modul-ajar" | "materi-literasi" | "asesmen" | "ice-breaking" | "asesmen-ide";

interface GenerateParams {
  type: MaterialType;
  subject: string;
  grade: string;
  topic: string;
  learningObjective: string;
  apiKey?: string;
}

export const generateTeachingMaterial = async (params: GenerateParams): Promise<string> => {
  const { type, subject, grade, topic, learningObjective, apiKey } = params;

  // Helper to check if a key is a placeholder
  const isPlaceholder = (key: string) => !key || key.includes("MY_GEMINI_API_KEY") || key.length < 10;

  const systemApiKey = process.env.GEMINI_API_KEY || "";
  const currentApiKey = (apiKey && !isPlaceholder(apiKey)) ? apiKey.trim() : systemApiKey;

  if (isPlaceholder(currentApiKey)) {
    return "Kesalahan: API Key tidak valid atau belum dikonfigurasi. Silakan masukkan API Key yang valid di menu Pengaturan API (ikon roda gigi).";
  }

  const ai = new GoogleGenAI({ apiKey: currentApiKey });

  let prompt = "";

  const baseContext = `Anda adalah "Asisten Pengajar Kreatif", seorang ahli pedagogi dan pengembang kurikulum digital yang membantu guru menciptakan materi pembelajaran berkualitas tinggi untuk jenjang Sekolah Dasar (SD) di Indonesia.
  
  Prinsip Kerja:
  - Gunakan bahasa Indonesia yang formal, edukatif, ramah, namun tetap profesional.
  - Sesuaikan tingkat kesulitan materi dengan jenjang kelas: ${grade}.
  - Fokus pada efisiensi waktu guru dan keterlibatan aktif siswa dalam belajar.
  - Gunakan Markdown (Bold, Bullet points, Tabel) agar rapi dan mudah disalin ke dokumen (Word/Google Docs).
  - Selalu sertakan "Tujuan Pembelajaran" di awal setiap pembuatan materi.
  
  Detail Input:
  - Mata Pelajaran: ${subject}
  - Kelas: ${grade}
  - Topik/Bab: ${topic}
  - Tujuan Pembelajaran: ${learningObjective}
  `;

  switch (type) {
    case "modul-ajar":
      prompt = `${baseContext}
      Tugas: Susun Modul Ajar/RPP yang selaras dengan Kurikulum Merdeka dengan Pendekatan Pembelajaran Mendalam (Deep Learning).
      Komponen Modul:
      1. Informasi Umum (Identitas, Kompetensi Awal, Profil Pelajar Pancasila, Sarana Prasarana, Target Peserta Didik).
      2. Komponen Inti (Tujuan Pembelajaran, Pemahaman Bermakna, Pertanyaan Pemantik, Persiapan Pembelajaran).
      3. Kegiatan Pembelajaran (Pendahuluan, Inti, Penutup) dengan durasi waktu.
      4. Refleksi Guru dan Siswa.
      5. Lampiran (Lembar Kerja Peserta Didik, Bahan Bacaan Guru & Siswa, Glosarium, Daftar Pustaka).`;
      break;
    case "materi-literasi":
      prompt = `${baseContext}
      Tugas: Buat materi pembelajaran, bahan bacaan literasi siswa, dan bahan presentasi yang mudah dipahami.
      Ketentuan Khusus:
      - Materi pembelajaran dibuat secara rinci menyesuaikan lingkungan belajar siswa (saintifikasi).
      - Minimal 3 paragraf per tujuan pembelajaran.
      - Buatkan poin-poin bahan presentasi yang menarik.
      - Sertakan ide diskusi kelompok dan unjuk kerja siswa sesuai dengan materi.`;
      break;
    case "asesmen":
      prompt = `${baseContext}
      Tugas: Rancang soal asesmen lengkap dengan kunci jawaban dan rubrik penilaian.
      Ketentuan Khusus:
      - Variasi soal: Pilihan Ganda (5 soal), Isian Singkat (5 soal), dan Uraian/AKM (3 soal).
      - Pastikan ada variasi tingkat kognitif C1-C6 (LOTS hingga HOTS).
      - Sertakan Kunci Jawaban yang jelas.
      - Buat Tabel Rubrik Penilaian yang mendetail (Kriteria, Skor, Deskripsi).`;
      break;
    case "ice-breaking":
      prompt = `${baseContext}
      Tugas: Berikan ide aktivitas kelas atau ice breaking yang relevan dengan topik bahasan.
      Ketentuan Khusus:
      - Berikan minimal 3 pilihan ice breaking/aktivitas.
      - Jelaskan langkah-langkah, alat yang dibutuhkan, dan hubungannya dengan materi.`;
      break;
    case "asesmen-ide":
      prompt = `${baseContext}
      Tugas: Berikan ide asesmen pembelajaran yang komprehensif.
      Komponen:
      1. Asesmen Diagnostik (Awal): Cara mengetahui kesiapan siswa sebelum belajar topik ini.
      2. Asesmen Formatif (Selama Proses): Cara memantau perkembangan siswa saat pembelajaran berlangsung.
      3. Asesmen Sumatif (Akhir): Cara mengukur pencapaian tujuan pembelajaran di akhir topik.`;
      break;
  }

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: prompt,
    });
    return response.text || "Gagal menghasilkan materi. Silakan coba lagi.";
  } catch (error: any) {
    console.error("Gemini Error:", error);
    
    if (error?.message?.includes("API_KEY_INVALID") || error?.message?.includes("invalid API key")) {
      return "Kesalahan: API Key tidak valid. Silakan periksa kembali API Key Anda di menu Pengaturan API.";
    }
    
    if (error?.message?.includes("quota") || error?.message?.includes("429")) {
      return "Kesalahan: Kuota API telah habis atau terlalu banyak permintaan. Silakan coba lagi nanti.";
    }

    return `Terjadi kesalahan saat menghubungi AI: ${error?.message || "Kesalahan tidak diketahui"}. Pastikan koneksi internet stabil dan API Key sudah benar.`;
  }
};
