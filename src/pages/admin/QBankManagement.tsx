import React, { useState, useEffect } from "react";
import { supabase } from "../../supabase";
import { Search, Plus, Trash2, Download, Upload, Save, Edit3, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";
import Papa from "papaparse";
import { STUDY_TOPICS, formatTopicSlug } from "../../lib/topics";

export default function QBankManagement() {
  const [activeTab, setActiveTab] = useState<"table" | "single">("table");
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());

  const [currentId, setCurrentId] = useState<string>("");
  const [formData, setFormData] = useState({
    category: "obstetrics", topic: "", stem: "",
    options: ["", "", "", ""], correctAnswer: "A", explanation: ""
  });

  const [filterCategory, setFilterCategory] = useState<string>("All Categories");
  const [filterTopic, setFilterTopic] = useState<string>("All Topics");
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importStep, setImportStep] = useState<1 | 2>(1);
  const [importCategory, setImportCategory] = useState("Obstetrics");
  const [importTopic, setImportTopic] = useState("");
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);

  const loadQuestions = async () => {
    try {
      setLoading(true);
      if (!filterCategory || filterCategory === "All Categories" || !filterTopic || filterTopic === "All Topics") {
        setQuestions([]); setHasUnsavedChanges(false); setDeletedIds(new Set());
        setLoading(false); return;
      }
      let query = supabase.from("questions").select("*")
        .eq("qbank_category", filterCategory.toLowerCase())
        .eq("topic_slug", formatTopicSlug(filterTopic));
      const { data, error } = await query;
      if (error) throw error;
      // Normalize for UI compatibility
      setQuestions((data || []).map(q => ({
        ...q, qbankCategory: q.qbank_category, topicSlug: q.topic_slug,
        correctAnswer: q.correct_answer, createdAt: q.created_at
      })));
      setHasUnsavedChanges(false); setDeletedIds(new Set());
    } catch (err) { console.error(err); toast.error("Failed to load questions"); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadQuestions(); }, [filterCategory, filterTopic]);

  const handleLocalEdit = (id: string, field: string, value: any, optionsIndex?: number) => {
    setQuestions(prev => prev.map(q => {
      if (q.id !== id) return q;
      let updated = { ...q };
      if (optionsIndex !== undefined) {
        const newOptions = [...(updated.options || ["", "", "", ""])];
        newOptions[optionsIndex] = value; updated.options = newOptions;
      } else { updated[field] = value; }
      return updated;
    }));
    setHasUnsavedChanges(true);
  };

  const handleAddEmptyRow = () => {
    const tempId = `new_${Date.now()}`;
    const newQ = {
      id: tempId, isNew: true,
      qbankCategory: filterCategory !== "All Categories" ? filterCategory.toLowerCase() : "obstetrics",
      qbank_category: filterCategory !== "All Categories" ? filterCategory.toLowerCase() : "obstetrics",
      topicSlug: filterTopic !== "All Topics" && filterTopic ? formatTopicSlug(filterTopic) : "",
      topic_slug: filterTopic !== "All Topics" && filterTopic ? formatTopicSlug(filterTopic) : "",
      text: "New Question", options: ["Option A", "Option B", "Option C", "Option D"],
      correctAnswer: "A", correct_answer: "A", explanation: ""
    };
    setQuestions([newQ, ...questions]); setHasUnsavedChanges(true);
  };

  const handleDeleteRowLocal = (id: string) => {
    const q = questions.find(item => item.id === id);
    if (q && !q.isNew) setDeletedIds(prev => new Set(prev).add(id));
    setQuestions(questions.filter(item => item.id !== id)); setHasUnsavedChanges(true);
  };

  const handleSaveAll = async () => {
    if (!hasUnsavedChanges) return;
    try {
      // Deletes
      if (deletedIds.size > 0) {
        const { error } = await supabase.from("questions").delete().in("id", Array.from(deletedIds));
        if (error) throw error;
      }
      // Upserts
      const toUpsert = questions.map(q => ({
        ...(q.isNew ? {} : { id: q.id }),
        qbank_category: q.qbankCategory || q.qbank_category || "obstetrics",
        topic_slug: q.topicSlug || q.topic_slug || "",
        topic: q.topic || "",
        text: q.text || "",
        options: q.options || ["", "", "", ""],
        correct_answer: q.correctAnswer || q.correct_answer || "A",
        explanation: q.explanation || ""
      }));
      const { error } = await supabase.from("questions").upsert(toUpsert);
      if (error) throw error;
      setDeletedIds(new Set()); setHasUnsavedChanges(false);
      toast.success("Changes saved");
      loadQuestions();
    } catch (err) { console.error(err); toast.error("Failed to save changes"); }
  };

  const handleExportCSV = () => {
    const csvData = questions.map(q => ({
      ID: q.id, Category: q.qbankCategory, Topic: q.topicSlug, Stem: q.text,
      "Option A": q.options?.[0] || "", "Option B": q.options?.[1] || "",
      "Option C": q.options?.[2] || "", "Option D": q.options?.[3] || "",
      "Correct Answer (A-D)": q.correctAnswer || "A", Explanation: q.explanation || ""
    }));
    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.setAttribute("href", URL.createObjectURL(blob));
    link.setAttribute("download", "qbank_export.csv");
    link.style.visibility = "hidden";
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
  };

  const executeImport = async () => {
    if (!importFile || !importCategory || !importTopic) return;
    setImporting(true);
    Papa.parse(importFile, {
      header: true, skipEmptyLines: true,
      complete: async (results) => {
        try {
          let validCount = 0, skippedCount = 0;
          const toInsert: any[] = [];
          for (const row of results.data as any[]) {
            if (!row.Stem || !row["Option A"] || !row["Option B"] || !row["Option C"] || !row["Option D"] || !row["Correct Answer"]) {
              skippedCount++; continue;
            }
            let correctAnswer = row["Correct Answer"];
            if (["0","1","2","3"].includes(String(correctAnswer))) {
              correctAnswer = ["A","B","C","D"][parseInt(correctAnswer)];
            }
            toInsert.push({
              qbank_category: importCategory.toLowerCase(),
              topic_slug: formatTopicSlug(importTopic), topic: importTopic,
              text: row.Stem,
              options: [row["Option A"]||"", row["Option B"]||"", row["Option C"]||"", row["Option D"]||""],
              correct_answer: correctAnswer, explanation: row.Explanation || ""
            });
            validCount++;
          }
          if (toInsert.length > 0) {
            const { error } = await supabase.from("questions").insert(toInsert);
            if (error) throw error;
            await loadQuestions();
            toast.success(`${validCount} questions imported to ${importTopic}`);
          }
          if (skippedCount > 0) toast.error(`${skippedCount} rows skipped due to missing fields`);
          setIsImportModalOpen(false); setImportStep(1); setImportFile(null); setImportTopic("");
        } catch (error) { console.error(error); toast.error("Failed to import questions"); }
        finally { setImporting(false); }
      }
    });
  };

  const loadIntoForm = (q: any) => {
    setCurrentId(q.id);
    setFormData({
      category: q.qbankCategory || "obstetrics", topic: q.topicSlug || "",
      stem: q.text || "", options: q.options || ["","","",""],
      correctAnswer: q.correctAnswer || "A", explanation: q.explanation || ""
    });
    setActiveTab("single");
  };

  const saveSingleForm = async () => {
    try {
      const qData = {
        qbank_category: formData.category, topic_slug: formData.topic,
        topic: formData.topic, text: formData.stem,
        options: formData.options, correct_answer: formData.correctAnswer,
        explanation: formData.explanation
      };
      if (currentId) {
        const { error } = await supabase.from("questions").update(qData).eq("id", currentId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("questions").insert(qData).select("id").single();
        if (error) throw error;
        setCurrentId(data.id);
      }
      toast.success("Question saved"); loadQuestions();
    } catch (err) { console.error(err); toast.error("Failed to save question"); }
  };

  const topicsForCategory = STUDY_TOPICS[formData.category.charAt(0).toUpperCase() + formData.category.slice(1) as keyof typeof STUDY_TOPICS] || [];

  return (
    <div className="space-y-6 flex flex-col h-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-serif text-plum-900 tracking-tight">QBank Management</h1>
          <p className="text-slate-500">Edit, import, and export questions.</p>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-lg">
          <button onClick={() => setActiveTab("table")} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${activeTab === 'table' ? 'bg-white shadow-sm text-plum-900' : 'text-slate-600'}`}>Table View</button>
          <button onClick={() => { setActiveTab("single"); setCurrentId(""); setFormData({category:"obstetrics",topic:"",stem:"",options:["","","",""],correctAnswer:"A",explanation:""}); }} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${activeTab === 'single' ? 'bg-white shadow-sm text-plum-900' : 'text-slate-600'}`}>Single View</button>
        </div>
      </div>

      {activeTab === "table" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col flex-1 min-h-[500px]">
          <div className="p-4 border-b border-slate-200 flex flex-wrap gap-3 items-center justify-between bg-slate-50">
            <div className="flex gap-3 flex-wrap">
              <select className="px-3 py-1.5 border border-slate-200 rounded-lg text-sm" value={filterCategory} onChange={(e) => { setFilterCategory(e.target.value); setFilterTopic("All Topics"); }}>
                <option>All Categories</option>
                {["Obstetrics","Gynaecology","Basics"].map(c => <option key={c}>{c}</option>)}
              </select>
              <select className="px-3 py-1.5 border border-slate-200 rounded-lg text-sm" value={filterTopic} onChange={(e) => setFilterTopic(e.target.value)}>
                <option>All Topics</option>
                {filterCategory !== "All Categories" && (STUDY_TOPICS[filterCategory as keyof typeof STUDY_TOPICS] || []).map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="flex gap-2 items-center flex-wrap">
              <button onClick={handleAddEmptyRow} className="flex items-center space-x-1 px-3 py-1.5 bg-plum-100 text-plum-800 rounded-lg text-sm font-medium hover:bg-plum-200"><Plus className="w-4 h-4" /><span>Add Row</span></button>
              <button onClick={() => setIsImportModalOpen(true)} className="flex items-center space-x-1 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm hover:bg-slate-50"><Upload className="w-4 h-4" /><span>Import CSV</span></button>
              <button onClick={handleExportCSV} className="flex items-center space-x-1 px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-lg text-sm hover:bg-slate-50"><Download className="w-4 h-4" /><span>Export CSV</span></button>
              {hasUnsavedChanges && <span className="text-xs font-bold text-amber-600">● Unsaved</span>}
              <button onClick={handleSaveAll} disabled={!hasUnsavedChanges} className={`flex items-center space-x-1 px-4 py-1.5 rounded-lg text-sm font-bold transition-colors ${hasUnsavedChanges ? 'bg-plum-800 text-white hover:bg-plum-900' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}><Save className="w-4 h-4" /><span>Save All</span></button>
            </div>
          </div>

          {loading ? (
            <div className="flex-1 flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-plum-800"></div></div>
          ) : questions.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">Select a category and topic to load questions.</div>
          ) : (
            <div className="overflow-auto flex-1">
              <table className="w-full text-sm min-w-[800px]">
                <thead className="bg-slate-50 sticky top-0">
                  <tr>{["#","Stem","Options","Correct","Explanation",""].map(h => <th key={h} className="px-3 py-2 text-left text-xs font-medium text-slate-500 uppercase">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {questions.map((q, idx) => (
                    <tr key={q.id} className={`hover:bg-slate-50 ${q.isNew ? 'bg-emerald-50' : ''}`}>
                      <td className="px-3 py-2 text-slate-400 w-8">{idx + 1}</td>
                      <td className="px-3 py-2 max-w-xs"><textarea className="w-full text-xs p-1 border border-slate-200 rounded resize-none min-h-[60px]" value={q.text || ""} onChange={(e) => handleLocalEdit(q.id, "text", e.target.value)} /></td>
                      <td className="px-3 py-2 min-w-[200px]">
                        <div className="space-y-1">
                          {[0,1,2,3].map(i => (
                            <div key={i} className="flex items-center space-x-1">
                              <span className="text-xs text-slate-400 w-4">{String.fromCharCode(65+i)}</span>
                              <input className="flex-1 text-xs p-1 border border-slate-200 rounded" value={q.options?.[i] || ""} onChange={(e) => handleLocalEdit(q.id, "options", e.target.value, i)} />
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <select className="text-xs p-1 border border-slate-200 rounded" value={q.correctAnswer || "A"} onChange={(e) => handleLocalEdit(q.id, "correctAnswer", e.target.value)}>
                          {["A","B","C","D"].map(l => <option key={l}>{l}</option>)}
                        </select>
                      </td>
                      <td className="px-3 py-2 max-w-xs"><textarea className="w-full text-xs p-1 border border-slate-200 rounded resize-none min-h-[60px]" value={q.explanation || ""} onChange={(e) => handleLocalEdit(q.id, "explanation", e.target.value)} /></td>
                      <td className="px-3 py-2">
                        <div className="flex space-x-1">
                          <button onClick={() => loadIntoForm(q)} className="p-1 text-blue-600 hover:bg-blue-50 rounded"><Edit3 className="w-3 h-3" /></button>
                          <button onClick={() => handleDeleteRowLocal(q.id)} className="p-1 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-3 h-3" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === "single" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="space-y-4 max-w-2xl">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                <select value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value, topic: ""})} className="w-full p-2.5 border border-slate-200 rounded-lg outline-none focus:border-plum-400">
                  {["obstetrics","gynaecology","basics"].map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase()+c.slice(1)}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Topic</label>
                <select value={formData.topic} onChange={(e) => setFormData({...formData, topic: e.target.value})} className="w-full p-2.5 border border-slate-200 rounded-lg outline-none focus:border-plum-400">
                  <option value="">Select Topic</option>
                  {topicsForCategory.map((t: string) => <option key={t} value={formatTopicSlug(t)}>{t}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Stem</label>
              <textarea value={formData.stem} onChange={(e) => setFormData({...formData, stem: e.target.value})} className="w-full p-3 border border-slate-200 rounded-lg outline-none focus:border-plum-400 min-h-[100px]" />
            </div>
            <div className="space-y-3">
              <label className="block text-sm font-medium text-slate-700">Options</label>
              {[0,1,2,3].map(idx => {
                const letter = String.fromCharCode(65+idx);
                return (
                  <div key={idx} className="flex items-center space-x-3">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 text-slate-500 font-bold text-sm shrink-0">{letter}</div>
                    <input type="text" value={formData.options[idx]} onChange={(e) => { const o = [...formData.options]; o[idx] = e.target.value; setFormData({...formData, options: o}); }} className="flex-1 p-2 border border-slate-200 rounded-lg outline-none focus:border-plum-400" />
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input type="radio" name="correctAnswer" checked={formData.correctAnswer === letter} onChange={() => setFormData({...formData, correctAnswer: letter})} className="w-4 h-4" />
                      <span className="text-sm text-slate-600">Correct</span>
                    </label>
                  </div>
                );
              })}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Explanation</label>
              <textarea value={formData.explanation} onChange={(e) => setFormData({...formData, explanation: e.target.value})} className="w-full p-3 border border-slate-200 rounded-lg outline-none focus:border-plum-400 min-h-[100px]" />
            </div>
            <button onClick={saveSingleForm} className="px-6 py-2.5 bg-plum-800 text-white rounded-xl text-sm font-medium hover:bg-plum-900"><Save className="w-4 h-4 inline mr-2" />Save Question</button>
          </div>
        </div>
      )}

      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900 bg-opacity-50">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-xl">
            <div className="p-6 border-b border-slate-100 bg-plum-900 text-white flex justify-between items-center">
              <div><h3 className="text-xl font-serif">Import CSV</h3><p className="text-sm opacity-80 mt-1">Step {importStep} of 2</p></div>
            </div>
            <div className="p-6">
              {importStep === 1 ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                    <select className="w-full p-2.5 border border-slate-200 rounded-lg" value={importCategory} onChange={(e) => { setImportCategory(e.target.value); setImportTopic(""); }}>
                      {["Obstetrics","Gynaecology","Basics"].map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Topic</label>
                    <select className="w-full p-2.5 border border-slate-200 rounded-lg" value={importTopic} onChange={(e) => setImportTopic(e.target.value)}>
                      <option value="">Select Topic</option>
                      {STUDY_TOPICS[importCategory as keyof typeof STUDY_TOPICS]?.map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center hover:border-plum-400 bg-slate-50">
                    <input type="file" id="csv-upload" accept=".csv" className="hidden" onChange={(e) => setImportFile(e.target.files?.[0] || null)} />
                    <label htmlFor="csv-upload" className="cursor-pointer flex flex-col items-center">
                      <Upload className="w-8 h-8 text-plum-700 mb-3" />
                      <span className="text-sm font-medium text-slate-700">{importFile ? importFile.name : "Click to select CSV file"}</span>
                    </label>
                  </div>
                  <div className="bg-amber-50 rounded-lg p-4 border border-amber-100">
                    <p className="text-xs font-semibold text-amber-800 mb-1 flex items-center"><AlertCircle className="w-3 h-3 mr-1" />Expected Columns</p>
                    <p className="text-[10px] text-amber-700 font-mono bg-white p-2 rounded border border-amber-200 overflow-x-auto whitespace-nowrap">Stem, Option A, Option B, Option C, Option D, Correct Answer, Explanation</p>
                  </div>
                </div>
              )}
            </div>
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end space-x-3">
              {importStep === 1 ? (
                <>
                  <button onClick={() => { setIsImportModalOpen(false); setImportCategory("Obstetrics"); setImportTopic(""); }} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-200 rounded-lg">Cancel</button>
                  <button onClick={() => setImportStep(2)} disabled={!importCategory || !importTopic} className="px-6 py-2 bg-plum-800 text-white text-sm rounded-lg disabled:opacity-50">Next</button>
                </>
              ) : (
                <>
                  <button onClick={() => setImportStep(1)} disabled={importing} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-200 rounded-lg">Back</button>
                  <button onClick={executeImport} disabled={!importFile || importing} className="px-6 py-2 bg-plum-800 text-white text-sm rounded-lg disabled:opacity-50 flex items-center space-x-2">
                    {importing ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /><span>Importing...</span></> : <><Upload className="w-4 h-4" /><span>Import</span></>}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
