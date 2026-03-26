/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { 
  BookOpen, 
  FileText, 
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
  Key
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { generateTeachingMaterial, MaterialType } from './services/geminiService';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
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

export default function App() {
  const [selectedType, setSelectedType] = useState<MaterialType>("modul-ajar");
  const [subject, setSubject] = useState(SUBJECTS[0]);
  const [grade, setGrade] = useState(GRADES[0]);
  const [topic, setTopic] = useState("");
  const [learningObjective, setLearningObjective] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isTestingKey, setIsTestingKey] = useState(false);
  const [result, setResult] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [userApiKey, setUserApiKey] = useState(() => localStorage.getItem('gemini_api_key') || "");
  const [tempApiKey, setTempApiKey] = useState(userApiKey);

  const resultRef = useRef<HTMLDivElement>(null);

  const handleSaveSettings = () => {
    localStorage.setItem('gemini_api_key', tempApiKey.trim());
    setUserApiKey(tempApiKey.trim());
    setIsSettingsOpen(false);
    alert("Pengaturan API berhasil disimpan!");
  };

  const handleTestKey = async () => {
    if (!tempApiKey.trim()) {
      alert("Harap masukkan API Key terlebih dahulu.");
      return;
    }
    setIsTestingKey(true);
    try {
      const output = await generateTeachingMaterial({
        type: "ice-breaking",
        subject: "Test",
        grade: "Kelas 1",
        topic: "Test",
        learningObjective: "Test Connection",
        apiKey: tempApiKey.trim()
      });
      if (output.startsWith("Kesalahan:") || output.startsWith("Terjadi kesalahan")) {
        alert("Koneksi Gagal: " + output);
      } else {
        alert("Koneksi Berhasil! API Key Anda valid.");
      }
    } catch (e) {
      alert("Koneksi Gagal: Terjadi kesalahan teknis.");
    } finally {
      setIsTestingKey(false);
    }
  };

  const handleGenerate = async () => {
    if (!topic || !learningObjective) {
      alert("Harap isi Topik dan Tujuan Pembelajaran.");
      return;
    }

    setIsGenerating(true);
    setResult("");
    
    const output = await generateTeachingMaterial({
      type: selectedType,
      subject,
      grade,
      topic,
      learningObjective,
      apiKey: userApiKey
    });

    setResult(output);
    setIsGenerating(false);

    // Scroll to result
    setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(result);
    alert("Berhasil disalin ke papan klip!");
  };

  const navItems = [
    { id: "modul-ajar", label: "Modul Ajar / RPP", icon: BookOpen },
    { id: "materi-literasi", label: "Materi & Literasi", icon: FileText },
    { id: "asesmen", label: "Soal & Rubrik", icon: ClipboardCheck },
    { id: "ice-breaking", label: "Ice Breaking", icon: Sparkles },
    { id: "asesmen-ide", label: "Ide Asesmen", icon: Lightbulb },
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
            {/* Input Section */}
            <section className="bg-white rounded-3xl p-8 shadow-sm border border-slate-200">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Mata Pelajaran</label>
                  <select 
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                  >
                    {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Kelas</label>
                  <select 
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                  >
                    {GRADES.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Topik / Bab Pembelajaran</label>
                  <input 
                    type="text"
                    placeholder="Contoh: Ekosistem di Sekitar Kita"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Tujuan Pembelajaran (TP)</label>
                  <textarea 
                    rows={3}
                    placeholder="Contoh: Siswa dapat mengidentifikasi komponen biotik dan abiotik dalam ekosistem..."
                    value={learningObjective}
                    onChange={(e) => setLearningObjective(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all resize-none"
                  />
                </div>
              </div>

              <button
                onClick={handleGenerate}
                disabled={isGenerating}
                className="mt-8 w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-bold py-3.5 rounded-2xl shadow-lg shadow-emerald-200 transition-all flex items-center justify-center gap-2 group"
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
            </section>

            {/* Result Section */}
            <AnimatePresence>
              {result && (
                <motion.section
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden"
                  ref={resultRef}
                >
                  <div className="bg-emerald-50 px-8 py-4 border-b border-emerald-100 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-emerald-800 font-semibold">
                      <FileText size={18} />
                      Hasil Generasi
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={copyToClipboard}
                        className="p-2 hover:bg-emerald-100 rounded-lg text-emerald-700 transition-colors flex items-center gap-1.5 text-xs font-bold"
                        title="Salin ke Papan Klip"
                      >
                        <Copy size={16} />
                        Salin
                      </button>
                      <button 
                        onClick={() => {
                          const element = document.createElement("a");
                          const file = new Blob([result], {type: 'text/markdown'});
                          element.href = URL.createObjectURL(file);
                          element.download = `${selectedType}-${topic.replace(/\s+/g, '-').toLowerCase()}.md`;
                          document.body.appendChild(element);
                          element.click();
                        }}
                        className="p-2 hover:bg-emerald-100 rounded-lg text-emerald-700 transition-colors flex items-center gap-1.5 text-xs font-bold"
                        title="Unduh sebagai Markdown"
                      >
                        <Download size={16} />
                        Unduh
                      </button>
                    </div>
                  </div>
                  <div className="p-8 md:p-12">
                    <div className="markdown-body prose prose-emerald max-w-none">
                      <ReactMarkdown>{result}</ReactMarkdown>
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
          </div>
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
                    placeholder="Masukkan API Key Anda..."
                    value={tempApiKey}
                    onChange={(e) => setTempApiKey(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                  />
                  <p className="text-[10px] text-slate-500 leading-relaxed">
                    API Key ini akan disimpan secara lokal di browser Anda. Jika dikosongkan, aplikasi akan menggunakan kunci default (jika tersedia).
                  </p>
                </div>
              </div>
              <div className="p-6 bg-slate-50 flex flex-col gap-3">
                <div className="flex gap-3">
                  <button 
                    onClick={handleTestKey}
                    disabled={isTestingKey}
                    className="flex-1 px-4 py-2.5 border border-emerald-200 text-emerald-700 font-bold rounded-xl hover:bg-emerald-50 transition-all text-sm flex items-center justify-center gap-2"
                  >
                    {isTestingKey ? <Loader2 className="animate-spin w-4 h-4" /> : <Sparkles size={16} />}
                    Tes Koneksi
                  </button>
                  <button 
                    onClick={handleSaveSettings}
                    className="flex-1 px-4 py-2.5 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition-all text-sm flex items-center justify-center gap-2"
                  >
                    <Save size={18} />
                    Simpan
                  </button>
                </div>
                <button 
                  onClick={() => setIsSettingsOpen(false)}
                  className="w-full px-4 py-2 text-slate-500 font-medium hover:text-slate-700 transition-all text-xs"
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
