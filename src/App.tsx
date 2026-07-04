/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { 
  BookOpen, 
  FileText, 
  FileSpreadsheet,
  ClipboardCheck, 
  Sparkles, 
  ChevronRight, 
  Download, 
  Copy, 
  Loader2, 
  GraduationCap,
  Menu,
  X,
  Lightbulb,
  Settings,
  Save,
  Key,
  User,
  MapPin,
  Mail,
  Phone,
  Quote,
  Home,
  Zap,
  Info,
  Layers,
  Presentation,
  ExternalLink,
  Globe,
  Printer,
  History,
  Trash2,
  Eye,
  RefreshCcw,
  Search,
  FileCode
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { generateTeachingMaterial, generateKDSuggestions, MaterialType, ModulAjarDetails } from './services/geminiService';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface HistoryItem {
  id: string;
  timestamp: string;
  type: MaterialType;
  subject: string;
  grade: string;
  topic: string;
  learningObjective: string;
  result: string;
  inputs?: {
    namaPenyusun: string;
    nip: string;
    namaLembaga: string;
    semester: string;
    kotaSekolah: string;
    namaKepalaSekolah: string;
    nipKepalaSekolah: string;
    tahunPenyusunan: string;
    alokasiWaktu: string;
    fase: string;
    cpOption: "none" | "manual";
    cpText: string;
    materiTambahanOption: "manual" | "upload";
    materiTambahanText: string;
    mediaSumber: string;
    selectedDimensi: string[];
    selectedPedagogy: string;
    modelPembelajaran: string;
    gayaBelajarVisual: boolean;
    gayaBelajarAuditory: boolean;
    gayaBelajarKinestetik: boolean;
    kemampuanMahir: string;
    kemampuanCakap: string;
    kemampuanBimbingan: string;
    kebutuhanKhusus: string[];
    catatanKhusus: string;
  }
}

const SUBJECTS = [
  "Bahasa Indonesia",
  "Matematika",
  "IPAS (IPA & IPS)",
  "Pendidikan Pancasila",
  "Seni Budaya",
  "PJOK",
  "Bahasa Inggris",
  "Pendidikan Agama"
];

const GRADES = ["Kelas 1", "Kelas 2", "Kelas 3", "Kelas 4", "Kelas 5", "Kelas 6"];
const FASES = ["Fase A", "Fase B", "Fase C", "Fase D", "Fase E", "Fase F"];
const DIMENSI_DEEP_LEARNING = [
  "Keimanan dan Ketakwaan terhadap Tuhan YME",
  "Kewargaan",
  "Penalaran Kritis",
  "Kreativitas",
  "Kolaborasi",
  "Kemandirian",
  "Kesehatan",
  "Komunikasi"
];
const PRAKTIK_PEDAGOGIS = [
  "Diskusi dan Presentasi",
  "Eksperimen dan Eksplorasi",
  "Project-Based Learning (PjBL)",
  "Discovery Learning",
  "Problem-Based Learning (PBL)",
  "Ceramah Interaktif"
];

const MODEL_PEMBELAJARAN_OPTIONS = [
  "Problem-Based Learning (PBL)",
  "Project-Based Learning (PjBL)",
  "Discovery Learning",
  "Inquiry Learning",
  "Cooperative Learning",
  "Contextual Teaching and Learning (CTL)",
  "Pembelajaran Langsung (Direct Instruction)",
  "Game-Based Learning",
  "Flipped Classroom"
];

const KEBUTUHAN_KHUSUS_OPTIONS = [
  "Slow Learner (Lambat Belajar)",
  "Disabilitas Fisik",
  "Hambatan Penglihatan",
  "Hambatan Pendengaran",
  "Hambatan Intelektual",
  "ADHD / GPPH",
  "Autisme",
  "Kesulitan Belajar Spesifik (Disleksia/Disgrafia/Diskalkulia)"
];

export default function App() {
  const [selectedType, setSelectedType] = useState<MaterialType | "history">("dashboard");
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [grade, setGrade] = useState(GRADES[0]);
  const [topic, setTopic] = useState("");
  const [learningObjective, setLearningObjective] = useState("");
  
  // History states
  const [historyList, setHistoryList] = useState<HistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem("asisten_pengajar_history");
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error(e);
      return [];
    }
  });
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<HistoryItem | null>(null);
  const [historySearchTerm, setHistorySearchTerm] = useState("");
  const [historyFilterSubject, setHistoryFilterSubject] = useState("");
  const [historyFilterType, setHistoryFilterType] = useState("");
  
  // Detailed Modul Ajar State
  const [namaPenyusun, setNamaPenyusun] = useState("");
  const [nip, setNip] = useState("");
  const [namaLembaga, setNamaLembaga] = useState("");
  const [semester, setSemester] = useState("Semester Ganjil");
  const [kotaSekolah, setKotaSekolah] = useState("");
  const [namaKepalaSekolah, setNamaKepalaSekolah] = useState("");
  const [nipKepalaSekolah, setNipKepalaSekolah] = useState("");
  const [tahunPenyusunan, setTahunPenyusunan] = useState(new Date().toISOString().split('T')[0]);
  const [alokasiWaktu, setAlokasiWaktu] = useState("2 x 35 Menit");
  const [fase, setFase] = useState(FASES[0]);
  const [cpOption, setCpOption] = useState<"none" | "manual">("manual");
  const [cpText, setCpText] = useState("");
  const [materiTambahanOption, setMateriTambahanOption] = useState<"manual" | "upload">("manual");
  const [materiTambahanText, setMateriTambahanText] = useState("");
  const [uploadedFile, setUploadedFile] = useState<{ name: string; size: number; mimeType: string; data: string } | null>(null);
  const [mediaSumber, setMediaSumber] = useState("");
  const [selectedDimensi, setSelectedDimensi] = useState<string[]>([]);
  const [selectedPedagogy, setSelectedPedagogy] = useState(PRAKTIK_PEDAGOGIS[0]);

  // Submenu Input States: Model Pembelajaran, Karakteristik Siswa, Catatan Khusus
  const [modelPembelajaran, setModelPembelajaran] = useState(MODEL_PEMBELAJARAN_OPTIONS[0]);
  const [gayaBelajarVisual, setGayaBelajarVisual] = useState(true);
  const [gayaBelajarAuditory, setGayaBelajarAuditory] = useState(true);
  const [gayaBelajarKinestetik, setGayaBelajarKinestetik] = useState(true);
  
  // Komposisi Kemampuan
  const [kemampuanMahir, setKemampuanMahir] = useState("30");
  const [kemampuanCakap, setKemampuanCakap] = useState("50");
  const [kemampuanBimbingan, setKemampuanBimbingan] = useState("20");

  // Kebutuhan Khusus
  const [kebutuhanKhusus, setKebutuhanKhusus] = useState<string[]>([]);
  
  // Catatan Khusus Keadaan Kelas
  const [catatanKhusus, setCatatanKhusus] = useState("");

  // Auto-sync phase when grade/kelas is changed to assist teacher, still allowing manual override
  React.useEffect(() => {
    if (grade === "Kelas 1" || grade === "Kelas 2") {
      setFase("Fase A");
    } else if (grade === "Kelas 3" || grade === "Kelas 4") {
      setFase("Fase B");
    } else if (grade === "Kelas 5" || grade === "Kelas 6") {
      setFase("Fase C");
    }
  }, [grade]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isPdfGenerating, setIsPdfGenerating] = useState(false);
  const [result, setResult] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [userApiKey, setUserApiKey] = useState(() => localStorage.getItem('gemini_api_key') || "");
  const [tempApiKey, setTempApiKey] = useState(userApiKey);

  const resultRef = useRef<HTMLDivElement>(null);

  const handleSaveSettings = () => {
    localStorage.setItem('gemini_api_key', tempApiKey);
    setUserApiKey(tempApiKey);
    setIsSettingsOpen(false);
    alert("Pengaturan API berhasil disimpan!");
  };

  const handleGenerate = async () => {
    if (selectedType === "info-pengembang" || selectedType === "dashboard" || selectedType === "history") return;
    
    if (!topic || !learningObjective) {
      alert("Harap isi Topik dan Tujuan Pembelajaran.");
      return;
    }

    setIsGenerating(true);
    setResult("");
    
    const details: ModulAjarDetails | undefined = selectedType === "modul-ajar" ? {
      namaPenyusun,
      nip,
      namaLembaga,
      semester,
      kotaSekolah,
      namaKepalaSekolah,
      nipKepalaSekolah,
      tahunPenyusunan,
      alokasiWaktu,
      fase,
      cp: cpOption === "none" ? "Tanpa CP" : cpText,
      mediaSumber,
      dimensiPancasila: selectedDimensi,
      praktikPedagogis: selectedPedagogy,
      materiTambahan: materiTambahanOption === "manual" ? materiTambahanText : "",
      uploadedFile: materiTambahanOption === "upload" && uploadedFile ? {
        mimeType: uploadedFile.mimeType,
        data: uploadedFile.data,
        name: uploadedFile.name
      } : undefined,
      modelPembelajaran,
      gayaBelajar: [
        ...(gayaBelajarVisual ? ["Visual"] : []),
        ...(gayaBelajarAuditory ? ["Auditory"] : []),
        ...(gayaBelajarKinestetik ? ["Kinestetik"] : [])
      ],
      komposisiSiswa: {
        mahir: kemampuanMahir,
        cakap: kemampuanCakap,
        bimbingan: kemampuanBimbingan
      },
      kebutuhanKhusus,
      catatanKhusus
    } : undefined;

    const output = await generateTeachingMaterial({
      type: selectedType,
      subject,
      grade,
      topic,
      learningObjective,
      apiKey: userApiKey,
      details
    });

    setResult(output);
    setIsGenerating(false);

    if (output && !output.startsWith("Error:") && !output.includes("Gagal membuat")) {
      const newItem: HistoryItem = {
        id: `hist-${Date.now()}`,
        timestamp: new Date().toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }),
        type: selectedType as MaterialType,
        subject,
        grade,
        topic,
        learningObjective,
        result: output,
        inputs: {
          namaPenyusun,
          nip,
          namaLembaga,
          semester,
          kotaSekolah,
          namaKepalaSekolah,
          nipKepalaSekolah,
          tahunPenyusunan,
          alokasiWaktu,
          fase,
          cpOption,
          cpText,
          materiTambahanOption,
          materiTambahanText,
          mediaSumber,
          selectedDimensi,
          selectedPedagogy,
          modelPembelajaran,
          gayaBelajarVisual,
          gayaBelajarAuditory,
          gayaBelajarKinestetik,
          kemampuanMahir,
          kemampuanCakap,
          kemampuanBimbingan,
          kebutuhanKhusus,
          catatanKhusus
        }
      };
      setHistoryList(prev => {
        const updated = [newItem, ...prev];
        localStorage.setItem("asisten_pengajar_history", JSON.stringify(updated));
        return updated;
      });
    }

    // Scroll to result
    setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) { // 8MB limit
      alert("Ukuran berkas terlalu besar. Batas maksimal adalah 8MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      const commaIndex = base64String.indexOf(",");
      const rawBase64 = commaIndex !== -1 ? base64String.substring(commaIndex + 1) : base64String;

      setUploadedFile({
        name: file.name,
        size: file.size,
        mimeType: file.type,
        data: rawBase64
      });
    };
    reader.readAsDataURL(file);
  };

  const restoreHistoryItemInputs = (item: HistoryItem) => {
    setSelectedType(item.type);
    setSubject(item.subject);
    setGrade(item.grade);
    setTopic(item.topic);
    setLearningObjective(item.learningObjective);
    setResult(item.result); // load result into view
    
    // Close active focus viewer if we restore settings
    setSelectedHistoryItem(null);

    if (item.inputs) {
      setNamaPenyusun(item.inputs.namaPenyusun || "");
      setNip(item.inputs.nip || "");
      setNamaLembaga(item.inputs.namaLembaga || "");
      setSemester(item.inputs.semester || "Semester Ganjil");
      setKotaSekolah(item.inputs.kotaSekolah || "");
      setNamaKepalaSekolah(item.inputs.namaKepalaSekolah || "");
      setNipKepalaSekolah(item.inputs.nipKepalaSekolah || "");
      setTahunPenyusunan(item.inputs.tahunPenyusunan || new Date().toISOString().split('T')[0]);
      setAlokasiWaktu(item.inputs.alokasiWaktu || "2 x 35 Menit");
      setFase(item.inputs.fase || FASES[0]);
      setCpOption(item.inputs.cpOption || "manual");
      setCpText(item.inputs.cpText || "");
      setMateriTambahanOption(item.inputs.materiTambahanOption || "manual");
      setMateriTambahanText(item.inputs.materiTambahanText || "");
      setMediaSumber(item.inputs.mediaSumber || "");
      setSelectedDimensi(item.inputs.selectedDimensi || []);
      setSelectedPedagogy(item.inputs.selectedPedagogy || PRAKTIK_PEDAGOGIS[0]);
      setModelPembelajaran(item.inputs.modelPembelajaran || MODEL_PEMBELAJARAN_OPTIONS[0]);
      setGayaBelajarVisual(item.inputs.gayaBelajarVisual !== false);
      setGayaBelajarAuditory(item.inputs.gayaBelajarAuditory !== false);
      setGayaBelajarKinestetik(item.inputs.gayaBelajarKinestetik !== false);
      setKemampuanMahir(item.inputs.kemampuanMahir || "30");
      setKemampuanCakap(item.inputs.kemampuanCakap || "50");
      setKemampuanBimbingan(item.inputs.kemampuanBimbingan || "20");
      setKebutuhanKhusus(item.inputs.kebutuhanKhusus || []);
      setCatatanKhusus(item.inputs.catatanKhusus || "");
    }
    
    alert(`Konfigurasi formulir berhasil dipulihkan untuk tipe "${item.type === "modul-ajar" ? "Modul Ajar" : item.type}" topik "${item.topic}". Bapak/Ibu dapat mengedit dan menggunakannya kembali di tab penyusunan!`);
  };

  const toggleDimensi = (dimensi: string) => {
    setSelectedDimensi(prev => 
      prev.includes(dimensi) ? prev.filter(d => d !== dimensi) : [...prev, dimensi]
    );
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(result);
    alert("Berhasil disalin ke papan klip!");
  };

  const downloadWord = (customElementId?: string, customTopic?: string, customType?: string) => {
    const elementId = customElementId || 'printable-result';
    const activeTopic = customTopic !== undefined ? customTopic : topic;
    const activeType = customType !== undefined ? customType : selectedType;

    const printableEl = document.getElementById(elementId);
    let htmlContent = "";
    if (printableEl) {
      htmlContent = printableEl.innerHTML;
    } else {
      // Fallback if element not found: convert simple string-based results
      htmlContent = `<p>${result.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>')}</p>`;
    }

    // Safely sanitize filename from characters like "/" or backslashes
    const sanitizedTopic = activeTopic.replace(/[/\\?%*:|"<>\s]+/g, '-').toLowerCase();
    const fileName = `${activeType}-${sanitizedTopic}.doc`;
    
    // Convert/stylize elements to preserve professional structure inside MS Word matching preview
    let processedHtml = htmlContent;

    // Apply inline replacements to match preview design with fallback support
    let h2Count = 0;
    processedHtml = processedHtml
      .replace(/<table[^>]*>/gi, '<table style="width:100%; border-collapse:collapse; margin:16pt 0; border:1px solid #cbd5e1; font-family:\'Arial\',sans-serif;" border="1" cellpadding="10" cellspacing="0">')
      .replace(/<th[^>]*>/gi, '<th style="background-color: #059669; color: #ffffff; font-weight: bold; border: 1px solid #cbd5e1; font-size: 10pt; text-align: left; padding: 10px 14px;" bgcolor="#059669">')
      .replace(/<td[^>]*>/gi, '<td style="border-bottom: 1px solid #cbd5e1; border-left: 1px solid #cbd5e1; border-right: 1px solid #cbd5e1; color: #334155; font-size: 10pt; vertical-align: top; background-color: #ffffff; padding: 12px 14px;">')
      .replace(/<blockquote[^>]*>/gi, '<blockquote style="border-left: 4px solid #10b981; background-color: #f0fdf4; margin: 16px 0; padding: 12px 16px; font-style: italic; color: #475569; border-radius: 0 12px 12px 0;">')
      .replace(/<hr[^>]*>/gi, '<hr style="border: none; border-top: 1px dashed #cbd5e1; margin: 24pt 0;" />')
      .replace(/<ul[^>]*>/gi, '<ul style="margin-top: 0; margin-bottom: 12pt; padding-left: 20px; list-style-type: disc;">')
      .replace(/<ol[^>]*>/gi, '<ol style="margin-top: 0; margin-bottom: 12pt; padding-left: 20px; list-style-type: decimal;">')
      .replace(/<li[^>]*>/gi, '<li style="font-size: 10.5pt; margin-bottom: 4px; color: #334155; line-height: 1.6;">')
      .replace(/<p[^>]*>/gi, '<p style="margin-top: 0; margin-bottom: 12pt; font-size: 10.5pt; color: #334155; line-height: 1.6;">')
      .replace(/<strong[^>]*>/gi, '<strong style="font-weight: bold; color: #022c22;">')
      .replace(/<h1[^>]*>/gi, '<h1 style="color: #064e3b; font-size: 20pt; font-weight: bold; text-align: left; border-bottom: 2px solid #ecfdf5; padding-bottom: 8pt; margin-top: 0; margin-bottom: 16pt;">')
      .replace(/<h2[^>]*>/gi, () => {
        h2Count++;
        // Use standard MS Word page break for robust document paging
        const pageBreakPrefix = h2Count > 1 ? '<br style="page-break-before:always; clear:both; mso-break-type:section-break;" />' : '';
        return `${pageBreakPrefix}<h2 style="color: #065f46; font-size: 14pt; font-weight: bold; background-color: #ecfdf5; padding: 8pt 12pt; border-left: 4pt solid #10b981; border-radius: 8px; margin-top: 24pt; margin-bottom: 12pt;">`;
      })
      .replace(/<h3[^>]*>/gi, '<h3 style="color: #047857; font-size: 11.5pt; font-weight: bold; text-decoration: underline; text-underline-offset: 4px; text-decoration-color: #a7f3d0; margin-top: 18pt; margin-bottom: 8pt;">')
      .replace(/<h4[^>]*>/gi, '<h4 style="color: #065f46; font-size: 10pt; font-weight: bold; margin-top: 12pt; margin-bottom: 4pt;">');

    // Strip out interactive buttons or print/action UI elements and inline svgs that might reside in DOM
    processedHtml = processedHtml
      .replace(/<button[^>]*>([\s\S]*?)<\/button>/gi, '')
      .replace(/<svg[^>]*>([\s\S]*?)<\/svg>/gi, '');

    const preHtml = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>${activeTopic ? `Modul Ajar - ${activeTopic}` : 'Modul Ajar'}</title>
        <!--[if gte mso 9]>
        <xml>
          <w:WordDocument>
            <w:View>Print</w:View>
            <w:Zoom>100</w:Zoom>
            <w:DoNotOptimizeForBrowser/>
          </w:WordDocument>
        </xml>
        <![endif]-->
        <style>
          @page Section1 {
            size: 21cm 29.7cm;
            margin: 2cm 1cm 1cm 2cm; /* Top 2cm, Right 1cm, Bottom 1cm, Left 2cm */
          }
          div.Section1 {
            page: Section1;
          }
          body { 
            font-family: 'Arial', 'Helvetica', sans-serif; 
            line-height: 1.6; 
            color: #334155; 
          }
          h1 {
            color: #064e3b;
            font-size: 20pt;
            font-weight: bold;
            text-align: left;
            border-bottom: 2pt solid #ecfdf5;
            padding-bottom: 8pt;
            margin-top: 0;
            margin-bottom: 16pt;
          }
          h2 {
            color: #065f46;
            font-size: 14pt;
            font-weight: bold;
            background-color: #ecfdf5;
            padding: 8pt 12pt;
            border-left: 4pt solid #10b981;
            margin-top: 24pt;
            margin-bottom: 12pt;
          }
          h3 {
            color: #047857;
            font-size: 11.5pt;
            font-weight: bold;
            text-decoration: underline;
            text-underline-offset: 4px;
            text-decoration-color: #a7f3d0;
            margin-top: 18pt;
            margin-bottom: 8pt;
          }
          p, li {
            font-size: 10.5pt;
            color: #334155;
            line-height: 1.6;
          }
          strong {
            font-weight: bold;
            color: #022c22;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin: 16pt 0;
            border: 1px solid #cbd5e1;
          }
          th, td {
            border: 1px solid #cbd5e1;
            padding: 8pt 12pt;
            text-align: left;
            vertical-align: top;
            font-size: 10pt;
          }
          th {
            background-color: #059669;
            color: #ffffff;
            font-weight: bold;
          }
          tr:nth-child(even) {
            background-color: #f4fdf8;
          }
          blockquote {
            border-left: 4px solid #10b981;
            background-color: #f0fdf4;
            margin: 12pt 0;
            padding: 10pt 16pt;
            font-style: italic;
            color: #475569;
          }
          ul, ol {
            margin-top: 0;
            margin-bottom: 12pt;
            padding-left: 18pt;
          }
          li {
            margin-bottom: 4pt;
          }
        </style>
      </head>
      <body>
        <div class="Section1">
    `;
    const postHtml = "</div></body></html>";

    const html = preHtml + processedHtml + postHtml;
    const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const downloadExcel = (customContent?: string, customTopic?: string, customType?: string) => {
    const activeContent = customContent !== undefined ? customContent : result;
    const activeTopic = customTopic !== undefined ? customTopic : topic;
    const activeType = customType !== undefined ? customType : selectedType;

    const sanitizedTopic = activeTopic.replace(/[/\\?%*:|"<>\s]+/g, '-').toLowerCase();
    const fileName = `${activeType}-${sanitizedTopic}.xls`;

    // Process markdown string to beautiful styled Excel HTML tables
    const lines = activeContent.split('\n');
    let excelTablesHtml = '';

    let inTable = false;
    let tableRows: string[][] = [];
    let inList = false;

    const cleanMarkdownFormatting = (text: string): string => {
      return text
        .replace(/\*\*(.*?)\*\*/g, '<b>$1</b>')
        .replace(/\*(.*?)\*/g, '<i>$1</i>')
        .replace(/__(.*?)__/g, '<b>$1</b>')
        .replace(/_(.*?)_/g, '<i>$1</i>')
        .replace(/`(.*?)`/g, '<code style="font-family:Courier New,monospace;background-color:#f1f5f9;padding:2px 4px;border-radius:4px;">$1</code>');
    };

    const renderCurrentTable = (rows: string[][]) => {
      if (rows.length === 0) return "";
      let tHtml = '<table style="border-collapse:collapse; margin-bottom:12pt; width:100%;">';
      // Determine max columns
      const maxCols = Math.max(...rows.map(r => r.length));
      
      rows.forEach((row, rIdx) => {
        // Is separator row? (e.g. --- | ---)
        const isSeparator = row.every(cell => /^[\s-.:|]*$/.test(cell));
        if (isSeparator) return;

        tHtml += '<tr>';
        row.forEach((cell, cIdx) => {
          const cleanCell = cleanMarkdownFormatting(cell);
          if (rIdx === 0) {
            tHtml += `<th style="background-color: #059669; color: #ffffff; font-weight: bold; font-family: \'Segoe UI\', Arial, sans-serif; font-size: 11pt; border: 1px solid #cbd5e1; padding: 8px; text-align: left;" bgcolor="#059669">${cleanCell}</th>`;
          } else {
            const bg = rIdx % 2 === 0 ? '#f8fafc' : '#ffffff';
            tHtml += `<td style="border: 1px solid #cbd5e1; padding: 8px; font-family: \'Segoe UI\', Arial, sans-serif; font-size: 10pt; vertical-align: top; background-color: ${bg};" bgcolor="${bg}">${cleanCell}</td>`;
          }
        });
        // Pad empty cells if this row has fewer columns
        if (row.length < maxCols) {
          for (let i = row.length; i < maxCols; i++) {
            tHtml += '<td style="border: 1px solid #cbd5e1; padding: 8px;"></td>';
          }
        }
        tHtml += '</tr>';
      });
      tHtml += '</table>';
      return tHtml;
    };

    const closeActiveStructures = () => {
      let closed = "";
      if (inTable) {
        closed += renderCurrentTable(tableRows);
        tableRows = [];
        inTable = false;
      }
      if (inList) {
        closed += "</table>";
        inList = false;
      }
      return closed;
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      if (line === "") {
        excelTablesHtml += closeActiveStructures();
        continue;
      }

      // Check if line is a table row
      if (line.startsWith("|") && line.endsWith("|")) {
        if (inList) {
          excelTablesHtml += closeActiveStructures();
        }
        inTable = true;
        const rowCells = line.split("|").map(c => c.trim()).filter((c, idx, arr) => idx > 0 && idx < arr.length - 1);
        tableRows.push(rowCells);
        continue;
      } else {
        if (inTable) {
          excelTablesHtml += closeActiveStructures();
        }
      }

      // Headings
      if (line.startsWith("# ")) {
        excelTablesHtml += closeActiveStructures();
        const title = cleanMarkdownFormatting(line.substring(2));
        excelTablesHtml += `
          <table style="border-collapse:collapse; margin-bottom:15pt; width:100%;">
            <tr><td colspan="4" style="background-color: #064e3b; color: #ffffff; font-family: \'Segoe UI\', Arial, sans-serif; font-size: 16pt; font-weight: bold; text-align: center; padding: 14px; border: 1px solid #064e3b;" bgcolor="#064e3b">${title}</td></tr>
            <tr><td colspan="4" style="border:none; height:8px;"></td></tr>
          </table>
        `;
      } else if (line.startsWith("## ")) {
        excelTablesHtml += closeActiveStructures();
        const heading = cleanMarkdownFormatting(line.substring(3));
        excelTablesHtml += `
          <table style="border-collapse:collapse; margin-top:14pt; margin-bottom:8pt; width:100%;">
            <tr><td colspan="4" style="background-color: #065f46; color: #ffffff; font-family: \'Segoe UI\', Arial, sans-serif; font-size: 12pt; font-weight: bold; padding: 10px; border: 1px solid #065f46;" bgcolor="#065f46">${heading}</td></tr>
          </table>
        `;
      } else if (line.startsWith("### ")) {
        excelTablesHtml += closeActiveStructures();
        const heading = cleanMarkdownFormatting(line.substring(4));
        excelTablesHtml += `
          <table style="border-collapse:collapse; margin-top:10pt; margin-bottom:6pt; width:100%;">
            <tr><td colspan="4" style="background-color: #ecfdf5; color: #047857; font-family: \'Segoe UI\', Arial, sans-serif; font-size: 11pt; font-weight: bold; padding: 8px; border-left: 5px solid #10b981; border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; border-right: 1px solid #cbd5e1;" bgcolor="#ecfdf5">${heading}</td></tr>
          </table>
        `;
      } else if (line.startsWith("#### ")) {
        excelTablesHtml += closeActiveStructures();
        const heading = cleanMarkdownFormatting(line.substring(5));
        excelTablesHtml += `
          <table style="border-collapse:collapse; margin-bottom:4pt; width:100%;">
            <tr><td colspan="4" style="background-color: #f8fafc; color: #0f172a; font-family: \'Segoe UI\', Arial, sans-serif; font-size: 10pt; font-weight: bold; padding: 6px; border: 1px solid #cbd5e1;" bgcolor="#f8fafc">${heading}</td></tr>
          </table>
        `;
      } 
      // Lists
      else if (line.startsWith("- ") || line.startsWith("* ") || /^\d+\.\s/.test(line)) {
        if (!inList) {
          excelTablesHtml += closeActiveStructures();
          excelTablesHtml += '<table style="border-collapse:collapse; border: none; margin-bottom: 6pt; width:100%;">';
          inList = true;
        }
        
        let marker = "•";
        let text = line;
        if (line.startsWith("- ")) {
          text = line.substring(2);
        } else if (line.startsWith("* ")) {
          text = line.substring(2);
        } else {
          const match = line.match(/^(\d+\.)\s(.*)/);
          if (match) {
            marker = match[1];
            text = match[2];
          }
        }

        excelTablesHtml += `
          <tr>
            <td style="border: none; padding: 4px; width: 35px; text-align: center; font-family: \'Segoe UI\', Arial, sans-serif; font-size: 10pt; font-weight: bold; color: #10b981; vertical-align: top;">${marker}</td>
            <td colspan="3" style="border: none; padding: 4px; font-family: \'Segoe UI\', Arial, sans-serif; font-size: 10.5pt; color: #334155; vertical-align: top; text-align: left;">${cleanMarkdownFormatting(text)}</td>
          </tr>
        `;
      }
      // Blockquotes
      else if (line.startsWith(">")) {
        excelTablesHtml += closeActiveStructures();
        const quoteText = cleanMarkdownFormatting(line.substring(1).trim());
        excelTablesHtml += `
          <table style="border-collapse:collapse; margin-bottom:8pt; width:100%;">
            <tr>
              <td style="border-left: 4px solid #10b981; border-top: none; border-bottom: none; border-right: none; background-color: #f0fdf4; padding: 10px; font-family: \'Segoe UI\', Arial, sans-serif; font-size: 10pt; font-style: italic; color: #475569;" bgcolor="#f0fdf4">
                ${quoteText}
              </td>
            </tr>
          </table>
        `;
      }
      // Regular paragraphs
      else {
        excelTablesHtml += closeActiveStructures();
        excelTablesHtml += `
          <table style="border-collapse:collapse; border: none; margin-bottom: 6pt; width:100%;">
            <tr><td colspan="4" style="border: none; padding: 4px 0; font-family: \'Segoe UI\', Arial, sans-serif; font-size: 10.5pt; color: #334155; text-align: left;">${cleanMarkdownFormatting(line)}</td></tr>
          </table>
        `;
      }
    }

    excelTablesHtml += closeActiveStructures();

    const fullHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8">
        <!--[if gte mso 9]>
        <xml>
          <x:ExcelWorkbook>
            <x:ExcelWorksheets>
              <x:ExcelWorksheet>
                <x:Name>${activeType === "modul-ajar" ? "Modul Ajar" : "Dokumen"}</x:Name>
                <x:WorksheetOptions>
                  <x:DisplayGridlines/>
                </x:WorksheetOptions>
              </x:ExcelWorksheet>
            </x:ExcelWorksheets>
          </x:ExcelWorkbook>
        </xml>
        <![endif]-->
      </head>
      <body style="margin:20px;">
        ${excelTablesHtml}
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', fullHtml], { type: 'application/vnd.ms-excel' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const loadHtml2Pdf = (): Promise<any> => {
    return new Promise((resolve, reject) => {
      if ((window as any).html2pdf) {
        resolve((window as any).html2pdf);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
      script.crossOrigin = 'anonymous';
      script.onload = () => {
        resolve((window as any).html2pdf);
      };
      script.onerror = (err) => {
        reject(err);
      };
      document.head.appendChild(script);
    });
  };

  const downloadDirectPdf = async (customElementId?: string, customTopic?: string, customType?: string) => {
    const elementId = customElementId || 'printable-result';
    const activeTopic = customTopic !== undefined ? customTopic : topic;
    const activeType = customType !== undefined ? customType : selectedType;

    const sanitizedTopic = activeTopic.replace(/[/\\?%*:|"<>\s]+/g, '-').toLowerCase();
    const fileName = `${activeType}-${sanitizedTopic}.pdf`;

    setIsPdfGenerating(true);
    
    const disabledSheets: any[] = [];
    let tempStyle: HTMLStyleElement | null = null;

    try {
      const html2pdfModule = await loadHtml2Pdf();
      
      const printableEl = document.getElementById(elementId);
      if (!printableEl) {
        throw new Error("Element not found: " + elementId);
      }

      // Create a temporary stylesheet with standard Hex colors for the PDF
      tempStyle = document.createElement('style');
      tempStyle.id = 'html2pdf-temp-styles';
      tempStyle.textContent = `
        .pdf-print-container {
          font-family: 'Inter', system-ui, -apple-system, sans-serif !important;
          color: #1e293b !important;
          background-color: #ffffff !important;
          padding: 24px !important;
          line-height: 1.625 !important;
        }
        .pdf-print-container h1 {
          font-size: 20pt !important;
          color: #064e3b !important;
          border-bottom: 2px solid #ecfdf5 !important;
          padding-bottom: 8px !important;
          margin-top: 0 !important;
          margin-bottom: 14pt !important;
          font-weight: bold !important;
        }
        .pdf-print-container h2 {
          font-size: 15pt !important;
          color: #065f46 !important;
          border-left: 4px solid #10b981 !important;
          padding-left: 12px !important;
          margin-top: 20pt !important;
          margin-bottom: 10pt !important;
          font-weight: bold !important;
          background-color: #f0fdf4 !important;
          padding-top: 6px !important;
          padding-bottom: 6px !important;
          border-radius: 6px !important;
        }
        .pdf-print-container h3 {
          font-size: 12pt !important;
          color: #047857 !important;
          margin-top: 14pt !important;
          margin-bottom: 6pt !important;
          font-weight: bold !important;
        }
        .pdf-print-container p, .pdf-print-container li {
          font-size: 10pt !important;
          color: #334155 !important;
          margin-bottom: 6pt !important;
        }
        .pdf-print-container table {
          width: 100% !important;
          border-collapse: collapse !important;
          margin: 12pt 0 !important;
          border: 1px solid #e2e8f0 !important;
        }
        .pdf-print-container th {
          background-color: #059669 !important;
          color: #ffffff !important;
          font-weight: bold !important;
          font-size: 9.5pt !important;
          border: 1px solid #cbd5e1 !important;
          padding: 8px 10px !important;
          text-align: left !important;
        }
        .pdf-print-container td {
          border: 1px solid #cbd5e1 !important;
          padding: 8px 10px !important;
          font-size: 9pt !important;
          color: #334155 !important;
          vertical-align: top !important;
        }
        .pdf-print-container tr:nth-child(even) td {
          background-color: #f8fafc !important;
        }
        .pdf-print-container ul, .pdf-print-container ol {
          padding-left: 20px !important;
          margin-bottom: 8pt !important;
        }
        .pdf-print-container li {
          margin-bottom: 3pt !important;
        }
        .pdf-print-container blockquote {
          border-left: 4px solid #10b981 !important;
          background-color: #f0fdf4 !important;
          padding: 8px 12px !important;
          margin: 8pt 0 !important;
          font-style: italic !important;
          color: #475569 !important;
        }
        .pdf-print-container code {
          font-family: monospace !important;
          background-color: #f1f5f9 !important;
          padding: 2px 4px !important;
          border-radius: 4px !important;
          font-size: 8.5pt !important;
        }
      `;
      document.head.appendChild(tempStyle);

      // Disable all other active stylesheets temporarily to prevent html2canvas color parsing crash
      const styleElements = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'));
      styleElements.forEach((el: any) => {
        try {
          if (el && el.id !== 'html2pdf-temp-styles' && !el.disabled) {
            el.disabled = true;
            disabledSheets.push(el);
          }
        } catch (e) {
          console.error("Error disabling style sheet", e);
        }
      });

      // Create a temporary clone for printing to customize style inside html2pdf
      const element = printableEl.cloneNode(true) as HTMLElement;
      element.className = 'pdf-print-container';
      element.style.padding = '25px';
      element.style.fontFamily = "'Inter', sans-serif";
      element.style.color = '#334155';
      element.style.backgroundColor = '#ffffff';

      // Hide interactive elements
      const elementsToHide = element.querySelectorAll('.emoji, .badge, button, svg');
      elementsToHide.forEach(el => {
        (el as HTMLElement).style.display = 'none';
      });

      const opt = {
        margin:       [20, 20, 10, 10], // top, left, bottom, right in mm
        filename:     fileName,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true, logging: false },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
      };

      await html2pdfModule().set(opt).from(element).save();
    } catch (error) {
      console.error("PDF Generation failed", error);
      alert("Gagal mengunduh PDF secara langsung. Silakan gunakan opsi 'Unduh HTML Siap Cetak' lalu simpan sebagai PDF.");
    } finally {
      // Re-enable all suspended style sheets
      disabledSheets.forEach(el => {
        try {
          el.disabled = false;
        } catch (e) {
          console.error("Error re-enabling style sheet", e);
        }
      });

      // Remove temporary stylesheet
      if (tempStyle && tempStyle.parentNode) {
        tempStyle.parentNode.removeChild(tempStyle);
      }
      
      setIsPdfGenerating(false);
    }
  };

  const downloadHtmlFile = (customElementId?: string, customTopic?: string, customType?: string) => {
    const elementId = customElementId || 'printable-result';
    const activeTopic = customTopic !== undefined ? customTopic : topic;
    const activeType = customType !== undefined ? customType : selectedType;

    const sanitizedTopic = activeTopic.replace(/[/\\?%*:|"<>\s]+/g, '-').toLowerCase();
    const fileName = `${activeType}-${sanitizedTopic}-siap-cetak.html`;

    const printableEl = document.getElementById(elementId);
    if (!printableEl) return;
    const contentHtml = printableEl.innerHTML;

    const htmlOutput = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>\${activeTopic ? \`\${activeType === 'modul-ajar' ? 'Modul Ajar' : 'Dokumen'} - \${activeTopic}\` : 'Dokumen Rencana Pembelajaran'}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Outfit:wght@500;700&display=swap');
            
            body {
              font-family: 'Inter', sans-serif;
              line-height: 1.625;
              color: #334155;
              padding: 40px !important;
              margin: 0 auto !important;
              max-width: 800px !important;
              background-color: #ffffff !important;
            }
            
            h1, h2, h3, h4, h5, h6 {
              font-family: 'Outfit', 'Inter', sans-serif;
              font-weight: 700;
              color: #064e3b;
              margin-top: 1.6em;
              margin-bottom: 0.5em;
              page-break-after: avoid;
              break-after: avoid;
            }
            
            h1 {
              font-size: 24pt;
              border-bottom: 2px solid #ecfdf5;
              padding-bottom: 8px;
              margin-top: 0;
              margin-bottom: 16pt;
            }
            
            h2 {
              font-size: 18pt;
              color: #065f46;
              background-color: rgba(236, 253, 245, 0.5);
              padding: 8px 16px;
              border-left: 4px solid #10b981;
              border-radius: 12px;
              margin-top: 24pt;
              margin-bottom: 12pt;
              page-break-before: always;
              break-before: always;
              page-break-inside: avoid;
              break-inside: avoid;
            }
            
            h2:first-of-type {
              page-break-before: avoid !important;
              break-before: avoid !important;
              margin-top: 12pt;
            }
            
            h3 {
              font-size: 14pt;
              color: #047857;
              margin-top: 18pt;
              margin-bottom: 8pt;
              text-decoration: underline;
              text-underline-offset: 4px;
              text-decoration-color: #a7f3d0;
            }
            
            p, li {
              font-size: 10.5pt;
              color: #334155;
            }
            
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 20px 0;
              background-color: #ffffff;
              border: 1px solid #d1fae5;
              border-radius: 12px;
              overflow: hidden;
            }
            
            th {
              background-color: #059669 !important;
              color: #ffffff !important;
              font-weight: bold;
              font-size: 9.5pt;
              padding: 10px 14px;
              border-bottom: 1px solid #10b981;
              text-align: left;
            }
            
            td {
              border-bottom: 1px solid #f0fdf4;
              padding: 10px 14px;
              color: #334155;
              font-size: 10pt;
              line-height: 1.5;
              vertical-align: top;
            }
            
            tr:nth-child(even) {
              background-color: rgba(236, 253, 245, 0.3) !important;
            }
            
            .emoji, .badge, button, svg {
              display: none !important;
            }

            /* Custom Kop RPP / Modul Ajar Styles */
            .official-kop-rpp {
              text-align: center !important;
              margin-bottom: 24pt !important;
              padding-bottom: 12px !important;
              border-bottom: 4px double #0f172a !important; /* Elegant double border */
              width: 100% !important;
              display: flex !important;
              flex-direction: column !important;
              align-items: center !important;
              justify-content: center !important;
            }

            .official-kop-rpp .kop-title {
              font-size: 16pt !important;
              font-weight: 800 !important;
              color: #0f172a !important;
              text-transform: uppercase !important;
              letter-spacing: 0.05em !important;
              margin-bottom: 4px !important;
              line-height: 1.2 !important;
            }

            .official-kop-rpp .kop-school {
              font-size: 14pt !important;
              font-weight: 700 !important;
              color: #1e293b !important;
              text-transform: uppercase !important;
              letter-spacing: 0.05em !important;
              margin: 0 !important;
              line-height: 1.2 !important;
            }

            /* Hide first generated h1 inside the markdown when custom Kop is present */
            .official-kop-rpp ~ h1:first-of-type,
            .official-kop-rpp ~ div h1:first-of-type {
              display: none !important;
            }
            
            @media print {
              body {
                padding: 0 !important;
                margin: 0 !important;
                max-width: 100% !important;
              }
              @page {
                size: A4 portrait;
                margin: 2cm 1cm 1cm 2cm !important;
              }
            }
          </style>
        </head>
        <body>
          <div class="markdown-body">
            \${contentHtml}
          </div>
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 500);
            };
          </script>
        </body>
      </html>
    `;

    const blob = new Blob(['\ufeff', htmlOutput], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const printToPdf = (customElementId?: string, customTopic?: string) => {
    const elementId = customElementId || 'printable-result';
    const activeTopic = customTopic !== undefined ? customTopic : topic;

    // Find the rendered element containing the markdown result
    const printableEl = document.getElementById(elementId);
    if (!printableEl) return;

    // Check if we are running nested in an iframe sandbox (locks print iframe sandbox modals)
    const isSandboxed = window.self !== window.top;

    if (isSandboxed) {
      // Direct main window approach is extremely reliable in sandboxed panels (AI Studio)
      document.body.classList.add('printing-active');
      printableEl.classList.add('print-focus-target');
      
      window.print();
      
      setTimeout(() => {
        document.body.classList.remove('printing-active');
        printableEl.classList.remove('print-focus-target');
      }, 1000);
      return;
    }

    const contentHtml = printableEl.innerHTML;
    
    // Create a temporary hidden iframe that maintains rendering context safely
    const iframe = document.createElement('iframe');
    iframe.setAttribute('style', 'position: absolute; width: 1px; height: 1px; opacity: 0.01; pointer-events: none; border: 0;');
    document.body.appendChild(iframe);
    
    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (!doc) return;
    
    const htmlOutput = `
      <html>
        <head>
          <title>${activeTopic ? `Modul Ajar - ${activeTopic}` : 'Modul Ajar'}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Outfit:wght@500;700&display=swap');
            
            body {
              font-family: 'Inter', sans-serif;
              line-height: 1.625;
              color: #334155;
              padding: 0 !important;
              margin: 0 !important;
              width: 100% !important;
              max-width: 100% !important;
              background-color: #ffffff !important;
            }
            
            h1, h2, h3, h4, h5, h6 {
              font-family: 'Outfit', 'Inter', sans-serif;
              font-weight: 700;
              color: #064e3b;
              margin-top: 1.6em;
              margin-bottom: 0.5em;
              page-break-after: avoid;
              break-after: avoid;
            }
            
            h1 {
              font-size: 24pt;
              border-bottom: 2px solid #ecfdf5;
              padding-bottom: 8px;
              text-align: left; /* Aligns left like the web preview */
              margin-top: 0;
              margin-bottom: 16pt;
            }
            
            h2 {
              font-size: 18pt;
              color: #065f46;
              background-color: rgba(236, 253, 245, 0.5); /* Matching preview exactly */
              padding: 8px 16px;
              border-left: 4px solid #10b981;
              border-radius: 12px; /* rounded-xl */
              margin-top: 24pt;
              margin-bottom: 12pt;
              page-break-before: always; /* Force a new page for each main section as requested */
              break-before: always;
              page-break-inside: avoid;
              break-inside: avoid;
            }
            
            h2:first-of-type {
              page-break-before: avoid !important;
              break-before: avoid !important;
              margin-top: 12pt;
            }
            
            h3 {
              font-size: 14pt;
              color: #047857;
              margin-top: 18pt;
              margin-bottom: 8pt;
              text-decoration: underline;
              text-underline-offset: 4px;
              text-decoration-color: #a7f3d0; /* decoration-emerald-200 */
            }
            
            h4, h5 {
              font-size: 11pt;
              color: #065f46;
              font-weight: 600;
            }
            
            p, li {
              font-size: 10.5pt;
              color: #334155;
            }
            
            p {
              margin-top: 0;
              margin-bottom: 12pt;
            }
            
            strong {
              font-weight: 700;
              color: #022c22;
            }
            
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 20px 0;
              background-color: #ffffff;
              border: 1px solid #d1fae5; /* border-emerald-100 */
              border-radius: 12px;
              overflow: hidden;
              page-break-inside: auto;
            }
            
            thead {
              display: table-header-group;
            }
            
            tr {
              page-break-inside: avoid;
              break-inside: avoid;
            }
            
            th {
              background-color: #059669 !important; /* bg-emerald-600 */
              color: #ffffff !important;
              font-weight: bold;
              font-size: 9.5pt;
              padding: 10px 14px;
              text-transform: uppercase;
              letter-spacing: 0.05em;
              border-bottom: 1px solid #10b981;
              text-align: left;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            
            td {
              border-bottom: 1px solid #f0fdf4; /* border-emerald-50 */
              padding: 10px 14px;
              color: #334155;
              font-size: 10pt;
              line-height: 1.5;
              vertical-align: top;
            }
            
            tr:nth-child(even) {
              background-color: rgba(236, 253, 245, 0.3) !important; /* bg-emerald-50/30 */
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            
            ul, ol {
              margin-top: 0;
              margin-bottom: 14pt;
              padding-left: 20px;
            }
            
            li {
              margin-bottom: 6px;
              line-height: 1.625;
            }
            
            blockquote {
              border-left: 4px solid #10b981;
              background-color: rgba(236, 253, 245, 0.5); /* bg-emerald-50/50 matching preview */
              margin: 16px 0;
              padding: 12px 20px;
              font-style: italic;
              font-size: 10.5pt;
              color: #475569;
              border-radius: 0 12px 12px 0; /* rounded-r-2xl */
              page-break-inside: avoid;
              break-inside: avoid;
            }
            
            hr {
              border: 0;
              border-top: 1px solid #ecfdf5; /* border-emerald-100 */
              margin: 30px 0;
              page-break-before: auto;
            }
            
            .emoji, .badge, button, svg {
              display: none !important; /* Hide interactive icons, svgs or buttons in pure print export */
            }

            /* Custom Kop RPP / Modul Ajar Styles */
            .official-kop-rpp {
              text-align: center !important;
              margin-bottom: 24pt !important;
              padding-bottom: 12px !important;
              border-bottom: 4px double #0f172a !important; /* Elegant double border */
              width: 100% !important;
              display: flex !important;
              flex-direction: column !important;
              align-items: center !important;
              justify-content: center !important;
            }

            .official-kop-rpp .kop-title {
              font-size: 16pt !important;
              font-weight: 800 !important;
              color: #0f172a !important;
              text-transform: uppercase !important;
              letter-spacing: 0.05em !important;
              margin-bottom: 4px !important;
              line-height: 1.2 !important;
            }

            .official-kop-rpp .kop-school {
              font-size: 14pt !important;
              font-weight: 700 !important;
              color: #1e293b !important;
              text-transform: uppercase !important;
              letter-spacing: 0.05em !important;
              margin: 0 !important;
              line-height: 1.2 !important;
            }

            /* Hide first generated h1 inside the markdown when custom Kop is present */
            .official-kop-rpp ~ h1:first-of-type,
            .official-kop-rpp ~ div h1:first-of-type {
              display: none !important;
            }
            
            /* Universal print styles to force background colors, page size, and clean margins */
            * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              color-adjust: exact !important;
            }
            
            @media print {
              body {
                padding: 0 !important;
                margin: 0 !important;
                width: 100% !important;
                max-width: 100% !important;
                background-color: #ffffff !important;
              }
              @page {
                size: A4 portrait;
                margin: 2cm 1cm 1cm 2cm !important;
              }
              table {
                page-break-inside: auto;
              }
              tr {
                page-break-inside: avoid !important;
                page-break-after: auto;
              }
            }
          </style>
        </head>
        <body>
          <div class="markdown-body">
            ${contentHtml}
          </div>
          <script>
            window.onload = function() {
              setTimeout(function() {
                try {
                  window.focus();
                  window.print();
                } catch (err) {
                  console.error("Print call failed: ", err);
                }
                setTimeout(function() {
                  if (window.frameElement) {
                    try {
                      window.frameElement.parentNode.removeChild(window.frameElement);
                    } catch (err) {
                      console.error("Self destruction failed: ", err);
                    }
                  }
                }, 1500);
              }, 600);
            };
          </script>
        </body>
      </html>
    `;
    
    doc.open();
    doc.write(htmlOutput);
    doc.close();

    // Fallback parent-controlled cleanup in case of frame sandboxing
    setTimeout(() => {
      try {
        if (iframe && iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      } catch (err) {
        // Safe to ignore if already removed by self-destruction script
      }
    }, 12000);
  };

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: Home },
    { id: "modul-ajar", label: "Modul Ajar / RPP", icon: BookOpen },
    { id: "materi-literasi", label: "Materi & Literasi", icon: FileText },
    { id: "asesmen", label: "Soal & Rubrik", icon: ClipboardCheck },
    { id: "ice-breaking", label: "Ice Breaking", icon: Sparkles },
    { id: "asesmen-ide", label: "Ide Asesmen", icon: Lightbulb },
    { id: "history", label: "Riwayat Pembuatan", icon: History },
    { id: "info-pengembang", label: "Info Pengembang", icon: User },
  ];

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Sidebar */}
      <AnimatePresence mode="wait">
        {isSidebarOpen && (
          <motion.aside
            initial={{ x: -300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -300, opacity: 0 }}
            className="w-72 bg-white border-r border-slate-200 flex flex-col z-20"
          >
            <div className="p-6 border-b border-slate-100 flex items-center gap-3">
              <div className="bg-emerald-600 p-2 rounded-lg">
                <GraduationCap className="text-white w-6 h-6" />
              </div>
              <div>
                <h1 className="font-display font-bold text-emerald-900 text-lg leading-tight">Asisten Pengajar</h1>
                <p className="text-xs text-emerald-600 font-medium">Kreatif - Jenjang SD</p>
              </div>
            </div>

            <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
              <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Menu Utama</p>
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setSelectedType(item.id as MaterialType)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
                    selectedType === item.id 
                      ? "bg-emerald-50 text-emerald-700 shadow-sm" 
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  )}
                >
                  <item.icon className={cn("w-5 h-5", selectedType === item.id ? "text-emerald-600" : "text-slate-400")} />
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="p-4 border-t border-slate-100">
              <div className="bg-emerald-900 rounded-2xl p-4 text-white">
                <p className="text-xs opacity-80 mb-1">Kurikulum Merdeka</p>
                <p className="text-sm font-semibold">Pendekatan Pembelajaran Mendalam</p>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors"
            >
              {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <h2 className="font-display font-semibold text-slate-800">
              {navItems.find(i => i.id === selectedType)?.label}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => {
                setTempApiKey(userApiKey);
                setIsSettingsOpen(true);
              }}
              className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors flex items-center gap-2 text-sm font-medium"
              title="Pengaturan API"
            >
              <Settings size={20} />
              <span className="hidden sm:inline">Pengaturan API</span>
            </button>
            <span className="text-xs font-medium px-2 py-1 bg-emerald-100 text-emerald-700 rounded-full">SD (Kelas 1-6)</span>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 md:p-10">
          <div className="max-w-4xl mx-auto space-y-8">
            {selectedType === "dashboard" && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-12 pb-12"
              >
                {/* Hero Section with Carousel */}
                <section className="relative overflow-hidden rounded-[2rem] bg-emerald-900 p-8 md:p-12 text-white shadow-2xl">
                  <div className="relative z-10 grid md:grid-cols-2 gap-12 items-center">
                    <div className="space-y-6">
                      <motion.div 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 }}
                        className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full text-xs font-bold uppercase tracking-wider text-emerald-300"
                      >
                        <Zap size={14} />
                        Kurikulum Merdeka 2026
                      </motion.div>
                      <h1 className="text-4xl md:text-5xl font-display font-bold leading-tight">
                        Transformasi Pembelajaran <span className="text-emerald-400">Guru Masa Depan.</span>
                      </h1>
                      <p className="text-lg text-emerald-100/80 leading-relaxed max-w-lg">
                        Asisten Pengajar Kreatif hadir untuk membantu Bapak/Ibu Guru SD menyusun administrasi kurikulum dengan cerdas, cepat, dan berkualitas.
                      </p>
                      <div className="flex flex-wrap gap-4 pt-4">
                        <button 
                          onClick={() => setSelectedType("modul-ajar")}
                          className="px-6 py-3 bg-white text-emerald-900 font-bold rounded-xl hover:bg-emerald-50 transition-all shadow-lg"
                        >
                          Mulai Menyusun
                        </button>
                        <div className="flex items-center gap-2 px-6 py-3 border border-white/20 rounded-xl bg-white/5 font-medium">
                          Pelajari Lebih Lanjut
                        </div>
                      </div>
                    </div>

                    {/* Image Carousel (Running Images) */}
                    <div className="relative h-64 md:h-80 w-full overflow-hidden rounded-2xl group">
                      <motion.div 
                        animate={{
                          x: [0, -100 * 3],
                        }}
                        transition={{
                          x: {
                            repeat: Infinity,
                            repeatType: "loop",
                            duration: 20,
                            ease: "linear",
                          },
                        }}
                        className="flex h-full"
                      >
                        {[1, 2, 3, 4, 1, 2, 3, 4].map((i, idx) => (
                          <div 
                            key={idx} 
                            className="min-w-full h-full p-2 flex shrink-0"
                          >
                            <div className="w-full h-full rounded-2xl bg-emerald-800/50 border border-white/10 flex flex-col items-center justify-center p-8 text-center space-y-4">
                              <div className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-300">
                                {i === 1 && <BookOpen size={40} />}
                                {i === 2 && <ClipboardCheck size={40} />}
                                {i === 3 && <Sparkles size={40} />}
                                {i === 4 && <Presentation size={40} />}
                              </div>
                              <h3 className="text-xl font-bold">
                                {i === 1 && "Modul Ajar Otomatis"}
                                {i === 2 && "Asesmen Presisi"}
                                {i === 3 && "Ice Breaking Kreatif"}
                                {i === 4 && "Materi Literasi Berbasis AI"}
                              </h3>
                              <p className="text-sm text-emerald-200/60 leading-tight">
                                {i === 1 && "Susun RPP lengkap sesuai Kurikulum Merdeka dalam hitungan detik."}
                                {i === 2 && "Buat soal LOTS & HOTS yang selaras dengan tujuan pembelajaran."}
                                {i === 3 && "Ciptakan suasana belajar yang ceria dan penuh semangat."}
                                {i === 4 && "Bahan tayang dan literasi yang menyesuaikan jenjang SD."}
                              </p>
                            </div>
                          </div>
                        ))}
                      </motion.div>
                      
                      {/* Carousel Overlays */}
                      <div className="absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-emerald-900 to-transparent" />
                      <div className="absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-emerald-900 to-transparent" />
                    </div>
                  </div>
                </section>

                {/* Introduction Section */}
                <div className="grid md:grid-cols-3 gap-8">
                  <div className="md:col-span-2 space-y-6">
                    <div className="flex items-center gap-3 text-emerald-700 font-bold uppercase tracking-widest text-sm">
                      <div className="w-8 h-0.5 bg-emerald-500" />
                      Pengenalan Aplikasi
                    </div>
                    <div className="bg-white rounded-3xl p-8 border border-slate-200 space-y-4 leading-relaxed text-slate-600">
                      <p>
                        Aplikasi <span className="font-bold text-emerald-800">Asisten Pengajar Kreatif</span> adalah sebuah platform asisten kecerdasan buatan (AI) yang dirancang secara khusus untuk menjawab tantangan para guru Sekolah Dasar di era digital.
                      </p>
                      <p>
                        Fokus utama kami adalah pada efisiensi administrasi guru tanpa mengurangi kualitas pedagogi. Melalui sistem ini, Bapak/Ibu dapat menghasilkan dokumen Modul Ajar, soal-soal asesmen, hingga bahan bacaan yang terintegrasi dengan kearifan lokal dan lingkungan belajar siswa (saintifikasi).
                      </p>
                    </div>
                  </div>
                  
                  <div className="space-y-6">
                    <div className="flex items-center gap-3 text-emerald-700 font-bold uppercase tracking-widest text-sm">
                      <div className="w-8 h-0.5 bg-emerald-500" />
                      Statistik Cerdas
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                      <div className="bg-white rounded-2xl p-6 border border-slate-200 flex items-center justify-between group hover:border-emerald-200 transition-all">
                        <div>
                          <p className="text-xs text-slate-500 font-medium">Hemat Waktu</p>
                          <p className="text-2xl font-display font-bold text-slate-800 tracking-tight">85%</p>
                        </div>
                        <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600 transition-transform group-hover:scale-110">
                          <Layers size={24} />
                        </div>
                      </div>
                      <div className="bg-white rounded-2xl p-6 border border-slate-200 flex items-center justify-between group hover:border-emerald-200 transition-all">
                        <div>
                          <p className="text-xs text-slate-500 font-medium">Kualitas Materi</p>
                          <p className="text-2xl font-display font-bold text-slate-800 tracking-tight">Eksklusif</p>
                        </div>
                        <div className="p-3 bg-blue-50 rounded-xl text-blue-600 transition-transform group-hover:scale-110">
                          <Info size={24} />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Features Highlight */}
                <div className="space-y-8">
                  <div className="text-center space-y-2">
                    <h2 className="text-3xl font-display font-bold text-slate-900">Fitur-Fitur Unggulan</h2>
                    <p className="text-slate-500 max-w-xl mx-auto">Kami menyediakan alat bantu pengajaran yang terintegrasi untuk mendukung keterlibatan aktif siswa.</p>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {[
                      { title: "Modul Ajar Deep Learning", desc: "RPP yang membimbing siswa memahami materi secara mendalam.", icon: BookOpen, color: "emerald" },
                      { title: "Literasi Saintifikasi", desc: "Materi bacaan yang disesuaikan dengan lingkungan sekitar siswa.", icon: FileText, color: "blue" },
                      { title: "Asesmen Kognitif C1-C6", desc: "Butir soal lengkap dari level pemahaman hingga evaluasi kritis.", icon: ClipboardCheck, color: "amber" },
                      { title: "Ice Breaking Edukatif", desc: "Permainan seru yang memperkuat konsep materi pelajaran.", icon: Sparkles, color: "purple" },
                    ].map((f, i) => (
                      <div key={i} className="bg-white p-6 rounded-3xl border border-slate-200 hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-900/5 transition-all group">
                        <div className={`p-3 rounded-2xl bg-${f.color}-50 text-${f.color}-600 inline-block mb-4 group-hover:scale-110 transition-transform`}>
                          <f.icon size={28} />
                        </div>
                        <h4 className="font-bold text-slate-800 leading-snug mb-2">{f.title}</h4>
                        <p className="text-sm text-slate-500 leading-relaxed">{f.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Source References */}
                <div className="space-y-6">
                  <div className="flex items-center gap-3 text-emerald-700 font-bold uppercase tracking-widest text-sm">
                    <div className="w-8 h-0.5 bg-emerald-500" />
                    Sumber Referensi Utama
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <a 
                      href="https://buku.kemendikdasmen.go.id/" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="group flex items-center justify-between p-6 bg-white border border-slate-200 rounded-3xl hover:border-emerald-500 hover:shadow-lg transition-all"
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                          <Globe size={24} />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800">Sistem Informasi Perbukuan</p>
                          <p className="text-xs text-slate-500">Kementerian Pendidikan Dasar & Menengah</p>
                        </div>
                      </div>
                      <ExternalLink size={18} className="text-slate-300 group-hover:text-emerald-500 transition-colors" />
                    </a>

                    <a 
                      href="https://rumah.pendidikan.go.id/ruang/murid" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="group flex items-center justify-between p-6 bg-white border border-slate-200 rounded-3xl hover:border-emerald-500 hover:shadow-lg transition-all"
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl group-hover:bg-blue-600 group-hover:text-white transition-colors">
                          <Globe size={24} />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800">Ruang Murid - Rumah Belajar</p>
                          <p className="text-xs text-slate-500">Portal Pembelajaran Terintegrasi</p>
                        </div>
                      </div>
                      <ExternalLink size={18} className="text-slate-300 group-hover:text-emerald-500 transition-colors" />
                    </a>
                  </div>
                </div>
              </motion.div>
            )}

            {selectedType !== "info-pengembang" && selectedType !== "dashboard" && selectedType !== "history" ? (
              <>
                {/* Input Section */}
                <section className="bg-white rounded-[2.5rem] p-8 md:p-12 shadow-2xl shadow-emerald-900/5 border border-slate-200">
                  <div className="space-y-10">
                    <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
                      <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600 shadow-inner">
                        {navItems.find(i => i.id === selectedType)?.icon && React.createElement(navItems.find(i => i.id === selectedType)!.icon, { size: 24 })}
                      </div>
                      <div>
                        <h3 className="text-xl font-display font-bold text-slate-800">Formulir Penyusunan</h3>
                        <p className="text-sm text-slate-500">Lengkapi data di bawah ini untuk hasil yang maksimal.</p>
                      </div>
                    </div>

                    {selectedType === "modul-ajar" ? (
                      <div className="space-y-10">
                        {/* IDENTITAS MODUL */}
                        <div className="space-y-6">
                          <div className="flex items-center gap-3 text-emerald-800 font-bold uppercase tracking-wider text-xs">
                            <div className="w-6 h-6 bg-emerald-100 rounded-lg flex items-center justify-center text-emerald-700">1</div>
                            Informasi Umum / Identitas
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                             <div className="space-y-2">
                              <label className="text-sm font-bold text-slate-700">Nama Penyusun</label>
                              <input 
                                type="text"
                                value={namaPenyusun}
                                onChange={(e) => setNamaPenyusun(e.target.value)}
                                placeholder="Masukkan nama Bapak/Ibu"
                                className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-bold text-slate-700">NIP / NUPTK Penyusun</label>
                              <input 
                                type="text"
                                value={nip}
                                onChange={(e) => setNip(e.target.value)}
                                placeholder="Contoh: 198903022019031002"
                                className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-bold text-slate-700">Nama Lembaga (Satuan Pendidikan)</label>
                              <input 
                                type="text"
                                value={namaLembaga}
                                onChange={(e) => setNamaLembaga(e.target.value)}
                                placeholder="Contoh: SD Negeri 1 Mojosari"
                                className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-bold text-slate-700">Kota / Kabupaten Instansi</label>
                              <input 
                                type="text"
                                value={kotaSekolah}
                                onChange={(e) => setKotaSekolah(e.target.value)}
                                placeholder="Contoh: Mojokerto"
                                className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-bold text-slate-700">Tahun Pelajaran</label>
                              <input 
                                type="text"
                                value={tahunPenyusunan}
                                onChange={(e) => setTahunPenyusunan(e.target.value)}
                                placeholder="Contoh: 2026/2027"
                                className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-bold text-slate-700">Semester</label>
                              <select 
                                value={semester}
                                onChange={(e) => setSemester(e.target.value)}
                                className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                              >
                                <option value="Semester Ganjil">Semester Ganjil</option>
                                <option value="Semester Genap">Semester Genap</option>
                              </select>
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-bold text-slate-700">Nama Kepala Sekolah</label>
                              <input 
                                type="text"
                                value={namaKepalaSekolah}
                                onChange={(e) => setNamaKepalaSekolah(e.target.value)}
                                placeholder="Contoh: Drs. H. Bambang, M.Pd"
                                className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-bold text-slate-700">NIP Kepala Sekolah</label>
                              <input 
                                type="text"
                                value={nipKepalaSekolah}
                                onChange={(e) => setNipKepalaSekolah(e.target.value)}
                                placeholder="Contoh: 196805121994021001"
                                className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-bold text-slate-700">Kelas</label>
                              <select 
                                value={grade}
                                onChange={(e) => setGrade(e.target.value)}
                                className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                              >
                                {GRADES.map(g => <option key={g} value={g}>{g}</option>)}
                              </select>
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-bold text-slate-700">Fase</label>
                              <select 
                                value={fase}
                                onChange={(e) => setFase(e.target.value)}
                                className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                              >
                                {FASES.map(f => <option key={f} value={f}>{f}</option>)}
                              </select>
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-bold text-slate-700">Alokasi Waktu</label>
                              <input 
                                type="text"
                                value={alokasiWaktu}
                                onChange={(e) => setAlokasiWaktu(e.target.value)}
                                placeholder="Contoh: 2 x 35 Menit"
                                className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                              />
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-bold text-slate-700">Mata Pelajaran</label>
                              <select 
                                value={subject}
                                onChange={(e) => setSubject(e.target.value)}
                                className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                              >
                                {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
                              </select>
                            </div>
                          </div>
                          
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700">Materi / Topik Pembelajaran</label>
                            <input 
                              type="text"
                              value={topic}
                              onChange={(e) => setTopic(e.target.value)}
                              placeholder="Contoh: Mengenal Bagian Tubuh Tumbuhan"
                              className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                            />
                          </div>
                        </div>

                        {/* CP & KD */}
                        <div className="space-y-6">
                          <div className="flex items-center gap-3 text-emerald-800 font-bold uppercase tracking-wider text-xs">
                            <div className="w-6 h-6 bg-emerald-100 rounded-lg flex items-center justify-center text-emerald-700">2</div>
                            Capaian & Kompetensi
                          </div>
                          
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            <div className="space-y-4">
                              <div className="flex items-center justify-between">
                                <label className="text-sm font-bold text-slate-700">Capaian Pembelajaran (CP)</label>
                                <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
                                  <button 
                                    onClick={() => setCpOption("none")}
                                    className={cn("px-3 py-1 text-[10px] font-bold rounded-lg transition-all", cpOption === "none" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500")}
                                  >
                                    TANPA CP
                                  </button>
                                  <button 
                                    onClick={() => setCpOption("manual")}
                                    className={cn("px-3 py-1 text-[10px] font-bold rounded-lg transition-all", cpOption === "manual" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500")}
                                  >
                                    MANUAL
                                  </button>
                                </div>
                              </div>
                              <textarea 
                                disabled={cpOption === "none"}
                                value={cpText}
                                onChange={(e) => setCpText(e.target.value)}
                                placeholder={cpOption === "none" ? "Opsi Tanpa CP dipilih" : "Tempelkan CP dari kurikulum resmi di sini..."}
                                className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all resize-none min-h-[120px] disabled:opacity-50"
                              />
                            </div>

                            <div className="space-y-4">
                              <div className="flex items-center justify-between">
                                <label className="text-sm font-bold text-slate-700">Materi Tambahan / Ringkasan <span className="text-slate-400 font-normal">(Opsional)</span></label>
                                <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
                                  <button 
                                    onClick={() => setMateriTambahanOption("manual")}
                                    className={cn("px-3 py-1 text-[10px] font-bold rounded-lg transition-all", materiTambahanOption === "manual" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500")}
                                  >
                                    DIKETIK MANUAL
                                  </button>
                                  <button 
                                    onClick={() => setMateriTambahanOption("upload")}
                                    className={cn("px-3 py-1 text-[10px] font-bold rounded-lg transition-all", materiTambahanOption === "upload" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500")}
                                  >
                                    UPLOAD BERKAS
                                  </button>
                                </div>
                              </div>
                              
                              {materiTambahanOption === "manual" ? (
                                <textarea 
                                  value={materiTambahanText}
                                  onChange={(e) => setMateriTambahanText(e.target.value)}
                                  placeholder="Ketik rujukan materi pembelajaran, ringkasan bab, catatan guru, atau deskripsi singkat untuk diintegrasikan ke modul..."
                                  className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all resize-none min-h-[120px]"
                                />
                              ) : (
                                <div className="space-y-3">
                                  {!uploadedFile ? (
                                    <label className="flex flex-col items-center justify-center p-6 bg-slate-50 border border-dashed border-slate-300 rounded-2xl cursor-pointer hover:bg-emerald-50/30 hover:border-emerald-400 transition-all group">
                                      <div className="p-3 bg-white rounded-xl shadow-sm text-slate-400 group-hover:text-emerald-600 transition-colors mb-2">
                                        <FileText size={20} />
                                      </div>
                                      <span className="text-xs font-bold text-slate-700">Pilih Foto atau PDF Materi</span>
                                      <span className="text-[10px] text-slate-400 mt-1">Maksimal ukuran berkas 8MB</span>
                                      <input 
                                        type="file" 
                                        accept="image/*,application/pdf" 
                                        onChange={handleFileUpload}
                                        className="hidden"
                                      />
                                    </label>
                                  ) : (
                                    <div className="flex items-center justify-between p-4 bg-emerald-50/70 border border-emerald-100 rounded-2xl">
                                      <div className="flex items-center gap-3">
                                        <div className="p-2.5 bg-emerald-600 text-white rounded-xl">
                                          <FileText size={18} />
                                        </div>
                                        <div className="text-left">
                                          <p className="text-xs font-bold text-emerald-950 truncate max-w-[200px]" title={uploadedFile.name}>
                                            {uploadedFile.name}
                                          </p>
                                          <p className="text-[10px] text-emerald-700 font-semibold">
                                            {Math.round(uploadedFile.size / 1024)} KB • {uploadedFile.mimeType.split("/")[1]?.toUpperCase()}
                                          </p>
                                        </div>
                                      </div>
                                      <button 
                                        onClick={() => setUploadedFile(null)} 
                                        className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl transition-all"
                                        title="Hapus Berkas"
                                      >
                                        <X size={16} />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* TP, MEDIA, PANCASILA */}
                        <div className="space-y-6">
                          <div className="flex items-center gap-3 text-emerald-800 font-bold uppercase tracking-wider text-xs">
                            <div className="w-6 h-6 bg-emerald-100 rounded-lg flex items-center justify-center text-emerald-700">3</div>
                            Tujuan, Media & Profil Pancasila
                          </div>
                          
                          <div className="space-y-4">
                            <label className="text-sm font-bold text-slate-700">Tujuan Pembelajaran (TP)</label>
                            <textarea 
                              value={learningObjective}
                              onChange={(e) => setLearningObjective(e.target.value)}
                              placeholder="Tujuan spesifik yang ingin dicapai siswa..."
                              className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all resize-none min-h-[80px]"
                            />
                          </div>

                          <div className="space-y-4">
                            <label className="text-sm font-bold text-slate-700">Media dan Sumber Belajar</label>
                            <textarea 
                              value={mediaSumber}
                              onChange={(e) => setMediaSumber(e.target.value)}
                              placeholder="Laptop, Proyektor, Kartu Gambar, Lingkungan Sekitar, Buku Siswa, dll..."
                              className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all resize-none min-h-[80px]"
                            />
                          </div>

                          <div className="space-y-4">
                            <label className="text-sm font-bold text-slate-700">Profil Lulusan 8 Dimensi <span className="text-emerald-600">(Berorientasi Deep Learning - Pilih Minimal Satu)</span></label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                              {DIMENSI_DEEP_LEARNING.map(dimensi => (
                                <label 
                                  key={dimensi} 
                                  className={cn(
                                    "flex items-center gap-3 p-3 rounded-2xl border transition-all cursor-pointer",
                                    selectedDimensi.includes(dimensi) ? "bg-emerald-50 border-emerald-500 shadow-sm" : "bg-white border-slate-100 hover:border-emerald-200"
                                  )}
                                >
                                  <input 
                                    type="checkbox" 
                                    checked={selectedDimensi.includes(dimensi)}
                                    onChange={() => toggleDimensi(dimensi)}
                                    className="hidden"
                                  />
                                  <div className={cn(
                                    "w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all",
                                    selectedDimensi.includes(dimensi) ? "bg-emerald-500 border-emerald-500" : "border-slate-300"
                                  )}>
                                    {selectedDimensi.includes(dimensi) && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                                  </div>
                                  <span className="text-[11px] font-bold text-slate-700 leading-tight">{dimensi}</span>
                                </label>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-4">
                            <label className="text-sm font-bold text-slate-700">Praktik Pedagogis (Metode)</label>
                            <select 
                              value={selectedPedagogy}
                              onChange={(e) => setSelectedPedagogy(e.target.value)}
                              className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                            >
                              {PRAKTIK_PEDAGOGIS.map(p => <option key={p} value={p}>{p}</option>)}
                            </select>
                          </div>
                        </div>

                        {/* MODEL & KARAKTERISTIK BELAJAR (DIFERENSIASI) */}
                        <div className="space-y-6 pt-6 border-t border-slate-100">
                          <div className="flex items-center gap-3 text-emerald-800 font-bold uppercase tracking-wider text-xs">
                            <div className="w-6 h-6 bg-emerald-100 rounded-lg flex items-center justify-center text-emerald-700">4</div>
                            Model & Karakteristik Belajar (Diferensiasi)
                          </div>

                          {/* Model Pembelajaran Dropdown */}
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
                              Model Pembelajaran <span className="text-emerald-500 font-semibold text-xs">(Kurikulum Merdeka)</span>
                            </label>
                            <select 
                              value={modelPembelajaran}
                              onChange={(e) => setModelPembelajaran(e.target.value)}
                              className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                            >
                              {MODEL_PEMBELAJARAN_OPTIONS.map(m => (
                                <option key={m} value={m}>{m}</option>
                              ))}
                            </select>
                          </div>

                          {/* Gaya Belajar */}
                          <div className="space-y-3">
                            <label className="text-sm font-bold text-slate-700 block">
                              Gaya Belajar Dominan Siswa <span className="text-xs text-slate-400 font-normal">(Pilih gaya belajar yang dominan di kelas)</span>
                            </label>
                            <div className="grid grid-cols-3 gap-3">
                              <label className={cn(
                                "flex items-center justify-center gap-2 p-3.5 rounded-2xl border transition-all cursor-pointer text-center flex-col md:flex-row",
                                gayaBelajarVisual ? "bg-emerald-50/50 border-emerald-500 text-emerald-900 shadow-sm" : "bg-white border-slate-100 text-slate-600 hover:border-slate-200"
                              )}>
                                <input 
                                  type="checkbox" 
                                  checked={gayaBelajarVisual}
                                  onChange={(e) => setGayaBelajarVisual(e.target.checked)}
                                  className="hidden"
                                />
                                <span className="text-xs font-bold">👀 Visual</span>
                              </label>
                              <label className={cn(
                                "flex items-center justify-center gap-2 p-3.5 rounded-2xl border transition-all cursor-pointer text-center flex-col md:flex-row",
                                gayaBelajarAuditory ? "bg-emerald-50/50 border-emerald-500 text-emerald-900 shadow-sm" : "bg-white border-slate-100 text-slate-600 hover:border-slate-200"
                              )}>
                                <input 
                                  type="checkbox" 
                                  checked={gayaBelajarAuditory}
                                  onChange={(e) => setGayaBelajarAuditory(e.target.checked)}
                                  className="hidden"
                                />
                                <span className="text-xs font-bold">🎧 Auditory</span>
                              </label>
                              <label className={cn(
                                "flex items-center justify-center gap-2 p-3.5 rounded-2xl border transition-all cursor-pointer text-center flex-col md:flex-row",
                                gayaBelajarKinestetik ? "bg-emerald-50/50 border-emerald-500 text-emerald-900 shadow-sm" : "bg-white border-slate-100 text-slate-600 hover:border-slate-200"
                              )}>
                                <input 
                                  type="checkbox" 
                                  checked={gayaBelajarKinestetik}
                                  onChange={(e) => setGayaBelajarKinestetik(e.target.checked)}
                                  className="hidden"
                                />
                                <span className="text-xs font-bold">🏃 Kinestetik</span>
                              </label>
                            </div>
                          </div>

                          {/* Komposisi Kemampuan Siswa */}
                          <div className="space-y-4">
                            <div>
                              <label className="text-sm font-bold text-slate-700 block">
                                Komposisi Kemampuan Siswa <span className="text-xs text-slate-400 font-normal">(Estimasi % per kelompok)</span>
                              </label>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-5 rounded-2xl border border-slate-100">
                              <div className="space-y-1.5">
                                <span className="text-xs font-semibold text-emerald-800 flex items-center gap-1">🌟 Mahir <span className="text-[10px] text-slate-500">(Mandiri)</span></span>
                                <div className="relative">
                                  <input 
                                    type="number"
                                    min="0"
                                    max="100"
                                    value={kemampuanMahir}
                                    onChange={(e) => setKemampuanMahir(e.target.value)}
                                    placeholder="30"
                                    className="w-full pl-4 pr-8 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500/10 focus:border-emerald-500"
                                  />
                                  <span className="absolute right-3.5 top-2.5 text-xs font-bold text-slate-400">%</span>
                                </div>
                              </div>
                              <div className="space-y-1.5">
                                <span className="text-xs font-semibold text-emerald-800 flex items-center gap-1">👍 Cakap <span className="text-[10px] text-slate-500">(Bimbingan Sedang)</span></span>
                                <div className="relative">
                                  <input 
                                    type="number"
                                    min="0"
                                    max="100"
                                    value={kemampuanCakap}
                                    onChange={(e) => setKemampuanCakap(e.target.value)}
                                    placeholder="50"
                                    className="w-full pl-4 pr-8 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500/10 focus:border-emerald-500"
                                  />
                                  <span className="absolute right-3.5 top-2.5 text-xs font-bold text-slate-400">%</span>
                                </div>
                              </div>
                              <div className="space-y-1.5">
                                <span className="text-xs font-semibold text-emerald-800 flex items-center gap-1">🌱 Butuh Bimbingan <span className="text-[10px] text-slate-500">(Intensif)</span></span>
                                <div className="relative">
                                  <input 
                                    type="number"
                                    min="0"
                                    max="100"
                                    value={kemampuanBimbingan}
                                    onChange={(e) => setKemampuanBimbingan(e.target.value)}
                                    placeholder="20"
                                    className="w-full pl-4 pr-8 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500/10 focus:border-emerald-500"
                                  />
                                  <span className="absolute right-3.5 top-2.5 text-xs font-bold text-slate-400">%</span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Kebutuhan Khusus Checklist */}
                          <div className="space-y-3">
                            <label className="text-sm font-bold text-slate-700 block">
                              Peserta Didik Berkebutuhan Khusus <span className="text-xs text-slate-400 font-normal">(Opsional - Centang jika ada di kelas)</span>
                            </label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {KEBUTUHAN_KHUSUS_OPTIONS.map(kebutuhan => {
                                const isChecked = kebutuhanKhusus.includes(kebutuhan);
                                return (
                                  <label 
                                    key={kebutuhan}
                                    className={cn(
                                      "flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer text-left",
                                      isChecked ? "bg-emerald-50/50 border-emerald-300" : "bg-white border-slate-100 hover:border-slate-200"
                                    )}
                                  >
                                    <input 
                                      type="checkbox" 
                                      checked={isChecked}
                                      onChange={() => {
                                        setKebutuhanKhusus(prev => 
                                          prev.includes(kebutuhan) 
                                            ? prev.filter(item => item !== kebutuhan) 
                                            : [...prev, kebutuhan]
                                        );
                                      }}
                                      className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500/10 outline-none transition-all"
                                    />
                                    <span className="text-[11px] font-medium text-slate-700 leading-tight">{kebutuhan}</span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>

                          {/* Catatan Khusus Permasalahan Lainnya */}
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
                              Catatan Khusus Keadaan Kelas <span className="text-slate-400 font-normal text-xs">(Opsional)</span>
                            </label>
                            <textarea 
                              value={catatanKhusus}
                              onChange={(e) => setCatatanKhusus(e.target.value)}
                              placeholder="Ketik kondisi kelas lainnya di sini. Contoh: 'Mayoritas menyukai game, memerlukan aktivitas fisik di sela-sela pembelajaran, ada siswa yang sangat pendiam.'"
                              className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all resize-none min-h-[90px]"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700">Mata Pelajaran</label>
                            <select 
                              value={subject}
                              onChange={(e) => setSubject(e.target.value)}
                              className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                            >
                              {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700">Kelas</label>
                            <select 
                              value={grade}
                              onChange={(e) => setGrade(e.target.value)}
                              className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                            >
                              {GRADES.map(g => <option key={g} value={g}>{g}</option>)}
                            </select>
                          </div>
                        </div>

                        <div className="space-y-6">
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700">Topik / Bab Pembelajaran</label>
                            <input 
                              type="text"
                              placeholder="Contoh: Ekosistem di Sekitar Kita"
                              value={topic}
                              onChange={(e) => setTopic(e.target.value)}
                              className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-700">Tujuan Pembelajaran (TP)</label>
                            <textarea 
                              rows={4}
                              placeholder="Contoh: Siswa dapat mengidentifikasi komponen biotik dan abiotik dalam ekosistem..."
                              value={learningObjective}
                              onChange={(e) => setLearningObjective(e.target.value)}
                              className="w-full px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all resize-none"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <button
                      onClick={handleGenerate}
                      disabled={isGenerating}
                      className="mt-4 w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-bold py-4 rounded-2xl shadow-xl shadow-emerald-200 transition-all flex items-center justify-center gap-2 group"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="animate-spin w-5 h-5" />
                          Sedang Merancang Materi...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-5 h-5 group-hover:scale-110 transition-transform" />
                          Hasilkan Materi Sekarang
                        </>
                      )}
                    </button>
                  </div>
                </section>

            {/* Result Section */}
            <AnimatePresence>
              {result && (
                <motion.section
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-3xl shadow-md border border-slate-200 overflow-hidden"
                  ref={resultRef}
                >
                  <div className="bg-emerald-800 text-white px-8 py-5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-white/12 rounded-xl border border-white/10">
                        <Sparkles className="w-5 h-5 text-emerald-300" />
                      </div>
                      <div>
                        <h3 className="font-bold text-lg text-white m-0">Dokumen Berhasil Dirancang!</h3>
                        <p className="text-emerald-100/80 text-xs m-0 mt-0.5">Silakan pilih format penyimpanan dokumen resmi untuk sekolah Anda di bawah ini.</p>
                      </div>
                    </div>
                    <span className="hidden md:inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-700/60 text-emerald-200 text-xs font-semibold border border-emerald-650">
                      <ClipboardCheck size={12} className="text-emerald-300" /> Selesai 100%
                    </span>
                  </div>

                  {/* Dedicated Download and Save Center */}
                  <div className="bg-slate-50/70 p-6 md:p-8 border-b border-slate-250">
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-1.5">
                      <Download size={12} /> OPSI UTAMA PENYIMPANAN DOKUMEN MODUL AJAR
                    </h4>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full">
                      {/* Microsoft Word Download Card */}
                      <div className="bg-white border hover:bg-emerald-50/5 border-slate-200 hover:border-emerald-300 rounded-2xl p-6 shadow-sm transition-all flex flex-col justify-between group">
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <div className="p-3 bg-emerald-55/12 text-emerald-700 rounded-xl group-hover:bg-emerald-100/30 transition-colors">
                              <FileText className="w-6 h-6" />
                            </div>
                            <span className="px-2.5 py-1 text-[10px] uppercase tracking-wider font-display font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-full">
                              Bisa Diedit Kembali
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                            Format Microsoft Word (.doc)
                          </h3>
                          <p className="text-slate-500 text-xs leading-relaxed">
                            Kertas kerja resmi yang didesain agar kompatibel penuh dengan MS Word, Google Docs, atau WPS Office. Semua tabel kompetensi, rubrik, dan tanda tangan pengesahan dapat diedit kembali dengan bebas.
                          </p>
                        </div>
                        <button 
                          onClick={() => downloadWord()}
                          className="mt-5 w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 text-sm cursor-pointer border-0"
                        >
                          <FileText size={16} /> Unduh File Microsoft Word (.DOC)
                        </button>
                      </div>

                      {/* Microsoft Excel Download Card */}
                      <div className="bg-white border hover:bg-emerald-50/5 border-slate-200 hover:border-emerald-300 rounded-2xl p-6 shadow-sm transition-all flex flex-col justify-between group">
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <div className="p-3 bg-emerald-100/35 text-emerald-800 rounded-xl group-hover:bg-emerald-200/40 transition-colors">
                              <FileSpreadsheet className="w-6 h-6" />
                            </div>
                            <span className="px-2.5 py-1 text-[10px] uppercase tracking-wider font-display font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-full">
                              Format Spreadsheet
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                            Format Microsoft Excel (.xls)
                          </h3>
                          <p className="text-slate-500 text-xs leading-relaxed">
                            Format tabel spreadsheet yang diatur agar grid dan sel rapi. Sangat cocok jika Bapak/Ibu ingin mengolah data pemetaan nilai, durasi per komponen, atau draf nilai asesmen.
                          </p>
                        </div>
                        <button 
                          onClick={() => downloadExcel()}
                          className="mt-5 w-full py-3.5 px-4 bg-emerald-700 hover:bg-emerald-800 active:scale-98 text-white font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 text-sm cursor-pointer border-0"
                        >
                          <FileSpreadsheet size={16} /> Unduh File Microsoft Excel (.XLS)
                        </button>
                      </div>

                      {/* PDF Print/Save Card */}
                      <div className="bg-white border hover:bg-sky-50/5 border-slate-200 hover:border-sky-300 rounded-2xl p-6 shadow-sm transition-all flex flex-col justify-between group">
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <div className="p-3 bg-sky-50/50 text-sky-700 rounded-xl group-hover:bg-sky-100/30 transition-colors">
                              <Printer className="w-6 h-6" />
                            </div>
                            <span className="px-2.5 py-1 text-[10px] uppercase tracking-wider font-display font-extrabold bg-sky-50 text-sky-700 border border-sky-150 rounded-full">
                              Sangat Stabil & Siap Cetak
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                            Format Dokumen PDF (.pdf)
                          </h3>
                          <p className="text-slate-500 text-xs leading-relaxed mb-4">
                            Pilihan terbaik untuk mengunduh, mencetak, atau membagikan dokumen RPP/Modul Ajar ke Kepala Sekolah. Pilih opsi unduh langsung agar kompatibel penuh dengan mode sandbox AI Studio.
                          </p>
                        </div>
                        <div className="space-y-2 mt-4">
                          {/* 1. Unduh PDF Langsung */}
                          <button 
                            onClick={() => downloadDirectPdf()}
                            disabled={isPdfGenerating}
                            className="w-full py-3 px-4 bg-sky-600 hover:bg-sky-700 disabled:bg-sky-400 active:scale-98 text-white font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-2 text-xs cursor-pointer border-0"
                          >
                            {isPdfGenerating ? (
                              <>
                                <Loader2 className="animate-spin w-4 h-4" />
                                Sedang Memproses PDF...
                              </>
                            ) : (
                              <>
                                <Download size={14} /> Unduh File PDF (.pdf)
                              </>
                            )}
                          </button>

                          {/* 2. Unduh HTML Siap Cetak */}
                          <button 
                            onClick={() => downloadHtmlFile()}
                            className="w-full py-2.5 px-4 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 text-xs cursor-pointer border border-slate-200"
                          >
                            <FileCode size={14} className="text-sky-600" /> Unduh HTML Siap Cetak (.html)
                          </button>

                          {/* 3. Buka Dialog Print */}
                          <button 
                            onClick={() => printToPdf()}
                            className="w-full py-2 px-4 bg-white hover:bg-sky-50 text-sky-700 font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 text-xs cursor-pointer border border-sky-200"
                          >
                            <Printer size={14} /> Buka Dialog Cetak Browser
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Metadata & Quick Actions Row */}
                    <div className="mt-6 pt-5 border-t border-slate-200 flex flex-col xl:flex-row items-center justify-between gap-4">
                      <div className="text-[11px] text-slate-450 flex items-center gap-1">
                        <Lightbulb size={12} className="text-amber-500 flex-shrink-0" />
                        <span><strong>Petunjuk:</strong> Saat menyimpan PDF, pilih kertas <strong>A4</strong> dan centang <strong>"Latar belakang grafis" (Background graphics)</strong> agar tabel terarsir hijau rapi.</span>
                      </div>
                      
                      <div className="flex gap-2 items-center w-full xl:w-auto justify-end flex-wrap">
                        <button 
                          onClick={copyToClipboard}
                          className="px-4 py-2 hover:bg-slate-100 hover:border-slate-350 text-slate-705 border border-slate-200 rounded-xl transition-all flex items-center gap-1.5 text-xs font-semibold bg-white cursor-pointer"
                        >
                          <Copy size={13} />
                          Salin Teks Mentah
                        </button>
                        <button 
                          onClick={() => {
                            const element = document.createElement("a");
                            const file = new Blob([result], {type: 'text/markdown'});
                            element.href = URL.createObjectURL(file);
                            const sanitizedTopic = topic.replace(/[/\\?%*:|"<>\s]+/g, '-').toLowerCase();
                            element.download = `${selectedType}-${sanitizedTopic}.md`;
                            document.body.appendChild(element);
                            element.click();
                            document.body.removeChild(element);
                          }}
                          className="px-4 py-2 hover:bg-slate-100 hover:border-slate-350 text-slate-705 border border-slate-200 rounded-xl transition-all flex items-center gap-1.5 text-xs font-semibold bg-white cursor-pointer"
                        >
                          <Download size={13} />
                          Unduh Markdown (.MD)
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="p-8 md:p-12 overflow-x-auto">
                    <div className="markdown-body w-full" id="printable-result">
                      {selectedType === "modul-ajar" && (
                        <div className="official-kop-rpp">
                          <div className="kop-title">RENCANA PELAKSANAAN PEMBELAJARAN</div>
                          <div className="kop-school">{namaLembaga || "NAMA SEKOLAH"}</div>
                        </div>
                      )}
                      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>{result}</ReactMarkdown>
                    </div>
                  </div>
                </motion.section>
              )}
            </AnimatePresence>

            {/* Empty State */}
            {!result && !isGenerating && (
              <div className="text-center py-20 opacity-40">
                <div className="bg-slate-200 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <BookOpen size={40} className="text-slate-400" />
                </div>
                <p className="font-medium text-slate-500">Isi formulir di atas untuk mulai membuat materi pembelajaran.</p>
              </div>
            )}
          </>
        ) : null}

            {selectedType === "history" && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                {/* Page Header */}
                <div className="bg-gradient-to-r from-emerald-800 to-emerald-950 text-white rounded-[2.5rem] p-8 md:p-12 shadow-xl relative overflow-hidden">
                  <div className="relative z-10">
                    <span className="px-3.5 py-1.5 bg-white/10 backdrop-blur-md rounded-full text-xs font-bold uppercase tracking-wider text-emerald-300 border border-white/5">
                      Penyimpanan Awan Lokal
                    </span>
                    <h2 className="text-3.5xl font-sans font-black text-white mt-4 tracking-tight leading-tight">Riwayat Pembuatan Dokumen</h2>
                    <p className="text-emerald-100/80 text-sm mt-2 max-w-xl leading-relaxed">
                      Semua dokumen modul ajar, materi literasi, rubrik asesmen, dan ide pembelajaran yang pernah Bapak/Ibu buat tersimpan secara otomatis, aman, dan siap diakses kapan saja di sini.
                    </p>
                  </div>
                  <History className="absolute right-8 bottom-4 text-emerald-700/10 w-44 h-44 -rotate-12 pointer-events-none" />
                </div>

                {selectedHistoryItem ? (
                  /* Focus View of a Specific History Document */
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-white rounded-[2.5rem] shadow-xl border border-slate-200 overflow-hidden"
                  >
                    {/* Focus Item Header */}
                    <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <button
                        onClick={() => setSelectedHistoryItem(null)}
                        className="inline-flex items-center gap-2 text-slate-700 hover:text-slate-900 font-bold text-sm transition-all bg-white hover:bg-slate-100 border border-slate-250 rounded-xl px-5 py-2.5 cursor-pointer shadow-sm"
                      >
                        ← Kembali ke Daftar Riwayat
                      </button>
                      
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-slate-500 bg-slate-200/65 px-3.5 py-1.5 rounded-full font-semibold">
                          Dibuat pada: {selectedHistoryItem.timestamp}
                        </span>
                        <span className="text-xs bg-emerald-50 text-emerald-800 border border-emerald-100/60 px-3 py-1.5 rounded-full font-black uppercase tracking-wider">
                          {selectedHistoryItem.type === "modul-ajar" ? "Modul Ajar" :
                           selectedHistoryItem.type === "materi-literasi" ? "Materi & Literasi" :
                           selectedHistoryItem.type === "asesmen" ? "Soal & Rubrik" :
                           selectedHistoryItem.type === "ice-breaking" ? "Ice Breaking" :
                           selectedHistoryItem.type === "asesmen-ide" ? "Ide Asesmen" : "Dokumen"}
                        </span>
                      </div>
                    </div>

                    {/* Action Center for the Document */}
                    <div className="bg-slate-50 p-6 md:p-8 border-b border-slate-200">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Word Download Card */}
                        <div className="bg-white border hover:border-emerald-300 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
                          <div>
                            <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                              Unduh Microsoft Word (.doc)
                            </h4>
                            <p className="text-slate-500 text-xs mt-1 leading-relaxed">Edit konten, ubah sapaan kepala sekolah, atau susun ulang modul ajar sesuka hati.</p>
                          </div>
                          <button
                            onClick={() => downloadWord("printable-history-result", selectedHistoryItem.topic, selectedHistoryItem.type)}
                            className="mt-4 w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-all text-xs flex items-center justify-center gap-1.5 cursor-pointer border-0 shadow-sm"
                          >
                            <FileText size={14} /> Unduh File Word (.DOC)
                          </button>
                        </div>

                        {/* Excel Download Card */}
                        <div className="bg-white border hover:border-emerald-300 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
                          <div>
                            <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                              Unduh Microsoft Excel (.xls)
                            </h4>
                            <p className="text-slate-500 text-xs mt-1 leading-relaxed">Simpan sebagai spreadsheet dengan grid teratur untuk pemetaan data terstruktur.</p>
                          </div>
                          <button
                            onClick={() => downloadExcel(selectedHistoryItem.result, selectedHistoryItem.topic, selectedHistoryItem.type)}
                            className="mt-4 w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl transition-all text-xs flex items-center justify-center gap-1.5 cursor-pointer border-0 shadow-sm"
                          >
                            <FileSpreadsheet size={14} /> Unduh File Excel (.XLS)
                          </button>
                        </div>

                        {/* PDF Print Card */}
                        <div className="bg-white border hover:border-sky-300 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
                          <div>
                            <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-sky-500"></span>
                              Cetak atau Simpan PDF (.pdf)
                            </h4>
                            <p className="text-slate-500 text-xs mt-1 leading-relaxed mb-4">Tata letak arsiran tabel dan halaman yang rapi siap dikirim atau dicetak instan.</p>
                          </div>
                          <div className="space-y-1.5">
                            {/* Direct PDF Download */}
                            <button
                              onClick={() => downloadDirectPdf("printable-history-result", selectedHistoryItem.topic, selectedHistoryItem.type)}
                              disabled={isPdfGenerating}
                              className="w-full py-2 px-3 bg-sky-600 hover:bg-sky-700 disabled:bg-sky-400 text-white font-bold rounded-xl transition-all text-xs flex items-center justify-center gap-1.5 cursor-pointer border-0 shadow-sm"
                            >
                              {isPdfGenerating ? (
                                <>
                                  <Loader2 className="animate-spin w-3.5 h-3.5" />
                                  Sedang Memproses...
                                </>
                              ) : (
                                <>
                                  <Download size={13} /> Unduh PDF (.pdf)
                                </>
                              )}
                            </button>

                            {/* Standalone HTML Ready to Print */}
                            <button
                              onClick={() => downloadHtmlFile("printable-history-result", selectedHistoryItem.topic, selectedHistoryItem.type)}
                              className="w-full py-1.5 px-3 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold rounded-xl transition-all text-[11px] flex items-center justify-center gap-1 cursor-pointer border border-slate-200"
                            >
                              <FileCode size={12} className="text-sky-600" /> HTML Siap Cetak
                            </button>

                            {/* Standard Iframe print trigger */}
                            <button
                              onClick={() => printToPdf("printable-history-result", selectedHistoryItem.topic)}
                              className="w-full py-1.5 px-3 bg-white hover:bg-sky-50 text-sky-700 font-semibold rounded-xl transition-all text-[11px] flex items-center justify-center gap-1 cursor-pointer border border-sky-200"
                            >
                              <Printer size={12} /> Buka Dialog Cetak
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="mt-6 pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="text-[11px] text-slate-500">
                          Mata Pelajaran: <strong className="text-slate-700 font-semibold">{selectedHistoryItem.subject}</strong> | Jenjang: <strong className="text-slate-700 font-semibold">{selectedHistoryItem.grade}</strong>
                        </div>
                        
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(selectedHistoryItem.result);
                              alert("Teks mentah dokumen berhasil disalin!");
                            }}
                            className="px-4 py-2 hover:bg-slate-100 text-slate-700 border border-slate-250 rounded-xl text-xs font-semibold cursor-pointer bg-white transition-all shadow-sm"
                          >
                            <Copy size={12} className="inline mr-1 focus:outline-none" /> Salin Teks Mentah
                          </button>
                          <button
                            onClick={() => restoreHistoryItemInputs(selectedHistoryItem)}
                            className="px-4 py-2 bg-amber-50 text-amber-850 hover:bg-amber-100 border border-amber-200 rounded-xl text-xs font-black cursor-pointer transition-all shadow-sm flex items-center gap-1"
                          >
                            <RefreshCcw size={12} /> Gunakan Setelan Lagi
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Fully Rendered Text Body */}
                    <div className="p-8 md:p-12 overflow-x-auto min-h-[400px]">
                      <div className="markdown-body w-full max-w-none text-slate-800" id="printable-history-result">
                        {selectedHistoryItem.type === "modul-ajar" && (
                          <div className="official-kop-rpp">
                            <div className="kop-title">RENCANA PELAKSANAAN PEMBELAJARAN</div>
                            <div className="kop-school">{selectedHistoryItem.inputs?.namaLembaga || "NAMA SEKOLAH"}</div>
                          </div>
                        )}
                        <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
                          {selectedHistoryItem.result}
                        </ReactMarkdown>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  /* List View with Filters and Search */
                  <div className="space-y-4">
                    {/* Filter Bar */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row items-center gap-3">
                      <div className="relative flex-1 w-full">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                        <input
                          type="text"
                          placeholder="Cari berdasarkan Topik..."
                          value={historySearchTerm}
                          onChange={(e) => setHistorySearchTerm(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all placeholder:text-slate-400"
                        />
                      </div>
                      
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 w-full md:w-auto">
                        <select
                          value={historyFilterSubject}
                          onChange={(e) => setHistoryFilterSubject(e.target.value)}
                          className="w-full md:w-44 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none cursor-pointer"
                        >
                          <option value="">Semua Mapel</option>
                          {SUBJECTS.map((sub, idx) => (
                            <option key={idx} value={sub}>{sub}</option>
                          ))}
                        </select>
                        
                        <select
                          value={historyFilterType}
                          onChange={(e) => setHistoryFilterType(e.target.value)}
                          className="w-full md:w-44 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none cursor-pointer"
                        >
                          <option value="">Semua Jenis</option>
                          <option value="modul-ajar">Modul Ajar / RPP</option>
                          <option value="materi-literasi">Materi & Literasi</option>
                          <option value="asesmen">Soal & Rubrik</option>
                          <option value="ice-breaking">Ice Breaking</option>
                          <option value="asesmen-ide">Ide Asesmen</option>
                        </select>

                        {(historySearchTerm || historyFilterSubject || historyFilterType) && (
                          <button
                            onClick={() => {
                              setHistorySearchTerm("");
                              setHistoryFilterSubject("");
                              setHistoryFilterType("");
                            }}
                            className="px-4 py-2.5 text-xs text-rose-650 hover:text-rose-700 font-bold bg-rose-50 hover:bg-rose-100 rounded-xl transition-all whitespace-nowrap cursor-pointer border border-rose-200/50"
                          >
                            Reset Filter
                          </button>
                        )}
                      </div>
                    </div>

                    {/* History List Item Display */}
                    {historyList.length === 0 ? (
                      <div className="bg-white rounded-[2rem] border border-slate-200 p-12 text-center shadow-sm">
                        <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-slate-150">
                          <History size={30} />
                        </div>
                        <h3 className="text-lg font-bold text-slate-800">Riwayat Masih Kosong</h3>
                        <p className="text-slate-500 text-xs mt-1 max-w-sm mx-auto leading-relaxed">
                          Selamat datang! Anda belum membuat rencana ajar atau modul pembelajaran apapun. Semua berkas yang berhasil digenerasikan oleh AI akan langsung otomatis tampil dan tersimpan di sini.
                        </p>
                        <button
                          onClick={() => setSelectedType("modul-ajar")}
                          className="mt-6 px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-all cursor-pointer text-xs shadow border-0"
                        >
                          Mulai Susun Modul Baru
                        </button>
                      </div>
                    ) : (() => {
                      const filtered = historyList.filter(item => {
                        const matchesSearch = item.topic.toLowerCase().includes(historySearchTerm.toLowerCase());
                        const matchesSubject = historyFilterSubject ? item.subject === historyFilterSubject : true;
                        const matchesType = historyFilterType ? item.type === historyFilterType : true;
                        return matchesSearch && matchesSubject && matchesType;
                      });

                      if (filtered.length === 0) {
                        return (
                          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center shadow-sm">
                            <p className="text-slate-600 font-bold mb-2 text-sm">Pencarian Tidak Ditemukan</p>
                            <p className="text-slate-400 text-xs max-w-xs mx-auto leading-relaxed">Kami tidak dapat menemukan dokumen rujukan yang cocok dengan kriteria filter masukan Bapak/Ibu.</p>
                          </div>
                        );
                      }

                      return (
                        <div className="grid grid-cols-1 gap-4">
                          {filtered.map((item) => {
                            const getBadgeProps = (type: string) => {
                              switch(type) {
                                case "modul-ajar":
                                  return { label: "Modul Ajar / RPP", style: "bg-emerald-50 text-emerald-800 border-emerald-100" };
                                case "materi-literasi":
                                  return { label: "Materi & Literasi", style: "bg-blue-50 text-blue-800 border-blue-100" };
                                case "asesmen":
                                  return { label: "Soal & Rubrik", style: "bg-violet-50 text-violet-800 border-violet-100" };
                                case "ice-breaking":
                                  return { label: "Ice Breaking", style: "bg-amber-50 text-amber-800 border-amber-100" };
                                case "asesmen-ide":
                                  return { label: "Ide Asesmen", style: "bg-rose-50 text-rose-800 border-rose-100" };
                                default:
                                  return { label: "Materi", style: "bg-slate-50 text-slate-800 border-slate-200" };
                              }
                            };

                            const badge = getBadgeProps(item.type);

                            return (
                              <motion.div
                                key={item.id}
                                layoutId={item.id}
                                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md hover:border-slate-300 transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
                              >
                                <div className="space-y-3 flex-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 border rounded-md ${badge.style}`}>
                                      {badge.label}
                                    </span>
                                    <span className="text-xs text-slate-400 font-bold">
                                      {item.timestamp}
                                    </span>
                                  </div>
                                  
                                  <h3 className="font-extrabold text-slate-850 text-lg leading-tight truncate">
                                    {item.topic}
                                  </h3>
                                  
                                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 font-medium">
                                    <span className="inline-flex items-center gap-1">
                                      <BookOpen size={12} className="text-emerald-600" />
                                      Mapel: <strong className="text-slate-800 font-bold">{item.subject}</strong>
                                    </span>
                                    <span className="hidden sm:inline text-slate-300">•</span>
                                    <span>
                                      Kelas/Jenjang: <strong className="text-slate-800 font-bold">{item.grade}</strong>
                                    </span>
                                  </div>
                                </div>
                                
                                <div className="flex items-center gap-2 w-full md:w-auto md:shrink-0">
                                  <button
                                    onClick={() => setSelectedHistoryItem(item)}
                                    className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl shadow-sm cursor-pointer transition-all border-0"
                                    title="Lihat konten modul terarsir lengkap"
                                  >
                                    <Eye size={13} /> Lihat & Unduh
                                  </button>
                                  <button
                                    onClick={() => restoreHistoryItemInputs(item)}
                                    className="inline-flex items-center justify-center p-2.5 bg-amber-50 hover:bg-amber-105 text-amber-705 border border-amber-200/80 rounded-xl text-xs font-bold cursor-pointer transition-all"
                                    title="Gunakan setelan formulir ini untuk membuat modul rujukan baru"
                                  >
                                    <RefreshCcw size={14} />
                                  </button>
                                  <button
                                    onClick={() => {
                                      if (confirm(`Apakah Bapak/Ibu yakin ingin menghapus arsip modul tentang "${item.topic}" dari riwayat?`)) {
                                        const newHistoryList = historyList.filter(h => h.id !== item.id);
                                        setHistoryList(newHistoryList);
                                        localStorage.setItem("asisten_pengajar_history", JSON.stringify(newHistoryList));
                                      }
                                    }}
                                    className="inline-flex items-center justify-center p-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/50 rounded-xl text-xs cursor-pointer transition-all"
                                    title="Hapus permanen dari penyimpanan riwayat"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </motion.div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                )}
              </motion.div>
            )}

            {selectedType === "info-pengembang" && (
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden"
              >
                <div className="bg-emerald-600 h-32 md:h-48 relative">
                  <div className="absolute -bottom-16 left-8 md:left-12">
                    <div className="w-32 h-32 md:w-40 h-40 rounded-3xl bg-white p-1.5 shadow-xl">
                      <div className="w-full h-full rounded-2xl bg-emerald-50 flex items-center justify-center overflow-hidden border-4 border-white">
                        <User size={64} className="text-emerald-300" />
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="pt-20 pb-8 px-8 md:px-12">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div>
                      <h3 className="text-3xl font-display font-bold text-slate-800">Achmad Firmansyah</h3>
                      <p className="text-emerald-600 font-medium mt-1 flex items-center gap-2">
                        <GraduationCap size={18} />
                        Guru SD NEGERI 2 MOJOSARI
                      </p>
                    </div>
                  </div>

                  <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Informasi Kontak</h4>
                      <div className="space-y-4">
                        <div className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-emerald-200 transition-colors">
                          <div className="bg-white p-2.5 rounded-xl shadow-sm text-emerald-600">
                            <MapPin size={20} />
                          </div>
                          <div>
                            <p className="text-xs text-slate-500 font-medium">Unit Kerja</p>
                            <p className="text-sm text-slate-700 font-semibold mt-0.5">
                              SD NEGERI 2 MOJOSARI, KEC. ASEMBAGUS, KAB. SITUBONDO
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-emerald-200 transition-colors">
                          <div className="bg-white p-2.5 rounded-xl shadow-sm text-emerald-600">
                            <Phone size={20} />
                          </div>
                          <div>
                            <p className="text-xs text-slate-500 font-medium">No. WhatsApp</p>
                            <p className="text-sm text-slate-700 font-semibold mt-0.5">082143175291</p>
                          </div>
                        </div>

                        <div className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-emerald-200 transition-colors">
                          <div className="bg-white p-2.5 rounded-xl shadow-sm text-emerald-600">
                            <Mail size={20} />
                          </div>
                          <div>
                            <p className="text-xs text-slate-500 font-medium">Alamat Email</p>
                            <p className="text-sm text-slate-700 font-semibold mt-0.5 break-all">
                              achmadfirmansyah221@guru.sd.belajar.id
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Motto Pengembang</h4>
                      <div className="relative p-8 rounded-3xl bg-emerald-900 text-white shadow-xl overflow-hidden group">
                        <Quote size={60} className="absolute -top-4 -right-4 text-white/10 rotate-12 group-hover:scale-110 transition-transform duration-500" />
                        <div className="relative">
                          <p className="text-xl font-display font-medium italic leading-relaxed">
                            "Bergerak, Tergerak, dan Menggerakkan untuk Pendidikan yang Lebih Baik."
                          </p>
                          <div className="mt-6 flex items-center gap-3">
                            <div className="h-0.5 w-8 bg-emerald-400" />
                            <p className="text-sm font-bold tracking-widest opacity-80 uppercase">Visi Edukasi</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-12 pt-8 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-4">
                      <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Sumber Materi & Referensi</h4>
                      <p className="text-sm text-slate-500 leading-relaxed">
                        Aplikasi ini dikembangkan dengan merujuk pada standar kurikulum dan sumber belajar resmi dari:
                      </p>
                      <ul className="space-y-2">
                        <li className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                          <Globe size={14} />
                          buku.kemendikdasmen.go.id
                        </li>
                        <li className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                          <Globe size={14} />
                          rumah.pendidikan.go.id
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </motion.section>
            )}
          </div>
          
          {/* Footer */}
          <footer className="mt-12 pt-8 border-t border-slate-200 text-center pb-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-full text-xs font-bold text-slate-500">
              <span className="text-emerald-600">@asisten pengajar kreatif</span>
              <span className="opacity-40">•</span>
              <span>Achmad Firmansyah 2026</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-3 font-medium uppercase tracking-widest">
              Berbakti untuk masa depan pendidikan Indonesia
            </p>
          </footer>
        </div>
      </main>

      {/* Settings Modal */}
      <AnimatePresence>
        {isSettingsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSettingsOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-slate-100 p-2 rounded-lg">
                    <Settings className="text-slate-600 w-5 h-5" />
                  </div>
                  <h3 className="font-display font-bold text-slate-800">Pengaturan API</h3>
                </div>
                <button 
                  onClick={() => setIsSettingsOpen(false)}
                  className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                    <Key size={14} className="text-emerald-600" />
                    Gemini API Key
                  </label>
                  <input 
                    type="password"
                    placeholder="Otomatis terkonfigurasi (Sudah Aktif) / Masukkan kunci pribadi..."
                    value={tempApiKey}
                    onChange={(e) => setTempApiKey(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                  />
                  <p className="text-[10px] text-slate-500 leading-relaxed">
                    Kunci API (API Key) telah dikonfigurasi secara otomatis pada server kami. Anda tidak perlu mengaturnya secara manual kecuali ingin menggunakan API Key kustom pribadi Anda.
                  </p>
                </div>
              </div>
              <div className="p-6 bg-slate-50 flex gap-3">
                <button 
                  onClick={() => setIsSettingsOpen(false)}
                  className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-white transition-all text-sm"
                >
                  Batal
                </button>
                <button 
                  onClick={handleSaveSettings}
                  className="flex-1 px-4 py-2.5 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition-all text-sm flex items-center justify-center gap-2"
                >
                  <Save size={18} />
                  Simpan
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
